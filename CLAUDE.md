# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

```bash
npm run dev      # Start Next.js dev server
npm run build    # Production build
npm run lint     # ESLint (next/core-web-vitals + next/typescript)
```

No test framework is configured.

## Architecture

Next.js 14 single-page app (App Router) with all logic running client-side. There is no API backend — data is persisted in browser localStorage and async operations (cloud sync, email) are simulated with timeouts.

### Data Flow

`page.tsx` is the sole route. It manages tab navigation (Dashboard / Expenses / Add) and orchestrates two custom hooks:

- **`useExpenses`** — CRUD for expenses, persisted to localStorage under `"expense-tracker-data"`. Also exports `useFilteredExpenses` (memoized search/category/date filtering) and `useExpenseStats` (memoized totals, trends, category breakdown).
- **`useCloudExport`** — Manages export history, cloud service connections, share links, and backup schedules across 4 localStorage keys. Returns ~15 action functions that are prop-drilled into `CloudExportHub`.

### Component Responsibilities

- **Dashboard** — Summary stat cards + Recharts bar/pie charts
- **ExpenseForm** — Add/edit form with validation; reused inline in ExpenseList for editing
- **ExpenseList** — Filterable list with inline edit and two-click delete confirmation
- **CloudExportHub** — 1,490-line slide-over panel with 6 tabs (Templates, Cloud Services, Email, Share, Schedule, History). Contains internal sub-components: Icon, ServiceLogo, FormatBadge, StatusBadge, TemplateIcon, QRCode.

### Key Types

Defined in `src/types/expense.ts` and `src/types/cloud-export.ts`:

- `Expense` — `{id, amount, category, description, date}` where `date` is `YYYY-MM-DD` ISO string
- `Category` — `"Food" | "Transportation" | "Entertainment" | "Shopping" | "Bills" | "Other"`
- `ExportFormat` — `"csv" | "json" | "xlsx" | "pdf"` (only CSV and JSON produce actual file downloads)

### Styling

Tailwind CSS utility classes throughout. No component library. Primary color is indigo; category colors defined in `src/lib/utils.ts` (`CATEGORY_COLORS`, `CATEGORY_ICONS`). Currency formatting via `formatCurrency()` using `Intl.NumberFormat`.

### Branch Structure

Three feature branches implement progressively complex export functionality, all branching from `master`:
- `feature-data-export-v1` — Baseline (simple CSV button in header)
- `feature-data-export-v2` — Modal with format selection, filtering, preview
- `feature-data-export-v3` — Cloud-integrated hub with templates, sharing, scheduling

## Path Alias

`@/*` maps to `./src/*` (configured in tsconfig.json).

IMPORTANT:
Before you make any change, create and checkout a feature branch named "featured_some_short_name".
Make and then commit your changess in this branch.
