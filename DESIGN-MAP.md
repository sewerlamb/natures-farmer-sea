# Phase 2 design map

Written 8 December 2026. No theme code yet. This maps the V7 design onto a theme structure, gives every must-preserve item from `AUDIT.md` a home, and sets out how new ranges launch without code.

**Design source.** The Claude Design canvas "Nature's Farmer Sea Design Direction": Homepage V7 desktop and mobile, Foundations, Components V2, Colour palette, Type scale.

**Direction from Wes (8 Dec).** Subscriptions are Appstle. The discount is tiered: 10% at sign-up, 15% after the second order, 20% after the fifth. For pages V7 does not design, stay close to V7 and keep the work mostly cosmetic, with no major new features or code that would be thrown away when Wes reworks them.

How I am applying that:

- **Homepage, header, footer, cart drawer:** build what V7 draws.
- **Collection, product, cart page, everything else:** carry over the features the live site has today, restyled with V7 tokens and the Components V2 patterns (product card, buy box). Nothing new is invented for these pages. The one exception is the sticky add to cart on the product page, which the original brief asks for by name.

---

## 1. Conflicts to settle before build

The design, the brief and the live site disagree in a few places. My default is listed for each, and I will build on the default unless told otherwise.

| # | Conflict | Default I will use |
|---|---|---|
| D1 | **Body font.** Brief says DM Sans. V7 is drawn in Hanken Grotesk | DM Sans, per the brief. It is a theme setting, so switching is one click |
| D2 | **Heading weight.** Brief says Fraunces SemiBold. V7 and the type scale board use Fraunces 400 | SemiBold (600), per the brief. Also a setting |
| D3 | **Skincare names.** Brief: Ocean Fresh, Ocean Glow, Ocean Embrace, Ocean Me Time. V7: Ocean Glow, Ocean Fresh, Ocean Dew, Ocean Calm | Not hardcoded anywhere. Names come from the products in Shopify |
| D4 | **Subscription copy.** V7 says "Save 20% on your first 3 orders, then 15% after that". Wes says 10%, then 15%, then 20% | Wes's tiers. Copy lives in settings, default text is a placeholder `[Subscription saving]` until the wording is approved |
| D5 | **"Buy 3, get 1 free" and "Buy 5, get 2 free".** V7 builds the announcement bar, a menu promo, a homepage band, the mix builder and the cart drawer around this offer. I did not see it on the live homepage, product page or cart | Needs an answer, see section 7. The theme can display a discount but cannot create one. It must exist as an automatic discount in Shopify |
| D6 | **Where it is made.** V7: "Made in Burleigh Heads". Live collection page: "Freshly made in Brisbane" | Placeholder `[Made in location]` in defaults. Editable text |
| D7 | **Shipping line.** V7 drawer: "Excludes shipping, from $9.95". Components V2 buy box: "Free shipping over $99". Live: no threshold shown | Editable text settings, placeholder defaults `[Shipping from price]` and no free-shipping bar until a threshold is confirmed |
| D8 | **Primary button colour.** Brief: primary `#0B374B`. Colour board: buttons use Tide `#0D4A6B` on light and hover down to Deep Sea. V7 page mostly uses `#0B374B` | `#0B374B` at rest, `#0D4A6B` on hover, as V7 draws it. Both are settings |
| D9 | **Quick view, voice search, tab-attention messages, page transition** are on today and absent from V7 | Keep quick view (restyled). I recommend dropping the other three for speed and accessibility, and need a yes before I do |

---

## 2. Design tokens

One snippet, `snippets/css-variables.liquid`, prints every token as a CSS variable on `:root` from theme settings. Components only use role names, as the Foundations board asks, so a colour change is made in one place.

### 2.1 Colour

