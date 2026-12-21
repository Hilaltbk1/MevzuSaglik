from __future__ import annotations
import sys
import os

# .env dosyasını yükle (root dizindeki .env'yi bul)
from dotenv import load_dotenv
from backend.schemas.metric_model import MetricEventModel  # noqa: F401
from fastapi.responses import FileResponse, HTMLResponse
from fastapi import Request, HTTPException
# Ana dizindeki .env dosyasını bul
root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
env_path = os.path.join(root_dir, ".env")
load_dotenv(env_path)

current_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.append(current_dir)
sys.path.append(os.path.dirname(current_dir))

from backend.app_utils import create_app
from backend.database.base import Base
from backend.database.db_setup import engine
from backend.dependencies.auth import get_current_tenant
from fastapi import Depends

# Tüm modelleri import et ki Base.metadata.create_all çalışsın
from backend.schemas.tenant_model import TenantModel
from backend.schemas.user_model import UserModel
from backend.schemas.session_model import SessionModel
from backend.schemas.message_model import MessageModel
from backend.schemas.log_model import LogModel

# Qdrant/gRPC patch
def patch_grpc_type_error():
    try:
        import grpc
        if not hasattr(grpc, 'UpdateMode'):
            class MockUpdateMode: pass
            grpc.UpdateMode = MockUpdateMode
    except ImportError:
        pass

patch_grpc_type_error()

print("Tablolar kontrol ediliyor/oluşturuluyor...")
import sqlalchemy
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
import socket
socket.setdefaulttimeout(10)  # Global socket timeout

try:
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    print("✅ Database bağlantısı başarılı")
    Base.metadata.create_all(bind=engine)
except OperationalError as e:
    print(f"⚠️  Database bağlantı hatası: {e}")
    print("⚠️  Uygulama database olmadan çalışacak")
except Exception as e:
    print(f"⚠️  Database hatası: {e}")
    print("⚠️  Uygulama database olmadan çalışacak")

from backend.logger import logger


# Environment variable kontrolü
REQUIRED_VARS = ["DATABASE_URL", "GOOGLE_API_KEY", "QDRANT_HOST", "QDRANT_API_KEY", "TENANT_API_KEY"]
missing = [v for v in REQUIRED_VARS if not os.getenv(v)]
if missing:
    logger.warning(f"Eksik environment variable'lar: {', '.join(missing)}")

app = create_app()
import threading

def _rag_warmup():
    """RAG zincirini arka planda yükle; sunucu acilisle beklemez."""
    try:
        from backend.services.Retrievers import retrieval_chain
        retrieval_chain()
        print("✅ RAG zinciri arka planda yüklendi")
    except Exception as e:
        print(f"⚠️ RAG zinciri yüklenemedi: {e}")

@app.on_event("startup")
def startup_warmup():
    threading.Thread(target=_rag_warmup, daemon=True).start()
# Gradio integration removed - This is a pure FastAPI HTML application.

import csv
from datetime import datetime
from fastapi import Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# =========================
# USAGE LOGGING (TÜBİTAK H2.3)
# =========================
LOG_FILE = "usage_logs.csv"

def log_usage(user_id="Anonymous"):
    """Kullanım istatistiklerini KVKK'ya uygun şekilde kaydeder."""
    file_exists = os.path.isfile(LOG_FILE)
    try:
        with open(LOG_FILE, "a", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            if not file_exists:
                writer.writerow(["timestamp", "user_id"])
            writer.writerow([datetime.now().strftime("%Y-%m-%d %H:%M:%S"), user_id])
    except Exception as e:
        print(f"Loglama hatası: {e}")



# Static files için birden fazla path deneyelim
# Static files (React build) - birden fazla path dene
for static_path in ["frontend/build/static", "../frontend/build/static", "/app/frontend/build/static"]:
    try:
        app.mount("/static", StaticFiles(directory=static_path), name="static")
        print(f"✓ Static mount: {static_path}")
        break
    except Exception:
        continue
else:
    print("Static files dizini bulunamadı")

# Test endpoint'i - API key gerektirmez
@app.get("/test")
def test_endpoint():
    return {
        "status": "ok",
        "message": "Backend çalışıyor",
        "cors_test": "Bu endpoint CORS için test edilebilir",
        "collection_name": "mevzu_saglik_docs",  # Yeni kod kontrolü
        "version": "2.0"  # Version kontrolü
    }

# API key test endpoint'i (geçici olarak comment out)
# @app.get("/test-auth")
# def test_auth_endpoint(tenant=Depends(get_current_tenant)):
#     return {
#         "status": "ok",
#         "message": "Authentication başarılı",
#         "tenant": tenant.name if hasattr(tenant, 'name') else "Tenant bilgisi"
#     }

@app.get("/{full_path:path}")
def catch_all(full_path: str):
    # API yollarını asla yakalama (router'lar onları halleder)
    if full_path.startswith(("api/", "docs", "openapi", "redoc", "static/", "test")):
        raise HTTPException(status_code=404, detail="Not found")

    # Önce dosyanın kendisi var mi (build asset'leri, favicon vs.)
    # Gizli dosyalara ve dizin_disi yollara izin verme (path traversal + .git/.env taramalari)
    if ".." in full_path or any(part.startswith(".") for part in full_path.split("/")):
        raise HTTPException(status_code=404, detail="Not found")

    # Once dosyanin kendisi var mi (build asset'leri, favicon vs.)
    base = os.path.realpath(os.path.join("frontend", "build"))
    candidate = os.path.realpath(os.path.join(base, full_path))
    if candidate == base or candidate.startswith(base + os.sep):
        if os.path.isfile(candidate):
            return FileResponse(candidate)

    # Yoksa React'e ver (SPA - ic router'lar React tarafinda cozulur)
    try:
        with open("frontend/build/index.html", "r", encoding="utf-8") as f:
            html_content = f.read()
    except Exception:
        try:
            with open("../frontend/build/index.html", "r", encoding="utf-8") as f:
                html_content = f.read()
        except Exception:
            return FileResponse("index.html")

    backend_url = os.getenv("BACKEND_URL", "").strip()
    inject = (
        f'<script>'
        + (f'window.__BACKEND_URL__ = "{backend_url}";' if backend_url else '')
        + f'</script>'
    )
    html_content = html_content.replace("<head>", "<head>\n" + inject, 1)
    return HTMLResponse(content=html_content)

# ASGI uygulamasını export et
__all__ = ["app"]


# Basit test endpoint'i (API key gerekmez)
@app.post("/test-upload")
async def test_upload():
    return {
        "status": "ok", 
        "message": "Upload endpoint çalışıyor",
        "timestamp": datetime.now().isoformat()
    }

