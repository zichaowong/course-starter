# Visual System Evidence

Read this reference when choosing tokens or adapting the source layout to another game.

## Evidence Map

| Rule | Source evidence |
| --- | --- |
| Base palette and typography | `source-game/src/index.css`, `:root` |
| Radial/linear background | `source-game/src/index.css`, `body` |
| Glass game shell | `.memory-game`, `.memory-mode-card`, `.memory-result__image-frame` |
| Asymmetric composition | `source-game/src/App.tsx` and `.memory-page` |
| Selection screen pattern | `source-game/docs/01-mode-selection.png` |
| Initial playfield and HUD | `02-12-card-game-start.png`, `05-16-card-game-start.png` |
| Progress and matched-state feedback | `03-12-card-in-progress.png`, `.memory-card.is-matched` |
| Result hierarchy | `04-12-card-result.png`, `06-16-card-result.png`, `.memory-result` |
| Ambient particle treatment | `source-game/src/StarParticleField.tsx` |
| Requirements and non-obvious iteration | `source-dialogue.md` |

## Core Tokens

| Role | Value | Use |
| --- | --- | --- |
| Deep background | `#02030a` | Outer background layer |
| Main background | `#05050c` | Page base |
| Soft surface | `#0a1020` | Image/card backing |
| Main text | `#f2f7ff` | Headings and primary values |
| Muted text | `#a8bbd2` | Explanations and labels |
| Cyan accent | `#66ddff` | Active state, primary emphasis |
| Blue accent | `#4f7dff` | Secondary glow and gradients |
| Soft blue | `#a9c7ff` | Secondary positive state |
| Violet accent | `#927dff` | Limited ambient variation |
| Panel | `rgb(12 21 39 / 76%)` | Glass shell base |
| Strong panel | `rgb(16 29 52 / 88%)` | Dense glass surface |
| Fine line | `rgb(122 196 255 / 18%)` | Borders and separators |
| Bright surface text | `#eaf8ff` | Numeric facts and active labels |

These values are a starting system, not a requirement to use all four accents at equal strength.

## Background

The source combines:

```css
background:
  radial-gradient(circle at 76% 14%, rgb(79 125 255 / 22%), transparent 31rem),
  radial-gradient(circle at 18% 80%, rgb(102 221 255 / 10%), transparent 34rem),
  linear-gradient(145deg, #02030a, #05050c 52%, #080d1a);
```

Use broad, diffuse light fields. Avoid a uniformly glowing purple or cyan page. Keep most of the canvas near-black so play objects and glass edges remain legible.

## Typography

- Body and controls:

  ```text
  "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif
  ```

- Display headings and compact numeric monuments:

  ```text
  Georgia, "Noto Serif SC", serif
  ```

- Eyebrows use small bold uppercase-style treatment with approximately `0.22em` tracking.
- Page or stage headline scaling in the source uses `clamp(2.5rem, 6vw, 4.75rem)`.
- Internal selection/result headings use `clamp(1.75rem, 3.5vw, 2.75rem)`.
- Body explanations use muted text with line height around `1.75–1.85`.

## Surface Recipe

The primary shell uses:

- a `145deg` translucent gradient;
- a `1px` cool line at low opacity;
- radius near `26px`;
- `backdrop-filter: blur(18px)`;
- a large dark shadow, a diffuse blue glow, and an inset top highlight.

The important hierarchy is:

1. background light field;
2. panel fill;
3. 1px edge;
4. text and values;
5. cyan glow only on the selected or active object.

Use tighter radii for nested objects: mode cards are around `19px`, result media around `14–18px`, and play tiles scale down to roughly `9–14px`.

## Composition

The source screen uses an asymmetric two-column composition:

- left narrative/mode context: approximately `21rem`;
- flexible play region;
- gap: `clamp(2.5rem, 6vw, 6rem)`;
- large glass game shell up to `83.2rem`;
- fixed left navigation rail reserved even when the extracted page removes the navigation buttons.

For this visual family, reuse the persistent brand rail and state-swapping game stage as a required relationship, not an optional menu-only layout. Read [composition-contract.md](composition-contract.md) for the implementation contract. Do not reuse the exact widths when the new game's primary controls require a different shape.

