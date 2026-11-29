---
name: PhumiReader
description: A calm, friendly reading room for Khmer and English comics and web novels.
colors:
  rice-paddy-green: "#00dc64"
  rice-paddy-green-hover: "#00c85a"
  paddy-shade: "#04210f"
  village-ink: "#047a3a"
  sprout-wash: "#e8fbf0"
  sprout-border: "#bbf0d0"
  selected-mist: "#f6fef9"
  page-white: "#ffffff"
  night-ink: "#09090b"
  soft-ink: "#3f3f46"
  quiet-zinc: "#6b6b74"
  mist-zinc: "#f4f4f5"
  hairline: "#e4e4e7"
  reading-room-black: "#09090b"
  reading-room-panel: "#18181b"
  reading-room-border: "#27272a"
  reading-room-text: "#fafafa"
  reading-room-quiet: "#a1a1aa"
  coin-gold: "#fbbf24"
  coin-brown: "#78350f"
  fast-pass-amber: "#b45309"
  fast-pass-wash: "#fffbeb"
  up-blush: "#fee2e2"
  up-red: "#b91c1c"
  alarm-red: "#dc2626"
  sepia-page: "#f6efe2"
  sepia-ink: "#3b2f22"
typography:
  display:
    fontFamily: "Inter, Kantumruy Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "48px"
    fontWeight: 700
    lineHeight: "52px"
    letterSpacing: "-0.03em"
  series-title:
    fontFamily: "Inter, Kantumruy Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: "46px"
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Inter, Kantumruy Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: "42px"
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Inter, Kantumruy Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: "30px"
    letterSpacing: "-0.02em"
  title-sm:
    fontFamily: "Inter, Kantumruy Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: "26px"
    letterSpacing: "-0.01em"
  card-title:
    fontFamily: "Inter, Kantumruy Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: "20px"
  lead:
    fontFamily: "Inter, Kantumruy Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "26px"
  body:
    fontFamily: "Inter, Kantumruy Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  label:
    fontFamily: "Inter, Kantumruy Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: "18px"
  caption:
    fontFamily: "Inter, Kantumruy Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
  eyebrow:
    fontFamily: "Inter, Kantumruy Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: "16px"
    letterSpacing: "0.06em"
  novel:
    fontFamily: "Noto Serif, Kantumruy Pro, Georgia, serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.85
rounded:
  badge: "6px"
  control: "8px"
  base: "10px"
  card: "12px"
  dialog: "14px"
  hero-phone: "16px"
  hero: "20px"
  full: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "14": "56px"
components:
  button-brand:
    backgroundColor: "{colors.rice-paddy-green}"
    textColor: "{colors.paddy-shade}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "36px"
  button-brand-hover:
    backgroundColor: "{colors.rice-paddy-green-hover}"
    textColor: "{colors.paddy-shade}"
  button-brand-lg:
    backgroundColor: "{colors.rice-paddy-green}"
    textColor: "{colors.paddy-shade}"
    rounded: "{rounded.base}"
    padding: "0 22px"
    height: "44px"
  button-default:
    backgroundColor: "{colors.night-ink}"
    textColor: "{colors.page-white}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "36px"
  button-outline:
    backgroundColor: "{colors.page-white}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "36px"
  button-secondary:
    backgroundColor: "{colors.mist-zinc}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "36px"
  input:
    backgroundColor: "{colors.page-white}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.control}"
    padding: "4px 12px"
    height: "36px"
  badge-brand:
    backgroundColor: "{colors.sprout-wash}"
    textColor: "{colors.village-ink}"
    rounded: "{rounded.badge}"
    padding: "0 8px"
    height: "22px"
  badge-new:
    backgroundColor: "{colors.rice-paddy-green}"
    textColor: "{colors.paddy-shade}"
    rounded: "{rounded.badge}"
    padding: "0 8px"
    height: "22px"
  badge-up:
    backgroundColor: "{colors.up-blush}"
    textColor: "{colors.up-red}"
    rounded: "{rounded.badge}"
    padding: "0 8px"
    height: "22px"
  badge-warn:
    backgroundColor: "{colors.fast-pass-wash}"
    textColor: "{colors.fast-pass-amber}"
    rounded: "{rounded.badge}"
    padding: "0 8px"
    height: "22px"
  card:
    backgroundColor: "{colors.page-white}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.card}"
    padding: "16px"
  series-cover:
    backgroundColor: "{colors.mist-zinc}"
    rounded: "{rounded.base}"
  option-card-selected:
    backgroundColor: "{colors.selected-mist}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.card}"
  dialog:
    backgroundColor: "{colors.page-white}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.dialog}"
    padding: "24px"
    width: "440px"
  reader-bar:
    backgroundColor: "{colors.reading-room-panel}"
    textColor: "{colors.reading-room-text}"
