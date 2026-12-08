import json,re,os
def load(p):
    s=open(p).read(); s=re.sub(r'^/\*.*?\*/','',s,flags=re.S); return json.loads(s)
INUSE={'page':"about about-sea-moss black-friday-flash collabs educational-landing-page extended-shelf-life-2 free-sea-moss-gel help-dessk hydrate-glow kids-range lab-reports magnet-info-page make-sea-moss naturally-good-2025 new-zealand-info our-ingredients our-results sale-sms sustainability welcome-to-nfs-email welcome-to-nfs-sub-email wholesale wholesale-interest sea-moss-quiz subscription faq contact".split(),
'product':"og-sea-moss green-warrior-sea-moss purple-butterfly-sea-moss blue-tongue-sea-moss glow-state-sea-moss beauty-biome hydrate-glow ginger-ninja-sea-moss holy-cacao-sea-moss ever-bloom-sea-moss recharge-bundle mystery-box mini".split(),
'collection':"sea-moss-no-claims sea-moss-gels-kids wholesale".split(),
'article':"apple-crumble-breakfast monk-fruit-benefits sustainable-superfood".split(),'blog':['recipes']}
