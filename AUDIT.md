# Algorithm Runner App — Audit

## Overview

Educational Next.js 16 (App Router) app for learning algorithms via step-by-step
pseudocode execution with memory visualization. Supports 6 predefined levels,
a custom code editor with full parser/executor pipeline, dark/light theme,
French/English i18n, syntax highlighting, subroutine support, historical debug
navigation, and export/import of `.algo` files.

---

## Architecture

```
┌─ app/page.tsx ─────────────────────────────────────────────────┐
│  state machine: home → LevelExecution | CustomCodeMode          │
│  theme toggle (sun/moon), language toggle (FR/EN) in header     │
└──────────────────────────┬──────────────────────────────────────┘
                           │
         ┌─────────────────┼────────────────────┐
         ▼                 ▼                     ▼
  LevelSelector      LevelExecution      CustomCodeMode
  (6 levels grid)    (simple engine,     (full parser pipeline,
                     step-through)        code editor, debug)
         │                 │                     │
         └─────────────────┴─────────────────────┘
                           │
              ┌────────────┴────────────┐
              ▼                         ▼
        AlgorithmPanel              MemoryPanel
        (CodeLine with               (variable cards,
         syntax highlight)            constant badges)
```

---

## File-by-File

### Config & Root

| File | Notes |
|------|-------|
| `package.json` | Next.js 16, React 19, Tailwind v4, 30+ Radix UI primitives, shadcn/ui new-york |
| `next.config.mjs` | `typescript.ignoreBuildErrors: true`, `images.unoptimized: true` |
| `postcss.config.mjs` | `@tailwindcss/postcss` (Tailwind v4 PostCSS plugin) |
| `components.json` | shadcn/ui config: new-york, RSC, neutral base |
| `tsconfig.json` | `strict: true`, `jsx: "react-jsx"`, `@/*` → `./*` |

### App Layer

| File | Size | Purpose |
|------|------|---------|
| `app/layout.tsx` | ~30 lines | Root layout. Wraps in `<Providers>`, sets `data-theme="dark"`, Geist fonts, `<html lang="fr">` |
| `app/providers.tsx` | 14 lines | Composes `ThemeProvider` → `I18nProvider` |
| `app/globals.css` | ~200 lines | `@theme inline` with dark-default CSS vars, `[data-theme="light"]` overrides, syntax highlight classes, animations (`fadeSlideUp`, `pulseGlow`), custom scrollbar, glass dialog styles |
| `app/page.tsx` | ~150 lines | Three-mode state machine. Header with mode tabs, theme toggle (sun/moon SVGs), language toggle (FR/EN). Manages `unlockedLevels` set. Renders `LevelSelector`, `LevelExecution`, or `CustomCodeMode` |

### Core Library

| File | Size | Purpose |
|------|------|---------|
| `lib/utils.ts` | ~5 lines | `cn()` — `clsx` + `tailwind-merge` |
| `lib/theme.tsx` | 40 lines | `ThemeProvider` + `useTheme()`. Reads/writes `data-theme` on `<html>`, persists to `localStorage` |
| `lib/i18n.tsx` | 173 lines | `I18nProvider` + `useI18n()`. FR/EN dictionaries (~85 keys each), persists to `localStorage` |
| `lib/highlight.ts` | 165 lines | Shared syntax tokenizer. `highlightLine()` → `Segment[]`, `segmentToClassName()`, `segmentToCssClass()`. Handles keywords, types, strings, numbers, comments, operators, assign, booleans, constants, variables |
| `lib/codeTokenizer.ts` | ~460 lines | Lexer for French algorithmic pseudocode. 35+ token types including `Fonction`/`FinFonction`/`Retourner`, multi-word keywords (`tant que`, `fin si`, `allant de`), special handling for `jusqu'à` |
| `lib/codeParser.ts` | ~700 lines | Recursive-descent parser. Outputs `ParsedLine[]` with types: `algorithm`, `variable`, `constant`, `begin`, `end`, `input`, `output`, `assignment`, `if`, `else`, `endif`, `while`, `endwhile`, `repeat`, `until`, `for`, `endfor`, `function`, `endfunction`, `return`, `call`, `error`. Tracks function definitions and stack structures (if/while/repeat/for). Returns `ParseResult` with `functions[]` |
| `lib/codeAnalyzer.ts` | 150 lines | Semantic analysis. Checks variables/constants are defined before use, immutable constants, numeric type safety. `validateExpression()` for runtime checks. Extracts variables from expressions (strips string literals) |
| `lib/codeExecutor.ts` | ~720 lines | Execution engine. Maintains `ExecutionState` with `memory`, `outputs`, `callStack` (for subroutines), `history` (debug snapshots), `forInitialized`, `stepCount` (MAX_STEPS=10000). Handles array element assignment, function calls with stack frames, input validation against declared types, array bounds checking. `jumpToStep()` for debug timeline navigation |
| `lib/algorithms.ts` | ~300 lines | 6 predefined levels with `AlgorithmLine[]` format. `executeAlgorithmLine()` for step-through memory updates. `getNextLineIndex()` for control flow (if, for, while). `isMarker()` to skip non-executable lines (Fin Si, Fin Pour, etc.). `evalCondition()` for runtime condition evaluation |

