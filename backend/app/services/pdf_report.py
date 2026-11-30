"""
KrishiMitra AI - PDF Action Report Generator
Generates ICAR/KVK-aligned Agricultural Diagnostic & Treatment Action Cards
"""

import io
import os
import logging
from datetime import datetime
from typing import Dict, Any, Optional

from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, HRFlowable
)
from reportlab.lib.units import inch

logger = logging.getLogger(__name__)


class PDFReportService:
    def __init__(self):
        self.styles = getSampleStyleSheet()
        self._setup_custom_styles()

    def _setup_custom_styles(self):
        """Creates specialized ReportLab styles for KrishiMitra agricultural reports."""
        self.title_style = ParagraphStyle(
            'KrishiTitle',
            parent=self.styles['Heading1'],
            fontName='Helvetica-Bold',
            fontSize=22,
            leading=26,
            textColor=colors.HexColor('#1B4332'),
            alignment=1, # Center
            spaceAfter=4
        )
        self.subtitle_style = ParagraphStyle(
            'KrishiSubtitle',
            parent=self.styles['Normal'],
            fontName='Helvetica',
            fontSize=10,
            leading=14,
            textColor=colors.HexColor('#2D6A4F'),
            alignment=1,
            spaceAfter=12
        )
        self.section_heading = ParagraphStyle(
            'KrishiSection',
            parent=self.styles['Heading2'],
            fontName='Helvetica-Bold',
            fontSize=13,
            leading=17,
            textColor=colors.HexColor('#1B4332'),
            spaceBefore=8,
            spaceAfter=6
        )
        self.body_style = ParagraphStyle(
            'KrishiBody',
            parent=self.styles['Normal'],
            fontName='Helvetica',
            fontSize=9.5,
            leading=13,
            textColor=colors.HexColor('#1C1C1C')
        )
        self.body_bold = ParagraphStyle(
            'KrishiBodyBold',
            parent=self.styles['Normal'],
            fontName='Helvetica-Bold',
            fontSize=9.5,
            leading=13,
            textColor=colors.HexColor('#1B4332')
        )
        self.footer_style = ParagraphStyle(
            'KrishiFooter',
            parent=self.styles['Normal'],
            fontName='Helvetica-Oblique',
            fontSize=8,
            leading=11,
            textColor=colors.HexColor('#6B7280'),
            alignment=1
        )

    def generate_diagnosis_pdf(self, diagnosis_data: Dict[str, Any], farmer_data: Optional[Dict[str, Any]] = None) -> bytes:
        """
        Builds a comprehensive, high-quality A4 PDF Action Card for a disease diagnosis.
        Returns the raw PDF bytes.
        """
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36
        )

        elements = []

        # ----------------------------------------------------------------------
        # 1. HEADER BRANDING & REPORT METADATA
        # ----------------------------------------------------------------------
        elements.append(Paragraph("KRISHIMITRA AI - CROP HEALTH ACTION REPORT", self.title_style))
        elements.append(Paragraph("Your Personal AI Farming Companion | ICAR & KVK Indore Advisory SOP", self.subtitle_style))
        elements.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor('#2D6A4F'), spaceAfter=10))

        diag_id = str(diagnosis_data.get("_id", diagnosis_data.get("id", "KM-REPORT-001")))[:16]
        created_at_raw = diagnosis_data.get("created_at")
        if isinstance(created_at_raw, datetime):
            date_str = created_at_raw.strftime("%d %B %Y, %I:%M %p")
        elif created_at_raw:
            date_str = str(created_at_raw)[:19].replace("T", " ")
        else:
            date_str = datetime.utcnow().strftime("%d %B %Y, %I:%M %p")

        # ----------------------------------------------------------------------
        # 2. FARMER & FARM IDENTITY TABLE
        # ----------------------------------------------------------------------
        farmer_name = farmer_data.get("name", "Farmer (Kisan Mitra)") if farmer_data else "Ramesh Patel"
        village = farmer_data.get("village", "Sanwer") if farmer_data else "Sanwer"
        district = farmer_data.get("district", "Indore") if farmer_data else "Indore"
        land_acres = str(farmer_data.get("land_area_acres", "4.5")) if farmer_data else "4.5"
        soil_type = farmer_data.get("soil_type", "Deep Black Cotton Soil") if farmer_data else "Deep Black Cotton Soil"

        farmer_info_data = [
            [
                Paragraph("<b>Farmer Name:</b>", self.body_style),
                Paragraph(farmer_name, self.body_bold),
                Paragraph("<b>Report ID:</b>", self.body_style),
                Paragraph(diag_id, self.body_style)
            ],
            [
                Paragraph("<b>Location:</b>", self.body_style),
                Paragraph(f"{village}, {district}, MP", self.body_style),
                Paragraph("<b>Date & Time:</b>", self.body_style),
                Paragraph(date_str, self.body_style)
            ],
            [
                Paragraph("<b>Land Holding:</b>", self.body_style),
                Paragraph(f"{land_acres} Acres", self.body_style),
                Paragraph("<b>Soil Type:</b>", self.body_style),
                Paragraph(soil_type, self.body_style)
            ]
        ]

        farmer_table = Table(farmer_info_data, colWidths=[1.3*inch, 2.3*inch, 1.2*inch, 2.5*inch])
        farmer_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F4F7F4')),
            ('PADDING', (0,0), (-1,-1), 5),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#D1E7DD')),
            ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E5EBE5')),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ]))
        elements.append(farmer_table)
        elements.append(Spacer(1, 12))

        # ----------------------------------------------------------------------
        # 3. DIAGNOSIS RESULT CARD
        # ----------------------------------------------------------------------
        elements.append(Paragraph("1. Pathology Diagnosis & Plant Health Assessment", self.section_heading))

        crop = diagnosis_data.get("crop", "Soybean")
        disease_en = diagnosis_data.get("disease_name_en") or diagnosis_data.get("disease_name", "Healthy Leaf")
        disease_hi = diagnosis_data.get("disease_name_hi", "")
        health_status = diagnosis_data.get("health_status", "Healthy")
        confidence = diagnosis_data.get("confidence", 0.95)
        conf_pct = f"{confidence * 100:.1f}%" if confidence else "N/A"

        status_color = colors.HexColor('#198754') if health_status == 'Healthy' else colors.HexColor('#DC3545')
        if health_status == 'Uncertain':
            status_color = colors.HexColor('#FFC107')

        diag_card_data = [
            [
                Paragraph("<b>Target Crop:</b>", self.body_style),
                Paragraph(f"<b>{crop}</b>", self.body_bold),
                Paragraph("<b>Health Status:</b>", self.body_style),
                Paragraph(f"<b><font color='{status_color.hexval()}'>{health_status.upper()}</font></b>", self.body_bold)
            ],
            [
                Paragraph("<b>Diagnosis:</b>", self.body_style),
                Paragraph(f"<b>{disease_en}</b><br/><i>{disease_hi}</i>", self.body_style),
                Paragraph("<b>AI Confidence:</b>", self.body_style),
                Paragraph(f"<b>{conf_pct}</b> (MobileNetV2 CNN)", self.body_bold)
            ]
        ]

        diag_table = Table(diag_card_data, colWidths=[1.3*inch, 2.5*inch, 1.2*inch, 2.3*inch])
        diag_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#FFFFFF')),
            ('PADDING', (0,0), (-1,-1), 6),
            ('BOX', (0,0), (-1,-1), 1.5, status_color),
            ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#F0F0F0')),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ]))
        elements.append(diag_table)
        elements.append(Spacer(1, 10))

        # ----------------------------------------------------------------------
        # 4. OBSERVED SYMPTOMS
        # ----------------------------------------------------------------------
        symptoms = diagnosis_data.get("symptoms", "No abnormal symptoms observed. Leaf chlorophyll level and vigor appear optimal.")
        elements.append(Paragraph("2. Symptoms Observed (Lakshan)", self.section_heading))
        elements.append(Paragraph(f"• {symptoms}", self.body_style))
        elements.append(Spacer(1, 10))

        # ----------------------------------------------------------------------
        # 5. RECOMMENDED ACTION PLAN (ORGANIC & CHEMICAL TREATMENTS)
        # ----------------------------------------------------------------------
        elements.append(Paragraph("3. Actionable Management Protocols (ICAR / KVK Indore SOP)", self.section_heading))

        treatment_rows = [
            [Paragraph("<b>Treatment Type</b>", self.body_bold), Paragraph("<b>Specific Dosage & Application Method (Per Acre)</b>", self.body_bold)]
        ]

        # Organic Treatments
        organic_list = diagnosis_data.get("organic_treatment", [])
        if organic_list:
            org_content = "<br/>".join([f"• {item}" for item in organic_list])
        else:
            org_content = "• Apply 5% Neem Seed Kernel Extract (NSKE) or Neem Oil 1500ppm (5ml/L) as natural preventive repellent."
        treatment_rows.append([
            Paragraph("<b>Organic / Biological<br/>(Jaivik Upchar)</b>", self.body_style),
            Paragraph(org_content, self.body_style)
        ])

        # Chemical Treatments
        chem_list = diagnosis_data.get("chemical_treatment", [])
        if chem_list:
            chem_content = "<br/>".join([f"• {item}" for item in chem_list])
        else:
            chem_content = "• No chemical fungicide required for healthy plant state. Continue regular field scouting."
        treatment_rows.append([
            Paragraph("<b>Chemical Control<br/>(Rasayanik Upchar)</b>", self.body_style),
            Paragraph(chem_content, self.body_style)
        ])

        # Prevention / Cultural
        prev_list = diagnosis_data.get("prevention", [])
        if prev_list:
            prev_content = "<br/>".join([f"• {item}" for item in prev_list])
        else:
            prev_content = "• Maintain clean field margins, prevent standing water, and use certified disease-free seeds."
        treatment_rows.append([
            Paragraph("<b>Cultural Prevention<br/>(Roktham)</b>", self.body_style),
            Paragraph(prev_content, self.body_style)
        ])

        treatment_table = Table(treatment_rows, colWidths=[2.0*inch, 5.3*inch])
        treatment_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#2D6A4F')),
            ('TEXTCOLOR', (0,0), (-1,0), colors.white),
            ('BOTTOMPADDING', (0,0), (-1,0), 6),
            ('TOPPADDING', (0,0), (-1,0), 6),
            ('BACKGROUND', (0,1), (0,-1), colors.HexColor('#F4F7F4')),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CCCCCC')),
            ('PADDING', (0,1), (-1,-1), 6),
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ]))
        elements.append(treatment_table)
        elements.append(Spacer(1, 14))

        # ----------------------------------------------------------------------
        # 6. HELPLINES & LEGAL DISCLAIMER
        # ----------------------------------------------------------------------
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#D1D5DB'), spaceAfter=8))
        elements.append(Paragraph(
            "<b>Emergency Agri Support:</b> Kisan Call Center: <b>1800-180-1551</b> (Toll-Free, 24x7) | "
            "KVK Kasturbagram Indore: <b>0731-2856275</b> | MP Farmer Welfare: mpkrishi.mp.gov.in",
            self.body_style
        ))
        elements.append(Spacer(1, 4))
        elements.append(Paragraph(
            "<i>Notice: This report was generated by KrishiMitra AI Computer Vision engine for educational and farm management guidance. "
            "Please follow local pesticide safety regulations and wear personal protective equipment (PPE) during chemical spraying.</i>",
            self.footer_style
        ))

        # Build document
        doc.build(elements)
        buffer.seek(0)
        return buffer.getvalue()


# Global singleton instance
pdf_report_service = PDFReportService()
