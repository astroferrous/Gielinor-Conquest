"""Turns tools/drops.txt into js/drops.js, with today's Grand Exchange prices from the OSRS Wiki.
Run it once when the event starts, then leave it, so prices stay locked:  python tools/prices.py"""
import datetime, json, pathlib, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent


def api(path):
    req = urllib.request.Request('https://prices.runescape.wiki/api/v1/osrs/' + path, headers={'User-Agent': 'osrs-event-concept/1.0'})
    return json.load(urllib.request.urlopen(req, timeout=60))


items = {i['name'].lower(): i for i in api('mapping')}
day, latest = api('24h')['data'], api('latest')['data']


def price(name):
    """The last day's average, or the latest trade for items that rarely sell."""
    i = str(items[name.lower()]['id'])
    for row, high, low in ((day.get(i), 'avgHighPrice', 'avgLowPrice'), (latest.get(i), 'high', 'low')):
        seen = [row[k] for k in (high, low) if row and row.get(k)]
        if seen:
            return round(sum(seen) / len(seen))
    raise SystemExit('No price for ' + name)


def worth(ref):
    """'Item - 3 x Material / 4': what an untradeable part adds to the item it makes, shared between the parts."""
    ref, _, parts = (p.strip() for p in ref.partition(' / '))
    whole, *materials = ref.split(' - ')

    def cost(text):
        count, x, name = text.strip().partition(' x ')
        return int(count) * price(name) if x else price(text.strip())

    count, x, name = whole.partition(' x ')
    label = f'{int(count):,} {name}' if x else whole
    value = round((cost(whole) - sum(map(cost, materials))) / int(parts or 1))
    if value <= 0:
        raise SystemExit('Worth nothing: ' + ref)
    return value, (f'1/{parts} of ' if parts else 'from ') + label + (', minus materials' if materials else '')


bosses = []
for line in (ROOT / 'tools/drops.txt').read_text(encoding='utf-8').splitlines():
    if not line.strip() or line[0] == '#':
        continue
    spot, boss, video, pet, drops = [c.strip() for c in line.split('|')]
    out, jar = [], None
    for d in filter(None, (x.strip() for x in drops.split(';'))):
        name, _, ref = (p.strip() for p in d.partition('='))
        if name.startswith('Jar of '):   # counts as a pet
            item = items.get(name.lower(), {'name': name, 'icon': name + '.png'})
            jar = {'name': item['name'], 'icon': item['icon']}
        elif ref == '?':
            out.append({'name': name, 'icon': name + '.png', 'gp': 0, 'note': 'no GE price'})
        elif ref:
            value, note = worth(ref)
            out.append({'name': name, 'icon': name + '.png', 'gp': value, 'note': note})
        else:
            item = items[name.lower()]
            out.append({'name': item['name'], 'icon': item['icon'], 'gp': price(name)})
    out.sort(key=lambda d: -d['gp'])
    bosses.append({'spot': spot, 'name': boss, 'video': video, 'pet': pet, 'jar': jar, 'drops': out})

stamp = datetime.date.today().isoformat()
(ROOT / 'js/drops.js').write_text(
    f"// Made by tools/prices.py from tools/drops.txt. Don't edit by hand.\n// GE prices from the OSRS Wiki, {stamp}.\n"
    f'const BOSSES = {json.dumps(bosses, indent=1, ensure_ascii=False)};\n', encoding='utf-8')
print(len(bosses), 'bosses,', sum(len(b['drops']) for b in bosses), 'drops, priced', stamp)
