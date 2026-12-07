# Phase 1 audit: current live theme

Audited 8 December 2026. No code was changed.

**Sources.** The live theme pulled with the Shopify CLI (theme `#181792145601` on `natures-farmer-sea.myshopify.com`, in `current-theme/`, not committed), `shopify theme check`, and a read of the public storefront (62 URLs from the sitemap, plus one add-to-cart test on mobile, cart cleared afterwards).

**What I could not see.** Shopify admin data is outside a theme pull: metafield and metaobject definitions, which template each product is assigned to, app settings, customer events (pixels), Shopify Flow, and analytics. Anything below that depends on those is marked **(confirm in admin)**.

---

## 1. Summary

The live theme is **Eurus 9.10.0 by BSS Commerce**, a large multipurpose theme built on Alpine.js, running its "Puff" preset. On top of it sit 13 custom `nfs-*` sections, 8 AI-generated blocks, and a lot of content pasted in as custom HTML.

The five findings that matter most for revenue per visitor:

1. **The chat button covers the Checkout button in the mobile cart drawer.** 81% of traffic is mobile. Observed at 375px wide.
2. **There is no sticky add-to-cart on the product page.** A `nfs-sticky-atc` section exists in the theme but is not placed in any template.
3. **There is no free-shipping bar.** The theme feature exists and is switched off (`enable_free_shipping: false`, threshold field says 100).
4. **Every page carries about 570 KB of HTML before any content**, mostly app code. A 188 KB form-builder script is inlined on every page, including pages with no form. Scripts from at least six apps that look uninstalled or switched off are still loading.
5. **Each product has its own hand-built template.** 43 product templates exist for a catalogue of roughly 10 products. Adding a product means cloning a template and re-entering content. This is the main blocker for the skincare range.

Size of what exists:

| | Count | In live use |
|---|---|---|
| Sections | 139 | 100 referenced by a template, 39 by none |
| Snippets | 150 | 27 orphaned (theme check) |
| Theme blocks | 23 | 8 are AI-generated. 3 of those are placed in the header and home page (1 switched off) |
| Templates | 177 JSON + 3 Liquid | about 35 confirmed live (see 2.4) |
| Assets | 104 | |
| Locales | 53 files | English only in practice |
| Theme check | 15 errors, 200 warnings | |

---

## 2. Feature inventory

### 2.1 Layout and global structure

- `layout/theme.liquid`, `layout/password.liquid`.
- Section groups exist in five variants (default, breath, puff, swirl, whiff). **Only the `puff` set is live**: `header-group-puff`, `aside-group-puff`, `footer-group-puff`.
- Header group (live): coral announcement bar (AI block `ai_gen_block_ab73663`, rotating: "NEW! Hydrate & Glow is here. SHOP NOW", "Loved by 250,000+ Australians", "Save up to 20% off subscription"), `header` (menu `menu-2025`, sticky on scroll up, logo left on desktop and centred on mobile), `mobile-navigation` (account link, Mini Taster Pack image link, social icons, language and currency selectors on).
- Aside group (live): `product-labels-and-badges` ("SALE: {sale} OFF" and "Sold out" labels on cards). Quick view, age verification and cookie banner sections are present but switched off.
- Footer group (live): `footer` with a logo image and four link lists. The footer email signup block is switched off.
- Global behaviours switched on: page transition overlay, tab-attention messages (the browser tab title changes when the visitor leaves), voice search, hover to reveal second product image, instant.page prefetch, breadcrumbs.
- Dark mode is built in and switched off.

### 2.2 Custom `nfs-*` sections

| Section | Used | What it does |
|---|---|---|
| `nfs-sale-hero` | Home | Hero slider with badge, heading, star line ("10,000+ verified reviews"), two buttons, trust signals, optional countdown (off) |
| `nfs-find-your-gel-homepage` | Home | "What does your body need?" benefit filter (Skin + Glow, Gut + Digestion, Energy + immunity, and others) over product cards with add to cart. Products are entered by hand as blocks |
| `nfs-image-with-details` | Home | Hydrate & Glow image with four detail callouts |
| `nfs-usp` | Home, PDP (off in both) | Six benefit tiles |
| `nfs-quiz-hook` | Home (off) | Quiz call to action, links to `/pages/quiz` |
| `nfs-social-proof-strip` | Home (off) | Review and proof strip |
| `nfs-what-expect` | Pages | Step-by-step "what to expect" |
| `nfs-extended-shelf-life` | Pages | Shelf-life explainer |
| `nfs-sticky-atc` | **Nowhere** | Sticky add to cart bar |
| `nfs-product-matcher` | Nowhere | Goal-based product matcher |
| `nfs-urgency-bar`, `nfs-sale-pill`, `nfs-easter-banner` | Nowhere | Sale furniture |

