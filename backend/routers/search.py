from __future__ import annotations
import json
import traceback
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from google.api_core.exceptions import ResourceExhausted
from backend.database.db_setup import get_db
from backend.dependencies.auth import get_current_user
from backend.dependencies.quota import check_daily_quota
from backend.logger import logger
from backend.schemas.query_model import QueryResponse, QueryRequest
from backend.services.session import ask_question
from backend.services.embedding_guard import EmbeddingCircuitOpenError
router = APIRouter(prefix="/search", tags=["Soru Sorma İşlemleri"])

class ChatRequest(BaseModel):
    message: str
    session_uuid: str

@router.post("/ask", response_model=QueryResponse)
def create_query(
request: QueryRequest,
db: Session = Depends(get_db),
current_user=Depends(get_current_user),
):
    from backend.schemas.tenant_model import TenantModel
    from backend.services.metrics import log_metric
    import time

    tenant = db.query(TenantModel).filter_by(id=current_user.tenant_id, is_active=True).first()
    check_daily_quota(tenant, current_user.username, db)

    t0 = time.monotonic()
    try:
        result = ask_question(
            db,
            request,
            tenant_id=current_user.tenant_id,
            user_id=current_user.id,
        )
        if not result:
            log_metric(
                user_id=current_user.id, tenant_id=current_user.tenant_id,
                event_type="ask", success=False,
                latency_ms=int((time.monotonic() - t0) * 1000),
                error_kind="no_answer",
            )
            raise HTTPException(status_code=400, detail="Cevap üretilemedi.")
        log_metric(
            user_id=current_user.id, tenant_id=current_user.tenant_id,
            event_type="ask", success=True,
            latency_ms=int((time.monotonic() - t0) * 1000),
            no_source=(not getattr(result, "sources", None)),
        )
        return result

    except HTTPException:
        raise
    except EmbeddingCircuitOpenError:
        raise HTTPException(status_code=503,
                            detail="Sistem geçici olarak meşgul. Lütfen birkaç dakika sonra tekrar deneyin.")
    except ResourceExhausted as e:

        raise _kota_hatasi(e)

    except Exception as e:

        if "RESOURCE_EXHAUSTED" in str(e) or "exceeded your current quota" in str(e):
            raise _kota_hatasi(e)
        logger.error(f"RAG hatası: {traceback.format_exc()}")
        log_metric(
            user_id=current_user.id, tenant_id=current_user.tenant_id,
            event_type="ask", success=False,
            latency_ms=int((time.monotonic() - t0) * 1000),
            error_kind=type(e).__name__,
        )

    raise HTTPException(status_code=500, detail="Sunucu hatası oluştu.")

