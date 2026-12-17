"""One-page A4 crop health report in Hindi or English."""
import io
import os
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

FONTS = os.path.join(os.path.dirname(__file__), "..", "assets", "fonts")
# shapable=True joins Devanagari letters correctly (needs uharfbuzz). Without it Hindi prints broken.
pdfmetrics.registerFont(TTFont("Mukta", os.path.join(FONTS, "Mukta_400Regular.ttf"), shapable=True))
pdfmetrics.registerFont(TTFont("Mukta-Bold", os.path.join(FONTS, "Mukta_700Bold.ttf"), shapable=True))

INK, GREEN, MUTED = colors.HexColor("#1F2A22"), colors.HexColor("#17603A"), colors.HexColor("#5B665D")
LINE, TINT = colors.HexColor("#D5DDD3"), colors.HexColor("#F1F5EE")
STATUS = {"Healthy": colors.HexColor("#17603A"), "Unhealthy": colors.HexColor("#A93226"), "Uncertain": colors.HexColor("#8A5A00")}

TEXT = {
    "hi": {
        "title": "फसल स्वास्थ्य रिपोर्ट", "farmer": "किसान", "place": "स्थान", "land": "जमीन", "soil": "मिट्टी", "crop": "फसल",
        "date": "तारीख", "acre": "एकड़", "Healthy": "स्वस्थ", "Unhealthy": "रोग के लक्षण", "Uncertain": "पक्की पहचान नहीं",
        "leaf": "पत्ती की जांच", "symptoms": "लक्षण", "organic": "जैविक उपचार", "chemical": "रासायनिक उपचार", "prevention": "बचाव",
        "measured": "हरा {g}%, पीला {y}%, भूरा {b}%",
        "colour": "यह नतीजा पत्ती के रंग को नापकर निकाला गया है। यह प्रयोगशाला जांच नहीं है।",
        "vision": "यह नतीजा AI विज़न मॉडल ने फोटो देखकर दिया है। यह प्रयोगशाला जांच नहीं है।",
        "cnn": "यह नतीजा प्रशिक्षित इमेज मॉडल ने दिया है। यह प्रयोगशाला जांच नहीं है।",
        "note": "छिड़काव से पहले अपने कृषि विज्ञान केंद्र (KVK) से पुष्टि करें और दवा के डिब्बे का लेबल पढ़ें। दस्ताने और मास्क पहनें।",
        "help": "किसान कॉल सेंटर: 1800-180-1551 (टोल फ्री)",
    },
    "en": {
        "title": "Crop health report", "farmer": "Farmer", "place": "Place", "land": "Land", "soil": "Soil", "crop": "Crop",
        "date": "Date", "acre": "acres", "Healthy": "Healthy", "Unhealthy": "Signs of disease", "Uncertain": "Not certain",
        "leaf": "Leaf check", "symptoms": "Symptoms", "organic": "Organic treatment", "chemical": "Chemical treatment", "prevention": "Prevention",
        "measured": "{g}% green, {y}% yellow, {b}% brown",
        "colour": "This result comes from measuring leaf colour. It is not a laboratory test.",
        "vision": "This result comes from an AI vision model reading the photo. It is not a laboratory test.",
        "cnn": "This result comes from a trained image model. It is not a laboratory test.",
        "note": "Confirm with your Krishi Vigyan Kendra (KVK) before spraying, and follow the product label. Wear gloves and a mask.",
        "help": "Kisan Call Centre: 1800-180-1551 (toll free)",
    },
}
CROP_HI = {"Soybean": "सोयाबीन", "Wheat": "गेहूं", "Chickpea": "चना", "Tomato": "टमाटर", "Potato": "आलू"}


def _style(name: str, size: float, bold: bool = False, color=INK, **kw) -> ParagraphStyle:
    return ParagraphStyle(name, fontName="Mukta-Bold" if bold else "Mukta", fontSize=size, leading=size * 1.5,
                          textColor=color, **kw)