---

# Design System: PhumiReader

## Overview

**Creative North Star: "The Village Reading Room"**

ភូមិ means village, and the system is built like a village reading room: a calm, familiar, shared place where
the room itself steps back and the stories do the talking. Covers and comic panels bring the colour; the chrome
around them is crisp zinc greys on white, with one green that marks where to go next. The room is friendly and
local rather than corporate: Khmer sits beside English as an equal, and small playful moments (a card that tilts
under your finger, an icon that animates on hover) make it feel lived-in without getting in the way.

Density is moderate and precise. Tight Inter headings, 14 px body and a 4 px spacing rhythm keep browsing pages
crisp; the reading surfaces go the other way, giving the story the full width and the dark. The comic reader and
heroes sit on fixed dark surfaces in both themes, because the reading room is where people spend long nights.

The one confirmed anti-reference: PhumiReader must never look like a copy of Webtoon or Tapas. Its identity comes
from its own green, its own Khmer-first type and its village warmth, not from the global apps' layouts.

**Key Characteristics:**
- Zinc neutrals on white (or near-black in dark mode); Rice Paddy Green is the single accent.
- Dark text on green, always. White text never sits on the brand green.
- Khmer and English share one font stack; Khmer gets more line height and no tracking or uppercase.
- Flat surfaces with 1 px hairlines; shadows only for things that float.
- Gentle, confident corners: 8 px controls, 12 px cards, 14 px dialogs, 20 px heroes.
- Fixed dark "reading room" surfaces for the comic reader and heroes in both themes.
- Small, purposeful motion that always respects reduced motion.

## Colors

A quiet zinc room lit by one green, with gold for coins and amber and red reserved for status.

### Primary
- **Rice Paddy Green** (#00dc64): the fresh green of young rice. Fills the one main action on a screen (Continue,
  Unlock, Subscribe, Pay), the NEW badge, progress fills and selected rings. Hover deepens to #00c85a; on dark it
  lightens to #33e583.
