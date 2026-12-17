"""Loads a signed-in farmer's farm, soil card, crops and last leaf check for the assistant."""
from typing import Any, Dict, Optional


async def load_farm_memory(db, user: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if not user:
        return None
    user_id = str(user.get("_id", user.get("id", "")))
    farm = await db.farms.find_one({"user_id": user_id}) or {}
    farm_id = str(farm["_id"]) if farm else None
    crops, soil = [], {}
    if farm_id:
        rows = await db.crops.find({"farm_id": farm_id}).to_list(length=10)
        crops = [
            f"{c['crop_name']} ({c['variety']})" if c.get("variety") else c["crop_name"]
            for c in rows if c.get("crop_name")
        ]
        card = await db.soil_profiles.find_one({"farm_id": farm_id})
        if card:
            soil = {k: card.get(k) for k in ("nitrogen", "phosphorus", "potassium", "soil_ph")}
    diag = await db.disease_diagnoses.find_one({"user_id": user_id}, sort=[("created_at", -1)])
    return {
        "farmer_name": user.get("name"),
        "village": farm.get("location_village") or user.get("village"),
        "district": farm.get("location_district") or user.get("district") or "Indore",
        "land_acres": farm.get("total_land_area") or user.get("land_area_acres"),
        "soil_type": farm.get("soil_type") or user.get("soil_type"),
        "active_crops": crops,
        "soil_npk": soil,
        "recent_disease": {
            "disease_name": diag.get("disease_name_en"),
            "health_status": diag.get("health_status"),
        } if diag and diag.get("disease_name_en") else None,
    }
