# Preservation report

Nature's Farmer Sea theme rebuild, Phase 3. Written 8 December 2026.

This report walks the must-preserve checklist from `AUDIT.md` section 6 line by line and says where each item now lives, what changed, and what still needs a decision. Nothing on the live theme was touched. The new theme is in `theme/` and is uploaded to the store as an unpublished theme named **NFS 2026 rebuild (review)**.

- Preview: https://natures-farmer-sea.myshopify.com?preview_theme_id=181966536897
- Editor: https://natures-farmer-sea.myshopify.com/admin/themes/181966536897/editor

## 1. Where things stand

| | |
|---|---|
| Files in the new theme | 143 |
| `shopify theme check` | 0 errors, 15 warnings (none affect shoppers; listed in section 8) |
| Live pages swept on the preview | 68, at phone and desktop width |
| Pages with a Liquid error | 0 |
| Pages with sideways scrolling | 0 |
| Live templates rebuilt on the new sections | 47 (27 page, 13 product, 3 collection, 3 article, 1 blog) |
| Sections kept as they are on live | 250 |
| Sections that changed in some way | 21 (section 5) |
| Sections not carried | 4 (section 4) |
| Sections switched off on live, so not rebuilt | 167 |

Status words used below:

- **Kept** means it is in the new theme and I tested it on the preview.
- **Kept, not tested** means it is built but I could not exercise it end to end (the reason is given).
- **Changed** means it is there but behaves or looks different. The difference is described.
- **Awaiting decision** means it is not in the new theme yet and I need a yes or no. These are collected in section 3.
- **Removed on your instruction** means you told me to take it out.

## 2. The checklist

### Commerce

| Item | Status | Where it lives and what I checked |
|---|---|---|
| Appstle subscription widget inside the product form, four frequencies | **Kept** | Appstle's app embed is carried across with its live settings. The widget lands inside the product form on its own row above quantity and Add to cart. All four frequencies showed on The OG. |
| Sibling product picker ("Choose your gel") | **Kept** | `Sibling picker` block on the product page, reading `custom.sibling_collection` and `custom.sibling_name`. |
| "Choose your gel" line item property | **Kept** | Added to the cart with the product and shown on the cart line. Checked in the drawer and on the cart page. |
| Size variant buttons and the "1000ml ships as 2 x 500ml" note | **Kept** | Sizes are pill buttons. The note is part of each product's description, which shows unchanged. |
| Dynamic checkout buttons (Shop Pay and others) | **Kept** | Shown under Add to cart. A setting on the Buy buttons block turns them off. |
| AJAX add to cart opening the cart drawer | **Kept** | Tested on phone and desktop. |
| Cart drawer: quantity, remove, note, discount code, savings, upsell row, View cart, Checkout | **Kept** | All present. The upsell row reads from the Sea Moss Gels collection ("You'll love this too") and can be pointed elsewhere in Theme settings, Cart. The drawer also shows a progress bar for the live Buy 3 Get 1 Free (4 items) and Buy 5 Get 2 Free (7 items) offers, worded for gels and counting gels only. Subscription items are not counted, as the discounts skip them. |
| Cart page with the same functions | **Kept** | Same parts as the drawer. |
| Predictive search across products, pages, collections and articles | **Kept** | Rebuilt 18 Dec after the live theme: results as you type in the header and on the results page, with suggestions, voice search (Chrome) and the typed prompts. Same search as live; phones show 6 results, not 3, so articles and pages are not squeezed out. The results page has filters and sorting. Not carried over: the vendor line and the list view |
| Collection filtering (drawer), sorting and pagination | **Kept** | Filters update the grid without a page reload, active filters show as removable pills. |
| Sale and sold-out labels on cards | **Kept** | |
| Star ratings on cards and product pages | **Kept** | Read from Judge.me's rating metafields. The product page rating links down to the reviews. |
| Quick view from collection cards | **Kept** | Restyled to match V7. |
| Gift card template and recipient form | **Kept, not tested** | Gift card page with QR code is built. Recipient fields show on gift card products. I did not buy a gift card to see the final page. |
| Wholesale templates and forms | **Kept, not tested** | `page.wholesale`, `page.wholesale-interest` and `collection.wholesale` are rebuilt with their Globo form blocks. The wholesale order grid is copied across as written and only shows to logged-in B2B customers, so I could not see it render. Please test with a wholesale login. |

### Content and features

