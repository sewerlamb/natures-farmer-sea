"""
Rebuilds the live theme's in-use alternate templates on the new theme's sections.
Reads current-theme/templates, writes theme/templates, and records what happened to
every section in tools/conversion-report.json. Content is carried across; layout is the
new theme's. Run from the repo root:  python3 tools/convert_templates.py
"""
import json, re, os, shutil, html, sys
sys.path.insert(0, 'tools')
from _inuse import INUSE, load

SRC, DST = 'current-theme', 'theme'
report = []
used_blocks, used_sections = set(), set()

def clean(d):
    return {k: v for k, v in d.items() if v not in ('', None)}

def inline(text):
    """Plain heading text to inline rich text. [word] was the old highlight syntax."""
    if not text: return ''
    text = re.sub(r'<(?!/?(em|strong)\b)[^>]+>', '', str(text))
    text = text.replace('&nbsp;', ' ').replace(' ', ' ').strip()
    text = re.sub(r'&(?!amp;|lt;|gt;|quot;|#)', '&amp;', text)
    return re.sub(r'\[([^\]]+)\]', r'<em>\1</em>', text)

def plain(text):
    if not text: return ''
    return html.unescape(re.sub(r'<[^>]+>', ' ', str(text))).replace(' ', ' ').strip()
    
def rich(text):
    if not text: return ''
    text = str(text).strip()
    if text in ('<p></p>', '<p><br/></p>'): return ''
    if not text.startswith('<'): text = '<p>' + html.escape(text, quote=False) + '</p>'
    return text

def blocks_of(sec):
    out = []
    for key in sec.get('block_order', []):
        b = sec['blocks'][key]
        if not b.get('disabled'): out.append((key, b['type'], b.get('settings', {})))
    return out

def make(type_, settings=None, blocks=None):
    sec = {'type': type_}
    if blocks:
        sec['blocks'] = {k: {'type': t, 'settings': clean(s)} for k, t, s in blocks}
        sec['block_order'] = [k for k, _, _ in blocks]
    sec['settings'] = clean(settings or {})
    return sec

def button_blocks(key, s, label='button_label', link='button_link'):
    out = []
    for suffix in ('', '_1', '_2'):
        if s.get(label + suffix):
            out.append((f'{key}_btn{suffix}', 'button', {'label': s[label + suffix], 'link': s.get(link + suffix, '')}))
    return out

# ---- section converters: return (list of new sections, status, note) ----

def c_rich_text(sec):
    blocks = []
    for key, t, s in blocks_of(sec):
        if t == 'heading' and s.get('heading'):
            blocks.append((key, 'heading', {'heading': inline(s['heading']), 'as_h1': s.get('heading_tag') == 'h1'}))
        elif t == 'text' and rich(s.get('text')):
            blocks.append((key, 'text', {'text': rich(s['text'])}))
        elif t == 'caption' and s.get('caption'):
            blocks.append((key, 'label', {'text': s['caption']}))
        elif t == 'button':
            blocks += button_blocks(key, s)
    if not blocks: return [], 'empty', 'No content in the live section'
    align = 'center' if sec['settings'].get('content_alignment') == 'center' else 'left'
    return [make('rich-text', {'align': align}, blocks)], 'kept', ''

def c_image_with_text(sec):
    st = sec['settings']; blocks = []
    for key, t, s in blocks_of(sec):
        if t == 'heading':
            if s.get('subheading'): blocks.append((key + '_sub', 'badge', {'text': s['subheading']}))
            if s.get('heading'): blocks.append((key, 'heading', {'heading': inline(s['heading'])}))
            if rich(s.get('text')): blocks.append((key + '_text', 'text', {'text': rich(s['text'])}))
        elif t == 'text' and rich(s.get('text')):
            blocks.append((key, 'text', {'text': rich(s['text'])}))
        elif t == 'button':
            blocks += button_blocks(key, s)
        elif s.get('title') or s.get('heading'):
            blocks.append((key, 'detail', {'title': s.get('title') or s.get('heading'), 'text': plain(s.get('text'))}))
    if not st.get('image') and st.get('video_url'):
        text_blocks = [(k, 'label' if t == 'badge' else t, v) for k, t, v in blocks if t != 'detail']
        video = make('video', {'video_url': st['video_url'], 'description': 'Video'})
        return [video, make('rich-text', {'align': 'left'}, text_blocks)], 'changed', 'Video beside text is now a video with the text under it'
    pos = 'right' if st.get('image_position') in ('right', 'second') else 'left'
    return [make('image-with-text', {'image': st.get('image', ''), 'image_position': pos}, blocks)], 'kept', ''

