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


bosses = []
for line in (ROOT / 'tools/drops.txt').read_text(encoding='utf-8').splitlines():
    if not line.strip() or line[0] == '#':
        continue
    spot, boss, video, pet, drops = [c.strip() for c in line.split('|')]
    out = []
    for d in filter(None, (x.strip() for x in drops.split(';'))):
        name, _, ref = (p.strip() for p in d.partition('='))
        if ref == '?':
            out.append({'name': name, 'icon': name + '.png', 'gp': 0, 'note': 'no GE price'})
        elif ref:
            whole, parts = (p.strip() for p in ref.split('/'))
            note = f'priced as {whole}' if parts == '1' else f'1/{parts} of {whole}'
            out.append({'name': name, 'icon': name + '.png', 'gp': round(price(whole) / int(parts)), 'note': note})
        else:
            item = items[name.lower()]
            out.append({'name': item['name'], 'icon': item['icon'], 'gp': price(name)})
    out.sort(key=lambda d: -d['gp'])
    bosses.append({'spot': spot, 'name': boss, 'video': video, 'pet': pet, 'drops': out})

stamp = datetime.date.today().isoformat()
(ROOT / 'js/drops.js').write_text(
    "// Made by tools/prices.py from tools/drops.txt. Don't edit by hand.\n"
    f'const PRICED_ON = {stamp!r};\nconst BOSSES = {json.dumps(bosses, indent=1, ensure_ascii=False)};\n', encoding='utf-8')
print(len(bosses), 'bosses,', sum(len(b['drops']) for b in bosses), 'drops, priced', stamp)
