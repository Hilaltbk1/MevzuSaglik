"""Supabase Storage yardimcilari - PDF orijinallerini kalici depolamaya yazar."""
from __future__ import annotations

import os
from typing import Optional

from backend.logger import logger

BUCKET_NAME = "documents"
_client = None


def _get_client():
    """Supabase client'i tek sefer olustur, sonra yeniden kullan."""
    global _client
    if _client is not None:
        return _client

    url = os.getenv("SUPABASE_URL", "").strip()
    key = os.getenv("SUPABASE_SERVICE_KEY", "").strip()
    if not url or not key:
        logger.warning("SUPABASE_URL / SUPABASE_SERVICE_KEY tanimli degil, depo atlanacak")
        return None

    from supabase import create_client
    _client = create_client(url, key)
    return _client


def upload_document(scope: str, doc_id: str, filename: str, content: bytes) -> Optional[str]:
    """PDF'i bucket'a yazar, storage_path dondurur. Hata olursa None."""
    try:
        client = _get_client()
        if not client:
            return None

        path = f"{scope}/{doc_id}_{filename}"
        client.storage.from_(BUCKET_NAME).upload(
            path,
            content,
            {"content-type": "application/pdf", "upsert": "true"},
        )
        logger.info(f"Storage'a yuklendi: {path}")
        return path
    except Exception as e:
        logger.error(f"Storage yukleme hatasi ({filename}): {e}")
        return None


def delete_document(storage_path: Optional[str]) -> bool:
    """Belgeyi bucket'tan siler (yol yoksa sessizce gecer)."""
    if not storage_path:
        return False
    try:
        client = _get_client()
        if not client:
            return False
        client.storage.from_(BUCKET_NAME).remove([storage_path])
        logger.info(f"Storage'dan silindi: {storage_path}")
        return True
    except Exception as e:
        logger.error(f"Storage silme hatasi ({storage_path}): {e}")
        return False

def get_document_bytes(storage_path):
    """Storage'dan belge icerigini byte olarak dondurur. Hata olursa None."""
    if not storage_path:
        return None
    client = _get_client()
    if not client:
        return None
    try:
        data = client.storage.from_(BUCKET_NAME).download(storage_path)
        return data or None
    except Exception as e:
        print(f"Storage indirme hatasi ({storage_path}): {e}")
        return None
