"""Lay out every product template after Highseller's product page.

Buy column: rating above the title, a stock line before the options, reassurance rows after the buy button
grouped into one panel, a delivery banner, a "Product details" heading over the detail cards, and a
"Pair it with" card. Below the buy area: ticker, wide image carousel, feature showcase, portrait cards,
award bento grid and reassurance cards, slotted around each template's own sections. FAQs become centred
cards. Safe to run twice: blocks and sections it adds are skipped when already there.
Run from the repo root: python3 tools/pdp_highseller.py
"""
import json, glob, os

ROOT = os.path.join(os.path.dirname(__file__), '..', 'theme', 'templates')
GEL_SKIP = {'product.hydrate-glow.json', 'product.mystery-box.json'}

TICKER = {"type": "ticker", "blocks": {
    "t1": {"type": "item", "settings": {"icon": "sparkle", "text": "Made fresh to order"}},
    "t2": {"type": "item", "settings": {"icon": "pin", "text": "Hand-crafted in Queensland"}},
    "t3": {"type": "item", "settings": {"icon": "wave", "text": "Zero ocean taste"}},
    "t4": {"type": "item", "settings": {"icon": "shield", "text": "Lab tested"}},
    "t5": {"type": "item", "settings": {"icon": "laurel", "text": "5x award winning"}},
    "t6": {"type": "item", "settings": {"icon": "jar", "text": "Recyclable glass jars"}}},
    "block_order": ["t1", "t2", "t3", "t4", "t5", "t6"], "settings": {"scheme": "deep", "duration": 40}}

WIDE = {"type": "media-carousel", "blocks": {
    "w1": {"type": "slide", "settings": {"design_image": "range-gels.jpg", "alt": "A spoonful of sea moss gel", "heading": "Made <em>fresh</em>", "text": "Your gel is made fresh and hand-crafted daily in Queensland."}},
    "w2": {"type": "slide", "settings": {"design_image": "v7-hero-jars-rock.webp", "alt": "Sea moss gel jars on a rock by the beach", "heading": "<em>Zero</em> ocean taste", "text": "From citrus to a unique floral blend, every gel carries subtle hints of all-natural botanicals and no ocean flavour."}},
    "w3": {"type": "slide", "settings": {"design_image": "v7-raw-sea-moss-sand.webp", "alt": "Raw sea moss on the sand", "heading": "<em>Ocean-harvested</em> sea moss", "text": "From the pristine waters of St Lucia in the Caribbean, carefully washed and sun-dried before it becomes gel."}},
    "w4": {"type": "slide", "settings": {"design_image": "help-taster-pack.jpg", "alt": "Three sea moss gel jars", "heading": "Shipped <em>Monday to Friday</em>", "text": "Made fresh to order, then sent straight to you."}}},
    "block_order": ["w1", "w2", "w3", "w4"],
    "settings": {"style": "wide", "eyebrow_icon": "sparkle", "eyebrow": "Thoughtfully made", "heading": "Every <em>spoonful</em> counts", "text": "Real ingredients, made fresh to order and sent out the same week.", "start": 2, "scheme": "salt"}}

SHOWCASE = {"type": "feature-showcase", "blocks": {
    "f1": {"type": "feature", "settings": {"icon": "leaf", "title": "Ocean-harvested", "text": "Sea moss from the pristine waters of St Lucia in the Caribbean."}},
    "f2": {"type": "feature", "settings": {"icon": "drop", "title": "Alkaline filtered water", "text": "Blended with alkaline filtered water for a smooth, gel-like texture."}},
    "f3": {"type": "feature", "settings": {"icon": "wave", "title": "Zero ocean taste", "text": "Subtle hints of all-natural botanicals, never a taste of the sea."}},
    "f4": {"type": "feature", "settings": {"icon": "shield", "title": "Lab tested", "text": "Tested for bacteria and heavy metals, with the reports online."}}},
    "block_order": ["f1", "f2", "f3", "f4"],
    "settings": {"heading": "<em>Made</em> down to the detail", "text": "What goes into every jar, and what stays out of it.", "use_product_jar": True, "design_image": "v7-jar-og.webp", "scheme": "sand"}}

