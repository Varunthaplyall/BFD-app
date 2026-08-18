# Balaji Fancy Dress — UI/UX Design & Build Plan

**Status:** Draft for review · **Scope:** Storefront only (admin panel out of scope) ·
**Relates to:** `clothing-store-specs.md`, `CLAUDE.md`, existing design tokens in
`app/globals.css`, `components/ui/Button|Card|Badge.js`
**Precondition:** Original Phase 8 (launch prep — live Razorpay keys, legal pages, domain)
can run in parallel with this; it isn't blocked by it and isn't blocking it either.

---

## 0. Why this plan exists

The backend and business logic (buy / rent / custom-made, three-way fulfillment,
rental availability, coupons, reviews) are done. What's live today is functionally
complete but visually anonymous: Phase 16 shipped a design system that isn't applied,
the brand font falls back to Arial, half the filters are hard-coded off, there's no
mobile nav, and product pages show one image. It currently reads as "a working app,"
not "a costume shop." This plan closes that gap — not by adding more components, but
by giving the app an identity specific to *this* business (occasion-driven,
character-driven, rent-or-buy, India-first) instead of a generic Tailwind e‑commerce
template.

---

## 1. Design thesis

**Balaji Fancy Dress isn't a clothing brand, it's a costume shop.** People come here
because their kid needs to be a peacock for the school competition on Friday, or they
need a genie costume for a Diwali function, or they're renting a superhero suit for a
weekend. That's fundamentally different from Bewakoof/Souled Store's "everyday
streetwear you own forever" model, and the UI should say so:

- **Occasion and character are the primary way people think**, not "menswear /
  womenswear." Browse by *Diwali*, *Halloween*, *School Fancy Dress*, *Mythology*,
  *Superhero*, *Cosplay* — the way Souled Store organizes by fandom, not by garment type.
- **Buy vs. Rent vs. Custom is the single most important decision on the page**,
  every time — it needs its own persistent, unmissable UI treatment, not a buried
  radio button.
- **Trust around rental has to be designed, not assumed.** Deposits, return dates,
  and availability are new concepts for a first-time renter; the UI has to teach the
  model in about five seconds.
