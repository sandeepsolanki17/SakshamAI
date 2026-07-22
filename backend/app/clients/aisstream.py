import asyncio
import json
import logging
import random
from sqlalchemy import select
from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.db.models import VesselModel

logger = logging.getLogger("sakshamai.clients.aisstream")

# In-memory cache to accumulate vessel position updates
# Format: { mmsi (int): telemetry_dict }
live_vessels_cache = {}

def get_corridor_for_coords(lat: float, lon: float) -> str:
    """
    Classify which corridor a vessel belongs to based on coordinates.
    Falls back to 'arabian_sea' if outside specified ranges.
    """
    if 24.0 <= lat <= 29.0 and 53.0 <= lon <= 60.0:
        return "hormuz"
    elif 10.0 <= lat <= 18.0 and 40.0 <= lon <= 46.0:
        return "red_sea"
    elif 0.0 <= lat <= 7.0 and 97.0 <= lon <= 105.0:
        return "malacca"
    else:
        return "arabian_sea"

async def start_aisstream_listener():
    """
    Background WebSocket task connecting to wss://stream.aisstream.io/v0/stream.
    Subscribes to bounding boxes around Strait of Hormuz, Red Sea, Strait of Malacca, and Arabian Sea.
    Updates the in-memory telemetry cache as data flows.
    """
    import websockets
    
    uri = "wss://stream.aisstream.io/v0/stream"
    
    # Define subscription message
    subscription = {
        "APIKey": settings.AISSTREAM_API_KEY,
        "BoundingBoxes": [
            [[24.0, 53.0], [29.0, 60.0]],   # Strait of Hormuz
            [[10.0, 40.0], [18.0, 46.0]],   # Red Sea / Bab-el-Mandeb
            [[0.0, 97.0], [7.0, 105.0]],    # Strait of Malacca
            [[10.0, 58.0], [24.0, 72.0]]    # Arabian Sea
        ],
        "FilterMessageTypes": ["PositionReport"]
    }
    
    retry_delay = 5.0
    while True:
        try:
            logger.info("Connecting to AISStream.io WebSocket...")
            async with websockets.connect(uri) as websocket:
                logger.info("Connected to AISStream.io. Sending subscription...")
                await websocket.send(json.dumps(subscription))
                
                # Reset delay on successful connection
                retry_delay = 5.0
                
                async for message in websocket:
                    try:
                        data = json.loads(message)
                        msg_type = data.get("MessageType")
                        
                        if msg_type == "PositionReport":
                            metadata = data.get("MetaData", {})
                            mmsi = metadata.get("MMSI")
                            if not mmsi:
                                continue
                            
                            name = metadata.get("ShipName", "").strip() or f"Vessel {mmsi}"
                            lat = metadata.get("latitude")
                            lon = metadata.get("longitude")
                            
                            pos_report = data.get("Message", {}).get("PositionReport", {})
                            speed = pos_report.get("Sog", 0.0)
                            heading = pos_report.get("TrueHeading", 0.0)
                            
                            if lat is None or lon is None:
                                continue
                                
                            corridor = get_corridor_for_coords(lat, lon)
                            
                            # Cache the telemetry update
                            live_vessels_cache[mmsi] = {
                                "name": name,
                                "imo": str(mmsi),
                                "lat": float(lat),
                                "lon": float(lon),
                                "speed": float(speed),
                                "heading": float(heading),
                                "corridor": corridor
                            }
                    except json.JSONDecodeError:
                        logger.warning("Failed to decode AISStream JSON message")
                    except Exception as e:
                        logger.error("Error processing AISStream message: %s", e)
        except (websockets.exceptions.ConnectionClosed, Exception) as exc:
            logger.error("AISStream WebSocket connection error: %s. Reconnecting in %.1fs...", exc, retry_delay)
            await asyncio.sleep(retry_delay)
            retry_delay = min(60.0, retry_delay * 1.5)

async def flush_ais_vessels():
    """
    Scheduled job to flush accumulated AIS updates to SQLite DB.
    Uses batch operations to prevent SQLite write lock contention.
    """
    if not live_vessels_cache:
        return
        
    # Copy and clear cache for thread/async safety
    vessels_to_flush = list(live_vessels_cache.values())
    live_vessels_cache.clear()
    
    logger.info("Flushing %d live AIS vessels to database...", len(vessels_to_flush))
    
    classes = ["VLCC", "Suezmax", "Aframax", "Panamax", "LNG"]
    cargoes = ["Basrah Medium", "Arab Light", "Arab Heavy", "Murban", "Urals", "Oman Blend", "LNG"]
    flags = ["LR", "PA", "MH", "SG", "IN", "GR", "MT"]
    
    async with AsyncSessionLocal() as db:
        try:
            for v in vessels_to_flush:
                v_id = f"v-ais-{v['imo']}"
                stmt = select(VesselModel).where(VesselModel.id == v_id)
                res = await db.execute(stmt)
                db_vessel = res.scalar_one_or_none()
                
                # Deterministic metadata mapping by hashing the MMSI
                mmsi_num = int(v['imo'])
                vessel_class = classes[mmsi_num % len(classes)]
                cargo = cargoes[mmsi_num % len(cargoes)]
                flag = flags[mmsi_num % len(flags)]
                
                if db_vessel:
                    db_vessel.lat = v["lat"]
                    db_vessel.lon = v["lon"]
                    db_vessel.speed = v["speed"]
                    db_vessel.heading = v["heading"]
                    db_vessel.corridor_id = v["corridor"]
                else:
                    db_vessel = VesselModel(
                        id=v_id,
                        name=v["name"],
                        imo=v["imo"],
                        vessel_class=vessel_class,
                        flag=flag,
                        lat=v["lat"],
                        lon=v["lon"],
                        heading=v["heading"],
                        speed=v["speed"],
                        baseline_speed=14.5,
                        corridor_id=v["corridor"],
                        cargo=cargo,
                        history=[],
                    )
                    db.add(db_vessel)
            await db.commit()
            logger.info("Successfully flushed live AIS vessels to database.")
        except Exception as exc:
            logger.error("Failed to write AIS batch to database: %s", exc)
            await db.rollback()
