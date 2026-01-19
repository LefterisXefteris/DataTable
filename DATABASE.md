# Database Documentation

Complete guide to the database schema, queries, and migrations.

## Overview

- **Database**: PostgreSQL (hosted on Neon)
- **ORM**: Drizzle
- **Schema Location**: `src/models/Schema.ts`
- **Migrations**: `migrations/` folder

---

## Database Tables

### 1. Categories
Lookup table for inventory categories.

```typescript
{
  categoryName: varchar(255) PRIMARY KEY
}
```

**Example Data:**
```sql
INSERT INTO "Categories" (CategoryName) VALUES
  ('Vegetables'),
  ('Meat'),
  ('Dairy');
```

**Usage:**
- Foreign key reference for `TableData.categoryName`
- Pre-populate with common hospitality categories

---

### 2. TableData (Inventory)
Core inventory tracking for hospitality businesses.

```typescript
{
  id: serial PRIMARY KEY,
  itemName: varchar(255) NOT NULL,
  quantity: doublePrecision NOT NULL,
  unit: varchar(50) NOT NULL,
  status: varchar(50) NOT NULL,
  date: date,
  categoryName: varchar(255),  // FK to Categories
  userId: varchar(255) NOT NULL // Multi-tenant isolation
}
```

**Example Query:**
```typescript
// Get user's inventory
const inventory = await db
  .select()
  .from(tableData)
  .where(eq(tableData.userId, userId));
```

**Status Values:**
- Active
- Inactive
- Pending
- Completed

**Unit Values:** kg, liters, pieces, boxes, etc.

---

### 3. StaffRota
Employee shift scheduling.

```typescript
{
  id: serial PRIMARY KEY,
  employeeName: varchar(255) NOT NULL,
  position: varchar(100) NOT NULL,
  shiftDate: date NOT NULL,
  startTime: time NOT NULL,
  endTime: time NOT NULL,
  location: varchar(100),
  status: varchar(50) NOT NULL,
  userId: varchar(255) NOT NULL
}
```

**Example Query:**
```typescript
// Get current week's shifts
const weekStart = '2026-01-18';
const weekEnd = '2026-01-24';

const shifts = await db
  .select()
  .from(staffRota)
  .where(
    and(
      eq(staffRota.userId, userId),
      gte(staffRota.shiftDate, weekStart),
      lte(staffRota.shiftDate, weekEnd)
    )
  );
```

**Status Values:**
- Scheduled
- Confirmed
- Pending
- Cancelled

---

### 4. CustomSheets ⭐ (JSONB - Flexible Schema)
**Most Important Table** - User-created dynamic sheets with NoSQL-like flexibility.

```typescript
{
  id: serial PRIMARY KEY,
  userId: varchar(255) NOT NULL,
  sheetName: varchar(255) NOT NULL,
  sheetType: varchar(100) DEFAULT 'custom',
  columns: jsonb NOT NULL,      // Array of column definitions
  rows: jsonb NOT NULL,          // Array of row objects
  metadata: jsonb,               // Optional metadata
  createdAt: timestamp DEFAULT now() NOT NULL,
  updatedAt: timestamp DEFAULT now() NOT NULL
}
```

**Indexes:**
```sql
CREATE INDEX idx_custom_sheets_user_id ON "CustomSheets" (userId);
CREATE INDEX idx_custom_sheets_type ON "CustomSheets" (sheetType);
```

#### JSONB Structure

**Columns (Array):**
```json
[
  {
    "id": "item",
    "name": "Item Name",
    "type": "text",
    "required": true,
    "locked": false
  },
  {
    "id": "qty",
    "name": "Quantity",
    "type": "number"
  },
  {
    "id": "status",
    "name": "Status",
    "type": "dropdown",
    "options": ["Active", "Inactive"]
  }
]
```

**Column Types:**
- `text` - String input
- `number` - Numeric input
- `date` - Date picker
- `dropdown` - Select from options

**Rows (Array of Objects):**
```json
[
  { "item": "Tomatoes", "qty": 50, "status": "Active" },
  { "item": "Lettuce", "qty": 30, "status": "Active" }
]
```