- **The tone is festive and a little cheeky** (closer to Bewakoof's pun-driven voice
  than Myntra's catalogue voice) — because dressing up is inherently fun, and generic
  e‑commerce seriousness works against that.

### Signature visual idea: "The Costume Pass"
One recurring motif carries the brand: product cards, the buy/rent/custom switcher,
and rental confirmations are all styled like a two-part **event pass** — a photo half
("the look") and a details half ("the pass"), split by a perforated/dashed tear-line,
with a small circular die-cut notch. It's not decorative — it reinforces "you're
booking an outfit for an event," which is literally what a rental is. This is the one
place the design spends its boldness; everything else stays disciplined around it.

---

## 2. Anti-generic checklist

This maps the app's actual known gaps to what "generic AI-vibe-coded" looks like, and
what replaces it. Treat this table as a PR review checklist for every UI phase below.

| Symptom today | Why it reads as generic | Replace with |
|---|---|---|
| Font falls back to Arial | No self-hosted display face; brand token exists but isn't wired to typography | `next/font` local pairing: condensed poster display + humanist body face (Section 3) |
| `bg-black rounded-full px-6 py-3` inlined per-page | Default Tailwind starter-kit look, no relationship to the brand | All interactive elements pull from `components/ui/*` only; no raw utility buttons in page files |
| Rent/occasion/gender/age filters hard-hidden | Looks like an unfinished buy-only store, hides the actual differentiator | Filters are first-class, occasion/character are primary IA (Section 4) |
| No mobile nav | Mobile users (majority of Indian e‑commerce traffic) have no wayfinding | Bottom tab bar + slide-over menu (Section 4) |
| No toasts | Actions (add to cart, wishlist, coupon apply) give no feedback | Toast system tied to the same voice/tone as the rest of copy (Section 11–12) |
| PDP shows one image | Can't evaluate a costume — fit, fabric, back view, kids modeling it | Gallery + video slot + zoom (Section 6) |
| Cream `#F4F1EA` + serif + terracotta `#D97757` | *Do not use this combination* — it's the single most recognizable "AI made this" signature right now | Palette in Section 3 deliberately avoids this pairing |
| Generic centered hero + gradient blob | Says nothing about costumes specifically | Hero is a "cast wall" of characters/occasions, not abstract shapes (Section 5) |

---

## 3. Visual identity system

### 3.1 Color tokens (extend `app/globals.css`, keep `--brand` as the anchor)

| Token | Hex | Name | Use |
|---|---|---|---|
| `--color-ink` | `#17151C` | Curtain | Nav, footer, headlines, high-contrast text (warm near-black, never pure `#000`) |
| `--color-brand` | `#6D28D9` | Velvet | Existing brand purple — links, secondary actions, focus rings, "Buy" mode |
| `--color-marigold` | `#F2A81D` | Marigold | Primary CTAs ("Reserve," "Add to Cart"), sale/occasion badges — used deliberately sparingly so it stays high-impact |
| `--color-stage-green` | `#1B8A5A` | Stage Green | Rental availability, deposit-refunded, order-confirmed states |
| `--color-confetti` | `#E24585` | Confetti | Wishlist heart, "limited stock," countdown badges — tertiary, rare |
| `--color-paper` | `#FAF8F4` | Paper | Content surface background — a *barely* warm off-white, not a cream field. Keep large surfaces close to white; save the warmer tone for festive/occasion banners only |

Discipline rule: any single screen uses Ink + Paper + one accent as its dominant
palette. Marigold and Confetti never appear together at the same weight — one is the
CTA color, the other is a rare highlight.

### 3.2 Typography (three roles, self-hosted via `next/font`)

- **Display — condensed poster face** (e.g. Bebas Neue / Anton). Used for H1/H2,
  section headers, the mode-switcher tabs, occasion banners. This is the "marquee
  signage" reference — a costume shop's headline face should feel like a stage
  marquee, not a SaaS dashboard.
- **Body — humanist grotesque** (e.g. Plus Jakarta Sans / General Sans). Paragraphs,
  nav labels, form fields, buttons. Chosen for clean rendering at small sizes on
  budget Android devices, which is most of the traffic.
- **Utility/mono — for numbers only** (e.g. Space Mono / JetBrains Mono). Prices,
  rental date ranges, deposit amounts, order numbers. Gives price and date data a
  "ticket stub" feel and visually separates *data* from *copy* at a glance.

Never let body copy fall back past the loaded stack — this is exactly the current
Arial bug; wire the font in `app/layout.js` via `next/font/google` (or local files if
self-hosting), assign to a CSS variable, and reference it from `tailwind.config`/`@theme`,
not per-component.

### 3.3 Layout & signature motif
- **The Costume Pass** (Section 1) is the one recurring structural device: a
  photo/details split with a dashed tear-line and a circular notch. Implement as a
  small set of `@layer components` utility classes in `globals.css` (consistent with
  how `--brand` already lives there) — e.g. `.pass-notch`, `.pass-tear` — so it stays
  reusable without breaking the "Tailwind utilities only" convention.
- Corners: soft-rounded (`rounded-xl`/`rounded-2xl`) on cards and imagery, sharp on
  data/table elements (order history, price breakdowns) — rounded = "the look,"
  sharp = "the paperwork." This distinction itself reinforces the buy/rent split.
- No numbered `01 / 02 / 03` step markers unless the content is an actual sequence
  (rental steps genuinely are one — see Section 6.2 — most other sections are not).

### 3.4 Photography & iconography
- Product photography must be **worn**, not flat-lay only — a costume's whole value
  proposition is "what do I look like in this." Flat-lay only is a Phase-8 launch
  blocker worth flagging to whoever's sourcing images.
- Kids' costumes: show the age range modeling it, not just adult models.
- Icons: a small custom line-icon set with slightly rounded terminals (mask,
  confetti, calendar-with-ribbon, price-tag-on-string) rather than a stock icon
  library used unmodified — five or six custom icons for recurring concepts (rent,
  deposit, custom-made, occasion, availability) go a long way for very little effort.

---

## 4. Information architecture & navigation

### 4.1 Primary IA: occasion/character first, fulfillment mode is a filter — not a section
Do **not** split the site into "Buy / Rent / Custom" top-level sections — most
products support more than one mode, and forcing a split duplicates browsing. Instead:

- **Top nav / mega menu:** Occasion (Diwali, Halloween, School Competition,
  Independence Day, Birthday, Cosplay) · Character (Superhero, Mythology, Animal,
  Historical, Profession, Fantasy) · Kids · Adults · Custom-Made
- **Buy / Rent / Custom is a persistent filter chip** at the top of every browse page
  and a mode switcher on every product — see Sections 5–6.
- Use the existing `Category.kind` (`category|character|occasion`) and `parent` ref
  directly to drive the mega menu tree — no new taxonomy needed.

### 4.2 Mobile navigation (currently missing — Phase-critical)
Bottom tab bar, 5 items: **Home · Browse · Search · Wishlist · Cart/Account**
(account collapses into the fifth tab when logged out). Category/occasion browsing
opens as a slide-over drawer from the "Browse" tab, not a separate page transition —
keeps filter state and back-navigation cheap.

### 4.3 Search
Prominent, sticky-on-scroll search bar with autosuggest against `characterType`,
`occasion[]`, and product name — e.g. typing "spider" suggests both the character tag
and matching products immediately, no full page reload.

### 4.4 Discovery feature (nice-to-have, later phase): Costume Finder
A short 3-question quiz (Occasion? Age group? Budget?) that lands on a pre-filtered
PLP. This directly serves the real user problem (an indecisive parent, night before a
competition) and is the kind of feature that makes the site feel built *for* this
business rather than templated.

---

## 5. Homepage blueprint

Section by section, each with its job stated (per the frontend-design principle that
structure should encode something true, not decorate):

1. **Hero — "cast wall," not abstract shapes.** A grid/carousel of actual costumes
   in character, tied to what's seasonally relevant (Diwali countdown in October,
   Halloween in September, exam-season school-competition push in January–February).
   Headline in the display face, one clear CTA ("Shop Diwali costumes").