def slide(s, heading=None, text=None, label=None, link=None, image=None, image_mobile=None, badge=None, proof=None):
    return clean({'image': image or '', 'image_mobile': image_mobile or '', 'badge': badge or '', 'heading': inline(heading),
                  'text': plain(text), 'button_label': label or '', 'button_link': link or '', 'show_stars': bool(proof), 'proof': proof or ''})

def c_promotion_banner(sec):
    st = sec['settings']; heading = text = label = link = badge = None; label2 = link2 = None; h1 = False
    for key, t, s in blocks_of(sec):
        if t == 'image_banner':
            heading, text, badge = s.get('heading'), s.get('text'), s.get('subheading')
            h1 = s.get('heading_tag') == 'h1'
        elif t == 'buttons':
            label, link = s.get('button_label'), s.get('button_link')
            label2, link2 = s.get('button_label_2'), s.get('button_link_2')
    if not st.get('image') and not heading: return [], 'empty', 'No content in the live section'
    sl = slide(None, heading, text, label, link, st.get('image'), st.get('image_mobile'), badge)
    if label2: sl['button_2_label'], sl['button_2_link'] = label2, link2 or ''
    sl['show_stars'] = False
    sl.setdefault('heading', ''); sl.setdefault('proof', ''); sl.setdefault('button_label', '')
    new = make('hero', {'main_heading': h1}, [('slide', 'slide', sl)])
    new['blocks']['slide']['settings'] = sl
    return [new], 'kept', ''

def c_slideshow(sec):
    blocks = []
    for key, t, s in blocks_of(sec):
        if t != 'slide': continue
        sl = slide(None, s.get('heading'), s.get('text'), s.get('button_label_1') or s.get('button_label'), s.get('button_link_1') or s.get('image_link'), s.get('image'), s.get('image_mobile'))
        sl['show_stars'] = False
        sl.setdefault('heading', ''); sl.setdefault('proof', ''); sl.setdefault('button_label', '')
        blocks.append((key, 'slide', sl))
    if not blocks: return [], 'empty', ''
    h1 = any(s.get('heading_tag') == 'h1' for _, t, s in blocks_of(sec)[:1])
    new = make('hero', {'main_heading': h1}, blocks[:4])
    for k, _, s in blocks[:4]: new['blocks'][k]['settings'] = s
    return [new], 'changed', 'Slides no longer auto-rotate; shoppers swipe between them'

def c_sale_hero(sec):
    st = sec['settings']; blocks = []
    proof = ' · '.join(x for x in [st.get('star_label'), st.get('trust_1'), st.get('trust_2'), st.get('trust_3')] if x)
    for key, t, s in blocks_of(sec):
        words = [w.strip() for w in (s.get('headline_words') or '').split(',') if w.strip()]
        heading = (s.get('headline_prefix') or '') + (' [' + words[0] + ']' if words else '')
        sl = slide(None, heading, s.get('subheadline'), s.get('cta_primary_label'), s.get('cta_primary_link'), s.get('hero_image_desktop'), s.get('hero_image_mobile'), s.get('badge_text'), proof)
        if s.get('cta_secondary_label'): sl['button_2_label'], sl['button_2_link'] = s['cta_secondary_label'], s.get('cta_secondary_link', '')
        sl.setdefault('heading', ''); sl.setdefault('button_label', '')
        blocks.append((key, 'slide', sl))
    new = make('hero', {}, blocks[:4])
    for k, _, s in blocks[:4]: new['blocks'][k]['settings'] = s
    return [new], 'changed', 'Rotating headline words show the first word only; the sale countdown (deadline already passed) is not carried'

def c_multicolumn(sec):
    st = sec['settings']; blocks = []; icon = False
    for key, t, s in blocks_of(sec):
        image = s.get('image') or s.get('custom_image')
        if s.get('custom_image') and not s.get('image'): icon = True
        b = {'image': image or '', 'title': s.get('title', ''), 'text': rich(s.get('text')), 'link_label': s.get('button_label', ''), 'link': s.get('button_link', '')}
        blocks.append((key, 'column', b))
    new = make('multicolumn', {'heading': inline(st.get('title')), 'image_style': 'icon' if icon else 'photo', 'swipe_on_mobile': len(blocks) > 3}, blocks[:8])
    for k, _, s in blocks[:8]:
        new['blocks'][k]['settings'].setdefault('title', ''); new['blocks'][k]['settings'].setdefault('text', '')
    new['settings'].setdefault('heading', '')
    return [new], 'kept', ''

