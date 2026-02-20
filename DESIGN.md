# 🏛️ Design System & UI Rules (2026 Edition)

## 🎯 High-Level Mission
Create high-performance, accessible, and semantically correct UI components using a "Convention over Configuration" approach. Priority: **Speed, Type-Safety, and Tailwind v4 Best Practices.**

## 🛠️ Tech Stack Constraints
- **Framework:** Next.js 16 (App Router), React 19.
- **Styling:** Tailwind CSS v4 (CSS-first config).
- **Primitives:** Radix UI (via Shadcn/UI).
- **Charts:** Recharts (standardized via `@/components/charts`).
- **Icons:** Lucide React (standard size: `size-4` or `size-5`).

## 📁 Repository Structure for UI
- `@/components/ui/`: Raw Shadcn components (Treat as Read-Only).
- `@/components/blocks/`: Composed patterns (e.g., `NavShell.tsx`, `StatGrid.tsx`).
- `@/components/charts/`: Recharts wrappers with consistent tooltips.
- `@/lib/utils.ts`: Standard `cn()` helper for tailwind-merge.

## 🎨 Visual Language Rules (Tailwind v4)
1. **Color Space:** Use **OKLCH** for all theme variables in `globals.css`.
2. **Semantic Tokens:** Always use semantic classes (`bg-background`, `text-primary`, `border-border`). Never use hex codes like `bg-[#3b82f6]`.
3. **Spacing:** strictly follow the 4px (1 unit) scale. Use `gap-4` (16px) for cards and `p-6` (24px) for sections.
4. **Rounding:** Default is `rounded-xl` for cards, `rounded-lg` for inputs, and `rounded-full` for buttons.

## 🤖 Coding Instructions for Agents
### ✅ DO:
- Use **Functional Components** and **TypeScript Interfaces**.
- Prioritize **React Server Components (RSC)**. Only add `'use client'` if interactivity (State/Hooks) is required.
- Use the `size-x` utility instead of `w-x h-x` (e.g., `size-4`).
- Implement **Loading States** using Skeleton components from `@/components/ui/skeleton`.

### ❌ DON'T:
- **Do not** create new CSS files. Use Tailwind utility classes only.
- **Do not** use `div` for layout if a semantic tag (`main`, `section`, `aside`, `nav`) is more appropriate.
- **Do not** use `useState` for form handling; use **React Hook Form + Zod**.
- **Do not** add new dependencies without checking if an existing Shadcn component can do the job.

## 📊 Chart Standards (Recharts)
- Use `ResponsiveContainer` for all charts.
- Axis labels should use `text-muted-foreground` and `font-size: 12`.
- Grid lines should be `stroke-dashed` using `var(--border)`.

## 🔄 The "Neon" Database Handshake
- When a UI change requires a data change, update the **Prisma/Drizzle schema** first.
- Ensure all "Create/Update" UI forms include **Server Actions** with proper error boundary handling.