| Role (Foundations) | CSS variable | Theme setting | Default |
|---|---|---|---|
| surface.default (Salt) | `--color-surface` | `color_surface` | `#FDF9F6` |
| surface.warm (Sand) | `--color-surface-warm` | `color_surface_warm` | `#F6EBE1` |
| surface.cool (card and tile ground in V7) | `--color-surface-cool` | `color_surface_cool` | `#DDE8EA` |
| surface.inverse (Deep Sea) | `--color-surface-inverse` | `color_surface_inverse` | `#0B374B` |
| surface.inverse-raised (Swell) | `--color-surface-inverse-raised` | `color_surface_inverse_raised` | `#245973` |
| text.primary | `--color-text` | `color_text` | `#0B374B` |
| text.secondary | `--color-text-secondary` | `color_text_secondary` | `#455F6E` |
| text on dark | `--color-text-inverse` | `color_text_inverse` | `#FDF9F6` |
| text on dark, secondary | `--color-text-inverse-secondary` | `color_text_inverse_secondary` | `#B4C8D0` |
| action.primary | `--color-action` | `color_action` | `#0B374B` |
| action.hover (Tide) | `--color-action-hover` | `color_action_hover` | `#0D4A6B` |
| action.inverse | `--color-action-inverse` | `color_action_inverse` | `#FDF9F6` |
| accent (Shallows) | `--color-accent` | `color_accent` | `#BDF4F6` |
| border.subtle | `--color-border` | `color_border` | `#E8D5C6` |
| feedback.error and sale text | `--color-error` | `color_error` | `#B94739` |
| overlay shadow | `--shadow-overlay` | none | `0 16px 48px rgb(11 55 75 / 18%)` |

Per-product tile tints (`#E8EBD4` for The OG, `#F6DFE3` for Glow State and so on) are product data, not theme tokens. See section 5.

Sections that sit on a band get a "Colour scheme" setting with four choices: Salt, Sand, Cool, Deep Sea. That is a small fixed list, not Dawn's open-ended scheme groups, because the design uses exactly these grounds.

### 2.2 Type

| Token | Variable | Setting | Default |
|---|---|---|---|
| Display family | `--font-heading` | `type_heading_font` (font picker) | Fraunces 600 |
| Body family | `--font-body` | `type_body_font` (font picker) | DM Sans 400, with 500 and 600 loaded |
| Label style | `--label-transform`, `--label-tracking` | `type_label_style` | Uppercase Medium with 5% tracking, or sentence case SemiBold |

Both families load through Shopify's font settings with `font-display: swap`, and the two files needed above the fold are preloaded. If either family is missing from Shopify's font library when I build, I will self-host the variable WOFF2 file in theme assets instead, with the same swap behaviour.

Scale, straight from the Type scale board:

| Style | Desktop | Mobile | Variable |
|---|---|---|---|
| Heading 1 | 48 / 52.8, -0.96px, max 700px | 32 / 35.2 | `--text-h1` |
| Heading 2 | 40 / 44, max 610px | 28 / 30.8 | `--text-h2` |
| Heading 3 | 32 / 35.2, max 640px | 24 / 28.8 | `--text-h3` |
| Heading 4 (product names) | 24 / 28.8 | 22 / 26.4 | `--text-h4` |
| Heading 5 | 20 / 26 | 18 / 23.4 | `--text-h5` |
| Price | 24 / 28.8 | same | `--text-price` |
| Lead | 18 / 23.4 | same | `--text-lead` |
| Body | 16 / 24 | same | `--text-body` |
| Button | 16 or 14, weight 500 | same | `--text-button` |
| Small | 14 / 19.6 | same | `--text-small` |
| Caption | 12 / 16.8, hard floor | same | `--text-caption` |

Headings use `text-wrap: balance` and the max widths above. Italics are available inside headings through the rich text setting, for the one or two emphasised words V7 uses.

### 2.3 Space, layout, shape, motion

