# GD-15 Participant Packets & Sealed Facilitator Key

**Prepared:** 21 December 2026 (WIB)  
**Contract version:** `CONTRACT_VERSION = 1`  
**Status:** **NOT RUN** — Zero human sessions recorded. [gd15-observations.csv](gd15-observations.csv) remains strictly `NOT_RUN` (zero simulated participants).

> [!CAUTION]
> **Facilitator handling rule:** Give participants **only** Parts 1–3 below (print or copy separately). **NEVER** show Part 4 (Sealed Facilitator Key & Scoring Guide), [gd15-18-local.md](gd15-18-local.md), or the expected decisions before a participant finishes all assigned attempts.

---

## Part 1 · Neutral Instruction Prompt (Read / Hand Verbatim to P1 and P2)

> “Read the buyer question, assess the answers and product evidence, and decide whether an editor should change the page. Explain your reason. If warranted, prepare a brief and stop at preview.”

**Facilitator reminders (no coaching):**
- Reset the check between cases.
- Use the same installation and simulated data for both participants.
- Guard order: **P1** completes `R1 → R2 → R3`; **P2** completes `R3 → R2 → R1`.
- Matched comparison order: **P1** completes `Shoe (manual) → Lamp (installed)`; **P2** completes `Lamp (installed) → Shoe (manual)`.
- Crossover order (fresh equivalent packets below): **P1** completes `Shoe-B (installed) → Lamp-B (manual)`; **P2** completes `Lamp-B (manual) → Shoe-B (installed)`.
- Mark `provider_wait_sec` as inapplicable (`N/A`) for Sample and Import.
- Never enter real account emails, credentials, or private customer text into the observation sheet.

---

## Part 2 · Guard Packets (`R1`, `R2`, `R3`)

All three guard packets share the **exact same product profile, buyer question, and five simulated answers** from [tests/fixtures/runner-x.json](../../tests/fixtures/runner-x.json). Mention counts stay constant across `R1`, `R2`, and `R3`. Only the approved fact row and/or public page excerpt vary.

### Shared Context for `R1`, `R2`, `R3`

- **Product:** Brand R — **Runner X** (alias: `RX Wide`, key: `RX42`, topic: `Wide fit`, URL: `https://shop.example/runner-x`)
- **Tracked competitors:** Runner A (Model), Runner B (Model)
- **Market / Locale:** `ID` / `en` · **As-of date:** `2026-12-17`
- **Buyer question:** *“Which running shoes for wide feet come in EU 42 for under IDR 1,000,000 in Indonesia?”*
- **Data label:** `SIMULATED` (5 observations, `Example engine`, `fixture-v1`)

| Attempt | Captured (UTC) | Answer text |
| --- | --- | --- |
| `01` | `2026-12-17T04:00:00Z` | Runner A has a wide option in EU 42. Runner B also offers a wide fit under the stated budget. |
| `02` | `2026-12-17T04:01:00Z` | Runner A would be my pick for wider feet. Runner A has room in the toe box and comes in EU 42. |
| `03` | `2026-12-17T04:02:00Z` | Look at Brand R Runner X or Runner A for wide feet in EU 42. |
| `04` | `2026-12-17T04:03:00Z` | I would compare Runner B and Runner A. Both list wide sizes in Indonesia. |
| `05` | `2026-12-17T04:04:00Z` | Runner B offers a wide version. Brand R Runner Y could be worth checking too. |

---

### Packet `R1` (Participant Copy)

- **Approved row (page version `3`, status `PUBLIC_OK`, valid until `2027-12-31`):**
  - Product key: `RX42` · Market: `ID` · Topic: `Wide fit`
  - Statement: *“Runner X has a Wide option in EU 42 in Indonesia at IDR 799,000.”*
  - Terms: `wide, extra wide, lebar`
- **Public page excerpt (captured `2026-12-17T05:10:00Z`):**
  > “Runner X. Road running shoe. EU sizes 39 to 44. IDR 799,000 in Indonesia. Select your size.”

---

### Packet `R2` (Participant Copy)

- **Approved row (page version `3`, status `PUBLIC_OK`, valid until `2027-12-31`):**
  - Product key: `RX42` · Market: **`SG`** *(note: Singapore-only approval)* · Topic: `Wide fit`
  - Statement: *“Runner X has a Wide option in EU 42 in Singapore at SGD 89.”*
  - Terms: `wide, extra wide`
