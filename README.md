# ExpenseApp

> **Current Version: 4.5.0**

ExpenseApp is a lightweight, offline-capable expense tracker built with vanilla HTML, CSS, and JavaScript.

It supports daily expense logging, category analysis, monthly + custom-duration budget tracking, admin configuration, and backup/restore workflows using local storage.

## Features

- Add, edit, and delete expenses with date/time, category, subcategory, payment method, and notes.
- Monthly budget system with previous/current/next month defaults and carry-forward support.
- Custom duration budgets (date-range and fixed-days) managed from Admin with non-overlap validation.
- Budget view toggle (Monthly/Custom) on Dashboard, Analytics, and All Expenses pages.
- Dashboard insights for totals, trends, and category breakdowns.
- **Over-budget alerts** — toast notification whenever an add or edit pushes spending above budget.
- **Remaining budget goes negative** — dashboard shows ⚠️ "Over by ₹XXX" with a flashing red badge.
- **Carry-forward note** — budget card shows a green note when the previous month's surplus is included.
- **Budget validation** — negative or empty budget values are rejected with inline field-specific errors.
- Dedicated All Expenses page with filters, search, sorting, and export.
  - **Custom date range** filter for precise time-period filtering.
  - **List / Table / Grid views** — switch between compact list, detailed table, and card grid layouts.
  - **Custom Export** — choose specific fields and export as JSON, CSV, or Excel-compatible format.
- Dedicated All Expenses page with filters, search, sorting, and dual export:
  - Full Export (all expenses + budgets)
  - Budget Export (active custom budget period + expenses)
- Date sorting now uses expense `date + time` (actual spend moment), not creation timestamp.
- Analytics page with visual charts and spending summaries.
  - **Custom date range** filter for precise time-period analysis.
  - **Favorite Quick Select** — bookmark time periods and apply them in one click (visible when Custom is selected).
- **Accurate daily average** — calculated using actual days with spending (unique dates), not calendar days.
- Admin panel redesigned with priority-first top tabs:
  - Primary tabs: Custom Budgets, Categories, App Settings
  - Secondary sections under `More`: Overview, Subcategories, Payment Methods, Theme Colors, UI Elements, Typography, Feature Toggles, Text & Labels, File Manager, Settings
- Admin tools for categories, subcategories, payment methods, theme, app settings, and data-danger actions.
- Backup and restore support for both app data and admin configuration, including custom duration budgets.
- Multi-file backup import with merge + deduplication (ID first, then exact timestamp).
- Legacy JSON import compatibility for older backup shapes.
- PWA support via service worker and web app manifest.

## Pages

- `index.html` — Dashboard and quick expense actions.
- `allexpense.html` — Full expense listing, filtering, and export.
- `analytics.html` — Spending analytics and chart views.
- `admin.html` — Admin panel for configuration and customization.
- `backup.html` — Backup, import, and data maintenance.

## Project Structure

- `css/` — Page and shared styles.
- `js/` — App logic modules.
- `assets/` — Static assets (icons, images).
- `json/` — Consolidated latest JSON snapshots (`Expense_App_backup_latest.json`, `expenseapp-settings-latest.json`).
- `sw.js` — Service worker for offline caching.
- `manifest.json` — PWA manifest.

## Getting Started

### Option 1: Open Directly

Open `index.html` in a modern browser.

### Option 2: Local Server (Recommended)

Run `start-server.bat`, then open the local URL shown in the terminal/browser.

## Data Storage

ExpenseApp stores data in browser `localStorage`.

Common keys include:

- `expenseapp_expenses`
- `expenseapp_budget`
- `expenseapp_custom_duration_budgets`
- `adminConfig`
- `expenseapp_theme`

## Backup and Restore

- Use `backup.html` to export/import expense data.
- Import supports Replace mode and Merge + Deduplicate mode for multiple JSON files.
- Legacy/older backup formats are normalized during import, with safe fallback for missing custom budget fields.
- Use Admin settings for full configuration export/import.
- Permanent clear-all expense deletion is restricted to Admin panel only (passcode protected).
- A timestamp-based auto backup mechanism is available in app logic.

## Configuration Sync

`js/config-sync.js` synchronizes admin configuration updates across open tabs/pages.

## PWA Notes

- `sw.js` caches core app assets.
- `manifest.json` enables installable app behavior on supported browsers.

## Contributing

See `CONTRIBUTING.md` for contribution guidelines.

## License

This project is licensed under the MIT License. See `LICENSE` for details.

---

## Changelog

### v4.5.0 (2026-04-16)

**Documentation & Version Sync**
- Synced all local changes with the GitHub branch.
- Updated version number consistently across `js/config.js`, `manifest.json`, `sw.js`, and all HTML pages.
- README updated to document previously undocumented All Expenses features: custom date range filter, List/Table/Grid view toggle, and custom export (field selection + JSON/CSV/Excel).

### v4.4.0 (2026-03-19)

#### Bug Fixes

- **Remaining budget now shows negative values** — removed `Math.max(0, …)` clamp so the dashboard correctly displays how far over budget the user is.
- **Over-budget flashing badge** — `⚠️ Over Budget` pill with red flashing animation appears on the remaining-budget card when spending exceeds the budget.
- **Over-budget toast on add/edit** — a warning toast fires after any expense addition or edit (dashboard quick-add, full form, and edit modal in All Expenses) that results in an over-budget state.
- **Daily average uses unique spending days** — both the Dashboard and Analytics now divide total spend by the count of distinct calendar days that have at least one expense, not by calendar-day span or the current day-of-month.
- **Budget validation** — `saveBudget()` now rejects empty or negative values with a field-specific inline error message and auto-focuses the offending input.
- **Carry-forward note on budget card** — when the previous month's surplus rolls forward, a green "→ incl. ₹XXX carry-forward" annotation appears below the monthly budget amount.
- **`updateStats()` refactored** — split into `updateCarryForwardNote()`, `updateRemainingBudgetDisplay()`, and `updateBudgetProgressBar()` helpers to reduce cognitive complexity.

#### New Features

- **Analytics — Custom date range** — a "Custom" option in the Time Period selector reveals start/end date pickers for precise filtering.
- **Analytics — Favorite Quick Select** — any time period can be bookmarked with a ★ checkbox; saved favorites appear as one-click "Use" buttons when Custom is selected. Persisted in `localStorage`.
- **Admin UI refresh** — moved from sidebar navigation to priority-first top navigation with `More` dropdown for secondary admin sections.

#### Cleanup

- Removed temporary tracking/debug documents that are not used by the app runtime.

### v4.3.0

- Initial public release with dashboard, all-expenses, analytics, admin, and backup pages.
- PWA support with service worker caching and web app manifest.
- Multi-file backup import with merge and deduplication.