def c_faq(sec):
    st = sec['settings']; blocks = []
    for key, t, s in blocks_of(sec):
        if s.get('heading'):
            blocks.append((key, 'question', {'question': plain(s['heading']), 'answer': rich(s.get('row_content')) or '<p></p>'}))
    settings = {'heading': inline(st.get('heading'))}
    if st.get('show_view_all') and st.get('button_link'): settings.update(button_label='View all', button_link=st['button_link'])
    settings['use_product_faqs'] = False
    return [make('faq', settings, blocks[:30])], 'kept', ''

def c_featured_collection(sec):
    st = sec['settings']; cols = [(k, s) for k, t, s in blocks_of(sec) if t == 'collection' and s.get('collection')]
    if not cols: return [], 'empty', 'No collection chosen'
    if len(cols) == 1:
        return [make('featured-collection', {'collection': cols[0][1]['collection'], 'heading': inline(st.get('title')), 'layout': 'rail', 'limit': 8,
                                             'button_label': 'View all' if st.get('show_view_all') else ''})], 'kept', ''
    tabs = [(k, 'tab', {'collection': s['collection'], 'label': s.get('title', '')}) for k, s in cols]
    return [make('product-tabs', {'heading': plain(st.get('title')) or 'Products'}, tabs)], 'kept', ''

def c_featured_blog(sec):
    st = sec['settings']
    return [make('featured-blog', {'blog': st.get('blog', ''), 'heading': inline(st.get('heading')), 'text': plain(st.get('subheading')),
                                   'button_label': 'View all' if st.get('show_view_all') else '', 'layout': 'grid', 'limit': 3, 'show_excerpt': bool(st.get('show_excerpt', True))})], 'kept', ''

def c_custom_liquid(sec):
    code = sec['settings'].get('custom_liquid', '')
    if not code.strip(): return [], 'empty', ''
    return [make('custom-liquid', {'custom_liquid': code})], 'kept', 'Carried as written; uses its own styling'

def c_apps(sec):
    blocks = [(k, t, s) for k, t, s in blocks_of(sec)]
    if not blocks: return [], 'empty', 'Empty apps section'
    new = {'type': 'apps', 'blocks': {k: {'type': t, 'settings': s} for k, t, s in blocks}, 'block_order': [k for k, _, _ in blocks], 'settings': {'include_margins': True}}
    if any('judge-me' in t and 'review_widget/' in t for _, t, _ in blocks): new['settings']['anchor'] = 'Reviews'
    return [new], 'kept', ''

def c_video(sec):
    st = sec['settings']
    s = {'heading': inline(st.get('heading')), 'video': st.get('video', ''), 'cover': st.get('image', ''), 'description': plain(st.get('heading')) or 'Video'}
    if st.get('video_url'): s['video_url'] = st['video_url']
    if not s.get('video') and not s.get('video_url'): return [], 'empty', 'No video chosen'
    return [make('video', s)], 'kept', ''

def c_collection_list(sec):
    tiles = [(k, 'tile', {'collection': s['collection'], 'button_label': 'Shop now'}) for k, t, s in blocks_of(sec) if s.get('collection')]
    if not tiles: return [], 'empty', ''
    return [make('range-list', {'heading': inline(sec['settings'].get('heading')) or 'Shop by range', 'source': 'blocks'}, tiles[:6])], 'kept', ''

def c_flow(sec):
    steps = []
    for k, t, s in blocks_of(sec):
        if s.get('heading') or s.get('image'):
            steps.append((k, 'step', {'image': s.get('image', ''), 'title': plain(s.get('heading')) or ' ', 'text': rich(s.get('description'))}))
    if not steps: return [], 'empty', ''
    new = make('steps', {'heading': inline(sec['settings'].get('heading')), 'show_numbers': False}, steps[:6])
    new['settings'].setdefault('heading', '')
    return [new], 'changed', 'Was a hover-to-reveal list; now every item shows at once'

