import asyncio
import logging
from datetime import datetime
from typing import Any, Optional

from bson import ObjectId
from pymongo import AsyncMongoClient

from app.core.config import settings

logger = logging.getLogger("krishimitra.database")

DEMO_EMAIL = "ramesh.patel@krishimitra.ai"
DEMO_PASSWORD = "FarmerSecret@123"

# Fixed ids: without MongoDB every server instance seeds its own copy of the demo
# farmer, and a login token must stay valid on all of them.
DEMO_USER_ID = ObjectId("65a000000000000000000001")
DEMO_FARM_ID = ObjectId("65a000000000000000000002")


class Database:
    def __init__(self):
        self.client: Optional[AsyncMongoClient] = None
        self.db: Any = None
        self.is_connected = False
        self.is_fallback = False
        self._lock = asyncio.Lock()

    async def ensure(self):
        """Connect on first use. Safe to call on every request."""
        if self.db is None:
            async with self._lock:
                if self.db is None:
                    await self.connect()

    async def connect(self):
        """Connect to MongoDB, or fall back to the in-memory store."""
        db = None
        if settings.MONGODB_URL:
            try:
                self.client = AsyncMongoClient(
                    settings.MONGODB_URL, serverSelectionTimeoutMS=4000, connectTimeoutMS=4000
                )
                await self.client.admin.command("ping")
                db = self.client[settings.DATABASE_NAME]
                self.is_connected, self.is_fallback = True, False
                await self._create_indexes(db)
                logger.info("Connected to MongoDB database '%s'", settings.DATABASE_NAME)
            except Exception as e:
                logger.warning("MongoDB unavailable (%s). Using the in-memory store.", type(e).__name__)
                db = None
        if db is None:
            from app.core.fallback_db import FallbackDatabase
            db = FallbackDatabase(settings.DATABASE_NAME)
            self.is_connected, self.is_fallback = False, True
        await self._seed_demo_farmer(db)
        self.db = db

    async def _seed_demo_farmer(self, db):
        """Create the demo farmer once, so visitors can sign in without registering."""
        try:
            if await db.users.find_one({"email": DEMO_EMAIL}):
                return
            from app.core.security import hash_password
            now = datetime.utcnow()
            stamp = {"created_at": now, "updated_at": now}
            uid, fid = str(DEMO_USER_ID), str(DEMO_FARM_ID)
            await db.users.insert_one({
                "_id": DEMO_USER_ID, "name": "Ramesh Patel", "email": DEMO_EMAIL,
                "phone": "9826012345", "password_hash": hash_password(DEMO_PASSWORD),
                "role": "farmer", "preferred_language": "hi", "village": "Sanwer",
                "district": "Indore", "state": "Madhya Pradesh", "land_area_acres": 4.5,
                "soil_type": "Deep Black Cotton Soil", "irrigation_available": True, **stamp,
            })
            await db.farms.insert_one({
                "_id": DEMO_FARM_ID, "user_id": uid, "name": "Ramesh Patel Farm (Sanwer)",
                "location_village": "Sanwer", "location_district": "Indore",
                "location_state": "Madhya Pradesh", "total_land_area": 4.5, "land_unit": "acre",
                "soil_type": "Deep Black Cotton Soil", "irrigation_type": "Tubewell",
                "irrigation_available": True, **stamp,
            })
            await db.soil_profiles.insert_one({
                "_id": ObjectId("65a000000000000000000003"), "user_id": uid, "farm_id": fid,
                "soil_type": "Deep Black Cotton Soil", "nitrogen": 260.0, "phosphorus": 22.0,
                "potassium": 310.0, "soil_ph": 7.3, "organic_carbon_percent": 0.62, **stamp,
            })
            rabi = now.month >= 10 or now.month <= 3
            crops = (
                [("Wheat", "GW 322", "Rabi", 2.5, "vegetative"), ("Gram", "JG 14", "Rabi", 2.0, "flowering")]
                if rabi else
                [("Soybean", "JS 20-34", "Kharif", 3.0, "vegetative"), ("Corn", "HQPM 1", "Kharif", 1.5, "vegetative")]
            )
            for i, (name, variety, season, area, stage) in enumerate(crops):
                await db.crops.insert_one({
                    "_id": ObjectId(f"65a00000000000000000001{i}"), "user_id": uid, "farm_id": fid,
                    "crop_name": name, "variety": variety, "season": season, "sowing_date": now,
                    "area_allocated_acres": area, "growth_stage": stage, "notes": None, **stamp,
                })
        except Exception as e:  # e.g. two instances seeding the same database at once
            logger.warning("Demo seeding skipped: %s", e)

    async def _create_indexes(self, db):
        try:
            await db.users.create_index("email", unique=True)
            await db.users.create_index("phone", unique=True, sparse=True)
            for coll, key in [
                ("farms", "user_id"), ("soil_profiles", "farm_id"), ("crops", "farm_id"),
                ("crops", "user_id"), ("disease_diagnoses", "user_id"),
                ("disease_diagnoses", "created_at"), ("assistant_conversations", "session_id"),
            ]:
                await db[coll].create_index(key)
        except Exception as e:
            logger.warning("Index creation: %s", e)

    async def disconnect(self):
        if self.client is not None:
            await self.client.close()
        self.client, self.db = None, None


database = Database()


async def get_database():
    """FastAPI dependency for the database."""
    await database.ensure()
    return database.db