### Components

| File | Purpose |
|------|---------|
| `components/LevelSelector.tsx` | Home screen. Grid of 6 level cards + custom mode card. Locked levels shown dimmed with "(Verrouillé)" badge |
| `components/LevelExecution.tsx` | Level runner. Two phases: input form → step execution with `AlgorithmPanel`, `MemoryPanel`, output panel, `ControlButtons`. Uses `getNextLineIndex()` for dynamic control flow. Tracks `outputs[]` for Écrire display |
| `components/CustomCodeMode.tsx` | ~530 lines. Full custom editor. Two modes: editing (CodeEditor + syntax guide + Analyze/Execute buttons) and execution (read-only code + step controls + MemoryPanel + debug timeline + export/import buttons). Analyzer errors shown in red alert. Debug history panel shows step snapshots with jump-to-step |
| `components/AlgorithmPanel.tsx` | Displays pseudocode via `CodeLine[]`. Highlights active line with `bg-primary/15 border-l-2 border-primary`, dims future lines with `opacity-40` |
| `components/CodeLine.tsx` | Syntax-colored line component. Uses `highlightLine()` from shared tokenizer. Renders `<span>` segments with Tailwind syntax classes (`.syntax-keyword`, `.syntax-type`, etc.) |
| `components/CodeEditor.tsx` | Textarea with line number gutter, current-line highlight, error overlay. Uses shared `highlightLine()` for transparent overlay coloring. Dark-themed (`bg-editor-bg`) |
| `components/MemoryPanel.tsx` | Variable state grid. Color-coded cards: emerald (numeric), amber (string), purple (array), blue (constant). Shows value with type badge |
| `components/InputForm.tsx` | Dynamic form built from `algorithm.inputFields`. Validates numeric/non-numeric input per field type. "Démarrer" button |
| `components/ControlButtons.tsx` | "Suivant" (Next), "Réinitialiser" (Reset), "Retour" (Back). Disables Next when `canNext` is false, shows "Terminé" when finished |
| `components/theme-provider.tsx` | Legacy `next-themes` wrapper (shadcn/ui default). Not actively used — `lib/theme.tsx` is the active theme system |

### UI Primitives (`components/ui/`)

60+ shadcn/ui components built on Radix UI primitives using `cva` + `cn()`. Groups:

| Group | Components |
|-------|-----------|
| Navigation | breadcrumb, menubar, navigation-menu, pagination, tabs |
| Overlay | alert-dialog, dialog, drawer, hover-card, popover, sheet, tooltip |
| Input | checkbox, input, input-otp, input-group, radio-group, select, slider, switch, textarea |
| Feedback | alert, badge, progress, skeleton, sonner, spinner, toast, toaster |
| Layout | accordion, card, carousel, collapsible, resizable, scroll-area, separator, sidebar (20+ sub) |
| Data | calendar, chart, command, context-menu, dropdown-menu, table |
| Misc | aspect-ratio, avatar, button, button-group, empty, field, form, item, kbd, label, toggle, toggle-group, use-mobile, use-toast |

