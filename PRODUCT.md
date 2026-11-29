# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Readers come first.** Readers in Cambodia who read webtoon-style comics and web novels in Khmer or English,
mostly on phones, often in long sessions at night. Their jobs: find something to read, keep up with series they
subscribe to, pick up where they stopped, and unlock episodes with coins when they don't want to wait.

Secondary audiences, using tool screens:
- **Creators** who publish series and episodes, manage them, and follow their earnings.
- **Admins (moderators)** who review series, handle reports and check payments.

## Product Purpose

PhumiReader (ភូមិReader; ភូមិ means "village") is a home for comics and web novels made for Cambodian readers.
Success means readers come back for new episodes, read comfortably in their own language, and can pay with the
methods they already use, while local creators find an audience and earn from it.

## Positioning

- **Khmer-first content:** comics and novels in Khmer by Cambodian creators, which global apps don't offer.
- **Local payments:** coins bought with KHQR or ABA Pay (card as a fallback), priced in KHR and USD. No foreign card
  is needed.
- **Local creators earn:** creators are paid through coins and Fast Pass unlocks.
- **Comics and novels together:** webtoons and web novels on one site, in one library.

## Operating Context

- Reading: vertical-scroll comic reader and a novel reader with reading position saved ("You stopped at N%"),
  subscriptions, library (Subscribed / Recently read / Unlocked), notifications, rankings, genres, search.
- Money: coin packs, Fast Pass (unlock an episode early for 5 coins), receipts, first purchase doubles coins.
- Community: comments per episode, report and block on any page.
- Creating: creator dashboard, create series, upload episode, manage series, earnings, public creator profile,
  "Become a creator" page.
- Moderation: admin area for series review, reports and payments.

## Capabilities and Constraints

- Two languages, chosen per user: `en` (default) and `km`. Every visible string exists in both.
- Next.js frontend with two build modes: demo (local demo data and browser storage) and real (Spring Boot API in
  `backend/`, being added page by page). Both must keep working.
- Payments are simulated in the frontend. Real card fields are never built; provider forms and QR codes stay as
  placeholders until the real integration exists.
- Policy pages are draft templates that must carry a "have a lawyer review" warning.
- Undecided: final prices in USD/KHR, real payment provider integration, launch date.

## Brand Commitments

- Name: **PhumiReader** in English, **ភូមិReader** in Khmer. Never "Toonwave" or "PhumReader" in the UI.
- The existing design pack in `design/` (spec, foundations, screens, prototype) is the binding source for the
  current interface.

## Evidence on Hand

- Demo content only: `design/demo-data.json` (copied to `src/data/`), covers in `public/covers`, panels in
  `public/panels`.
- Khmer translation is a draft (`design/i18n/km-dictionary.json`, `docs/KHMER_REVIEW.md`) and needs native review
  before launch.
- No real reader counts, testimonials, press, creator earnings or prices exist yet. Do not invent them; prices stay
  `[PRICE USD]` / `[PRICE KHR]`.

## Product Principles

1. **Reading comes first.** The reader screens and the path back to the next episode beat every other surface.
2. **Khmer is a first language, not a translation.** Khmer text gets equal care in layout, type and copy.
3. **Built for the phones people actually have.** Low-end Android phones set the performance budget: light pages,
   fast first view, no heavy effects on the reading path.
4. **Comfortable at night.** Long reading sessions in the dark must stay calm and easy on the eyes.
5. **Money flows stay honest and local.** Coins, prices and unlocks are clear, use familiar local methods, and never
   pressure the reader.

## Accessibility & Inclusion

- Visible focus, keyboard access for every control, focus-trapped dialogs, alt text, `lang="km"` on Khmer text,
  contrast of at least 4.5:1.
- Responsive from 320 to 1920 px with no horizontal scrolling; checked at 390, 768 and 1440 px.
- Performance on low-end Android phones is an inclusion requirement, not an optimisation.