BRAND, TITLE = _style("brand", 11, True, GREEN), _style("title", 21, True)
HEAD, BODY = _style("head", 12.5, True, GREEN, spaceBefore=9, spaceAfter=2), _style("body", 10.5)
LABEL, SMALL = _style("label", 9, color=MUTED), _style("small", 9, color=MUTED)
ITEM = _style("item", 10.5, leftIndent=11, bulletIndent=1)


def P(text: str, style: ParagraphStyle, **kw) -> Paragraph:
    """Shape Devanagari only. Shaping Latin text as well switches on decorative ct and st ligatures."""
    if any("\u0900" <= c <= "\u097f" for c in text):
        style = ParagraphStyle(style.name + "-hi", parent=style, shaping=1)
    return Paragraph(text, style, **kw)


class PDFReportService:
    def generate_diagnosis_pdf(self, d: Dict[str, Any], farmer: Optional[Dict[str, Any]] = None, lang: str = "en") -> bytes:
        t = TEXT["hi" if lang == "hi" else "en"]
        en = lang != "hi"

        def pick(field: str):
            return (d.get(f"{field}_en") or d.get(field)) if en else d.get(field)

        created = d.get("created_at")
        if isinstance(created, str):
            created = datetime.fromisoformat(created.replace("Z", "+00:00")).replace(tzinfo=None)
        date = ((created or datetime.utcnow()) + timedelta(hours=5, minutes=30)).strftime("%d-%m-%Y")
        crop = d.get("crop") or ""
        facts = [(t["crop"], crop if en else CROP_HI.get(crop, crop)), (t["date"], date)]
        if farmer:
            facts = [
                (t["farmer"], farmer.get("name")),
                (t["place"], ", ".join(x for x in (farmer.get("village"), farmer.get("district")) if x)),
                (t["land"], f"{farmer['land_area_acres']:g} {t['acre']}" if farmer.get("land_area_acres") else None),
                *facts,
            ]
        cells = [[P(escape(k), LABEL), P(escape(str(v)), BODY)] for k, v in facts if v]

        status = d.get("health_status") if d.get("health_status") in STATUS else "Uncertain"
        name = d.get("disease_name_en") if en else d.get("disease_name_hi")
        story: List[Any] = [
            P("KrishiMitra AI" if en else "कृषिमित्र AI", BRAND), P(t["title"], TITLE), Spacer(1, 4 * mm),
            Table([cells], colWidths=[174 * mm / len(cells)] * len(cells), style=TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), TINT), ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 8), ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ])),
            Spacer(1, 5 * mm),
            P(t[status], _style("status", 11, True, STATUS[status])),
            P(escape(name or ""), _style("name", 16, True)),
        ]
        leaf = d.get("leaf_analysis")
        if leaf:
            measured = t["measured"].format(g=round(leaf["green"] * 100), y=round(leaf["yellow"] * 100), b=round(leaf["brown"] * 100))
            story.append(P(f"{t['leaf']}: {measured}", BODY))
        story.append(P(t.get(d.get("method") or "colour", t["colour"]), SMALL))
        if pick("symptoms"):
            story += [P(t["symptoms"], HEAD), P(escape(pick("symptoms")), BODY)]
        for key in ("organic", "chemical", "prevention"):
            items = pick("prevention" if key == "prevention" else f"{key}_treatment")
            if items:
                story.append(P(t[key], HEAD))
                story += [P(escape(i), ITEM, bulletText="•") for i in items]
        story += [
            Spacer(1, 6 * mm),
            Table([[[P(t["note"], BODY), P(t["help"], _style("help", 10.5, True))]]], colWidths=[174 * mm],
                  style=TableStyle([("BOX", (0, 0), (-1, -1), 0.8, LINE), ("LEFTPADDING", (0, 0), (-1, -1), 10),
                                    ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 9)])),
        ]
        buf = io.BytesIO()
        SimpleDocTemplate(buf, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=15 * mm, bottomMargin=14 * mm,
                          title=t["title"], author="KrishiMitra AI").build(story)
        return buf.getvalue()


pdf_report_service = PDFReportService()
