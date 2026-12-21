# GD-13 Accessibility and 360 px Verification Report

**Date:** 21 December 2026 (WIB)  
**Owner:** Builder A  
**Contract version:** `CONTRACT_VERSION = 1`  
**Status:** **PASS (`browseros-neo` desktop `1280×800`, mobile `360×800`, keyboard-only; screen readers still untested)**

## What Was Verified Locally

1. **SSR & Automated Smoke (`tests/ui/gd03-ui.mjs`) — PASS**
   - Command: `node tests/ui/gd03-ui.mjs` (also executed inside `npm test`, exit `0`).
   - Verified rendered initial markup contains: `Skip to main content`, `Main navigation` landmark, `New check`, `History`, `Products`, `Buyer question`, `JSON import`, `Answer cards`, 3-answer template copy controls, `simulated`, and `handoffs are disabled`, with zero uncaught errors and no fabricated `Prepared answers`.
2. **Session & Source-Change Logic (`tests/ui/session.ts`) — PASS**
   - Command: `node tests/ui/session.ts` (inside `npm test`, exit `0`).
   - Verified requirement invalidation, `PageForm` reset boundaries via state model, `deriveAliases` (CE-8) preserving original run and `expiresAt` while rejecting leading aliases, and real Confluence storage fixtures (`draft`, `expired`, `conflict`, `malformed`, `denied` hiding statement/terms/factHash).
3. **Production Build & Static Checks (`npm run build`) — PASS**
   - Command: `tsc --noEmit && tsc -p tsconfig.forge.json && vite build` (exit `0`).
   - CSS includes: `Skip to main content` link targeting `#workspace`, high-contrast `:focus-visible` outlines, `min-height: 40px` tap targets, `overflow-x: clip`, `overflow-wrap: anywhere`, responsive `@media (max-width: 480px)` stacking, inline accessible delete confirmations (`Confirm delete` / `Cancel`, `Escape` restore handler), and heading hierarchy (`h1` -> `h2` `#view-heading` -> `h3` `#step-heading` -> `h4`).

## Live Browser Verification (`A12` / `360 px` / Keyboard-Only) — PASS (`browseros-neo`)

- **Target:** `http://127.0.0.1:4173/` (`vite preview --host 127.0.0.1 --port 4173 --strictPort --bypass-lock`, serving rebuilt `dist/`).
- **Desktop (`1280×800`) — PASS (0 console errors / 0 uncaught page errors):**
  - **Initial screen:** Verified `Skip to main content`, `New check`, `History`, `Products`, `Local practice`, and `handoffs are disabled`.
  - **Runner X full flow:** Counts `1/5`, `2/5`, `4/5`, `3/5`; `4 tracked misses`; Answer 3 labeled `Names Runner X · Target mention` (4 miss checkboxes only); selecting 2 misses -> `2 selected`; Step 2 `Selected answer quotes` expanded and requirement confirmed; Step 3 `Full evidence on demand` expanded, simulated excerpt loaded, saved `MISSING` -> `READY · Ready for brief`; Step 4 `Create Jira issue` and `Manual handoff` both disabled (`disabled: true`), `Wording` toggles `Suggested wording` ↔ `Suggested FAQ`; `Practice handoff states` → `UNKNOWN` displays disabled `Check Jira` + reconciliation guidance; `Practice page recheck` → `Page updated`, `Before`/`After`, `Jira status unchanged`.
  - **Source-change matrix (real Confluence XML via `checkPage`):** `stale` → `VERIFY_FACT`, `denied` → `VERIFY_FACT` with statement **hidden**, `draft` → `VERIFY_FACT`, `expired` → `VERIFY_FACT`, `conflict` → `CONFLICT`, `malformed` → `VERIFY_FACT`.
  - **CE-8 alias derivation:** Leading alias (`wide feet`) rejected with inline neutral-question error; non-leading alias (`RX Wide, Runner Z`) created derived run labeled `Derived alias analysis · not an independent rerun` while preserving the original in History.
  - **Independent lamp import (`A08`/`A12`):** `Extract page ID` rejected untrusted URL (`https://evil.example/wiki/spaces/X/pages/123`); `Copy valid template` and `Copy invalid fixture` present; 3-answer `Glow Three` batch validated (`Prepared answers`); changing `Buyer question` cleared `Prepared answers`; restoring and checking yielded `0/3`, `2 tracked misses`, `VERIFY_FACT`.
  - **History & inline accessible delete:** Badges (`Simulated`, `Derived alias analysis`) and `Expires` shown; `Delete check` opens inline `Confirm delete` / `Cancel`; native **`Escape`** key closes inline confirmation (`confirmStillOpen: false`, `delButtons: 1`) and restores focus to `BUTTON: "Delete check"`; `Confirm delete` removes the item and announces `"Removed Runner X · 0 checks remaining."`.
- **Keyboard focus rings — PASS:** Native `Tab` presses verified visible `3px solid` outline on `BUTTON "New check"` and `BUTTON "History"`.
- **Mobile (`360×800`) horizontal overflow check — ALL 8 views PASS:**

| View | `scrollWidth` | `innerWidth` | Result |
| --- | --- | --- | --- |
| `History` (with items & empty) | `360` | `360` | **PASS** |
| `Products` | `360` | `360` | **PASS** |
| `New check (initial)` | `360` | `360` | **PASS** |
| `New check (Runner X loaded)` | `360` | `360` | **PASS** |
| `Review Step 1 (Compare answers)` | `360` | `360` | **PASS** |
| `Review Step 2 (Check fit)` | `360` | `360` | **PASS** |
| `Review Step 3 (Review page)` | `360` | `360` | **PASS** |
| `Review Step 4 (Brief preview)` | `360` | `360` | **PASS** |

## Untested Assistive Technologies

The following were not tested and remain unverified:
- Screen readers: NVDA, JAWS, VoiceOver, TalkBack (live-region announcement timing and heading navigation).
- OS high-contrast / forced-colors themes and browser zoom (200%–400%).
- Physical touch-only mobile devices.

## Remaining Manual Checks (Optional Post-Release / Follow-Up)

1. Verify screen-reader announcements (NVDA/VoiceOver), forced-colors/high-contrast rendering, 200%–400% zoom, and physical touch-only mobile interaction when test devices are available.