### 2.3 Sections in live templates

**Home (`index.json`), in order:** sale hero, scrolling text banner, find your gel, rich text ("Why [250,000+] Australians Choose Sea Moss"), featured collection ("Discover Our Best Sellers", collection `most-popular`), text columns with image ("Hydrate & Glow for Every Moment"), image with details, slideshow (links to `/collections/hydration`), rich text ("All Natural. Clean. Lab Tested." with "Read The Science" to lab reports), clickable image popup (AI block), image with text (founder quote, "Our Story"), featured blog (blog `recipes`), promotion banner ("Your Glow Starts Here"), Instafeed app block. Switched off: USP tiles, quiz hook, shoppable videos, two promo banners, social proof strip.

**Product (gel templates), in order:** main product, YouTube Shorts grid (custom Liquid), FAQ, promotion banner, featured collection, rich text button, video, second FAQ, Judge.me review widget. Switched off: USP tiles, recommendations, multicolumn, logo list.

Main product blocks, in order: sale pill (custom HTML, "Save up to 20% • subscription only"), title, rating, benefit bullets (`icon_text`), price, two sibling pickers (see 4.1), size variant picker, quantity, buy buttons with dynamic checkout, trust icon banner (custom HTML image), description, three accordion tabs fed by metafields (Ingredients, How to Enjoy, Benefits). Switched off: estimate delivery, feature icons, frequently bought together, a "Become a Member & Save" tab, a Recharge widget block.

**Collection:** collection banner with description, product grid (drawer filters, sorting, pagination at 18 per page, 4 columns on desktop, ratings and quick view on cards). The main gels collection template adds an intro heading and text, a custom Liquid block, and two video promotion tiles inside the grid.

**Cart page (`cart.json`):** items, footer (subtotal, buttons), upsell, empty apps section.

**Other:** search, blog, article (with table of contents), 404, password, gift card, customer account templates, `llms.txt`, custom `robots.txt`.

### 2.4 Templates actually in use

From the public sitemap:

- **Product templates in use (8 of 43):** default, `og-sea-moss`, `green-warrior-sea-moss`, `purple-butterfly-sea-moss`, `blue-tongue-sea-moss`, `glow-state-sea-moss`, `beauty-biome`, `hydrate-glow`.
- **Collection templates in use (3 of 37):** default, `sea-moss-no-claims` (on `/collections/sea-moss-gels`), `sea-moss-gels-kids`.
- **Page templates in use (23 of 78):** default, `about`, `about-sea-moss`, `black-friday-flash`, `collabs`, `educational-landing-page`, `extended-shelf-life-2`, `free-sea-moss-gel`, `help-dessk`, `hydrate-glow`, `kids-range`, `lab-reports`, `magnet-info-page`, `make-sea-moss`, `naturally-good-2025`, `new-zealand-info`, `our-ingredients`, `our-results`, `sale-sms`, `sustainability`, `welcome-to-nfs-email`, `welcome-to-nfs-sub-email`, `wholesale`, `wholesale-interest`.

This is a floor, not the full list. The sitemap shows 8 products, but Ginger Ninja appears in the cart upsell and is not in the sitemap, so some live products and pages are missing from it. Likely also live: `ginger-ninja-sea-moss`, `holy-cacao-sea-moss`, `ever-bloom-sea-moss`, `recharge-bundle`, `mystery-box`, `mini`, `page.sea-moss-quiz`, `page.subscription`, `page.faq`, `page.contact`, `collection.wholesale`. **(confirm in admin)**

About 95 templates are demo content that shipped with Eurus (every `breath-*`, `breeze-*`, `puff-*`, `swirl-*`, `whiff-*`, `jewelry-*`, `new-breeze-*` file).

