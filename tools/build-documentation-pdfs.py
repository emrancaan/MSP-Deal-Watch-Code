from __future__ import annotations

import html
import re
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    Image,
    KeepTogether,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
)
from PIL import Image as PillowImage


ROOT = Path(__file__).resolve().parents[1]
IMAGE_DIR = ROOT / "docs" / "images"
OUTPUT_DIR = ROOT / "output" / "pdf"


def normalize_text(value: str) -> str:
    replacements = {
        "\u2013": "-",
        "\u2014": "-",
        "\u2011": "-",
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u2022": "-",
        "\u2192": ">",
    }
    for source, target in replacements.items():
        value = value.replace(source, target)
    return value


def inline_markup(value: str) -> str:
    value = html.escape(normalize_text(value))
    value = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2" color="#0b57d0">\1</a>', value)
    value = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", value)
    value = re.sub(r"`([^`]+)`", r'<font name="Courier">\1</font>', value)
    return value


def scaled_image(path: Path, max_width: float, max_height: float) -> Image:
    with PillowImage.open(path) as source:
        width, height = source.size
    scale = min(max_width / width, max_height / height)
    return Image(str(path), width=width * scale, height=height * scale)


def parse_markdown(path: Path, styles: dict[str, ParagraphStyle]) -> list:
    lines = path.read_text(encoding="utf-8").splitlines()
    story = []
    paragraph_lines: list[str] = []
    code_lines: list[str] = []
    in_code = False

    def flush_paragraph() -> None:
        if paragraph_lines:
            story.append(Paragraph(inline_markup(" ".join(paragraph_lines)), styles["BodyText"]))
            story.append(Spacer(1, 2.5 * mm))
            paragraph_lines.clear()

    def flush_code() -> None:
        if code_lines:
            code = "<br/>".join(html.escape(normalize_text(line)) for line in code_lines)
            story.append(Paragraph(code, styles["CodeBlock"]))
            story.append(Spacer(1, 3 * mm))
            code_lines.clear()

    for raw_line in lines:
        line = raw_line.rstrip()
        if line.startswith("```"):
            flush_paragraph()
            if in_code:
                flush_code()
            in_code = not in_code
            continue
        if in_code:
            code_lines.append(line)
            continue
        if not line:
            flush_paragraph()
            continue

        heading = re.match(r"^(#{1,3})\s+(.+)$", line)
        if heading:
            flush_paragraph()
            level = len(heading.group(1))
            story.append(Paragraph(inline_markup(heading.group(2)), styles[f"Heading{level}"]))
            story.append(Spacer(1, 2 * mm))
            continue

        bullet = re.match(r"^\s*-\s+(.+)$", line)
        numbered = re.match(r"^\s*(\d+)\.\s+(.+)$", line)
        if bullet or numbered:
            flush_paragraph()
            prefix = "-" if bullet else f"{numbered.group(1)}."
            content = bullet.group(1) if bullet else numbered.group(2)
            story.append(Paragraph(f"{prefix}&nbsp;&nbsp;{inline_markup(content)}", styles["ListItem"]))
            continue

        paragraph_lines.append(line.strip())

    flush_paragraph()
    flush_code()
    return story


