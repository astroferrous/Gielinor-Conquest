// The address says what's showing: #kourend, #kourend/bosses/yama or #rules. With no address it's the whole map.
const drops = [...DEMO_DROPS], kc = DEMO_KC;
let testing = false, result = score(drops, kc);
const root = document.getElementById('app'), stillOnly = matchMedia('(prefers-reduced-motion: reduce)');

function h(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...kids.flat(9).filter(k => k != null && k !== false));
  return node;
}
const team = t => h('span', { class: 'team ' + t }, TEAMS[t].name);
const short = t => h('span', { class: 'team ' + t }, TEAMS[t].name.split(' ')[0]);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const amount = (spot, n) => spot.pets ? plural(n, 'pet') : gpText(n);
const title = s => s.full || s.name;
// Item icons come from the OSRS Wiki. A missing one is left out.
const icon = file => h('img', { class: 'icon', alt: '', src: 'https://oldschool.runescape.wiki/images/' + encodeURIComponent(file.replace(/ /g, '_')), onerror: e => e.target.remove() });
const PET_FORMS = { Muphin: 'Muphin (ranged)', 'Ikkle Hydra': 'Ikkle Hydra (electric)' };   // pets with an icon for each form
const petIcon = pet => (PET_FORMS[pet] || pet) + '.png';
const byName = (a, b) => a.name.replace(/^The /, '').localeCompare(b.name.replace(/^The /, ''));

// ------------------------------------------------------------ the map
const canvas = h('canvas', { width: MAP.w, height: MAP.h, 'aria-hidden': 'true' });
// Clicking outside every region goes back to the leaderboard of regions held.
canvas.addEventListener('click', async e => { location.hash = (await spotAt(canvas, e))?.key || ''; });
// The region under the pointer, or whose banner has the pointer or keyboard focus, glows.
const glow = h('canvas', { class: 'glow', width: MAP.w / 2, height: Math.ceil(MAP.h / 2), 'aria-hidden': 'true' });
let glowing = null;
async function light(spot) {
  const key = spot?.id ? spot.key : null;
  if (key === glowing) return;
  glowing = key;
  glow.classList.toggle('on', !!key);
  if (!key) return;   // the old glow stays drawn while it fades out
  const art = await glowOf(spot);
  if (glowing !== key) return;
  const g = glow.getContext('2d');
  g.clearRect(0, 0, glow.width, glow.height);
  g.drawImage(art, 0, 0);
}
const pinSpot = e => { const pin = e.target.closest?.('.pin'); return pin && (spotBy(pin.hash.slice(1)) || {}); };
async function point(e) {
  const spot = pinSpot(e) || await spotAt(canvas, e);
  canvas.style.cursor = spot ? 'pointer' : '';
  light(spot);
}

function mapView(selected) {
  drawMap(canvas, Object.fromEntries(SPOTS.map(s => [s.key, result.spots[s.key].holder])), selected);
  const pin = (s, look, label, art, ...tag) => h('a', {
    href: '#' + s.key, class: 'pin ' + look, 'aria-label': label, 'aria-current': s.key === selected ? 'true' : null,
    style: `left:${s.x / MAP.w * 100}%;top:${s.y / MAP.h * 100}%`,
  }, h('img', { src: 'assets/banners/' + art, alt: '' }), h('span', { class: 'tag' }, s.name, tag));
  return h('section', { class: 'map', 'aria-label': 'War map' }, h('div', { class: 'map-inner', onmousemove: point, onmouseleave: () => light(null), onfocusin: e => light(pinSpot(e)), onfocusout: () => light(null) }, canvas, glow,
    SPOTS.map(s => {
      const { holder, total } = result.spots[s.key], value = holder ? amount(s, total[holder]) : 'open';
      return pin(s, `${s.raid ? 'raid' : ''} ${holder || 'open'}`, `${title(s)}: ${holder ? `${TEAMS[holder].name}, ${value}` : 'open'}`,
        (s.raid ? 'raid' : s.key) + '.png', h('b', {}, value));
    }),
    CHALLENGES.map(c => pin(c, 'challenge', c.full + ', tiebreaker', c.art, TEAM_KEYS.map(t => h('b', { class: 'team ' + t }, kc[c.key][t]))))));
}

