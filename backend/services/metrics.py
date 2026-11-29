import logging

from backend.database.db_setup import DB_AVAILABLE, SessionLocal

logger = logging.getLogger(__name__)

def log_metric(**fields) -> None:
    """Best-effort metrik kaydi: hata cikarsa ana akisi ASLA bozmaz."""
    if not DB_AVAILABLE or SessionLocal is None:
        return
    try:
        from backend.schemas.metric_model import MetricEventModel
        db = SessionLocal()
        try:
            db.add(MetricEventModel(**fields))
            db.commit()
        finally:
            db.close()
    except Exception:
        logger.warning("Metrik kaydi yazilamadi", exc_info=True)