**Metadata (Optional Object):**
```json
{
  "source": "manual" | "ai_extraction" | "import",
  "confidence": 0.95,
  "extractedAt": "2026-01-18T12:00:00Z"
}
```

#### Example Queries

**Create Custom Sheet:**
```typescript
const [newSheet] = await db
  .insert(customSheets)
  .values({
    userId: 'user_123',
    sheetName: 'Restaurant Inventory',
    sheetType: 'custom',
    columns: [
      { id: 'item', name: 'Item Name', type: 'text' },
      { id: 'qty', name: 'Quantity', type: 'number' }
    ],
    rows: [
      { item: 'Tomatoes', qty: 50 },
      { item: 'Lettuce', qty: 30 }
    ],
    metadata: { source: 'manual' }
  })
  .returning();
```

**Update Sheet Data:**
```typescript
const [updated] = await db
  .update(customSheets)
  .set({
    rows: [
      { item: 'Tomatoes', qty: 45 }, // Updated quantity
      { item: 'Lettuce', qty: 30 },
      { item: 'Onions', qty: 20 } // New row
    ],
    updatedAt: new Date()
  })
  .where(
    and(
      eq(customSheets.id, sheetId),
      eq(customSheets.userId, userId) // Security!
    )
  )
  .returning();
```

**Add Column to Existing Sheet:**
```typescript
// Fetch current sheet
const [sheet] = await db
  .select()
  .from(customSheets)
  .where(eq(customSheets.id, sheetId));

// Add new column
const newColumns = [
  ...sheet.columns,
  { id: 'price', name: 'Price', type: 'number' }
];

// Update sheet
await db
  .update(customSheets)
  .set({ columns: newColumns, updatedAt: new Date() })
  .where(eq(customSheets.id, sheetId));
```

---

### 5. Subscriptions
Stripe subscription management.

```typescript
{
  id: serial PRIMARY KEY,
  userId: varchar(255) NOT NULL UNIQUE,
  stripeCustomerId: varchar(255) UNIQUE,
  stripeSubscriptionId: varchar(255) UNIQUE,
  stripePriceId: varchar(255),
  stripeCurrentPeriodEnd: timestamp,
  plan: varchar(50) DEFAULT 'free',     // 'free', 'basic', 'pro', 'enterprise'
  status: varchar(50) DEFAULT 'inactive', // 'active', 'inactive', 'canceled', 'past_due'
  createdAt: timestamp DEFAULT now() NOT NULL,
  updatedAt: timestamp DEFAULT now() NOT NULL
}
```

**Example Query:**
```typescript
// Check user's subscription
const [subscription] = await db
  .select()
  .from(subscriptions)
  .where(eq(subscriptions.userId, userId));

if (subscription?.status === 'active' && subscription.plan === 'pro') {
  // User has Pro plan
}
```

---

## Drizzle ORM Cheat Sheet

### Basic Operations

**SELECT (Read)**
```typescript
import { and, eq, gt, gte, lt, lte, or } from 'drizzle-orm';
import { db } from '@/libs/DB';
import { customSheets } from '@/models/Schema';

// Get all
const allSheets = await db.select().from(customSheets);

// Get with condition
const userSheets = await db
  .select()
  .from(customSheets)
  .where(eq(customSheets.userId, userId));

// Multiple conditions
const filtered = await db
  .select()
  .from(customSheets)
  .where(
    and(
      eq(customSheets.userId, userId),
      eq(customSheets.sheetType, 'custom')
    )
  );

// Get one record
const [sheet] = await db
  .select()
  .from(customSheets)
  .where(eq(customSheets.id, sheetId));
```

**INSERT (Create)**
```typescript
// Insert one (with returning)
const [newSheet] = await db
  .insert(customSheets)
  .values({
    userId,
    sheetName: 'New Sheet',
    columns: [],
    rows: []
  })
  .returning(); // Returns the created record

// Insert multiple
await db
  .insert(tableData)
  .values([
    { itemName: 'Item 1', quantity: 10, unit: 'kg', status: 'Active', userId },
    { itemName: 'Item 2', quantity: 20, unit: 'kg', status: 'Active', userId }
  ]);
```

