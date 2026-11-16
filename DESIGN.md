---
name: the fitting room
description: A mirror, not a directory. Blush paper, espresso ink, one figure that owns the screen.
colors:
  ink: "#33190f"
  ink-soft: "#6b4a3c"
  paper: "#f1e5db"
  paper-2: "#f6ebe3"
  rule: "rgb(51 25 15 / 0.16)"
typography:
  display:
    fontFamily: "Instrument Serif, Times New Roman, serif"
    fontSize: "clamp(2.6rem, 11.5vw, 4.25rem)"
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Instrument Serif, Times New Roman, serif"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Instrument Serif, Times New Roman, serif"
    fontSize: "clamp(1.5rem, 6.6vw, 1.9rem)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Courier Prime, ui-monospace, monospace"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.375
  label:
    fontFamily: "Courier Prime, ui-monospace, monospace"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.375
rounded:
  sm: "10px"
  md: "12px"
  frame: "14px"
  menu: "20px"
  sheet: "28px"
  full: "9999px"
spacing:
  gutter: "16px"
  gutter-wide: "24px"
  row: "14px"
  header: "64px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.full}"
    height: "52px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    height: "52px"
  button-icon:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    size: "44px"
  tabs:
    backgroundColor: "rgb(51 25 15 / 0.06)"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    height: "36px"
  tabs-selected:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "6px 14px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.full}"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "44px"
  photo-frame:
    backgroundColor: "{colors.paper-2}"
    rounded: "{rounded.frame}"
  sheet:
    backgroundColor: "{colors.paper-2}"
    rounded: "{rounded.sheet}"
---

# Design System: the fitting room

## Overview

**Creative North Star: "The Mirror on Blush Paper"**

The screen is a mirror, not a directory. One full-height figure stands centred on warm blush paper with a faint grain, and everything else (the store list, favourites, looks) lives in a translucent paper sheet that slides up beneath it. The figure resizes with the sheet; when a Look is being made, a slow light sweep passes over it and the Look resolves in place.

Two voices carry all text: a condensed high-contrast serif for names and headlines, and a typewriter mono for facts. Colour is almost monochrome, espresso ink on blush paper, so the clothes in the photographs are the only saturated thing on screen. Light theme only. The world is owner-pinned from `docs/reference/mobile-reference.jpeg`.

**Key Characteristics:**
- Blush paper ground with an SVG noise grain; espresso ink for text, rules, icons and the primary action.
- Serif for what things are called, mono for what is true about them.
- One translucent sheet with a real shadow; one floating shadow for photos and ink buttons.
- Round, thumb-sized controls; line icons at one stroke weight.
- Photographs are the only colour.

## Colors

A two-tone palette: espresso ink on blush paper, with a softer ink for secondary facts and a translucent ink hairline.

### Primary
- **Espresso Ink** (`ink`): all primary text, line icons, the header rule, focus outline, selection highlight, and the filled pill buttons (Continue with Google, Save or share, the round Another look button).

### Neutral
- **Blush Paper** (`paper`): the page ground (with grain), full-screen dialogs, the selected tab pill, input fields, thumbnail placeholders. Also the browser theme colour and app icon ground.
- **Lighter Paper** (`paper-2`): raised surfaces: the sheet (at 80% with backdrop blur), the account menu (90%), the Look viewer's info panel, photo frame placeholder.
- **Faded Ink** (`ink-soft`): mono facts under names (distance, Vibe Tags, dates, notes), empty-state notes, placeholder initials.
- **Hairline** (`rule`): row dividers in lists, chip and input outlines, underline decoration on text links, the desktop sheet's left border.

### Named Rules
**The Clothes Are the Colour Rule.** No hue enters the UI beyond ink and paper. Store photos and Looks carry all the colour; chrome never competes with them. One exception, by owner request (2026-11-10; blue changed to a warm red in the 2026-11-13 Figma review): **Ready Red** (`ready`, `#e04d4f`), used only as the small dot that marks a finished Look not yet opened: on its Store row, in the toast, before "Past Looks" on the tab, and before the Store name on its Look tile (2026-11-16). Opening the Look clears its dots.

**The Shared Backdrop Rule.** Every Look is painted on a plain `#F7EDE4` backdrop (`LOOK_BACKDROP` in `lib/domain.ts`, asked for in the Look prompt), so Looks sit on the same blush as the paper while staying true to colour in their frame.

**The Ink Wash Rule.** Tints are ink at low alpha, never a new grey: hover wash `ink/5`, tab track `ink/6%`, dashed body guide `ink/35`, outlines `ink/30` resting and full ink on hover.

## Typography