| Item | Status | Where it lives and what I checked |
|---|---|---|
| Announcement bar with rotating messages and a link | **Kept** | The four live messages in the live order, with the Hydrate & Glow link. |
| Home hero with badge, star line, two buttons and trust signals | **Changed** | Follows V7: headline, one button, star line and award line. The hero supports a second button and a badge; V7 does not use them. |
| Find-your-gel benefit filter with add to cart | **Changed** | On the homepage V7 replaces it with the benefit tabs (Bestsellers, Skin, Gut, Energy, Metabolism). The original section is copied across as written and still runs on the educational landing page. It can be added back to the homepage from the editor. |
| Product page accordions from `custom.ingredients`, `custom.how_to_enjoy`, `custom.benefits` | **Kept** | |
| Benefit bullets, sale pill, trust icons, per-product FAQ, videos and YouTube Shorts | **Kept** | Bullets read `custom.bullets` when set, otherwise the text typed in the block. FAQs read `custom.faqs` when set, otherwise the four live questions. Videos read `custom.video_ids`. |
| Card subtitle (`custom.selling_proposition`) and taste line (`custom.taste`) | **Kept** | |
| Featured collection, featured blog (recipes), lab reports call to action, Instagram feed | **Kept** | Instagram feed stays on the homepage, as you asked. |
| Founder quote | **Removed on your instruction** | Easy to add back as an Image with text section. |
| "How much should you start with?" mix builder | **Removed on your instruction** | |
| Clickable image popup on home | **Awaiting decision** | See 3.3. |
| Mobile menu extras: account link, Mini Taster Pack promo image, social icons | **Kept** | |
| Every page template in live use | **Kept**, with the changes in section 5 | Both welcome email pages, SMS sign-up, free gel offer, lab reports, kids range, Hydrate & Glow and the expo page all load on the preview with their content. |
| Blog and article templates with table of contents | **Kept** | The table of contents builds itself from each article's subheadings. |
| The `^` claim footnote markers, exactly as written | **Kept** | Copy was moved across unedited. The footnote line itself is one Theme setting, shown wherever a section has "Show the ^ claims footnote" ticked. |

### Integrations

| Item | Status | Notes |
|---|---|---|
| Appstle, Judge.me, Klaviyo, Gorgias, Yoast, Instafeed, Globo forms, Popupsmart, currency converter | **Kept** | Every app embed is copied from the live theme with the same on or off state. On the preview I saw Appstle, Judge.me, Klaviyo, the chat button and the currency switcher load. |
| App block support in product, home, page and cart sections | **Kept** | Also in the customer account page and in a general Apps section. |
| Collabs block on the collab page | **Kept** | |
| Shopify Forms block on wholesale registration | **Not rebuilt** | The only template using it, `page.wholesale-rego-page`, has no page assigned to it on live, so it was not rebuilt. Say if you want it. |
| Recharge blocks | **Kept where still switched on** | Three product templates still have a live Recharge block, and they keep it. See 3.2. |
| Google tag, Meta pixel and Shopify web pixels | **Kept** | These are app-side. The new theme uses the standard product form and cart requests they listen for. |
| Yoast as the single source of meta tags and schema | **Kept** | The theme's own meta tags and product schema switch off while "An SEO app outputs meta tags" is ticked in Theme settings. I confirmed one title, one description and one canonical per page. |
| `robots.txt.liquid` rules and `llms.txt.liquid` | **Kept** | |
| `main#MainContent` and standard product form markup | **Kept** | |

### Settings

| Item | Status | Notes |
|---|---|---|
| Social links, contact email, favicon | **Kept** | |
| Logo | **Needs an asset** | The live logo file is dark, and the new header bar is Deep Sea, so it would disappear. The header shows the shop name in Fraunces until a light logo is uploaded (Header, Logo). |
| Checkout colours | **Not in the theme** | Checkout branding is set in Shopify admin, not in theme files, so publishing this theme does not change it. |
| Low stock threshold, breadcrumbs | **Kept** | |

## 3. Decisions I still need

Nothing in this section has been dropped for good. Each one is either parked or kept until you answer.

### 3.1 Tab-title messages, page transition, scrolling text banner

I asked about these after the audit and after the design map and have no answer yet. They are **not in the new theme today**. My recommendation is still to leave them out: tab-title messages and the page transition both cost speed and accessibility, and V7 has no tickers. If you want any of them, tell me which and I will build them.

The one scrolling banner in a live page (New Zealand info) currently shows as a single still line.

### 3.2 Recharge

You confirmed subscriptions run on Appstle. Three product templates still carry a live Recharge widget, and `product.recharge-bundle` carries the Recharge bundle widget. I kept all four so that nobody still billed through Recharge loses their page. If Recharge is fully retired, I will remove them.

### 3.3 Easter clickable popup

The live homepage and the sustainability page carry a clickable image popup with an Easter code. The block is copied into the new theme and available in the editor, but I have not placed it, because it looks seasonal and expired. Tell me if it should go back on.

### 3.4 The subscription page