2. **Fulfillment explainer strip** — three short blocks: Buy · Rent · Custom-Made,
   each with a one-line explanation and icon. This is the single highest-value piece
   of copy on the whole site for a first-time visitor, since rent/custom-made are
   unfamiliar patterns for costume shopping online.
3. **Shop by Occasion** — horizontally scrollable chips/cards pulling from
   `Category.kind = "occasion"`, ordered by proximity to the next real festival date.
4. **Trending characters** — pulls from `tags`/`badges` (e.g. "Trending") — a
   Costume-Pass card carousel.
5. **How rental works** — the one place a numbered sequence is legitimate (it's an
   actual process): 1) Pick your dates → 2) Reserve with a refundable deposit →
   3) Wear it → 4) Return it, deposit back. Reused verbatim on the PDP rental tab.
6. **Reviews / social proof** — real customer photos where available (kids in
   costumes at actual events read far better here than star ratings alone).
7. **Custom-made teaser** — for the made-to-order segment; links to the request flow
   (Section 8), framed as "don't see your character? we'll make it."
8. Footer: occasion sitemap, legal pages (ties to Original Phase 8 launch prep),
   store info, trust badges (COD if applicable, secure payment via Razorpay).

---

## 6. Category / browse page (PLP)

### 6.1 Filters (currently hidden — surface all of these)
- Fulfillment mode: **Buy / Rent / Custom available** (chip group, multi-select)
- Occasion, Character type, Gender, Age group (all currently modeled, currently hidden)
- Size, Price range, Material
- Sort: Relevance, Price, Newest, Rental price/day

Mobile: filters open as a bottom sheet, not a separate page — keep the grid visible
underneath (dimmed) so the result count updates live.

### 6.2 Product card — "the Costume Pass"
- Photo half: primary worn photo, badge chips overlaid top-left (`New`, `Trending`,
  `Only 2 left` — from the existing `badges[]` field)
- Tear-line
- Details half: name, **price shown dual when applicable** — "Buy ₹1,499 · Rent
  ₹299/day" — this dual-price display is the single most important piece of card
  copy in the whole app, since it's what makes this store different from a normal
  fashion PLP at a glance.
- Availability dot (Stage Green) if rental stock is open for common near-term dates.

---

## 7. Product detail page (PDP)

### 7.1 Gallery (currently one image — fix)
Thumbnail rail + main image, worn + flat + back view + (if available) a short video
loop. Pinch-to-zoom on mobile. This is a straightforward but high-value fix.

### 7.2 Mode switcher — the most important control on the page
Three tabs, styled in the display face, always visible above the fold: **Buy / Rent /
Custom-Made** (only the modes the product actually supports, from `fulfillment`
and `customAvailable`). Switching tabs swaps the entire details panel below it —
this needs its own state, not a shared "variant" concept, since rent and buy pull
from separate stock pools (`stock` vs `rentalStock`).

