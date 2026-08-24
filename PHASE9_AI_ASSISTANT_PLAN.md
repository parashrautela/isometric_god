# Phase 9 — AI Chat Assistant

## Context for the agent picking this up

This is an isometric illustration canvas (Next.js + React + TypeScript + Tailwind, SVG rendering, local-first — see `AGENTS.md` and `DESIGN.md` in the repo root before writing any code). Phases 1–8 built the projection engine, interactive editing, layers, styling, and a Figma-style docked UI shell. This phase adds a chat panel where the user types natural-language commands and an LLM translates them into real edits on the canvas, using the exact same shape-mutation logic the UI already uses.

**Read `components/IsometricCanvas.tsx` first.** Nearly every action this phase needs already exists as a handler in that file: `handleUpdateShape`, `handleChangeColor`, `handleChangeOpacity`, `handleChangeStrokeColor`, `handleChangeStrokeWidth`, `handleToggleShadow`, `handleChangeShadow`, `handleDeleteShape`, `handleDeleteSelected`, `handleSelectShape`, `handleDuplicate`, plus the shape-creation logic inside the pointer-up handler. This phase is almost entirely plumbing — do not reimplement shape logic that already exists; wrap it.

## Architecture decision — no separate backend

Do **not** stand up a separate server (no Railway, no Express, no standalone Node service). Add one Next.js Route Handler inside the existing app:

```
app/api/chat/route.ts
```

This runs server-side as part of the same Next.js app, on the same `npm run dev` / same deploy. The Anthropic API key lives in a `.env.local` file (gitignored) as `ANTHROPIC_API_KEY`, read only by this server route — it is never sent to or visible in the browser. The browser calls `/api/chat` like any other API endpoint; it never talks to Anthropic directly.

## Data flow, end to end

1. User types a message in the chat panel (e.g. "add a red cube next to the tower").
2. Browser POSTs to `/api/chat` with:
   ```json
   { "message": "...", "shapes": [ /* current Shape[] */ ], "selectedShapeIds": [ "..." ] }
   ```
3. The route builds a compact text/JSON summary of the current scene (shape id, type, name, position, size, color — not the full projected geometry) and sends it plus the user's message to the Anthropic Messages API, with a fixed set of **tools** defined (see below).
4. The model responds with one or more tool calls (e.g. `create_shape`, `update_shape`). The route runs the standard agentic tool-use loop: execute nothing itself — just collect the requested tool calls, feed a synthetic "ok" result back to the model if it wants to keep going (e.g. placing several shapes in sequence), until the model returns a final text reply with no more tool calls.
5. The route returns to the browser:
   ```json
   { "reply": "Added a red cuboid next to the tower.", "actions": [ { "type": "create_shape", "params": { ... } }, ... ] }
   ```
6. The browser applies `actions` in order by calling the **existing** handlers in `IsometricCanvas.tsx` through one new dispatcher function (`handleExecuteAiActions`) — so AI-driven edits go through the same `commitShapeChange` path as manual edits, meaning **undo/redo already works on them for free**.
7. Chat panel shows the model's text reply; canvas updates live.

The LLM never touches state directly. It only ever proposes a list of tool calls; the app is the only thing that mutates `shapes`.

## New files

### 1. `lib/isometric/ai-tools.ts` (new, pure — no React, no DOM, matches the existing `lib/isometric/*` convention)

- `AI_TOOL_DEFINITIONS`: the Anthropic tool-use JSON schema array. One tool per existing capability:
  - `create_shape(type: 'cuboid'|'cylinder'|'prism', position: {x,y,z}, width?, depth?, radius?, height, color)`
  - `update_shape(id, updates: Partial<Shape>)` — position/size/name
  - `set_color(ids: string[], color: string)`
  - `set_opacity(ids: string[], opacity: number)`
  - `set_stroke(ids: string[], color?: string, width?: number)`
  - `set_shadow(ids: string[], kind: 'dropShadow'|'innerShadow', enabled: boolean, color?, blur?, offsetX?, offsetY?, opacity?)`
  - `delete_shape(ids: string[])`
  - `select_shape(ids: string[])`
  - `duplicate_shape(ids: string[])`