- **Paddy Shade** (#04210f): the text and icon colour on top of Rice Paddy Green. Never swap it for white.
- **Village Ink** (#047a3a): green text and links on white (#4ade80 on dark), the "Reader" half of the wordmark,
  eyebrows and brand badges. It exists because the bright green fails contrast as text.
- **Sprout Wash** (#e8fbf0) with **Sprout Border** (#bbf0d0): tinted backgrounds for brand badges, alerts and
  "Unlocked" states. **Selected Mist** (#f6fef9) fills a selected option card under a 1 px green ring.

### Secondary
- **Coin Gold** (#fbbf24) with **Coin Brown** (#78350f): the coin icon and coin chip only. Gold means money and
  nothing else.

### Tertiary
- **Fast Pass Amber** (#b45309 on #fffbeb, 4.8:1): Fast Pass prices, "In review", "Covers it" and warnings.
- **UP Red** (#b91c1c on #fee2e2): the new-episode UP badge, "Changes requested" and failed states.
- **Alarm Red** (#dc2626): destructive buttons, field errors and the notification count dot (#ef4444).

### Neutral
- **Page White** (#ffffff) and **Night Ink** (#09090b): page background and main text; they swap in dark mode.
- **Soft Ink** (#3f3f46): body text one step below the main text.
- **Quiet Zinc** (#6b6b74): muted text, tuned to reach 4.5:1 on Mist Zinc (plain zinc-500 does not).
- **Mist Zinc** (#f4f4f5): muted panels, secondary buttons, cover placeholders, pill tab tracks.
- **Hairline** (#e4e4e7): every border, divider and input stroke.
- **Reading Room Black** (#09090b, #000000 in dark mode), **Panel** (#18181b), **Border** (#27272a), **Text**
  (#fafafa) and **Quiet** (#a1a1aa): the fixed dark surfaces of the comic reader, reader bars and heroes.
- **Sepia Page** (#f6efe2) with **Sepia Ink** (#3b2f22): the novel reader's sepia theme, next to light and dark.

### Named Rules
**The Dark-On-Green Rule.** Text and icons on Rice Paddy Green are always Paddy Shade (#04210f). White on the
brand green is never allowed.

**The One Green Light Rule.** Each screen has one main action in filled green. Everything else uses dark, outline,
secondary or ghost buttons, so the green always points to the next step.

**The One Meaning Per Colour Rule.** Status colours never mix: green = done/owned/new, amber = Fast Pass or
waiting, red = UP or a problem, grey = draft/read, dark = scheduled. Gold is only for coins.

**The Village Ink Rule.** Green text on a light background uses Village Ink (#047a3a), never the bright brand
green.

## Typography

**Display Font:** Inter (with Kantumruy Pro for Khmer, then ui-sans-serif, system-ui)
**Body Font:** Inter (with Kantumruy Pro for Khmer)
**Novel Font:** Noto Serif (optional serif in the novel reader; Kantumruy Pro when the story is Khmer)

**Character:** Crisp, modern Inter with tight negative tracking on headings gives the browse pages their
precision; Kantumruy Pro carries Khmer with the same weight and rhythm, so a Khmer page feels native, not
translated. In Khmer (`html:lang(km)`) Kantumruy Pro leads the stack.

### Hierarchy
- **Display** (700, 48/52 px, phone 30/34, -0.03em): hero banner titles.
- **Series Title** (700, 40/46 px, phone 26/30, -0.03em): the title on a series page.
- **Headline** (700, 36/42 px, phone 26/32, -0.025em): page H1.
- **Title** (600, 24/30 px, phone 20/26, -0.02em): section headings.
- **Title Small** (600, 18/26 px, -0.01em): H3, dialog titles; H4 is 600 at 15/22 px.
- **Card Title** (600, 14/20 px): series and novel card titles.
- **Lead** (400, 16/26 px, muted): intro lines under headings.
- **Body** (400, 14/20 px): default UI text.
- **Label** (500, 13/18 px) and **Caption** (500, 12/16 px): meta lines, badges, helper text.
- **Eyebrow** (600, 12/16 px, 0.06em, uppercase, Village Ink): small section labels in English.
- **Novel** (400, 18 px by default, adjustable 14–24, line height 1.85 or 1.6 with wide spacing off): novel text,
  in a column at most 720 px wide.

### Named Rules
**The Khmer Breathing Rule.** In Khmer, headings use line height 1.45 and body text 1.6, letter-spacing is 0 and
eyebrows are never uppercase. Khmer strings run longer, so buttons never get fixed widths.

**The Steady Numbers Rule.** Numbers that change (coins, counts, timers, prices) use `tabular-nums`.

## Layout

- **Container:** max 1280 px, 32 px side padding (16 px on phones).
- **Breakpoints:** phone layout below 768 px; tablet (768–1023 px) keeps the desktop layout with fewer columns;
  desktop at 1024 px and up. Design targets are 390, 768 and 1440 px, with no horizontal scroll from 320 to
  1920 px.
- **Spacing rhythm:** 4, 8, 12, 16, 20, 24, 32, 40, 56 px. Home sections are 56 px apart.
- **Card grids:** 6 columns desktop, 4 tablet, 3 phone, with 20 / 16 / 12 px gaps. Phone shelves can scroll
  sideways inside their row.
- **Header:** sticky, 64 px (56 px on phone), white at 92% with a 10 px blur and a bottom hairline. Right-side
  actions in order: search, language pill, coin chip, bell, avatar. At ≤420 px the gaps shrink to 4 px.
- **Phone tab bar:** sticky at the bottom with Home, Search, Library, Coins and Me; 20 px icons, 11 px labels.
- **Readers:** the comic strip is at most 800 px wide on Reading Room Black; novel text is at most 720 px.
- **Tap targets:** 36 px minimum for desktop controls, 44 px for primary actions.

## Elevation & Depth

Flat with hairlines. Surfaces sit flat at rest and separate by a 1 px Hairline border; cards, inputs and outline
buttons add only a whisper of shadow. Real shadows are kept for things that float above the page: menus, toasts,
dialogs and the command search. In dark mode the same three shadows get deeper so they still read on black.

### Shadow Vocabulary
- **Whisper** (`box-shadow: 0 1px 2px rgba(9, 9, 11, 0.05)`): cards, inputs, outline buttons at rest.
- **Float** (`box-shadow: 0 4px 12px rgba(9, 9, 11, 0.08)`): dropdown menus, popovers, toasts.
- **Lift** (`box-shadow: 0 16px 48px rgba(9, 9, 11, 0.16)`): dialogs and the ⌘K command search.

### Named Rules
**The Flat-By-Default Rule.** Borders do the separating; a shadow larger than Whisper means "this floats above
the page". Never stack shadows on cards inside cards.

## Shapes

Soft and sure: every corner is gently rounded, and the radius grows with the size of the surface. Badges 6 px,
buttons and inputs 8 px (large buttons 10 px), covers 10 px, cards 12 px, dialogs 14 px, hero banners 20 px
(16 px on phones). Chips, avatars, switches, the language pill and the resume chip are fully round. Covers are
always 3:4 and cropped to fill. Borders are 1 px Hairline; selected cards add a 1 px green ring rather than a
thicker border; queue rows mark selection with a 3 px left bar; comment replies indent 44 px with a 2 px left
line.

## Components

### Buttons
Soft and sure: quiet by default, with the green saved for the one action that matters.
- **Shape:** gently rounded (8 px); large buttons 10 px.
- **Brand (main action):** Rice Paddy Green with Paddy Shade text, weight 600. Hover #00c85a.
- **Default:** Night Ink with white text (swaps in dark mode). Hover at 90% opacity.
- **Outline / Secondary / Ghost:** white with Hairline border and Whisper shadow; Mist Zinc fill; transparent.
  All hover to Mist Zinc (or Hairline for secondary).
- **Link:** Village Ink, underlined with a 4 px offset.
- **Destructive:** Alarm Red with white text.
- **Sizes:** small 32 px (13 px text), default 36 px, large 44 px (15 px text), icon 36 / 32 px.
- **Focus:** 2 px ring (#00a650 light, #00dc64 dark) with a 2 px gap in the page colour. Loading shows a
  spinner and disables the button. Colour transitions run 150 ms.

### Chips
- **Style:** fully round genre chips; unselected is outline or Mist Zinc, selected is a dark fill.
- **Badges:** 22 px tall, 6 px radius, 8 px padding, 12 px semibold text, 14 px icons. Variants follow the One
  Meaning Per Colour Rule; the dark badge on covers is Night Ink at 72% opacity.

### Cards / Containers
- **Corner Style:** 12 px (covers 10 px).
- **Background:** Page White (#111113 in dark mode).
- **Shadow Strategy:** Hairline border plus Whisper shadow; border goes to #d4d4d8 on hover.
- **Internal Padding:** 16–24 px.
- **Option cards** (coin packs, payment methods, report reasons): selected = green border, 1 px green ring and
  Selected Mist fill.

### Inputs / Fields
- **Style:** 36 px tall, 8 px radius, Hairline stroke, white fill, Whisper shadow, 12 px side padding.
- **Focus:** border turns green and gets the 2 px focus ring.
- **Error / Disabled:** red border and red ring with the message in red under the field (`aria-invalid`);
  disabled fills Mist Zinc at 60% opacity.
- **OTP:** 48×56 px slots (44×52 on phone).

### Navigation
- **Header:** sticky, translucent white with blur; nav links are ghost buttons that turn Mist Zinc on hover and
  dark when active. The language pill (32 px, round) shows the *other* language.
- **Tabs:** pill style on a Mist Zinc track with a white active tab; the series page uses underline tabs.
- **Phone:** bottom tab bar replaces the desktop nav. Creator pages add a grey band with underline tabs; admin uses
  a dark top bar and a 240 px side menu with counts.

### Series Card (signature)
The face of the reading room. A 3:4 cover with 10 px corners on a Mist Zinc placeholder, top-left badges (UP, NEW,
Novel), then a 14 px semibold title and 13 px muted lines ("creator · genre", likes). The cover zooms to 1.04 over
300 ms and the card tilts up to 5° on hover; both switch off for reduced motion.

### Reader surfaces (signature)
The comic reader is a dark room: a strip of panels at most 800 px wide on Reading Room Black, with Reading Room
Panel bars, a round resume chip ("You stopped at 40%") and a Fast Pass lock card (dark card over a blurred first
panel). The novel reader offers light, sepia and dark pages, an optional serif and adjustable size and spacing.

## Do's and Don'ts

### Do:
- **Do** put Paddy Shade (#04210f) text on every Rice Paddy Green surface.
- **Do** keep one filled green action per screen; use dark, outline or ghost buttons for the rest.
- **Do** use Village Ink (#047a3a, #4ade80 on dark) for green text and links.
- **Do** give Khmer text `lang="km"`, Kantumruy Pro, line height 1.45 (headings) / 1.6 (body) and no tracking.
- **Do** separate surfaces with 1 px Hairline borders and keep shadows for floating layers.
- **Do** keep the comic reader and heroes on the fixed dark surfaces in both themes.
- **Do** use `tabular-nums` for coins, counts, prices and timers.
- **Do** keep motion small (150 ms colour, 200 ms switches, 300 ms cover zoom) and turn it off for reduced motion.
- **Do** keep every placeholder such as [PRICE USD] and [KHQR PLACEHOLDER] visible until real values exist.

### Don't:
- **Don't** put white text on the brand green.
- **Don't** copy Webtoon's or Tapas's layouts, colours or signature screens; PhumiReader's look comes from its own
  green, its Khmer-first type and its village warmth.
- **Don't** use the bright green (#00dc64) as text on white; it fails contrast.
- **Don't** mix status colours: gold is only for coins, amber only for Fast Pass and waiting, red only for UP and
  problems.
- **Don't** uppercase or letter-space Khmer text, or give buttons fixed widths that clip longer Khmer labels.
- **Don't** add new hex values outside the tokens in `src/app/globals.css`.
- **Don't** use shadows larger than Whisper on cards, or nest cards inside cards.