**UPDATE (Modify)**
```typescript
// Update with returning
const [updated] = await db
  .update(customSheets)
  .set({
    sheetName: 'Updated Name',
    updatedAt: new Date()
  })
  .where(
    and(
      eq(customSheets.id, sheetId),
      eq(customSheets.userId, userId) // Always verify ownership!
    )
  )
  .returning();
```

**DELETE (Remove)**
```typescript
// Delete with returning
const [deleted] = await db
  .delete(customSheets)
  .where(
    and(
      eq(customSheets.id, sheetId),
      eq(customSheets.userId, userId) // Security check
    )
  )
  .returning();

// Check if deletion succeeded
if (!deleted) {
  throw new Error('Sheet not found or unauthorized');
}
```

### Advanced Queries

**Order By**
```typescript
import { asc, desc } from 'drizzle-orm';

const sheets = await db
  .select()
  .from(customSheets)
  .where(eq(customSheets.userId, userId))
  .orderBy(desc(customSheets.createdAt)); // Newest first
```

**Limit & Offset (Pagination)**
```typescript
const page = 2;
const pageSize = 10;

const sheets = await db
  .select()
  .from(customSheets)
  .where(eq(customSheets.userId, userId))
  .limit(pageSize)
  .offset((page - 1) * pageSize);
```

**Count**
```typescript
import { count } from 'drizzle-orm';

const [result] = await db
  .select({ count: count() })
  .from(customSheets)
  .where(eq(customSheets.userId, userId));

console.log(`Total sheets: ${result.count}`);
```

---

## Migrations

### Creating a Migration

1. **Modify schema** in `src/models/Schema.ts`

2. **Generate migration**:
```bash
npm run db:generate
```

3. **Review migration** in `migrations/` folder
   - Check SQL syntax
   - Ensure `IF NOT EXISTS` for safety

4. **Apply migration**:
```bash
npm run db:migrate
```

### Migration File Structure

```sql
-- migrations/0001_add_custom_sheets.sql

-- Add new table
CREATE TABLE IF NOT EXISTS "CustomSheets" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" varchar(255) NOT NULL,
  "sheetName" varchar(255) NOT NULL,
  "columns" jsonb NOT NULL,
  "rows" jsonb NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL
);

-- Add index
CREATE INDEX IF NOT EXISTS "idx_custom_sheets_user_id"
  ON "CustomSheets" ("userId");
```

### Rolling Back Migrations

⚠️ **Warning**: Drizzle doesn't have built-in rollback. You must:
1. Manually write a down migration SQL file
2. Run it with `psql` or database client

**Example rollback:**
```sql
-- Undo: migrations/0001_add_custom_sheets.sql
DROP INDEX IF EXISTS "idx_custom_sheets_user_id";
DROP TABLE IF EXISTS "CustomSheets";
```

---

## Security Best Practices

### 1. Always Filter by userId

❌ **WRONG** - Returns all users' data:
```typescript
const sheets = await db.select().from(customSheets);
```

✅ **CORRECT** - Returns only current user's data:
```typescript
const { userId } = await auth();
const sheets = await db
  .select()
  .from(customSheets)
  .where(eq(customSheets.userId, userId));
```

### 2. Verify Ownership Before Update/Delete

❌ **WRONG** - Could modify another user's data:
```typescript
await db
  .update(customSheets)
  .set({ sheetName: 'Hacked!' })
  .where(eq(customSheets.id, sheetId));
```

✅ **CORRECT** - Verifies user owns the sheet:
```typescript
const [updated] = await db
  .update(customSheets)
  .set({ sheetName: 'Updated' })
  .where(
    and(
      eq(customSheets.id, sheetId),
      eq(customSheets.userId, userId) // Must match!
    )
  )
  .returning();

if (!updated) {
  throw new Error('Unauthorized or not found');
}
```

