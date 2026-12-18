# AAA · All About Anita’s

Version 1.0.0 · Build 1 · Prepared 2026-12-18T15:35:44.388Z. Display timezone: America/New_York.

## Use

Open /aaa/ for the application hub and /aaa/catering/ for corporate catering phone messages. The form includes the supplied telephone script, required customer name and phone, optional email/event/address/questions, message type, status and staff name. Submission captures the current device time immediately; the UI and reports display Eastern time, including daylight saving. Keep the office computer clock accurate.

Records are saved in IndexedDB on this browser profile at this exact origin. They survive reloads and normal browser restarts. **There is no shared cloud database or automatic cross-device sync.** Clearing site data, private-browsing cleanup or browser eviction may remove records. Backup & restore exports all records, deletion state, timestamps and audit entries as a JSON file. Imported records merge by ID, retaining the newer update timestamp. Backups and PDF downloads contain customer details and belong in approved office storage. The website and source repository do not upload customer records.

History supports add/edit, search, status filtering, soft delete, restore, multi-selection, individual/bulk PDF download and browser printing. Editing preserves received time. Deleted records remain in the Deleted view and backups. There is no permanent-delete control in this release. Conflicting edits from another tab are rejected before writing. Original message history remains attached to each record.

PDFs are US Letter and render text through the browser canvas at 144 dpi to preserve accented and Unicode customer text, then embed JPEG pages in a PDF. Text is rasterized, so these PDFs are intended for reading and printing rather than selectable-text extraction. Long notes continue onto additional pages. PDF/backup downloads do not imply that a physical printer completed a job.

## Development

Buildless HTML/CSS/JavaScript, no runtime dependencies or external CDN. Files live in this repository as the authoritative editable source. aaa/release.json and release.js contain the release identity/time. Local preview: serve the repository root with a static HTTP server. No credentials or live customer data belong in source.

Pure logic checks executed in the authoring runtime: 17 passed (creation/edit timestamps, audit history, backup round trip/duplicates, search/status/deleted filtering, Eastern display, invalid name/phone/email/date/time/status). All JavaScript parses. All 21 Chromium browser checks passed in GitHub Actions run 50328275259 on source c22f4ff4694918d71288eba742f957ecc0a1d1ae. Browser checks are committed in aaa/tests/browser.cjs and configured in .github/workflows/aaa-checks.yml. No physical printer was tested. Local execution and computer UI startup were unavailable in the authoring environment.

Reproduce browser checks with Node 22: install playwright@1.49.1 without saving it to runtime dependencies, run npx playwright install --with-deps chromium, then node aaa/tests/browser.cjs from repository root. Synthetic records only. Tests check saving/reload/editing, escaping, original timestamps, PDF pages, bulk print, deletion/restoration, backup merge, desktop/phone overflow and blocked-storage behavior.

Private linked applications preserve their existing sign-in and hosting settings. The Reservations destination is the existing Netlify app. This release does not change any linked application's source or permissions.
