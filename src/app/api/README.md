# API Routes Documentation

Backend API endpoints for the DataTable application.

## Overview

All API routes are located in `src/app/api/` and follow Next.js App Router conventions.

**Important**: Every API route must authenticate the user and filter data by `userId` for security.

---

## API Directory Structure

```
src/app/api/
├── custom-sheets/          # Custom sheet CRUD operations
│   ├── route.ts           # GET (list), POST (create)
│   └── [id]/route.ts      # GET, PATCH, DELETE individual sheet
├── ai/
│   └── extract-from-image/ # AI image extraction (OpenAI Vision)
├── stripe/
│   ├── checkout/          # Create Stripe checkout session
│   └── webhook/           # Handle Stripe webhooks
├── subscription/          # Get user subscription status
├── staff-rota/
│   ├── generate-image/    # Generate staff rota image
│   └── send-whatsapp/     # Send rota via WhatsApp
└── inventory/
    └── parse-image/       # Parse inventory from image
```

---

## API Route Pattern

### Standard Structure

```typescript
import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/libs/DB';
import { customSheets } from '@/models/Schema';

export async function GET() {
  // 1. Authenticate user
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  // 2. Query database (ALWAYS filter by userId!)
  const data = await db
    .select()
    .from(customSheets)
    .where(eq(customSheets.userId, userId));

  // 3. Return standardized response
  return NextResponse.json({
    success: true,
    data
  });
}
```

### Error Handling

```typescript
export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();

    // Validate input
    if (!body.sheetName) {
      return NextResponse.json(
        { error: 'Missing required field: sheetName' },
        { status: 400 }
      );
    }

    // Your logic here...

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
```

---

## Custom Sheets API

### GET /api/custom-sheets
Fetch all custom sheets for the current user.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "userId": "user_xxx",
      "sheetName": "Restaurant Inventory",
      "sheetType": "custom",
      "columns": [...],
      "rows": [...],
      "createdAt": "2026-01-18T12:00:00Z",
      "updatedAt": "2026-01-18T12:00:00Z"
    }
  ]
}
```

### POST /api/custom-sheets
Create a new custom sheet.

**Request Body:**
```json
{
  "sheetName": "My New Sheet",
  "sheetType": "custom",
  "columns": [
    { "id": "item", "name": "Item Name", "type": "text" }
  ],
  "rows": [],
  "metadata": {}
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 2,
    "sheetName": "My New Sheet",
    ...
  }
}
```

### GET /api/custom-sheets/[id]
Fetch a single custom sheet by ID.

**Parameters:**
- `id` (path parameter) - Sheet ID (number)

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "sheetName": "Restaurant Inventory",
    ...
  }
}
```

### PATCH /api/custom-sheets/[id]
Update a custom sheet (partial update).

**Request Body (partial):**
```json
{
  "sheetName": "Updated Name",
  "rows": [
    { "item": "Tomatoes", "qty": 50 }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "sheetName": "Updated Name",
    ...
  }
}
```

### DELETE /api/custom-sheets/[id]
Delete a custom sheet.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "message": "Custom sheet deleted successfully"
  }
}
```

---

## AI Extraction API

### POST /api/ai/extract-from-image
Extract structured data from an image using OpenAI Vision.

**Request Body:**
```json
{
  "imageUrl": "https://example.com/image.jpg",
  "prompt": "Extract table data from this image"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "columns": [...],
    "rows": [...],
    "confidence": 0.95,
    "dataType": "inventory"
  }
}
```

---

## Subscription API

### GET /api/subscription
Get current user's subscription status.

**Response:**
```json
{
  "success": true,
  "data": {
    "plan": "pro",
    "status": "active",
    "currentPeriodEnd": "2026-02-18T12:00:00Z"
  }
}
```

---

## Stripe API

### POST /api/stripe/checkout
Create a Stripe checkout session for subscription.

**Request Body:**
```json
{
  "priceId": "price_xxx"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "sessionId": "cs_xxx",
    "url": "https://checkout.stripe.com/..."
  }
}
```

### POST /api/stripe/webhook
Handle Stripe webhook events (internal use only).

**Headers Required:**
- `stripe-signature` - Webhook signature

**Events Handled:**
- `checkout.session.completed`
- `customer.subscription.updated`
- `customer.subscription.deleted`

---

## Security Best Practices

### 1. Always Authenticate

```typescript
const { userId } = await auth();
if (!userId) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}
```

### 2. Always Filter by userId

```typescript
// ❌ WRONG - Security vulnerability!
const sheets = await db.select().from(customSheets);

