# Developer Guide - DataTable Application

Welcome! This guide will help you understand and work with this codebase, even if you're a junior developer.

## Table of Contents
- [Quick Start](#quick-start)
- [Project Overview](#project-overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Key Concepts](#key-concepts)
- [Common Tasks](#common-tasks)
- [Helpful Tips](#helpful-tips)

---

## Quick Start

### Prerequisites
- Node.js 20+ installed
- A code editor (VS Code recommended)
- Basic knowledge of React and TypeScript

### Getting Started
```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Open http://localhost:3000 in your browser
```

### First Time Setup
1. Copy `.env` to `.env.local` and add your secret keys
2. Set up your database (we use Neon PostgreSQL)
3. Run migrations: `npm run db:migrate`
4. You're ready to go!

---

## Project Overview

This is a **hospitality management application** that provides:
- 📊 **Inventory Management** - Track restaurant supplies
- 👥 **Staff Rota** - Schedule employee shifts
- 📋 **Custom Sheets** - Excel-like flexible data tables (NoSQL with JSONB)
- 🤖 **AI Image Extraction** - Scan images to create data automatically
- 💳 **Stripe Payments** - Subscription management

---

## Tech Stack

| Technology | What it does | Learn More |
|------------|--------------|------------|
| **Next.js 16** | React framework with server components | [Next.js Docs](https://nextjs.org/docs) |
| **TypeScript** | Type-safe JavaScript | [TypeScript Handbook](https://www.typescriptlang.org/docs/) |
| **Drizzle ORM** | Database queries (like a type-safe SQL builder) | [Drizzle Docs](https://orm.drizzle.team/) |
| **PostgreSQL (Neon)** | Database (stores all your data) | [PostgreSQL Tutorial](https://www.postgresql.org/docs/) |
| **Clerk** | User authentication (sign in/sign up) | [Clerk Docs](https://clerk.com/docs) |
| **Tailwind CSS** | Utility-first CSS framework | [Tailwind Docs](https://tailwindcss.com/docs) |
| **Stripe** | Payment processing | [Stripe Docs](https://stripe.com/docs) |
| **OpenAI** | AI-powered image extraction | [OpenAI API](https://platform.openai.com/docs) |

---

## Project Structure

```
DataTable/
├── src/
│   ├── app/                    # Next.js App Router (pages & API routes)
│   │   ├── [locale]/          # Internationalization (i18n)
│   │   │   ├── (auth)/        # Protected routes (need login)
│   │   │   │   └── dashboard/ # Main app dashboard
│   │   │   ├── datatable/     # DataTable component & utilities
│   │   │   └── DataTableUI.tsx # Main spreadsheet UI
│   │   └── api/               # Backend API endpoints
│   │       ├── custom-sheets/ # CRUD for custom sheets
│   │       ├── ai/            # AI image extraction
│   │       ├── stripe/        # Payment webhooks
│   │       └── subscription/  # Subscription management
│   ├── components/            # Reusable React components
│   ├── libs/                  # Core utilities (DB, Stripe)
│   ├── models/                # Database schema definitions
│   ├── utils/                 # Helper functions
│   └── hooks/                 # Custom React hooks
├── migrations/                # Database migration files
├── public/                    # Static assets
└── .env                       # Environment variables (DON'T COMMIT SECRETS!)
```

---

## Key Concepts

### 1. Custom Sheets - The Heart of the App

**What are Custom Sheets?**
Custom Sheets are like Excel spreadsheets that users can create with ANY structure they want. Unlike traditional databases where you define columns upfront, Custom Sheets use PostgreSQL's JSONB to store completely dynamic data.

**How do they work?**
- **Columns**: Defined as JSON array `[{id: 'name', name: 'Name', type: 'text'}, ...]`
- **Rows**: Array of objects with any properties `[{name: 'John', age: 25}, ...]`
- **Storage**: All stored in PostgreSQL using JSONB (NoSQL-like flexibility)

**Example:**
```typescript
// A custom sheet for tracking inventory
{
  sheetName: "Restaurant Inventory",
  columns: [
    { id: 'item', name: 'Item Name', type: 'text' },
    { id: 'qty', name: 'Quantity', type: 'number' }
  ],
  rows: [
    { item: 'Tomatoes', qty: 50 },
    { item: 'Lettuce', qty: 30 }
  ]
}
```

**Where to find the code:**
- Database schema: `src/models/Schema.ts:58` (customSheets table)
- API routes: `src/app/api/custom-sheets/`
- UI component: `src/app/[locale]/DataTableUI.tsx`

### 2. Multi-Tenant User Isolation

**What is it?**
Each user only sees THEIR OWN data. User A cannot see User B's inventory or sheets.

**How it works:**
- Every database table has a `userId` column
- All queries filter by `userId` from Clerk authentication
- Example: `db.select().from(tableData).where(eq(tableData.userId, userId))`

**Security Note:**
ALWAYS add `userId` filter to database queries in API routes!

### 3. API Routes (Backend Endpoints)

API routes are your backend - they handle data, talk to the database, and process requests.

**Location:** `src/app/api/`

**Pattern:**
```typescript
// GET /api/custom-sheets - Fetch all sheets
export async function GET() {
  const { userId } = await auth(); // Get current user

  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Query database (only this user's data)
  const sheets = await db
    .select()
    .from(customSheets)
    .where(eq(customSheets.userId, userId));

  return NextResponse.json({ success: true, data: sheets });
}
```

**Important Files:**
- `src/app/api/custom-sheets/route.ts` - Create and list sheets
- `src/app/api/custom-sheets/[id]/route.ts` - Get, update, delete a sheet
- `src/app/api/ai/extract-from-image/route.ts` - AI image processing

### 4. Database with Drizzle ORM

**What is Drizzle?**
Drizzle is a TypeScript ORM that lets you write type-safe database queries. It's like writing SQL, but with autocomplete and type checking!

**Schema Definition:**
```typescript
// src/models/Schema.ts
export const customSheets = pgTable('CustomSheets', {
  id: serial().primaryKey().notNull(),
  userId: varchar('userId', { length: 255 }).notNull(),
  sheetName: varchar({ length: 255 }).notNull(),
  columns: jsonb('columns').notNull(), // Flexible JSON data
  rows: jsonb('rows').notNull(), // Flexible JSON data
  createdAt: timestamp('createdAt').defaultNow().notNull(),
});
```

**Basic Queries:**
```typescript
// SELECT - Fetch data
const sheets = await db.select().from(customSheets).where(eq(customSheets.userId, userId));

// INSERT - Create new record
const [newSheet] = await db.insert(customSheets).values({ userId, sheetName, columns, rows }).returning();

// UPDATE - Modify existing
const [updated] = await db.update(customSheets).set({ sheetName: 'New Name' }).where(eq(customSheets.id, sheetId)).returning();

// DELETE - Remove record
await db.delete(customSheets).where(eq(customSheets.id, sheetId));
```

**Migrations:**
When you change the database schema, create a migration:
```bash
npm run db:generate  # Generate migration file
npm run db:migrate   # Apply migrations to database
```

### 5. Authentication with Clerk

**What is Clerk?**
Clerk handles user sign-up, sign-in, and user management. You don't need to build login forms or manage passwords!

**Getting the Current User:**
```typescript
import { auth } from '@clerk/nextjs/server';

const { userId } = await auth();
if (!userId) {
  // User is not logged in
}
```

**Protected Pages:**
Pages in `src/app/[locale]/(auth)/` automatically require login. If a user isn't logged in, they're redirected to sign-in.

---

## Common Tasks

### Adding a New Custom Sheet Column Type

1. Update the type definition in `src/app/[locale]/datatable/types.ts`:
```typescript
export type ColumnType = 'text' | 'number' | 'date' | 'dropdown' | 'YOUR_NEW_TYPE';
```

2. Add rendering logic in `src/app/[locale]/datatable/components/TableCell.tsx`

3. Add editing logic in `src/app/[locale]/datatable/hooks/useTableActions.ts`

### Creating a New API Endpoint

1. Create a new file in `src/app/api/your-endpoint/route.ts`
2. Export HTTP methods (GET, POST, PATCH, DELETE)
3. Always authenticate and filter by userId

Example:
```typescript
import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { db } from '@/libs/DB';

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Your logic here
  return NextResponse.json({ success: true, data: [] });
}
```

### Adding a New Database Table

1. Define schema in `src/models/Schema.ts`:
```typescript
export const myNewTable = pgTable('MyNewTable', {
  id: serial().primaryKey(),
  userId: varchar('userId', { length: 255 }).notNull(),
  name: varchar({ length: 255 }).notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
});
```

2. Generate migration: `npm run db:generate`
3. Apply migration: `npm run db:migrate`

### Debugging Common Issues

**Problem: "Unauthorized" error in API**
- Check if `userId` is present
- Verify Clerk authentication is set up correctly
- Check environment variables (`CLERK_SECRET_KEY`)

**Problem: Database query returns empty**
- Verify userId filter is applied
- Check if data exists in the database (`npm run db:studio` to view)
- Console.log the query to see what's being executed

**Problem: Type errors in TypeScript**
- Run `npm run check:types` to see all errors
- Check if types match between API response and frontend expectations

---

## Helpful Tips

### VS Code Extensions
- **ES7+ React/Redux/React-Native snippets** - React code snippets
- **Tailwind CSS IntelliSense** - Autocomplete for Tailwind classes
- **ESLint** - Catch errors as you type
- **Prettier** - Auto-format code

### Useful Commands
```bash
npm run dev              # Start dev server
npm run build            # Build for production
npm run check:types      # Check TypeScript errors
npm run lint             # Check code quality
npm run db:studio        # Open Drizzle Studio (database GUI)
npm run db:migrate       # Run database migrations
```

### Learning Resources
- **Next.js**: Start with [Next.js Tutorial](https://nextjs.org/learn)
- **TypeScript**: [TypeScript for JavaScript Programmers](https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes.html)
- **Drizzle ORM**: [Drizzle Quick Start](https://orm.drizzle.team/docs/quick-start)
- **React Hooks**: [React Hooks Reference](https://react.dev/reference/react/hooks)

### Getting Help
1. Check `CLAUDE.md` for AI assistant context
2. Look at existing similar code as examples
3. Read error messages carefully - they often tell you exactly what's wrong
4. Use `console.log()` liberally to debug
5. Check the database with `npm run db:studio`

### Code Style
- Use descriptive variable names: `userId` not `u`
- Add comments for complex logic
- Keep functions small and focused
- Use TypeScript types - they help catch bugs!

---

## Important Security Notes

⚠️ **NEVER commit secrets to Git!**
- Keep sensitive data in `.env.local` (this file is gitignored)
- Never hardcode API keys in code

⚠️ **Always validate user input**
- Check if required fields exist
- Validate data types
- Sanitize user input to prevent injection attacks

⚠️ **Always filter by userId**
- Every database query must filter by the authenticated user's ID
- This prevents users from accessing each other's data

---

## Next Steps

Ready to start coding? Here are some beginner-friendly tasks:

1. **Add a new column type** to custom sheets (e.g., email, phone number)
2. **Create a new API endpoint** for a simple feature
3. **Add a new component** to the UI
4. **Fix a bug** - check GitHub issues or create your own test cases

Good luck, and happy coding! 🚀

---

**Questions?** Check `TROUBLESHOOTING.md` or `CLAUDE.md` for more help.
