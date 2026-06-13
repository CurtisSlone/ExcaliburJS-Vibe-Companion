# UI/UX principles — follow these when building frontend

The core, actionable design rules. **Apply these whenever you build or change UI** (Stage 7 and any
component work). They're industry canon (Nielsen's heuristics, WCAG, cognitive-load research), distilled into
rules for *this* stack (React + Tailwind) and wired to the components the companion ships. Sourced from the
*UI/UX Design Guide* (J. P. Henderson) + Nielsen Norman Group + W3C —

> Not a license to gold-plate. Ship the simple, correct version first; these keep it usable, not fancy.

## 1. The 10 usability heuristics (the spine)

1. **Show system status.** Every action gets timely feedback — loading, success, error. *Use
   a visible Spinner / Error / Empty state in the HUD or menu layer; disable a button while its action
   runs.*
2. **Match the real world.** Plain language, not jargon or error codes. Labels users recognize.
3. **User control & freedom.** Always offer an exit — Cancel, Back, Undo. Modals close on Escape and
   backdrop click. Destructive actions are reversible or confirmed.
4. **Consistency & standards.** Same thing looks/behaves the same everywhere. Reuse the shipped components;
   don't invent a third button style. Follow platform conventions.
5. **Prevent errors.** Stop problems before they happen: validate input at the boundary
  , constrain choices, sensible defaults, confirm the dangerous.
6. **Recognition over recall.** Show options; don't make users remember. Visible labels, not mystery icons.
7. **Flexibility.** Keyboard shortcuts/accelerators for power users, hidden from novices. Don't block either.
8. **Aesthetic & minimalist.** Every element competes for attention — remove anything irrelevant. White space
   is a feature. If it doesn't help the user act, cut it.
9. **Help users recover from errors.** Plain-language messages that say what went wrong *and* how to fix it —
   never a raw status code. (`ErrorState` + the form's field errors.)
10. **Help & docs.** Best if it needs none; when needed, make it findable and task-focused.

## 2. Reduce cognitive load (the #1 lever)

- **Simplify & streamline** — fewest steps; remove unnecessary fields/choices.
- **Progressive disclosure** — reveal detail only when needed; don't dump everything at once.
- **Prioritize** — the primary action is the most prominent thing on screen; de-emphasize the rest.
- **Information hierarchy** — headings, grouping, and order guide the eye to what matters.
- **Cut friction** — the usual culprits: cluttered UI, slow loads, long forms, unclear navigation, weak error
  messages, heavy onboarding. Hunt and remove these.

## 3. Accessibility (WCAG — not optional)

Aim for **POUR**:
- **Perceivable** — alt text on meaningful images; **color contrast ≥ 4.5:1** for body text; never rely on
  color alone to convey meaning; readable sizes.
- **Operable** — **everything works by keyboard**; visible focus states (don't remove the outline without
  replacing it); label icon-only buttons (`<span className="sr-only">` or the `VisuallyHidden` component).
- **Understandable** — plain language, predictable behavior, clear labels tied to inputs (`<label>`).
- **Robust** — **semantic HTML** (`<button>`, `<nav>`, `<main>`, `<label>`, `<dialog>`), ARIA only to fill
  gaps. A `<div onClick>` is not a button.

## 4. Visual hierarchy & typography (Tailwind specifics)

- **Hierarchy** — size/weight/color signal importance. One clear primary action per view (solid button);
  secondary actions are quieter (outline/ghost).
- **Type** — readable body size (`text-base`/16px+), comfortable line length (~`max-w-prose`), enough line
  height (`leading-relaxed`); limit to a couple of weights. Prioritize legibility over personality.
- **Spacing** — consistent scale (Tailwind's spacing); group related things (proximity), separate unrelated
  ones with white space. Align to a grid.
- **Restraint** — a small, consistent palette and type set beats variety. Consistency *is* the polish.

## 5. Affordances & feedback (make it obvious)

- Things that act look actionable (a button looks pressable; a link looks like a link). Don't make a clickable
  thing look like static text, or vice versa.
- Interactive elements have **hover / focus / active / disabled** states — Tailwind `hover:`/`focus:`/
  `disabled:`. A button that gives no feedback feels broken.
- Every state is designed: **loading, empty, error, and success** — not just the happy path. (That's exactly
  the loading/error/empty discipline; apply it.)

## 6. Guiding aphorisms

- **Conservation of complexity** — complexity can be moved but not erased; carry it for the user (in your
  code) rather than pushing it onto them (in the UI).
- **Pareto (80/20)** — 80% of use hits 20% of features. Make those obvious and fast; tuck the rest away.
- **Chesterton's fence** — before removing something that looks pointless, understand why it's there.

## Pre-flight UI checklist

Before calling a screen done:
- [ ] Primary action is obvious; secondary actions are quieter.
- [ ] Loading, empty, and error states all exist (not just success).
- [ ] Keyboard-operable; focus is visible; icon-only controls are labeled.
- [ ] Inputs are validated with clear, plain-language errors that say how to fix them.
- [ ] Text contrast passes ~4.5:1; nothing relies on color alone.
- [ ] No clutter — every element earns its place.