- `summarizeScene(shapes: Shape[]): string` — turns the current shape list into a short, token-cheap description for the model's context (id, name, type, position, size, color only — skip projected geometry).
- `describeSystemPrompt(): string` — the fixed system prompt explaining the coordinate system (world-space, `x`/`y` ground plane, `z` up), default shape sizes, and the available color palette from `DESIGN.md` so the model prefers on-system colors.

### 2. `app/api/chat/route.ts` (new, server-only)

- `POST` handler. Uses the `@anthropic-ai/sdk` package (`npm install @anthropic-ai/sdk`).
- Reads `ANTHROPIC_API_KEY` from `process.env`. If missing, return a clear error (`{ error: "ANTHROPIC_API_KEY is not set" }`, 500) — the chat panel should surface this as a friendly inline message, not a crash.
- Model: `claude-sonnet-4-5` (or whatever the current recommended Sonnet model id is at build time — check `lib:claude-api` skill / Anthropic docs for the latest id rather than hardcoding an assumption).
- Runs the tool-use loop server-side (a small `while` loop: call the model, if `stop_reason === 'tool_use'` collect the tool calls into the `actions` array, append a synthetic tool-result message acknowledging execution, call again; if `stop_reason === 'end_turn'` return the accumulated `actions` plus the final text).
- Cap the loop (e.g. max 8 iterations) to avoid runaway cost on a pathological response.

### 3. `components/ChatPanel.tsx` (new)

- A docked panel (discuss placement with the user before building — options: a 4th column, a collapsible bottom drawer, or a floating chat bubble that expands. Given the shell is already Layers | Canvas | Properties, a bottom drawer that slides up over the canvas, or a toggleable panel that temporarily replaces the Properties panel, are both reasonable; do not silently pick one without flagging it in the PR description).
- Message list (user messages right-aligned, assistant replies left-aligned, matching `DESIGN.md` monochrome styling — no new color system).
- Text input + send button; disable while a request is in flight; show a lightweight loading indicator (matching the existing `isExporting` pattern in `CanvasToolbar`/`TopBar`).
- On response, call `onExecuteAiActions(actions)` (new prop) and append the reply text to the message list.
- Keep the last N turns of conversation in component state and send them along with each request so follow-ups like "make it bigger" resolve against the immediately prior message — do not require the user to re-state context every turn.

### 4. `components/IsometricCanvas.tsx` (edit, additive only)

- Add `handleExecuteAiActions(actions: AiAction[])`: a `switch` over `action.type` that calls the **existing** handlers (`handleChangeColor`, `handleUpdateShape`, etc.) — do not duplicate their logic. For `create_shape`, factor the existing inline shape-creation logic (currently inside the pointer-up handler) out into a small `createShapeFromParams` helper so both the click-to-place flow and the AI flow share one code path.
- Pass `handleExecuteAiActions` down to `ChatPanel`.

### 5. `.env.local` (new, already covered by `.gitignore` — confirm it is, don't commit the key)

```
ANTHROPIC_API_KEY=sk-ant-...
```

## Suggested build order (so it's testable at every step)

1. **Plumbing first, no LLM yet.** Build `ai-tools.ts`'s type definitions and `handleExecuteAiActions` in isolation. Wire a temporary debug button that fires a hardcoded fake `actions` array (e.g. "create two cuboids") straight into the dispatcher. Confirm shapes appear and undo/redo works. Delete the debug button once confirmed.
2. **API route with a canned response.** Get `/api/chat` returning a hardcoded `actions` array (no real Anthropic call yet) so the browser round-trip can be tested end to end.
3. **Wire the real Anthropic call** into the route, with the tool-use loop.
4. **Build `ChatPanel.tsx`** and connect it to the route and the dispatcher.
5. **Polish**: error states (missing/invalid key, rate limit, network failure), loading indicator, conversation history, and a sensible empty state ("Try: 'add a lime cuboid next to the platform'").

## Explicit non-goals for this phase

- No image-drop-to-shapes feature yet (that's a separate, later phase — vision-based, higher effort, and depends on this tool-calling plumbing existing first).
- No multi-user auth, no rate limiting beyond the loop cap above — this is a single local user with their own key.
- Do not touch `lib/isometric/projection.ts`, `shading.ts`, or `coordinates.ts` — this phase only adds an interpretation layer on top of the existing shape-mutation handlers.
