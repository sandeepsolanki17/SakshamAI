import asyncio
from datetime import datetime, timezone, timedelta
from app.core.database import AsyncSessionLocal, engine, Base
from app.core.security import get_password_hash
from app.db.models import (
    UserModel,
    CorridorModel,
    RouteModel,
    FacilityModel,
    RefineryPlantModel,
    CrudeGradeModel,
    VesselModel,
    RiskScoreModel,
    CorridorRiskModel,
    PricePointModel,
    DelayRecordModel,
    RecommendationModel,
    ReportCertificateModel,
    SprReserveModel,
    PipelineStatusModel,
    IncidentLogModel,
)

def utc_now():
    return datetime.now(timezone.utc)

CORRIDORS_SEED = [
    {
        "id": "hormuz",
        "name": "Strait of Hormuz",
        "chokepoint": "Strait of Hormuz",
        "lat": 26.56,
        "lon": 56.25,
        "boundary": [
            [55.2, 26.0], [56.8, 26.0], [56.8, 27.2], [55.2, 27.2], [55.2, 26.0]
        ],
    },
    {
        "id": "red_sea",
        "name": "Bab-el-Mandeb / Red Sea",
        "chokepoint": "Bab-el-Mandeb",
        "lat": 12.58,
        "lon": 43.33,
        "boundary": [
            [42.5, 12.0], [44.0, 12.0], [44.0, 13.5], [42.5, 13.5], [42.5, 12.0]
        ],
    },
    {
        "id": "malacca",
        "name": "Strait of Malacca",
        "chokepoint": "Strait of Malacca",
        "lat": 2.5,
        "lon": 101.5,
        "boundary": [
            [100.0, 1.2], [103.5, 1.2], [103.5, 4.0], [100.0, 4.0], [100.0, 1.2]
        ],
    },
    {
        "id": "arabian_sea",
        "name": "Arabian Sea Approach",
        "chokepoint": "Arabian Sea",
        "lat": 18.0,
        "lon": 65.0,
        "boundary": [
            [60.0, 14.0], [70.0, 14.0], [70.0, 22.0], [60.0, 22.0], [60.0, 14.0]
        ],
    },
]

ROUTES_SEED = [
    {
        "id": "route-basra-jamnagar",
        "label": "Basra → Jamnagar (VLCC)",
        "origin": "Basra Terminal",
        "destination": "Jamnagar SPM",
        "corridorId": "hormuz",
        "kind": "sea",
        "path": [[48.0, 30.0], [52.0, 27.0], [56.25, 26.56], [62.0, 24.0], [69.0, 22.5]],
    },
    {
        "id": "route-ras-tanura-vadinar",
        "label": "Ras Tanura → Vadinar (Suezmax)",
        "origin": "Ras Tanura",
        "destination": "Vadinar Offshore Terminal",
        "corridorId": "hormuz",
        "kind": "sea",
        "path": [[50.1, 26.6], [54.0, 26.0], [56.25, 26.56], [64.0, 23.0], [69.6, 22.4]],
    },
    {
        "id": "route-sidi-kerir-vadinar",
        "label": "Sidi Kerir → Vadinar via Red Sea",
        "origin": "SUMED Terminal",
        "destination": "Vadinar SPM",
        "corridorId": "red_sea",
        "kind": "sea",
        "path": [[32.3, 31.2], [33.5, 27.5], [43.33, 12.58], [55.0, 14.0], [69.6, 22.4]],
    },
    {
        "id": "route-bontang-kochi",
        "label": "Bontang → Kochi LNG",
        "origin": "Bontang Terminal",
        "destination": "Kochi LNG Terminal",
        "corridorId": "malacca",
        "kind": "sea",
        "path": [[117.5, 0.1], [103.5, 1.2], [101.5, 2.5], [80.0, 6.0], [76.2, 9.9]],
    },
    {
        "id": "route-pipeline-jamnagar-bhopal",
        "label": "Jamnagar → Bhopal Product Line",
        "origin": "Jamnagar Refinery",
        "destination": "Bhopal Depot",
        "corridorId": "arabian_sea",
        "kind": "pipeline",
        "path": [[69.0, 22.5], [72.5, 23.0], [77.4, 23.25]],
    },
    {
        "id": "route-rail-paradip-rourkela",
        "label": "Paradip Rake Corridor",
        "origin": "Paradip Port",
        "destination": "Rourkela Yard",
        "corridorId": "arabian_sea",
        "kind": "rail",
        "path": [[86.6, 20.3], [85.8, 21.2], [84.8, 22.2]],
    },
]

