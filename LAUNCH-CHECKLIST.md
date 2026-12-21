# Launch checklist

Nature's Farmer Sea theme, audited Tuesday 15 December 2026. Target: publish Monday 21 December.

Audited: the unpublished theme "NFS 2026 rebuild (review)" (id 181966536897) on desktop (1728px) and phone (375px), every page in the sitemap (156 URLs), the theme code, and the Highseller reference store.

**Who:** `Wes` = needs Shopify admin or a decision. `Claude` = theme code, can be done in a session. `Owners` = Chris and Steve.

## Where it stands

| Area | State |
|---|---|
| Homepage | Close. Three placeholders, one empty section, one sold-out feature |
| Shop menu, collection pages, Shop All | Good. Goal pages added 19 Dec |
| Skincare product pages | Good. Thin photo galleries (1 to 2 photos each) |
| Gel product pages | Trimmed 15 Dec to the new sections only. Buy area photo stack is still long |
| Cart and cart drawer | Working. Plain next to the reference |
| Search | Fixed 15 Dec: header icon added |
| Reviews | Showing on the gels, 17 Dec, through a stand-in. Old gel reviews still need linking in Judge.me |
| Help and Contact pages | Show "404 This page could not be found", on the live site too (Gorgias) |
| About, Sustainability, landing pages | Working, still in the old theme's look |
| Code health | 0 Liquid errors, 0 theme check errors (19 warnings), no sideways scroll |

## Pre-launch sweep, Monday 21 December

Second full pass of the review theme: 162 URLs fetched (whole sitemap plus cart, search, 404, policies and goal pages), every internal link followed, 29 page types rendered at 1728px and 17 at 375px, and add to cart, cart drawer and the first checkout step tried on a phone-sized screen. Theme check: 0 errors, 27 warnings (style only).

**Clean:** no Liquid errors, no sideways scroll, no broken images and no script errors on any page checked. Add to cart, the drawer's offer bar and "Go to checkout" all work; checkout opens with the new logo. Homepage placeholders from the 15 Dec list no longer show.

### Fixed in the theme today
- [x] Every plain page (Privacy Policy, Terms, Shipping & Returns, Data Deletion, SMS Club) ended with "Wholesale ordering. Please sign in with your wholesale account". The order grid sits in the default page template; it now shows on Wholesale Quick Order only (section setting "Only show on"). The live theme has the same fault
- [x] "Translation missing: en.Send" on the button of four landing page forms (both Welcome pages, Naturally Good Expo, Subscription magnet). The success message and the password page heading had the same fault
- [x] Those four forms also showed the old theme's demo details, "+1234567890" and "75 9th Ave, New York". Removed
- [x] 13 "How it works" and subscription links (homepage trust row, 12 product templates) went to `/pages/subscription`, which is a 404. They now open the FAQ at "Offers and subscriptions", and FAQ topic links from other pages now land on their topic
- [x] Pages whose content starts with its own main heading (Sea Moss Skincare) no longer print a second `H1` above it
- [x] The empty Instagram band on the homepage now closes up while Instafeed has nothing to show, and opens again when it does. Same for any other app section that renders nothing

