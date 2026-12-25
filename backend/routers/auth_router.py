from __future__ import annotations
import re
import secrets
import os
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy.orm import Session
from passlib.context import CryptContext
import hashlib
from datetime import datetime, timezone, timedelta
from backend.database import crud, timeutil
from backend.database.db_setup import get_db
from backend.dependencies.auth import get_current_user
from backend.schemas.login_session import LoginSessionModel
from backend.schemas.tenant_model import PlanType
from backend.schemas.user_model import UserModel
from backend.utils.jwt_utils import create_access_token


def get_real_client_ip(request: Request) -> str:
    xff = request.headers.get("X-Forwarded-For")
    if xff:
        return xff.split(",")[0].strip()
    return request.client.host if request.client else "unknown"

limiter = Limiter(key_func=get_real_client_ip)
router      = APIRouter(prefix="/auth", tags=["Kimlik Dogrulama"])
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

PASSWORD_RE = re.compile(
    r'^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};:''"\\|,.<>/?]).{8,}$'
)


def _start_login(db: Session, user_id: int) -> str:
    login_session = LoginSessionModel(
        user_id=user_id,
        expires_at=timeutil.utcnow() + timedelta(hours=8),
        revoked=False,
    )
    db.add(login_session)
    db.commit()
    db.refresh(login_session)
    access_token = create_access_token({"sid": str(login_session.id)})
    return access_token


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def validate_password(password: str):
    if not PASSWORD_RE.match(password):
        raise HTTPException(
            status_code=400,
            detail="Parola en az 8 karakter, 1 büyük harf, 1 rakam ve 1 özel karakter içermelidir.",
        )


def send_reset_email(to_email: str, token: str) -> bool:
    resend_api_key = os.getenv("RESEND_API_KEY")
    from_email     = os.getenv("RESEND_FROM_EMAIL", "onboarding@resend.dev")


    if resend_api_key:
        try:
            import requests

            body = (
                f"Merhaba,\n\n"
                f"Şifre sıfırlama talebiniz alındı.\n\n"
                f"Aşağıdaki kodu 'Şifremi Unuttum' bölümüne girin:\n\n"
                f"  {token}\n\n"
                f"Bu kod 30 dakika geçerlidir.\n\n"
                f"MevzuSaglik Ekibi"
            )

            response = requests.post(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": f"Bearer {resend_api_key}",
                    "Content-Type":  "application/json",
                },
                json={
                    "from":    from_email,
                    "to":      [to_email],
                    "subject": "MevzuSaglik - Şifre Sıfırlama",
                    "text":    body,
                },
            )

            print(f"✅ Resend yanıtı: {response.status_code}")
            print(f"📧 Resend detay: {response.json()}")

            if response.status_code == 200:
                print(f"✅ E-posta gönderildi (Resend): {to_email}")
                return True
            else:
                print(f"⚠️  Resend hatası: {response.json()}")
                return False

        except Exception as e:
            print(f"⚠️  Resend hatası: {e}")
            return False

    print("⚠️  RESEND_API_KEY bulunamadı")
    return False


