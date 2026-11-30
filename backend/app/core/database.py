import logging
from typing import Optional, Any
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from app.core.config import settings

logger = logging.getLogger("krishimitra.database")

class Database:
    client: Optional[AsyncIOMotorClient] = None
    db: Optional[AsyncIOMotorDatabase] = None
    is_connected: bool = False
    is_fallback: bool = False

    async def connect(self):
        """Connect to MongoDB (Local or Atlas) with fallback handling."""
        try:
            logger.info(f"Connecting to MongoDB at {settings.MONGODB_URL}...")
            self.client = AsyncIOMotorClient(
                settings.MONGODB_URL,
                serverSelectionTimeoutMS=2500,
                connectTimeoutMS=2500
            )
            # Test connection with ping
            await self.client.admin.command('ping')
            self.db = self.client[settings.DATABASE_NAME]
            self.is_connected = True
            self.is_fallback = False
            logger.info(f"✅ Successfully connected to MongoDB database '{settings.DATABASE_NAME}'")
            await self.create_indexes()
        except Exception as e:
            logger.warning(
                f"⚠️ Could not connect to MongoDB server ({e}). "
                f"Activating In-Memory / Fallback Document Store so API remains 100% operational."
            )
            self._activate_fallback_store()
        
        await self._seed_demo_farmer()

    async def _seed_demo_farmer(self):
        """Seed pre-configured demo farmer for instant login during viva/demonstration."""
        if not self.db:
            return
        demo_email = "ramesh.patel@krishimitra.ai"
        try:
            existing = await self.db.users.find_one({"email": demo_email})
            if not existing:
                from app.core.security import hash_password
                from datetime import datetime
                now = datetime.utcnow()
                demo_user = {
                    "name": "Ramesh Patel",
                    "email": demo_email,
                    "phone": "9826012345",
                    "password_hash": hash_password("FarmerSecret@123"),
                    "role": "farmer",
                    "preferred_language": "hi",
                    "village": "Sanwer",
                    "district": "Indore",
                    "state": "Madhya Pradesh",
                    "land_area_acres": 4.5,
                    "soil_type": "Deep Black Soil (Regur)",
                    "irrigation_available": True,
                    "created_at": now,
                    "updated_at": now
                }
                res = await self.db.users.insert_one(demo_user)
                uid = str(res.inserted_id)

                farm_res = await self.db.farms.insert_one({
                    "user_id": uid,
                    "farmer_id": uid,
                    "name": "Ramesh Patel Farm (Sanwer)",
                    "location_village": "Sanwer",
                    "location_district": "Indore",
                    "location_state": "Madhya Pradesh",
                    "total_land_area": 4.5,
                    "land_unit": "acre",
                    "soil_type": "Deep Black Soil (Regur)",
                    "irrigation_type": "Tubewell",
                    "irrigation_available": True,
                    "created_at": now,
                    "updated_at": now
                })
                fid = str(farm_res.inserted_id)

                await self.db.soils.insert_one({
                    "user_id": uid,
                    "farmer_id": uid,
                    "farm_id": fid,
                    "nitrogen": 260.0,
                    "phosphorus": 22.0,
                    "potassium": 310.0,
                    "soil_ph": 7.3,
                    "organic_carbon": 0.65,
                    "created_at": now,
                    "updated_at": now
                })

                await self.db.crops.insert_one({
                    "user_id": uid,
                    "farmer_id": uid,
                    "farm_id": fid,
                    "crop_name": "Soybean",
                    "variety": "JS 20-34",
                    "season": "Kharif",
                    "sowing_date": now,
                    "area_allocated_acres": 4.5,
                    "growth_stage": "vegetative",
                    "notes": "Primary crop under regular observation.",
                    "created_at": now,
                    "updated_at": now
                })
                logger.info("✅ Pre-seeded demo farmer (ramesh.patel@krishimitra.ai) for instant login.")
        except Exception as seed_err:
            logger.warning(f"Demo seeding note: {seed_err}")

    def _activate_fallback_store(self):
        """In-memory async collection store mimicking Motor for robust local testing."""
        from app.core.fallback_db import FallbackDatabase
        self.db = FallbackDatabase(settings.DATABASE_NAME)
        self.is_connected = False
        self.is_fallback = True
        logger.info("ℹ️ Running with fallback memory store. To use real MongoDB, start 'mongod' or supply Atlas URL in .env")

    async def disconnect(self):
        """Close MongoDB connection gracefully."""
        if self.client:
            self.client.close()
            logger.info("MongoDB connection closed.")

    async def create_indexes(self):
        """Create indexes on MongoDB collections."""
        if not self.db or self.is_fallback:
            return

        try:
            # Users indexes
            await self.db.users.create_index("email", unique=True)
            await self.db.users.create_index("phone", unique=True, sparse=True)

            # Farms indexes
            await self.db.farms.create_index("user_id")

            # Soil profiles
            await self.db.soil_profiles.create_index("farm_id")

            # Crops
            await self.db.crops.create_index("farm_id")
            await self.db.crops.create_index("user_id")

            # Disease diagnoses
            await self.db.disease_diagnoses.create_index("user_id")
            await self.db.disease_diagnoses.create_index("created_at")

            # Conversations & Messages
            await self.db.conversations.create_index("user_id")
            await self.db.messages.create_index("conversation_id")

            # WhatsApp mapping
            await self.db.whatsapp_accounts.create_index("phone_number", unique=True)

            logger.info("✅ Database indexes created.")
        except Exception as idx_err:
            logger.warning(f"Note on index creation: {idx_err}")

database = Database()

async def get_database():
    """FastAPI Dependency for accessing database."""
    return database.db