- **Buy tab:** price, size selector (against `stock`), included items, add to cart.
- **Rent tab:** price/day, **security deposit shown as its own line item, not folded
  into the price**, date-range picker driven by live `Rental` availability, a
  restated 4-step "how rental works," add to cart with dates attached.
- **Custom tab:** no price/cart — routes into the Custom-Made request flow
  (Section 8) instead of instant checkout, since it's quote-based.

### 7.3 Supporting content
- Size/age guide (against `ageGroup[]`)
- What's included (`includedItems[]`) — costumes are notoriously ambiguous about
  what ships (just the outfit? wig? props?) — make this unmissable, not a collapsed
  accordion buried at the bottom.
- Reviews with photos
- "Complete the look" — related accessory upsell
- Sticky mobile CTA bar (mode-aware: shows "Add to Cart" or "Reserve These Dates" or
  "Get a Custom Quote" depending on the active tab)

---

## 8. Cart & checkout (mixed fulfillment)

The cart can legitimately contain a *purchased* item, a *rented* item with dates
attached, and a *quote-pending* custom request simultaneously — this needs explicit
visual grouping, not one flat list:

- **Buying** section — ships normally.
- **Renting** section — each line shows dates + per-day price + deposit, with a
  combined "deposit (refundable)" line in the order summary so it's never mistaken
  for a non-refundable charge.
- **Custom requests** don't sit in the payable cart at all — they're a separate
  "Quotes pending" list with their own status, since price isn't finalized until the
  shop confirms it.
- Order summary breakdown: Subtotal · Rental deposits (refundable) · Coupon discount
  · Total — deposits called out on their own line through checkout and in the order
  confirmation/receipt.
- Payment: unchanged — `create-order` → Razorpay → `verify`, server remains source of
  truth for the final total.

---

## 9. Custom-made request flow

Not a normal add-to-cart. A short request form, not a wizard:
- Reference character/description + optional reference image upload
- Age group / size
- Event date (drives urgency messaging — "we need at least X days")
- Budget range (optional)
- Contact details

Submits to `CustomRequest`; confirmation state explains what happens next in plain
terms ("We'll message you a quote within 2 days") rather than a generic "Thank you."

---

## 10. Account, wishlist, reviews, orders

- Order history needs to visually distinguish order types: a *bought* item, a
  *rental* (with a status: Reserved → Out → Returned → Deposit refunded), and a
  *custom request* (with a status: Requested → Quoted → Confirmed → Delivered).
  Reuse the sharp-cornered "paperwork" treatment from Section 3.3 here.
- Wishlist: heart icon in Confetti pink, empty state written in-voice (Section 12),
  not "Your wishlist is empty."
- Reviews: writing a review should be easy to trigger post-delivery (from the order
  detail), photo upload encouraged.

---

## 11. Component/design-system additions

Existing: `Button`, `Card`, `Badge`. Audit against what this plan needs, and only
build what's missing:

| New component | Used in |
|---|---|
| `SegmentedControl` / `ModeTabs` | Buy/Rent/Custom switcher (PLP filter + PDP) |
| `Chip` | Filter chips, occasion/character tags, badges beyond current `Badge` |
| `DateRangePicker` | Rental date selection, availability-aware |
| `Drawer`/`BottomSheet` | Mobile filters, mobile nav menu |
| `Toast` | Cart/wishlist/coupon feedback (currently missing entirely) |
| `Gallery` | PDP image/video carousel with zoom |
| `Skeleton` | Loading states for PLP/PDP (avoid layout jump) |
| `StickyActionBar` | Mobile PDP CTA |
| `Callout`/`StatusPill` | Rental/custom-request status states |

Respect existing conventions while building these: plain JS/JSX, Tailwind utilities
(`@layer components` only for the Costume Pass motif and similarly small shared
patterns), mobile-responsive by default, `params`/`searchParams` awaited per Next 16,
route protection via `proxy.js`. Any component with internal data fetching must
inline the fetch chain in the effect per the `react-hooks/set-state-in-effect` rule —
no named `load()` helper.

Testing: these are `components/**`, so behavior-tested (not coverage-gated) — cover
the mode switcher, date picker availability logic, and cart mixed-fulfillment
grouping with real interaction tests, since those are the highest-risk UI logic in
the app.

---

## 12. Motion & micro-interactions

