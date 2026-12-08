# How to launch a new range

For Nature's Farmer Sea, on the rebuilt theme. No code is needed for any step here. Everything happens in Shopify admin and the theme editor.

The skincare range is used as the worked example.

## The idea in one paragraph

The theme has one product page and one collection page for every product. What makes a skincare product look and read differently from a gel is the data on the product, not a separate template. So launching a range means: make the products, describe the range once, fill in a handful of fields per product, and add the range to the menu.

## One-time setup (do this once, before the first new range)

These definitions do not exist in the store yet. Until they do, the theme quietly falls back: range tiles come from the three typed into the homepage section, and product cards use the product photo with no tint.

### A. Three metaobject definitions

Go to **Settings, Custom data, Metaobjects, Add definition**. Type the field keys exactly as shown, in lower case. Turn on **Storefronts access** for each definition.

**Range** (type must be `range`)

| Field name | Key | Type |
|---|---|---|
| Name | `name` | Single line text |
| Tagline | `tagline` | Single line text |
| Collection | `collection` | Collection reference |
| Tile image | `image` | File (image) |
| Image description | `image_alt` | Single line text |
| Button label | `button_label` | Single line text |
| Picker label | `sibling_label` | Single line text |
| Sort order | `sort_order` | Integer |

**Benefit** (type `benefit`)

| Field name | Key | Type |
|---|---|---|
| Name | `name` | Single line text, for example "Gut" |
| Claim | `claim` | Single line text, for example "Helps your gut with digestion^" |

**FAQ item** (type `faq_item`)

| Field name | Key | Type |
|---|---|---|
| Question | `question` | Single line text |
| Answer | `answer` | Rich text |

### B. Product metafield definitions

Go to **Settings, Custom data, Products, Add definition**. Namespace and key must match exactly.

| Name | Namespace and key | Type | What it does |
|---|---|---|---|
| Range | `custom.range` | Metaobject reference, Range | Range name above the product title, and the picker label |
| Primary benefit | `custom.primary_benefit` | Metaobject reference, Benefit | Pill and claim line on the product card |
| Tile colour | `custom.tile_colour` | Colour | Tint behind the product on cards, quick view and the product gallery |
| Tile image | `custom.tile_image` | File (image) | Optional cut-out for the card. Falls back to the first product photo |
| Hover image | `custom.hover_image` | File (image) | Optional second image on hover. Falls back to the second product photo |
| Bullets | `custom.bullets` | Single line text, list | Benefit bullets on the product page |
| Advisory note | `custom.advisory_note` | Single line text | A note that always shows, for example pregnancy and breastfeeding advice |
| FAQs | `custom.faqs` | Metaobject reference, FAQ item, list | The product's own questions and answers |
| Video IDs | `custom.video_ids` | Single line text, list | YouTube video IDs for the video row (the part after `v=` or `shorts/`) |

These already exist and are reused as they are: `custom.ingredients`, `custom.how_to_enjoy`, `custom.benefits`, `custom.taste`, `custom.selling_proposition`, `custom.sibling_collection`, `custom.sibling_name`.

### C. Range entries for what you sell today

Go to **Content, Metaobjects, Range, Add entry** and make one each for Sea Moss Gels, Skincare and Supplements, with sort order 1, 2, 3. From then on the homepage "Shop by range" tiles come from these entries.

## Launching a range, step by step

### 1. Create the products

Create each product as normal. For each one fill in:

- Title, description, photos, price, sizes.
- **Range**: pick the range entry (you will make it in step 3, so come back to this, or make the entry first).
- **Tile colour**: the soft tint for its card.
- **Bullets**: three or four short benefit lines.
- **Taste** only if it applies. Leave it empty for skincare and the taste line hides itself.
- **Ingredients, How to enjoy, Benefits**: these fill the three accordions. Any left empty is hidden.
- **Advisory note**, **FAQs**, **Video IDs** if you have them.