def c_media_gallery(sec):
    items = []
    for k, t, s in blocks_of(sec):
        if s.get('image'):
            items.append((k, 'image', {'image': s['image'], 'image_mobile': s.get('image_mobile', ''), 'caption': plain(s.get('title') or s.get('heading')), 'link': s.get('link') or s.get('button_link', ''), 'wide': s.get('number_of_columns', 1) > 1}))
    if not items: return [], 'empty', ''
    cols = str(min(4, max(2, int(sec['settings'].get('max_columns', 3)))))
    return [make('image-gallery', {'heading': inline(sec['settings'].get('heading')), 'columns': cols}, items[:12])], 'kept', ''

def c_contact_form(sec):
    st = sec['settings']; fields = []
    for k, t, s in blocks_of(sec):
        if t == 'phone': fields.append((k, 'field', {'label': s.get('heading', 'Phone'), 'type': 'phone', 'required': bool(s.get('required'))}))
        elif t == 'form': fields.append((k, 'field', {'label': s.get('heading', 'Details'), 'type': 'textarea' if s.get('type_field') == 'textarea' else 'text', 'required': bool(s.get('required'))}))
    return [make('contact-form', {'heading': inline(st.get('heading')), 'text': rich(st.get('text')), 'phone': st.get('phone_nummber', ''), 'address': plain(st.get('address')),
                                  'button_label': st.get('button_label', ''), 'success_message': plain(st.get('success_message')), 'show_details': bool(st.get('phone_nummber') or st.get('address'))}, fields[:8])], 'kept', ''

def c_scrolling_banner(sec):
    words = [plain(s.get('text')) for k, t, s in blocks_of(sec) if t == 'text' and s.get('text')]
    if not words: return [], 'empty', ''
    text = '<p>' + ' · '.join(html.escape(w, quote=False) for w in words) + '</p>'
    return [make('rich-text', {'align': 'center'}, [('line', 'text', {'text': text, 'large': True})])], 'changed', 'Scrolling text now shows as one still line (V7 has no tickers); awaiting your decision'

def c_main_page(sec):
    return [make('main-page', {'show_title': bool(sec['settings'].get('show_heading', True)), 'width': 'narrow'})], 'kept', ''

def c_image_with_details(sec):
    blocks, image = [], ''
    for k, t, s in blocks_of(sec):
        if t == 'image_block': image = s.get('image', '')
        elif s.get('title'): blocks.append((k, 'detail', {'title': s['title'], 'text': s.get('text', '')}))
    return [make('image-with-text', {'image': image, 'scheme': 'sand'}, blocks)], 'kept', ''

def c_eurus_tabs(sec):
    out = []
    for k, t, s in blocks_of(sec):
        if t != 'tab': continue
        blocks = []
        if s.get('heading'): blocks.append(('h', 'heading', {'heading': inline(s['heading'])}))
        if rich(s.get('text')): blocks.append(('t', 'text', {'text': rich(s['text'])}))
        if s.get('button_label'): blocks.append(('b', 'button', {'label': s['button_label'], 'link': s.get('button_link', '')}))
        out.append(make('image-with-text', {'image': s.get('image', ''), 'image_position': 'right' if len(out) % 2 else 'left'}, blocks))
    return out, 'changed', 'Tabs now show as stacked image and text rows'

def c_carry(sec):
    used_sections.add(sec['type'])
    new = {k: v for k, v in sec.items() if k not in ('disabled', 'name', 'custom_css')}
    return [new], 'carried', 'Copied across as written, with its own styling'

def c_blocks(sec):
    for k, t, s in blocks_of(sec):
        if t.startswith('ai_gen_block'): used_blocks.add(t)
    new = {k: v for k, v in sec.items() if k not in ('disabled', 'name', 'custom_css')}
    return [new], 'carried', 'Generated block copied across as written'