// ------------------------------------------------------------ the right-hand panel
function overview() {
  const { rank, held, sets, spots } = result, [x, y] = rank;
  const fights = SPOTS.filter(s => !s.pets).map(s => {
    const [first, second] = ranked(spots[s.key]), { total } = spots[s.key];
    return { s, first, chased: total[second], gap: total[first] - total[second] };
  }).filter(f => f.chased).sort((a, b) => a.gap - b.gap).slice(0, 3);
  return [
    h('section', { class: 'card' }, h('h2', {}, 'Regions Held'),
      ranks(rank, t => held[t].length, t => held[t].length / Math.max(1, held[x].length), t => h('p', { class: 'held' },
        held[t].length ? held[t].map((s, i) => [i > 0 && ', ', h('a', { href: '#' + s.key }, s.name)]) : 'None yet', h('small', {}, plural(sets[t], 'full set')))),
      h('p', { class: 'note' }, `Out of ${SPOTS.length}: ten regions and four raids. A full set is one Jad, one Zuk and one Sol.`),
      held[x].length === held[y].length && h('p', { class: 'tie' }, `Tied at ${held[x].length}: `, short(x),
        sets[x] !== sets[y] ? ` leads, ${plural(sets[x], 'full set')} to ${sets[y]}` : ' leads on total GP'),
      h('a', { class: 'button', href: `#${SPOTS[0].key}/bosses` }, 'View Boss List')),
    h('section', { class: 'card' }, h('h2', {}, 'Closest fights'),
      fights.map(f => h('p', {}, h('a', { href: '#' + f.s.key }, f.s.name), ': ', short(f.first), ` leads by ${gpText(f.gap)}`))),
    h('section', { class: 'card' }, h('h2', {}, 'Latest drops'),
      drops.slice(-4).reverse().map(([t, boss, item]) => {
        const { boss: from, drop } = findDrop(boss, item);
        return h('p', {}, item, h('b', {}, drop ? ' ' + gpText(drop.gp) : item === from.pet ? ' pet' : ''), h('small', { class: 'team ' + t }, `${TEAMS[t].name}, ${boss}`));
      })),
  ];
}

const ranks = (order, value, width, extra) => h('ol', { class: 'ranks' }, order.map((t, i) => h('li', { class: t },
  h('div', { class: 'row' }, h('span', {}, h('em', {}, i + 1), h('b', {}, TEAMS[t].name)), h('b', { class: 'big' }, value(t))),
  h('div', { class: 'bar' }, h('i', { style: `width:${width(t) * 100}%` })), extra?.(t))));
const panelTop = name => h('header', { class: 'row' }, h('h2', {}, name), h('a', { href: '#', class: 'close', 'aria-label': 'Close and show the whole map' }, '×'));

function spotPanel(spot, inBosses) {
  const { total, holder } = result.spots[spot.key], order = ranked({ total, holder }), [first, second] = order, gap = total[first] - total[second];
  return h('section', { class: 'card spot' }, panelTop(title(spot)),
    h('p', {}, holder ? ['Held by ', team(holder)] : 'Open: nobody holds it yet'),
    ranks(order, t => amount(spot, total[t]), t => total[t] / Math.max(1, total[first])),
    h('p', { class: 'note' }, spot.pets ? 'Pets and jars from any boss, duplicates included.' : 'Total GP gained from uniques.',
      holder && (gap ? ` ${TEAMS[second].name} is ${amount(spot, gap)} behind.` : ` ${TEAMS[second].name} is level, but got there second.`)),
    h('a', { class: 'button', href: '#' + spot.key + (inBosses ? '' : '/bosses') }, inBosses ? 'Back to Map' : spot.pets ? 'View Pet List' : 'View Boss List'));
}
function challengePanel(c) {
  const have = kc[c.key], order = [...TEAM_KEYS].sort((x, y) => have[y] - have[x]);
  return h('section', { class: 'card spot' }, panelTop(c.full),
    h('p', {}, 'Tiebreaker only. Nobody holds this.'),
    ranks(order, t => have[t] + ' KC', t => have[t] / Math.max(1, have[order[0]])),
    h('p', { class: 'note' }, 'A full set is one Jad, one Zuk and one Sol. The most full sets wins a tie.'));
}

