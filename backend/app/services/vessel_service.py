import math
from typing import List, Dict, Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.models import VesselModel

def seeded(seed: float) -> float:
    x = math.sin(seed * 12.9898) * 43758.5453
    return x - math.floor(x)

def clamp(n: float, min_val: float, max_val: float) -> float:
    return max(min_val, min(max_val, n))

def interpolate_route_path(path: List[List[float]], progress: float, lane_offset: float = 0.0) -> Dict[str, Any]:
    if not path:
        return {"lat": 20.0, "lon": 65.0, "heading": 90}
    if len(path) == 1:
        return {"lat": path[0][1], "lon": path[0][0], "heading": 90}

    segment_lengths = []
    total_length = 0.0
    for i in range(len(path) - 1):
        dx = path[i + 1][0] - path[i][0]
        dy = path[i + 1][1] - path[i][1]
        dist = math.sqrt(dx * dx + dy * dy)
        segment_lengths.append(dist)
        total_length += dist

    if total_length == 0:
        return {"lat": path[0][1], "lon": path[0][0], "heading": 90}

    clamped_progress = max(0.0, min(1.0, progress))
    target_dist = clamped_progress * total_length

    current_dist = 0.0
    seg_index = 0
    for i in range(len(segment_lengths)):
        if current_dist + segment_lengths[i] >= target_dist or i == len(segment_lengths) - 1:
            seg_index = i
            break
        current_dist += segment_lengths[i]

    p1 = path[seg_index]
    p2 = path[seg_index + 1] if seg_index + 1 < len(path) else p1
    seg_len = segment_lengths[seg_index] if segment_lengths[seg_index] > 0 else 1.0
    seg_progress = max(0.0, min(1.0, (target_dist - current_dist) / seg_len))

    base_lon = p1[0] + (p2[0] - p1[0]) * seg_progress
    base_lat = p1[1] + (p2[1] - p1[1]) * seg_progress

    dx = p2[0] - p1[0]
    dy = p2[1] - p1[1]
    angle_rad = math.atan2(dx, dy)
    heading = round(((angle_rad * 180.0) / math.pi + 360.0) % 360.0)

    mag = math.sqrt(dx * dx + dy * dy) or 1.0
    perp_lon = (-dy / mag) * lane_offset
    perp_lat = (dx / mag) * lane_offset

    return {
        "lat": round(base_lat + perp_lat, 4),
        "lon": round(base_lon + perp_lon, 4),
        "heading": heading
    }

def generate_default_vessels() -> List[Dict[str, Any]]:
    names = [
        "Al Marzoqah", "Front Altair", "Kokuka Courageous", "Sea Titan", "Nissos Rhenia",
        "Devon", "Maran Apollo", "Olympic Legend", "Pacific Jewel", "Northern Star",
        "Cygnus Voyager", "Aegean Dignity", "Silver Muna", "Desh Vaibhav", "Swarna Kaveri",
        "Blue Marlin", "Cape Enigma", "Swarna Godavari", "Desh Shanti", "Swarna Kamal",
        " Swarna Mala", "swarna Sindhu", "Swarna Yamuna", "Swarna Ganga", "Swarna Narmada", "Swarna Krishna"
    ]
    classes = ["VLCC", "Suezmax", "Aframax", "Panamax", "LNG"]
    flags = ["LR", "PA", "MH", "SG", "IN", "GR", "MT"]
    cargoes = ["Basrah Medium", "Arab Light", "Arab Heavy", "Murban", "Urals", "Oman Blend", "LNG"]
    corridors = ["hormuz", "red_sea", "malacca", "arabian_sea"]

    paths = {
        "hormuz_basra": [[47.8, 30.0], [50.5, 28.5], [54.0, 26.8], [56.25, 26.57], [60.0, 24.5], [66.0, 22.5], [69.9, 22.35]],
        "hormuz_ras_tanura": [[50.16, 26.7], [52.5, 26.9], [56.25, 26.57], [61.0, 24.0], [66.5, 22.9], [69.7, 22.83]],
        "red_sea": [[29.6, 31.1], [34.0, 27.5], [38.0, 20.0], [43.33, 12.58], [51.0, 12.5], [60.0, 18.0], [69.7, 22.4]],
        "malacca": [[101.45, 1.68], [101.5, 2.5], [98.0, 6.0], [92.0, 12.0], [86.6, 20.26]],
        "arabian_sea": [[7.2, 4.4], [20.0, -10.0], [45.0, -5.0], [60.0, 8.0], [72.0, 12.0], [76.26, 9.97]],
    }

    alternate_paths = {
        "hormuz": [[58.0, 25.0], [60.0, 24.5], [66.0, 22.5], [69.9, 22.35]],
        "red_sea": [[7.2, 4.4], [20.0, -10.0], [45.0, -5.0], [60.0, 8.0], [72.0, 12.0], [76.26, 9.97]],
    }

    from app.services.risk_service import SIMULATED_BLOCKADES

    out = []
    for i in range(26):
        c_id = corridors[i % len(corridors)]
        baseline = 12 + (i % 5)
        deviating = (i % 4 == 0)
        speed = max(0.0, baseline - 5.0) if deviating else float(baseline)
        v_id = f"v-{i + 1}"

        # Choose the path depending on corridor (and blockade simulation)
        if c_id in SIMULATED_BLOCKADES and c_id in alternate_paths:
            path = alternate_paths[c_id]
        else:
            if c_id == "hormuz":
                path = paths["hormuz_basra"] if (i % 2 == 0) else paths["hormuz_ras_tanura"]
            elif c_id == "red_sea":
                path = paths["red_sea"]
            elif c_id == "malacca":
                path = paths["malacca"]
            else:
                path = paths["arabian_sea"]

        # Calculate positioning dynamically along the path
        progress = clamp(0.08 + (seeded(i * 3.7) * 0.84), 0.05, 0.95)
        lane_offset = (seeded(i * 5.1) - 0.5) * 0.12
        pos = interpolate_route_path(path, progress, lane_offset)

        out.append({
            "id": v_id,
            "name": names[i % len(names)],
            "imo": f"9700{i:02d}",
            "vesselClass": classes[i % len(classes)],
            "flag": flags[i % len(flags)],
            "lat": pos["lat"],
            "lon": pos["lon"],
            "heading": pos["heading"],
            "speed": round(speed, 1),
            "baselineSpeed": baseline,
            "corridorId": c_id,
            "cargo": cargoes[i % len(cargoes)],
            "deviation": {
                "vesselId": v_id,
                "type": ["speed_drop", "course_change", "loiter", "ais_gap"][i % 4],
                "corridorId": c_id,
                "baselineSpeed": baseline,
                "currentSpeed": round(speed, 1),
                "magnitude": 0.75,
                "detectedAt": "2026-07-20T10:00:00Z",
            } if deviating else None,
            "history": [
                {"t": f"2026-07-20T{h:02d}:00:00Z", "speed": round(baseline - (1.0 if deviating and h > 18 else 0.0), 1), "heading": pos["heading"]}
                for h in range(24)
            ],
        })
    return out