The playfield remains the dominant object. HUD facts sit above it in one compact row; secondary restart/navigation actions use small pill controls.

## Selection Pattern

From `01-mode-selection.png`:

- eyebrow, display question, and one explanatory paragraph;
- two large peer choices;
- each choice has a dominant numeral, a short noun, and one detail line;
- rules appear as a low-emphasis metadata row;
- decorative circles stay inside the mode cards and do not compete with labels.

Generalize the mode cards to the player's meaningful choice: difficulty, class, vehicle, board size, or scenario. The dominant number should become the dominant icon or identifier for non-numeric choices.

## HUD Pattern

From the initial play screenshots:

- four compact metrics: mode, completed amount, turn/move count, elapsed time;
- labels are small and muted;
- values are larger serif numerals;
- actions are compact dark pills aligned to the far side;
- the HUD lives inside the game shell but leaves most vertical room for play.

Adapt the facts to the game. Keep the shell and typography rhythm; do not force the same four labels.

## Playfield and Feedback

The memory board demonstrates a reusable state-feedback stack:

- default object: dark panel with cool border;
- focus: bright cyan outline;
- revealed/matched: brighter edge plus cyan outer glow;
- completion pulse: brief scale around `1.035`;
- mismatch: temporary reveal followed by a delayed reset.

For other games, express equivalent state changes with at least two channels: color/border plus elevation or motion. Do not rely only on a subtle hue shift.

The card-flip 3D transform, 4-column board, photo-slice backgrounds, and duplicate-target matching are specific to this game.

## Result Pattern

From `04-12-card-result.png` and `06-16-card-result.png`:

- result state appears top-left with eyebrow, large status, and one-sentence explanation;
- replay and mode-selection actions stay near that status block;
- earned media occupies a large framed stage below or beside the copy;
- image containers preserve the full asset with `contain`;
- the result's visual size communicates reward quality.

Reuse this hierarchy for levels, scores, unlocks, ranks, or chapters. The exact 100% / 80% / 50% dimensions are memory-game reward rules, not a universal game requirement.

## Ambient Particle Layer

The source particle layer demonstrates:

- a fixed, pointer-transparent canvas behind UI;
- `mix-blend-mode: screen`;
- device pixel ratio capped at `2`;
- count tiers from 231 to 462 points;
- subtle positive/negative drift;
- breathing brightness layering;
- pointer yaw up to roughly 45 degrees and pitch up to roughly 30 degrees;
- static rendering under `prefers-reduced-motion`.

Use one iconic silhouette at a time. A star, circuit loop, track, compass, or other motif can anchor the setting, but a dense multi-shape system is outside the reusable pattern.

The motif is prompt-selectable and game-specific. The mechanism is part of the default visual signature: choose one motif when the prompt does not name one, keep it near the brand rail, and omit it only when the user explicitly requests no ambient layer or a fully immersive presentation.

## Motion and Accessibility

- Hover transitions: around `180ms`.
- Control/medium transitions: around `420–480ms`.
- Success pulse: around `520ms`.
- Ambient pointer easing: `0.035` per frame in the source.
- Camera/emblem reveal: eased over roughly `1.5s`.

Always provide visible focus, readable contrast, and a reduced-motion branch. Do not copy the source's disabled tab ordering or blocked keyboard activation; those are implementation limitations, not visual requirements.

## Known Non-Reusable Items

- Navigation dot styling, 650ms page wheel lock, and section-index particle morphing.
- The desktop-only game-disabled notice at `900px`.
- Memory-game modes, scoring thresholds, round rules, card grid, and image-pairing behavior.
- Remote photo URLs and the specific content shown in screenshots.
- Web Audio melody, gains, and trigger timings.

## Not Yet Validated

The supplied evidence validates a desktop-first deduction/matching game with one playfield, one compact HUD, and a media reward. It does not yet prove this visual system for:

- touch-first HUDs or gesture-heavy controls;
- dense strategy dashboards with many simultaneous resources;
- 3D camera games;
- real-time combat with high-frequency feedback;
- long scrolling content within the playfield;
- localization expansion or narrow mobile layouts;
- high-contrast or screen-reader-first game presentation.

Run a new game task and screenshot review before treating those adaptations as established patterns.
