# Phase 10+ — UX/Product Overhaul Implementation Plan

> Source: `isometric_god_world_class_ux_audit_action_spec.md` (external audit, 75 sections).
> This document translates that audit into an executable plan grounded in the actual codebase — file names, current behavior, and what's already solved — so Antigravity doesn't redo finished work or blindly rewrite stable systems.

## 0. Senior read on the audit — triage before touching code

The audit is directionally right and worth taking seriously. But it was written without seeing the code, so three things need correcting before anyone starts implementing:

### 0.1 Already done — do not rebuild these

| Audit ask | Section | Actual status |
|---|---|---|
| "Selection outline must never look identical to actual object stroke" | §10, §72 | **Done.** `IsometricCanvas.tsx` renders the shape's own `strokeColor`/`strokeWidth` on the base polygon, and a *separate* always-black `.selection-highlight` overlay group for the selected state. They're independent layers already. |
| Toolbar/inspector share one color system | §17, §25, §59 | **Done.** Both the toolbar palette and the Properties `ColorField`/`ColorPicker` read from the same `PALETTE_SWATCHES` in `StylingPanel.tsx`, and `ColorPicker.tsx` is one shared component used for both Fill and Stroke. |
| Layer visibility toggle | §11 | **Done.** `LayersPanel.tsx` has a working hide/show button per row, wired to `toggleShapeVisibility`. |
| AI actions participate in undo | §26, §39 | **Done.** Every AI action dispatches through the same `commitShapeChange`/history path as manual edits (see `handleExecuteAiActions` in `IsometricCanvas.tsx`). Cmd+Z already undoes AI edits. |
| Undo/redo tooltips with shortcuts, disabled states | §26 | **Done.** `CanvasToolbar.tsx`'s undo/redo buttons already show `title="Undo (Cmd/Ctrl+Z)"` etc. and disable via `canUndo`/`canRedo`. |
| Grid toggle has a clear affordance | §28 | **Mostly done.** Has a `title="Toggle Isometric Grid"` tooltip and an active/inactive visual state already. |
| "AI must act, not explain" | §35, §40 | **Just fixed this session.** `tool_choice: 'required'` on the first turn + a hardened system prompt in `ai-tools.ts`. Verified live — image-drop and text commands both now produce real canvas edits instead of prose. |

### 0.2 Cheap wins hiding in already-written code

- **Lock toggle** (§11, P1 checklist): `toggleShapeLock` already exists and is tested in `lib/isometric/z-index.ts` — it's dead code, never imported anywhere. This is "add one button in `LayersPanel.tsx`," not new logic.
- **"Clear" → "Clear canvas" + confirmation** (§27): one label string change plus a confirm step in `handleClearCanvas`.

### 0.3 Items that are NOT small — flag before Antigravity starts

The audit lists rotation, pivot, grouping, snapping, and command palette as if they're similar-weight checklist items alongside "add tooltips." They are not. Each is a real feature with a data-model decision behind it:

