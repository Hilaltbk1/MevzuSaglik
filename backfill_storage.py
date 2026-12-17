"""
Backfill v4: eski corpus PDF'lerini Supabase Storage'a yukler.
Eslestirme Qdrant chunk metadata'sindaki GERCEK dosya adina (Mevzuat_Adi) gore yapilir,
DB basligina degil - cunku bazi DB basliklari bozuk ("T.C.", "2", "EK1" gibi).

Qdrant'a YAZMAZ, sadece okur.

Kullanim: py backfill_storage.py
Gerekli: .env'de SUPABASE_URL, SUPABASE_SERVICE_KEY, QDRANT_HOST, QDRANT_API_KEY
"""

import os
import re
import sys
from pathlib import Path

# ── AYARLAR ───────────────────────────────────────────────────────────
PDF_FOLDERS = [
    r"C:\Users\hilal\OneDrive\Desktop\MevzuSağlık\MevzuSaglik\PDF",
    r"C:\Users\hilal\Downloads",
    r"C:\Users\hilal\Downloads\MevzuSaglik-main\MevzuSaglik-main",
]
BUCKET_NAME = "documents"
ATLA_KLASORLER = ("venv", ".venv", "node_modules", "site-packages", "__pycache__")
MAX_UPLOAD_MB = 45  # Supabase free tier simple upload ~50MB, guvenli sinir
# ──────────────────────────────────────────────────────────────────────

def norm(s: str) -> str:
    s = s.lower().strip()
    if s.endswith(".pdf"):
        s = s[:-4]
    table = str.maketrans({"ı": "i", "ş": "s", "ğ": "g", "ü": "u", "ö": "o", "ç": "c"})
    s = s.translate(table)
    return re.sub(r"[^a-z0-9]", "", s)

def safe_key(name: str) -> str:
    return re.sub(r"[^A-Za-z0-9._-]", "_", name.strip().replace(" ", "_"))

def read_text_any_encoding(p: Path) -> str:
    raw = p.read_bytes()
    if raw.startswith(b"\xff\xfe") or raw.startswith(b"\xfe\xff"):
        return raw.decode("utf-16")
    for enc in ("utf-8-sig", "utf-8", "latin-1"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("latin-1", errors="ignore")

def load_env():
    for p in [Path(".env"), Path("../.env")]:
        if not p.exists():
            continue
        for line in read_text_any_encoding(p).splitlines():
            line = line.strip().lstrip("\ufeff").strip()
            if line.lower().startswith("export "):
                line = line[7:]
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                k = k.strip()
                v = v.strip().strip('"').strip("'")
                if k:
                    os.environ.setdefault(k, v)
        print(f".env okundu: {p.resolve()}")

def main():
    load_env()
    needed = ["SUPABASE_URL", "SUPABASE_SERVICE_KEY", "QDRANT_HOST", "QDRANT_API_KEY"]
    vals = {k: os.getenv(k, "").strip() for k in needed}
    for k, v in vals.items():
        print(f"{k}: {'var' if v else 'YOK'}")
    if any(not v for v in vals.values()):
        sys.exit("HATA: eksik env. Eksikleri .env'e ekle (HF Secrets'tan kopyala).")

    from supabase import create_client
    from qdrant_client import QdrantClient
    from qdrant_client.models import Filter, FieldCondition, MatchValue

    sb = create_client(vals["SUPABASE_URL"], vals["SUPABASE_SERVICE_KEY"])
    qc = QdrantClient(url=vals["QDRANT_HOST"], api_key=vals["QDRANT_API_KEY"], timeout=120)

    # 1) Qdrant'tan gercek dosya adlari -> document_id haritasi
    print("\nQdrant taramasi (bu birkaç dakika surebilir)...")
    qdrant_files = {}  # norm(dosya adi) -> document_id
    offset = None
    scanned = 0
    while True:
        points, offset = qc.scroll(
            collection_name="mevzu_saglik_docs_v2",
            limit=1000,
            with_payload=True,
            offset=offset,
        )
        for pt in points:
            pl = pt.payload or {}
            m = pl.get("metadata") if isinstance(pl.get("metadata"), dict) else pl
            fname = (m or {}).get("Mevzuat_Adi") or (m or {}).get("Dosya_Adi")
            did = (m or {}).get("document_id") or pl.get("document_id")
            if fname and did:
                key = norm(str(fname))
                if key and key not in qdrant_files:
                    qdrant_files[key] = str(did)
        scanned += len(points)
        print(f"  {scanned} point tarandi, {len(qdrant_files)} benzersiz dosya...")
        if offset is None:
            break
    print(f"Qdrant'ta {len(qdrant_files)} benzersiz gercek dosya adi bulundu")

    # 2) DB'de storage_path'i bos olanlar
    res = sb.table("documents").select("id,title,storage_path").is_("storage_path", "null").execute()
    rows = {str(r["id"]): r for r in (res.data or [])}
    print(f"DB'de storage_path'i bos {len(rows)} belge var")

    # 3) Yerel PDF'leri topla ve eslestir
    pdfs = []
    for folder in PDF_FOLDERS:
        p = Path(folder)
        if not p.exists():
            print(f"UYARI: klasor yok, atlandi: {folder}")
            continue
        for f in p.rglob("*.pdf"):
            if any(part in ATLA_KLASORLER for part in f.parts):
                continue
            pdfs.append(f)
    print(f"Yerelde {len(pdfs)} PDF bulundu")

    uploaded, too_big, no_db, no_qdrant = 0, [], [], []

    for f in pdfs:
        did = qdrant_files.get(norm(f.name))
        if not did:
            no_qdrant.append(f.name)
            continue
        row = rows.get(did)
        if not row:
            no_db.append(f.name)
            continue
        size_mb = f.stat().st_size / (1024 * 1024)
        if size_mb > MAX_UPLOAD_MB:
            too_big.append(f"{f.name} ({size_mb:.0f} MB)")
            continue
        path = f"public/{did}_{safe_key(f.name)}"
        try:
            sb.storage.from_(BUCKET_NAME).upload(
                path,
                f.read_bytes(),
                {"content-type": "application/pdf", "upsert": "true"},
            )
            sb.table("documents").update({"storage_path": path}).eq("id", did).execute()
            rows.pop(did, None)
            uploaded += 1
            print(f"  OK  {f.name}")
        except Exception as e:
            print(f"  HATA {f.name}: {e}")

    print("\n========== RAPOR ==========")
    print(f"Storage'a yuklenen: {uploaded}")
    print(f"Boyutu buyuk, atlandi (> {MAX_UPLOAD_MB} MB): {len(too_big)}")
    for t in too_big:
        print(f"  - {t}")
    print(f"Qdrant'ta karsiligi olmayan yerel PDF: {len(no_qdrant)}")
    for t in no_qdrant[:10]:
        print(f"  - {t}")
    left = len(rows)
    print(f"storage_path'i hala bos DB kaydi (PDF yok ya da Qdrant chunk'u yok): {left}")
    if left <= 60:
        print("(Bunlarin cogu 'T.C.', '2', 'EK1' gibi bozuk baslikli oluk/cop kayit olabilir -")
        print(" silme temizligini ayri adimda yapacagiz.)")

if __name__ == "__main__":
    main()