### 2.5 Metafields and metaobjects

**Metaobjects: none referenced anywhere in the theme.**

Metafields the live theme reads:

| Metafield | Where | Purpose |
|---|---|---|
| `product.custom.ingredients` | 18 product templates | Ingredients accordion |
| `product.custom.how_to_enjoy` | 18 product templates | How to Enjoy accordion |
| `product.custom.benefits` | 17 product templates | Benefits accordion |
| `product.custom.sibling_collection` | Product templates | Collection that holds a product's siblings ("Choose your gel") |
| `product.custom.sibling_name` | Product templates | Label for this product in the sibling picker |
| `product.custom.taste` | Product cards (all card snippets) | "Taste: zingy lemon-sherbet" line on cards and in the cart upsell |
| `product.custom.selling_proposition` | Product cards | Subtitle on cards ("Energy + Immune System") |
| `product.reviews.rating`, `rating_count` | Cards, PDP | Star ratings (written by Judge.me) |
| `shop.yoast_seo.settings` | Layout, meta tags | Yoast control of schema and meta output |
| `product.cart.upsell` | Cart upsell | Per-product upsell list |
| `custom.delivery_date_min`, `delivery_date_max`, `delivery_date_message`, `stock_eta` | Estimate delivery | Feature is switched off |
| `custom.image`, `custom.subheading` | Blog and card code | Card extras |
| `custom.related_collections`, `excluded_from_recommendation`, `product_specs`, `slot_visibility`, `vendor_detail_page`, `custom_price_format` | Eurus features | Not in use on live templates |
| `okendo.*`, `loox.*` | Review snippet | Dead references to apps that are not installed |

Which of these have definitions and data is **(confirm in admin)**.

### 2.6 Theme settings in use

- **Colours:** text and headings `#6b757d`, background `#ffffff`, button `#bff5f2` with `#6b757d` text, sale `#a90000`, secondary background `#f3f6ef`, announcement bar `#f16162`.
- **Type:** setting is Open Sans for everything, but `assets/custom.css` overrides headings to **Aesthet Nova** and paragraphs to **Moderat** with `!important`. Neither matches the new brand type (Fraunces, DM Sans).
- **Cart:** drawer cart, order note on, discount code field on, savings amount on, upsell on ("You'll love this too", 6 products), free shipping bar off, estimate shipping off, terms checkbox off, share cart off.
- **Search:** predictive search on, searching products, pages, collections and articles, 6 results on desktop and 3 on mobile, voice search on.
- **Products:** 3:4 card images, low stock threshold 4, colour swatches keyed on option names "Color;Colour;Couleur;Farbe;Choose your gel" with a long hardcoded list of colour values left over from the demo.
- **SEO:** organisation schema on, business logo set.
- **Social:** Facebook, Instagram, TikTok. Contact email set.
- Page width 1400, square edges and buttons, "fill up" button animation.

---

## 3. Integrations and the hooks they depend on

### 3.1 App embeds switched on

| App | What it does | Hook to preserve |
|---|---|---|
| **Appstle Subscriptions** | Live subscription widget on product pages | Injects `.appstle_sub_widget` **inside the product `form[action="/cart/add"]`** and manages the `selling_plan` input. The form must stay a standard product form with the variant `id` input. Preserve its position: after variant picker, before quantity and add to cart |
| **Judge.me** | Reviews | Core embed, `review_widget` app block on 18 product templates, `review_widget_homepage` block on 10 pages, star badge on cards and PDP via `.jdgm-*` markup and `reviews.rating` metafields |
| **Klaviyo** | Email and SMS, onsite forms | Embed only. Forms target pages and may target selectors **(confirm in Klaviyo)** |
| **Gorgias** | Chat and help desk | Embed. Floating button bottom right. Also rewrites `mailto:` links into a contact form |
| **Shopify Inbox** | Chat | Embed is also on, so two chat products are configured. Only the Gorgias button was visible in testing |
| **Yoast SEO** | Meta tags and JSON-LD | Embed plus edits to `theme.liquid` and `snippets/yoast-seo.liquid`. Yoast outputs title, description, canonical and schema, and the theme's own versions are suppressed |
| **Instafeed** | Instagram feed | Head embed plus app block on home and the content creators page |
| **Powerful Form Builder (Globo)** | Forms | Embed plus app blocks on contact, wholesale and the expo page. `custom.css` styles `.nfs-contact-form .globo-form-app` |
| **Popupsmart** | Popups | Embed only |
| **Beast Currency Converter (Doubly)** | Currency switcher | Embed. Wraps prices and intercepts requests |