// ------------------------------------------------------------ a spot's bosses: the list on the left, the chosen one on the right
let film = null;   // kept when the page redraws, so the video doesn't start over
function model(boss) {
  if (!boss.video) return h('div', { class: 'model none' }, icon(boss.drops[0]?.icon || petIcon(boss.pet)));
  if (film?.boss !== boss) {
    const v = h('video', { class: 'model', role: 'img', 'aria-label': boss.name, playsinline: true, preload: 'auto', width: 600, height: 400 });
    v.muted = v.loop = true;
    v.src = `assets/bosses/${boss.video}.mp4`;
    film = { boss, v };
  }
  const { v } = film;
  if (!stillOnly.matches) setTimeout(() => v.play().catch(() => {}));
  return v;
}

function bossView(spot, id) {
  const list = spot.pets ? BOSSES.filter((b, i) => b.pet && BOSSES.findIndex(o => o.pet === b.pet) === i).sort(byName) : BOSSES.filter(b => b.spot === spot.key);
  const boss = list.find(b => slug(b.name) === id) || list[0];
  const teamGp = (b, t) => b.drops.reduce((n, d) => n + countOf(result, b, d.name)[t] * d.gp, 0);
  const sum = values => values.reduce((n, v) => n + v, 0);
  const worth = b => spot.pets ? sum([b.pet, b.jar?.name].filter(Boolean).flatMap(p => Object.values(petCounts(result, p)))) : sum(TEAM_KEYS.map(t => teamGp(b, t)));
  const line = (name, file, price, note, counts, look) => h('tr', { class: look }, h('th', { scope: 'row' }, h('div', { class: 'item' }, h('span', { class: 'slot' }, icon(file)), h('div', {}, name, note && h('small', {}, note)))), h('td', { class: 'gp' }, price),
    TEAM_KEYS.map(t => h('td', { class: `n ${t} ${counts[t] ? '' : 'zero'}` }, counts[t],
      testing && h('button', { 'aria-label': `Add ${name} for ${TEAMS[t].name}`, 'data-add': name + '|' + t, onclick: () => { drops.push([t, boss.name, name]); update(); } }, '+'))));
  return h('section', { class: 'bosses' },
    h('nav', { class: 'spots', 'aria-label': 'Regions and raids' }, SPOTS.map(s => h('a', { href: `#${s.key}/bosses`, class: `${result.spots[s.key].holder || 'open'} ${s.raid ? 'raid' : ''}`, title: s.full, 'aria-current': s === spot ? 'true' : null },
      h('img', { src: `assets/banners/${s.raid ? 'raid' : s.key}.png`, alt: '' }), s.name))),
    h('h2', { class: 'bosses-title' }, `${title(spot)} ${spot.pets ? 'Pets and Jars' : spot.raid ? 'Uniques' : 'Bosses'}`),
    h('nav', { class: 'list', 'aria-label': 'Bosses' }, list.map(b => h('a', { href: `#${spot.key}/bosses/${slug(b.name)}`, 'aria-current': b === boss ? 'true' : null },
      h('span', {}, b.name), h('span', { class: 'sum' }, worth(b) ? spot.pets ? worth(b) : gpText(worth(b)) : '-')))),
    h('div', { class: 'page' },
      h('header', {}, h('div', {}, h('h3', {}, boss.name),
        h('p', {}, spot.pets ? 'Counts as pets: ' : 'Uniques: ', h('b', {}, spot.pets ? [boss.pet, boss.jar?.name].filter(Boolean).join(', ') : boss.drops.length)),
        !spot.pets && h('p', {}, 'Won here so far: ', h('b', {}, gpText(worth(boss))))), model(boss)),
      h('div', { class: 'scroll' }, h('table', {},
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, spot.pets ? 'Pet or jar' : 'Drop'), h('th', { scope: 'col', class: 'gp' }, spot.pets ? '' : 'GE price'),
          TEAM_KEYS.map(t => h('th', { scope: 'col', class: 'n' }, short(t))))),
        h('tbody', {}, !spot.pets && boss.drops.map(d => line(d.name, d.icon, d.gp ? gpText(d.gp) : '-', d.note, countOf(result, boss, d.name))),
          boss.pet && line(boss.pet, petIcon(boss.pet), spot.pets ? '' : 'Pet', spot.pets ? null : 'counts for Karamja', petCounts(result, boss.pet), 'pet'),
          boss.jar && line(boss.jar.name, boss.jar.icon, spot.pets ? '' : 'Jar', spot.pets ? null : 'counts for Karamja', petCounts(result, boss.jar.name), 'pet')),
        !spot.pets && h('tfoot', {}, h('tr', {}, h('th', { scope: 'row', colspan: 2 }, 'GP from this boss'), TEAM_KEYS.map(t => h('td', { class: 'n ' + t }, gpText(teamGp(boss, t))))))))));
}