| Token | Values |
|---|---|
| Spacing `--space-*` | 4, 8, 12, 16, 24, 32, 56, 80 |
| Section padding | 56 on phone, 80 on desktop, with a per-section setting to override |
| Grid | Phone: 4 columns, 16 margin, 8 gutter. Tablet from 768: 8 columns, 32 margin, 16 gutter. Desktop from 1024: 12 columns, 56 margin, 16 gutter, 1440 max |
| Radius `--radius-*` | 8 thumbs, 16 panels, 24 cards and images, 32 sections, 999 pills. Anything pressable is a pill |
| Motion `--dur-*` | 150ms colour and opacity, 250ms accordions and quantity, 300ms drawer and menu, 600ms one reveal per section |
| Easing | `cubic-bezier(0.75, 0, 0.25, 1)` |
| Focus | 2px ring, 2px offset, colour flips on dark grounds |
| Touch targets | 44px minimum |

All motion is wrapped in `prefers-reduced-motion`. No parallax and no looping tickers, per the Foundations board. That rules out the live site's scrolling text banner, see section 4.

---

## 3. Components to sections, blocks and snippets

### 3.1 Shared snippets

| Component (design) | Snippet | Notes |
|---|---|---|
| Button with chip (arrow means go, plus means add) | `button.liquid` | Variants: primary, inverse, plain pill |
| Pill, badge, benefit tag | `pill.liquid` | |
| Product card: tinted tile, jar fills it, taste pill, rating, benefit line, advisory note, price, add | `card-product.liquid` | One card for every range. Hover swap to a lifestyle image. Add opens a size picker when the product has more than one variant |
| Size picker on a card | part of `card-product.liquid` + `quick-add.js` | Real variants from the product, not the placeholders in the design |
| Price | `price.liquid` | "From" prefix, compare-at, sale colour |
| Rating line | `rating.liquid` | Reads the `reviews.rating` metafields Judge.me writes. Hidden when a product has no reviews, so there is never a "(0)" |
| Accordion row | `accordion.liquid` | Native `<details>` |
| Responsive image | `image.liquid` | `srcset`, `sizes`, width and height, lazy by default, eager with high priority for the first image on a page |
| Icons | `icon.liquid` | 24 grid, 1.5 stroke, inline SVG |
| Advisory note (pregnancy and breastfeeding) | `advisory.liquid` | Always visible, never inside a closed accordion |

### 3.2 Header and footer groups

| Design | Section | Blocks and settings |
|---|---|---|
| Announcement bar ("Buy 3, get 1 free. Mix any jars.") | `announcement-bar` | Blocks: message with optional link. Several messages rotate with a pause control, or show one at a time. Carries today's three messages |
| Floating nav that docks on scroll, mega panels for Shop, Learn and About, search field, account, cart with count | `header` | Menu picker. Mega panel blocks: link column, product jar grid (driven by a collection), promo card. Mobile: menu drawer |
| Mobile menu drawer | inside `header` | Blocks keep today's extras: account link, promo image with link, social icons |
| Predictive search | `predictive-search` | Products, pages, collections, articles, as today |
| Cart drawer | `cart-drawer` | See 3.6 |
| Footer: newsletter line, four link columns, disclaimer, social, legal | `footer` | Blocks: newsletter, link list, text. Newsletter uses Shopify's standard customer form. Klaviyo normally syncs these subscribers, to be confirmed in Klaviyo before launch |

### 3.3 Homepage

In V7 order. Every section is reusable on any page.