### New flags
- [x] **Footer "Make Your Own" link was dead on every page.** Removed from the LEARN 25 menu, 21 Dec. `/pages/create` is still a 404, and the live theme's header still links to it through "CREATE" in Main menu 23: that goes away when the new theme is published, or remove it from that menu now. `Wes`
- [x] **Blog posts linked to ten retired product addresses that 404'd** (33 links in 20 or so articles), on the live site too. Ten URL redirects added in Shopify on 21 Dec; every old address now lands on the current product (the raw sea moss one on Shop All, as raw sea moss is no longer sold). Three of the old addresses already had a redirect pointing at another retired address, so those got a second hop (`/products/sea-moss-gel-green-warrior`, `/products/sea-moss-gel-purple-butterfly`, `/products/raw-sea-moss-irish`) and the old ones were left as they were
- [x] `/pages/contact-us` and `/pages/contact` both redirected to Help Desk. The `/pages/contact` redirect now points at Contact Us / Support (21 Dec), and `/pages/contact-us` follows it
- [x] `/pages/test` was published and in the sitemap. Set to hidden, 21 Dec
- [ ] The "SEA MOSS QUIZ" button on the New Zealand interest page goes to `/pages/sea-moss-quiz`, a 404. Restore the quiz page or say what the button should open. `Wes`
- [x] Six internal collections taken off the Online Store, 21 Dec: Launch 2026, Buy 1 Get 1 FREE OG, Plant Medicine, Gift Cards, Home Page and "Choose Sea Moss Gels". Nothing links to them and neither theme uses them; they still exist in admin, so discounts and apps that use them keep working
- [ ] Kids, Raw Sea Moss and Bundles collections are still public with 0 products. Left alone: three blog posts link to Raw Sea Moss, both themes' templates point at Raw Sea Moss and Bundles, and Kids is in the shared Shop menu. Hide them (with a redirect to Shop All) or leave until the ranges return. `Wes` decides
- [x] Meta descriptions added to the four goal collections, the Hydrate & Glow collection and Welcome to Sea Moss, 21 Dec
- [ ] Still no meta description on Kids Range, the Hydrate & Glow page, Wholesale interest and SMS Club: each has a content problem to fix first (see the page flags above). Adds to the 12 listed in section 3. `Wes`
- [x] Privacy policy page (`/pages/privacy-policy`): the allaboutcookies.org link pointed into Shopify admin. Fixed, 21 Dec
- [ ] The same link in the store policy (`/policies/privacy-policy`, Settings, Policies) is still broken: Wes's login cannot open that policy. Change the link to `https://www.allaboutcookies.org`. `Owners`
- [ ] Settings, Policies marks two policies "Required" with none set: Contact information and Purchase options cancellation policy (the one shown to subscription buyers). `Owners`
- [ ] `/pages/kids-range` shows empty product slots ("Product title $0.00, Product description will appear here") now the kids gels are gone. Hide the page or say what it should show. `Wes`
- [ ] `/pages/wholesale-interest-form` shows the Hydrate & Glow teaser ("A year in the making and it's nearly time...") instead of a wholesale form, and `/pages/hydrate-glow` still carries that pre-launch teaser though the product is on sale. Check which template each page is on. `Wes`
- [ ] `/pages/sms-club-registration` is an empty page. `Wes`
- [ ] Checkout: "Email me with news and offers" is ticked by default. Under the Spam Act consent should be the shopper's own choice; set it to unticked in Settings, Checkout, Marketing options. `Owners`
- [ ] Phone: the Gorgias chat button sits over the delivery card on product pages and over buttons on Sea Moss Skincare. Move it lower or shrink it in Gorgias (Chat, Appearance, position offset). `Wes`
- [ ] Announcement bar still leads with Hydrate & Glow and has no Christmas last-order date (both open since 15 Dec). `Wes`
- [ ] Nine photos in the theme's assets are no longer used (1.7 MB: three old hero shots, More energy goal tile, two help tiles, a Shop All banner, a Hydrate & Glow banner, a recipe loaf). Harmless; delete if none are coming back. `Wes` decides, `Claude` removes

### Still not checked
- A completed order, subscription sign-up and discount code (section 1, test orders)
- Wholesale grid as a signed-in wholesale customer
- Customer account pages (new customer accounts are hosted by Shopify, outside the theme)
- Phone PageSpeed score (needs the theme published)

## 1. Blockers: must be fixed before publishing

