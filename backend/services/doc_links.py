"""Kaynak -> PDF indirme linki cozumleyici.

Eski corpus chunk'larinda metadata.document_id YOKTUR (sadece yeni yuklenenlerde var).
DB'de documents.title == Qdrant Mevzuat_Adi oldugu icin baslik uzerinden bulunur.
storage_path'i dolu olmayan (PDF yuklenmemis) belgeler icin "" doner -> frontend link basmaz.
Sonuclar surec icinde cache'lenir.
"""
from __future__ import annotations

_title_map: dict = {}


def resolve_download_url(db, mevzuat_adi, document_id=None) -> str:
    # Yeni yuklenen belgelerde chunk metadata'sinda document_id var -> direkt kullan
    if document_id:
        return f"/add_documents/download/{document_id}"

    if not mevzuat_adi:
        return ""
    key = str(mevzuat_adi).strip()
    if not key:
        return ""

    if key in _title_map:
        doc_id = _title_map[key]
    else:
        doc_id = None
        try:
            from backend.schemas.document_model import DocumentModel

            row = (
                db.query(DocumentModel)
                .filter(
                    DocumentModel.title == key,
                    DocumentModel.status != "deleted",
                    DocumentModel.storage_path.isnot(None),
                )
                .first()
            )
            if row:
                doc_id = str(row.id)
        except Exception as e:
            print(f"doc_links cozumleme hatasi ({key}): {e}")
        _title_map[key] = doc_id

    return f"/add_documents/download/{doc_id}" if doc_id else ""