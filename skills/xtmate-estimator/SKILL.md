---
name: xtmate-estimator
description: Generate Xactimate-compatible restoration estimates from damage descriptions. Use when creating estimates for water, fire, mold damage, or demolition projects. Supports ESX export format for direct Xactimate import.
---

# XtMate Estimator

Generate professional restoration estimates from plain-language damage descriptions.

## Quick Start

```bash
# Generate estimate from scope description
python3 {baseDir}/scripts/estimate.py --scope "Water damage to kitchen - affected drywall, flooring, cabinets"

# With room measurements
python3 {baseDir}/scripts/estimate.py --scope "Mold remediation in basement" --area 450

# Output ESX format
python3 {baseDir}/scripts/estimate.py --scope "Fire damage cleanup" --format esx --output estimate.esx
```

## Workflow

1. **Receive scope** — Plain language description of damage
2. **Analyze damage type** — Water, fire, mold, demolition, etc.
3. **Generate line items** — Create Xactimate-compatible items with codes
4. **Calculate quantities** — Based on measurements or estimates
5. **Output** — JSON, CSV, or ESX format

## Scope Description Format

Provide damage descriptions including:
- **Damage type**: water, fire, mold, smoke, demolition
- **Affected areas**: rooms, surfaces (walls, floors, ceilings)
- **Materials**: drywall, carpet, hardwood, tile, cabinets
- **Measurements**: square footage when available

### Example Scopes

**Water Damage:**
```
Kitchen water damage from dishwasher leak.
- 150 SF hardwood flooring affected
- Lower cabinets water damaged (12 LF)
- Drywall wet to 2ft height on 3 walls (45 LF)
- Baseboards need replacement (45 LF)
```

**Fire/Smoke Damage:**
```
Living room fire damage.
- Ceiling drywall 200 SF - replace
- Walls smoke damaged 400 SF - clean/seal/paint
- Carpet 200 SF - replace
- Window 3x4 - replace
```

## XtMate v3 Integration

If XtMate v3 is deployed, use the API endpoints:

```bash
# Generate scope suggestions
curl -X POST https://xtmate-v3.vercel.app/api/ai/suggest-scope \
  -H "Content-Type: application/json" \
  -d '{"jobType": "water", "description": "Kitchen leak damage"}'

# Analyze photo for damage
curl -X POST https://xtmate-v3.vercel.app/api/ai/analyze-photo \
  -H "Content-Type: application/json" \
  -d '{"imageUrl": "https://...", "damageType": "water"}'
```

## Output Formats

### JSON (default)
```json
{
  "lineItems": [
    {"category": "DEM", "description": "R&R Drywall", "quantity": 45, "unit": "SF", "unitPrice": 3.50},
    {"category": "FLR", "description": "R&R Hardwood flooring", "quantity": 150, "unit": "SF", "unitPrice": 12.00}
  ],
  "total": 1957.50
}
```

### ESX (Xactimate Import)
XML format compatible with Xactimate import. Use `--format esx` flag.

## Reference

See [references/xactimate-categories.md](references/xactimate-categories.md) for:
- Category codes (DEM, WTR, DRY, FLR, etc.)
- Unit types (SF, LF, EA, HR)
- Common line items by damage type

## Tips

- Always specify measurements when available
- Include material types (drywall, carpet, tile)
- Note severity (wet, saturated, charred, smoke-damaged)
- Mention if items need R&R (remove & replace) vs repair
