# Prompt: XtMate + Robbie API Integration

## Context
XtMate v3 is a restoration estimation web app. Robbie is an AI assistant that needs to pull room/scope data from XtMate and generate Xactimate-compatible line items.

**Repo:** `/home/ubuntu/xtmate-v3`
**Docs:** See `/docs/LIDAR-INTEGRATION.md` for full architecture.

---

## Task: Add Robbie Service Account API Access

### Step 1: Add environment variable
Add to `.env.example` and document:
```
ROBBIE_API_KEY=your-secret-key-here
```

### Step 2: Create auth helper for service accounts
Create `/src/lib/auth/service-account.ts`:
```typescript
// Service account authentication for external integrations (Robbie, webhooks)

export function validateServiceAccount(request: Request): { valid: boolean; service?: string } {
  const apiKey = request.headers.get('x-api-key');
  
  if (apiKey === process.env.ROBBIE_API_KEY) {
    return { valid: true, service: 'robbie' };
  }
  
  return { valid: false };
}
```

### Step 3: Create Robbie-specific API routes
Create `/src/app/api/robbie/estimate/[id]/route.ts`:
```typescript
// GET /api/robbie/estimate/[id]
// Returns full estimate data for Robbie to generate line items

import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { estimates, rooms, levels, pmScopeItems, photos, annotations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { validateServiceAccount } from "@/lib/auth/service-account";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteParams) {
  // Validate service account
  const auth = validateServiceAccount(request);
  if (!auth.valid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  // Fetch estimate with all related data
  const estimate = await db.query.estimates.findFirst({
    where: eq(estimates.id, id),
  });

  if (!estimate) {
    return NextResponse.json({ error: "Estimate not found" }, { status: 404 });
  }

  // Fetch related data
  const [estimateLevels, estimateRooms, estimatePmScope, estimatePhotos] = await Promise.all([
    db.query.levels.findMany({ where: eq(levels.estimateId, id) }),
    db.query.rooms.findMany({ where: eq(rooms.estimateId, id) }),
    db.query.pmScopeItems.findMany({ where: eq(pmScopeItems.estimateId, id) }),
    db.query.photos.findMany({ where: eq(photos.estimateId, id) }),
  ]);

  // Fetch annotations for each room
  const roomIds = estimateRooms.map(r => r.id);
  const estimateAnnotations = roomIds.length > 0 
    ? await db.query.annotations.findMany({
        where: (annotations, { inArray }) => inArray(annotations.roomId, roomIds),
      })
    : [];

  return NextResponse.json({
    estimate,
    levels: estimateLevels,
    rooms: estimateRooms,
    pmScope: estimatePmScope,
    photos: estimatePhotos,
    annotations: estimateAnnotations,
  });
}
```

### Step 4: Create line items submission endpoint
Create `/src/app/api/robbie/estimate/[id]/line-items/route.ts`:
```typescript
// POST /api/robbie/estimate/[id]/line-items
// Allows Robbie to submit generated line items

import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { estimates, lineItems } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { validateServiceAccount } from "@/lib/auth/service-account";
import { z } from "zod";

const lineItemSchema = z.object({
  roomId: z.string().uuid().optional(),
  category: z.string(),
  selector: z.string().optional(),
  description: z.string(),
  quantity: z.number(),
  unit: z.string(),
  unitPrice: z.number(),
  source: z.literal('ai_generated').default('ai_generated'),
  aiConfidence: z.number().optional(),
});

const requestSchema = z.object({
  items: z.array(lineItemSchema),
  replaceExisting: z.boolean().default(false),
});

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  const auth = validateServiceAccount(request);
  if (!auth.valid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  // Verify estimate exists
  const estimate = await db.query.estimates.findFirst({
    where: eq(estimates.id, id),
  });

  if (!estimate) {
    return NextResponse.json({ error: "Estimate not found" }, { status: 404 });
  }

  const body = await request.json();
  const { items, replaceExisting } = requestSchema.parse(body);

  // Optionally clear existing AI-generated items
  if (replaceExisting) {
    await db.delete(lineItems)
      .where(eq(lineItems.estimateId, id))
      .where(eq(lineItems.source, 'ai_generated'));
  }

  // Insert new line items
  const created = await db.insert(lineItems)
    .values(items.map((item, index) => ({
      estimateId: id,
      roomId: item.roomId,
      category: item.category,
      selector: item.selector,
      description: item.description,
      quantity: item.quantity,
      unit: item.unit,
      unitPrice: item.unitPrice,
      total: item.quantity * item.unitPrice,
      source: 'ai_generated' as const,
      aiConfidence: item.aiConfidence,
      order: index,
    })))
    .returning();

  return NextResponse.json({
    success: true,
    created: created.length,
    items: created,
  });
}
```

### Step 5: Export auth helper
Update `/src/lib/auth/index.ts` to export the new helper:
```typescript
export * from './service-account';
```

---

## Verification

After implementation, test with:
```bash
# Get estimate data
curl -X GET "https://xtmate-v3.vercel.app/api/robbie/estimate/TEST_ID" \
  -H "x-api-key: YOUR_ROBBIE_API_KEY"

# Submit line items
curl -X POST "https://xtmate-v3.vercel.app/api/robbie/estimate/TEST_ID/line-items" \
  -H "x-api-key: YOUR_ROBBIE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"items": [{"category": "DRY", "description": "Test", "quantity": 10, "unit": "SF", "unitPrice": 3.50}]}'
```

---

## Files to Create/Modify

| File | Action |
|------|--------|
| `.env.example` | Add `ROBBIE_API_KEY` |
| `src/lib/auth/service-account.ts` | Create (new) |
| `src/lib/auth/index.ts` | Export new helper |
| `src/app/api/robbie/estimate/[id]/route.ts` | Create (new) |
| `src/app/api/robbie/estimate/[id]/line-items/route.ts` | Create (new) |

**Total: 2 modified, 3 new files**

---

## After This

Once deployed, give Robbie the API key and he can:
1. Pull estimate + rooms + damage data
2. Generate line items with real quantities
3. Push line items back to XtMate
