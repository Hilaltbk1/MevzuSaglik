from __future__ import annotations
from dotenv import load_dotenv

load_dotenv()
from langchain_google_genai import ChatGoogleGenerativeAI
from fastapi import FastAPI, Request
from starlette.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from backend.llm_client import llm_client
from backend.routers import search, history, session_router, admin, add_documents, billing, health, auth_router, system
from backend.routers.two_factor import router as two_factor_router
from backend.schemas.metric_model import MetricEventModel  # noqa: F401

# Proxy (Cloudflare Worker / HF) arkasinda gercek istemci IP'sini al
def get_real_client_ip(request: Request) -> str:
    xff = request.headers.get("X-Forwarded-For")
    if xff:
        return xff.split(",")[0].strip()
    return request.client.host if request.client else "unknown"

# Limiter nesnesi olustur
limiter = Limiter(key_func=get_real_client_ip)

def create_app() -> FastAPI:
    app = FastAPI(title="MevzuSaglik")

    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

    # Production ve development environment'lar için güvenli CORS ayarları
    ALLOWED_ORIGINS = [
        "https://mevzusaglik.com.tr",
        "https://www.mevzusaglik.com.tr",
        "https://mevzusaglik.pages.dev",  # Cloudflare Pages
        "https://mevzusaglik.mevzusaglik.workers.dev",  # Backend domain
        "https://mevzusaglik.workers.dev",  # Cloudflare Worker domain
        "https://hilal1-mevzusaglik.hf.space",  # Hugging Face Spaces
        "http://localhost:8000",
        "http://localhost:8001", 
        "http://localhost:3000",  # React/Vite dev server
        "http://localhost:7860",  # Gradio frontend
    ]
    
    # Development mode için environment variable kontrolü
    import os
    if os.getenv("ENVIRONMENT") == "development":
        ALLOWED_ORIGINS.append("*")  # Sadece development'ta wildcard

    app.add_middleware(
        CORSMiddleware,
        allow_origins=ALLOWED_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(search.router)
    app.include_router(history.router)
    app.include_router(session_router.router)
    app.include_router(add_documents.router)
    app.include_router(admin.router)
    app.include_router(health.router)
    app.include_router(billing.router)
    app.include_router(auth_router.router)
    app.include_router(system.router)
    app.include_router(two_factor_router)
    return app