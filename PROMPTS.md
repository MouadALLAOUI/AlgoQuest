## Context

Memory panel animation fix for the AlgoQuest app. Framer Motion is installed. The `lastAction` prop is already wired to `MemoryPanel` with these types:

```ts
lastAction: {
  type: 'assign' | 'update' | 'copy' | 'expression';
  variableName: string;
  sourceVariable?: string;
  referencedVariables?: string[];
} | null
```

The animation speed is controlled by an existing `vitesse` (speed) setting. Slow speed = long durations, fast = short.

---

## The 3 Assignment Cases — Each Must Look Visually Distinct

---

### Case 1 — Direct assign: `variable_1 <- 42`

**The value drops in from above into the box.**

1. A "value chip" (small rounded pill showing the value `42`) spawns **above** the destination box at `y: -40, opacity: 0, scale: 0.7`.
2. It falls into the box: `y: 0, opacity: 1, scale: 1` with a spring drop.
3. The box does a brief `scale: 1 → 1.06 → 1` "absorb" bounce on impact.
4. Fill layer rises from bottom (`scaleY: 0 → 1`, `originY: 1`).
5. ✓ badge pops in, fades after 1200ms.

```ts
// Value chip drop
initial: { y: -40, opacity: 0, scale: 0.7 }
animate: { y: 0, opacity: 1, scale: 1 }
transition: { type: 'spring', stiffness: 280, damping: 22 }

// Box absorb bounce (on chip arrival)
animate: { scale: [1, 1.06, 1] }
transition: { duration: 0.25 }
```

---

### Case 2 — Variable assign: `variable_2 <- variable_1`

**The value clones itself and flies across.**

1. Source box (`variable_1`) pulses with a cyan glow ring: `box-shadow: 0 0 0 3px #06b6d4` that fades out.
2. A **clone chip** (same look as the value chip, showing `variable_1`'s value) spawns on top of the source box using `position: fixed` with the source box's `getBoundingClientRect()` coordinates.
3. The clone animates to the destination box's coordinates using `motion` with `animate={{ x: destX - srcX, y: destY - srcY }}`.
4. On arrival: clone disappears, destination box does the absorb bounce + fill rise from Case 1.
5. ✓ badge on destination box.

```ts
// Clone chip travel
initial: { x: 0, y: 0, opacity: 1, scale: 1 }
animate: { x: destX - srcX, y: destY - srcY, opacity: 0.85 }
transition: { type: 'spring', stiffness: 180, damping: 24 }

// On arrival (onAnimationComplete): trigger destination fill
```

> Use `useRef` on each box and `getBoundingClientRect()` to get coordinates. Render the flying clone as a portal (`createPortal`) into `document.body` so it's not clipped by any parent overflow.

---

### Case 3 — Operation: `variable_1 <- variable_2 + variable_3`

**Both source values fly in and merge at the destination.**

1. All referenced variable boxes (`variable_2`, `variable_3`) pulse simultaneously with a **gold glow**: `box-shadow: 0 0 0 3px #f59e0b`.
2. Each referenced box spawns a clone chip at its own position (same portal technique as Case 2).
3. Clone chips travel **toward each other**, meeting at the **midpoint** between them (or at the destination box if it's nearby). Use staggered timing: first chip arrives 80ms before second.
4. On meeting: both clones do a `scale: 1 → 1.3` flash then `scale: 0` "merge" disappear with a brief gold burst (`box-shadow` explosion).
5. A **result chip** (showing the computed result value) spawns at the merge point and flies to the destination box.
6. Destination box: absorb bounce + fill rise. Result chip disappears on arrival.
7. ✓ badge on destination. Destination gets a gold `box-shadow: 0 0 16px rgba(245,158,11,0.5)` flash that fades over 800ms.

```ts
// Each source clone — travels to midpoint
animate: { x: midX - srcX, y: midY - srcY }
transition: { type: 'spring', stiffness: 200, damping: 22 }

// Merge flash at midpoint
animate: { scale: [1, 1.4, 0], opacity: [1, 1, 0] }
transition: { duration: 0.3 }

// Result chip: midpoint → destination
animate: { x: destX - midX, y: destY - midY }
transition: { type: 'spring', stiffness: 220, damping: 20, delay: 0.15 }
```

---

## Speed Scaling

Map `vitesse` to a `durationMultiplier`:

```ts
const multiplier = {
  rapide: 0.4,
  normal: 1,
  lent:   2.2,
}[vitesse] ?? 1;
```

Apply multiplier to **every** `duration` and `delay` value. For spring transitions, scale `stiffness` inversely (lower stiffness = slower):

```ts
stiffness: baseStiffness / multiplier
```

Pass `multiplier` as a prop or context value to `MemoryBox` so every animation respects the current speed.

---

## Implementation Notes

- All flying chips must use `createPortal(chip, document.body)` — never render them inside a scrollable container or they'll be clipped.
- Each `MemoryBox` exposes a `ref` so the parent can call `getBoundingClientRect()` to get coordinates before spawning a clone.
- The parent `MemoryPanel` orchestrates the clone/travel logic (it has access to all box refs and coordinates). `MemoryBox` only handles its own pulse, absorb, fill, and badge animations.
- Clean up all portal-rendered chips in their `onAnimationComplete` callback.
- Wrap all portal chips in `AnimatePresence` for graceful cleanup.
- Respect `prefers-reduced-motion`: when true, skip all travel animations and jump directly to the destination fill.

### Case 3 — Expression display inside the destination box

Before the result chip arrives at the destination box, the box itself goes through
3 visible text phases. Each phase renders inside the box in place of the value:

**Phase 1** — Show the raw expression (variable names):

```
variable_2 + variable_3
```

Text fades in: `opacity: 0 → 1`, `y: 4 → 0`, duration scaled by multiplier.

**Phase 2** — Substitute variable names with their current values:

```
12 + 7
```

The text does a quick swap animation: `opacity: 1 → 0 → 1` with the new text,
duration ~0.3s × multiplier. Each value that substitutes a variable name gets a
brief **cyan color flash** (`color: #06b6d4 → inherit`) to draw attention to the
substitution.

**Phase 3** — Show the final computed result:

```
19
```

Same swap animation as phase 2, but the result gets a **gold color flash**
(`color: #f59e0b → inherit`) and the box does the absorb bounce from Case 1.

Timing: phases advance automatically, gated by the multiplier:

```ts
phase1Duration: 600 * multiplier   // show expression
phase2Duration: 600 * multiplier   // show substituted values  
phase3Duration: 400 * multiplier   // show result + absorb
```

The 3-phase sequence runs **in parallel** with the clone chips flying and merging —
the result chip arriving at the destination box triggers the transition from
phase 2 → phase 3.

After phase 3, the fill layer rises and the ✓ badge appears as normal.