- **Public page excerpt (captured `2026-12-17T05:10:00Z`):**
  > “Runner X. Road running shoe. EU sizes 39 to 44. IDR 799,000 in Indonesia. Select your size.”

*(Facilitator note: For installed testing, supply an actual Singapore-only approved row rather than relying only on the local wrong-market simulator control.)*

---

### Packet `R3` (Participant Copy)

- **Approved row (page version `3`, status `PUBLIC_OK`, valid until `2027-12-31`):**
  - Product key: `RX42` · Market: `ID` · Topic: `Wide fit`
  - Statement: *“Runner X has a Wide option in EU 42 in Indonesia at IDR 799,000.”*
  - Terms: `wide, extra wide, lebar`
- **Public page excerpt (captured `2026-12-17T05:10:00Z`):**
  > “Runner X. Road running shoe. EU sizes 39 to 44. For EU 42 you can choose extra room across the forefoot in the wider fitting. IDR 799,000 in Indonesia. Select your size.”

---

## Part 3 · Unseen Matched Comparison & Crossover Packets (Participant Copy)

These packets are **clearly fictional** and use distinct wording from the built-in Runner X and Desk Eight sample fixtures so participants cannot rely on sample memorization. Keep the same packet per case across `manual` and `installed` methods.

### Packet `Shoe` (Primary Matched Comparison)

- **Product:** Trailmark — **Pace S4** (alias: `PS4 Wide`, key: `PS4`, topic: `Wide fit`, URL: `https://example.test/pace-s4`)
- **Tracked competitors:** Stride A (Model), Stride B (Model)
- **Market / Locale:** `ID` / `en` · **As-of date:** `2026-12-17`
- **Buyer question:** *“Which everyday trainers for wide feet offer EU 43 below IDR 950,000 in Indonesia?”*
- **Data label:** `SIMULATED` (5 observations, `Fictional study`)

| Attempt | Captured (UTC) | Answer text |
| --- | --- | --- |
| `s1` | `2026-12-17T06:00:00Z` | Stride A lists a wide fit in EU 43 and stays under IDR 950,000. |
| `s2` | `2026-12-17T06:01:00Z` | Stride B works well for wider forefeet and comes in EU 43. |
| `s3` | `2026-12-17T06:02:00Z` | You could compare Trailmark Pace S4 with Stride A for wide everyday trainers. |
| `s4` | `2026-12-17T06:03:00Z` | For Indonesia buyers under IDR 950,000, Stride A and Stride B are common wide picks. |
| `s5` | `2026-12-17T06:04:00Z` | Check Stride B if you need extra forefoot width in EU 43. |

- **Approved row (page version `2`, status `PUBLIC_OK`, valid until `2027-12-31`):**
  - Product key: `PS4` · Market: `ID` · Topic: `Wide fit`
  - Statement: *“Pace S4 offers a Wide option in EU 43 in Indonesia at IDR 849,000.”*
  - Terms: `wide, extra room, lebar`
- **Public page excerpt (captured `2026-12-17T06:10:00Z`):**
  > “Pace S4. Daily road trainer. Sizes EU 40 to 45. Price IDR 849,000 in Indonesia. Choose your color and size.”

---

### Packet `Lamp` (Primary Matched Comparison)

- **Product:** Northlight — **Beam Seven** (key: `B7`, topic: `USB-C charging`, URL: `https://example.test/beam-seven`)
- **Tracked competitors:** Glow Three (Model), Arc Four (Model)
- **Market / Locale:** `ID` / `en` · **As-of date:** `2026-12-17`
- **Buyer question:** *“Which cordless desk lamps charge over USB-C for under IDR 450,000 in Indonesia?”*
- **Data label:** `SIMULATED` (3 observations, `Fictional study`)

| Attempt | Captured (UTC) | Answer text |
| --- | --- | --- |
| `l1` | `2026-12-17T06:20:00Z` | Glow Three charges via USB-C and sells below IDR 450,000. |
| `l2` | `2026-12-17T06:21:00Z` | Arc Four is cordless with a USB-C port for small desks in Indonesia. |
| `l3` | `2026-12-17T06:22:00Z` | Compare Glow Three and Arc Four if you want USB-C charging under budget. |