// ------------------------------------------------------------ the rules, as simply as possible
const RULES = [
  ['asgarnia.png', 'Kill bosses', 'Get unique drops for your team.'],
  ['wilderness.png', 'Take regions and raids', 'Each one goes to the team with the most GP from its bosses.'],
  ['karamja.png', 'Karamja is for pets', 'The team with the most pets holds it. Jars count as pets.'],
  ['raid.png', 'Steal from other teams', 'Get more than the team holding it, and it becomes yours.'],
  ['varlamore.png', 'Hold the most to win', `There are ${SPOTS.length} to take: ten regions and four raids.`],
];
const rulesView = () => h('section', { class: 'card rules' }, h('h2', {}, 'Rules'),
  h('ol', {}, RULES.map(([art, name, text]) => h('li', {}, h('img', { src: 'assets/banners/' + art, alt: '' }), h('div', {}, h('h3', {}, name), h('p', {}, text))))),
  h('div', { class: 'tied' }, h('h3', {}, 'What if teams tie?'), h('p', {}, 'Beat Jad, Zuk and Sol. One of each makes a set, and the most sets wins.'),
    h('div', { class: 'capes' }, CHALLENGES.map(c => h('span', {}, h('img', { src: 'assets/banners/' + c.art, alt: '' }), c.name)))),
  h('a', { class: 'button', href: '#' }, 'Back to Map'));

// ------------------------------------------------------------ putting it together
function update() { result = score(drops, kc); render(); }
function render() {
  const [key, page, id] = location.hash.slice(1).split('/'), spot = spotBy(key), challenge = CHALLENGES.find(c => c.key === key), inBosses = !!spot && page === 'bosses', inRules = key === 'rules';
  // Redrawing loses the keyboard focus and the list's scroll, so note them and put them back.
  const on = document.activeElement, add = on?.dataset?.add, where = ['.rules-link', '.list', '.spots', '.button', '.tools'].find(c => on?.closest?.(c)), scroll = document.querySelector('.list')?.scrollTop;
  if (inBosses || inRules) light(null);
  root.replaceChildren(
    h('header', { class: 'top' },
      h('h1', {}, h('a', { href: '#' }, EVENT.title)),
      h('div', { class: 'tools' }, h('a', { class: 'button rules-link', href: inRules ? '#' : '#rules', 'aria-current': inRules ? 'page' : null }, 'Rules'),
        testing && drops.length > DEMO_DROPS.length && h('button', { onclick: () => { drops.pop(); update(); } }, 'Undo'),
          h('button', { class: 'toggle', 'aria-pressed': String(testing), onclick: () => { testing = !testing; render(); } }, 'Test drops'))),
    h('main', { class: inBosses ? 'in-bosses' : null }, inRules ? rulesView() : inBosses ? bossView(spot, id) : mapView(key),
      h('aside', {}, spot ? spotPanel(spot, inBosses) : challenge ? challengePanel(challenge) : overview())),
    h('footer', {}, testing && 'Testing is on: open a boss and use + to add a drop. Nothing is saved. ',
      `Sample data. GE prices locked on ${PRICED_ON}, from the OSRS Wiki. Unofficial, non-profit fan project. Old School RuneScape art and names belong to Jagex Ltd.`));
  document.title = (inRules ? 'Rules · ' : spot || challenge ? title(spot || challenge) + ' · ' : '') + EVENT.title;
  const list = document.querySelector('.list'), current = list?.querySelector('[aria-current]');
  if (list) { if (scroll != null) list.scrollTop = scroll; else list.scrollTop = current.offsetTop - list.offsetTop - 80; }
  // On a phone the regions are one sliding row, so bring the chosen one into it.
  const tabs = document.querySelector('.spots'), tab = tabs?.querySelector('[aria-current]');
  if (tabs) tabs.scrollLeft = tab.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - tab.offsetWidth) / 2;
  if (add) [...document.querySelectorAll('[data-add]')].find(b => b.dataset.add === add)?.focus({ preventScroll: true });
  else if (where) (where === '.list' ? current : where === '.spots' ? document.querySelector('.spots [aria-current]') : document.querySelector(where === '.tools' ? '.toggle' : where))?.focus({ preventScroll: true });
}
addEventListener('hashchange', render);
render();
