import logging
import stripe
import os
from fastapi import APIRouter, Request, HTTPException, Depends, Header
from sqlalchemy.orm import Session
from backend.database.db_setup import get_db
from backend.schemas.tenant_model import TenantModel, PlanType

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/billing", tags=["Faturalama"])
stripe.api_key = os.getenv("STRIPE_SECRET_KEY", "").strip()

PLAN_PRICE_IDS = {
    "pro":        "price_1Un3aAE087J0TdtdHHydXeqQ".strip(),
    "enterprise": "price_1Un3b0E087J0TdtdDpXdrfZJ".strip(),
}

from backend.dependencies.auth import get_current_user

def _to_dict(obj):
    """Stripe objesini guvenli sekilde dict'e cevirir."""
    if obj is None:
        return {}
    if hasattr(obj, "to_dict"):
        try:
            return obj.to_dict()
        except Exception:
            pass
    if isinstance(obj, dict):
        return obj
    return {}

@router.post("/checkout")
def create_checkout(plan: PlanType, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    if not stripe.api_key:
        raise HTTPException(status_code=500, detail="Stripe yapilandirilmamis.")
    tenant_id = current_user.tenant_id

    if plan not in PLAN_PRICE_IDS:
        raise HTTPException(status_code=400, detail=f"Gecersiz plan: {plan}")

    tenant = db.query(TenantModel).filter_by(id=tenant_id).first()
    if not tenant:
        raise HTTPException(status_code=404, detail=f"Tenant bulunamadi: {tenant_id}")

    BASE_URL = os.getenv("BACKEND_URL", "https://mevzusaglik.com.tr").strip()

    if "localhost" in BASE_URL or "127.0.0.1" in BASE_URL or "hf.space" in BASE_URL:
        BASE_URL = "https://mevzusaglik.com.tr"

    plan_price_id = PLAN_PRICE_IDS[plan].strip()

    try:
        session = stripe.checkout.Session.create(
            mode="subscription",
            line_items=[{"price": plan_price_id, "quantity": 1}],
            metadata={"tenant_id": str(tenant_id), "plan": plan.value},
            # FIX: tenant bilgisini aboneligin kendisine de yaz.
            # customer.subscription.deleted geldiginde buradan okunacak.
            subscription_data={
                "metadata": {"tenant_id": str(tenant_id), "plan": plan.value}
            },
            success_url=f"{BASE_URL}/chat?payment=success&plan={plan}&tenant_id={tenant_id}",
            cancel_url=f"{BASE_URL}/?payment=cancel",
        )
    except stripe.error.StripeError as e:
        raise HTTPException(status_code=502, detail=f"Stripe hatasi: {str(e)}")

    return {"checkout_url": session.url}

def _tenant_from_customer(customer_id):
    """Eski aboneliklerde subscription metadata bos olabilir.
    Must​eriyi Checkout Session'lari uzerinden bulmaya calisir."""
    if not customer_id:
        return None
    try:
        sessions = stripe.checkout.Session.list(customer=customer_id, limit=20)
        for s in _to_dict(sessions).get("data", []) if isinstance(_to_dict(sessions), dict) else []:
            meta = s.get("metadata") or {}
            if meta.get("tenant_id"):
                return int(meta["tenant_id"])
        # sessions StripeList ise dogrudan iterate de dene
        try:
            for s in sessions:
                sd = _to_dict(s)
                meta = sd.get("metadata") or {}
                if meta.get("tenant_id"):
                    return int(meta["tenant_id"])
        except Exception:
            pass
    except Exception as e:
        logger.warning("tenant_from_customer hatasi: %s", e)
    return None

@router.post("/webhook")
async def stripe_webhook(
    request: Request,
    stripe_signature: str = Header(...),
    db: Session = Depends(get_db),
):
    payload = await request.body()
    try:
        event = stripe.Webhook.construct_event(
            payload, stripe_signature, os.getenv("STRIPE_WEBHOOK_SECRET", "")
        )
    except Exception:
        raise HTTPException(status_code=400, detail="Webhook dogrulamasi basarisiz")

    etype = event["type"]
    obj = _to_dict(event["data"]["object"])

    try:
        if etype == "checkout.session.completed":
            meta = obj.get("metadata") or {}
            if meta.get("tenant_id"):
                tenant = db.query(TenantModel).filter_by(id=int(meta["tenant_id"])).first()
                if tenant and meta.get("plan"):
                    tenant.plan = meta["plan"]
                    db.commit()

        elif etype == "customer.subscription.deleted":
            # FIX 1: obj artik dict, .get() calisir (onceden 500 veriyordu)
            meta = obj.get("metadata") or {}
            tenant_id = meta.get("tenant_id")
            # FIX 2: metadata bossa customer uzerinden fallback
            if not tenant_id:
                tenant_id = _tenant_from_customer(obj.get("customer"))
            if tenant_id:
                tenant = db.query(TenantModel).filter_by(id=int(tenant_id)).first()
                if tenant:
                    tenant.plan = "free"
                    db.commit()
            else:
                logger.warning("subscription.deleted: tenant bulunamadi obj=%s", obj.get("id"))

        elif etype == "invoice.payment_failed":
            tenant = None
            try:
                sub_id = obj.get("subscription")
                if sub_id:
                    sub = _to_dict(stripe.Subscription.retrieve(sub_id))
                    meta = sub.get("metadata") or {}
                    if meta.get("tenant_id"):
                        tenant = db.query(TenantModel).filter_by(id=int(meta["tenant_id"])).first()
                if tenant is None and obj.get("customer"):
                    tid = _tenant_from_customer(obj.get("customer"))
                    if tid:
                        tenant = db.query(TenantModel).filter_by(id=tid).first()
            except Exception as e:
                logger.warning("invoice.payment_failed hatasi: %s", e)
            if tenant:
                tenant.plan = "free"
                db.commit()

    except Exception as e:
        # Stripe'a 500 donme: tekrar denemeler sonsuz hata yaratiyor.
        # Hatayi logla, 200 don. (Iptal gibi bir event kaybolursa logdan gorulur)
        logger.exception("Webhook handler hatasi (%s): %s", etype, e)
        try:
            db.rollback()
        except Exception:
            pass

    return {"ok": True}