Spend motion deliberately, not everywhere (per design principle: excess animation is
itself a generic-AI tell):
- One orchestrated moment: the mode switcher transition (Buy → Rent → Custom) cross-
  fades/slides the details panel — this is the single place motion should feel
  "designed."
- Card hover (desktop only): subtle lift + the tear-line "peels" slightly — ties
  back to the signature motif rather than a generic scale-up.
- Toasts slide in from the bottom on mobile, top-right on desktop; auto-dismiss.
- Respect `prefers-reduced-motion` throughout.

---

## 13. Content & voice

Closer to Bewakoof's playful register than a catalogue tone, but grounded in what
the interface actually needs to say (per the writing guidance: words are design
material, not decoration):
- Buttons say exactly what happens: "Reserve These Dates," not "Submit." A CTA that
  says "Add to Cart" produces a toast that says "Added to cart" — same verb, every time.
- Empty/error states are an invitation, not an apology: an empty wishlist says
  something like "Nothing saved yet — start with an occasion" rather than a bare
  "No items." A sold-out rental date says which dates *are* available, not just "N/A."
- A little festival-forward personality is fine in hero copy and section headers
  (occasion banners, the fulfillment explainer) — keep transactional copy (cart,
  checkout, order status) plain and unambiguous. Playful in discovery, precise in
  the money and dates parts of the flow.

---

## 14. Accessibility & performance guardrails

- Contrast: Ink-on-Paper and White-on-Velvet both need checking against WCAG AA,
  especially Marigold-on-Paper for CTA text (may need a darker CTA text color even
  if the button fill is Marigold).
- Visible keyboard focus rings using the brand token, not a browser default outline.
- Cloudinary transforms for responsive image sizing (thumbnails vs. PDP gallery vs.
  hero) — the app already stores Cloudinary URLs; use transformation params rather
  than shipping full-size images to PLP cards.
- Budget-Android-first performance: avoid shipping the mono/display fonts as
  render-blocking; skeleton loaders over spinners for perceived speed.

---

## 15. Phased rollout

Original Phases 1–7 and new Phases 8–16 are done; Original Phase 8 (launch prep) is
pending. This plan is proposed as a **new phase set, starting at 17**, sequenced so
each phase is independently shippable and TDD-able:

| Phase | Scope |
|---|---|
| **17 — Design foundations** | Font wiring (`next/font`, kill the Arial fallback), extend color tokens in `globals.css`, build the Costume Pass CSS primitives, audit/finish `components/ui/*` against Section 11's list |
| **18 — Navigation & homepage** | Mega menu (occasion/character), mobile bottom nav + drawer, homepage sections from Section 5 |
| **19 — PLP & filters** | Surface all hidden filters, mobile filter sheet, Costume Pass product card, dual buy/rent pricing display |
| **20 — PDP & rental UX** | Gallery, mode switcher, date-range availability picker, deposit line-item clarity, included-items surfacing |
| **21 — Cart, checkout, custom-made flow** | Mixed-fulfillment cart grouping, deposit-aware order summary, custom request form + status states |
| **22 — Motion, content, polish** | Toasts, transitions, empty/error-state copy pass, account/order-history status treatment, accessibility/perf audit |

Each phase follows the repo's existing TDD convention (failing test → implement →
pass → commit, Conventional Commits, no `Co-Authored-By`) and should be additive —
no schema changes are implied by this plan; it's presentation-layer only.

---

## 16. Definition of done / QA checklist

- [ ] No raw Tailwind buttons/cards in page files — everything routes through
      `components/ui/*`
- [ ] Brand font renders correctly (no Arial fallback) on a cold cache load
- [ ] All filters from Section 6.1 are live and functional on mobile + desktop
- [ ] Every product's PDP shows ≥3 images where source photography allows
- [ ] Mode switcher never shows a mode the product doesn't support
      (`fulfillment`, `customAvailable` respected)
- [ ] Rental deposit is visually distinct from price everywhere it appears (PDP,
      cart, checkout, order confirmation)
- [ ] Cart correctly groups buy/rent/custom and totals reflect refundable deposits
      separately
- [ ] Mobile bottom nav present on every storefront route
- [ ] Toasts fire on add-to-cart, wishlist toggle, coupon apply/fail
- [ ] Contrast-checked CTA colors (Marigold text/fill combination specifically)
- [ ] `npm run test`, `npm run lint`, `npm run build` all green after each phase
