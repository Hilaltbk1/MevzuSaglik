from __future__ import annotations
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Request
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy.orm import Session
from sqlalchemy import func, distinct
from backend.database import crud
from backend.database.db_setup import get_db
from backend.dependencies.auth import get_current_user, PLAN_LIMITS
from backend.schemas.message_model import MessageModel
from backend.schemas.session_model import SessionModel
from backend.schemas.tenant_model import TenantModel

limiter = Limiter(key_func=get_remote_address)

router = APIRouter(
    prefix="/session",
    tags=["Oturum İşlemleri"],
)


@router.post("/create_session")
@limiter.limit("20/minute")
def create_new_session_api(
    request: Request,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Token'daki kullanıcı adıyla yeni oturum oluşturur. Body'deki user_name dikkate alınmaz."""
    new_session = crud.create_session(
        db,
        user_name=current_user.username,
        tenant_id=current_user.tenant_id,
        user_id=current_user.id,
    )
    return {"id": new_session.id, "session_uuid": new_session.session_uuid}


@router.get("/sessions")
@limiter.limit("30/minute")
def get_user_sessions_api(
    request: Request,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    # Sadece son 50 oturumu çek (eskiden limitsizdi, herkesin tüm mesajlarıyla)
    sessions = (
        db.query(SessionModel)
        .filter(SessionModel.user_id == current_user.id)
        .order_by(SessionModel.created_at.desc())
        .limit(50)
        .all()
    )
    if not sessions:
        return []

    # Her oturumun ilk "human" mesajını SQL'de tek sorguda çek
    # (eskiden her oturumun tüm mesajları çekilip Python'da aranıyordu)
    first_ids = (
        db.query(MessageModel.session_id, func.min(MessageModel.id).label("mid"))
        .filter(
            MessageModel.session_id.in_([s.id for s in sessions]),
            MessageModel.sender_type == "human",
        )
        .group_by(MessageModel.session_id)
        .subquery()
    )
    first_content = dict(
        db.query(MessageModel.session_id, MessageModel.content)
        .join(first_ids, MessageModel.id == first_ids.c.mid)
        .all()
    )
    # Mesajı hiç olmayan oturumları eski davranış gibi listeden çıkar
    has_message = set(
        r[0]
        for r in db.query(distinct(MessageModel.session_id))
        .filter(MessageModel.session_id.in_([s.id for s in sessions]))
        .all()
    )

    result = []
    for s in sessions:
        if s.id not in has_message:
            continue
        first_message = str(first_content.get(s.id) or "Yeni Sohbet")
        title = f"{first_message[:30]}..." if len(first_message) > 30 else first_message
        result.append(
            {
                "session_uuid": s.session_uuid,
                "title": title,
                "created_at": s.created_at,
            }
        )
    return result


@router.get("/user_quota")
@limiter.limit("30/minute")
def get_user_quota_api(
    request: Request,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Token'daki kullanıcının günlük kota kullanımını döndürür."""
    today_start = datetime.now(timezone.utc).replace(
        hour=0, minute=0, second=0, microsecond=0
    )

    tenant = db.query(TenantModel).filter_by(id=current_user.tenant_id).first()

    bugunun_sorulari = (
        db.query(func.count(MessageModel.id))
        .join(MessageModel.session)
        .filter(
            SessionModel.tenant_id == tenant.id,
            SessionModel.user_name == current_user.username,
            MessageModel.sender_type == "human",
            MessageModel.created_at >= today_start,
        )
        .scalar()
    )

    plan_key = tenant.plan if isinstance(tenant.plan, str) else tenant.plan.value
    limit = PLAN_LIMITS[plan_key]["requests_per_day"]
    return {"used": bugunun_sorulari, "total": limit}


@router.get("/user_plan")
@limiter.limit("30/minute")
def get_user_plan_api(
    request: Request,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Token'daki kullanıcının plan bilgisini döndürür."""
    tenant = db.query(TenantModel).filter_by(id=current_user.tenant_id).first()
    plan_key = tenant.plan if isinstance(tenant.plan, str) else tenant.plan.value
    return {"plan": plan_key}