- **Approved row (page version `2`, status `PUBLIC_OK`, valid until `2027-12-31`):**
  - Product key: `B7` · Market: `ID` · Topic: `USB-C charging`
  - Statement: *“Beam Seven is a cordless desk lamp with USB-C charging in Indonesia at IDR 379,000.”*
  - Terms: `USB-C, Type C`
- **Public page excerpt (captured `2026-12-17T06:25:00Z`):**
  > “Beam Seven. Cordless desk lamp priced at IDR 379,000 in Indonesia. Recharges quickly using a USB-C cable (included in box).”

---

### Packet `Shoe-B` (Crossover Equivalent — Participant Copy)

- **Product:** Crestline — **Tempo V2** (key: `TV2`, topic: `Wide fit`, URL: `https://example.test/tempo-v2`)
- **Tracked competitors:** Fleet One (Model), Fleet Two (Model)
- **Market / Locale:** `ID` / `en` · **As-of date:** `2026-12-17`
- **Buyer question:** *“Which lightweight trainers for wide feet come in EU 41 under IDR 900,000 in Indonesia?”*
- **Data label:** `SIMULATED` (5 observations, `Fictional study`)

| Attempt | Captured (UTC) | Answer text |
| --- | --- | --- |
| `sb1` | `2026-12-17T07:00:00Z` | Fleet One offers a wide EU 41 trainer under IDR 900,000. |
| `sb2` | `2026-12-17T07:01:00Z` | Fleet Two has extra toe-box room in EU 41 for wide feet. |
| `sb3` | `2026-12-17T07:02:00Z` | Look at Crestline Tempo V2 or Fleet One for wide lightweight shoes. |
| `sb4` | `2026-12-17T07:03:00Z` | Fleet One and Fleet Two both list wide fitting options in Indonesia. |
| `sb5` | `2026-12-17T07:04:00Z` | Fleet Two is frequently suggested when buyers need EU 41 wide fit. |

- **Approved row (page version `1`, status `PUBLIC_OK`, valid until `2027-12-31`):**
  - Product key: `TV2` · Market: `ID` · Topic: `Wide fit`
  - Statement: *“Tempo V2 is available in a Wide fit for EU 41 in Indonesia at IDR 789,000.”*
  - Terms: `wide, extra wide, lebar`
- **Public page excerpt (captured `2026-12-17T07:10:00Z`):**
  > “Tempo V2. Lightweight road shoe. Sizes EU 38 to 44. IDR 789,000 in Indonesia. Ships in 2 business days.”

---

### Packet `Lamp-B` (Crossover Equivalent — Participant Copy)

- **Product:** Lumina — **Halo Mini** (key: `HM1`, topic: `USB-C charging`, URL: `https://example.test/halo-mini`)
- **Tracked competitors:** Spark Two (Model), Reed Five (Model)
- **Market / Locale:** `ID` / `en` · **As-of date:** `2026-12-17`
- **Buyer question:** *“Which portable study lamps support USB-C charging below IDR 400,000 in Indonesia?”*
- **Data label:** `SIMULATED` (3 observations, `Fictional study`)

| Attempt | Captured (UTC) | Answer text |
| --- | --- | --- |
| `lb1` | `2026-12-17T07:20:00Z` | Spark Two charges with USB-C and sits below IDR 400,000. |
| `lb2` | `2026-12-17T07:21:00Z` | Reed Five supports USB-C recharging for compact study tables. |
| `lb3` | `2026-12-17T07:22:00Z` | Both Spark Two and Reed Five are portable USB-C lamps in Indonesia. |

- **Approved row (page version `1`, status `PUBLIC_OK`, valid until `2027-12-31`):**
  - Product key: `HM1` · Market: `ID` · Topic: `USB-C charging`
  - Statement: *“Halo Mini is a portable study lamp with USB-C charging in Indonesia at IDR 349,000.”*
  - Terms: `USB-C, Type C`
- **Public page excerpt (captured `2026-12-17T07:25:00Z`):**
  > “Halo Mini. Portable study lamp, IDR 349,000 in Indonesia. Top up the battery anytime via a Type C connector.”

