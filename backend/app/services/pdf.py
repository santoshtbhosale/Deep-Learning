from __future__ import annotations

from io import BytesIO
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

DISCLAIMER = (
    "Admission predictions are estimates based on historical and available data. "
    "They do not guarantee admission. Actual allotment depends on official CAP rules, "
    "seat availability, applicant preferences, merit and competition for the relevant year. "
    "Students must verify the final official CAP information before submission."
)


def build_report_pdf(payload: dict[str, Any]) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, title="CAP AI Admission Report")
    styles = getSampleStyleSheet()
    title = ParagraphStyle("T", parent=styles["Title"], fontName="Times-Bold", textColor=colors.HexColor("#4C1D95"))
    h = ParagraphStyle("H", parent=styles["Heading2"], fontName="Times-Bold", textColor=colors.HexColor("#5B21B6"))
    body = ParagraphStyle("B", parent=styles["BodyText"], fontName="Times-Roman", leading=14)
    story = []
    story.append(Paragraph("CAP AI — Complete Admission Report", title))
    story.append(Paragraph("Independent admission guidance platform. Not an official CET Cell / Government application.", body))
    story.append(Spacer(1, 12))
    story.append(Paragraph("1. Student Profile", h))
    story.append(Paragraph(f"Student ID: {payload.get('public_id')}", body))
    story.append(Paragraph(f"2. Admission Type: {payload.get('admission_label')}", body))
    story.append(Paragraph(f"3. CAP Round: {payload.get('cap_round')}", body))
    story.append(Spacer(1, 8))
    story.append(Paragraph("4. Selected Options", h))
    rows = [["#", "College", "Branch", "Est. chance"]]
    for i, opt in enumerate(payload.get("options", []), start=1):
        rows.append([str(i), opt.get("college_name", ""), opt.get("branch_name", ""), f"{opt.get('probability', 0)*100:.0f}%"])
    table = Table(rows, colWidths=[30, 220, 140, 80])
    table.setStyle(
        TableStyle(
            [
                ("FONTNAME", (0, 0), (-1, -1), "Times-Roman"),
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#EDE9FE")),
                ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#C4B5FD")),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
            ]
        )
    )
    story.append(table)
    story.append(Spacer(1, 8))
    story.append(Paragraph("5–12. Analysis summary", h))
    story.append(Paragraph(f"Risk score: {payload.get('risk_score')} / 100 ({payload.get('risk_label')})", body))
    story.append(Paragraph(f"Strategy simulation: {payload.get('strategies')}", body))
    story.append(Paragraph(f"Better-balanced alternatives found: {payload.get('alt_count', 0)} (not auto-added)", body))
    story.append(Spacer(1, 8))
    story.append(Paragraph("13. Final Strategy Summary", h))
    story.append(Paragraph(payload.get("summary", "Review your preferred colleges and official CAP notices."), body))
    story.append(Spacer(1, 16))
    story.append(Paragraph(DISCLAIMER, body))
    if payload.get("is_demo"):
        story.append(Paragraph("DATA NOTICE: This report includes DEMO sample cutoffs, clearly marked as demo.", body))
    doc.build(story)
    return buffer.getvalue()
