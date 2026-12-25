from __future__ import annotations

import re
import time
import threading
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from typing import List, Any, Dict, Optional

from dotenv import load_dotenv
from langchain_community.retrievers import BM25Retriever
from langchain_core.documents import Document
from langchain_core.prompts import PromptTemplate
from langchain_core.retrievers import BaseRetriever
from langchain_google_genai import ChatGoogleGenerativeAI
from qdrant_client.models import Filter, FieldCondition, MatchValue, MatchAny

from backend.config.configuration import Settings
from backend.logger import logger
from backend.prompt.My_Prompt import create_prompt
from backend.services.chunking11 import assemble_parent, source_label ,madde_label
from backend.services.text_utils import tokenize
from backend.services.topic_router import classify_topics, should_apply_topic_filter

def _cok_parcali_mi(s: str) -> bool:
    """Soru birden fazla bağımsız alt soru içeriyor mu? (FullChain._needs_decomposition ile aynı sinyaller)"""
    q = (s or "").lower()
    signals = [
        (" ve " in q and "?" in q),
        ("hem " in q and " hem " in q),
        ("ayrıca" in q),
        (q.count("?") > 1),
        (" ile birlikte " in q),
    ]
    return sum(signals) >= 2

def rewrite_atla(soru: str, chat_history) -> bool:
    """Prep (soru hazırlama LLM çağrısı) SADECE iki durumda çalışır:
    1) Çok parçalı soru  2) Takip sorusu (geçmiş var + devam ipucu / çok kısa soru)
    Diğer her soruda atlanır, arama orijinal soruyla yapılır."""
    s = (soru or "").strip()
    if _cok_parcali_mi(s):
        return False  # çok parçalı soru -> prep çalışsın (bölme)
    if not chat_history:
        return True  # ilk soru ve tek parçalı -> prep'e gerek yok
    low = " " + s.lower() + " "
    ipuclari = ["bunun", "bununla", "bunu", "ondan", "onu", "peki", "devam",
                "detay", "orada", "o hastan", "ayni", "aynı", "diger", "diğer",
                "nedir peki", "ne kadar", "süresi", "onun"]
    for ip in ipuclari:
        if ip in low:
            return False  # takip sorusu -> prep çalışsın (zamirleri açsın)
    if len(s) < 30:
        return False  # kısa soru muhtemelen takip sorusudur
    return True  # uzun ve kendi kendine yeterli -> prep yok
load_dotenv()
settings = Settings()

# Thread-safe lazy loading
_chain_instance: Optional[Any] = None
_chain_lock = threading.Lock()

# Satır başındaki "1.", "2)", "-", "•" gibi numaralandırmaları temizlemek için
_NUM_PREFIX = re.compile(r"^\s*(?:\d+\s*[.)]|[-•*])\s*")

def _clean_line(line: str) -> str:
    return _NUM_PREFIX.sub("", line).strip()

def retrieval_chain():
    """
    Thread-safe lazy loading ile RAG chain'i oluşturur.
    """
    global _chain_instance

    if _chain_instance is not None:
        return _chain_instance

    with _chain_lock:
        if _chain_instance is not None:
            return _chain_instance

        logger.info("🚀 RAG zinciri başlatılıyor (thread-safe)...")
        _chain_instance = _create_chain_instance()
        return _chain_instance

def invalidate_chain():
    """Yeni doküman yüklendiğinde veya silindiğinde RAG zincirini sıfırlar."""
    global _chain_instance
    with _chain_lock:
        _chain_instance = None
    logger.info("🔄 RAG zinciri sıfırlandı (bir sonraki sorguda güncel verilerle yüklenecek).")

