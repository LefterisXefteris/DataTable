# Quick Reference Guide

Fast lookup for common tasks and patterns.

## 📚 Documentation Index

- **DEVELOPER_GUIDE.md** - Complete onboarding guide for junior developers
- **CLAUDE.md** - AI assistant context and project architecture
- **DATABASE.md** - Database schema and Drizzle ORM reference
- **TROUBLESHOOTING.md** - Common issues and solutions
- **src/app/api/README.md** - API routes documentation

---

## 🚀 Getting Started (5 Minutes)

```bash
# 1. Install dependencies
npm install

# 2. Set up environment variables
cp .env .env.local
# Edit .env.local with your secrets (Clerk, Stripe, etc.)

# 3. Run database migrations
npm run db:migrate

# 4. Start dev server
npm run dev

# 5. Open browser
open http://localhost:3000
```

---

## 🔧 Common Commands

```bash
# Development
npm run dev                  # Start dev server

# Database
npm run db:studio           # Open database GUI
npm run db:generate         # Generate migration from schema
npm run db:migrate          # Apply migrations

# Code Quality
npm run check:types         # Check TypeScript
npm run lint                # Run ESLint
npm run lint:fix            # Auto-fix lint errors

# Build
npm run build               # Production build
npm start                   # Run production build
```

---

## 📁 Project Structure

```
DataTable/
├── src/
│   ├── app/
│   │   ├── [locale]/(auth)/dashboard/  # Main app (protected)
│   │   ├── api/                        # API routes
│   │   └── [locale]/datatable/         # DataTable components
│   ├── components/                     # Reusable UI components
│   ├── models/Schema.ts                # Database schema
│   ├── libs/DB.ts                      # Database connection
│   └── utils/                          # Helper functions
├── migrations/                         # SQL migrations
└── public/                             # Static files
```

---

## 🗄️ Database Quick Reference

### Import Database & Schema
```typescript
import { and, desc, eq } from 'drizzle-orm';
import { db } from '@/libs/DB';
import { customSheets, staffRota, tableData } from '@/models/Schema';
```

### SELECT (Read)
```typescript
// Get all user's sheets
const sheets = await db
  .select()
  .from(customSheets)
  .where(eq(customSheets.userId, userId));

// Get one sheet
const [sheet] = await db
  .select()
  .from(customSheets)
  .where(eq(customSheets.id, sheetId));
```

### INSERT (Create)
```typescript
const [newSheet] = await db
  .insert(customSheets)
  .values({
    userId,
    sheetName: 'New Sheet',
    columns: [],
    rows: []
  })
  .returning();
```

### UPDATE (Modify)
```typescript
const [updated] = await db
  .update(customSheets)
  .set({ sheetName: 'Updated Name', updatedAt: new Date() })
  .where(
    and(
      eq(customSheets.id, sheetId),
      eq(customSheets.userId, userId) // Security!
    )
  )
  .returning();
```

### DELETE (Remove)
```typescript
const [deleted] = await db
  .delete(customSheets)
  .where(
    and(
      eq(customSheets.id, sheetId),
      eq(customSheets.userId, userId) // Security!
    )
  )
  .returning();
```

---

## 🔐 Authentication

```typescript
import { auth } from '@clerk/nextjs/server';

// In API routes (server-side)
const { userId } = await auth();
if (!userId) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

// In server components
const { userId } = await auth();
if (!userId) {
  redirect('/sign-in');
}
```

---

## 🌐 API Routes

### Pattern
```typescript
// src/app/api/your-endpoint/route.ts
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

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();

  // Your logic here

  return NextResponse.json({ success: true, data: {} });
}
```

### Endpoints
```
GET    /api/custom-sheets           # List user's sheets
POST   /api/custom-sheets           # Create new sheet
GET    /api/custom-sheets/:id       # Get single sheet
PATCH  /api/custom-sheets/:id       # Update sheet
DELETE /api/custom-sheets/:id       # Delete sheet
```

---

## 📊 Custom Sheets Data Structure

