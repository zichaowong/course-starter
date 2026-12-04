---
name: game-ui
description: Design polished dark-tech browser-game interfaces with a persistent brand rail, state-swapping game stage, animated particle emblem, compact HUDs, and result flows; use for game UI direction or implementation, not game engines, gameplay physics, or generic non-game websites.
metadata:
  short-description: Design reusable dark-tech browser-game UI
---

# Dark-Tech Game UI

Create a cohesive browser-game interface rather than a generic dashboard with game controls attached. Preserve the game's own primary interaction and derive the UI hierarchy, motion, and feedback from it.

## Material Basis

Read [references/visual-system.md](references/visual-system.md) before making substantial visual decisions. It contains the measured color, typography, surface, layout, motion, screenshot, and source-code evidence from this project.

Read [references/composition-contract.md](references/composition-contract.md) before defining the page structure or implementing game states. It defines the required relationship between the persistent brand rail, ambient emblem, and state-swapping game stage.

Use the source only as evidence:

- `source-dialogue.md` records requirements and iteration decisions.
- `source-game/src/index.css` defines the visual system.
- `source-game/src/App.tsx` shows composition and responsive behavior.
- `source-game/src/MemoryGame.tsx` shows selection, HUD, interaction, and result-state patterns.
- `source-game/src/StarParticleField.tsx` shows the default ambient particle mechanism.
- `source-game/docs/*.png` shows the rendered states.

Do not modify these inputs when using the Skill.

## Workflow

1. Define a persistent shell before implementing menu, play, or result states:
   - a brand rail containing eyebrow, game title, concise context, and one ambient emblem;
   - a game stage containing the menu, play, and result state slots.
2. Treat the brand rail as persistent chrome. State changes swap only the content inside the game stage; do not hide the title or ambient layer when play starts.
3. Establish the background before component detail:
   - near-black blue base;
   - sparse radial cyan and blue light fields;
   - one particle-based emblem whose motif comes from the prompt or game metaphor;
   - strong negative space around the playfield.
4. Define a restrained role hierarchy:
   - eyebrow label;
   - large serif display heading;
   - muted explanatory copy;
   - compact metadata;
   - pill actions.
5. Build the game stage as the strongest visual object. Use one framed stage inside the shell, while keeping cards, pieces, lanes, or actors individually readable.
6. Add feedback through border, glow, elevation, and short state motion. Reserve strong cyan emphasis for the active or best state.
7. Verify the persistent rail and stage across menu, play, transition, completion, error, reduced-motion, and narrow-window states with screenshots.

## Reusable Visual Direction

Use these as defaults unless the game already has a stronger art direction:

- Dark blue-black background with cyan primary light, blue secondary light, and limited violet accents.
- Glass panels using translucent blue-black fills, thin cool borders, inset top highlights, deep shadows, and moderate blur.
- Display headings in a serif face; body copy and controls in a clean Chinese sans-serif.
- One bright accent per local region. Avoid making every label and border equally luminous.
- Compact HUD facts and dark translucent pill buttons rather than opaque control bars.
- Selection surfaces that use a dominant numeral or icon plus short supporting detail.
- Result surfaces that lead with state, score, and a large piece of earned media or reward.
- A persistent brand rail and game stage remain in a stable spatial relationship across all states.
- One particle-based ambient emblem uses breathing brightness and restrained pointer rotation or parallax. Its motif may change per game, but the mechanism is part of the visual signature.
- HUD limits apply only to live game overlays; they do not imply removing the persistent title rail or ambient emblem.

See [references/visual-system.md](references/visual-system.md) for exact tokens and component recipes.

## Game-Specific Boundaries

Do not copy the following from the memory game into unrelated games:

- 12-card or 16-card modes.
- A 4-column card board or the mobile 3-column variant.
- Photo slicing, duplicated slices, matching rules, or card-flip animation.
- Round/time scoring thresholds.
- Excellent/good/poor image enlargement.
- Five-point-star card backs or the specific star background motif.
- The navigation placeholder dimensions and the desktop-only unsupported-mobile notice.

Generalize them only as abstract patterns:

- mode cards become a reusable selection-state pattern;
- the four HUD facts become a compact status-strip pattern;
- the result panel becomes a reusable completion-screen hierarchy;
- the star is one possible motif; the reusable rule is one prompt-selected ambient particle emblem;
- the board shell becomes a high-contrast playfield surface.

## Adaptation Rules

- A board-game UI may use tiles; a racing game may use speed and lap telemetry; a puzzle game may use a move counter and objective preview. Keep the same visual grammar, not the same layout.
- Preserve the brand rail and game stage across state changes. On narrow screens, convert the split into a compact top brand band instead of silently removing it.
- Choose the ambient motif in this order:
  1. use the motif explicitly named by the prompt;
  2. otherwise infer one motif from the game's primary metaphor;
  3. otherwise use a simple neutral geometric motif.
  The motif is variable; breathing and pointer response are default behavior unless the user explicitly requests no ambient layer.
- Distinguish live HUD restrictions from branded chrome. A request such as “show only time, score, and lives while playing” limits dynamic HUD facts, not the persistent title rail.
- Keep reward media inside a bordered stage or result frame; do not let it become the page background without a reason.
- If mobile play is supported, redesign controls and density rather than forcing this project's desktop-only notice.
- Preserve keyboard interaction, visible focus, readable contrast, and reduced-motion behavior in new implementations. Do not copy the source game's `tabIndex={-1}` or blocked Enter/Space activation.
- Use the source screenshots to judge hierarchy and spacing, not to pixel-match an unrelated game.
- Verify short multilingual headings against their real containers. Do not rely on `ch` units for CJK width or allow a short title to create an orphaned final character.

## Verification

Check the result at desktop and narrow widths. Capture at least:

- first actionable screen;
- active play with partial progress;
- completion or reward screen;
- error or loading state when present;
- reduced-motion mode when motion is substantive.

Before accepting the result, verify:

- the title rail exists in all three primary states rather than only the menu;
- the game stage remains the dominant right-side region;
- one game-specific particle emblem is present near the brand rail;
- pointer movement changes the emblem's orientation or parallax;
- the emblem retains a static version under reduced motion;
- HUD-only requirements do not remove the brand rail;
- short titles do not wrap into orphaned characters or clip;
- a narrow layout uses a deliberate banner or stacked alternative.

Report concrete visual failures such as a missing state-persistent brand rail, missing ambient emblem interaction, playfield obstruction, low-contrast text, over-loud chrome, inconsistent state color, clipped reward media, or unreadable dense metrics.
