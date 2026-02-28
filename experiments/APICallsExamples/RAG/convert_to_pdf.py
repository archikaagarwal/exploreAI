#!/usr/bin/env python3
"""
Convert RAG Architecture Guide markdown to PDF using reportlab
"""

import os
import sys

try:
    from reportlab.lib.pagesizes import letter, A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import inch
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle
    from reportlab.lib import colors
    from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
except ImportError:
    print("Installing required packages...")
    os.system("pip install reportlab")
    from reportlab.lib.pagesizes import letter, A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import inch
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle
    from reportlab.lib import colors
    from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY

# Read markdown file
md_file = "/Users/archikaagarwal/Desktop/Personal/ai-engineer/experiments/APICallsExamples/RAG/RAG_ARCHITECTURE_GUIDE.md"
pdf_file = "/Users/archikaagarwal/Desktop/Personal/ai-engineer/experiments/APICallsExamples/RAG/RAG_ARCHITECTURE_GUIDE.pdf"

with open(md_file, 'r') as f:
    content = f.read()

# Create PDF document
doc = SimpleDocTemplate(pdf_file, pagesize=letter,
                        rightMargin=0.75*inch, leftMargin=0.75*inch,
                        topMargin=0.75*inch, bottomMargin=0.75*inch)

# Container for PDF elements
elements = []

# Define custom styles
styles = getSampleStyleSheet()
title_style = ParagraphStyle(
    'CustomTitle',
    parent=styles['Heading1'],
    fontSize=24,
    textColor=colors.HexColor('#333333'),
    spaceAfter=30,
    alignment=TA_CENTER,
    fontName='Helvetica-Bold'
)

heading_style = ParagraphStyle(
    'CustomHeading',
    parent=styles['Heading2'],
    fontSize=14,
    textColor=colors.HexColor('#0066cc'),
    spaceAfter=12,
    spaceBefore=12,
    fontName='Helvetica-Bold'
)

body_style = ParagraphStyle(
    'CustomBody',
    parent=styles['BodyText'],
    fontSize=11,
    alignment=TA_JUSTIFY,
    spaceAfter=12,
    leading=14
)

# Parse and add content
lines = content.split('\n')
current_section = []

for line in lines:
    if line.startswith('# ') and not line.startswith('## '):
        # Title
        if current_section:
            elements.append(Spacer(1, 0.3*inch))
        title = line.replace('# ', '').strip()
        elements.append(Paragraph(title, title_style))
        elements.append(Spacer(1, 0.2*inch))
    elif line.startswith('## '):
        # Section heading
        if current_section:
            elements.append(Spacer(1, 0.1*inch))
        heading = line.replace('## ', '').strip()
        elements.append(Paragraph(heading, heading_style))
        elements.append(Spacer(1, 0.1*inch))
    elif line.startswith('### '):
        # Subsection
        subheading = line.replace('### ', '').strip()
        elements.append(Paragraph(subheading, styles['Heading3']))
        elements.append(Spacer(1, 0.05*inch))
    elif line.strip().startswith('```'):
        # Code block
        elements.append(Spacer(1, 0.1*inch))
    elif line.startswith('- ') or line.startswith('* '):
        # Bullet point
        text = line[2:].strip()
        elements.append(Paragraph('• ' + text, body_style))
    elif line.startswith('|'):
        # Table (simplified)
        elements.append(Spacer(1, 0.1*inch))
    elif line.strip() and not line.startswith('---'):
        # Regular text
        if line.strip():
            elements.append(Paragraph(line.strip(), body_style))
    elif line.strip() == '':
        elements.append(Spacer(1, 0.1*inch))

# Build PDF
try:
    doc.build(elements)
    print(f"✅ PDF created successfully: {pdf_file}")
except Exception as e:
    print(f"❌ Error creating PDF: {e}")
    sys.exit(1)