```typescript
// Database record
{
  id: 1,
  userId: "user_xxx",
  sheetName: "Restaurant Inventory",
  sheetType: "custom",
  columns: [
    { id: "item", name: "Item Name", type: "text" },
    { id: "qty", name: "Quantity", type: "number" }
  ],
  rows: [
    { item: "Tomatoes", qty: 50 },
    { item: "Lettuce", qty: 30 }
  ],
  metadata: { source: "manual" },
  createdAt: "2026-01-18T...",
  updatedAt: "2026-01-18T..."
}
```

---

## 🎨 React Patterns

### Client Component
```typescript
'use client'; // Required for hooks, interactivity

import { useState } from 'react';

export function MyComponent() {
  const [count, setCount] = useState(0);

  return (
    <button onClick={() => setCount(count + 1)}>
      Count: {count}
    </button>
  );
}
```

### Server Component (Default)
```typescript
// No 'use client' directive needed
import { auth } from '@clerk/nextjs/server';

export default async function Page() {
  const { userId } = await auth();

  return <div>User ID: {userId}</div>;
}
```

---

## ⚠️ Security Checklist

Before deploying ANY code, verify:

- [ ] All database queries filter by `userId`
- [ ] User ownership verified before update/delete
- [ ] Input validation on all API routes
- [ ] No secrets committed to Git
- [ ] Environment variables in `.env.local`
- [ ] Error messages don't expose sensitive data

---

## 🐛 Debugging Tips

```typescript
// Log database queries
const sheets = await db.select().from(customSheets);
console.log('Sheets:', sheets);

// Log API requests
console.log('Request body:', await req.json());

// Log authentication
const { userId } = await auth();
console.log('User ID:', userId);

// Check browser console (F12)
// Check terminal for API errors
// Check network tab for API responses
```

---

## 🔍 Common Issues

| Problem | Quick Fix |
|---------|-----------|
| "Unauthorized" error | Check Clerk auth, sign in |
| Empty query results | Verify userId filter, check data exists |
| Port 3000 in use | `kill -9 $(lsof -ti:3000)` |
| Type errors | Run `npm run check:types` |
| Migration fails | Add `IF NOT EXISTS` to SQL |
| Can't click sheets | Check sheet ID types (number vs string) |

---

## 📦 Environment Variables

```bash
# .env.local (NEVER commit this file!)

# Database
DATABASE_URL=postgresql://...

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# OpenAI
OPENAI_API_KEY=sk-...

# Stripe
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_...
```

---

## 💡 Code Snippets

### Fetch API Call (Client)
```typescript
// GET
const response = await fetch('/api/custom-sheets');
const { success, data } = await response.json();

// POST
const response = await fetch('/api/custom-sheets', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ sheetName, columns, rows })
});
const { success, data } = await response.json();

// PATCH
const response = await fetch(`/api/custom-sheets/${id}`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ sheetName: 'Updated' })
});

// DELETE
const response = await fetch(`/api/custom-sheets/${id}`, {
  method: 'DELETE'
});
```

### useEffect Cleanup
```typescript
useEffect(() => {
  const timer = setTimeout(() => {
    // Do something
  }, 1000);

  // IMPORTANT: Cleanup
  return () => clearTimeout(timer);
}, [dependency]);
```

---

## 🔗 Useful Links

- [Next.js Docs](https://nextjs.org/docs)
- [Drizzle ORM](https://orm.drizzle.team/docs)
- [Clerk Auth](https://clerk.com/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

---

## 📞 Need Help?

1. Check error message carefully
2. Look for similar code in the codebase
3. Check the relevant documentation:
   - **General**: DEVELOPER_GUIDE.md
   - **Database**: DATABASE.md
   - **API**: src/app/api/README.md
   - **Errors**: TROUBLESHOOTING.md
4. Use console.log to debug
5. Check browser console (F12)
6. Ask for help with specific error message

---

**Last Updated:** January 2026

**Tip:** Bookmark this page for quick reference!