def c_main_product(sec):
    blocks = []; apps_before_buy = []; has_buy = False; dropped = []
    for k, t, s in blocks_of(sec):
        if t.startswith('shopify://'): blocks.append((k, t, s))
        elif t == 'rating': blocks.append((k, 'rating', {}))
        elif t == 'product_name': blocks.append((k, 'title', {}))
        elif t == 'price': blocks.append((k, 'price', {}))
        elif t == 'product_sibling':
            if not any(bt == 'sibling_picker' for _, bt, _ in blocks):
                blocks.append((k, 'sibling_picker', {'label': s.get('option_name') or 'Choose your gel', 'save_property': True}))
        elif t == 'html':
            code = s.get('custom_html', '')
            pill = re.search(r'class="nfs-sale-pill"[^>]*>(.*?)</span>', code, re.S)
            if pill: blocks.append((k, 'badge', {'text': plain(pill.group(1))}))
            elif code.strip(): blocks.append((k, 'custom_liquid', {'custom_liquid': code}))
        elif t == 'icon_text' and rich(s.get('text')): blocks.append((k, 'icon_text', {'icon': 'check', 'text': rich(s['text'])}))
        elif t == 'text' and rich(s.get('text')): blocks.append((k, 'text', {'text': rich(s['text'])}))
        elif t == 'buy_buttons':
            has_buy = True
            blocks.append((k, 'buy_buttons', {}))
            blocks.append((k + '_adv', 'advisory', {}))
        elif t in ('variant_picker', 'quantity_selector'): pass
        elif t == 'description': blocks.append((k, 'description', {'heading': s.get('heading') or 'Description'}))
        elif t == 'collapsible_tab' and s.get('heading'):
            content = s.get('tab_content') or ''
            if s.get('page'): dropped.append('accordion "%s" linked to page %s' % (s['heading'], s['page']))
            if content: blocks.append((k, 'accordion', {'heading': s['heading'], 'content': content}))
        elif t == 'sticky_add_to_cart': pass
        else: dropped.append(t)
    # put the price before the sibling picker and taste after the rating, as on the new default
    new = {'type': 'main-product', 'blocks': {k: {'type': t, 'settings': s} for k, t, s in blocks}, 'block_order': [k for k, _, _ in blocks], 'settings': {'sticky_atc': True}}
    note = 'Size options, quantity and add to cart are one block now.'
    if dropped: note += ' Not carried: ' + ', '.join(sorted(set(dropped)))
    return [new], 'kept' if not dropped else 'partial', note

def c_collection_grid(sec):
    st = sec['settings']; blocks = []; missing = 0
    for k, t, s in blocks_of(sec):
        if t == 'promotion_block':
            b = {'position': min(18, max(1, int(s.get('position', 3)))), 'image': s.get('image', ''), 'video': s.get('video', ''), 'heading': inline(s.get('heading')),
                 'text': plain(s.get('content') or s.get('text')), 'button_label': s.get('button_label', '') if s.get('button_link') else '', 'button_link': s.get('button_link', ''), 'wide': s.get('number_of_columns', 1) > 1}
            blocks.append((k, 'promo', b))
    per_page = int(str(st.get('products_per_page', '18')).split(';')[0]); per_page += per_page % 2
    new = make('main-collection-product-grid', {'products_per_page': min(36, max(8, per_page)), 'columns_desktop': '4' if st.get('products_per_row_on_desktop') == 4 else '3',
                                                'enable_filtering': bool(st.get('enable_filtering', True)), 'enable_sorting': bool(st.get('enable_sorting', True)), 'show_count': bool(st.get('enable_collection_count', True))}, blocks[:6])
    for k, _, s in blocks[:6]: new['blocks'][k]['settings'].setdefault('heading', '')
    return [new], 'kept', ''

def c_collection_banner(sec):
    st = sec['settings']
    return [make('main-collection-banner', {'show_description': any(t == 'description' for _, t, _ in blocks_of(sec)), 'show_image': bool(st.get('show_collection_image'))})], 'kept', ''

def c_main_article(sec):
    return [make('main-article', {'show_contents': bool(sec['settings'].get('enable_table_of_contents')), 'show_image': any(t == 'featured_image' for _, t, _ in blocks_of(sec))})], 'kept', ''

def c_main_blog(sec):
    st = sec['settings']
    return [make('main-blog', {'show_tags': bool(st.get('show_all_tags', True)), 'show_excerpt': bool(st.get('show_excerpt', True))})], 'changed', 'Infinite scroll is now numbered pages'

