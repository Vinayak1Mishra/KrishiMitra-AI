from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from bson import ObjectId

from app.core.config import IS_SERVERLESS
from app.core.database import DEMO_USER_ID, database, get_database
from app.core.security import hash_password, verify_password, create_access_token, get_current_user
from app.models.schemas import (
    UserRegister, UserLogin, TokenResponse, UserOut, UserUpdate, PasswordChange, MessageResponse
)

router = APIRouter(prefix="/auth", tags=["Authentication & Farmer Profile"])

@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register_farmer(user_data: UserRegister, db = Depends(get_database)):
    """Register a new farmer account and initialize Personal Farm Memory."""
    if IS_SERVERLESS and database.is_fallback:
        # Without MongoDB the account would vanish as soon as this instance stops.
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="New accounts are off on this demo site. Please use the demo farm instead."
        )
    # Check if email exists
    existing_email = await db.users.find_one({"email": user_data.email.lower()})
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A farmer account with this email already exists."
        )

    # Check if phone exists
    existing_phone = await db.users.find_one({"phone": user_data.phone})
    if existing_phone:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A farmer account with this phone number already exists."
        )

    # Hash password
    hashed_pwd = hash_password(user_data.password)

    # Prepare user doc
    now = datetime.utcnow()
    user_doc = {
        "name": user_data.name,
        "email": user_data.email.lower(),
        "phone": user_data.phone,
        "password_hash": hashed_pwd,
        "role": "farmer",
        "preferred_language": user_data.preferred_language,
        "village": user_data.village or "Khedi",
        "district": user_data.district or "Indore",
        "state": user_data.state or "Madhya Pradesh",
        "land_area_acres": user_data.land_area_acres,
        "soil_type": user_data.soil_type,
        "irrigation_available": user_data.irrigation_available,
        "created_at": now,
        "updated_at": now
    }

    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)

    # Automatically initialize default Farm Record for this farmer
    default_farm = {
        "user_id": user_id,
        "name": f"{user_data.name} Farm ({user_data.village or 'Main'})",
        "location_village": user_data.village or "Khedi",
        "location_district": user_data.district or "Indore",
        "location_state": user_data.state or "Madhya Pradesh",
        "total_land_area": user_data.land_area_acres or 2.0,
        "land_unit": "acre",
        "soil_type": user_data.soil_type or "Deep Black Cotton Soil",
        "irrigation_type": "Tubewell",
        "irrigation_available": user_data.irrigation_available if user_data.irrigation_available is not None else True,
        "created_at": now,
        "updated_at": now
    }
    await db.farms.insert_one(default_farm)

    # Generate JWT Token
    access_token = create_access_token(data={"sub": user_id, "role": "farmer"})

    user_out = UserOut(
        id=user_id,
        name=user_doc["name"],
        email=user_doc["email"],
        phone=user_doc["phone"],
        role=user_doc["role"],
        preferred_language=user_doc["preferred_language"],
        village=user_doc["village"],
        district=user_doc["district"],
        state=user_doc["state"],
        land_area_acres=user_doc["land_area_acres"],
        soil_type=user_doc["soil_type"],
        irrigation_available=user_doc["irrigation_available"],
        created_at=now
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=user_out
    )

@router.post("/login", response_model=TokenResponse)
async def login_farmer(login_data: UserLogin, db = Depends(get_database)):
    """Authenticate farmer with email and password, returning JWT token."""
    user = await db.users.find_one({"email": login_data.email.lower()})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not verify_password(login_data.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = str(user["_id"])
    access_token = create_access_token(data={"sub": user_id, "role": user.get("role", "farmer")})

    user_out = UserOut(
        id=user_id,
        name=user["name"],
        email=user["email"],
        phone=user["phone"],
        role=user.get("role", "farmer"),
        preferred_language=user.get("preferred_language", "hi"),
        village=user.get("village"),
        district=user.get("district"),
        state=user.get("state"),
        land_area_acres=user.get("land_area_acres"),
        soil_type=user.get("soil_type"),
        irrigation_available=user.get("irrigation_available"),
        created_at=user.get("created_at")
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=user_out
    )

@router.post("/demo", response_model=TokenResponse)
async def login_demo_farmer(db = Depends(get_database)):
    """One-click sign-in to the shared demo farm."""
    user = await db.users.find_one({"_id": DEMO_USER_ID})
    if not user:
        raise HTTPException(status_code=404, detail="The demo farm is not available.")
    user["id"] = str(user["_id"])
    return TokenResponse(
        access_token=create_access_token(data={"sub": user["id"], "role": "farmer"}),
        user=UserOut(**{k: v for k, v in user.items() if k in UserOut.model_fields}),
    )

@router.get("/me", response_model=UserOut)
async def get_my_profile(current_user: dict = Depends(get_current_user)):
    """Retrieve authenticated farmer's profile."""
    return UserOut(
        id=current_user["id"],
        name=current_user["name"],
        email=current_user["email"],
        phone=current_user["phone"],
        role=current_user.get("role", "farmer"),
        preferred_language=current_user.get("preferred_language", "hi"),
        village=current_user.get("village"),
        district=current_user.get("district"),
        state=current_user.get("state"),
        land_area_acres=current_user.get("land_area_acres"),
        soil_type=current_user.get("soil_type"),
        irrigation_available=current_user.get("irrigation_available"),
        created_at=current_user.get("created_at")
    )

@router.put("/me", response_model=UserOut)
async def update_my_profile(
    update_data: UserUpdate,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_database)
):
    """Update profile and farm preference details."""
    user_id = current_user["id"]
    update_fields = {k: v for k, v in update_data.model_dump().items() if v is not None}
    update_fields["updated_at"] = datetime.utcnow()

    # Query with ObjectId or string
    try:
        await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": update_fields})
    except Exception:
        await db.users.update_one({"_id": user_id}, {"$set": update_fields})

    # Fetch updated user
    updated_user = None
    try:
        updated_user = await db.users.find_one({"_id": ObjectId(user_id)})
    except Exception:
        pass
    if not updated_user:
        updated_user = await db.users.find_one({"_id": user_id})

    return UserOut(
        id=user_id,
        name=updated_user["name"],
        email=updated_user["email"],
        phone=updated_user["phone"],
        role=updated_user.get("role", "farmer"),
        preferred_language=updated_user.get("preferred_language", "hi"),
        village=updated_user.get("village"),
        district=updated_user.get("district"),
        state=updated_user.get("state"),
        land_area_acres=updated_user.get("land_area_acres"),
        soil_type=updated_user.get("soil_type"),
        irrigation_available=updated_user.get("irrigation_available"),
        created_at=updated_user.get("created_at")
    )

@router.post("/change-password", response_model=MessageResponse)
async def change_password(
    data: PasswordChange,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_database)
):
    """Change farmer's account password."""
    user_id = current_user["id"]
    user = None
    try:
        user = await db.users.find_one({"_id": ObjectId(user_id)})
    except Exception:
        pass
    if not user:
        user = await db.users.find_one({"_id": user_id})

    if not verify_password(data.current_password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect."
        )

    new_hash = hash_password(data.new_password)
    try:
        await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"password_hash": new_hash}})
    except Exception:
        await db.users.update_one({"_id": user_id}, {"$set": {"password_hash": new_hash}})

    return MessageResponse(success=True, message="Password successfully updated.")
