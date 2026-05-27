# ToneBox Pedal Blueprint Media Design

Date: 2026-05-27

## Context

ToneBox already has a working rentable catalog slice with list cards, filters, detail pages, React Query requests, and the Hono catalog API. The current pedal visual is a simple generated placeholder. It communicates the object category, but it does not feel like real gear and weakens trust for a rental marketplace.

The product direction is to use real inventory photography when available, and a high-quality engineering blueprint fallback when photos are missing. The first blueprint template will use the Boss RV-6 compact pedal as the reference model. The BOSS official RV-6 page lists the RV-6 as a compact reverb pedal with pedal switch, E.LEVEL, TONE, TIME, and MODE controls; INPUT/OUTPUT, EXP, and DC 9V connectors; and a 73 mm x 129 mm x 59 mm body. The blueprint should abstract those product facts into ToneBox's own generated visual language rather than hotlinking or copying official imagery.

## Decision

Implement a data-driven SVG blueprint media system as the first production version.

- Catalog cards show a static 45-degree blueprint thumbnail when no usable real image is available.
- Detail pages show the same template as an interactive blueprint scene with constrained horizontal drag.
- Real inventory images remain the preferred rental trust asset.
- Blueprint visuals are fallback or structure-explanation assets, not replacements for actual condition photography.
- The first model-specific template is `boss-rv-6`; unmatched pedals fall back to a generic compact pedal template.

This intentionally avoids a Three.js or pure fragment-shader implementation for the first version. SVG keeps the component lightweight, testable, and easier to align with HTML callout controls.

## Visual Language

The selected style is an industrial design blueprint:

- pale technical grid background;
- 45-degree top-down pedal body projection;
- measured outline and dashed construction lines;
- clean teal blueprint strokes with subtle active highlights;
- recognizable Boss compact proportions, including top control plate, lower pedal switch area, side jacks, and body depth;
- no direct use of official product imagery in production assets.

The card thumbnail should be dense enough to feel designed, but not text-heavy. It should prioritize the silhouette, knobs, side depth, footswitch area, and a few construction marks.

The detail blueprint can show more information: labels, callouts, anchor circles, and the active explanation panel.

## Interaction

The detail blueprint starts in a 45-degree top-down view. Dragging left or right changes yaw only, with a small bounded range around the default angle. Pitch remains fixed so the user never loses the readable product view.

Knob explanations use a rotating focus model:

- the active knob callout changes every 3 seconds by default;
- the rotation sequence for RV-6 is E.LEVEL, TONE, TIME, MODE;
- the active knob, anchor circle, fold line, and explanation button are highlighted together;
- inactive knob callouts stay visually present but subdued enough not to clutter the drawing;
- hovering, focusing, or tapping a knob anchor, callout line, or explanation button immediately switches to that callout and pauses the rotation;
- leaving the interactive region resumes the 3-second rotation;
- on touch devices, tap replaces hover;
- with reduced-motion preferences, auto-rotation is disabled and manual hover/focus/tap still works.

Each interactive callout starts with a visible highlight circle at its anchor point. The circle is both a visual affordance and a generous pointer target so users can discover and hover the explanation.

In addition to the rotating knob callouts, keep two or three stable structure callouts on the detail view. Good first candidates are:

- stereo input/output jacks;
- pedal switch / lower treadle area;
- EXP or DC 9V connection.

These constant callouts preserve product structure context while the knob explanation rotates.

Stable structure callouts are interactive and have anchor circles too, but they are not part of the 3-second knob rotation. Hovering, focusing, or tapping a stable structure callout highlights that structure and pauses the knob rotation while the pointer or focus remains inside the callout region.

All callout anchor positions must be derived from template anchors after the current yaw projection. The fold lines and anchor circles should follow the pedal geometry during drag instead of staying fixed as decorative screen overlays.

## Component Architecture

Introduce a small media layer around the current `PedalVisual` responsibility:

- `PedalMedia`
  - Public media entry point for cards and detail pages.
  - Chooses real image or blueprint fallback.
  - Accepts a density/variant prop for `thumbnail` and `detail`.
