# Prompt Improvement Pattern

A reusable pattern for writing prompts (and structuring agent tasks) that produce
reliable, low-variance results. Distilled from fixing the `.safeParse` bug in
this repo: comparing the vague *"Fix the bug"* against the fully-specified
version showed why the three techniques below matter.

The pattern has three parts: **scoped fix**, **verify-before-act**, and
**constrained output**.

---

## 1. Scoped fix

**Define exactly what should change, where, and what "done" looks like — before
any work starts.**

A scoped request removes the agent's need to *guess the target*. Contrast:

| | Unscoped | Scoped |
|---|---|---|
| Prompt | "Fix the bug" | "Fix `.parse()` → `.safeParse()` at `consultations.ts:233-235` so a bad body returns 400 not 500" |
| Agent must first | locate + identify + choose a bug | nothing — go straight to the edit |
| Risk | fixes the wrong thing | none |
| "Done" is | fuzzy | crisp and checkable |

**What makes a fix scoped:**
- **Location** — file + line/symbol, so no searching.
- **The defect** — the specific wrong behavior, not a vague "it's broken".
- **Expected behavior** — the observable target (e.g. `400`, not `500`).
- **Boundaries** — what *not* to touch.

> Match specificity to how much thinking you want to delegate. If you know the
> fix, specify it. If you want the agent to triage, scope the **goal** instead
> ("find and fix the highest-severity auth bug") — never a phantom singular
> ("*the* bug") that presumes a referent the agent can't see.

---

## 2. Verify-before-act

**Confirm the actual state before changing it; confirm the result after.**

Even a prescribed fix is checked, not applied blindly — if the code contradicts
the request, surface that instead of proceeding.

**Before acting:**
- Re-read the target file/lines (state may have changed during the session).
- Confirm the defect is real and the prescribed fix is appropriate (e.g. was
  `.parse()` intentional inside a try/catch? Here it wasn't, so the fix stood).

**After acting:**
- Run the build / tests / a request to prove the change works
  (`npm run build` after each edit in this repo).
- Report the outcome faithfully — including failures.

This catches "the fix doesn't compile", "the line moved", and "the request was
based on a wrong assumption" before they become wasted round-trips.

---

## 3. Constrained output

**Bound the change to the smallest diff that satisfies the request, and match
the surrounding conventions.**

- **Minimal diff** — change only what the scope requires; no opportunistic
  rewrites.
- **Match existing patterns** — the `.safeParse` fix mirrored the exact
  validation/400 shape already used by every other route, so it reads as if it
  was always there.
- **Predictable shape** — consistent error responses, naming, and structure
  reduce surprise and review cost.

Constrained output keeps changes reviewable, reversible, and consistent — the
opposite of a large, hard-to-audit rewrite.

---

## Putting it together — worked example

The bug fix in this repo followed all three:

1. **Scoped** — exact location (`consultations.ts:233-235`), defect
   (`.parse` vs `.safeParse`), and target (400 not 500) were given up front.
2. **Verify-before-act** — re-read the lines to confirm, applied the edit, then
   ran `npm run build` to confirm it compiled.
3. **Constrained output** — replaced only the parse call with the same
   `safeParse` + `400` pattern used elsewhere; nothing else touched.

Result: a correct, consistent, verified change with zero guessing and no
collateral edits.

---

## Checklist

Before starting a fix:
- [ ] Is the **target** unambiguous (file/line/symbol or a clearly scoped goal)?
- [ ] Is the **expected behavior** stated and checkable?
- [ ] Have I **re-read** the current code to confirm the defect?
- [ ] Does the request **match reality**, or should I flag a mismatch first?

After making it:
- [ ] Is the diff the **smallest** that satisfies the scope?
- [ ] Does it **match existing conventions**?
- [ ] Did I **verify** (build/test/run) and report the result honestly?
