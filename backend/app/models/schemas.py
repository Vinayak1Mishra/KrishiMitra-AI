from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, EmailStr, ConfigDict

# ==============================================================================
# AUTHENTICATION & USER SCHEMAS
# ==============================================================================

class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    phone: str = Field(..., min_length=10, max_length=15)
    password: str = Field(..., min_length=6)
    preferred_language: str = Field("hi", pattern="^(hi|en)$")
    village: Optional[str] = None
    district: Optional[str] = "Indore"
    state: Optional[str] = "Madhya Pradesh"
    land_area_acres: Optional[float] = 2.0
    soil_type: Optional[str] = "Black Soil (Regur)"
    irrigation_available: Optional[bool] = True

class UserLogin(BaseModel):
    email: str
    password: str

class UserOut(BaseModel):
    id: str
    name: str
    email: str
    phone: str
    role: str = "farmer"
    preferred_language: str = "hi"
    village: Optional[str] = None
    district: Optional[str] = "Indore"
    state: Optional[str] = "Madhya Pradesh"
    land_area_acres: Optional[float] = None
    soil_type: Optional[str] = None
    irrigation_available: Optional[bool] = None
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class UserUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    preferred_language: Optional[str] = None
    village: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    land_area_acres: Optional[float] = None
    soil_type: Optional[str] = None
    irrigation_available: Optional[bool] = None

class PasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6)

# ==============================================================================
# FARM SCHEMAS (PERSONAL FARM MEMORY FOUNDATION)
# ==============================================================================

class FarmCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100, example="My Village Field")
    location_village: str = Field(..., example="Sanwer")
    location_district: str = Field(default="Indore", example="Indore")
    location_state: str = Field(default="Madhya Pradesh", example="Madhya Pradesh")
    total_land_area: float = Field(..., gt=0, example=3.5)
    land_unit: str = Field(default="acre", example="acre")
    soil_type: Optional[str] = Field(default="Deep Black Soil", example="Deep Black Soil")
    irrigation_type: Optional[str] = Field(default="Tubewell / Drip", example="Tubewell")
    irrigation_available: bool = Field(default=True)

class FarmUpdate(BaseModel):
    name: Optional[str] = None
    location_village: Optional[str] = None
    location_district: Optional[str] = None
    location_state: Optional[str] = None
    total_land_area: Optional[float] = None
    land_unit: Optional[str] = None
    soil_type: Optional[str] = None
    irrigation_type: Optional[str] = None
    irrigation_available: Optional[bool] = None

class FarmOut(BaseModel):
    id: str
    user_id: str
    name: str
    location_village: str
    location_district: str
    location_state: str
    total_land_area: float
    land_unit: str
    soil_type: Optional[str] = None
    irrigation_type: Optional[str] = None
    irrigation_available: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

# ==============================================================================
# SOIL PROFILE SCHEMAS
# ==============================================================================

class SoilProfileCreate(BaseModel):
    farm_id: str
    soil_type: str = "Black Cotton Soil"
    soil_ph: Optional[float] = Field(default=7.2, ge=4.0, le=10.0)
    nitrogen: Optional[float] = Field(default=240.0, description="kg/ha")
    phosphorus: Optional[float] = Field(default=18.0, description="kg/ha")
    potassium: Optional[float] = Field(default=280.0, description="kg/ha")
    organic_carbon_percent: Optional[float] = Field(default=0.55)
    electrical_conductivity: Optional[float] = Field(default=0.45)
    notes: Optional[str] = None

class SoilProfileOut(BaseModel):
    id: str
    farm_id: str
    soil_type: str
    soil_ph: Optional[float] = None
    nitrogen: Optional[float] = None
    phosphorus: Optional[float] = None
    potassium: Optional[float] = None
    organic_carbon_percent: Optional[float] = None
    electrical_conductivity: Optional[float] = None
    notes: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

# ==============================================================================
# CROP SCHEMAS (REGISTERED CROPS)
# ==============================================================================

class CropCreate(BaseModel):
    farm_id: str
    crop_name: str = Field(..., example="Soybean") # Soybean, Wheat, Gram (Chana)
    variety: Optional[str] = Field(default="JS 20-34", example="JS 20-34")
    season: str = Field(..., example="Kharif") # Kharif, Rabi, Zaid
    sowing_date: Optional[datetime] = None
    area_allocated_acres: Optional[float] = 2.0
    growth_stage: str = Field(default="vegetative", example="vegetative")
    notes: Optional[str] = None

class CropUpdate(BaseModel):
    crop_name: Optional[str] = None
    variety: Optional[str] = None
    season: Optional[str] = None
    sowing_date: Optional[datetime] = None
    area_allocated_acres: Optional[float] = None
    growth_stage: Optional[str] = None
    notes: Optional[str] = None

class CropOut(BaseModel):
    id: str
    user_id: str
    farm_id: str
    crop_name: str
    variety: Optional[str] = None
    season: str
    sowing_date: Optional[datetime] = None
    area_allocated_acres: Optional[float] = None
    growth_stage: str
    notes: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

# ==============================================================================
# COMMON SCHEMAS
# ==============================================================================

class MessageResponse(BaseModel):
    success: bool = True
    message: str

class HealthCheckResponse(BaseModel):
    status: str
    app_name: str
    version: str
    database_connected: bool
    database_mode: str
    demo_mode: bool