FACILITIES_SEED = [
    {"id": "fac-jamnagar", "name": "Jamnagar Refinery Complex", "short": "Jamnagar", "type": "refinery", "state": "Gujarat", "lat": 22.47, "lon": 69.83, "throughput": "1.24 Mbpd", "status": "normal", "corridorId": "arabian_sea"},
    {"id": "fac-vadinar", "name": "Vadinar Refinery & Offshore Terminal", "short": "Vadinar", "type": "refinery", "state": "Gujarat", "lat": 22.45, "lon": 69.65, "throughput": "400 Kbpd", "status": "normal", "corridorId": "arabian_sea"},
    {"id": "fac-kochi", "name": "Kochi LNG Terminal", "short": "Kochi LNG", "type": "lng", "state": "Kerala", "lat": 9.97, "lon": 76.22, "throughput": "5 MTPA", "status": "normal", "corridorId": "arabian_sea"},
    {"id": "fac-paradip", "name": "Paradip Refinery & Crude SPM", "short": "Paradip", "type": "refinery", "state": "Odisha", "lat": 20.27, "lon": 86.67, "throughput": "300 Kbpd", "status": "normal", "corridorId": "arabian_sea"},
    {"id": "fac-mundra", "name": "Mundra LNG & Crude Import Terminal", "short": "Mundra", "type": "port", "state": "Gujarat", "lat": 22.75, "lon": 69.7, "throughput": "5 MTPA / 250 Kbpd", "status": "normal", "corridorId": "arabian_sea"},
]

REFINERIES_SEED = [
    {"id": "plant-jamnagar", "name": "Jamnagar Complex (RIL)", "location": "Gujarat", "capacity_kbd": 1240, "max_sulfur_pct": 3.5, "min_api_gravity": 18.0, "max_api_gravity": 42.0, "buffer_days": 14},
    {"id": "plant-vadinar", "name": "Vadinar Refinery (Nayara)", "location": "Gujarat", "capacity_kbd": 400, "max_sulfur_pct": 3.2, "min_api_gravity": 20.0, "max_api_gravity": 40.0, "buffer_days": 11},
    {"id": "plant-kochi", "name": "Kochi Refinery (BPCL)", "location": "Kerala", "capacity_kbd": 310, "max_sulfur_pct": 2.5, "min_api_gravity": 24.0, "max_api_gravity": 42.0, "buffer_days": 9},
    {"id": "plant-paradip", "name": "Paradip Refinery (IOCL)", "location": "Odisha", "capacity_kbd": 300, "max_sulfur_pct": 3.0, "min_api_gravity": 21.0, "max_api_gravity": 41.0, "buffer_days": 12},
    {"id": "plant-mumbai", "name": "Mumbai Refinery (HPCL)", "location": "Maharashtra", "capacity_kbd": 190, "max_sulfur_pct": 2.0, "min_api_gravity": 26.0, "max_api_gravity": 44.0, "buffer_days": 8},
]

CRUDES_SEED = [
    {"id": "crude-arab-heavy", "name": "Arab Heavy", "source": "Saudi Arabia", "sulfur_pct": 2.8, "api_gravity": 27.0, "price_per_bbl": 78.50},
    {"id": "crude-basrah-medium", "name": "Basrah Medium", "source": "Iraq", "sulfur_pct": 3.0, "api_gravity": 29.0, "price_per_bbl": 77.10},
    {"id": "crude-murban", "name": "Murban", "source": "UAE", "sulfur_pct": 0.75, "api_gravity": 40.2, "price_per_bbl": 83.20},
    {"id": "crude-urals", "name": "Urals Blend", "source": "Russia", "sulfur_pct": 1.35, "api_gravity": 31.0, "price_per_bbl": 69.40},
    {"id": "crude-oman", "name": "Oman Blend", "source": "Oman", "sulfur_pct": 1.25, "api_gravity": 33.0, "price_per_bbl": 81.60},
]

DEMO_USERS = [
    {"id": "u-op", "email": "operator@sakshamai.gov.in", "name": "Logistics Operator", "role": "control_room", "org": "Logistics Control Room"},
    {"id": "u-ref", "email": "refinery@sakshamai.gov.in", "name": "Refinery Lead", "role": "refinery_manager", "org": "Refinery Operations"},
    {"id": "u-log", "email": "logistics@sakshamai.gov.in", "name": "Supply Chain Dispatcher", "role": "logistics", "org": "Supply Chain Analytics"},
    {"id": "u-pol", "email": "advisor@sakshamai.gov.in", "name": "Policy Analyst", "role": "policy_analyst", "org": "National Command"},
    {"id": "u-exec", "email": "executive@sakshamai.gov.in", "name": "Director General", "role": "executive", "org": "Ministry of Energy"},
]