# ── REGISTER ──────────────────────────────────────────────
@router.post("/register")
@limiter.limit("5/minute")
async def register_user(request: Request, db: Session = Depends(get_db)):
    body      = await request.json()
    user_name = body.get("user_name", "").strip()
    password  = body.get("password", "")
    email     = body.get("email", "").strip() or None

    if not user_name or not password:
        raise HTTPException(status_code=400, detail="Kullanıcı adı ve parola zorunludur.")

    validate_password(password)

    if db.query(UserModel).filter(UserModel.username == user_name).first():
        raise HTTPException(status_code=400, detail="Bu kullanıcı adı zaten alınmış.")

    if email and db.query(UserModel).filter(UserModel.email == email).first():
        raise HTTPException(status_code=400, detail="Bu e-posta adresi zaten kayıtlı.")

    new_tenant   = crud.create_tenant(db, name=user_name, plan=PlanType.free, api_key=secrets.token_hex(32))
    new_user     = UserModel(
        username=user_name,
        email=email,
        password_hash=get_password_hash(password),
        tenant_id=new_tenant.id,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    new_session  = crud.create_session(db, user_name, new_tenant.id, new_user.id)
    access_token = _start_login(db, new_user.id)

    return {
        "message":      "Kayıt başarılı",
        "user_name":    new_user.username,
        "session_uuid": new_session.session_uuid,
        "tenant_id":    new_tenant.id,
        "api_key":      new_tenant.api_key,
        "access_token": access_token,
        "token_type":   "bearer",
    }


# ── LOGIN ──────────────────────────────────────────────────
@router.post("/login")
@limiter.limit("10/minute")
async def login_user(request: Request, db: Session = Depends(get_db)):
    body      = await request.json()
    user_name = body.get("user_name", "").strip()
    password  = body.get("password", "")

    if not user_name or not password:
        raise HTTPException(status_code=400, detail="Kullanıcı adı ve parola zorunludur.")

    user = db.query(UserModel).filter(UserModel.username == user_name).first()
    if not user:
        raise HTTPException(status_code=401, detail="Geçersiz kullanıcı adı veya parola.")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Hesabınız devre dışı bırakılmış. Destek ile iletişime geçin.")

    # 5 yanlış denemede 15 dakika kilit
    if user.locked_until and timeutil.utcnow() < user.locked_until:
        kalan = int((user.locked_until - timeutil.utcnow()).total_seconds() // 60) + 1
        raise HTTPException(status_code=429, detail=f"Çok fazla başarısız deneme. {kalan} dakika sonra tekrar deneyin.")

    if not verify_password(password, user.password_hash):
        user.failed_attempts = (user.failed_attempts or 0) + 1
        if user.failed_attempts >= 5:
            user.locked_until = timeutil.utcnow() + timedelta(minutes=15)
        db.commit()
        raise HTTPException(status_code=401, detail="Geçersiz kullanıcı adı veya parola.")

    # Başarılı şifre → kilidi temizle
    user.failed_attempts = 0
    user.locked_until = None
    db.commit()

    # 2FA açıksa token verme; ikinci adımı iste
    if user.is_2fa_enabled and user.totp_secret:
        return {"message": "Doğrulama kodu gerekli", "2fa_required": True, "user_name": user.username}
    from backend.schemas.tenant_model import TenantModel
    tenant       = db.query(TenantModel).filter_by(id=user.tenant_id).first()
    new_session  = crud.create_session(db, user_name, user.tenant_id, user.id)
    access_token = _start_login(db, user.id)

    return {
        "message":      "Giriş başarılı",
        "user_name":    user.username,
        "role": getattr(user.role, "value", str(user.role)),
        "session_uuid": new_session.session_uuid,
        "tenant_id":    user.tenant_id,
        "api_key":      tenant.api_key if tenant else "",
        "access_token": access_token,
        "token_type":   "bearer",
    }


# ── FORGOT PASSWORD ────────────────────────────────────────
@router.post("/forgot-password")
@limiter.limit("3/minute")
async def forgot_password(request: Request, db: Session = Depends(get_db)):
    try:
        body  = await request.json()
        email = body.get("email", "").strip()
        if not email:
            raise HTTPException(status_code=400, detail="E-posta adresi zorunludur.")

        user = db.query(UserModel).filter(UserModel.email == email).first()
        if user:
            token = secrets.token_hex(6).upper()
            # DB'ye hash gider, gercek kod SADECE e-postaya
            user.reset_token = hashlib.sha256(token.encode()).hexdigest()
            user.reset_token_expires = datetime.now(timezone.utc) + timedelta(minutes=30)
            db.commit()

            email_sent = send_reset_email(email, token)
            if not email_sent:
                print(f"⚠️  E-posta gönderilemedi ama işlem devam ediyor: {email}")

        return {"message": "E-posta kayıtlıysa sıfırlama kodu gönderildi."}

    except HTTPException:
        raise
    except Exception as e:
        print(f"⚠️  Forgot password hatası: {e}")
        raise HTTPException(status_code=500, detail="Bir hata oluştu. Lütfen tekrar deneyin.")


# ── RESET PASSWORD ─────────────────────────────────────────
@router.post("/reset-password")
@limiter.limit("5/minute")
async def reset_password(request: Request, db: Session = Depends(get_db)):
    body         = await request.json()
    email        = body.get("email", "").strip()
    token        = body.get("token", "").strip().upper()
    new_password = body.get("new_password", "")

    if not email or not token or not new_password:
        raise HTTPException(status_code=400, detail="E-posta, kod ve yeni parola zorunludur.")

    validate_password(new_password)

    token_hash = hashlib.sha256(token.encode()).hexdigest()
    user = db.query(UserModel).filter(UserModel.email == email).first()
    if not user or user.reset_token != token_hash:
        raise HTTPException(status_code=400, detail="Geçersiz veya süresi dolmuş kod.")

    if user.reset_token_expires < datetime.now(timezone.utc):
        user.password_hash       = get_password_hash(new_password)
        user.reset_token         = None
        user.reset_token_expires = None
    db.commit()

    return {"message": "Parola başarıyla güncellendi."}


# ── ME ─────────────────────────────────────────────────────
@router.get("/me")
@limiter.limit("30/minute")
def get_me(request: Request, current_user=Depends(get_current_user)):
    return {
        "user_id":   current_user.id,
        "username":  current_user.username,
        "email":     current_user.email,
        "role":      current_user.role,
        "tenant_id": current_user.tenant_id,
        "is_active": current_user.is_active,
    }


# ── LOGOUT ─────────────────────────────────────────────────
@router.post("/logout")
@limiter.limit("10/minute")
def logout(
    request: Request,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    active_sessions = db.query(LoginSessionModel).filter_by(
        user_id=current_user.id,
        revoked=False,
    ).all()

    for session in active_sessions:
        session.revoked = True

    db.commit()
    return {"message": "Çıkış başarılı"}
