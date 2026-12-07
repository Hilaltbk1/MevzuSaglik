"""
Aşama 2 — birim seviyesinde izolasyon kontrolleri.
Çalıştırma: python -m pytest tests/test_isolation_unit.py -v
Canli API / Qdrant gerektirmez.
"""
from __future__ import annotations
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

# Retrievers icindeki mantigin kopyasi (import zinciri agir olmasin diye)
def _owner_matches(meta_owner, user_id) -> bool:
    if user_id is None or meta_owner is None:
        return False
    return str(meta_owner) == str(user_id)

chunks = [
    {"access_scope": "public", "owner_id": None, "text": "PUB"},
    {"access_scope": "private", "owner_id": "10", "text": "A_PRIV"},
    {"access_scope": "private", "owner_id": "20", "text": "B_PRIV"},
]

def visible_for(user_id):
    out = []
    for c in chunks:
        if c["access_scope"] == "public" or _owner_matches(c["owner_id"], user_id):
            out.append(c["text"])
    return out

def history_allowed(session_user_id, current_user_id) -> bool:
    return session_user_id == current_user_id

# --- [1] owner_id string/int eslesme ---

def test_owner_str_int_eslesir():
    assert _owner_matches("42", 42) is True

def test_owner_int_int_eslesir():
    assert _owner_matches(42, 42) is True

def test_farkli_owner_eslesmez():
    assert _owner_matches("42", 99) is False

def test_none_owner_eslesmez():
    assert _owner_matches(None, 1) is False

def test_none_user_eslesmez():
    assert _owner_matches("1", None) is False

# --- [2] erisim kurali ---

def test_user10_public_kendi_private():
    assert visible_for(10) == ["PUB", "A_PRIV"]

def test_user20_public_kendi_private():
    assert visible_for(20) == ["PUB", "B_PRIV"]

def test_anonim_sadece_public():
    assert visible_for(None) == ["PUB"]

def test_user20_a_private_gormez():
    assert "A_PRIV" not in visible_for(20)

def test_user10_b_private_gormez():
    assert "B_PRIV" not in visible_for(10)

# --- [3] history sahiplik kurali ---

def test_history_sahip_okuyabilir():
    assert history_allowed(1, 1) is True

def test_history_baska_user_engellenir():
    assert history_allowed(1, 2) is False

def test_history_none_engellenir():
    assert history_allowed(None, 1) is False