**Display Font:** Instrument Serif (with Times New Roman, serif), weight 400 only.
**Body Font:** Courier Prime (with ui-monospace, monospace), weights 400 and 700.

**Character:** A tall fashion-magazine serif paired with a typewriter: the serif names things, the typewriter files the facts like a shop tag.

### Hierarchy
- **Display** (400, clamp 2.6 to 4.25rem, 0.95): the one headline: "Try Bali stores on you." on sign-in (over a 2 s cross-fade loop of the placeholder model in three Bali store styles, at her exact height and position, `components/try-on-loop.tsx`), "Click the store to try on." on the Mirror before a Base Photo. Balanced wrap.
- **Headline** (400, 30px, 1): the wordmark, Mirror captions, dialog titles (Your Base Photo), the Look viewer's Store name (32px).
- **Title** (400, clamp 1.5 to 1.9rem, 1.02): Store names in list rows. Smaller serif steps reuse the same face: empty-state titles 28px, menu items 22px, Look tile names 17px.
- **Body** (400, 14px, snug): Area lines, explanatory copy. Button labels are 14 to 15px bold.
- **Label** (400, 12.5px, snug, in `ink-soft`): Vibe Tags joined with " • ", chips, notes; dates drop to 11.5px.

### Named Rules
**The Name and Fact Rule.** Anything that is a name (wordmark, Store, headline, menu item) is serif. Anything that is a fact (Area, distance, tags, counts, dates, instructions) is mono. Never set facts in the serif or names in the mono.

**The Tight Serif Rule.** Serif always runs at line-height 1 or less with negative tracking (-0.02em, -0.03em at display size).

## Layout

Mobile-first, one screen. A 64px header (wordmark, pin + Area select, round Base Photo button) sits over an ink hairline inset 16px from each edge. Below it the Mirror fills the space above the sheet; the sheet snaps between peek (112px), half (60% of viewport) and full, on a spring (stiffness 380, damping 28). It moves under the finger from its top bar or from the list: a swipe up on the list raises the sheet first and scrolls the list once it is full; a swipe down scrolls the list to the top first, then lowers the sheet, all in one gesture, like an iOS sheet. Side gutters are 16px in the sheet and 24px around the Mirror. List rows are a three-column grid: 3:2 thumbnail (about 28% width, min 88px, cropped near the top, object-position 50% 10%, so faces stay in frame), text, and the heart at right thumb reach; under the text, right-aligned, the Look status (spinner while making, Ready Red dot when done) and an outlined "Try Style" pill. Rows are separated by hairlines with 14px vertical padding. On a Try-on Ready Store the whole row is one button: the first tap makes a Look, later taps show her newest Look from that Store.

At 1024px and up the layout becomes two panes: Mirror left, a static sheet `min(460px, 40vw)` on the right with a hairline left border and no shadow or rounding. Gutters widen to 24px in the panel and 32px in the header. Safe-area insets pad every bottom edge.

## Elevation & Depth

Hybrid: the paper is flat, with two named shadows, both tinted with ink rather than black, plus backdrop blur on translucent paper.

### Shadow Vocabulary
- **Sheet** (`box-shadow: 0 -1px 0 rgb(255 255 255 / 0.7) inset, 0 -18px 48px -12px rgb(51 25 15 / 0.22)`): only the mobile sheet; a bright top lip and a soft upward shadow onto the Mirror.
- **Float** (`box-shadow: 0 10px 30px -8px rgb(51 25 15 / 0.28), 0 2px 6px rgb(51 25 15 / 0.08)`): photo frames, the account menu, filled ink buttons, the floating close button.

### Named Rules
**The Warm Shadow Rule.** Shadows are always ink-tinted (`rgb(51 25 15 / a)`), never neutral black.

**The True Colour Rule.** A Base Photo or Look is always shown true to colour inside the photo frame card (14px radius, float shadow, `paper-2` behind). Only the static placeholder model is blended onto the paper with `mix-blend-multiply`. Blending a Look onto the blush paper tints skin and turns white garments paper-coloured, so it was reverted.

## Shapes

Soft and round. Controls are full pills or circles (44px icon buttons, 52px round action, 40px header avatar ringed in `ink/40`). Photos have gently rounded corners: 10px for thumbnails and Look tiles, 14px for the Mirror and viewer frame, 8px for Outfit piece thumbnails. Panels round more: 20px for the account menu, 28px for the sheet's top corners. The sheet handle is a white 44 x 5px pill. Line icons sit on a 24px grid at 1.5 stroke with round caps and joins; the pin and filled heart are the only solid shapes. The app icon is an ink arch (a mirror) on a paper rounded square.

## Components