### 3.2 App blocks placed in templates

- **Recharge** `subscription-widget-v2` on 17 product templates and `bundles-widget` on `product.recharge-bundle`. The Recharge embeds are switched off and the block is switched off on the templates I read, but `static.rechargecdn.com/widget.min.js` still loads on the storefront. It looks like a half-finished move from Recharge to Appstle. **(confirm: is Recharge still billing any subscribers?)**
- **Shopify Forms** inline block on the wholesale registration page.
- **Shopify Collabs** application page block on `/pages/collab`.

### 3.3 App embeds switched off but still configured

Seoant Trust Badges, ICU In-Cart Upsell, Folder Product Tabs, Google Customer Reviews, Judge.me popup and reviews tab, Shopify Forms embed, Recharge (two embeds).

### 3.4 Third-party scripts loading on the live storefront

Seen on the product page, beyond the apps above: Google tag (gtag), Meta pixel, two Shopify web pixels, `gcdn.incartupsell.com` (ICU, embed is off), `shy.elfsight.com`, `cdn.grw.reputon.com`, `apps/giraffly-trust`, `cdn.popt.in` (Poptin), `tabs.tkdigital` (product tabs, embed is off), `content.9gtb.com`, jQuery 3.7.1 from cdnjs, and `xhook` from `unpkg.com/xhook@latest`.

None of these come from the theme files, so they are injected by apps. Several belong to apps that appear switched off or removed. They need cleaning up in the Shopify admin, not in the theme. **(confirm which apps are still wanted)**

### 3.5 Markup other things rely on

- `main#MainContent` with classes `theme-template-{name}` and `theme-template-suffix-{suffix}`.
- Product form: `form[action="/cart/add"]` with hidden `id`, `product-id`, `section-id`, and a `properties[Choose your gel]` line item property.
- Cart attribute `datetime-updated` is written by the theme on every cart change. Unknown whether anything downstream reads it **(confirm)**.
- Theme JS events: `eurus:cart:redirect`, and Alpine stores `xPopup`, `xInit`, `xCartShare`. App settings such as ICU's "ajax cart refresh code" may reference these.
- `robots.txt.liquid` has custom disallow rules and GPTBot allow rules. `llms.txt.liquid` exists.
- Checkout colours are set in theme settings (`#6B7050` accent and button).

---

## 4. Commerce flows

### 4.1 Product options and variants

Three layers on a gel product page:

1. **Sibling products ("Choose your gel").** Each flavour is a separate product. A picker lists the products in the collection named by `custom.sibling_collection`, labelled by `custom.sibling_name`, and redirects to the chosen product. A second sibling block set to "load" mode is also present with no option name.
2. **Size variant** (375ml and larger) as buttons. A note in the description says 1000ml ships as 2 x 500ml.
3. **Purchase option** from Appstle: One-Time Purchase or Subscribe & Save.

"Choose your gel" is also saved as a line item property and shows in the cart.

### 4.2 Subscriptions

Appstle widget, observed live: one-time $34.99 or subscribe at $31.49, with delivery every week, 2 weeks, 3 weeks or month, a "How it works" panel, and a "Subscription detail" tooltip. Customer portal links come from Appstle.

Copy is inconsistent: the product page and announcement bar say "Save up to 20%", the home page says "Subscribe & Save 15%" and "Save 15% with subscription". The observed discount on the default plan was 10%.

### 4.3 Add to cart and cart drawer

Add to cart posts by AJAX and opens the drawer. Observed drawer contents: title with item count, line items (image, title, price, size, "Choose your gel", quantity stepper, remove), "You'll love this too" upsell carousel of six gels with selling proposition, taste and price, Order note, Discount code, total with "Tax included. Shipping calculated at checkout.", View Cart and Check out buttons.

Dynamic checkout buttons ("Buy with Shop", "More payment options") show on the product page.

Built into the theme and switched off: free shipping bar, shipping estimate, delivery date picker, gift wrapping, shipping insurance, cart countdown timer, terms checkbox, share cart, engraving.