| # | Design section | Section file | Blocks | Data source |
|---|---|---|---|---|
| 1 | Hero: headline, button, stars and proof line | `hero` | Slides (one or more, to keep today's two-slide hero), each with desktop and mobile image, badge, heading, text, two buttons, proof line, trust signals | Settings |
| 2 | Shop by range: three tiles | `range-list` | None needed. Optional manual tile | **Range metaobjects** (section 5), so a new range appears by itself |
| 3 | Tabbed product rail: "Best sellers, Skin, Gut, Energy, Metabolism, Hydration" with the heading as the filter | `product-tabs` | Tab: label, collection, optional lifestyle image | Collections. Replaces today's hand-entered find-your-gel blocks |
| 4 | Offer band ("Buy 3, get 1 free") | `offer-band` | Heading, text, button | Settings |
| 5 | Inline image headline ("Sea moss gel that's made fresh...") | `image-headline` | Word and image blocks in order | Settings |
| 6 | Range feature: "for your skin", four products | `featured-collection` | Heading, text, link, collection | Collection |
| 7 | Single product feature: capsules, with ingredients and advisory | `featured-product` | Product picker, text blocks | Product and its metafields |
| 8 | Reviews with video stories and quick add | `video-reviews` | Review: customer name, quote, product, image, YouTube Short ID | Blocks. Videos load only when opened |
| 9 | "Two tablespoons. Three easy ways." | `steps` | Step: image, title, text. Optional product quick add | Settings |
| 10 | "What's actually in the jar": ingredient list and lab report link | `ingredients` | Ingredient: name, text. Button | Blocks, or the product's ingredients metafield |
| 11 | "How much should you start with?" mix builder | `starter-builder` | Option: title, tag, body, image, mode | See 3.4 |
| 12 | Recipes: one large and two small | `featured-blog` | None | Blog picker (`recipes`), "Made with" from an article tag |
| 13 | FAQ ("New to sea moss? Fair enough.") | `faq` | Question and answer | Blocks, or FAQ metaobjects |
| 14 | Apps | `apps` | `@app` | Judge.me home widget, Instafeed |

Sections on today's homepage that V7 does not draw are still built so nothing is lost: `rich-text`, `image-with-text` (founder quote), `image-banner` (promotion banner), `multicolumn` (Hydrate & Glow columns), `image-with-details`, `image-popup`, `video`, `custom-liquid`.

### 3.4 The mix builder

This is the one large new feature in V7, so here is exactly what it needs.

- Four choices: Try one, Stock up (1L), Mix four pay for three, Keep it coming (subscription).
- The first two add a normal variant to the cart. No dependency.
- **Mix four** adds four jars. The free jar is not something a theme can do. It needs an automatic "Buy 3, get 1 free" discount set up in Shopify, and then the cart shows it by itself. The builder previews the saving using the cheapest of the four prices.
- **Keep it coming** adds a jar with a selling plan. The frequencies come from the product's real Appstle selling plans, not a fixed 1 to 4 weeks list.
- Products come from a collection picker. Copy and prices in the design ("From $89.97", "lasts about a week") become editable text with placeholder defaults.

Given the "no code that gets thrown away" direction, I would build this last on the homepage, and only once D5 is answered. If the offer does not exist, the section ships with the first, second and fourth choices and the mix choice is left out.

### 3.5 Collection, product, cart page

Carried over from the live site and restyled. No new features except the sticky add to cart.

| Page | Section | What it carries |
|---|---|---|
| Collection | `main-collection-banner` | Title, description, optional image, breadcrumbs |
| Collection | `main-collection-product-grid` | Filter drawer, sorting, pagination, quick view, sale and sold-out labels, promo tile blocks (image or video) inside the grid as today |
| Product | `main-product` | Blocks, in today's order: badge pill, title, rating, benefit bullets, price, sibling picker, variant picker, **`@app` (Appstle sits here, inside the form)**, quantity and add to cart on one line, dynamic checkout, trust icons, description, accordions, advisory note, custom Liquid |
| Product | `sticky-atc` | Sticky bar on mobile and desktop once the main button scrolls away: name, price, add. It submits the same product form, so the selected variant and Appstle plan are respected |
| Product | `product-faq`, `product-videos`, `featured-collection`, `product-recommendations`, `apps` | FAQ and videos read from product metafields with a per-template fallback |
| Cart | `main-cart-items`, `main-cart-footer`, `cart-upsell` | Same functions as the drawer |
| Search | `main-search` | Results with the product card |
| Other | `main-page`, `main-blog`, `main-article` (with table of contents), `main-404`, `main-list-collections`, `main-password`, customer account sections, `gift_card.liquid` | |

### 3.6 Cart drawer

V7 draws: title with count, close, empty state, lines with image, name, size, quantity stepper and price, a "free" label on discounted lines, a nudge line, a pregnancy advisory when a flagged product is in the cart, subtotal, discount line, total savings, total, shipping note, Checkout.

Added from the live site so nothing is dropped: remove link, line item properties ("Choose your gel"), subscription frequency on subscription lines, order note, discount code field, "You'll love this too" upsell row, View Cart link.

The discount lines read Shopify's own cart discount data, so they show whatever automatic discount or code is active. The nudge is a setting: "show this message when the cart has fewer than N items".

A `--chat-offset` rule lifts the drawer footer clear of the chat button, which fixes the Checkout overlap found in the audit.

### 3.7 JavaScript

Vanilla JS, no framework, as custom elements loaded with `defer`: `cart-drawer`, `product-form`, `variant-picker`, `quick-add`, `predictive-search`, `facets`, `header-menu`, `sticky-atc`, `video-reviews`, `starter-builder`. Each section loads only its own script. No slider library: rails use CSS scroll snap.

---

## 4. A home for every must-preserve item

| Must-preserve item | Home in the new theme | Status |
|---|---|---|
| Appstle widget inside the product form, all frequencies | `@app` block in `main-product`, rendered inside `<form action="/cart/add">`, plus Appstle's embed | Kept. Test on `theme dev` before launch |
| Sibling picker from `custom.sibling_collection` and `custom.sibling_name` | Sibling block in `main-product`, label from the range | Kept |
| "Choose your gel" line item property | Written by the sibling block, shown in cart and drawer | Kept |
| Size variant buttons and the 1000ml note | Variant picker block. The note stays in the description | Kept |
| Dynamic checkout buttons | Buy buttons block | Kept |
| AJAX add to cart opening the drawer | `product-form` + `cart-drawer` | Kept |
| Drawer: quantity, remove, note, discount code, savings, upsell, View Cart, Check out | `cart-drawer` (3.6) | Kept |
| Cart page | `main-cart-*` | Kept |
| Predictive search | `predictive-search` | Kept. Voice search: see D9 |
| Filters, sorting, pagination | `main-collection-product-grid` | Kept |
| Sale and sold-out labels | `card-product` | Kept, restyled as pills |
| Ratings on cards and product pages | `rating.liquid` + Judge.me | Kept |
| Quick view | `quick-view` | Kept, restyled |
| Gift card template and recipient form | `gift_card.liquid`, buy buttons block | Kept |
| Wholesale templates and forms | `collection.wholesale`, page templates, `@app` | Kept as is. **Needs a look at how the wholesale order grid is used today before I restyle it** |
| Announcement bar with rotating messages | `announcement-bar` | Kept, with a pause control added |
| Hero with badge, stars, two buttons, trust signals | `hero` | Kept |
| Find-your-gel benefit filter with add to cart | `product-tabs` | **Changed shape.** V7 replaces the filter chips with tabbed headings fed by collections. Same job, less to maintain |
| Accordions from `custom.ingredients`, `how_to_enjoy`, `benefits` | Accordion blocks with dynamic sources | Kept |
| Benefit bullets, sale pill, trust icons, per-product FAQ, videos | `main-product` blocks reading product metafields (section 5) | Kept, moved from templates to product data |
| Card subtitle and taste line | `card-product` | Kept |
| Featured collection, recipes, founder quote, lab reports link, Instagram | `featured-collection`, `featured-blog`, `image-with-text`, `ingredients`, `apps` | Kept |
| Clickable image popup | `image-popup` | Kept |
| Mobile menu extras | `header` blocks | Kept |
| Every live page template | Rebuilt as JSON templates from the new sections | Kept. Each one needs its content re-entered in the new sections. I will list them in the preservation report |
| Blog and article with table of contents | `main-blog`, `main-article` | Kept |
| `^` claim markers | Carried in content exactly as written. The footnote line is a setting on each section that shows claims | Kept |
| All app embeds | Embeds are theme-independent, they need switching on in the new theme's editor | Kept. Listed in the launch checklist |
| App block support | `@app` in `main-product`, `apps`, `main-page`, cart sections | Kept |
| Shopify Forms and Collabs blocks | `apps` section on those templates | Kept |
| Recharge blocks | Not rebuilt | **Dropped, on Wes's answer that subscriptions are Appstle.** Please confirm no customers are still billed through Recharge |
| Google tag, Meta pixel, web pixels | App-side. Standard product form and cart requests keep them firing | Kept |
| Yoast as the source of meta tags and schema | `theme.liquid` prints its own title, description, canonical and JSON-LD only when Yoast is absent | Kept. One organisation entity, not two |
| `robots.txt.liquid` and `llms.txt.liquid` | Copied across. The duplicate `User-agent: *` group is merged | Kept |
| `main#MainContent` and standard form markup | Same ids and attributes | Kept |
| Social links, email, favicon, logo, checkout colours | Theme settings | Kept. Checkout colours move to the new palette |
| Low stock threshold, breadcrumbs | Settings | Kept |

### Gaps

| # | Gap | What I propose |
|---|---|---|
| G1 | **Scrolling text banner** on the homepage. Foundations says no looping tickers | Its messages move into the announcement bar and hero trust signals. Needs a yes, since it removes a visible element |
| G2 | **Hero slider.** V7 draws one static hero. Live has two slides | Section supports several slides, default is one, no autoplay |
| G3 | **Homepage sections V7 leaves out:** Hydrate & Glow columns, image with details, promotion banner, founder quote, Instagram feed, image popup | Sections are built and available. They are not placed on the new homepage by default, since V7 is the approved layout. Say if any should stay |
| G4 | **Find-your-gel "Best match" logic** is replaced by tabs | Covered above |
| G5 | **Wholesale order grid and quick order list** are Eurus features with no V7 design | Functional carry-over with new tokens only |
| G6 | **V7 placeholders** that need real content before launch: skincare and supplements photos and prices, ratings, sizes, capsule count and ingredients, delivery time, payment options, guarantee, registered business name | Stay as visible `[placeholders]` in the editor |
| G7 | **Dark mode, RTL, 52 extra languages, pre-order, engraving, gift wrapping, shipping insurance, delivery date picker, age gate, cookie banner, share cart, cart timer, store selector, event calendar** exist in Eurus and are all switched off | Not rebuilt. They are off today, so nothing visible changes. Say if any is planned |
| G8 | **Estimate delivery block** is off today but has holiday dates configured | Not rebuilt, same reasoning. "[Dispatch time]" in the buy box is a plain text setting |

---

## 5. Multi-range plan

The aim: launching a range is a job done in the Shopify admin and theme editor, with no code and no cloned templates.

### 5.1 Metaobjects

| Definition | Fields | Used for |
|---|---|---|
| **Range** `range` | Name. Tagline ("Seven gels, made fresh daily."). Collection. Tile image and alt text. Button label ("Shop gels"). Sibling picker label ("Choose your gel"). Footnote text for claims. Sort order | Shop-by-range tiles, menu, product page labels, footnotes |
| **Benefit** `benefit` | Name ("Gut"). Claim line ("Helps your gut with digestion^"). Lifestyle image and alt text | Card pill, benefit tabs |
| **FAQ item** `faq_item` | Question. Answer (rich text) | Product and range FAQs, with FAQ structured data printed only if Yoast does not |

### 5.2 Product metafields

Existing ones are reused as they are, so no data is re-entered.

| Metafield | Type | Status | Used for |
|---|---|---|---|
| `custom.ingredients`, `custom.how_to_enjoy`, `custom.benefits` | existing | Reuse | Accordions |
| `custom.sibling_collection`, `custom.sibling_name` | existing | Reuse | Sibling picker |
| `custom.taste`, `custom.selling_proposition` | existing | Reuse | Card pill and subtitle |
| `reviews.rating`, `reviews.rating_count` | existing (Judge.me) | Reuse | Stars |
| `custom.range` | Range reference | New | Which range the product belongs to |
| `custom.primary_benefit` | Benefit reference | New | Card pill and claim line |
| `custom.tile_colour` | Colour | New | Card tint (`#E8EBD4` for The OG and so on) |
| `custom.tile_image` | File | New, optional | Cut-out jar for the card. Falls back to the featured image |
| `custom.hover_image` | File | New, optional | Lifestyle shot on hover |
| `custom.bullets` | List of single lines | New | Benefit bullets on the product page, today typed into each template |
| `custom.advisory_note` | Single line | New | Pregnancy and breastfeeding note on card, product page and cart |
| `custom.faqs` | List of FAQ item references | New | Product FAQ, today typed into each template |
| `custom.video_ids` | List of single lines | New | YouTube Shorts, today pasted as HTML |
| `custom.supply_note` | Single line | New, optional | "375ml lasts about a week" |

Definitions are created in the admin under Settings, Custom data. I will write the exact list with types into the launch guide, and can create them through the admin with you if you want.

### 5.3 Templates

- **One `product.json`** for every product. Content differences come from metafields, so the 43 product templates collapse to one.
- **Alternate product templates only when the layout differs**, for example `product.skincare.json` if skincare pages need a different section order, or `product.bundle.json`. These are made in the theme editor with "Create template", no code.
- **One `collection.json`**, plus `collection.range.json` if range landing pages want a hero and FAQ above the grid.
- Existing one-off templates stay as alternates: `collection.wholesale`, and the live landing pages.

### 5.4 What "launch a range" looks like

1. Create the products and a collection.
2. Add one Range entry (name, tagline, collection, image, picker label).
3. Set `custom.range` and the other metafields on each product. Bulk edit handles this.
4. The range tile, menu entry, card styling, picker label and footnotes follow from the data.
5. Optionally add a `featured-collection` section to the homepage for a launch feature, in the editor.

No handles are hardcoded. Links are pickers, never typed URLs.

### 5.5 Migration cost to be aware of

Moving bullets, FAQs and video IDs from 8 or more live product templates into metafields is manual data entry, about ten fields per product. I can prepare the values from the current templates as a sheet so it is copy and paste.

---

## 6. Build order for Phase 3

1. Theme skeleton: layout, tokens, settings schema, fonts, shared snippets, locales (English).
2. Header, announcement bar, footer, cart drawer, predictive search.
3. Homepage sections in V7 order, mix builder last.
4. Collection: banner, grid, filters, product card, quick view.
5. Product: main product with Appstle slot, sticky add to cart, FAQ, videos, recommendations.
6. Cart page, search, blog, article, pages, 404, password, gift card, customer accounts.
7. Alternate templates for every live landing page, `robots.txt`, `llms.txt`.
8. Accessibility pass, `shopify theme check` to zero errors, test on `shopify theme dev` at phone width first.
9. `PRESERVATION-REPORT.md` and the new-range launch guide.

The new theme is pushed as an **unpublished** theme for review. Nothing touches the live theme.

---

## 7. Decisions needed

In order of how much they change the build:

1. **Is "Buy 3, get 1 free" (and "Buy 5, get 2 free") a real offer you will run as an automatic discount?** It drives the announcement bar, menu promo, offer band, mix builder and cart nudge in V7.
2. **Fonts:** DM Sans and Fraunces SemiBold as the brief says, or Hanken Grotesk and Fraunces Regular as V7 is drawn?
3. **Can I drop voice search, the tab-title messages and the page transition, and fold the scrolling text banner into the announcement bar?**
4. **Which of today's homepage sections that V7 leaves out should stay on the homepage?** Default is none, with all of them still available in the editor.
5. **Is Recharge fully retired, with no subscribers still billed through it?**
6. **Free shipping threshold:** is there one? Without it I leave the bar out.