Bulk editing saves time here: on the Products list, select the products, choose **Bulk edit**, then **Columns** and add the metafields.

Only write claims that have been approved. Where a claim needs the footnote, end it with `^`, the same as on the gels.

### 2. Create the collection

Make one collection for the range, for example "Skincare". This is the range's landing page, and it gets filters, sorting and quick view automatically.

If the collection page should carry a banner image, add a collection image.

### 3. Add the Range entry

**Content, Metaobjects, Range, Add entry.**

- Name: Skincare
- Tagline: one short line
- Collection: the one from step 2
- Tile image and its description
- Button label: for example "Shop skincare"
- Picker label: for example "Choose your product". This replaces "Choose your gel" on the product page for this range.
- Sort order: where the tile sits on the homepage

Save. The range tile now shows on the homepage.

### 4. Link the products to each other (optional)

The picker that lets a shopper hop between The OG, Glow State and so on works for any range.

On each product set:

- **Sibling collection** (`custom.sibling_collection`): the range's collection.
- **Sibling name** (`custom.sibling_name`): the short name for the pill, for example "Cleanser".

Leave both empty and the picker does not show.

### 5. Subscriptions

In the Appstle app, add the new products to a subscription plan (or make a new plan if the discount tiers differ). The widget then appears on those product pages by itself. Nothing in the theme needs changing.

### 6. Add the range to the menu

**Content, Menus, Menu 2025.** Add the collection under Shop.

To show the range's products as tinted tiles inside the desktop dropdown, open the theme editor, select **Header**, add a **Menu panel: products** block, type the menu item it belongs to (for example "Shop") and pick the collection.

Add it to the footer Shop menu (`shop-25`) as well if you want it there.

### 7. Feature it on the homepage (optional)

In the theme editor, on the homepage:

- **Featured collection** section: pick the new collection for a row of its products.
- **Featured product** section: for one hero product with its own buy button.
- **Benefit tabs**: add a tab and point it at a collection.
- **Announcement bar**: add a message with a link to the range.

### 8. A different product page layout (only if needed)

Most ranges will not need this. If skincare pages need sections in a different order, or an extra section the gels do not have:

1. Theme editor, open any product, use the template dropdown at the top, **Create template**, name it `skincare`, based on the default product.
2. Rearrange or add sections.
3. Assign the template to the skincare products (product page in admin, **Theme template**). Bulk edit can do this for many products at once.

Keep alternates to a minimum. Every extra template is one more place to update later.

### 9. Check before announcing

- Open two of the new products on a phone. Check photos, price, picker, subscription widget, accordions and the sticky Add to cart bar.
- Add one to the cart and confirm the drawer, any discount and the checkout.
- Open the collection and try a filter.
- Confirm reviews: Judge.me shows the review widget as soon as the product exists, and stars appear on cards after the first review.
- Search for the range name in the site search.

## What does not update by itself

- **Menus.** Shopify menus are edited by hand (step 6).
- **The claims footnote.** There is one footnote line for the whole store (Theme settings, Claims and notes). Each section has a tick box for whether to show it. If a new range needs different footnote wording, tell me and I will make it per range.
- **Homepage features** beyond the range tile (step 7).
- **Yoast.** Set the SEO title and description for the new collection and products in Yoast as usual.

## Quick reference

| I want to | Where |
|---|---|
| Change a range's tile, tagline or order on the homepage | Content, Metaobjects, Range |
| Change the tint behind a product | Product, Tile colour |
| Change the pill on a product card | Product, Primary benefit (falls back to Selling proposition) |
| Change the bullets on a product page | Product, Bullets |
| Add a product FAQ | Content, Metaobjects, FAQ item, then add it to the product's FAQs |
| Add videos to a product | Product, Video IDs |
| Hide the range name above a product title | Theme editor, product page, Title block |
| Change "Choose your gel" for one range | That range's Picker label |
