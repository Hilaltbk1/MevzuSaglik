import datetime

from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text

from backend.database.base import Base

class MetricEventModel(Base):
    __tablename__ = "metric_event"

    id = Column(Integer, primary_key=True)

    created_at = Column(DateTime, default=datetime.datetime.now, index=True)

    # KVKK: soru METNI saklanmaz, sadece metadata

    user_id = Column(Integer, nullable=True, index=True)  # kimlik degil, sayisal referans

    tenant_id = Column(Integer, nullable=True, index=True)

    event_type = Column(String(32), nullable=False, default="ask")  # ask / error / feedback

    success = Column(Boolean, nullable=False, default=True)

    latency_ms = Column(Integer, nullable=True)

    error_kind = Column(String(64), nullable=True)  # quota / timeout / server_error ...

    no_source = Column(Boolean, nullable=True)  # kaynak bulunamayan sorular