CARDS = {"type": "media-carousel", "blocks": {
    "c1": {"type": "slide", "settings": {"design_image": "v7-way-off-the-spoon.webp", "alt": "Sea moss gel on a spoon", "heading": "Straight off the <em>spoon</em>", "text": "The quickest way: two tablespoons, any time of day."}},
    "c2": {"type": "slide", "settings": {"design_image": "v7-way-smoothie.webp", "alt": "Sea moss gel in a smoothie", "heading": "Blended into <em>smoothies</em>", "text": "Stir a spoonful through your morning blend."}},
    "c3": {"type": "slide", "settings": {"design_image": "v7-way-water.webp", "alt": "Sea moss gel in a glass of water", "heading": "Stirred into <em>water</em>", "text": "Mix it through a glass of water or juice."}},
    "c4": {"type": "slide", "settings": {"design_image": "v7-recipe-crumble.webp", "alt": "Apple crumble made with sea moss gel", "heading": "Baked into <em>breakfast</em>", "text": "Try it in our apple crumble breakfast.", "link_label": "Recipes", "link": "shopify://blogs/recipes"}},
    "c5": {"type": "slide", "settings": {"design_image": "v7-recipe-roll-ups.webp", "alt": "Fruit roll-ups made with sea moss gel", "heading": "Made into <em>snacks</em>", "text": "Dips, ice blocks, roll-ups: get creative and tag @naturesfarmersea."}}},
    "block_order": ["c1", "c2", "c3", "c4", "c5"],
    "settings": {"style": "cards", "eyebrow_icon": "heart", "eyebrow": "Made for every day", "heading": "<em>Built for</em> your routine", "text": "We recommend two tablespoons a day. Here's how people enjoy theirs.", "scheme": "salt"}}

BENTO = {"type": "bento-grid", "blocks": {
    "b1": {"type": "tile", "settings": {"design_image": "help-taster-pack.jpg", "image_style": "photo", "heading": "Lab <em>tested</em>", "text": "Tested for bacteria and heavy metals. See the reports.", "link": "shopify://pages/lab-reports"}},
    "b2": {"type": "tile", "settings": {"design_image": "v7-raw-sea-moss-sand.webp", "image_style": "photo", "heading": "Trace <em>minerals</em>", "text": "Independent lab testing confirms a diverse range of trace minerals, including iodine."}},
    "b3": {"type": "tile", "settings": {"design_image": "v7-jar-glow-state.webp", "image_style": "cutout", "heading": "<em>Recyclable</em> glass jars", "text": "Every gel comes in a 100% recyclable glass jar, ready to reuse."}},
    "b4": {"type": "tile", "settings": {"design_image": "v7-jar-blue-tongue-wizard.webp", "image_style": "cutout", "heading": "<em>Compostable</em> mailers", "text": "Australian-made recyclable boxes and home-compostable mailers.", "link": "shopify://pages/sustainability"}},
    "b5": {"type": "tile", "settings": {"design_image": "v7-jar-green-warrior.webp", "image_style": "cutout", "heading": "<em>Nothing</em> artificial", "text": "No fillers and nothing artificial, just the good stuff."}}},
    "block_order": ["b1", "b2", "b3", "b4", "b5"],
    "settings": {"badge_icon": "laurel", "badge_strong": "5x", "badge_text": "award winning", "heading": "<em>Small jars,</em> high standards", "text": "People's Choice winner at the Naturally Good Awards 2024.", "scheme": "sand"}}

TRUST = {"type": "multicolumn", "blocks": {
    "r1": {"type": "column", "settings": {"icon": "truck", "title": "Shipped <em>Monday to Friday</em>", "text": "<p>Made fresh to order and sent every weekday.</p>", "link_label": "Delivery information", "link": "/policies/shipping-policy"}},
    "r2": {"type": "column", "settings": {"icon": "card", "title": "<em>Secure</em> checkout", "text": "<p>Pay with all major cards and digital wallets through Shopify's encrypted checkout.</p>", "link_label": "Questions", "link": "shopify://pages/faqs"}},
    "r3": {"type": "column", "settings": {"icon": "return", "title": "Subscribe and <em>save</em>", "text": "<p>Save 10% from your first order, 15% after your second and 20% after your fifth.</p>", "link_label": "How it works", "link": "shopify://pages/subscription"}}},
    "block_order": ["r1", "r2", "r3"],
    "settings": {"style": "cards", "heading": "", "text": "", "image_style": "icon", "scheme": "sand"}}

NEW_BLOCKS = {
    "stock": {"type": "inventory", "settings": {"show_in_stock": True}},
    "delivery": {"type": "shipping", "settings": {"icon": "truck", "title": "Made fresh, shipped Monday to Friday", "link_label": "Delivery information", "link": "/policies/shipping-policy"}},
    "details_heading": {"type": "heading", "settings": {"heading": "Product details"}},
    "pairs": {"type": "complementary", "settings": {"heading": "Pair it with", "limit": 1}},
}


