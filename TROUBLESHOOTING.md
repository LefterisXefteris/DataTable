# Troubleshooting Guide

Common issues and how to fix them.

## Table of Contents
- [Development Environment](#development-environment)
- [Authentication Issues](#authentication-issues)
- [Database Issues](#database-issues)
- [API Errors](#api-errors)
- [Custom Sheets Problems](#custom-sheets-problems)
- [Build & Deployment](#build--deployment)
- [TypeScript Errors](#typescript-errors)

---

## Development Environment

### Port Already in Use
**Error**: `Port 3000 is already in use`

**Solution**:
```bash
# Find process using port 3000
lsof -ti:3000

# Kill the process
kill -9 $(lsof -ti:3000)

# Or use different port
npm run dev -- -p 3001
```

### Node Version Mismatch
**Error**: `The engine "node" is incompatible with this module`

**Solution**:
```bash
# Check your Node version
node --version

# Should be 20+, install correct version
nvm install 20
nvm use 20
```

### Module Not Found
**Error**: `Cannot find module '@/libs/DB'`

**Solution**:
```bash
# Clear cache and reinstall
rm -rf node_modules
rm package-lock.json
npm install

# Restart your editor (VS Code)
```

---

## Authentication Issues

### "Unauthorized" Error in API Routes
**Symptom**: API returns 401 Unauthorized

**Check**:
1. Is Clerk properly configured?
```bash
# Check .env.local has:
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
```

2. Are you signed in?
```typescript
// In API route, add debugging:
const { userId } = await auth();
console.log('User ID:', userId); // Should not be null
```

3. Is the route protected?
```typescript
// Routes in (auth) folder require login
src / app / [locale] / (auth) / dashboard / page.tsx; // Protected ✅
src / app / [locale] / page.tsx; // Public
```

**Fix**:
- Sign in at `/sign-in`
- Check Clerk dashboard for API keys
- Verify environment variables are loaded (restart dev server after changing .env)

### User Can See Other Users' Data
**⚠️ CRITICAL SECURITY ISSUE**

**Check**:
```typescript
// WRONG - Returns all users' data
const sheets = await db.select().from(customSheets);

// CORRECT - Filter by userId
const sheets = await db
  .select()
  .from(customSheets)
  .where(eq(customSheets.userId, userId));
```

**Fix**: ALWAYS filter by `userId` in database queries!

---

## Database Issues

### Migration Fails
**Error**: `relation "CustomSheets" already exists`

**Solution**:
```sql
-- Option 1: Add IF NOT EXISTS
CREATE TABLE IF NOT EXISTS "CustomSheets" (...)

-- Option 2: Drop and recreate (DEV ONLY!)
DROP TABLE IF EXISTS "CustomSheets";
CREATE TABLE "CustomSheets" (...)
```

### Empty Query Results
**Symptom**: Query returns `[]` but data exists

**Debug**:
```typescript
// 1. Check if userId is correct
// 2. View database directly
// Run: npm run db:studio

// 3. Check raw SQL
import { sql } from 'drizzle-orm';

console.log('Querying with userId:', userId);
const result = await db.execute(
  sql`SELECT * FROM "CustomSheets" WHERE "userId" = ${userId}`
);
console.log('Raw result:', result);
```

**Common Causes**:
- Wrong userId (check Clerk dashboard)
- Data doesn't exist (insert test data)
- Wrong table name (case-sensitive!)

### Connection Error
**Error**: `Connection terminated unexpectedly`

**Fix**:
```bash
# 1. Check DATABASE_URL in .env.local
echo $DATABASE_URL

# 2. Verify Neon database is running (check dashboard)

# 3. Test connection
psql "YOUR_DATABASE_URL_HERE"
```

### JSONB Type Errors
**Error**: `column "columns" is of type jsonb but expression is of type character varying`

**Fix**:
```typescript
// WRONG - Passing string
const columns = JSON.stringify([...]);

// CORRECT - Pass JavaScript array/object directly
const columns = [
  { id: 'item', name: 'Item Name', type: 'text' }
];

await db.insert(customSheets).values({ columns, rows: [] });
```

---

## API Errors

### 500 Internal Server Error
**Symptom**: API returns 500, check terminal for actual error

**Debug**:
```typescript
// Wrap in try-catch and log error
export async function GET() {
  try {
    const { userId } = await auth();
    // ... your code
  } catch (error) {
    console.error('API Error:', error); // Check terminal!
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
```

**Common Causes**:
- Database query error (wrong column name)
- Missing environment variable
- Type mismatch (e.g., passing string instead of number)

### 404 Not Found on API Route
**Symptom**: API endpoint returns 404

**Check**:
```typescript
// File must be named route.ts
src/app/api/custom-sheets/route.ts      ✅
src/app/api/custom-sheets/index.ts      ❌
src/app/api/custom-sheets/handler.ts    ❌

// URL must match folder structure
GET /api/custom-sheets       → src/app/api/custom-sheets/route.ts
GET /api/custom-sheets/123   → src/app/api/custom-sheets/[id]/route.ts
```

### CORS Errors
**Error**: `No 'Access-Control-Allow-Origin' header`

**Fix**:
```typescript
// API routes in Next.js don't need CORS setup
// If you see this, you're likely calling external API

// Add headers to external fetch
const response = await fetch('https://external-api.com', {
  headers: {
    'Content-Type': 'application/json',
    // Add any required headers
  }
});
```

---

## Custom Sheets Problems

### Can't Click on Custom Sheets
**Symptom**: Sheet tabs don't respond to clicks

**Debug**:
```typescript
// Check browser console for errors (F12 > Console)

// Check if IDs are consistent types
console.log('Sheet IDs:', sheets.map(s => ({
  id: s.id,
  type: typeof s.id
})));

// Custom sheets should have number IDs
// Core sheets should have string IDs ('core-inventory', 'core-staffrota')
```

**Fix**:
```typescript
// Ensure custom sheet IDs are numbers
const sheetId = typeof dbSheet.id === 'string'
  ? Number.parseInt(dbSheet.id, 10)
  : dbSheet.id;
```

### Custom Sheet Not Saving
**Symptom**: Changes don't persist after refresh

**Check**:
1. Is API call succeeding?
```typescript
// In browser console (F12):
// Look for API call to /api/custom-sheets
// Status should be 200, not 500
```

2. Is data being passed correctly?
```typescript
const response = await fetch('/api/custom-sheets', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    sheetName, // ✅ Must be defined
    columns, // ✅ Must be array
    rows // ✅ Must be array
  })
});

// Check response
const result = await response.json();
console.log('API Response:', result);
```

3. Check database
```bash
# View data in Drizzle Studio
npm run db:studio

# Or raw SQL
psql "DATABASE_URL" -c "SELECT * FROM \"CustomSheets\";"
```

### Columns Not Appearing
**Symptom**: Custom sheet shows no columns

**Debug**:
```typescript
// Check columns structure
console.log('Columns:', sheet.columns);

// Should be array of objects:
[
  { id: 'item', name: 'Item Name', type: 'text' },
  // ...
];

// NOT a string or undefined
```

**Fix**:
```typescript
// Ensure columns is array when creating sheet
const columns = [
  { id: 'col1', name: 'Column 1', type: 'text' }
];

// NOT
const columns = '[]'; // ❌ String
const columns = null; // ❌ Null
```

---

## Build & Deployment

### Build Fails - Type Errors
**Error**: `Type 'X' is not assignable to type 'Y'`

**Fix**:
```bash
# Check all type errors
npm run check:types

# Fix errors one by one
# Most common: 'any' type, missing null checks
```

### Build Fails - Linting Errors
**Error**: `Parsing error` or `ESLint found X errors`

**Fix**:
```bash
# Auto-fix what's possible
npm run lint:fix

# Check remaining errors
npm run lint

# Common issues:
# - Missing 'use client' directive
# - Unused variables (remove or prefix with _)
# - Alert/confirm usage (wrap in if statement)
```

### Environment Variables Not Loading
**Symptom**: `process.env.X` is undefined in production

**Check**:
1. Public variables must start with `NEXT_PUBLIC_`
```typescript
// Client-side (browser) - needs NEXT_PUBLIC_
const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

// Server-side only - no prefix needed
const secret = process.env.STRIPE_SECRET_KEY;
```

2. Are variables set in deployment platform?
- Vercel: Settings > Environment Variables
- Add all vars from `.env.local`

3. Restart after adding env vars
```bash
# Development
npm run dev

# Production
# Rebuild and redeploy
```

---

## TypeScript Errors

### "Cannot find module" (Import)
**Error**: `Cannot find module '@/libs/DB'`

**Check**:
```json
// tsconfig.json should have:
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

**Fix**:
- Restart TypeScript server (VS Code: Cmd+Shift+P > "Restart TS Server")
- Check file path is correct
- Use correct import: `import { db } from '@/libs/DB'`

### Type 'any' Errors
**Error**: `Parameter 'x' implicitly has an 'any' type`

**Fix**:
```typescript
// BEFORE
function handleClick(event) { ... }

// AFTER - Add type
function handleClick(event: React.MouseEvent<HTMLButtonElement>) { ... }

// Or use a simpler type
function handleClick(event: any) { ... } // Quick fix, not ideal
```

### JSONB Type Errors
**Error**: `Type 'X' is not assignable to type 'JSONB'`

**Fix**:
```typescript
// Add $type to schema definition
export const customSheets = pgTable('CustomSheets', {
  columns: jsonb('columns')
    .notNull()
    .$type<Array<ColumnDefinition>>(), // Add type here
  rows: jsonb('rows')
    .notNull()
    .$type<Array<Record<string, any>>>(),
});
```

---

## Performance Issues

### Slow Page Load
**Check**:
1. Database query performance
```typescript
// Add timing
console.time('query');
const data = await db.select().from(customSheets);
console.timeEnd('query'); // Should be < 100ms
```

2. Too much data fetched
```typescript
// Instead of loading all sheets at once
const sheets = await db.select().from(customSheets); // ❌ Slow

// Use pagination
const sheets = await db
  .select()
  .from(customSheets)
  .limit(20)
  .offset(page * 20); // ✅ Faster
```

3. Missing indexes
```sql
-- Add index if queries are slow
CREATE INDEX idx_custom_sheets_user_id ON "CustomSheets" (userId);
```

### Memory Leaks
**Symptom**: Browser tab uses lots of RAM, becomes sluggish

**Fix**:
```typescript
// Clean up useEffect
useEffect(() => {
  const timer = setTimeout(() => {
    // ...
  }, 1000);

  // IMPORTANT: Return cleanup function
  return () => clearTimeout(timer);
}, []);
```

---

## Getting More Help

### Enable Debug Mode
```typescript
// Add to API routes
console.log('Debug Info:', {
  userId,
  params,
  body: await req.json()
});

// Add to React components
console.log('Component State:', {
  sheets,
  activeSheetId,
  columns
});
```

### Check Logs
- **Development**: Check terminal running `npm run dev`
- **Browser**: Press F12 > Console tab
- **Network**: F12 > Network tab (see API requests/responses)

### Database GUI
```bash
# Open Drizzle Studio
npm run db:studio

# Manually inspect data, run queries
```

### Still Stuck?

1. **Read error message carefully** - it usually tells you what's wrong
2. **Check similar code** - find working examples in the codebase
3. **Search docs**:
   - [Next.js Docs](https://nextjs.org/docs)
   - [Drizzle Docs](https://orm.drizzle.team)
   - [Clerk Docs](https://clerk.com/docs)
4. **Ask for help** - describe what you tried and what error you got

---

## Common Error Messages Decoded

| Error | Meaning | Fix |
|-------|---------|-----|
| `Unauthorized` | User not logged in or missing userId | Check Clerk auth, sign in |
| `relation "X" does not exist` | Database table not created | Run migrations: `npm run db:migrate` |
| `column "X" does not exist` | Wrong column name in query | Check schema, fix column name |
| `Cannot read property 'X' of undefined` | Accessing property on undefined/null | Add null check: `obj?.prop` |
| `Unexpected token` in JSON | Invalid JSON syntax | Check JSON.stringify/parse, commas |
| `Failed to fetch` | Network error, API unreachable | Check URL, API route exists, CORS |
| `Type 'X' is not assignable` | TypeScript type mismatch | Add correct type annotation |

---

**Last Updated:** January 2026

**Found a new issue?** Add it to this guide to help others!
