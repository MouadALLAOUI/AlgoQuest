# Context

I'm building an educational Next.js 16 (App Router) + React 19 + Tailwind v4 + Framer Motion app for learning algorithms via step-by-step pseudocode execution. The full architecture is described in `AUDIT.md`. The app already works — this prompt adds **two independent features** on top of it.

---

## Feature 1 — Fix Hydration Error

**Error:** `Hydration failed because the server rendered HTML didn't match the client` at `app/page.tsx:61` on the `<motion.header>` element.

**Root cause:** `framer-motion` renders with `style={{ opacity: 0, transform: "translateY..." }}` on the server but the client hydrates with a different initial state, causing a mismatch. A second mismatch occurs on the `NamePrompt` modal overlay (also a `motion` element rendered conditionally via `!nameDone`).

**Fix:**

1. Wrap `app/page.tsx` (or the component that contains `<motion.header>` and `<NamePrompt>`) in a client-only guard. Add `"use client"` at the top if not already present.
2. For the `<motion.header>`, replace direct `initial` with a `useEffect`-deferred mount flag:

   ```tsx
   const [mounted, setMounted] = React.useState(false);
   React.useEffect(() => setMounted(true), []);
   // Render a plain <header> (same className, no motion props) until mounted
   ```

   Once `mounted` is true, switch to `<motion.header>` with the existing animation props.
3. Apply the same `mounted` guard to any other top-level `motion.*` elements that are conditionally visible at first render (e.g., the `NamePrompt` backdrop overlay).
4. Do **not** change animation values — only defer them until after hydration.

---

## Feature 2 — Syntax Update: New Algorithmic Keyword Set

Update the parser, tokenizer, highlighter, and executor to support the following new/updated syntax **in addition to** the existing French pseudocode syntax (do not remove existing keywords):

### Declarations

| New syntax | Meaning |
|---|---|
| `variable name: type` or `variable name` | Variable declaration (type optional) |
| `var name: type` or `var name` | Alias for `variable` |
| `constant name: type <- value` or `constant name <- value` | Constant declaration |
| `const name: type <- value` or `const name <- value` | Alias for `constant` |

### Assignment operators

- `<=` and `<-` are both valid assignment operators (in addition to existing `←`).

### I/O

- `ecrire output` and `ecrire(expression)` → alias for existing `Écrire`
- `lire variablename` and `lire(variablename)` → alias for existing `Lire`

### Control flow keywords (add as aliases)

| New | Existing equivalent |
|---|---|
| `si … alors` | `Si … Alors` |
| `sinon si … alors` | `Sinon Si … Alors` |
| `sinon` | `Sinon` |
| `finsi` | `Fin Si` |
| `tant que … faire` | `Tant que … Faire` |
| `fintantque` | `Fin Tant que` |
| `pour … de … à … faire` | `Pour … Allant de … à … Faire` |
| `finpour` | `Fin Pour` |
| `repete` | `Répéter` |
| `jusqua condition` | `Jusqu'à condition` |
| `continuer` | continue (loop) |
| `interrompre` | break (loop) |

### Functions

- `fonction name(param: type, ...): returntype … finfonction`
- `retour value` or `return value` → alias for `Retourner`

### Logical operators (add as aliases)

- `et` → AND, `ou` → OR, `non` → NOT (these are already present; ensure lowercase variants are tokenized)

### Data structures (new)

```
tableau variablename: type[size]   // fixed-size array
tableau variablename: type[]       // dynamic array
liste variablename: type           // list
dictionnaire variablename: keytype => valuetype  // dictionary
```

Access via `variablename[index]` or `variablename.key` (existing array access already works for `[index]`).

### Comments

- `// comment` (single-line) — already supported; confirm it is.
- `/* comment */` (multi-line block) — add if not present.

### Increment / Decrement

- `variablename++` → increment by 1
- `variablename--` → decrement by 1

**Files to update:**

- `lib/codeTokenizer.ts` — add new token types and keyword aliases (case-insensitive matching for the new lowercase keywords)
- `lib/codeParser.ts` — map new keyword aliases to existing `ParsedLine` types so the executor needs no changes
- `lib/highlight.ts` — add new keywords to the syntax highlighter token map
- `lib/codeAnalyzer.ts` — ensure `variable`/`var`/`constant`/`const` declarations register variables correctly
- `lib/codeExecutor.ts` — handle `++`/`--` postfix operators, `liste`/`dictionnaire` declarations as new memory types, `continuer`/`interrompre` loop control