def build_styles() -> dict[str, ParagraphStyle]:
    sample = getSampleStyleSheet()
    return {
        "Title": ParagraphStyle(
            "Title",
            parent=sample["Title"],
            fontName="Helvetica-Bold",
            fontSize=27,
            leading=32,
            textColor=colors.HexColor("#174EA6"),
            alignment=TA_CENTER,
            spaceAfter=8 * mm,
        ),
        "Subtitle": ParagraphStyle(
            "Subtitle",
            parent=sample["BodyText"],
            fontSize=13,
            leading=18,
            textColor=colors.HexColor("#5F6368"),
            alignment=TA_CENTER,
        ),
        "Heading1": ParagraphStyle(
            "Heading1",
            parent=sample["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=20,
            leading=24,
            textColor=colors.HexColor("#174EA6"),
            spaceBefore=5 * mm,
            keepWithNext=True,
        ),
        "Heading2": ParagraphStyle(
            "Heading2",
            parent=sample["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=15,
            leading=19,
            textColor=colors.HexColor("#0B57D0"),
            spaceBefore=4 * mm,
            keepWithNext=True,
        ),
        "Heading3": ParagraphStyle(
            "Heading3",
            parent=sample["Heading3"],
            fontName="Helvetica-Bold",
            fontSize=12,
            leading=16,
            textColor=colors.HexColor("#188038"),
            spaceBefore=3 * mm,
            keepWithNext=True,
        ),
        "BodyText": ParagraphStyle(
            "BodyText",
            parent=sample["BodyText"],
            fontName="Helvetica",
            fontSize=9.6,
            leading=14,
            textColor=colors.HexColor("#202124"),
        ),
        "ListItem": ParagraphStyle(
            "ListItem",
            parent=sample["BodyText"],
            fontName="Helvetica",
            fontSize=9.5,
            leading=13.5,
            leftIndent=5 * mm,
            firstLineIndent=-4 * mm,
            spaceAfter=1.2 * mm,
        ),
        "CodeBlock": ParagraphStyle(
            "CodeBlock",
            parent=sample["Code"],
            fontName="Courier",
            fontSize=8.5,
            leading=12,
            textColor=colors.white,
            backColor=colors.HexColor("#202124"),
            borderPadding=8,
        ),
        "Caption": ParagraphStyle(
            "Caption",
            parent=sample["BodyText"],
            fontName="Helvetica-Oblique",
            fontSize=8.3,
            leading=11,
            textColor=colors.HexColor("#5F6368"),
            alignment=TA_CENTER,
            spaceBefore=2 * mm,
            spaceAfter=5 * mm,
        ),
    }


def draw_page(canvas, document) -> None:
    canvas.saveState()
    canvas.setStrokeColor(colors.HexColor("#DADCE0"))
    canvas.line(18 * mm, 15 * mm, A4[0] - 18 * mm, 15 * mm)
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#5F6368"))
    canvas.drawString(18 * mm, 10 * mm, "MSP Deal Watch CRM")
    canvas.drawRightString(A4[0] - 18 * mm, 10 * mm, f"Page {document.page}")
    canvas.restoreState()


def build_pdf(
    markdown_path: Path,
    output_path: Path,
    title: str,
    subtitle: str,
    screenshots: list[tuple[Path, str]],
) -> None:
    styles = build_styles()
    document = SimpleDocTemplate(
        str(output_path),
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=21 * mm,
        title=title,
        author="MSP Deal Watch",
    )
    story = [
        Spacer(1, 16 * mm),
        Paragraph(title, styles["Title"]),
        Paragraph(subtitle, styles["Subtitle"]),
        Spacer(1, 12 * mm),
        scaled_image(IMAGE_DIR / "menu-navigation.png", 170 * mm, 44 * mm),
        Paragraph(
            "The two custom spreadsheet menus are the main entry points for CRM and deal-analysis actions.",
            styles["Caption"],
        ),
        Spacer(1, 8 * mm),
        Paragraph("Version 1.0 - July 2026", styles["Subtitle"]),
        PageBreak(),
        Paragraph("Spreadsheet Interface", styles["Heading1"]),
    ]

    for image_path, caption in screenshots:
        figure = scaled_image(image_path, 174 * mm, 112 * mm)
        story.append(KeepTogether([figure, Paragraph(caption, styles["Caption"])]))

    story.append(PageBreak())
    story.extend(parse_markdown(markdown_path, styles))
    document.build(story, onFirstPage=draw_page, onLaterPages=draw_page)


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    build_pdf(
        ROOT / "USER_MANUAL.md",
        OUTPUT_DIR / "MSP-Deal-Watch-User-Manual.pdf",
        "MSP Deal Watch CRM",
        "Simplified User Manual",
        [
            (
                IMAGE_DIR / "help-sheet-and-tabs.png",
                "HELP sheet and the main working tabs used for pipeline, action queue, due diligence, analysis, timeline, and logs.",
            ),
        ],
    )
    build_pdf(
        ROOT / "README.md",
        OUTPUT_DIR / "MSP-Deal-Watch-Administrator-Guide.pdf",
        "MSP Deal Watch CRM",
        "Administrator and Deployment Guide",
        [
            (
                IMAGE_DIR / "settings-documentation-links.png",
                "Documentation link settings retained for compatibility with the HELP sheet.",
            ),
            (
                IMAGE_DIR / "help-sheet-and-tabs.png",
                "HELP sheet and the principal operational tabs after installation.",
            ),
        ],
    )
    print(f"Created PDFs in {OUTPUT_DIR}")


if __name__ == "__main__":
    main()