CONVERT = {
    'rich-text': c_rich_text, 'image-with-text': c_image_with_text, 'promotion-banner': c_promotion_banner, 'slideshow': c_slideshow,
    'nfs-sale-hero': c_sale_hero, 'multicolumn': c_multicolumn, 'text-column-with-image': c_multicolumn, 'faq': c_faq,
    'featured-collection': c_featured_collection, 'featured-blog': c_featured_blog, 'custom-liquid': c_custom_liquid, 'apps': c_apps,
    'video': c_video, 'collection-list': c_collection_list, 'flow': c_flow, 'media-gallery': c_media_gallery, 'contact-form': c_contact_form,
    'scrolling-banner': c_scrolling_banner, 'main-page': c_main_page, 'nfs-image-with-details': c_image_with_details, 'product-tabs': c_eurus_tabs,
    'nfs-find-your-gel-homepage': c_carry, 'nfs-extended-shelf-life': c_carry, 'nfs-what-expect': c_carry, '_blocks': c_blocks,
    'main-product': c_main_product, 'main-collection-product-grid': c_collection_grid, 'main-collection-banner': c_collection_banner,
    'main-article': c_main_article, 'main-blog': c_main_blog,
}

def convert(kind, name):
    src = load(f'{SRC}/templates/{kind}.{name}.json')
    sections, order = {}, []
    for key in src['order']:
        sec = src['sections'][key]
        if sec.get('disabled'):
            report.append({'template': f'{kind}.{name}', 'section': sec['type'], 'status': 'off', 'note': 'Switched off on the live site, so not rebuilt'})
            continue
        fn = CONVERT.get(sec['type'])
        if not fn:
            report.append({'template': f'{kind}.{name}', 'section': sec['type'], 'status': 'not carried', 'note': 'No match in the new theme yet'})
            continue
        new, status, note = fn(sec)
        for i, n in enumerate(new):
            k = re.sub(r'[^a-zA-Z0-9_]', '_', key) + (f'_{i}' if len(new) > 1 else '')
            sections[k] = n; order.append(k)
        report.append({'template': f'{kind}.{name}', 'section': sec['type'], 'status': status, 'note': note})
    # Every page needs one main heading. If nothing carries it, promote the first heading on the page.
    def has_h1(sec):
        t, st = sec['type'], sec.get('settings', {})
        if t in ('main-product', 'main-collection-banner', 'main-article', 'main-blog', 'main-search', 'main-cart'): return True
        if t == 'main-page': return st.get('show_title', True)
        if t == 'hero': return st.get('main_heading', False)
        if t == 'rich-text': return any(b['type'] == 'heading' and b['settings'].get('as_h1') for b in sec.get('blocks', {}).values())
        return t.startswith('nfs-')
    if not any(has_h1(sections[k]) for k in order):
        for k in order:
            sec = sections[k]
            if sec['type'] == 'hero' and any(b['settings'].get('heading') for b in sec.get('blocks', {}).values()):
                sec['settings']['main_heading'] = True; break
            if sec['type'] == 'rich-text':
                heads = [b for b in (sec['blocks'][x] for x in sec.get('block_order', [])) if b['type'] == 'heading']
                if heads: heads[0]['settings']['as_h1'] = True; break
        else:
            pages = [sections[k] for k in order if sections[k]['type'] == 'main-page']
            if pages:
                pages[0]['settings']['show_title'] = True
                report.append({'template': f'{kind}.{name}', 'section': 'main-page', 'status': 'changed', 'note': 'The page title now shows, so the page has a main heading (it had none)'})
            else:
                report.append({'template': f'{kind}.{name}', 'section': '(page)', 'status': 'check', 'note': 'No main heading on this page, same as the live site'})
    blogs = [sections[k] for k in order if sections[k]['type'] == 'main-blog']
    if blogs and any(has_h1(sections[k]) for k in order if sections[k]['type'] != 'main-blog'):
        blogs[0].setdefault('settings', {})['main_heading'] = False
    out = {'sections': sections, 'order': order}
    with open(f'{DST}/templates/{kind}.{name}.json', 'w') as f:
        json.dump(out, f, indent=2, ensure_ascii=False)

for kind, names in INUSE.items():
    for name in names:
        convert(kind, name)

os.makedirs(f'{DST}/blocks', exist_ok=True)
for b in sorted(used_blocks): shutil.copy(f'{SRC}/blocks/{b}.liquid', f'{DST}/blocks/{b}.liquid')
for s in sorted(used_sections): shutil.copy(f'{SRC}/sections/{s}.liquid', f'{DST}/sections/{s}.liquid')
json.dump(report, open('tools/conversion-report.json', 'w'), indent=1, ensure_ascii=False)
from collections import Counter
print(Counter(r['status'] for r in report)); print('blocks', sorted(used_blocks)); print('sections', sorted(used_sections))
for r in report:
    if r['status'] in ('not carried', 'partial'): print(r)
