"""
KrishiMitra AI - Weather and spray advice
Live forecast from Open-Meteo (https://open-meteo.com, free, no API key).
"""
import logging
import time
from datetime import datetime, timedelta
from typing import Any, Dict, Tuple

import httpx

logger = logging.getLogger(__name__)

API_URL = "https://api.open-meteo.com/v1/forecast"
CACHE_SECONDS = 15 * 60

DISTRICTS: Dict[str, Tuple[float, float, str]] = {
    "Indore": (22.72, 75.86, "इंदौर"), "Ujjain": (23.18, 75.78, "उज्जैन"),
    "Dewas": (22.97, 76.05, "देवास"), "Dhar": (22.60, 75.30, "धार"),
    "Khargone": (21.82, 75.61, "खरगोन"), "Sehore": (23.20, 77.09, "सीहोर"),
    "Mandsaur": (24.07, 75.07, "मंदसौर"), "Bhopal": (23.26, 77.41, "भोपाल"),
    "Ratlam": (23.33, 75.04, "रतलाम"), "Khandwa": (21.83, 76.35, "खंडवा"),
    "Jabalpur": (23.18, 79.95, "जबलपुर"), "Gwalior": (26.22, 78.18, "ग्वालियर"),
}


def _describe(code: int) -> Tuple[str, str, str]:
    """WMO weather code -> icon, Hindi, English."""
    if code <= 1:
        return "sun", "साफ़ मौसम", "Clear"
    if code == 2:
        return "cloud-sun", "आंशिक बादल", "Partly cloudy"
    if code == 3:
        return "cloud", "बादल", "Cloudy"
    if code in (45, 48):
        return "fog", "कोहरा", "Fog"
    if code in (51, 53, 55, 56, 57, 61, 80):
        return "rain", "हल्की बारिश", "Light rain"
    if code in (95, 96, 99):
        return "storm", "गरज के साथ बारिश", "Thunderstorm"
    if code in (71, 73, 75, 77, 85, 86):
        return "cloud", "बर्फ़", "Snow"
    return "rain", "बारिश", "Rain"


def _spray(rain_today: float, rain_tomorrow: float, wind: float) -> Dict[str, Any]:
    if max(rain_today, rain_tomorrow) >= 40:
        ok, hi, en = False, "बारिश की संभावना है, दवा बह सकती है। छिड़काव रोकें।", "Rain is likely and would wash the spray off. Hold it."
    elif wind > 15:
        ok, hi, en = False, "हवा तेज़ है, दवा दूसरे खेत में उड़ सकती है। हवा थमने पर छिड़काव करें।", "Wind is strong enough to carry the spray. Wait for it to settle."
    else:
        ok, hi, en = True, "छिड़काव के लिए मौसम ठीक है। सुबह या शाम को करें।", "Good conditions for spraying. Go early or late in the day."
    return {"is_favorable": ok, "status": "FAVORABLE" if ok else "UNFAVORABLE", "advice_hi": hi, "advice_en": en}


def _irrigation(rain_3d_mm: float) -> Dict[str, str]:
    if rain_3d_mm >= 10:
        return {"status": "WAIT", "advice_hi": f"अगले 3 दिन में लगभग {rain_3d_mm:.0f} मिमी बारिश हो सकती है। सिंचाई रोककर देखें।",
                "advice_en": f"About {rain_3d_mm:.0f} mm of rain is forecast over 3 days. Hold irrigation and see."}
    return {"status": "NORMAL", "advice_hi": "अगले 3 दिन खास बारिश नहीं है। मिट्टी की नमी देखकर सिंचाई करें।",
            "advice_en": "Little rain in the next 3 days. Check soil moisture and irrigate as planned."}


class WeatherService:
    def __init__(self):
        self._cache: Dict[str, Tuple[float, Dict[str, Any]]] = {}

    async def get_forecast(self, city: str = "Indore") -> Dict[str, Any]:
        name = next((d for d in DISTRICTS if d.lower() == (city or "").strip().lower()), "Indore")
        hit = self._cache.get(name)
        if hit and time.time() - hit[0] < CACHE_SECONDS:
            return hit[1]
        lat, lon, _ = DISTRICTS[name]
        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                r = await client.get(API_URL, params={
                    "latitude": lat, "longitude": lon, "timezone": "Asia/Kolkata", "forecast_days": 7,
                    "current": "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
                    "daily": "weather_code,temperature_2m_max,temperature_2m_min,"
                             "precipitation_probability_max,precipitation_sum,wind_speed_10m_max",
                })
                r.raise_for_status()
                result = self._parse(r.json(), name)
            self._cache[name] = (time.time(), result)
            return result
        except Exception as e:
            logger.warning("Open-Meteo failed (%s); returning sample weather.", type(e).__name__)
            return self._sample(name)

    def _build(self, name: str, current: Dict[str, Any], days: list, is_sample: bool) -> Dict[str, Any]:
        lat, lon, name_hi = DISTRICTS[name]
        return {
            "location": {"city": name, "city_hi": name_hi, "lat": lat, "lon": lon},
            "current": current,
            "daily_forecast": days,
            "spray_advisory": _spray(days[0]["rain_probability"], days[1]["rain_probability"], current["wind_speed_kmh"]),
            "irrigation_advisory": _irrigation(sum(d["rain_mm"] for d in days[:3])),
            "is_sample": is_sample,
            "source": "Sample" if is_sample else "Open-Meteo",
        }

    def _parse(self, data: Dict[str, Any], name: str) -> Dict[str, Any]:
        c, d = data["current"], data["daily"]
        icon, hi, en = _describe(int(c["weather_code"]))
        current = {
            "temperature": round(c["temperature_2m"]), "humidity": round(c["relative_humidity_2m"]),
            "wind_speed_kmh": round(c["wind_speed_10m"]), "icon": icon, "condition_hi": hi, "condition": en,
        }
        days = []
        for i, date in enumerate(d["time"]):
            icon, hi, en = _describe(int(d["weather_code"][i] or 0))
            days.append({
                "date": date, "icon": icon, "condition_hi": hi, "condition": en,
                "temp_max": round(d["temperature_2m_max"][i]), "temp_min": round(d["temperature_2m_min"][i]),
                "rain_probability": round(d["precipitation_probability_max"][i] or 0),
                "rain_mm": round(d["precipitation_sum"][i] or 0, 1),
                "wind_speed_kmh": round(d["wind_speed_10m_max"][i] or 0),
            })
        return self._build(name, current, days, False)

    def _sample(self, name: str) -> Dict[str, Any]:
        today = datetime.utcnow() + timedelta(hours=5, minutes=30)
        rows = [(0, 27, 12, 2, 0, 9), (1, 27, 12, 5, 0, 8), (2, 26, 13, 10, 0, 10), (2, 26, 12, 8, 0, 9),
                (0, 27, 11, 3, 0, 8), (1, 28, 12, 4, 0, 11), (3, 26, 13, 15, 0.4, 10)]
        days = []
        for i, (code, hi_t, lo_t, prob, mm, wind) in enumerate(rows):
            icon, hi, en = _describe(code)
            days.append({"date": (today + timedelta(days=i)).strftime("%Y-%m-%d"), "icon": icon, "condition_hi": hi,
                         "condition": en, "temp_max": hi_t, "temp_min": lo_t, "rain_probability": prob,
                         "rain_mm": mm, "wind_speed_kmh": wind})
        icon, hi, en = _describe(0)
        return self._build(name, {"temperature": 24, "humidity": 42, "wind_speed_kmh": 9, "icon": icon,
                                  "condition_hi": hi, "condition": en}, days, True)


weather_service = WeatherService()