### 4.4 Upsells and cross-sells

- Cart drawer upsell (theme feature, on).
- Product page: a "featured collection" row. Shopify product recommendations and "frequently bought together" are both switched off.
- Home: find-your-gel cards with add to cart.

### 4.5 Search

Predictive search drawer across products, pages, collections and articles, with vendor and price shown, and voice search. Full results at `/search`.

### 4.6 Other

- Wholesale: `collection.wholesale` template, `wholesale-order-grid` and `quick-order-list` sections, wholesale pages with forms, and a `is-b2b-customer` body class.
- Gift card template and gift card recipient form option.
- Sale and badge labels on cards.

---

## 5. Problems

### 5.1 Conversion

| # | Problem | Evidence |
|---|---|---|
| C1 | Chat button overlaps Checkout in the mobile cart drawer | Screenshot at 375px: the Gorgias "Chat" pill sits on top of the "Check out" button |
| C2 | No sticky add to cart on mobile product pages | No sticky element found. On mobile the add to cart button sits below the gallery, bullets, two pickers and the subscription widget |
| C3 | No free shipping bar or threshold message | Setting is off. Nothing in the cart nudges order value, and AOV is $52.59 |
| C4 | Add to cart is an outlined secondary button while "Buy with Shop" is solid purple | Product template sets `show_button_style: secondary`. The primary action is the least prominent button |
| C5 | Star rating showed "(0)" on the product page while the home page claims 10,000+ reviews | Observed on Green Warrior at load. May be a loading delay or a real metafield gap **(confirm)** |
| C6 | Subscription saving is stated three ways (10%, 15%, up to 20%) | See 4.2 |
| C7 | Home page has three `<h1>` elements and several pages have none | Crawl results |
| C8 | Product recommendations and frequently bought together are off | Only the cart drawer cross-sells |

### 5.2 Performance

| # | Problem | Evidence |
|---|---|---|
| P1 | 560 to 1,030 KB of HTML per page | Smallest page (empty collection) is 569 KB. Home 879 KB, product about 910 KB |
| P2 | 350 to 400 KB of inline script per page, in 55 separate script tags | The Globo form builder alone inlines 188 KB on every page. Judge.me settings 35 KB, Appstle 42 KB on product pages |
| P3 | Around 30 theme scripts load on every page | `theme.js`, `header.js`, `vendors.js`, `variant-select-card.js`, `video.js` and others load everywhere regardless of need |
| P4 | Two slider libraries ship (Swiper 155 KB and Splide 29 KB) plus Alpine, and apps add jQuery | Asset list and live script list |
| P5 | A 1 second black page-transition overlay covers every page load | `settings.page_transition: true` in `theme.liquid`. This delays first paint of content on every navigation |
| P6 | 149 KB of inline CSS on the home page, 9 to 11 stylesheets, 148 KB main stylesheet | Crawl results |
| P7 | Scripts from apps that are off or removed still load | See 3.4. `xhook@latest` from unpkg is an unpinned third-party script that intercepts all network requests |
| P8 | Custom fonts load from hardcoded CDN URLs in `custom.css` with no preload, while the unused Open Sans is preloaded instead | `custom.css`, `theme.liquid` |
| P9 | Product pages embed up to four YouTube iframes | Custom Liquid Shorts grid plus video section. Lazy but heavy once scrolled |
| P10 | 278 KB `instant-pixel-site` script in theme assets | Loads on the storefront from the theme's asset folder |

I did not run Lighthouse. The numbers above are measured payloads, not lab scores.

### 5.3 Accessibility (WCAG 2.1 AA)

