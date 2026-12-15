"""Trim the gel product pages to the Highseller run, in the new sections only.

Keeps: buy area, ticker, wide carousel, detail showcase, routine cards, award grid,
video reviews, Judge.me reviews, FAQ, "You may also like", reassurance row.

Switches off (never deletes, so each can be turned back on in the theme editor):
the "Ingredients We Use" FAQ, the old photo banners, the large video, the product
banner pictures, the old "difference" block and the "SHOP ALL SEA MOSS" button.

The three raw YouTube embeds become a Video reviews section with the same videos.
Safe to re-run.
"""
import glob
import json
import os
import re

ROOT = os.path.join(os.path.dirname(__file__), '..', 'theme', 'templates')

# Covers and products already set for these videos on the homepage
KNOWN = {
    't_OZUEG7IkE': {'design_cover': 'v7-review-1.webp', 'product': 'sea-moss-gel-blue-tongue-wizard-nz', 'title': 'Blue Tongue Wizard review'},
    'VXgC0cr_ErA': {'design_cover': 'v7-review-2.webp', 'product': 'sea-moss-gel-glow-state-nz', 'title': 'Glow State taste test'},
    'Ae6-CdwocmI': {'design_cover': 'v7-review-3.webp', 'product': 'sea-moss-gel-the-og-nz', 'title': 'The OG review'},
}


def load(path):
    text = open(path).read()
    head = re.match(r'\s*/\*.*?\*/', text, flags=re.S)
    return (head.group(0) if head else ''), json.loads(text[head.end():] if head else text)


def run():
    for path in sorted(glob.glob(os.path.join(ROOT, 'product*.json'))):
        name = os.path.basename(path)
        head, data = load(path)
        sections, order = data['sections'], data['order']
        if 'pdp_wide' not in sections:
            continue  # only the gel pages carry the full run
        faqs = [k for k in order if sections[k]['type'] == 'faq']
        off, shorts = set(faqs[:-1]), None
        for k in order:
            kind = sections[k]['type']
            if kind in ('hero', 'video', 'rich-text'):
                off.add(k)
            elif kind == 'custom-liquid':
                off.add(k)
                if 'yt-shorts' in sections[k]['settings'].get('custom_liquid', ''):
                    shorts = k
        for k in off:
            sections[k]['disabled'] = True

        if shorts and 'pdp_videos' not in sections:
            ids = list(dict.fromkeys(re.findall(r'embed/([\w-]{11})', sections[shorts]['settings']['custom_liquid'])))
            blocks = {}
            for i, video_id in enumerate(ids, 1):
                blocks[f'v{i}'] = {'type': 'story', 'settings': {'video_id': video_id, **KNOWN.get(video_id, {})}}
            sections['pdp_videos'] = {
                'type': 'video-reviews', 'blocks': blocks, 'block_order': list(blocks),
                'settings': {'card_style': 'plain', 'header_align': 'center', 'eyebrow_icon': 'verified',
                             'eyebrow': 'Loved by our community',
                             'heading': 'Hear it from people who <em>actually</em> eat it', 'button_label': ''},
            }
            order.insert(order.index(shorts), 'pdp_videos')

        with open(path, 'w') as f:
            f.write(head)
            json.dump(data, f, indent=2, ensure_ascii=False)
        print(name, [k for k in order if not sections[k].get('disabled')])


if __name__ == '__main__':
    run()
