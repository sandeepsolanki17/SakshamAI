from datetime import datetime, timezone
import uuid
from sqlalchemy import (
    Column,
    String,
    Float,
    Integer,
    Boolean,
    Text,
    DateTime,
    ForeignKey,
    JSON,
)
from sqlalchemy.orm import relationship
from app.core.database import Base

def utc_now():
    return datetime.now(timezone.utc)

class UserModel(Base):
    __tablename__ = "users"

    id = Column(String(64), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    name = Column(String(100), nullable=False)
    role = Column(String(32), nullable=False)  # control_room, refinery_manager, logistics, policy_analyst, executive
    org = Column(String(100), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now)

class CorridorModel(Base):
    __tablename__ = "corridors"

    id = Column(String(32), primary_key=True)  # e.g., 'c-1', 'hormuz'
    name = Column(String(100), nullable=False)
    chokepoint = Column(String(100), nullable=False)
    lat = Column(Float, nullable=False)
    lon = Column(Float, nullable=False)
    boundary = Column(JSON, nullable=False)  # Array of [lon, lat]

class RouteModel(Base):
    __tablename__ = "routes"

    id = Column(String(32), primary_key=True)  # e.g., 'r-1'
    label = Column(String(100), nullable=False)
    origin = Column(String(100), nullable=False)
    destination = Column(String(100), nullable=False)
    corridor_id = Column(String(32), ForeignKey("corridors.id"), nullable=False)
    kind = Column(String(16), nullable=False)  # sea, pipeline, rail
    path = Column(JSON, nullable=False)  # Array of [lon, lat]

class FacilityModel(Base):
    __tablename__ = "facilities"

    id = Column(String(32), primary_key=True)
    name = Column(String(100), nullable=False)
    short = Column(String(32), nullable=False)
    type = Column(String(16), nullable=False)  # refinery, port, lng
    state = Column(String(64), nullable=False)
    lat = Column(Float, nullable=False)
    lon = Column(Float, nullable=False)
    throughput = Column(String(32), nullable=False)
    status = Column(String(16), nullable=False)  # normal, at_risk, disrupted
    corridor_id = Column(String(32), ForeignKey("corridors.id"), nullable=False)

class RefineryPlantModel(Base):
    __tablename__ = "refinery_plants"

    id = Column(String(32), primary_key=True)
    name = Column(String(100), nullable=False)
    location = Column(String(100), nullable=False)
    capacity_kbd = Column(Integer, nullable=False)
    max_sulfur_pct = Column(Float, nullable=False)
    min_api_gravity = Column(Float, nullable=False)
    max_api_gravity = Column(Float, nullable=False)
    buffer_days = Column(Integer, nullable=False)

class CrudeGradeModel(Base):
    __tablename__ = "crude_grades"

    id = Column(String(32), primary_key=True)
    name = Column(String(100), nullable=False)
    source = Column(String(100), nullable=False)
    sulfur_pct = Column(Float, nullable=False)
    api_gravity = Column(Float, nullable=False)
    price_per_bbl = Column(Float, nullable=False)

class VesselModel(Base):
    __tablename__ = "vessels"

    id = Column(String(32), primary_key=True)  # e.g., 'v-1'
    name = Column(String(100), nullable=False)
    imo = Column(String(16), nullable=False)
    vessel_class = Column(String(16), nullable=False)  # VLCC, Suezmax, Aframax, Panamax, LNG
    flag = Column(String(32), nullable=False)
    lat = Column(Float, nullable=False)
    lon = Column(Float, nullable=False)
    heading = Column(Float, nullable=False)
    speed = Column(Float, nullable=False)
    baseline_speed = Column(Float, nullable=False)
    corridor_id = Column(String(32), ForeignKey("corridors.id"), nullable=False)
    cargo = Column(String(100), nullable=False)
    deviation = Column(JSON, nullable=True)  # DeviationEvent object or null
    history = Column(JSON, nullable=False, default=list)  # Array of VesselSample
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

class RiskScoreModel(Base):
    __tablename__ = "risk_scores"

    route_id = Column(String(32), ForeignKey("routes.id"), primary_key=True)
    hazard_score = Column(Integer, nullable=False)  # 0-100
    risk_tier = Column(String(32), nullable=False)  # optimal, early_friction, significant_disruption, critical_crisis
    confidence = Column(Float, nullable=False)  # 0-1
    drivers = Column(JSON, nullable=False)  # Array of RiskDriver
    degraded = Column(Boolean, default=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

class CorridorRiskModel(Base):
    __tablename__ = "corridor_risks"

    corridor_id = Column(String(32), ForeignKey("corridors.id"), primary_key=True)
    name = Column(String(100), nullable=False)
    hazard_score = Column(Integer, nullable=False)
    risk_tier = Column(String(32), nullable=False)
    vessels_affected = Column(Integer, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

class HeatmapCellModel(Base):
    __tablename__ = "heatmap_cells"

    id = Column(String(64), primary_key=True, default=lambda: str(uuid.uuid4()))
    corridor_id = Column(String(32), ForeignKey("corridors.id"), nullable=False)
    bucket = Column(String(32), nullable=False)
    time_range = Column(String(8), nullable=False)  # '24h', '7d', '30d'
    hazard_score = Column(Integer, nullable=False)
    risk_tier = Column(String(32), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now)

class AlertEventModel(Base):
    __tablename__ = "alert_events"

    id = Column(String(64), primary_key=True, default=lambda: str(uuid.uuid4()))
    severity = Column(String(16), nullable=False)  # info, warning, critical
    title = Column(String(255), nullable=False)
    body = Column(Text, nullable=False)
    corridor_id = Column(String(32), nullable=True)
    route_id = Column(String(32), nullable=True)
    from_tier = Column(String(32), nullable=True)
    to_tier = Column(String(32), nullable=True)
    facility = Column(String(100), nullable=True)
    recommended_action = Column(Text, nullable=True)
    assigned_team = Column(String(100), nullable=True)
    degraded = Column(Boolean, default=False)
    read = Column(Boolean, default=False)
    acknowledged = Column(Boolean, default=False)
    resolved = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utc_now)

class PricePointModel(Base):
    __tablename__ = "price_points"

    t = Column(String(10), primary_key=True)  # ISO Date string 'YYYY-MM-DD'
    brent = Column(Float, nullable=False)
    wti = Column(Float, nullable=False)
    dubai = Column(Float, nullable=False)

class DelayRecordModel(Base):
    __tablename__ = "delay_records"

    id = Column(String(64), primary_key=True, default=lambda: str(uuid.uuid4()))
    date = Column(String(10), nullable=False)
    corridor_id = Column(String(32), nullable=False)
    vessel_class = Column(String(16), nullable=False)
    avg_delay_hours = Column(Float, nullable=False)
    transits = Column(Integer, nullable=False)

class RecommendationModel(Base):
    __tablename__ = "recommendations"

    id = Column(String(64), primary_key=True)
    plant_id = Column(String(32), nullable=False)
    plant_name = Column(String(100), nullable=False)
    route_id = Column(String(32), nullable=False)
    headline = Column(String(255), nullable=False)
    rationale = Column(Text, nullable=False)
    options = Column(JSON, nullable=False)  # CompatibilityVerdict[]
    historical_cases = Column(JSON, nullable=False)  # HistoricalCase[]
    generated_at = Column(DateTime(timezone=True), default=utc_now)

class ReportCertificateModel(Base):
    __tablename__ = "report_certificates"

    id = Column(String(64), primary_key=True)
    title = Column(String(255), nullable=False)
    kind = Column(String(16), nullable=False)  # situation, certificate, audit
    status = Column(String(16), nullable=False)  # available, generating, failed
    progress = Column(Integer, default=100)
    file_path = Column(String(255), nullable=True)
    size_kb = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now)

class SprReserveModel(Base):
    __tablename__ = "spr_reserve"

    id = Column(Integer, primary_key=True, default=1)
    days_cover = Column(Float, nullable=False)
    target_days = Column(Integer, nullable=False)
    volume_mmbbl = Column(Float, nullable=False)
    drawdown_per_day = Column(Float, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

class PipelineStatusModel(Base):
    __tablename__ = "pipeline_status"

    id = Column(String(16), primary_key=True)  # news, ais, price, refinery
    label = Column(String(64), nullable=False)
    enabled = Column(Boolean, default=True)
    last_poll_at = Column(DateTime(timezone=True), default=utc_now)
    throughput = Column(Float, default=0.0)
    degraded = Column(Boolean, default=False)

class IncidentLogModel(Base):
    __tablename__ = "incident_logs"

    id = Column(String(64), primary_key=True, default=lambda: str(uuid.uuid4()))
    level = Column(String(16), nullable=False)  # info, warn, error
    source = Column(String(64), nullable=False)
    message = Column(Text, nullable=False)
    at = Column(DateTime(timezone=True), default=utc_now)

class CacheStoreModel(Base):
    __tablename__ = "cache_store"

    key = Column(String(128), primary_key=True)
    payload = Column(JSON, nullable=False)
    fetched_at = Column(DateTime(timezone=True), default=utc_now)
    degraded = Column(Boolean, default=False)