### Buttons
- **Shape:** full pill (9999px) or circle.
- **Primary:** ink fill, paper text, bold 15px mono, 52px tall, float shadow; presses to 0.98 scale on the expo ease (`cubic-bezier(0.16, 1, 0.3, 1)`, 200ms).
- **Secondary:** transparent with an `ink/30` outline that goes full ink on hover.
- **Icon:** 44px transparent circle, `ink/5` wash on hover; disabled at 40% opacity.
- **Text link:** mono 12.5 to 13px in `ink-soft`, underlined with the hairline colour at 4px offset.

### Chips
- **Style:** pill, hairline outline, 12.5px mono, 6px x 14px.
- **State:** selected fills with ink and turns text paper. Unused since the Looks store filter was removed (2026-11-13).

### Tabs
A segmented pill track (`ink/6%`, 4px padding) with three 36px tabs. The selected tab is a paper pill with a faint ink shadow that slides between tabs on a spring, and its label turns bold. Tabs share the width equally; one whose label needs more room (an 8px Ready Red dot before "Past Looks" plus a two-digit count on a 360px phone) widens to fit and the others give way.

### Cards / Containers
- **Photo frame:** 14px radius, float shadow, `paper-2` placeholder, sized to the image's own aspect ratio inside any box. Becomes a button when it opens something.
- **Sheet:** `paper-2` at 80%, backdrop blur and saturate, 28px top corners, sheet shadow, drag handle.
- **Menu:** `paper-2` at 80% with a light 2px blur (the Mirror shows faintly through), 20px radius, float shadow, springs in from the top right; a 13px mono email over 26px serif rows (48px pitch) with an `ink/5` hover.
- **Area menu:** solid `paper-2` card, 14px radius, float shadow, 220px wide under the header's right edge; 44px mono rows (14px) with an `ink/5` hover.

### Inputs / Fields
- **Style:** 44px, 12px radius, hairline outline, paper fill, 13px mono, placeholder in `ink-soft` at 70%.
- **Focus:** the outline turns full ink; global `:focus-visible` is a 2px ink outline at 3px offset.

### Navigation
The header is the only navigation: serif wordmark, a 1px ink divider, the pin + Area button (mono label with a chevron that flips) opening the Area menu, and the round Base Photo avatar that opens the account menu. The wordmark is a button back to the start.

### The Mirror
The signature component. It holds the placeholder model (blended) or the Base Photo (framed), and its height tracks the sheet, fading out as the sheet nears full. While a Look is made, or the next Look's image is still loading, the photo on screen stays put: it desaturates slightly, **breathes** (opacity 1 to 0.55 and back over 1.6s, showing the paper card, never the Base Photo behind a Look) and the **Sweep** passes over it: a 105deg band of warm white at 55% sliding across on a 2.4s expo loop. A first Look then fades in from a 14px blur over 1.1s; later Looks cross-fade over the last one in 0.45s, only once their image has loaded. The Looks either side are preloaded. Captions below put a 30px serif title over a mono note, with four quiet 44px round buttons on the note's line at the right: delete (armed by a first tap: ink fill, paper icon, note "tap to delete", for 4s), share, refresh (another Look from the same Store; it spins, disabled, while a Look is made) and the heart, all on a 7% ink fill. The photo's left and right halves step to her older and newer Look across all Stores, with no indicator drawn. A Store row making a Look holds an `ink/6` tint with the Sweep running through it, a 28px spinner under the heart and "Trying it on you…". A failed Look reads "Failed, try again." with an ink "Try again" pill. Looks are made in the background: when one finishes, an ink toast pill drops in under the header ("Your <Store> look is ready.", with a Ready Red dot) and opens the Look when tapped. A Look she watches arrive in the Mirror gets no toast and no dot; if the full sheet covers the Mirror on a phone, it gets both.

## Do's and Don'ts

### Do:
- **Do** keep every surface on `paper` or `paper-2`; use ink at low alpha for any tint.
- **Do** set names in Instrument Serif and facts in Courier Prime.
- **Do** show every Base Photo and Look inside the photo frame card, true to colour.
- **Do** keep tap targets at 44px or more and the main actions at the right thumb edge.
- **Do** use the expo ease and springs for motion, and honour reduced motion (the app wraps in `MotionConfig reducedMotion="user"` and the stylesheet clamps animation duration).

### Don't:
- **Don't** add a dark theme or any hue beyond ink and paper.
- **Don't** blend a Look or Base Photo onto the paper; only the placeholder model uses multiply.
- **Don't** use neutral black shadows or more shadows than sheet and float.
- **Don't** replace the Mirror with a product grid or a map with pins.
- **Don't** mix icon families or stroke weights; new icons join the 24px, 1.5-stroke set in `components/icons.tsx`.
