"""Storage'daki tum PDF'leri geri indirip dogrular:
- dosya var mi, %PDF imzasi var mi, boyut ne kadar
Sadece okuma; hicbir sey degistirmez. (Supabase client, .env gerekir)
"""
import os
from pathlib import Path

def read_text_any_encoding(p):
    raw = p.read_bytes()
    if raw.startswith(b"\xff\xfe") or raw.startswith(b"\xfe\xff"):
        return raw.decode("utf-16")
    for enc in ("utf-8-sig", "utf-8", "latin-1"):
        try: return raw.decode(enc)
        except UnicodeDecodeError: continue
    return raw.decode("latin-1", errors="ignore")

def load_env():
    for p in [Path(".env"), Path("../.env")]:
        if not p.exists(): continue
        for line in read_text_any_encoding(p).splitlines():
            line = line.strip().lstrip("\ufeff").strip()
            if line.lower().startswith("export "): line = line[7:]
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                k = k.strip()
                if k: os.environ.setdefault(k, v.strip().strip('"').strip("'"))

load_env()
from supabase import create_client
sb = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_KEY"])

r = (sb.table("documents")
       .select("title,storage_path")
       .eq("status", "ready")
       .not_.is_("storage_path", "null")
       .order("title")
       .execute())
rows = r.data or []
print(f"Kontrol edilecek belge: {len(rows)}\n")

ok, bozuk, hata = [], [], []
for x in rows:
    path = x["storage_path"].strip()
    title = x["title"][:50]
    try:
        data = sb.storage.from_("documents").download(path)
        if not data:
            hata.append(f"{title} | bos yanit")
            print(f"  HATA {title}")
            continue
        if data[:5] == b"%PDF-":
            ok.append((title, len(data)))
            print(f"  OK   {title}  ({len(data)//1024} KB)")
        else:
            bozuk.append(f"{title} | PDF imzasi yok, ilk bayt: {data[:10]!r}")
            print(f"  BOZUK {title}")
    except Exception as e:
        hata.append(f"{title} | {str(e)[:80]}")
        print(f"  HATA {title}")

print("\n========== SONUC ==========")
print(f"Dogru PDF: {len(ok)}")
print(f"PDF imzasi olmayan: {len(bozuk)}")
for b in bozuk: print(f"  - {b}")
print(f"Indirme hatasi: {len(hata)}")
for h in hata: print(f"  - {h}")