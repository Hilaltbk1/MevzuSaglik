"""Kaynak -> PDF indirme linki cozumleyici.

Eski corpus chunk'larinda metadata.document_id YOKTUR (sadece yeni yuklenenlerde var).
DB'de documents.title == Qdrant Mevzuat_Adi oldugu icin baslik uzerinden bulunur.
storage_path'i dolu olmayan (PDF yuklenmemis) belgeler icin "" doner -> frontend link basmaz.
Sonuclar surec icinde cache'lenir.
"""
from __future__ import annotations

_title_map: dict = {}


def resolve_download_url(db, mevzuat_adi, document_id=None) -> str:
    if document_id:
        return f"/add_documents/download/{document_id}"
    if not mevzuat_adi:
        return ""
    key = str(mevzuat_adi).strip()
    if not key:
        return ""

    if key not in _title_map:
        doc_id = None
        try:
            from sqlalchemy import func
            from backend.schemas.document_model import DocumentModel

            row = (
                db.query(DocumentModel)
                .filter(
                    func.lower(func.btrim(DocumentModel.title)) == func.lower(key),
                    DocumentModel.status != "deleted",
                    DocumentModel.storage_path.isnot(None),
                )
                .first()
            )
            if row:
                doc_id = str(row.id)
                _title_map[key] = doc_id
            else:
                print(f"[doc_links] eslesmedi: '{key}'")
        except Exception as e:
            print(f"doc_links cozumleme hatasi ({key}): {e}")

    doc_id = _title_map.get(key)
    return f"/add_documents/download/{doc_id}" if doc_id else ""