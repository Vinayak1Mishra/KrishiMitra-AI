"""API tests. Run from the backend folder: python -m pytest"""
import io
import os
import sys

import pytest
from PIL import Image, ImageDraw

os.environ["MONGODB_URL"] = ""
os.environ["LLM_PROVIDER"] = "demo"
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from fastapi.testclient import TestClient  # noqa: E402

from app.core.config import settings  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="module")
def demo(client):
    r = client.post("/api/auth/demo")
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def jpeg(img):
    b = io.BytesIO()
    img.save(b, "JPEG", quality=95)
    return b.getvalue()


def leaf(spot=None):
    """A textured green leaf shape, with optional coloured spots."""
    img = Image.effect_noise((400, 400), 60).convert("L")
    img = Image.merge("RGB", (img.point(lambda v: v // 4), img.point(lambda v: 70 + v // 2), img.point(lambda v: v // 5)))
    d = ImageDraw.Draw(img)
    if spot:
        for i in range(5):
            for j in range(5):
                d.ellipse([30 + 70 * i, 30 + 70 * j, 70 + 70 * i, 70 + 70 * j], fill=spot)
    return jpeg(img)


def check(client, data, crop="Soybean", headers=None):
    r = client.post("/api/disease/analyze", files={"file": ("a.jpg", data, "image/jpeg")}, data={"crop_hint": crop}, headers=headers or {})
    assert r.status_code == 200
    return r.json()


def test_health(client):
    assert client.get("/api/health").json()["status"] == "healthy"


def test_password_login_and_register(client):
    assert client.post("/api/auth/login", json={"email": "ramesh.patel@krishimitra.ai", "password": "FarmerSecret@123"}).status_code == 200
    assert client.post("/api/auth/login", json={"email": "ramesh.patel@krishimitra.ai", "password": "wrong"}).status_code == 401
    r = client.post("/api/auth/register", json={
        "name": "Sita Devi", "email": "sita@example.com", "phone": "9000000001", "password": "secret12",
        "village": "Rau", "district": "Indore", "land_area_acres": 9})
    assert r.status_code == 201
    h = {"Authorization": f"Bearer {r.json()['access_token']}"}
    # The assistant must use this farmer's record, not the demo farmer's
    reply = client.post("/api/assistant/chat", json={"message": "When should I irrigate wheat?", "lang": "en"}, headers=h).json()
    assert "Sita Devi" in reply["reply"] and "9" in reply["reply"]


def test_farm_memory_round_trip(client, demo):
    farm = client.get("/api/farms", headers=demo).json()[0]
    url = f"/api/farms/{farm['id']}"
    assert client.get(f"{url}/soil-profile", headers=demo).json()["nitrogen"] == 260
    r = client.post(f"{url}/soil-profile", headers=demo, json={"farm_id": farm["id"], "nitrogen": 300, "phosphorus": 20, "potassium": 250, "soil_ph": 7})
    assert r.status_code == 200
    assert client.get(f"{url}/soil-profile", headers=demo).json()["nitrogen"] == 300
    c = client.post(f"{url}/crops", headers=demo, json={"farm_id": farm["id"], "crop_name": "Mustard", "season": "Rabi", "area_allocated_acres": 1})
    assert c.status_code == 201
    assert client.delete(f"/api/farms/crops/{c.json()['id']}", headers=demo).status_code == 200
    assert client.get("/api/farms").status_code == 401


@pytest.mark.parametrize("season,wrong", [("Kharif", {"wheat", "chickpea", "mustard", "lentil"}), ("Rabi", {"soybean", "rice", "cotton"})])
def test_crop_advice_respects_season(client, season, wrong):
    r = client.post("/api/crops/recommend", json={"nitrogen": 260, "phosphorus": 22, "potassium": 310, "ph": 7.3, "season": season, "units": "soil_card"}).json()
    assert len(r["recommendations"]) == 3
    assert not wrong & {c["crop_id"] for c in r["recommendations"]}
    assert sum(c["suitability_score"] for c in r["recommendations"]) <= 101


def test_yield(client):
    r = client.post("/api/yield/predict", json={"crop": "Wheat"}).json()
    assert r["market_projection"]["mandi_rate_per_quintal"] == 2610
    by = {s["irrigation_type"]: s["yield_per_acre"] for s in r["irrigation_scenarios"]}
    assert by["Rainfed Only (Barani)"] < by["Full Irrigation (Tubewell/Canal)"] == r["yield_per_acre_quintals"]


def test_mandi_trend_matches_price_list(client):
    for row in client.get("/api/mandi/prices").json()["prices"]:
        t = client.get("/api/mandi/trends", params={"crop": row["crop"]}).json()["trends"]
        assert len(t) == 15 and t[-1]["msp"] == row["msp"]
    soy = client.get("/api/mandi/prices?crop=Soybean").json()["prices"][0]
    t = client.get("/api/mandi/trends?crop=Soybean").json()["trends"]
    assert t[-1]["price"] == soy["modal_price"] and t[-1]["price"] - t[-2]["price"] == soy["change_amount"]


def test_weather_live_and_sample(client, monkeypatch):
    import httpx
    from app.services.weather_service import weather_service
    w = client.get("/api/weather/forecast?city=Ujjain").json()
    assert len(w["daily_forecast"]) == 7 and w["location"]["city"] == "Ujjain"

    payload = {
        "current": {"temperature_2m": 21.6, "relative_humidity_2m": 60, "wind_speed_10m": 22, "weather_code": 3},
        "daily": {"time": [f"2026-12-{18 + i}" for i in range(7)], "weather_code": [61] * 7, "temperature_2m_max": [25.4] * 7,
                  "temperature_2m_min": [11.2] * 7, "precipitation_probability_max": [70, None, 5, 5, 5, 5, 5],
                  "precipitation_sum": [12.0, 1, 0, 0, 0, 0, 0], "wind_speed_10m_max": [22] * 7},
    }

    async def fake_get(self, url, **kw):
        return httpx.Response(200, json=payload, request=httpx.Request("GET", url))

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)
    weather_service._cache.clear()
    w = client.get("/api/weather/forecast?city=Dhar").json()
    assert w["is_sample"] is False and w["current"]["temperature"] == 22
    assert w["spray_advisory"]["is_favorable"] is False and w["irrigation_advisory"]["status"] == "WAIT"
    weather_service._cache.clear()


def test_leaf_check_reads_the_photo(client):
    assert check(client, leaf())["health_status"] == "Healthy"
    assert check(client, leaf((225, 200, 60)))["disease_key"] == "Soybean___Yellow_Mosaic_Virus"
    assert check(client, leaf((120, 70, 30)), "Wheat")["disease_key"] == "Wheat___Brown_Rust"
    red = Image.effect_noise((300, 300), 80).convert("L")
    red = Image.merge("RGB", (red.point(lambda v: 150 + v // 3), Image.new("L", (300, 300)), Image.new("L", (300, 300))))
    for bad in (jpeg(red), jpeg(Image.new("RGB", (300, 300), (30, 140, 40))), b"not an image"):
        r = check(client, bad)
        assert r["status"] == "REJECTED" and r["message_hi"] and r["confidence"] is None


def test_history_belongs_to_the_farmer(client, demo):
    d = check(client, leaf((225, 200, 60)), headers=demo)
    h = client.get("/api/disease/history", headers=demo).json()
    assert h[0]["id"] == d["id"] and h[0]["thumbnail"].startswith("data:image/jpeg")
    assert client.get(f"/api/reports/diagnosis/{d['id']}/pdf", headers=demo).content[:4] == b"%PDF"
    assert client.get(f"/api/reports/diagnosis/{d['id']}/pdf").status_code == 401
    assert client.get("/api/reports/diagnosis/65a0000000000000000000ff/pdf", headers=demo).status_code == 404
    for row in client.get("/api/admin/recent-diagnoses").json()["diagnoses"]:
        assert not {"user_id", "thumbnail"} & set(row)


@pytest.mark.parametrize("lang", ["hi", "en"])
def test_pdf_from_result(client, lang):
    r = client.post(f"/api/reports/diagnosis/pdf?lang={lang}", json=check(client, leaf((225, 200, 60))))
    assert r.status_code == 200 and r.content[:4] == b"%PDF"


def test_produce_counts_only_what_is_there(client):
    img = Image.new("RGB", (400, 400), (235, 240, 235))
    d = ImageDraw.Draw(img)
    for x, y in ((90, 90), (290, 100), (190, 280)):
        d.ellipse([x - 45, y - 45, x + 45, y + 45], fill=(205, 40, 35))
    post = lambda im: client.post("/api/produce/detect", files={"file": ("a.jpg", jpeg(im), "image/jpeg")}, data={"crop_hint": "tomato"}).json()["data"]  # noqa: E731
    assert post(img)["total_count"] == 3
    assert post(Image.new("RGB", (300, 300), (30, 120, 50)))["total_count"] == 0
    assert client.post("/api/produce/detect", files={"file": ("a.jpg", b"x", "image/jpeg")}).status_code == 400


@pytest.mark.parametrize("q,lang,expect", [
    ("चने में इल्ली का इलाज क्या है?", "hi", "इल्ली"), ("सोयाबीन की पत्तियां पीली हो रही हैं", "hi", "सोयाबीन"),
    ("wheat MSP price", "en", "2,610"), ("Will it rain this week?", "en", "Indore"), ("hello", "en", "Hello"),
    ("Who won the cricket match?", "en", "don't have a reliable answer"),
])
def test_assistant(client, q, lang, expect):
    r = client.post("/api/assistant/chat", json={"message": q, "lang": lang, "session_id": "t1"})
    assert r.status_code == 200 and expect in r.json()["reply"]
    assert "Ramesh" not in r.json()["reply"]


def test_chat_history_is_private(client, demo):
    client.post("/api/assistant/chat", json={"message": "wheat rust", "lang": "en", "session_id": "mine"}, headers=demo)
    assert client.get("/api/assistant/history?session_id=mine", headers=demo).json()["messages"]
    assert not client.get("/api/assistant/history?session_id=mine").json()["messages"]


def test_llm_providers(client, monkeypatch):
    import httpx
    seen = {}

    async def fake_post(self, url, json=None, headers=None, **kw):
        seen.update(url=url, body=json)
        body = ({"candidates": [{"content": {"parts": [{"text": '{"diagnosis": "Wheat___Yellow_Rust", "certainty": "high"}' if "generationConfig" in json else "from gemini"}]}}]}
                if "google" in url else {"choices": [{"message": {"content": "from groq"}}]})
        return httpx.Response(200, json=body, request=httpx.Request("POST", url))

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)
    monkeypatch.setattr(settings, "LLM_API_KEY", "k")
    ask = lambda: client.post("/api/assistant/chat", json={"message": "wheat rust", "lang": "en"}).json()["reply"]  # noqa: E731
    monkeypatch.setattr(settings, "LLM_PROVIDER", "gemini")
    assert ask() == "from gemini"
    r = check(client, leaf((225, 200, 60)), "Wheat")
    assert (r["method"], r["disease_key"], r["certainty"]) == ("vision", "Wheat___Yellow_Rust", "high")
    monkeypatch.setattr(settings, "LLM_PROVIDER", "groq")
    assert ask() == "from groq" and "groq.com" in seen["url"]


def test_whatsapp_is_locked_down(client):
    r = client.post("/api/whatsapp/simulate", json={"phone_number": "9826012345", "message": "गेहूं में पहली सिंचाई कब करें?"}).json()
    assert "Ramesh" not in r["whatsapp_reply"] and "**" not in r["whatsapp_reply"]
    assert "verify_token" not in client.get("/api/whatsapp/status").json()
    bad = client.get("/api/whatsapp/webhook", params={"hub.mode": "subscribe", "hub.verify_token": "krishimitra-webhook-secret-token", "hub.challenge": "1"})
    assert bad.status_code == 403


def test_admin_stats(client):
    s = client.get("/api/admin/stats").json()
    assert s["models"]["crop_recommendation"]["accuracy"] == "95.1%" and s["total_farmers"] >= 1