- **Rotation** (§9, §15, §65): requires a new `rotation` field on `Shape`, and — this is the important part — the isometric projection pipeline in `lib/isometric/projection.ts` currently has no concept of per-shape rotation before projecting. Adding it means extending the projection math (rotate the shape's local-space points before applying the isometric transform), which is exactly the file `AGENTS.md` says to treat as stable. That's not a reason to refuse it — it's a reason to do it as its own deliberate, reviewed phase, not bundled into a "toolbar polish" pass.
- **Grouping** (§30, §61): needs a `groupId`/parent-child concept added to the shape model, a tree-rendering mode in `LayersPanel`, and group-aware selection/move/delete semantics. This is closer in size to the original Phase 6 (layers) than to a button addition.
- **Pivot/origin** (§9, §15): meaningless without rotation existing first — skip until rotation is scoped.
- **Snapping settings (grid/axis/object toggles + grid size control)** (§7): placement already coarsely snaps to 10-unit increments implicitly; a real configurable snap system (grid size, object-to-object snapping, snap-to-axis) is new work, not a toggle on existing behavior.
- **Project/document model** (§32, §33, §68): there is currently no "document" concept at all — one canvas, one localStorage blob, no name, no explicit save state. Adding a name + visible save indicator is easy; autosave/recent-projects/multiple-documents is a real persistence-layer redesign.
- **AI action preview for "risky" operations** (§38): requires defining what counts as risky (delete_shape on >N objects? clear_canvas? Anything touching >5 shapes?) — a product decision, not just UI.

None of these are being punted — they're in the roadmap below — but they're each their own phase/prompt to Antigravity, the same way Phases 1–9 of this project were each scoped and fed separately. Bundling "add rotation" into the same prompt as "add tooltips" is how you get a rushed, half-working rotation system.

### 0.4 Questions worth answering before Phase A starts

1. **Rotation scope**: full X/Y/Z rotation (complex, changes projection math significantly) or Z-axis-only "turn the shape" (much simpler, still covers most real use cases for an isometric scene builder)? Recommend starting Z-only.
2. **Grouping**: nice-to-have for later, or do you actually need it now? It's a genuine multi-day feature.
3. **AI preview threshold**: should *any* AI action apply instantly (current behavior, feels fast/magical) or should some class of action pause for confirmation (safer, slower)? Recommend: instant for everything except `clear_canvas` and `delete_shape` when it affects more than ~5 objects at once.
4. **Save/project model**: is this still a single-scene local tool, or are multiple named projects actually needed? If it's still one scene, "save state" just means a small "Saved" / "Saving…" indicator next to the debounced localStorage write that already exists in `storage.ts` — not a new persistence system.

---

## Phased roadmap

Feed each phase to Antigravity as its own prompt, in order. Don't combine phases.

### Phase A (P0) — Canvas hierarchy, fit/zoom, and the honest gaps in direct manipulation

**Goal:** the editor should feel comfortable without AI, per the audit's own Phase 1 definition of done.

1. **Fit-to-artwork / fit-to-selection / 100% / cursor-centered zoom.** Current `handleResetView`/`handleZoomIn`/`handleZoomOut` in `IsometricCanvas.tsx` only do a flat reset-to-origin and step zoom — there's no "compute bounding box of all shapes (or selection) and fit the viewport to it" logic at all. Add:
   - `handleFitToArtwork()` — reuse `calculateShapesBoundingBox` from `lib/isometric/export.ts` (already exists, already pure) to compute bounds, then set `pan`/`zoom` so that box fits the SVG viewport with margin.
   - `handleFitToSelection()` — same, but bounding box of only `selectedShapes`.
   - Keyboard: `0` = fit artwork, `1` = 100%. (`0` is already bound to `handleResetView` — repoint it to fit-to-artwork instead, which is a strictly better default.)
2. **Zoom percentage + fit controls in the toolbar** — add a "Fit" button next to the existing zoom controls in `CanvasToolbar.tsx`.
3. **Lock toggle in Layers** — wire the existing `toggleShapeLock` (already in `z-index.ts`) into `LayersPanel.tsx` next to the visibility toggle. Trivial addition, do it here since you're already touching that row.
4. **"Clear" → "Clear canvas" + confirm** — rename the button in `CanvasToolbar.tsx`, add a native `confirm()` or a small inline confirmation state before calling `handleClearCanvas` (destructive, currently one click with no undo warning shown even though undo does work).
5. **Grid states (idle/active/manipulation)** — currently the grid is one static opacity. Bump opacity/contrast while `dragState` is non-null (i.e., during any drag) so grid lines are more visible exactly when the user needs spatial reference, per §7.

**Explicitly NOT in this phase:** rotation, pivot, grouping, snapping settings panel — see §0.3 above.

**Acceptance:** open a scene, hit `0`, artwork fills the viewport with margin, centered. Select one shape, a "Fit selection" action zooms to just that shape. Lock a layer, dragging it on canvas does nothing (it already blocks locked shapes in the pointer handler — confirm this still holds). Clear canvas asks for confirmation.

### Phase B (P1) — Inspector (Properties panel) reorganization

**Goal:** matches audit §14–20.

1. Reorganize `StylingPanel.tsx` into clearly labeled sections in this order: **Transform** (Position — already have X/Y/Z; Rotation — stub/hidden until Phase-Rotation exists; skip Scale, it's redundant with Width/Depth/Height for this shape model) → **Size** → **Appearance** (Fill, Stroke) → **Effects** (Drop Shadow, Inner Shadow, already progressive-disclosure via the toggle switches that exist).
2. **Units on Size fields** — add a small "px" or "units" suffix next to Width/Depth/Height/Radius inputs (currently bare numbers, per §16/§72).
3. **Reduce uppercase overuse** (§57) — `NAME`, `TRANSFORM`, `SIZE`, `FILL`, `STROKE` etc. are all `uppercase tracking-wide` mono labels throughout `StylingPanel.tsx`, `LayersPanel.tsx`, `TopBar.tsx`. Switch section headers to sentence case (`Transform`, `Size`, `Fill`) and reserve uppercase mono only for tiny metadata (shortcut hints, badges) — this is a DESIGN.md-compatible change, not a violation of it (DESIGN.md's `eyebrow`/`caption` tokens are explicitly for taxonomy labels, not every section header).
4. **Properties empty state copy** — replace "SELECT A SHAPE TO EDIT PROPERTIES" with the friendlier two-line version from §20.

**Acceptance:** Properties panel reads as grouped sections with sentence-case headers and units on every dimension field; empty state is inviting, not a command.

### Phase C (P1) — Toolbar, tooltips, alignment, keyboard system

1. **Tooltip audit** — every icon-only `ToolButton` in `CanvasToolbar.tsx` already has a `title` attribute; verify each includes its keyboard shortcut (some do, e.g. undo; check the shape-tool dropdown items already show the key — they do). Close any gaps.
2. **Alignment operations** (§29) — new pure functions in a `lib/isometric/align.ts` (align left/right/top/bottom/center, distribute horizontally/vertically) operating on selected shapes' bounding boxes — same pattern as `z-index.ts` and `clipboard.ts`. Surface as buttons in a new toolbar group, only enabled when 2+ shapes are selected.
3. **Snapping settings** — add a minimal panel (grid size input, snap-to-grid on/off) rather than the full grid/axis/object matrix from §7 — ship the 80% version first.
4. **Keyboard shortcut completeness pass** against §49's table — most already exist (`V`, `C`, `Y`, `P`, `⌘D`, `⌘C`, `⌘V`, `⌘Z`, `⇧⌘Z`, `Delete`, arrows, `[`/`]`, `0`). Missing: `⌘G`/`⇧⌘G` (blocked on grouping existing), `⌘K` (command palette, Phase E), `R` as an alt for shape-creation (currently `C`/`Y`/`P` per-shape — decide whether `R` should cycle or open the shape menu; low priority, audit's suggested binding assumes a single generic "shape" tool which doesn't match this product's three-primitive model — **recommend keeping `C`/`Y`/`P` and skipping `R`**, flag as a deliberate deviation from the audit, not an oversight).

### Phase D (P1) — Project identity and save state

Scoped to the single-scene reality (§0.4 point 4) unless you tell Antigravity otherwise:

1. Add an editable document name (defaults to "Untitled Illustration") stored alongside the scene in `storage.ts`'s persisted blob. Inline-rename in `TopBar.tsx` next to the brand mark.
2. Visible save-state indicator in `TopBar.tsx` — "Saved" / "Saving…" — driven by the existing debounce timer in `saveCanvasStateDebounced` (`storage.ts` already debounces; just need to expose a status callback/state instead of firing silently).

**Explicitly deferred:** multi-project list, recent projects, project duplication/deletion — real backend/persistence-model territory, not a UI change.

### Phase E (P1/P2) — AI action UX + context menu + command palette

1. **AI action summary formatting** — `ChatPanel.tsx` already renders action badges via `formatActionSummary`; tighten the assistant's final text to match §40's "outcome, not tutorial" style — this is a system-prompt wording tweak in `ai-tools.ts`'s `describeSystemPrompt`, not new plumbing.
2. **AI preview/confirm for destructive-at-scale actions** — per the §0.4 answer: gate `clear_canvas` and any `delete_shape` affecting more than ~5 ids behind a confirm step in the chat UI before `onExecuteAiActions` runs, rather than applying immediately. Everything else stays instant.
3. **Right-click context menu** on canvas shapes and Layers rows — new `ContextMenu.tsx` component (Duplicate, Copy, Paste, Rename, Delete, Bring Forward/Backward/Front/Back, Lock, Hide, and a bottom "Ask AI about selection" entry that opens the chat panel pre-filled). All the underlying actions already exist as handlers in `IsometricCanvas.tsx` — this is a menu wrapping existing capability, not new capability.
4. **Command palette (`⌘K`)** — new `CommandPalette.tsx`, a searchable list dispatching to existing handlers (create shape, duplicate, toggle grid, fit canvas, export, open AI). Same "wrap existing handlers" pattern as the context menu.

### Phase F (P2) — Polish pass

Only after A–E are done, per the audit's own instruction (§70, §75.4). Typography sentence-case sweep (Phase B already started this — finish it across `LayersPanel`, `CanvasToolbar`, `TopBar`), formal spacing/radius tokens if you want them centralized in `globals.css` as CSS variables, accessibility pass (focus-visible states, `aria-label`s on every icon-only button, confirm contrast — most of this was already addressed in the earlier contrast-fix session), responsive drawer behavior for narrow viewports.

---

## Explicit non-goals for this roadmap

- Rotation, pivot, and grouping are real features with open product questions (§0.4) — do not let Antigravity start these without your answers to those questions first.
- No backend/multi-project system — stays local-first per the project's standing architecture.
- No visual redesign toward "dashboard" aesthetics — §64's warning against gradients/glassmorphism/heavy shadows/oversized typography applies; every phase above works within the existing DESIGN.md monochrome system.

## How to use this with Antigravity

Feed Phase A as a standalone prompt first (reference this file's Phase A section plus `AGENTS.md`/`DESIGN.md`). Confirm it works, then move to Phase B, and so on — same incremental discipline as Phases 1–9 of this project. Don't paste the whole audit or this whole plan into one mega-prompt; that's exactly the "rewrite everything at once" failure mode the audit itself warns against in §71.