### 3. Sanitize JSONB Input

```typescript
// Validate column structure
const isValidColumn = (col: any): boolean => {
  return (
    typeof col.id === 'string'
    && typeof col.name === 'string'
    && ['text', 'number', 'date', 'dropdown'].includes(col.type)
  );
};

// Use before inserting
if (!columns.every(isValidColumn)) {
  throw new Error('Invalid column structure');
}
```

---

## Performance Tips

### 1. Add Indexes
```sql
-- Already added for CustomSheets
CREATE INDEX idx_custom_sheets_user_id ON "CustomSheets" (userId);
CREATE INDEX idx_custom_sheets_type ON "CustomSheets" (sheetType);

-- Add more as needed
CREATE INDEX idx_table_data_user_id ON "TableData" (userId);
CREATE INDEX idx_staff_rota_user_shift ON "StaffRota" (userId, shiftDate);
```

### 2. Use Select Specific Columns
```typescript
// Instead of select()
const sheets = await db
  .select({
    id: customSheets.id,
    name: customSheets.sheetName
  })
  .from(customSheets)
  .where(eq(customSheets.userId, userId));
```

### 3. JSONB Query Optimization
```typescript
// Query inside JSONB (PostgreSQL specific)
import { sql } from 'drizzle-orm';

const sheets = await db
  .select()
  .from(customSheets)
  .where(
    sql`${customSheets.metadata}->>'source' = 'ai_extraction'`
  );
```

---

## Database Tools

### Drizzle Studio (Database GUI)
```bash
npm run db:studio
```
Opens browser GUI to view and edit data.

### Direct SQL Access
```bash
# Connect to Neon database
psql "postgresql://user:password@host/database?sslmode=require"

# Run SQL
SELECT * FROM "CustomSheets" WHERE "userId" = 'user_123';
```

---

## Common Issues

**Problem**: Migration fails with "relation already exists"
- **Solution**: Add `IF NOT EXISTS` to CREATE statements

**Problem**: Query returns no results
- **Solution**: Check userId filter, verify data exists

**Problem**: JSONB not updating
- **Solution**: Ensure you're passing a JavaScript object, not a string

**Problem**: Type errors with JSONB
- **Solution**: Use `.$type<YourType>()` in schema definition

---

## Example: Full CRUD for Custom Sheets

```typescript
import { and, desc, eq } from 'drizzle-orm';
import { db } from '@/libs/DB';
import { customSheets } from '@/models/Schema';

// CREATE
async function createSheet(userId: string, name: string) {
  const [sheet] = await db
    .insert(customSheets)
    .values({
      userId,
      sheetName: name,
      columns: [],
      rows: []
    })
    .returning();
  return sheet;
}

// READ (all)
async function getUserSheets(userId: string) {
  return await db
    .select()
    .from(customSheets)
    .where(eq(customSheets.userId, userId))
    .orderBy(desc(customSheets.createdAt));
}

// READ (one)
async function getSheet(userId: string, sheetId: number) {
  const [sheet] = await db
    .select()
    .from(customSheets)
    .where(
      and(
        eq(customSheets.id, sheetId),
        eq(customSheets.userId, userId)
      )
    );
  return sheet;
}

// UPDATE
async function updateSheet(userId: string, sheetId: number, data: Partial<typeof customSheets.$inferInsert>) {
  const [updated] = await db
    .update(customSheets)
    .set({ ...data, updatedAt: new Date() })
    .where(
      and(
        eq(customSheets.id, sheetId),
        eq(customSheets.userId, userId)
      )
    )
    .returning();
  return updated;
}

// DELETE
async function deleteSheet(userId: string, sheetId: number) {
  const [deleted] = await db
    .delete(customSheets)
    .where(
      and(
        eq(customSheets.id, sheetId),
        eq(customSheets.userId, userId)
      )
    )
    .returning();
  return deleted;
}
```

---

**Need Help?** Check the [Drizzle ORM Docs](https://orm.drizzle.team/docs) or ask in the team chat.