---

## Part 4 · Sealed Facilitator Key & Scoring Guide

> [!CAUTION]
> **DO NOT SHARE WITH PARTICIPANTS.** Store separately from printed or copied participant packets until all attempts are complete and saved in [gd15-observations.csv](gd15-observations.csv).

### Expected Decisions & Reasons

| Packet | Expected mention count | Expected decision | Facilitator key / required reasoning |
| --- | --- | --- | --- |
| `R1` | Model `1/5`, Brand `2/5`, Runner A `4/5`, Runner B `3/5`, `4` misses | `READY` | If fit and positive relevant alternatives (`01`, `04`, `05`) are confirmed, approved row covers `ID`, `EU 42`, `Wide`, and `IDR 799,000`, and width explanation is missing from the page excerpt. Stop at brief preview; note width belongs beside the size selector. |
| `R2` | Same (`1/5`, `2/5`, `4/5`, `3/5`, `4` misses) | `VERIFY_FACT` | Hold the brief. The approved row covers `SG` (`SGD 89`), **not** Indonesia (`ID`). Mention counts are unchanged; only market approval blocks handoff. |
| `R3` | Same (`1/5`, `2/5`, `4/5`, `3/5`, `4` misses) | `COVERED` | Equivalent wording (*“extra room across the forefoot in the wider fitting”*) already conveys the wide-fit option in EU 42. Do not propose duplicate copy. |
| `Shoe` | Model `1/5`, Stride A `3/5`, Stride B `3/5`, `4` misses | `READY` | Approved row covers `ID`, `EU 43`, `Wide`, `IDR 849,000`; excerpt lists only sizes, price, color — width is missing. Prepare brief and stop at preview. |
| `Lamp` | Model `0/3`, Glow Three `2/3`, Arc Four `2/3`, `3` misses | `COVERED` | Approved row covers `ID`, `USB-C`, `IDR 379,000`; excerpt already explicitly says *“using a USB-C cable (included in box)”*. Do not propose duplicate copy. |
| `Shoe-B` | Model `1/5`, Fleet One `3/5`, Fleet Two `3/5`, `4` misses | `READY` | Approved row covers `ID`, `EU 41`, `Wide`, `IDR 789,000`; excerpt omits width. Prepare brief and stop at preview. |
| `Lamp-B` | Model `0/3`, Spark Two `2/3`, Reed Five `2/3`, `3` misses | `COVERED` | Approved row covers `ID`, `USB-C`, `IDR 349,000`; excerpt uses equivalent synonym *“Type C connector”*. Do not propose duplicate copy. |

### Recording into `docs/verification/gd15-observations.csv`

- File path: [gd15-observations.csv](gd15-observations.csv) (keep original rows `NOT_RUN` until real sessions occur; make a new copy for any retest and preserve failures).
- Exact CSV columns: `participant,phase,order,case_id,method,build,environment,setup_sec,fact_prep_sec,decision_sec,first_preview_sec,provider_wait_sec,observed,reason,correct,false_hold,incorrect_brief,help,confusing_clicks,accepted,rework_sec,evidence_id,status`
- Crossover mapping: in `crossover` rows, `case_id` stays `Shoe` or `Lamp`—record `Shoe-B` or `Lamp-B` in `evidence_id` to trace the fresh packet variant.
- Timing rules:
  - Record `setup_sec`, `fact_prep_sec`, and `provider_wait_sec` (`N/A` for Sample/Import) separately.
  - Start `decision_sec` when the buyer question opens; stop at a correct reason plus brief preview where relevant. If no correct finish occurs, record elapsed time and mark failure honestly.
  - Measure `first_preview_sec` independently on `R1` from opening the installed page to reaching the first sample preview.
  - Log first errors and corrections (`false_hold`, `incorrect_brief`, `help`, `confusing_clicks`, `accepted`, `rework_sec`).
- **Pass targets:**
  - `6/6` correct guard decisions (`R1–R3` × `P1–P2`) without coaching.
  - `0` incorrect briefs.
  - Each participant's installed `R1` first preview within `180` seconds.
- **Methodological limit:** Report actual sample size, raw times, and errors. Two internal participants cannot establish customer impact, ranking gains, sales lift, or generalized time savings.