- [ ] **Link the gels' old reviews to the current products in Judge.me.** The reviews sit on the old gel listings, which were replaced by new ones (six gels: The OG, Glow State, Blue Tongue Wizard, Green Warrior, Purple Butterfly, Ginger Ninja). In Judge.me, Product Groups: put each old listing in a group with its current product. The old Glow State and Blue Tongue Wizard look to be in Beauty Biome's group already, and a product can only be in one group. Until then those pages show "Reviews for other products" (Judge.me's own setting, on since 17 Dec), which gives way by itself once a product has reviews. `Wes`
- [ ] **No star rating near the product title or on cards.** The theme prints stars as soon as a product has reviews, so this clears with the item above
- [ ] **Help and Contact pages are broken. Not a theme fault: the live theme shows the same.** `/pages/help-desk` and `/pages/contact` render "404 This page could not be found". The page loads the Gorgias help centre (id `elo1s5qh`) and Gorgias answers 404. Check in Gorgias that the help centre is published, or repoint "Help" at `/pages/faqs` and `/pages/contact-us`, which both work. `Wes`
- [x] **Goal collections did not exist.** Created 19 Dec: Gut health (3 products), Skin health (8), Hydration (1) and Daily wellness (5), on the Online Store channel only. Each fills itself from the product tag of the same name, so tag a product to add it, then drag it into place in the collection. Hydration is `/collections/hydration`. The Hydrate & Glow product collection moved from that address to `/collections/hydrate-and-glow`
- [x] **No search in the header.** Added 15 Dec: a search icon on desktop and phone opens a one-field sheet that goes to the results page. The larger search panel removed on 8 Dec was not brought back. Rebuilt 18 Dec with results as you type, after the live theme
- [x] **Homepage placeholders:**
  - [x] Four video review cards say `[Customer name]`. Supply names or drop the name line. `Wes`. No longer on the page, 21 Dec
  - [x] FAQ "Does it contain any allergens?" answer is `[Answer]`. `Wes`. No longer on the page, 21 Dec
  - [x] FAQ shipping answer contains `[Shipping cost]`. `Wes`. No longer on the page, 21 Dec
- [ ] **`/pages/create` (Make Your Own, linked in the footer)** shows three bracketed photo placeholders. `Wes` to supply photos or `Claude` to remove the tiles
- [ ] **Instagram section is empty** on the homepage: a 160px blank band above the footer. Re-save Instafeed on this theme or remove the section. `Wes`
- [ ] **Capsules are sold out** but have a full homepage section with a greyed "Sold out" button. Restock date, swap the feature, or hide until back. `Wes` decides
- [ ] **Skincare bundle countdown** ends 31 Dec 2026 and is labelled "Limited-time offer". Confirm a real offer exists in Shopify for it, or switch the section to plain showcase. `Wes`
- [ ] **Test orders on the preview:** one-off gel, subscription (Appstle), skincare, Buy 3 Get 1 Free, a discount code (MOSS10). Confirm Klaviyo, pixels and order emails fire. `Wes`
- [ ] **Assign the new page templates, then remove the pre-launch switch.** A page's template choice is shop-wide, so until launch the review theme reloads these pages with `?view=` (`snippets/prelaunch-page-templates.liquid`). Right after publishing, in Online Store, Pages, set Theme template: Contact Us / Support to `contact-support`, A Fresh Start to `fresh-start`, Retail Locations to `retail-locations`, Help Desk to `faq` (the `/pages/faqs` redirect lands there; or create a `faqs` page on the `faq` template and delete that redirect). Then delete the snippet and its render in `layout/theme.liquid`. `Wes` assigns, `Claude` removes
- [ ] **Owner sign-off.** `Owners`

## 2. Cohesion: what stops it looking A+

### Gel product pages
- [x] Page trimmed 15 Dec from 15 sections to 11 (15,700px to 13,200px on desktop). Kept the Highseller run: buy area, ticker, wide carousel, detail showcase, routine cards, award grid, video reviews, reviews, FAQ, you may also like, trust row. Switched off, not deleted: "Ingredients We Use" FAQ, "What is Sea Moss?" banner, large video, product banner pictures, "SHOP ALL SEA MOSS" button. Turn any back on in the theme editor
- [x] Two FAQ blocks merged to one: the ingredients list stays in the "Ingredients" accordion beside the buy button
- [x] Three raw YouTube embeds replaced with the Video reviews section, same videos
- [ ] Still long because the buy area stacks 7 photos (5,500px). Shorter option: a two-column photo grid or a slider. `Wes` decides
- [ ] The wide carousel, detail showcase and award grid repeat the same points (zero ocean taste, lab tested, ocean-harvested). Dropping one would tighten the page. `Wes` decides
- [ ] Product titles read "Sea Moss Gel - The OG" on the page and in the cart, "The OG" on cards. Pick one form. `Wes` decides, `Claude` applies
- [x] Sold-out products now come last in "You may also like" and every other collection row, 15 Dec. A product page also no longer lists its own product there

### Skincare product pages
- [ ] Ocean Me Time has 1 photo, the other three have 2. Reference pages carry 5 or more. Add lifestyle, texture and ingredients shots. `Wes`
- [ ] No reviews section. Fine at launch with zero reviews; add a "be the first" request after first orders. `Wes` decides

### Homepage
- [x] Three-card trust row (shipping, secure checkout, subscribe and save) added above the footer, 15 Dec
- [ ] Announcement bar still leads with "NEW! Hydrate & Glow is here" while both Hydrate & Glow homepage sections are switched off. Lead with the skincare range instead, or switch a section back on. `Wes` decides
- [ ] Four switched-off sections sit in the homepage template (headline, two Hydrate & Glow, steps). Delete what will not return. `Claude`
- [ ] Recipe cards showed blank image areas on phone during the sweep. Re-check on a real phone. `Claude`

### Cart
- [x] Desktop cart page is now items left, order summary card right (stays in view while scrolling), 15 Dec
- [x] Payment icons added under Checkout on the cart page, 15 Dec
- [x] Cart drawer rebuilt after Highseller, 15 Dec: floating panel, progress bar, black footer, discount and note accordions
- [ ] Free shipping bar is built but off: shipping is still charged on a $180 order, so the drawer's bar counts towards Buy 3 Get 1 Free instead. To switch, set up a free rate in Shopify, then fill in Theme settings, Cart, "Free shipping from". `Wes`
- [x] Cart upsell titles use the same short name as product cards ("The OG"), 15 Dec. The benefit and taste lines stay: product cards carry a benefit line too

### Site-wide
- [x] Wording: every "made in Brisbane" and "Burleigh Heads" line now says Queensland (15 Dec). The street address on the Contact page keeps its suburb
- [ ] Brand name: footer copyright now reads "Nature's Farmer Sea" (15 Dec). Page titles still say "Natures": fix in Yoast and the store name. `Wes`
- [x] Footer now lists the store policies (refund, privacy, terms, shipping) beside the copyright, 15 Dec
- [ ] Footer still has no Contact link, ABN or business address. Add "Contact" (`/pages/contact-us`) to the Support menu in Shopify admin, and supply the ABN and address. `Wes`
- [x] 404 page now has a search box and four best sellers, 15 Dec
- [ ] Phone: chat button over the footer copyright. The footer already leaves room for it; the overlap seen in the audit looks caused by the preview bar. Re-check on a real phone after publishing. `Wes`
- [ ] Phone: product cards show two gallery arrows and a quick-view icon. Left as built: the arrows are the only way to see a product's other photos on a phone, as the gallery has no swipe. Removing them would drop that. `Wes` decides
- [x] Content pages pass, 15 Dec: photos beside text now alternate sides on About, Sustainability, About sea moss and Our ingredients; About's values read in sentence case; About's three raw YouTube embeds are now the Video reviews section
- [ ] Our results still uses a raw grid of 18+ YouTube embeds. The Video reviews section holds 12, so converting means choosing which to keep. `Wes` decides
- [ ] About sea moss ends with an old Google reviews widget and an uppercase "LEAVE A REVIEW" button. Keep, restyle or remove. `Wes` decides
- [ ] Card tags are uneven: some cards carry "Skin" or "Energy", others none. Fill for all or remove. `Wes` decides

## 3. SEO and accessibility

- [ ] `/collections/all` browser title is "Products Archive". Change in Yoast to "Shop All". `Wes`
- [x] `H1` added on Our ingredients and Our results, 15 Dec
- [ ] No `H1` on Help desk (waits on the Gorgias fix). Two `H1`s on "A Fresh Start": change the first heading in the page content to Heading 2 in Shopify admin. `Wes`
- [ ] No meta description on 12 landing pages (welcome, SMS sign-up, expo, Black Friday, NZ interest, collab, help desk). Add, or noindex the campaign ones. `Wes`
- [x] Images with no alt text, 15 Dec: traced to section photos (not product photos) that have no alt text saved in Shopify. The theme now marks them as decorative so screen readers skip them. 142 pages re-checked: 4 left, three of them Shopify's own video fallbacks and one in the page content of "Get a free sea moss gel"
- [ ] Optional: write alt text for the Hydrate & Glow section photos (11) in Content > Files, so they describe the product for search. `Wes`
- [ ] Retire dead campaign pages: Black Friday flash, Naturally Good Expo 2025. Redirect to home. `Wes`
- [x] Load check on the preview, desktop on a fast connection, 15 Dec: main image shows in 0.6 to 0.7s on home, The OG and Shop All; layout shift 0 to 0.02 (target under 0.1). The theme's own script is 40 KB; Shopify and the apps add about 6 MB uncompressed, most of it Shopify's checkout preload
- [ ] Phone score: PageSpeed cannot open an unpublished theme, so run it on home, The OG and Shop All straight after publishing. Target: phone LCP under 2.5s. `Claude`
- [ ] Globo form builder adds 184 KB of script to every page. If its forms are only on one or two pages, limit it in the app or remove it. `Wes`
- [x] Keyboard pass, 15 Dec: skip link, Shop menu, search, cart drawer, filters, quick view and product accordions all open, hold focus, close on Escape and return focus, with a visible focus ring. No unnamed buttons, links or fields in the theme on seven page types; text contrast passes on home, The OG and Shop All

## 4. Compliance: get a yes from the owners

- [ ] Health claims on gels ("Helps your gut with digestion^", "84% of customers felt improvements in their gut"). Food health claims in Australia fall under FSANZ Standard 1.2.7. Owners confirm each claim is substantiated and the `^` footnote shows wherever a claim does. `Owners`
- [ ] Skincare copy stays cosmetic (hydrates, plumps the look of skin), nothing therapeutic. Never "all natural" or "vegan" for the range. `Owners`
- [ ] Review quotes and video testimonials are real customers with permission to use. `Owners`
- [ ] "Loved by 250,000+ Australians" and "5x award winning": have the source to hand. `Owners`

## 5. Shopify admin: outside the theme

- [ ] Re-save each app on the new theme: Judge.me, Appstle, Klaviyo, Gorgias, Instafeed, Globo forms. `Wes`
- [ ] Decide Gorgias or Shopify Inbox. Both chat embeds are on. `Wes`
- [ ] Recharge: confirm nobody is still billed through it, then remove its blocks from four product templates. `Wes` confirms, `Claude` removes
- [ ] Wholesale: log in as a wholesale customer on the preview, check the order grid and forms. `Wes`
- [ ] Checkout branding (logo, colours, fonts) matches the new theme. Set in admin, Settings, Checkout. `Wes`
- [ ] Order and shipping notification emails carry the new logo and colours. `Wes`
- [ ] Shipping rates and Christmas cut-off. Gels ship Monday to Friday: add the last-order date to the announcement bar before launch. `Wes`
- [ ] New skincare products appear on Shop All (they need the `Skincare` tag) and have weights set for shipping. `Wes`
- [ ] Still-open decisions from the preservation report: Easter popup (recommend remove), tab-title messages, page transition, scrolling banner (recommend leave out). `Wes`

## 6. Publish day

- [ ] Duplicate the current live theme as a dated backup
- [ ] Publish before 8am AEST, a low-traffic window
- [ ] Straight after: place one real order, check a subscription product, the cart drawer, search, the Help page, and one page on a phone
- [ ] Check analytics and pixels are recording within the hour
- [ ] Watch orders and chat for 24 hours. Roll back by republishing the backup if checkout or subscriptions misbehave

## Suggested order

| Day | Focus |
|---|---|
| Tue 15 | Wes: Judge.me reviews, Gorgias help centre, placeholder copy, capsule and Hydrate & Glow decisions. Claude: header search (done) |
| Wed 16 | Claude: gel product page trim, footer, homepage trust row, cart layout |
| Thu 17 | Claude: old-look pages pass, phone fixes, 404, SEO items. Wes: skincare photos, Yoast titles |
| Fri 18 | Wes: test orders, wholesale check, app re-saves, checkout and email branding. Claude: PageSpeed and keyboard pass |
| Sat 19 | Owners review the preview and the compliance list |
| Sun 20 | Fix sign-off notes. Freeze |
| Mon 21 | Publish |

## Not checked in this audit

- Checkout, payments and a completed order
- The wholesale order grid (needs a wholesale login)
- Gift card purchase flow
- Page speed scores