async def seed_database():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        # Seed Corridors
        for c in CORRIDORS_SEED:
            await db.merge(CorridorModel(**c))

        # Seed Routes
        for r in ROUTES_SEED:
            row = RouteModel(
                id=r["id"],
                label=r["label"],
                origin=r["origin"],
                destination=r["destination"],
                corridor_id=r["corridorId"],
                kind=r["kind"],
                path=r["path"],
            )
            await db.merge(row)

        # Seed Facilities
        for f in FACILITIES_SEED:
            row = FacilityModel(
                id=f["id"],
                name=f["name"],
                short=f["short"],
                type=f["type"],
                state=f["state"],
                lat=f["lat"],
                lon=f["lon"],
                throughput=f["throughput"],
                status=f["status"],
                corridor_id=f["corridorId"],
            )
            await db.merge(row)

        # Seed Refineries & Crudes
        for ref in REFINERIES_SEED:
            await db.merge(RefineryPlantModel(**ref))
        for cr in CRUDES_SEED:
            await db.merge(CrudeGradeModel(**cr))

        # Seed Demo Users
        for u in DEMO_USERS:
            user = UserModel(
                id=u["id"],
                email=u["email"],
                password_hash=get_password_hash("demo123"),
                name=u["name"],
                role=u["role"],
                org=u["org"],
            )
            await db.merge(user)

        # Seed Initial Risk Scores
        for r in ROUTES_SEED:
            score_val = 65 if "hormuz" in r["id"] or "red_sea" in r["id"] else 20
            tier = "significant_disruption" if score_val > 50 else "optimal"
            risk_row = RiskScoreModel(
                route_id=r["id"],
                hazard_score=score_val,
                risk_tier=tier,
                confidence=0.88,
                degraded=False,
                drivers=[
                    {"agent": "news", "label": "Geopolitical signal", "contribution": 32, "note": "News Intelligence Agent"},
                    {"agent": "ais", "label": "Vessel deviations", "contribution": 28, "note": "AIS Ship Tracking Agent"},
                    {"agent": "price", "label": "Spot price shock", "contribution": 22, "note": "Oil Price Agent"},
                    {"agent": "refinery", "label": "Feedstock fit", "contribution": 18, "note": "Refinery Intelligence Agent"},
                ],
            )
            await db.merge(risk_row)

        # Seed Corridor Risks
        for c in CORRIDORS_SEED:
            c_risk = CorridorRiskModel(
                corridor_id=c["id"],
                name=c["name"],
                hazard_score=65 if c["id"] == "hormuz" else 25,
                risk_tier="significant_disruption" if c["id"] == "hormuz" else "optimal",
                vessels_affected=2 if c["id"] == "hormuz" else 0,
            )
            await db.merge(c_risk)

        # Seed Pipelines & Incidents
        pipelines = [
            PipelineStatusModel(id="news", label="News Intelligence", enabled=True, throughput=42.0, degraded=False),
            PipelineStatusModel(id="ais", label="AIS Ship Tracking", enabled=True, throughput=128.0, degraded=False),
            PipelineStatusModel(id="price", label="Oil Price Feed", enabled=True, throughput=16.0, degraded=False),
            PipelineStatusModel(id="refinery", label="Refinery Intelligence", enabled=True, throughput=9.0, degraded=False),
        ]
        for p in pipelines:
            await db.merge(p)

        # Seed SPR
        spr = SprReserveModel(id=1, days_cover=9.5, target_days=12, volume_mmbbl=39.2, drawdown_per_day=0.02)
        await db.merge(spr)

        # Seed Delay Records (90-day history)
        import random
        random.seed(42)
        start_date = datetime.now() - timedelta(days=90)
        for day in range(91):
            cur_date = (start_date + timedelta(days=day)).strftime("%Y-%m-%d")
            # Hormuz - VLCC
            await db.merge(
                DelayRecordModel(
                    date=cur_date,
                    corridor_id="hormuz",
                    vessel_class="VLCC",
                    avg_delay_hours=round(random.uniform(12.0, 24.0), 1),
                    transits=random.randint(6, 12),
                )
            )
            # Red Sea - Suezmax
            await db.merge(
                DelayRecordModel(
                    date=cur_date,
                    corridor_id="red_sea",
                    vessel_class="Suezmax",
                    avg_delay_hours=round(random.uniform(18.0, 36.0), 1),
                    transits=random.randint(4, 9),
                )
            )
            # Malacca - Aframax
            await db.merge(
                DelayRecordModel(
                    date=cur_date,
                    corridor_id="malacca",
                    vessel_class="Aframax",
                    avg_delay_hours=round(random.uniform(8.0, 16.0), 1),
                    transits=random.randint(8, 15),
                )
            )

        # Seed Vessels with correct sea-lane coordinates
        from app.services.vessel_service import generate_default_vessels
        vessels = generate_default_vessels()
        for v in vessels:
            v_model = VesselModel(
                id=v["id"],
                name=v["name"],
                imo=v["imo"],
                vessel_class=v["vesselClass"],
                flag=v["flag"],
                lat=v["lat"],
                lon=v["lon"],
                heading=v["heading"],
                speed=v["speed"],
                baseline_speed=v["baselineSpeed"],
                corridor_id=v["corridorId"],
                cargo=v["cargo"],
                deviation=v["deviation"],
                history=v["history"],
            )
            await db.merge(v_model)

        await db.commit()
        print("Database seeded successfully!")

if __name__ == "__main__":
    asyncio.run(seed_database())
