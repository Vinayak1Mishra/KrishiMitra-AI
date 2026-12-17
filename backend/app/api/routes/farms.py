from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from bson import ObjectId

from app.core.database import get_database
from app.core.security import get_current_user
from app.models.schemas import (
    FarmCreate, FarmOut, FarmUpdate,
    SoilProfileCreate, SoilProfileOut,
    CropCreate, CropOut, CropUpdate,
    MessageResponse
)

router = APIRouter(prefix="/farms", tags=["Personal Farm Management & Memory"])

# ==============================================================================
# FARM CRUD
# ==============================================================================

@router.post("", response_model=FarmOut, status_code=status.HTTP_201_CREATED)
async def create_farm(farm_data: FarmCreate, current_user: dict = Depends(get_current_user), db = Depends(get_database)):
    """Create a new farm record in the farmer's personal farm memory."""
    now = datetime.utcnow()
    farm_doc = farm_data.model_dump()
    farm_doc.update({
        "user_id": current_user["id"],
        "created_at": now,
        "updated_at": now
    })

    result = await db.farms.insert_one(farm_doc)
    farm_doc["id"] = str(result.inserted_id)
    return farm_doc

@router.get("", response_model=List[FarmOut])
async def list_my_farms(current_user: dict = Depends(get_current_user), db = Depends(get_database)):
    """List all farms owned by the authenticated farmer."""
    cursor = db.farms.find({"user_id": current_user["id"]})
    farms = []
    async for f in cursor:
        f["id"] = str(f["_id"])
        farms.append(f)
    return farms

@router.get("/{farm_id}", response_model=FarmOut)
async def get_farm(farm_id: str, current_user: dict = Depends(get_current_user), db = Depends(get_database)):
    """Get detailed farm memory by ID."""
    farm = None
    try:
        farm = await db.farms.find_one({"_id": ObjectId(farm_id), "user_id": current_user["id"]})
    except Exception:
        pass
    if not farm:
        farm = await db.farms.find_one({"_id": farm_id, "user_id": current_user["id"]})

    if not farm:
        raise HTTPException(status_code=404, detail="Farm not found or access denied.")

    farm["id"] = str(farm["_id"])
    return farm

@router.put("/{farm_id}", response_model=FarmOut)
async def update_farm(
    farm_id: str,
    update_data: FarmUpdate,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_database)
):
    """Update farm specifications (area, soil, irrigation)."""
    update_fields = {k: v for k, v in update_data.model_dump().items() if v is not None}
    update_fields["updated_at"] = datetime.utcnow()

    res = None
    try:
        res = await db.farms.update_one(
            {"_id": ObjectId(farm_id), "user_id": current_user["id"]},
            {"$set": update_fields}
        )
    except Exception:
        res = await db.farms.update_one(
            {"_id": farm_id, "user_id": current_user["id"]},
            {"$set": update_fields}
        )

    return await get_farm(farm_id, current_user, db)

# ==============================================================================
# SOIL PROFILES
# ==============================================================================

@router.post("/{farm_id}/soil-profile", response_model=SoilProfileOut)
async def save_soil_profile(
    farm_id: str,
    soil_data: SoilProfileCreate,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_database)
):
    """Record or update soil test metrics (pH, NPK, Organic Carbon) for farm."""
    # Verify farm ownership
    await get_farm(farm_id, current_user, db)

    now = datetime.utcnow()
    soil_doc = soil_data.model_dump()
    soil_doc["farm_id"] = farm_id
    soil_doc["user_id"] = current_user["id"]
    soil_doc["created_at"] = now

    # Upsert soil profile for this farm
    await db.soil_profiles.update_one(
        {"farm_id": farm_id},
        {"$set": soil_doc},
        upsert=True
    )

    profile = await db.soil_profiles.find_one({"farm_id": farm_id})
    profile["id"] = str(profile["_id"])
    return profile

@router.get("/{farm_id}/soil-profile", response_model=SoilProfileOut)
async def get_soil_profile(
    farm_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_database)
):
    """Retrieve recorded soil metrics for the farm."""
    await get_farm(farm_id, current_user, db)
    profile = await db.soil_profiles.find_one({"farm_id": farm_id})
    if not profile:
        raise HTTPException(status_code=404, detail="Soil profile not yet registered for this farm.")
    profile["id"] = str(profile["_id"])
    return profile

# ==============================================================================
# CROP CYCLES (ACTIVE FARMING)
# ==============================================================================

@router.post("/{farm_id}/crops", response_model=CropOut, status_code=status.HTTP_201_CREATED)
async def add_crop_to_farm(
    farm_id: str,
    crop_data: CropCreate,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_database)
):
    """Register a cultivated crop (e.g. Soybean, Wheat, Gram) on the farm."""
    await get_farm(farm_id, current_user, db)

    now = datetime.utcnow()
    crop_doc = crop_data.model_dump()
    crop_doc.update({
        "farm_id": farm_id,
        "user_id": current_user["id"],
        "created_at": now,
        "updated_at": now
    })

    result = await db.crops.insert_one(crop_doc)
    crop_doc["id"] = str(result.inserted_id)
    return crop_doc

@router.get("/{farm_id}/crops", response_model=List[CropOut])
async def list_farm_crops(
    farm_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_database)
):
    """List crops being grown on this farm."""
    await get_farm(farm_id, current_user, db)
    cursor = db.crops.find({"farm_id": farm_id})
    crops = []
    async for c in cursor:
        c["id"] = str(c["_id"])
        crops.append(c)
    return crops

@router.delete("/crops/{crop_id}", response_model=MessageResponse)
async def remove_crop(
    crop_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_database)
):
    """Archive or remove a crop cycle."""
    try:
        res = await db.crops.delete_one({"_id": ObjectId(crop_id), "user_id": current_user["id"]})
    except Exception:
        res = await db.crops.delete_one({"_id": crop_id, "user_id": current_user["id"]})

    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Crop record not found.")

    return MessageResponse(success=True, message="Crop record successfully removed.")
