# AI rules — UI review

For reviewing a rendered screen or flow. Baseline: `AI-RULES.md` and `PROJECT.md` cover anything not stated here.

## Evidence first

- Name what you looked at: screen, route, viewport size, light/dark, and whether it was a real build or a static mock.
- If it was not rendered at real size, say **not viewed** and review only what you can actually verify. Code alone is not a visual review.
- Do not claim a state works because the code implies it. Trigger it, or mark it unverified, and name the states you could not reach rather than implying they pass.

## Hierarchy

- Where the screen has a task, its primary action should be obvious in under five seconds. A browse or feed surface may have none; then the rows and filters carry the hierarchy instead.
- Does the layout answer "what is this, what can I do, what happens next" without instructions?
- Real content at real lengths: first-load data, the longest title, an item with no image, and zero / one / many. Placeholder text and happy-path data hide the failures.
- Density is intentional; accidental crowding, inconsistent alignment, and mixed spacing scales are defects.

## States

Check each that applies: loading, empty, error, disabled, partial, long text, many items, no permission, offline, slow network.

- Empty states say what to do next, not just "nothing here".
- Errors say what failed and what the person can do; they do not expose internals.
- Empty and error copy must match how data is actually stored and synced, and say what happens next. Do not claim "saved locally" on a screen that syncs, or the reverse; a status like "not saved" must name what it means and what to do.
- One empty message, once. A canvas hint repeating the heading above it is noise, not guidance.
- Disabled controls explain why, or they are not disabled.
- Nothing jumps, collapses, or overlaps when content arrives or grows.

## Interaction

- Every control is reachable and operable by keyboard, in a sensible order, with visible focus (2 px ring, offset).
- Check the focus ring in each mode you review. A ring that vanishes against a dark surface is a defect, not a nuance.
- Targets at least 24×24 px (WCAG 2.5.8), and 44×44 for primary actions and touch controls; a dense toolbar may sit at 40 px with clear spacing. Inline text links are exempt from the box but need 24 px of separation. Nothing depends on hover alone.
- Drag, swipe, or gesture-only actions have a keyboard or button equivalent.
- Destructive actions confirm, or are undoable.
- Forms: labels tied to inputs, errors next to the field, no lost input on failure.

## Visual

- Colours, spacing, radii, type and shadows come from the project's tokens, not one-off values.
- Text clears 4.5:1; large text and meaningful boundaries at least 3:1. Measure with computed styles or the product's own audit, not by eye. Check both modes if both exist.
- A card with no artwork must render a deliberate type tile, not a blank frame, a broken image, or an icon standing in for the work.
- Nothing clips, squashes, upscales, or scrolls sideways at 360–390 px or at 1280+.
- Images keep their aspect ratio and are sharp at their rendered size.
- Type scale and weights are consistent with the rest of the product; no invented sizes.

## Motion

- Purposeful and short (roughly 150–250 ms), with a clear start and end state.
- Respects `prefers-reduced-motion`; no essential information conveyed by animation alone.
- Nothing loops, flashes, or animates perpetually without a reason and a way to stop.

## Report

- Defects first, each with: screen, viewport, what is wrong, why it costs the user, and the smallest fix.
- Attach the screenshot or measurement when you have one; state when you do not.
- Separate blocking defects from polish. "I would have designed it differently" is not a defect unless it breaks the task.
- List what you did not check (other viewports, other mode, keyboard path, real data).
- Do not restyle what already works; propose, do not sweep.

## Boundaries

- Reviewing is not authorisation to edit. Do not change the UI unless asked.
- Confirm before publishing screenshots that contain personal data, secrets, or private content.
- Stay inside the requested screen and flow; unrelated redesigns are out of scope.
