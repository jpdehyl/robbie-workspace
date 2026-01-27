#!/usr/bin/env python3
"""
XtMate Estimator - Generate Xactimate-compatible estimates from scope descriptions.

Usage:
    python estimate.py --scope "Water damage description..."
    python estimate.py --scope "..." --format esx --output estimate.esx
    python estimate.py --scope "..." --area 500 --json
"""

import argparse
import json
import os
import sys
from datetime import datetime

try:
    from openai import OpenAI
except ImportError:
    print("Error: openai package required. Install with: pip install openai")
    sys.exit(1)

# Xactimate category codes for reference
CATEGORIES = {
    "DEM": "Demolition",
    "CLN": "Cleaning", 
    "HAZ": "Hazardous Materials",
    "WTR": "Water Mitigation",
    "DRY": "Drying",
    "FRM": "Framing",
    "DRW": "Drywall",
    "PNT": "Painting",
    "FLR": "Flooring",
    "CRP": "Carpet",
    "TLE": "Tile",
    "HWF": "Hardwood Flooring",
    "TRM": "Trim",
    "CAB": "Cabinets",
    "CTR": "Countertops",
    "ELE": "Electrical",
    "PLB": "Plumbing",
    "INS": "Insulation",
    "EQP": "Equipment",
    "GEN": "General",
}

UNITS = ["SF", "LF", "SY", "EA", "HR", "DAY", "CY"]


def generate_estimate(scope: str, area: float = None) -> dict:
    """Generate line items from scope description using AI."""
    
    client = OpenAI(api_key=os.environ.get("OPENAI_API_KEY"))
    
    area_context = f"Total affected area: {area} SF. " if area else ""
    
    prompt = f"""You are an expert restoration estimator. Generate Xactimate-compatible line items for this scope:

{scope}

{area_context}

Return a JSON object with:
- "lineItems": array of items, each with:
  - "category": Xactimate code (DEM, WTR, DRY, FLR, DRW, PNT, TRM, CAB, etc.)
  - "description": Line item description (e.g., "R&R Drywall 1/2\"")
  - "quantity": Number
  - "unit": SF, LF, SY, EA, HR, DAY
  - "unitPrice": Estimated price per unit in CAD
- "subtotal": Sum of all line items
- "overhead": 10% overhead
- "profit": 10% profit  
- "total": Grand total with O&P
- "notes": Any relevant notes

Use realistic BC Canada pricing. Be thorough but not excessive."""

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": "You are an expert Xactimate estimator. Return only valid JSON."},
            {"role": "user", "content": prompt}
        ],
        response_format={"type": "json_object"},
        temperature=0.3
    )
    
    result = json.loads(response.choices[0].message.content)
    result["generatedAt"] = datetime.now().isoformat()
    result["scope"] = scope
    
    # Calculate totals locally (don't rely on AI math)
    subtotal = sum(
        item.get("quantity", 0) * item.get("unitPrice", 0) 
        for item in result.get("lineItems", [])
    )
    result["subtotal"] = round(subtotal, 2)
    result["overhead"] = round(subtotal * 0.10, 2)
    result["profit"] = round(subtotal * 0.10, 2)
    result["total"] = round(subtotal * 1.20, 2)  # subtotal + 10% O + 10% P
    
    return result


def to_esx(estimate: dict, project_name: str = "Estimate") -> str:
    """Convert estimate to ESX XML format for Xactimate import."""
    
    items_xml = ""
    for i, item in enumerate(estimate.get("lineItems", []), 1):
        items_xml += f"""
    <LineItem>
      <LineNumber>{i}</LineNumber>
      <Category>{item.get('category', 'GEN')}</Category>
      <Description>{item.get('description', '')}</Description>
      <Quantity>{item.get('quantity', 0)}</Quantity>
      <Unit>{item.get('unit', 'EA')}</Unit>
      <UnitPrice>{item.get('unitPrice', 0)}</UnitPrice>
      <Total>{item.get('quantity', 0) * item.get('unitPrice', 0):.2f}</Total>
    </LineItem>"""
    
    esx = f"""<?xml version="1.0" encoding="UTF-8"?>
<Estimate xmlns="http://www.xactware.com/esx">
  <Header>
    <ProjectName>{project_name}</ProjectName>
    <GeneratedDate>{estimate.get('generatedAt', datetime.now().isoformat())}</GeneratedDate>
    <Currency>CAD</Currency>
  </Header>
  <LineItems>{items_xml}
  </LineItems>
  <Summary>
    <Subtotal>{estimate.get('subtotal', 0):.2f}</Subtotal>
    <Overhead>{estimate.get('overhead', 0):.2f}</Overhead>
    <Profit>{estimate.get('profit', 0):.2f}</Profit>
    <Total>{estimate.get('total', 0):.2f}</Total>
  </Summary>
  <Notes>{estimate.get('notes', '')}</Notes>
</Estimate>"""
    
    return esx


def main():
    parser = argparse.ArgumentParser(description="Generate Xactimate estimates from scope descriptions")
    parser.add_argument("--scope", "-s", required=True, help="Damage scope description")
    parser.add_argument("--area", "-a", type=float, help="Total affected area in SF")
    parser.add_argument("--format", "-f", choices=["json", "esx", "csv"], default="json", help="Output format")
    parser.add_argument("--output", "-o", help="Output file path")
    parser.add_argument("--project", "-p", default="Estimate", help="Project name for ESX")
    
    args = parser.parse_args()
    
    if not os.environ.get("OPENAI_API_KEY"):
        print("Error: OPENAI_API_KEY environment variable required")
        sys.exit(1)
    
    print(f"Generating estimate for: {args.scope[:50]}...", file=sys.stderr)
    
    estimate = generate_estimate(args.scope, args.area)
    
    if args.format == "json":
        output = json.dumps(estimate, indent=2)
    elif args.format == "esx":
        output = to_esx(estimate, args.project)
    elif args.format == "csv":
        lines = ["Category,Description,Quantity,Unit,UnitPrice,Total"]
        for item in estimate.get("lineItems", []):
            total = item.get("quantity", 0) * item.get("unitPrice", 0)
            lines.append(f"{item.get('category','')},{item.get('description','')},{item.get('quantity',0)},{item.get('unit','')},{item.get('unitPrice',0)},{total:.2f}")
        output = "\n".join(lines)
    
    if args.output:
        with open(args.output, "w") as f:
            f.write(output)
        print(f"Saved to {args.output}", file=sys.stderr)
    else:
        print(output)
    
    # Print summary
    print(f"\n--- Summary ---", file=sys.stderr)
    print(f"Line Items: {len(estimate.get('lineItems', []))}", file=sys.stderr)
    print(f"Total: ${estimate.get('total', 0):,.2f} CAD", file=sys.stderr)


if __name__ == "__main__":
    main()