| # | Problem | Criterion |
|---|---|---|
| A1 | Button text `#6b757d` on button `#bff5f2` is 3.93:1 | 1.4.3 (needs 4.5:1) |
| A2 | White text on the coral announcement bar `#f16162` is 3.17:1 at 13px | 1.4.3 |
| A3 | Body text `#6b757d` on white is 4.70:1, a bare pass. It fails on the `#f3f6ef` secondary background | 1.4.3 |
| A4 | Skip link is hidden below the desktop breakpoint (`hidden lg:block`) | 2.4.1 |
| A5 | `<main>` has `focus-none outline-none`, and focus styles are suppressed in places | 2.4.7 |
| A6 | Announcement bar and hero auto-rotate with no pause control | 2.2.2 |
| A7 | Tab-attention feature rewrites the page title when the tab loses focus | 2.4.2, and confusing for screen reader users |
| A8 | Icon links are named by icon ("icon-cart", "search") and the menu button has no clear name | 4.1.2, 2.4.4 |
| A9 | Content images pasted as HTML have generic alt text ("Banner image") and the trust icon banner is text inside an image | 1.1.1, 1.4.5 |
| A10 | Heading order is broken: three H1s on home, none on 11 landing pages, two on two pages | 1.3.1 |
| A11 | YouTube iframes titled "YouTube Short 1" | 4.1.2 |
| A12 | Chat button overlaps a primary control (C1) | 2.5.8 spirit, and blocks pointer users |

Not yet tested: full keyboard walk of the drawer, menu and filters, and a screen reader pass. Those belong in the build phase against the new theme.

### 5.4 SEO and structured data

- Yoast owns title, description, canonical and JSON-LD. Pages output Organization, WebSite, WebPage or ItemPage, BreadcrumbList. Product pages output `ProductGroup`. Collections output `CollectionPage`.
- The home page outputs **two organisation entities**: the theme's (`OnlineStore`, from `enable_organization_schema`) and Yoast's. One should go.
- The theme's organisation schema builds a second address object with no `@type`, and prints empty strings when fields are blank.
- Product microdata in the theme is off, which is correct given Yoast.
- I did not verify that `ProductGroup` carries `aggregateRating`, offers per variant, or subscription pricing. **(check in Rich Results Test)**
- `/pages/test` is live and in the sitemap, using the `extended-shelf-life-2` template.
- Template name typo is public in markup: `help-dessk`.
- `robots.txt.liquid` appends a second `User-agent: *` group with its own rules, which some crawlers treat as overriding the first. It also disallows one paginated URL by hand.
- H1 problems as in A10.
- Meta description and titles are Yoast-managed, not audited per page.

### 5.5 Dead code

- 39 sections are in no template. 27 snippets are orphaned.
- About 95 demo templates from Eurus presets, and 4 of the 5 section-group sets, are unused.
- 5 of the 8 AI-generated blocks are not in the header, footer or home page. I did not trace them through every page template.
- Dark mode, RTL stylesheet, 52 non-English locale files, store selector, event calendar, engraving, gift wrapping, shipping insurance, pre-order, B2B quick order, age verification: all present, all off.
- References to Okendo and Loox review metafields.
- Colour swatch setting still holds the demo store's paint colour list.
- Theme check errors are all in vendor code: 8 Liquid syntax errors in card snippets, 5 HTML structure errors, one invalid schema (`email-signup-banner`), one image without dimensions.

### 5.6 Things that block new ranges

| # | Blocker | Detail |
|---|---|---|
| R1 | One template per product | 43 product templates. Each holds its own benefit bullets, FAQ, videos, banners and sale pill as template content. A new product means cloning and re-entering all of it |
| R2 | Content that should be product data lives in templates | Benefit bullets, FAQ items, YouTube IDs, trust icon image and sale pill are typed into template blocks or pasted HTML |
| R3 | Find-your-gel products are entered by hand | Each gel is a block on the home page with goal keys. It cannot pick up new products or a second range |
| R4 | Sibling picker is tied to the option name "Choose your gel" | The label is also in the global swatch setting. Skincare needs a different label per range |
| R5 | Language is gel-specific throughout | "Find your gel", "Shop Sea Moss Gels", "Choose your gel", gel-only upsell heading and benefit filters |
| R6 | Hardcoded links | `/collections/all` as a fallback in six `nfs-*` sections, `/pages/quiz`, and absolute `https://www.naturesfarmersea.com/...` links in the announcement bar and slideshow |
| R7 | Styles are scattered | Brand fonts forced by `!important` in `custom.css`, inline `<style>` blocks inside template content, and 17 templates that hotlink CDN file URLs |
| R8 | No metaobjects | Nothing models a range, a benefit, an ingredient or an FAQ as reusable data |
| R9 | A hardcoded product handle | `snippets/shipping-protection.liquid` uses `all_products['shipping-protection']` (feature is off) |