async def get_vessels(db: AsyncSession) -> List[Dict[str, Any]]:
    result = await db.execute(select(VesselModel))
    rows = result.scalars().all()
    if not rows:
        return generate_default_vessels()

    from app.services.risk_service import SIMULATED_BLOCKADES

    alternate_paths = {
        "hormuz": [[58.0, 25.0], [60.0, 24.5], [66.0, 22.5], [69.9, 22.35]],
        "red_sea": [[7.2, 4.4], [20.0, -10.0], [45.0, -5.0], [60.0, 8.0], [72.0, 12.0], [76.26, 9.97]],
    }

    out = []
    for r in rows:
        lat, lon, heading = r.lat, r.lon, r.heading
        if r.corridor_id in SIMULATED_BLOCKADES and r.corridor_id in alternate_paths:
            # Reconstruct dynamic coordinate along alternate path deterministically
            val = sum(ord(ch) for ch in r.id)
            progress = clamp(0.08 + (seeded(val * 3.7) * 0.84), 0.05, 0.95)
            lane_offset = (seeded(val * 5.1) - 0.5) * 0.12
            pos = interpolate_route_path(alternate_paths[r.corridor_id], progress, lane_offset)
            lat, lon, heading = pos["lat"], pos["lon"], pos["heading"]

        out.append({
            "id": r.id,
            "name": r.name,
            "imo": r.imo,
            "vesselClass": r.vessel_class,
            "flag": r.flag,
            "lat": lat,
            "lon": lon,
            "heading": heading,
            "speed": r.speed,
            "baselineSpeed": r.baseline_speed,
            "corridorId": r.corridor_id,
            "cargo": r.cargo,
            "deviation": r.deviation,
            "history": r.history,
        })
    return out

async def get_vessel(db: AsyncSession, vessel_id: str) -> Optional[Dict[str, Any]]:
    vessels = await get_vessels(db)
    for v in vessels:
        if v["id"] == vessel_id:
            return v
    return None

async def get_vessel_intel(db: AsyncSession, vessel_id: str) -> Optional[Dict[str, Any]]:
    vessel = await get_vessel(db, vessel_id)
    if not vessel:
        return None

    # Compute crude compatibility verdict for destination plant
    crude_name = vessel.get("cargo", "Arab Heavy")
    plant_name = "Jamnagar Complex (RIL)"
    sulfur_pct = 2.8 if "Heavy" in crude_name else 0.75
    api_gravity = 27.0 if "Heavy" in crude_name else 40.2
    dest_plant_id = "fac-jamnagar"
    dest_port = "Jamnagar SPM"

    verdict = "pass" if sulfur_pct <= 3.5 else "fail"
    match_score = 92 if verdict == "pass" else 45
    plain_line = f"Feedstock {crude_name} (Sulfur {sulfur_pct}%, API {api_gravity}) fully compatible with {plant_name} metallurgy."

    return {
        "vesselId": vessel["id"],
        "vesselName": vessel["name"],
        "vesselClass": vessel["vesselClass"],
        "corridorId": vessel["corridorId"],
        "corridorName": "Strait of Hormuz" if vessel["corridorId"] == "hormuz" else "Red Sea Corridor",
        "speed": vessel["speed"],
        "baselineSpeed": vessel["baselineSpeed"],
        "deviationType": vessel["deviation"]["type"] if vessel.get("deviation") else None,
        "crudeName": crude_name,
        "sulfurPct": sulfur_pct,
        "apiGravity": api_gravity,
        "destPlantId": dest_plant_id,
        "destPlantName": plant_name,
        "destPort": dest_port,
        "verdict": verdict,
        "matchScore": match_score,
        "plainLine": plain_line,
        "etaDays": 4.2,
    }