// ✅ CORRECT - Only user's data
const sheets = await db
  .select()
  .from(customSheets)
  .where(eq(customSheets.userId, userId));
```

### 3. Verify Ownership Before Modification

```typescript
// PATCH /api/custom-sheets/[id]
const [updated] = await db
  .update(customSheets)
  .set({ sheetName: 'New Name' })
  .where(
    and(
      eq(customSheets.id, sheetId),
      eq(customSheets.userId, userId) // Must verify user owns this sheet!
    )
  )
  .returning();

if (!updated) {
  return NextResponse.json({ error: 'Not found or unauthorized' }, { status: 404 });
}
```

### 4. Validate Input

```typescript
const body = await req.json();

// Check required fields
if (!body.sheetName || !body.columns || !body.rows) {
  return NextResponse.json(
    { error: 'Missing required fields' },
    { status: 400 }
  );
}

// Validate types
if (!Array.isArray(body.columns)) {
  return NextResponse.json(
    { error: 'Columns must be an array' },
    { status: 400 }
  );
}
```

### 5. Handle Errors Gracefully

```typescript
try {
  // Your code
} catch (error) {
  console.error('API Error:', error); // Log for debugging
  return NextResponse.json(
    { error: 'Internal server error' },
    { status: 500 }
  );
}
```

---

## HTTP Status Codes

| Code | Meaning | When to Use |
|------|---------|-------------|
| 200 | OK | Successful GET, PATCH, DELETE |
| 201 | Created | Successful POST (new resource created) |
| 400 | Bad Request | Invalid input, missing required fields |
| 401 | Unauthorized | User not authenticated |
| 404 | Not Found | Resource doesn't exist or user doesn't own it |
| 500 | Internal Server Error | Unexpected error (database error, etc.) |

---

## Response Format

### Success Response
```json
{
  "success": true,
  "data": { ... }
}
```

### Error Response
```json
{
  "error": "Error message description"
}
```

Or using utility:
```typescript
import { error, success } from '@/utils/errorHandler';

// Success
return NextResponse.json(success(data));

// Error
return NextResponse.json(error('Error message'), { status: 400 });
```

---

## Testing API Routes

### Using curl

```bash
# GET request
curl http://localhost:3000/api/custom-sheets \
  -H "Cookie: __session=xxx"

# POST request
curl -X POST http://localhost:3000/api/custom-sheets \
  -H "Content-Type: application/json" \
  -H "Cookie: __session=xxx" \
  -d '{"sheetName":"Test","columns":[],"rows":[]}'

# PATCH request
curl -X PATCH http://localhost:3000/api/custom-sheets/1 \
  -H "Content-Type: application/json" \
  -H "Cookie: __session=xxx" \
  -d '{"sheetName":"Updated"}'

# DELETE request
curl -X DELETE http://localhost:3000/api/custom-sheets/1 \
  -H "Cookie: __session=xxx"
```

### Using Browser Console

```javascript
// Logged-in user can call from browser console
const response = await fetch('/api/custom-sheets');
const data = await response.json();
console.log(data);

// Create new sheet
const response = await fetch('/api/custom-sheets', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    sheetName: 'Test Sheet',
    columns: [],
    rows: []
  })
});
const data = await response.json();
console.log(data);
```

---

## Adding a New API Route

1. **Create the file**:
```bash
src/app/api/your-endpoint/route.ts
```

2. **Add the code**:
```typescript
import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Your logic here

  return NextResponse.json({ success: true, data: [] });
}
```

3. **Test it**:
```bash
curl http://localhost:3000/api/your-endpoint
```

---

## Common Issues

**Problem**: API returns 401 Unauthorized
- **Fix**: Check Clerk configuration, verify user is signed in

**Problem**: API returns 404
- **Fix**: Check file is named `route.ts`, not `index.ts`

**Problem**: Can't access request body
- **Fix**: Use `await req.json()` to parse JSON body

**Problem**: Database query returns empty
- **Fix**: Verify userId filter is applied, check data exists

**Problem**: CORS errors
- **Fix**: API routes in Next.js don't need CORS setup, check if calling external API

---

## Useful Links

- [Next.js Route Handlers](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)
- [Clerk Authentication](https://clerk.com/docs/references/nextjs/overview)
- [Drizzle ORM Docs](https://orm.drizzle.team/docs)

---

**Need more help?** Check `DEVELOPER_GUIDE.md` or `TROUBLESHOOTING.md`