### Hooks

| File | Notes |
|------|-------|
| `hooks/use-toast.ts` | Toast system (external store, reducer, TOAST_LIMIT=1). Duplicated in `components/ui/` |
| `hooks/use-mobile.ts` | Viewport < 768px via `matchMedia`. Duplicated in `components/ui/` |

### Spec Docs

| File | Content |
|------|---------|
| `PSEUDOCODE_PARSER.txt` | 280-line parser design spec (French) |
| `PSEUDOCODE_VALIDATOR.txt` | 312-line validator design spec |
| `PSEUDOCODE_EXECUTOR.txt` | 513-line executor design spec |

### Other

`styles/globals.css` — stale duplicate of `app/globals.css` (v0 artifact).

---

## Pseudocode Language Support

### Declarations
`Algorithme nom`, `Variable nom: Type`, `Constant nom: Type = valeur`,
`Tableau[taille] BaseType`, multi-line declaration blocks (newlines skip).

### Control Flow
`Si cond Alors ... Sinon ... Fin Si`, `Pour var Allant de début A fin FAIRE ...
Fin Pour`, `Tant que cond FAIRE ... Fin Tant que`, `Répéter ... Jusqu'à cond`.

### I/O
`Lire(var)`, `Écrire(expr)`.

### Subroutines
`Fonction nom(params): type ... Retourner expr ... FinFonction`.
Call stack with frame save/restore, return value capture via `var ← fonction(args)`.

### Types
`Entier`, `Réel`, `Chaîne`, `Booléen`, `Tableau[N] BaseType`.

### Operators
`+`, `-`, `×`, `/`, `%`, `←` (assign), `=` (compare), `!=`, `<`, `>`, `<=`, `>=`,
`Et` (and), `Ou` (or), `Non` (not).

### Constants
Built-in: `PI`, `e`. User-defined via `Constant`.

---

## Features Checklist

| Feature | Status | Notes |
|---------|--------|-------|
| 6 levels with control flow | Done | Level4 (For), Level5 (If), Level6 (While) |
| Custom code editor | Done | Full parser/executor pipeline |
| Syntax highlighting | Done | Shared tokenizer in `lib/highlight.ts`, `CodeLine` component |
| Dark/light theme toggle | Done | `data-theme` attribute, persisted |
| French/English i18n | Done | 85+ keys each, toggle in header |
| Export/import `.algo` | Done | JSON format with metadata, download + file picker |
| Debug history / jump | Done | StepSnapshot, timeline panel, `jumpToStep()` |
| Subroutines | Done | Fonction/Retourner/FinFonction with call stack |
| Array element assignment | Done | `notes[N] ← val` parsing and execution |
| String literal isolation | Done | Variable extraction strips quoted strings |
| Multi-line declarations | Done | Newlines skipped after Variable/Constant keywords |
| Step limit (10000) | Done | Prevents infinite loops |
| Input validation | Done | Type checking against declared types |
| Array bounds checking | Done | Runtime check via `checkArrayBounds()` |
| Memory visualization | Done | Color-coded cards, constant badges |
| Output display | Done | `outputs[]` array rendered in execution views |

---

## Key Design Decisions

- **Two execution paths**: Predefined levels use `AlgorithmLine[]` + `executeAlgorithmLine()` (simple string matching). Custom code uses full tokenizer → parser → executor pipeline. Levels 4-6 augment the simple path with `getNextLineIndex()` for control flow.
- **Theme via `data-theme`**: Not Tailwind `dark:` variant. CSS vars switch via attribute selector specificity, set by `lib/theme.tsx`.
- **i18n via React context**: No external library. `FR`/`EN` dictionaries with `useI18n()` hook.
- **Expression evaluation**: `Function('"use strict"; return (expr)')()` — safer than `eval()`, acceptable for client-only educational tool.
- **TS errors ignored at build**: `typescript.ignoreBuildErrors: true` in config.
- **`styles/globals.css`**: Stale duplicate of `app/globals.css` (v0 boilerplate artifact).
- **`hooks/` duplication**: `use-toast` and `use-mobile` duplicated in `components/ui/` (shadcn/ui convention).