`page.subscription` on live includes a comparison table, a highlight text block and a product bundle picker that look like leftover Eurus demo content. These three are not carried. If the page is in real use and those parts matter, I will rebuild them.

### 3.5 Still open from the audit

- Free shipping threshold, if there is one. I have not built a cart progress bar, because there is no number to put on it yet.
- Burleigh Heads or Brisbane, and the registered business name, for the footer.
- Whether Gorgias and Shopify Inbox should both stay on.

## 4. Not carried

| Template | Section | Why |
|---|---|---|
| `page.sustainability` | clickable-popup | Easter code popup, see 3.3 |
| `page.subscription` | comparison-table | See 3.4 |
| `page.subscription` | highlight-text-with-image | See 3.4 |
| `page.subscription` | products-bundle | See 3.4 |

## 5. What changed on the rebuilt pages

| Page | What is different |
|---|---|
| About sea moss, Black Friday flash, Kids range, New Zealand info | Slideshows no longer rotate by themselves. Shoppers swipe or use the arrows. Auto-rotation fails accessibility rules and hides content. |
| Educational landing page, Hydrate & Glow | The hero's rotating headline words show the first word only. The sale countdown is gone because its deadline had already passed. |
| Educational landing page, New Zealand info, Welcome (subscriber), Sea moss no-claims collection | A video beside text is now a video with the text under it. |
| Kids range, Magnet info, Sale SMS, both Welcome pages, Sea moss quiz, Subscription | The hover-to-reveal steps list now shows every step at once, which also works on phones. |
| Welcome (subscriber) | The Eurus tabs are stacked image and text rows. |
| New Zealand info | Scrolling text is one still line, see 3.1. |
| Lab reports | The page title now shows, because the page had no main heading. |
| Recipes blog | Infinite scroll is numbered pages. |
| Account login and register | The store uses Shopify's new customer accounts, so these addresses hand over to Shopify's own sign-in page, same as live. |

### Pages with no main heading

These have no `H1` on live and still have none, because adding one would mean writing a headline for you: Collabs, Help desk, Our ingredients, Our results, Sea moss quiz, Subscription, and the Recharge bundle product. Each can be fixed in the editor by ticking "This is the page's main heading" on the first heading.

Two pages have two main headings because the page content typed in Shopify admin starts with its own large heading: "A Fresh Start for Nature's Farmer Sea" and "Contact Us / Support". Changing the first heading in the page content to Heading 2 fixes it.

## 6. Placeholders to fill

I did not invent claims or copy. Anything in square brackets on the homepage is a placeholder:

- Image headline section: `[Headline words]`
- Steps section ("How to take it"): `[Way one]`, `[Way two]`, `[Way three]` and their text
- Benefit tabs Skin, Gut, Energy and Metabolism have no collection assigned yet, so only Bestsellers shows products. Assign a collection to each tab in the editor.

## 7. Before this theme is published

1. Answer the decisions in section 3.
2. Upload a light version of the logo (Header, Logo).
3. Assign collections to the four empty benefit tabs and fill the placeholders in section 6.
4. Create the Range entries and the new product metafield definitions described in `RANGE-LAUNCH-GUIDE.md`. Until then the homepage range tiles use the three tiles typed into the section, and product cards fall back to the product photo.
5. Log in as a wholesale customer on the preview and check the wholesale order grid and forms.
6. Place one real test order on the preview with a subscription, and one with a discount code, to confirm Appstle, Klaviyo and the pixels record it.
7. Check Judge.me, Instafeed and the Globo forms in the editor: app blocks sometimes need to be re-saved once on a new theme.
8. Publish at a quiet time and keep the current theme unpublished as a fallback.

## 8. Theme check warnings

All 15 are warnings, not errors:

- Video thumbnails load from YouTube's image server when a video has no cover image uploaded.
- The hero image is preloaded with a hand-written tag so it works with responsive sizes.
- A handful of unused variable assignments, most of them inside the sections copied across from the live theme as written.

## 9. How the live templates were rebuilt

`tools/convert_templates.py` reads the live theme's templates and writes the new ones, so the work can be repeated if the live theme changes before launch. `tools/conversion-report.json` holds the line-by-line result behind sections 4 and 5.

## Changes from the V7 match (December 2026)

- **Taste line on product cards** is now hidden by default, as in V7. Turn it back on in Theme settings, Product cards, "Show taste".
- **Video review cards** no longer carry a buy row. Each video ends with a "Shop {product}" link instead, and written quotes now sit in their own cards beside the videos (V7 layout).
- **"See all reviews" button** is hidden until a link is set: the store has no reviews page yet. Add one in the theme editor, Video reviews section, Button link.
- **Mix-your-own section ("How much should you start with?")** stays out, functionality included, as asked.
- Nothing else was removed.