---

## 6. Must-preserve checklist

Each item needs a home in the new theme or an explicit decision to drop it.

**Commerce**
- [ ] Appstle subscription widget on product pages, inside the product form, with all four delivery frequencies
- [ ] Sibling product picker ("Choose your gel") driven by `custom.sibling_collection` and `custom.sibling_name`
- [ ] "Choose your gel" line item property in the cart
- [ ] Size variant picker as buttons, and the "1000ml ships as 2 x 500ml" note
- [ ] Dynamic checkout buttons (Shop Pay and others) on the product page
- [ ] AJAX add to cart opening a cart drawer
- [ ] Cart drawer: quantity edit, remove, order note, discount code field, savings amount, upsell carousel, View Cart and Check out
- [ ] Cart page with the same functions
- [ ] Predictive search across products, pages, collections and articles
- [ ] Collection filtering (drawer), sorting and pagination
- [ ] Sale and sold-out labels on product cards
- [ ] Star ratings on cards and product pages
- [ ] Quick view from collection cards
- [ ] Gift card template and recipient form
- [ ] Wholesale templates and forms

**Content and features**
- [ ] Announcement bar with rotating messages and a link
- [ ] Home hero with badge, star line, two buttons and trust signals
- [ ] Find-your-gel benefit filter with add to cart
- [ ] Product page accordions from `custom.ingredients`, `custom.how_to_enjoy`, `custom.benefits`
- [ ] Product benefit bullets, sale pill, trust icons, per-product FAQ, videos and YouTube Shorts
- [ ] Card subtitle (`custom.selling_proposition`) and taste line (`custom.taste`)
- [ ] Featured collection, featured blog (recipes), founder quote, lab reports call to action, Instagram feed
- [ ] Clickable image popup on home
- [ ] Mobile menu extras: account link, Mini Taster Pack promo image, social icons
- [ ] Every page template in live use (2.4), including the two welcome email landing pages, SMS sign-up, free gel offer, lab reports, kids range, Hydrate & Glow and the expo page
- [ ] Blog and article templates with table of contents
- [ ] The `^` claim footnote markers in copy, exactly as written

**Integrations**
- [ ] Appstle, Judge.me (core, product widget, home widget), Klaviyo, Gorgias, Yoast, Instafeed, Globo forms, Popupsmart, currency converter: every embed that is on today
- [ ] App block support (`@app`) in product, home, page and cart sections
- [ ] Shopify Forms block on wholesale registration, Collabs block on the collab page
- [ ] Recharge blocks, until confirmed retired
- [ ] Google tag, Meta pixel and Shopify web pixels keep firing (they are app-side, so the standard product form and cart events are what matter)
- [ ] Yoast as the single source of meta tags and schema
- [ ] `robots.txt.liquid` rules and `llms.txt.liquid`
- [ ] `main#MainContent` and standard product form markup

**Settings**
- [ ] Social links, contact email, favicon, logo, checkout colours
- [ ] Low stock threshold, breadcrumbs

---

## 7. Questions for Wes, Chris and Steve

1. **Recharge or Appstle?** Appstle is live. Recharge blocks and scripts are still present. Is Recharge retired, and are there any subscribers left on it?
2. **Which apps are still wanted?** ICU In-Cart Upsell, Elfsight, Reputon, Giraffly Trust, Poptin, TK product tabs, Popupsmart, the currency converter, and both chat tools. Each one kept costs load time.
3. **One chat tool or two?** Gorgias and Shopify Inbox are both switched on.
4. **What is the real subscription saving?** 10%, 15% or up to 20%. The new theme should say it one way.
5. **Free shipping threshold.** Is there one, and what is it? A bar in the cart is one of the simplest AOV levers.
6. **The unpublished "2026 Skincare Range" theme.** Should I audit it too? It may hold skincare templates or content worth carrying over.
7. **Quick view, voice search, tab-attention messages, page transition.** These are on today. I will keep them unless told otherwise, but the last two hurt accessibility and speed and I would recommend dropping them.
8. **Wholesale.** Is the B2B flow active and does it need to carry over as is?
9. **Metafield definitions.** A screenshot or export of Settings, Custom data would let me confirm section 2.5 and plan the multi-range data model on what already exists.