- `PedalBlueprint`
  - Renders the generated SVG pedal scene from template data.
  - Supports static thumbnail mode and interactive detail mode.
  - Owns yaw state only in detail mode.
- `PedalBlueprintCallouts`
  - Renders callout anchor circles, fold lines, and explanation buttons.
  - Owns active callout state, hover/focus/tap switching, pause/resume, and timer behavior.
- `pedal-blueprint-templates.ts`
  - Stores the `boss-rv-6` template and generic compact fallback.
  - Defines body proportions, control anchors, structural anchors, labels, and default callout order.
- `pedal-visual-config.ts`
  - Converts backend pedal data into a safe visual template choice.
  - Uses `visualConfig` when present and valid, otherwise derives a template from brand/model.

The existing `PedalCard` and `PedalDetailPage` should only need targeted replacement of `PedalVisual` with the new media entry point.

## Data Flow

No backend schema change is required for the first version.

Use the existing `Pedal` fields:

- `imageUrl`: when present, render the real image first.
- `imageAlt`: alt text for real images.
- `assetSource`: retained for future licensing and source disclosure.
- `brand` and `model`: used to match `Boss` + `RV-6` to the `boss-rv-6` template.
- `visualConfig`: safe optional overrides, such as template key, base color, or knob count.

Fallback behavior:

- image URL present and loads: show real image;
- image URL present but fails: switch to blueprint fallback;
- no image URL: show blueprint fallback;
- matched Boss RV-6: use model-specific template;
- unknown model: use generic compact template;
- malformed `visualConfig`: ignore invalid values and continue with safe defaults.

## Responsive Behavior

Catalog thumbnails keep a fixed aspect ratio and stable height so cards do not shift during image load or fallback.

Desktop detail layout gives the blueprint enough horizontal room for left and right callouts. The interactive region should make the pedal body readable first; labels and explanation buttons must not cover the core silhouette.

Mobile detail layout must not depend on hover. Anchor circles and explanation buttons remain tappable, and callouts should collapse inward or stack so text does not overflow or obscure the pedal body.

The drag range and callout positions need to remain bounded at all breakpoints.

## Accessibility

- Real images use `imageAlt`.
- Generated blueprint SVGs expose a concise accessible label based on brand and model.
- Explanation buttons are keyboard focusable.
- Focus switches the active callout in the same way hover does.
- The active callout state is visible without relying only on color.
- Auto-rotation respects reduced-motion preferences.
- Touch targets for anchor circles and explanation buttons are large enough for mobile use.

## Tests

Unit tests:

- `Boss` + `RV-6` selects the `boss-rv-6` blueprint template.
- Unknown brand/model selects the generic compact fallback.
- Invalid `visualConfig` values are ignored safely.

Component tests:

- `imageUrl` renders a real image before the blueprint.
- image load error falls back to the blueprint.
- thumbnail mode renders a static blueprint without timers.
- detail mode renders knob callouts, stable structure callouts, and visible anchor circles.
- fake timers advance the active knob callout every 3 seconds.
- hover/focus/tap changes the active callout and pauses rotation.
- reduced-motion preference disables auto-rotation.

Browser verification after implementation:

- catalog thumbnails are nonblank and stable;
- detail blueprint is nonblank and framed correctly;
- drag changes yaw without breaking callout positions;
- hover/tap switches explanations;
- mobile viewport does not overflow or cover the pedal body with labels.

## Out Of Scope

- Hotlinking official BOSS product images as production assets.
- Building a full 3D model with Three.js.
- Recreating the coderx pure fragment-shader/SDF approach in this first version.
- Adding backend tables for asset licensing.
- Supporting every BOSS compact model in the first pass.
- Upload flows for renters.

## Open Follow-Ups

- Add explicit backend fields for `blueprintTemplate`, callout metadata, asset source URL, and license notes.
- Add more model templates after RV-6, such as DS-1 and DD-8.
- Decide whether detail pages eventually expose real photo and blueprint through a segmented media switch when both are available.
