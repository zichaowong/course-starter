# Composition Contract

Read this reference when implementing the Skill. The goal is to preserve the source interface's structural and motion signatures without copying the memory game's card mechanics or five-point-star motif.

## Shell Anatomy

Use this framework-agnostic structure, or its equivalent in the chosen framework:

```text
game-shell
|-- brand-rail                    persistent
|   |-- eyebrow
|   |-- game-title
|   |-- short-context
|   `-- ambient-emblem            persistent particle layer
`-- game-stage                    persistent frame
    `-- state-slot
        |-- menu-state
        |-- play-state
        `-- result-state
```

The exact DOM names are not required. The role and lifetime are.

## Persistence Rules

- Mount the brand rail and game stage as siblings for the lifetime of the game.
- Switch menu, play, and result by replacing or revealing content inside `state-slot`.
- Do not hide the brand rail when transitioning to play.
- Do not recreate the game stage when switching states.
- Keep the frame, ambient emblem, typography hierarchy, and background stable across state changes.
- On narrow screens, move the brand rail above the stage or compress it into a banner. Preserve title and emblem unless the user explicitly requests an immersive no-chrome mode.

## Brand Rail

The rail should contain:

- a short eyebrow or category label;
- the game title;
- one short explanatory or goal-related paragraph;
- one ambient emblem occupying the rail's visual field.

The title and emblem are not live HUD. A request to show only certain gameplay statistics does not authorize removing them.

## Ambient Emblem

The motif is selected from these sources, in order:

1. an explicit motif in the prompt;
2. the game's primary metaphor, such as radar, shield, track, waveform, compass, gear, constellation, or circuit;
3. a neutral geometric motif.

Do not automatically reuse the memory game's five-point star. Do reuse the following mechanism:

- particles sampled into one silhouette;
- fixed or rail-local canvas behind UI;
- `pointer-events: none`;
- screen/additive blend where it suits the background;
- device pixel ratio capped around `2`;
- slow drift and breathing brightness;
- restrained pointer yaw/pitch or parallax;
- static rendering under `prefers-reduced-motion`;
- animation-frame, resize, pointer, visibility, and media-query cleanup.

Avoid multiple competing background shapes. The emblem is a signature, not a particle showcase.

## Game Stage

The stage contains all state-specific UI:

- menu or mission information;
- live HUD;
- playfield;
- transition feedback;
- result summary and restart actions.

The stage remains the visual focus. Use one clear frame or glass shell and preserve generous negative space around transient gameplay objects.

## State Transition

Use this state model:

| State | Brand rail | Ambient emblem | Game stage |
| --- | --- | --- | --- |
| Menu | Persistent | Persistent | Start or mission content |
| Play | Persistent | Persistent | HUD and active playfield |
| Result | Persistent | Persistent | Result summary and restart |

If pause, settings, or error states exist, they also swap inside the stage.

## Responsive Behavior

- Desktop: brand rail and game stage can sit side by side.
- Medium width: reduce the rail width before hiding its content.
- Narrow width: place a compact brand band above the stage.
- Retain at least the title and emblem unless the user explicitly chooses to omit them.
- Re-test that the playfield still receives enough space after the rail collapses.

Do not reuse the source's exact `21rem` rail width or `83.2rem` stage width. Preserve the relationship and dominance instead.

## Text Fitting

- Treat title fitting as a general validation rule, not a distinct art-direction feature.
- Do not use `ch` units as a reliable width for CJK headings.
- Prefer `fit-content`, a measured container, responsive font sizing, or `text-wrap: balance`.
- Check short titles with 3–8 CJK characters and mixed CJK/Latin titles.
- Avoid orphaned final characters, clipping, and unexplained multi-line headings.

## Acceptance Checks

Capture the menu, play, and result states at the same desktop viewport.

Confirm:

- the brand rail remains visible in all three screenshots;
- the right-side stage remains the dominant region;
- one game-specific particle emblem is present;
- pointer movement visibly changes the emblem;
- reduced motion preserves a static emblem;
- HUD limits do not remove persistent chrome;
- restart actions exist only where the game requirements allow them;
- short-title wrapping is intentional;
- the narrow layout keeps an equivalent brand band.

Repeat the same checks in a second, mechanically different game to confirm that the Skill preserves the visual family without reproducing the memory board or star motif.