@router.post("/chat")
def chat(
    request: ChatRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    from backend.services.Retrievers import retrieval_chain
    from backend.schemas.tenant_model import TenantModel
    from backend.schemas.session_model import SessionModel
    from backend.schemas.message_model import MessageModel
    from backend.database import crud
    from backend.services.metrics import log_metric
    from google.api_core.exceptions import ResourceExhausted
    from fastapi import HTTPException  # büyük ihtimalle zaten var
    import time
    start = time.time()
    tenant = db.query(TenantModel).filter_by(id=current_user.tenant_id, is_active=True).first()
    check_daily_quota(tenant, current_user.username, db)
    user_input = request.message
    if not user_input:
        raise HTTPException(status_code=400, detail="Mesaj gerekli")

    # Oturumu bul (frontend'in gonderdigi uuid ile)
    session = db.query(SessionModel).filter_by(
        session_uuid=request.session_uuid
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı")

    if session.tenant_id != current_user.tenant_id or session.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Bu oturuma erişim yetkiniz yok.")

    log_metric(user_id=current_user.id, tenant_id=current_user.tenant_id, event_type="chat")

    # Selamlama / kapsam kapisi: arama yapmadan cevapla (kaynak gonderme)
    from backend.services.scope import greeting_response, quick_classify, Scope
    _hazir = greeting_response(user_input)
    if not _hazir and quick_classify(user_input).scope is Scope.OUT_OF_SCOPE:
        _hazir = (
            "Bu soru sağlık mevzuatı kapsamı dışında. Ben kanun, yönetmelik, tebliğ ve "
            "uygulama rehberleri hakkında kaynaklı yanıt verebilirim. Sorunuzu mevzuatla "
            "ilgili biçimde yeniden ifade eder misiniz? "
            "Örn: 'Hemşirelik yönetmeliğine göre nöbet süresi kaç saattir?'"
        )
    if _hazir:
        crud.create_message(db, session.id, user_input, "human")
        crud.create_message(db, session.id, _hazir, "ai")
        db.commit()
        return {"response": _hazir}

    try:
        # Onceki mesajlardan sohbet gecmisi kur
        past = crud.read_messages_by_session(db, session.id)
        chat_history = []
        for m in past[-10:]:  # son 10 mesaj yeter
            cls = "human" if m.sender_type == "human" else "ai"
            chat_history.append((cls, m.content))

        container = retrieval_chain()
        response = container.full_chain.invoke({
            "input":           user_input,
            "chat_history":    chat_history,
            "current_user_id": current_user.id,
        })

        answer = response["answer"]

        # Kalici kayit: kullanici mesaji + cevap
        crud.create_message(db, session.id, user_input, "human")
        crud.create_message(db, session.id, answer, "ai")
        log_metric(
            user_id=current_user.id,
            tenant_id=current_user.tenant_id,
            event_type="chat_latency",
            success=True,
            latency_ms=int((time.time() - start) * 1000),
        )
        db.commit()
        return {"response": answer}
    except HTTPException:
        raise
    except ResourceExhausted as e:

        raise _kota_hatasi(e)

    except Exception as e:

        if "RESOURCE_EXHAUSTED" in str(e) or "exceeded your current quota" in str(e):

            raise _kota_hatasi(e)
        logger.error(f"Chat hatası: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Sunucu hatası: {str(e)}")

@router.post("/chat/stream")
def chat_stream(
    request: ChatRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Cevabi NDJSON olarak parca parca dondurur.
    Her satir bir JSON: {"type":"chunk","text":...} | {"type":"done"} | {"type":"error","detail":...}
    Kota kontrolu stream baslamadan once yapilir -> 429 duzgun HTTP hatasi olarak doner.
    """
    from backend.services.Retrievers import retrieval_chain
    from backend.schemas.tenant_model import TenantModel
    from backend.schemas.session_model import SessionModel
    from backend.database import crud
    from backend.services.metrics import log_metric
    import time

    start = time.time()
    tenant = db.query(TenantModel).filter_by(id=current_user.tenant_id, is_active=True).first()
    check_daily_quota(tenant, current_user.username, db)
    user_input = request.message
    if not user_input:
        raise HTTPException(status_code=400, detail="Mesaj gerekli")

    session = db.query(SessionModel).filter_by(session_uuid=request.session_uuid).first()
    if not session:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı")

    if session.tenant_id != current_user.tenant_id or session.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Bu oturuma erişim yetkiniz yok.")

    # Onceki mesajlardan sohbet gecmisi kur
    past = crud.read_messages_by_session(db, session.id)
    chat_history = []
    for m in past[-10:]:
        cls = "human" if m.sender_type == "human" else "ai"
        chat_history.append((cls, m.content))

    log_metric(user_id=current_user.id, tenant_id=current_user.tenant_id, event_type="chat")

    def event_gen():

        full_answer = []
        ai_msg = None  # YENI
        last_save = time.time()  # YENI

        try:
            container = retrieval_chain()

            for piece in container.full_chain.stream({
                "input": user_input,
                "chat_history": chat_history,
                "current_user_id": current_user.id,
            }):

                # stream artik sozluk donduruyor: once sources, sonra chunk'lar
                if isinstance(piece, dict) and piece.get("type") == "sources":

                    from backend.services.doc_links import resolve_download_url

                    for s in piece.get("sources", []):

                        if not s.get("url"):
                            s["url"] = resolve_download_url(
                                db,
                                s.get("mevzuat_adi") or s.get("title"),
                                s.get("document_id"),
                            )

                    yield json.dumps(piece, ensure_ascii=False) + "\n"
                    continue

                text = piece.get("text", "") if isinstance(piece, dict) else str(piece)

                if text:
                    full_answer.append(text)

                    if ai_msg is None:
                        ai_msg = crud.create_message(db, session.id, text, "ai")
                        db.commit()
                        last_save = time.time()

                    elif time.time() - last_save > 5:
                        crud.update_message(db, ai_msg.id, "".join(full_answer))
                        db.commit()
                        last_save = time.time()

                    yield json.dumps({"type": "chunk", "text": text}, ensure_ascii=False) + "\n"

            # Kalici kayit: cevap
            answer = "".join(full_answer)

            # Kalici kayit: cevabin son hali
            if ai_msg is not None:
                crud.update_message(db, ai_msg.id, answer)
            else:
                crud.create_message(db, session.id, answer, "ai")

            log_metric(
                user_id=current_user.id,
                tenant_id=current_user.tenant_id,
                event_type="chat_latency",
                success=True,
                latency_ms=int((time.time() - start) * 1000),
            )

            db.commit()
            yield json.dumps({"type": "done"}) + "\n"

        except ResourceExhausted:
            logger.warning("⚠️ Kota hatasi stream sirasinda")
            yield json.dumps({"type": "error", "detail": "kota"}, ensure_ascii=False) + "\n"

        except Exception:
            logger.error(f"Stream hatası: {traceback.format_exc()}")
            yield json.dumps({"type": "error", "detail": "sunucu"}, ensure_ascii=False) + "\n"

    # Selamlama / kapsam kapisi: arama yapmadan, kaynak gondermeden cevapla
    from backend.services.scope import greeting_response, quick_classify, Scope
    _hazir = greeting_response(user_input)
    if not _hazir and quick_classify(user_input).scope is Scope.OUT_OF_SCOPE:
        _hazir = (
            "Bu soru sağlık mevzuatı kapsamı dışında. Ben kanun, yönetmelik, tebliğ ve "
            "uygulama rehberleri hakkında kaynaklı yanıt verebilirim. Sorunuzu mevzuatla "
            "ilgili biçimde yeniden ifade eder misiniz? "
            "Örn: 'Hemşirelik yönetmeliğine göre nöbet süresi kaç saattir?'"
        )
    if _hazir:
        crud.create_message(db, session.id, user_input, "human")
        crud.create_message(db, session.id, _hazir, "ai")
        db.commit()
        def _hizli_cevap():
            yield json.dumps({"type": "chunk", "text": _hazir}, ensure_ascii=False) + "\n"
            yield json.dumps({"type": "done"}, ensure_ascii=False) + "\n"
        return StreamingResponse(
            _hizli_cevap(),
            media_type="application/x-ndjson",
            headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
        )

    # Soruyu stream baslamadan kaydet: baglanti kopsa da soru kaybolmasin
    crud.create_message(db, session.id, user_input, "human")
    db.commit()

    return StreamingResponse(
        event_gen(),
        media_type="application/x-ndjson",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
def _kota_hatasi(e: Exception) -> HTTPException:
    return HTTPException(
        status_code=429,
        detail="Kota sınırına ulaşıldı. Lütfen 1 dakika bekleyip tekrar deneyin.",
    )