"""Aşama 6 - kapsam kontrolü (topic_router) birim testleri.

Saf kural tabanlı: LLM, Qdrant veya DB gerektirmez.
Çalıştırma: python -m pytest tests/test_scope.py -v
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from backend.services.topic_router import (
    TopicRoute,
    classify_topics,
    should_apply_topic_filter,
)



def test_bos_soru():
    r = classify_topics("")
    assert r.topics == []
    assert r.confidence == 0.0
    assert r.reason == "empty"

def test_bosluk_soru():
    r = classify_topics("   ")
    assert r.reason == "empty"

def test_anahtar_kelime_yok():
    r = classify_topics("xyzzy qwerty foo bar")
    assert r.topics == []
    assert r.reason == "no_keyword_hit"

def test_hasta_haklari_sorusu():
    r = classify_topics("hasta hakları yönetmeliği nedir")
    assert "calisanlar_hasta_haklari" in r.topics
    assert r.confidence >= 0.75

def test_tek_kelime_confidence_075():
    r = classify_topics("ambulans nereden çağrılır")
    assert r.topics == ["acil_saglik"]
    assert r.confidence == 0.75

def test_top_k_ikiyle_sinirli():
    r = classify_topics("hastanedeki hekimin reçete ve hasta hakları yükümlülüğü", top_k=2)
    assert len(r.topics) <= 2



def test_filtre_bos_topics():
    route = TopicRoute(topics=[], confidence=0.95, reason="test")
    assert should_apply_topic_filter(route) is False

def test_filtre_dusuk_confidence():
    route = TopicRoute(topics=["acil_saglik"], confidence=0.50, reason="test")
    assert should_apply_topic_filter(route) is False

def test_filtre_genel_kapali():
    route = TopicRoute(topics=["genel"], confidence=0.95, reason="test")
    assert should_apply_topic_filter(route) is False

def test_filtre_guvenli_hit_acik():
    route = TopicRoute(topics=["acil_saglik"], confidence=0.90, reason="test")
    assert should_apply_topic_filter(route) is True

def test_sinir_degeri_070():
    route = TopicRoute(topics=["acil_saglik"], confidence=0.70, reason="test")
    assert should_apply_topic_filter(route) is True
    route2 = TopicRoute(topics=["acil_saglik"], confidence=0.69, reason="test")
    assert should_apply_topic_filter(route2) is False