def main_blocks(main, name):
    blocks, order = main['blocks'], main['block_order']
    types = {k: blocks[k]['type'] for k in order}
    # Rating sits above the title, as on Highseller
    rating = next((k for k in order if types[k] == 'rating'), None)
    title = next((k for k in order if types[k] == 'title'), None)
    if rating and title and order.index(rating) > order.index(title):
        order.remove(rating)
        order.insert(order.index(title), rating)
    # Price straight under the title, then the one-liner and bullets
    price = next((k for k in order if types[k] == 'price'), None)
    if price and title:
        order.remove(price)
        order.insert(order.index(title) + 1, price)
    # Badges go on the image
    for k in order:
        if types[k] == 'badge':
            blocks[k]['settings'].setdefault('placement', 'media')
    # Stock line before the options
    if 'stock' not in blocks and not any(t == 'inventory' for t in types.values()):
        first = next((i for i, k in enumerate(order) if types[k] in ('sibling_picker', 'buy_buttons') or types[k].startswith('shopify://apps')), None)
        if first is not None:
            blocks['stock'] = json.loads(json.dumps(NEW_BLOCKS['stock']))
            order.insert(first, 'stock')
    # Reassurance rows after the options or buy button share one panel
    anchor = next((i for i, k in enumerate(order) if blocks[k]['type'] in ('buy_buttons', 'sibling_picker')), None)
    last_buy = max((i for i, k in enumerate(order) if blocks[k]['type'] in ('buy_buttons', 'sibling_picker')), default=None)
    if last_buy is not None:
        for k in order[last_buy + 1:]:
            if blocks[k]['type'] == 'icon_text':
                blocks[k]['settings']['style'] = 'panel'
    # Delivery banner and "Product details" heading right before the description
    desc = next((k for k in order if blocks[k]['type'] == 'description'), None)
    for key in ('delivery', 'details_heading'):
        if key not in blocks:
            blocks[key] = json.loads(json.dumps(NEW_BLOCKS[key]))
            at = order.index(desc) if desc else len(order)
            order.insert(at, key)
    if 'pairs' not in blocks:
        blocks['pairs'] = json.loads(json.dumps(NEW_BLOCKS['pairs']))
        order.append('pairs')
    # Buy column options as dropdowns, gel flavours as images
    for k in order:
        if blocks[k]['type'] == 'buy_buttons':
            blocks[k]['settings'].setdefault('picker_style', 'dropdown')
        if blocks[k]['type'] == 'sibling_picker':
            gel = blocks[k]['settings'].get('label') == 'Choose your gel'
            blocks[k]['settings'].setdefault('style', 'images' if gel else 'dropdown')
    main['settings'].setdefault('gallery_layout', 'stack')


def run():
    for path in sorted(glob.glob(os.path.join(ROOT, 'product*.json'))):
        name = os.path.basename(path)
        data = json.load(open(path))
        sections, order = data['sections'], data['order']
        if 'main' not in sections:
            continue
        main_blocks(sections['main'], name)
        # FAQs become centred cards; the general one sits on a Sand band
        faqs = [k for k in order if sections[k]['type'] == 'faq']
        for i, k in enumerate(faqs):
            sections[k]['settings']['layout'] = 'cards'
            sections[k]['settings']['scheme'] = 'sand' if i == len(faqs) - 1 else 'salt'
            sections[k]['settings']['open_first'] = True
        for k in order:
            if sections[k]['type'] == 'video-reviews':
                s = sections[k]['settings']
                s.update({'card_style': 'plain', 'header_align': 'center', 'eyebrow_icon': 'verified', 'eyebrow': s.get('eyebrow') or 'Loved by our community'})
        if 'pdp_trust' in sections:
            json.dump(data, open(path, 'w'), indent=2, ensure_ascii=False)
            continue
        new = {'pdp_trust': TRUST}
        if name not in GEL_SKIP:
            new.update({'pdp_ticker': TICKER, 'pdp_wide': WIDE, 'pdp_showcase': SHOWCASE, 'pdp_cards': CARDS, 'pdp_bento': BENTO})
        for k, v in new.items():
            sections[k] = json.loads(json.dumps(v))
        rest = [k for k in order if k != 'main']
        kind = lambda k: sections[k]['type']
        apps = [k for k in rest if kind(k) == 'apps']
        general_faq = faqs[-1:]
        ingredients_faq = faqs[:-1]
        creators = [k for k in rest if kind(k) == 'video-reviews' or (kind(k) == 'custom-liquid' and 'yt-shorts' in sections[k]['settings'].get('custom_liquid', ''))]
        shop = [k for k in rest if kind(k) in ('featured-collection', 'rich-text')]
        taken = set(apps + faqs + creators + shop)
        others = [k for k in rest if k not in taken]
        if name in GEL_SKIP:
            data['order'] = ['main'] + [k for k in rest if k not in apps] + ['pdp_trust'] + apps
        else:
            # Highseller's run: ticker, wide carousel, showcase, cards, award grid, creators, FAQ, related, reassurance
            data['order'] = (['main', 'pdp_ticker', 'pdp_wide'] + ingredients_faq + ['pdp_showcase', 'pdp_cards'] + others
                             + ['pdp_bento'] + creators + apps + general_faq + shop + ['pdp_trust'])
        assert sorted(data['order']) == sorted(order + list(new)), name
        json.dump(data, open(path, 'w'), indent=2, ensure_ascii=False)
        print(name, data['order'])


if __name__ == '__main__':
    run()
