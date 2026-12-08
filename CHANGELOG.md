# Changelog

## 0.9.5 — 2026-12-08

- Keeps issue numbers consistent across the HTML report, ZIP evidence and exported status.
- Separates the evidence location from the change target. Records the scope, expected result and acceptance criteria, and shows the captured viewport alongside the handoff summary.
- Shows original and preview values in the ZIP report. Keeps existing review records compatible and highlights details that need confirmation.
- Gives Codex and other coding agents a per-issue workflow for reproducing, updating and verifying changes.

## 0.9.4 preview update — 2026-09-09

- Keeps saved issue pins visible and aligned while browsing, switching modes, scrolling and changing routes.
- Improves mode switching, returning to review and region recording without losing the current draft or page focus.
- Separates problem evidence from result references across records, HTML, XLSX and ZIP delivery.
- Adds a dedicated Chrome Web Store candidate build while preserving the existing unpacked-install package.
- Moves public repository and Pages links to `tu-dot/UIDelta`; the displayed author is now 土墩.
- Passes all 179 automated tests, syntax/resource checks and package validation.

## 0.9.4 preview update — 2026-09-04

- Updates the compact editor theme, fixed action areas, delivery previews and save feedback.
- Preserves drafts during navigation and closes races between screenshots, reference uploads and saving.
- Adds cancellable deletion and clearing of review issues, with transactional attachment cleanup.
- Redesigns the offline HTML report with status filters, progress and a keyboard-accessible image viewer.
- Improves XLSX evidence previews, follow-up fields, numeric values and text safety.
- Adds developer-facing ZIP / Codex documentation and a fourth 1920×1080 campaign graphic.
- Passes all 155 automated tests, syntax/resource checks and package validation. All 15 runtime files match the locally loaded extension. Browser and real-export acceptance remains tracked in `docs/QA.md`.

## 0.9.4 — Open-source preview — 2026-09-03

First public packaging of the existing UIDelta v0.9.4 development source.

- Includes inspection, local style previews, issue evidence, local design comparison and HTML/XLSX/ZIP exports.
- Adds an annotation mark with selection handles, browser icons and reusable brand assets.
- Adds a static product website with an interactive, fictional review example.
- Adds Chinese/English documentation, privacy and permission details, contribution guidance and release automation.
- Adds three 1920×1080 campaign graphics and an Agent handoff guide describing the required project context.
- Retains existing regression suites for editing, layer properties, recording and export/message contracts.

This release is a developer preview installed as an unpacked extension. Online Figma sync and AI scanning are not included.