def _create_chain_instance():
    from backend.services.Vector_store import initialize_vector_store

    logger.info("🚀 RAG zinciri başlatılıyor...")

    llm = ChatGoogleGenerativeAI(
        model=settings.LLM_MODEL_NAME or "gemini-3.8-flash",
        google_api_key=settings.GOOGLE_API_KEY,
        temperature=0,
        generation_config={"thinking_config": {"thinking_level": "low"}},  # Gemini 3: düşünmeyi min. indir
        max_output_tokens=2048,
        max_retries=1,
        timeout=60,
    )
    prep_llm = ChatGoogleGenerativeAI(
        model=settings.LLM_MODEL_NAME or "gemini-3.8-flash",
        google_api_key=settings.GOOGLE_API_KEY,
        temperature=0,
        generation_config={"thinking_config": {"thinking_level": "low"}},  # Gemini 3: düşünmeyi min. indir
        max_output_tokens=300,
        max_retries=0,
        timeout=10,
    )

    v_db, split_text = initialize_vector_store(rebuild_db=False)
    if v_db is None:
        raise ValueError("Hata: Vektör veritabanı başlatılamaz! Qdrant bağlantısını kontrol et.")

    if split_text is None or len(split_text) == 0:
        logger.warning("⚠️ Chunks bulunamadı, BM25 devre dışı kalacak")
        split_text = []

    logger.info(f"✅ {len(split_text)} chunk yüklendi")

    def get_bm25_retriever(chunks):
        if not chunks:
            logger.warning("⚠️ BM25 için chunks yok, sadece vector search kullanılacak")
            return None

        # pkl kullanmadan her zaman bellekte oluştur (yeni belgeler eklendikçe güncel kalsın)
        public_chunks = [
            d for d in chunks
            if d.metadata.get("access_scope", "public") == "public"
        ]
        return BM25Retriever.from_documents(
            public_chunks if public_chunks else chunks,
            preprocess_func=tokenize,
        )

    bm25_retriever = get_bm25_retriever(split_text)

    parent_index = defaultdict(list)
    for d in split_text:
        pid = d.metadata.get("parent_id")
        if pid:
            parent_index[pid].append({
                "child_index": d.metadata.get("child_index", 0),
                "text": d.metadata.get("body", d.page_content),
            })

    if bm25_retriever:
        bm25_retriever.k = settings.BM25_FETCH_K
        logger.info(
            f"✅ Hybrid hazır | mode={settings.RETRIEVAL_MODE} "
            f"v_k={settings.VECTOR_FETCH_K} bm25_k={settings.BM25_FETCH_K} "
            f"rrf_k={settings.RRF_K}"
        )
    else:
        logger.warning("⚠️ Sadece Vector Search kullanılacak (BM25 yok)")

    def _owner_matches(meta_owner, user_id) -> bool:
        """Qdrant/BM25 owner_id string|int tutarsızlığını normalize et."""
        if user_id is None or meta_owner is None:
            return False
        return str(meta_owner) == str(user_id)

    def doc_key(doc) -> str:
        md = getattr(doc, "metadata", None) or {}
        return (
            md.get("chunk_id")
            or md.get("id")
            or f"{md.get('parent_id', '')}:{md.get('child_index', '')}:{doc.page_content[:120]}"
        )

    def reciprocal_rank_fusion(ranked_lists, *, key_fn, rrf_k=60, weights=None, top_n=20):
        if weights is None:
            weights = [1.0] * len(ranked_lists)
        scores = {}
        doc_map = {}
        for list_i, docs in enumerate(ranked_lists):
            w = weights[list_i]
            for rank, doc in enumerate(docs):
                kid = key_fn(doc)
                if not kid:
                    continue
                doc_map[kid] = doc
                scores[kid] = scores.get(kid, 0.0) + w * (1.0 / (rrf_k + rank + 1))
        ordered = sorted(scores, key=scores.get, reverse=True)
        return [doc_map[k] for k in ordered[:top_n]]

    class HybridRetriever(BaseRetriever):
        v_store: Any
        b_retriever: Any = None

        def retrieve(
                self,
                query: str,
                *,
                user_id: Optional[int] = None,
                route_topics: Optional[List[str]] = None,
                apply_topic_filter: bool = False,
        ) -> List[Document]:
            use_topic = bool(apply_topic_filter and route_topics)
            route_topics_list = list(route_topics or [])

            # --- 1) PRIVACY FILTER (her zaman) ---
            if user_id is not None:
                privacy_filter = Filter(
                    should=[
                        FieldCondition(
                            key="metadata.access_scope",
                            match=MatchValue(value="public"),
                        ),
                        FieldCondition(
                            key="metadata.owner_id",
                            match=MatchValue(value=str(user_id)),
                        ),
                    ]
                )
            else:
                privacy_filter = Filter(
                    must=[
                        FieldCondition(
                            key="metadata.access_scope",
                            match=MatchValue(value="public"),
                        ),
                    ]
                )

            # --- 2) TOPIC FILTER (soft) ---
            qdrant_filter = privacy_filter
            if use_topic:
                topic_or = Filter(
                    should=[
                        FieldCondition(
                            key="metadata.primary_topic",
                            match=MatchAny(any=route_topics_list),
                        ),
                        FieldCondition(
                            key="metadata.topics",
                            match=MatchAny(any=route_topics_list),
                        ),
                    ]
                )
                if user_id is not None:
                    qdrant_filter = Filter(
                        must=[
                            topic_or,
                            Filter(
                                should=[
                                    FieldCondition(
                                        key="metadata.access_scope",
                                        match=MatchValue(value="public"),
                                    ),
                                    FieldCondition(
                                        key="metadata.owner_id",
                                        match=MatchValue(value=str(user_id)),
                                    ),
                                ]
                            ),
                        ]
                    )
                else:
                    musts = list(privacy_filter.must or [])
                    musts.append(topic_or)
                    qdrant_filter = Filter(must=musts)

            mode = settings.RETRIEVAL_MODE  # vector | bm25 | hybrid

            # --- 3) Vector arama ---
            v_docs: List[Document] = []
            if mode in ("vector", "hybrid") or not self.b_retriever:
                try:
                    v_docs = self.v_store.similarity_search(
                        query,
                        k=settings.VECTOR_FETCH_K,
                        filter=qdrant_filter,
                    )
                except Exception as e:
                    logger.warning(f"Vector search hatası (filtreli): {e}")
                    v_docs = []

                if use_topic and len(v_docs) < 3:
                    logger.info("⚠️ Topic filter az sonuç verdi → privacy-only fallback")
                    try:
                        v_docs = self.v_store.similarity_search(
                            query,
                            k=settings.VECTOR_FETCH_K,
                            filter=privacy_filter,
                        )
                    except Exception as e:
                        logger.warning(f"Vector search hatası (fallback): {e}")
                    use_topic = False

            # --- 4) BM25 ---
            b_docs: List[Document] = []
            if mode in ("bm25", "hybrid") and self.b_retriever is not None:
                try:
                    b_docs_all = self.b_retriever.invoke(query)
                except Exception as e:
                    logger.warning(f"BM25 hatası: {e}")
                    b_docs_all = []
                b_docs = [
                    d for d in b_docs_all
                    if (
                               d.metadata.get("access_scope", "public") == "public"
                               or _owner_matches(d.metadata.get("owner_id"), user_id)
                       )
                       and (
                               not use_topic
                               or d.metadata.get("primary_topic") in route_topics_list
                               or any(t in (d.metadata.get("topics") or []) for t in route_topics_list)
                       )
                ]

            # --- 5) Mode / RRF ---
            if mode == "vector" or not self.b_retriever:
                return v_docs[: settings.HYBRID_TOP_N]
            if mode == "bm25":
                return b_docs[: settings.HYBRID_TOP_N]

            if not b_docs:
                return v_docs[: settings.HYBRID_TOP_N]
            if not v_docs:
                return b_docs[: settings.HYBRID_TOP_N]

            fused = reciprocal_rank_fusion(
                [v_docs, b_docs],
                key_fn=doc_key,
                rrf_k=settings.RRF_K,
                weights=[settings.VECTOR_WEIGHT, settings.BM25_WEIGHT],
                top_n=settings.HYBRID_TOP_N,
            )
            logger.info(
                f"🔀 hybrid: v={len(v_docs)} bm25={len(b_docs)} "
                f"fused={len(fused)} rrf_k={settings.RRF_K}"
            )
            return fused

        def _get_relevant_documents(
                self, query: str, *, run_manager=None
        ) -> List[Document]:
            return self.retrieve(query)

    hybrid_retriever = HybridRetriever(v_store=v_db, b_retriever=bm25_retriever)

    rerank_model = None
    if settings.ENABLE_RERANK:
        print("✨ Re-Ranker modeli yükleniyor (ilk seferde biraz sürebilir)...")
        try:
            from sentence_transformers.cross_encoder import CrossEncoder
            rerank_model = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")
        except Exception as e:
            print(f"⚠️ Re-Ranker modeli yüklenemedi, sadece Hybrid Search kullanılacak: {e}")
            rerank_model = None
    else:
        print("ℹ️ ENABLE_RERANK=false → hybrid ölçümü için reranker kapalı")

    qa_pr, c_pr = create_prompt()

    document_prompt = PromptTemplate(
        input_variables=["page_content", "source_label"],
        template="[Kaynak: {source_label}]\nİÇERİK: {page_content}",
    )

    class FullChain:
        def __init__(self, llm_client, prep_llm_client, retriever, reranker, qa_prompt, ctx_prompt, doc_prompt,
                     parent_index):
            self.llm = llm_client
            self.prep_llm = prep_llm_client  # ön-işleme için hızlı LLM
            self.parent_index = parent_index
            self.retriever = retriever
            self.reranker = reranker
            self.qa_prompt = qa_prompt
            self.ctx_prompt = ctx_prompt
            self.doc_prompt = doc_prompt

        def _expand_to_parents(self, docs, cap=2000, max_parents=3):
            out, seen = [], set()
            for d in docs:
                pid = d.metadata.get("parent_id")
                if not pid:
                    out.append(d)
                elif pid not in seen:
                    seen.add(pid)
                    kids = self.parent_index.get(pid)
                    if kids:
                        matched = {
                            x.metadata.get("child_index")
                            for x in docs
                            if x.metadata.get("parent_id") == pid
                        }
                        out.append(Document(
                            page_content=assemble_parent(kids, matched, cap),
                            metadata=dict(d.metadata),
                        ))
                    else:
                        out.append(d)
                if len(out) >= max_parents:
                    break
            return out

        # TEK çağrı: hem düzeltilmiş soru hem alternatifler aynı cevapta döner.
        def _prepare_queries(self, question: str, chat_history: List[Any], n: int = 1) -> List[str]:
            """Tek LLM çağrısında: geçmişe göre soruyu düzelt + n alternatif üret."""
            history_text = "\n".join([getattr(m, "content", str(m)) for m in chat_history])
            prompt = (
                f"Aşağıdaki görevi yap, yalnızca {n + 1} satır yaz, başka açıklama ekleme:\n"
                f"1. satır: Soruyu sohbet geçmişine göre bağımsız ve anlaşılır hale getir "
                f"(zamirleri çöz: 'onun', 'o madde', 'yukarıdaki' gibi).\n"
                f"2-{n + 1}. satır: 1. satırdaki sorunun mevzuat veritabanında aramak için "
                f"farklı kelime seçimli {n} alternatifi.\n"
                f"KESİNLİKLE olmayan madde numarası, kanun adı veya tarih UYDURMA.\n\n"
                f"Sohbet geçmişi: {history_text}\n"
                f"Soru: {question}"
            )
            try:
                resp = self.prep_llm.invoke(prompt)
                raw = getattr(resp, "content", str(resp)).strip()
                lines = [
                    _clean_line(q)
                    for q in raw.split("\n") if q.strip()
                ][: n + 1]
            except Exception as e:
                logger.warning(f"⚠️ Sorgu hazırlama hatası, orijinal soru kullanılacak: {e}")
                lines = []
            # Orijinal soruyu başa koy, tekrarları kaldır
            seen, unique = set(), []
            for q in [question] + lines:
                if q and q not in seen:
                    seen.add(q)
                    unique.append(q)
            return unique

        def _needs_decomposition(self, question: str) -> bool:
            """Sorunun birden fazla bağımsız alt soruya ihtiyacı var mı?"""
            q = question.lower()
            signals = [
                (" ve " in q and "?" in q),  # "... ve ...?" şeklinde
                ("hem " in q and " hem " in q),  # "hem X hem Y"
                ("ayrıca" in q),  # "ayrıca şunu da"
                (q.count("?") > 1),  # birden fazla soru işareti
                (" ile birlikte " in q),  # "X ile birlikte Y"
            ]
            return sum(signals) >= 2  # 2+ sinyal varsa karmaşık say

        def _decompose_question(self, question: str, chat_history: List[Any]) -> List[str]:
            """Karmaşık soruyu bağımsız alt sorulara böler. (prep_llm kullanır)"""
            history_text = "\n".join([getattr(m, "content", str(m)) for m in chat_history])
            prompt = (
                f"Aşağıdaki soruyu birbirinden bağımsız 2-3 alt soruya böl.\n"
                f"Her alt soru tek başına mevzuatta aranabilir olmalı.\n"
                f"KESİNLİKLE olmayan madde numarası veya kanun adı UYDURMA.\n"
                f"Yalnızca alt soruları yaz, her satıra bir tane. Açıklama ekleme.\n\n"
                f"Sohbet geçmişi: {history_text}\n"
                f"Soru: {question}"
            )
            try:
                resp = self.prep_llm.invoke(prompt)
                raw = getattr(resp, "content", str(resp)).strip()
                subs = [
                    _clean_line(q)
                    for q in raw.split("\n") if q.strip()
                ][:3]
                subs = [s for s in subs if s]
                return subs if subs else [question]
            except Exception as e:
                logger.warning(f"⚠️ Decomposition hatası, orijinal soru kullanılacak: {e}")
                return [question]

        def _hazirla(self, inputs: Dict[str, Any]):
            """invoke ve stream'in ortak hatti: sorgu hazirla, getir, rerank, context kur."""
            question: str = inputs.get("input", "")
            chat_history: List[Any] = inputs.get("chat_history", [])
            current_user_id: Optional[int] = inputs.get("current_user_id", None)
            _t0 = time.time()
            _t = _t0

            # ── Query Decomposition / Multi-Query ──────────────────────────
            # ── Query Decomposition / Multi-Query ──────────────────────────
            if rewrite_atla(question, chat_history):
                queries = [question]
                logger.info("⚡ Rewrite atlandi (soru net) - 1 LLM cagrisi tasarruf")
            elif self._needs_decomposition(question):
                sub_questions = self._decompose_question(question, chat_history)
                logger.info(f"🔀 Decomposition: {len(sub_questions)} alt soru → {sub_questions}")
                queries = list(dict.fromkeys(sub_questions))
            else:
                queries = self._prepare_queries(question, chat_history, n=1)
            if not queries:

                queries = [question]
            logger.info(f"🔍 {len(queries)} sorgu: {queries}")
            logger.info(f"[TIMING] prep (rewrite-decompose): {time.time()-_t:.1f}s")
            _t = time.time()

            # Topic routing — hazırlanmış ilk sorgu üzerinden
            search_query = queries[0]
            route = classify_topics(search_query)
            use_topic = should_apply_topic_filter(route, min_confidence=0.70)
            logger.info(
                f"🧭 route={route.topics} conf={route.confidence:.2f} "
                f"apply={use_topic} ({route.reason})"
            )

            k_rrf = 60
            all_scores: Dict[str, float] = {}
            all_docs_map: Dict[str, Any] = {}

            def _key(doc):
                md = doc.metadata or {}
                return (
                    md.get("chunk_id")
                    or f"{md.get('parent_id', '')}:{md.get('child_index', '')}:{doc.page_content[:120]}"
                )

            # Sorguları PARALEL getir
            def _fetch(q: str) -> List[Document]:
                return self.retriever.retrieve(
                    q,
                    user_id=current_user_id,
                    route_topics=route.topics,
                    apply_topic_filter=use_topic,
                )

            with ThreadPoolExecutor(max_workers=max(1, min(len(queries), 3))) as ex:
                q_results = list(ex.map(_fetch, queries))

            for q_docs in q_results:
                for rank, doc in enumerate(q_docs):
                    key = _key(doc)
                    all_scores[key] = all_scores.get(key, 0) + 1 / (k_rrf + rank + 1)
                    all_docs_map[key] = doc

            logger.info(f"[TIMING] retrieval (qdrant+bm25+rrf): {time.time()-_t:.1f}s")
            _t = time.time()
            sorted_keys = sorted(all_scores, key=lambda x: all_scores[x], reverse=True)
            docs = [all_docs_map[k] for k in sorted_keys[:10]]
            logger.info(f"🔀 multi-query RRF: {len(all_docs_map)} aday → top {len(docs)}")

            # Manuel Re-Ranking
            corrective_trigger = False
            if self.reranker and docs:
                try:
                    pairs = [[question, d.page_content] for d in docs]
                    rerank_scores = self.reranker.predict(pairs)
                    scored_docs = sorted(zip(rerank_scores, docs), key=lambda x: x[0], reverse=True)
                    best_score = float(scored_docs[0][0]) if scored_docs else -99.0

                    logger.info(f"📊 Rerank en iyi skor: {best_score:.2f}")

                    if best_score < -4.0:
                        # En iyi belge bile çok alakasız → corrective tetikle
                        logger.warning(
                            f"⚠️ Corrective RAG: en iyi skor {best_score:.2f} < -4.0 → alakasız belgeler")
                        corrective_trigger = True
                        docs = []
                    else:
                        docs = [d for score, d in scored_docs[:4] if score > -3.0]
                        if not docs:
                            logger.warning("⚠️ Re-Ranker yeterli güven puanı bulamadı, dökümanlar elendi.")
                            corrective_trigger = True
                except Exception as e:
                    logger.warning(f"⚠️ Re-ranking hatası, orijinal sıralama kullanılacak: {e}")
                    docs = docs[:6]
            else:
                docs = docs[:6]
            docs = self._expand_to_parents(docs)

            logger.info(f"[TIMING] rerank+expand: {time.time()-_t:.1f}s")
            _t = time.time()
            # ── Corrective RAG + Abstention ───────────────────────────────
            if not docs or corrective_trigger:
                reason = "alakasız belgeler" if corrective_trigger else "boş sonuç"
                logger.warning(f"⚠️ Corrective RAG tetiklendi ({reason}), fallback aramaya geçiliyor")
                fallback_docs = self.retriever.retrieve(
                    question,
                    user_id=current_user_id,
                    route_topics=None,
                    apply_topic_filter=False,
                )
                if fallback_docs:
                    docs = fallback_docs[:6]
                    docs = self._expand_to_parents(docs)
                    logger.info(f"✅ Fallback arama {len(docs)} belge buldu")
                else:
                    logger.warning("⚠️ Fallback da sonuç vermedi → abstention")
                    return {
                        "answer": (
                            "Bu soruyu yanıtlamak için sistemimizde yeterli mevzuat kaydı bulunamadı.\n\n"
                            "Lütfen şunlardan birini deneyin:\n"
                            "• Sorunuzu farklı kelimelerle ifade edin\n"
                            "• İlgili mevzuatın adını veya madde numarasını belirtin\n"
                            "• Konuyu daha genel bir ifadeyle sorun"
                        ),
                        "context": [],
                    }

            formatted_docs = []
            for d in docs:
                s_label = (
                    d.metadata.get("source_label")
                    or source_label(d.metadata)
                    or d.metadata.get("Mevzuat_Adi", "Bilinmeyen")
                )
                text = self.doc_prompt.format(
                    page_content=d.page_content,
                    source_label=s_label,
                )
                formatted_docs.append(text)

            context_text = "\n\n".join(formatted_docs)
            qa_prompt_filled = self.qa_prompt.format(input=question, context=context_text)
            logger.info(f"[TIMING] hazirla TOPLAM: {time.time()-_t0:.1f}s")
            return qa_prompt_filled, docs

        def invoke(self, inputs: Dict[str, Any]) -> Dict[str, Any]:
            qa_prompt_filled, docs = self._hazirla(inputs)
            try:
                answer_msg = self.llm.invoke(qa_prompt_filled)
            except Exception as e:
                if "RESOURCE_EXHAUSTED" in str(e) or "exceeded your current quota" in str(e):
                    logger.warning(f"⚠️ Kota hatasi cevap asamasinda: {str(e)[:120]}")
                raise
            answer_text = getattr(answer_msg, "content", str(answer_msg))

            return {"answer": answer_text, "context": docs}

        def stream(self, inputs: Dict[str, Any]):
            """Once kaynaklari, sonra cevabi parca parca dondurur.
            Ilk yield: {"type": "sources", "sources": [...]}
            Sonraki yield'ler: {"type": "chunk", "text": "..."}
            """
            qa_prompt_filled, docs = self._hazirla(inputs)

            # Kaynaklari topla (ask_question'daki mantigin aynisi)
            sources = []
            seen = set()
            for doc in docs:
                meta = doc.metadata or {}
                label = (
                    meta.get("source_label")
                    or source_label(meta)
                    or meta.get("Mevzuat_Adi", "Bilinmeyen")
                )
                if label in seen:
                    continue
                seen.add(label)
                sources.append({
                    "title": label,
                    "url": meta.get("source_url") or meta.get("url") or "",
                    "mevzuat_adi": meta.get("Mevzuat_Adi") or "",
                    "document_id": meta.get("document_id") or "",
                    "article": madde_label(meta) or "",
                    "snippet": (doc.page_content or "")[:200],
                })
            # Kaynaklar LLM'in ilk parcasi gelince gonderilir: cevap uretilemezse
            # (kota vb.) ekranda sahte KAYNAKLAR blogu kalmaz.
            _t = time.time()
            _first = True
            _kaynak_gonderildi = False
            for chunk in self.llm.stream(qa_prompt_filled):
                if _first:
                    logger.info(f"[TIMING] LLM ilk token: {time.time()-_t:.1f}s (hazirla sonrasi)")
                    _first = False
                text = getattr(chunk, "content", "") or ""
                if isinstance(text, list):
                    text = "".join(str(t) for t in text)
                if text:
                    if not _kaynak_gonderildi:
                        yield {"type": "sources", "sources": sources}
                        _kaynak_gonderildi = True
                    yield {"type": "chunk", "text": text}

    class ChainContainer:
        def __init__(self, fc):
            self.full_chain = fc

    full_chain = FullChain(
        llm_client=llm,
        prep_llm_client=prep_llm,
        retriever=hybrid_retriever,
        reranker=rerank_model,
        qa_prompt=qa_pr,
        ctx_prompt=c_pr,
        doc_prompt=document_prompt,
        parent_index=parent_index,
    )

    return ChainContainer(full_chain)