---

## Feature 3 — Memory Panel: Animated Variable/Constant Boxes

### Behavior change: no pre-allocation

The `MemoryPanel` must **not** reserve or render boxes for variables/constants before their declaration line is reached during execution. Before declaration, render nothing (no placeholder, no ghost box). When the declaration line is reached, animate a new box into existence.

### Box creation animation (Framer Motion)

When a variable or constant declaration is executed:

```
initial: { opacity: 0, scale: 0.6, y: 20 }
animate: { opacity: 1, scale: 1, y: 0 }
transition: { type: "spring", stiffness: 260, damping: 20 }
```

### Value assignment animation (Framer Motion — 3D fill effect)

When a variable is assigned a value for the first time (`variablename <- value`):

1. Animate a "fill" effect: use a pseudo-element or an absolutely-positioned `<motion.div>` inside the box that scales from `scaleY: 0` (bottom) to `scaleY: 1`, colored with the variable's theme color at 30% opacity.
2. As the fill rises, animate the value text fading in: `opacity: 0 → 1`, `y: 8 → 0`.
3. On complete, show a ✓ checkmark badge that appears with `scale: 0 → 1.2 → 1` spring animation, then fades out after 1.2s.

### Value update animation

When an existing variable's value changes:

1. First "empty" the box: animate the fill layer `scaleY: 1 → 0` (top-to-bottom drain).
2. Then re-fill with the new value using the same fill animation as first assignment.
3. Show ✓ checkmark on complete.

### Constant assignment animation

Same fill animation as variable assignment, but:

- On complete, show a 🔒 lock icon badge instead of ✓, with the same spring scale animation.
- The lock badge does **not** fade out — it stays visible to indicate immutability.
- After the animation, the box should have a subtle `ring-2 ring-amber-400/50` style to indicate locked state.

### Variable-to-variable copy animation

When `a <- b` (variable assigned from another variable):

1. Briefly highlight the source variable box with a `box-shadow` pulse (cyan glow, 2 pulses).
2. Animate a "clone" of the source box: it appears on top of the source box, then translates via `x`/`y` to the destination box position using `useAnimate` or `motion` layout transitions.
3. The clone "merges" into the destination box (scale 1 → 0.8 → 1 on destination).
4. Show ✓ checkmark on destination box.

> Note: For the clone translation, you can simplify by using a CSS transition on a temporary overlay element rather than computing exact DOM coordinates — the important thing is the visual metaphor of "copying."

### Expression evaluation animation

When `result <- a + b * 2` (variable assigned from expression involving other variables):

1. Each variable referenced in the expression gets a brief highlight pulse (same cyan glow as above).
2. The result box does the standard fill animation.
3. No clone movement needed — just the source highlights + destination fill.

### Implementation notes

- All animations must use **Framer Motion** (`motion.*`, `AnimatePresence`, `useAnimate`).
- Use `AnimatePresence` with `mode="popLayout"` wrapping the list of memory boxes so removed/added boxes animate correctly.
- Each box should be a `motion.div` with a unique `key` equal to the variable name.
- Add a new prop to `MemoryPanel`: `lastAction: { type: 'declare' | 'assign' | 'update' | 'copy' | 'expression', variableName: string, sourceVariable?: string } | null`. The executor/execution components should populate this from the last executed step.
- The `lastAction` prop drives which animation plays on which box at each step.
- Animation state (which box is currently animating) should reset to `null` after the animation completes (use `onAnimationComplete` callback).

### Files to update

- `components/MemoryPanel.tsx` — full rewrite with Framer Motion animations
- `components/LevelExecution.tsx` — pass `lastAction` derived from the last executed `AlgorithmLine`
- `components/CustomCodeMode.tsx` — pass `lastAction` derived from `ExecutionState` diff between steps
- `lib/codeExecutor.ts` — optionally add a `lastAction` field to `ExecutionState` so `CustomCodeMode` can read it without diffing manually

---

## Constraints

- Do **not** break existing functionality (levels, custom code editor, debug history, export/import, i18n, theme).
- `typescript.ignoreBuildErrors: true` is set, but aim for correct types anyway.
- Framer Motion is already installed (`framer-motion: ^12.40.0`).
- Keep animations performant — use `transform` and `opacity` only (GPU-composited properties).
- All animation durations should respect `prefers-reduced-motion`: wrap Framer Motion variants with a helper that returns instant transitions when reduced motion is preferred.
