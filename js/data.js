// The rules. The highest GP from a spot's uniques holds it; Karamja goes to the most pets, and jars count as pets. Most spots wins.
// Ties: full sets of Jad, Zuk and Sol, then total GP.
const TEAM_KEYS = Object.keys(TEAMS);
const perTeam = value => Object.fromEntries(TEAM_KEYS.map(t => [t, value]));
const slug = name => name.toLowerCase().replace(/['.]/g, '').replace(/[^a-z0-9]+/g, '-');
const spotBy = key => SPOTS.find(s => s.key === key);

function findDrop(bossName, item) {
  const boss = BOSSES.find(b => b.name === bossName), drop = boss?.drops.find(d => d.name === item);
  if (!drop && (!boss || (boss.pet !== item && boss.jar?.name !== item))) throw new Error(`Unknown drop: ${bossName}, ${item}`);
  return { boss, drop };   // no drop means it's the pet or jar
}

// drops is oldest first. A team has to beat the holder, not just match it, so ties go to whoever got there first.
function score(drops, kc) {
  const spots = Object.fromEntries(SPOTS.map(s => [s.key, { total: perTeam(0), holder: null }]));
  const counts = {}, gp = perTeam(0), pets = perTeam(0);
  const add = (key, team, amount) => {
    const s = spots[key];
    s.total[team] += amount;
    if (s.total[team] > (s.holder ? s.total[s.holder] : 0)) s.holder = team;
  };
  for (const [team, bossName, item] of drops) {
    const { boss, drop } = findDrop(bossName, item);
    (counts[bossName + '|' + item] ||= perTeam(0))[team]++;
    if (drop) { gp[team] += drop.gp; add(boss.spot, team, drop.gp); }
    else { pets[team]++; add('karamja', team, 1); }
  }
  const sets = Object.fromEntries(TEAM_KEYS.map(t => [t, Math.min(...CHALLENGES.map(c => kc[c.key][t]))]));
  const held = Object.fromEntries(TEAM_KEYS.map(t => [t, SPOTS.filter(s => spots[s.key].holder === t)]));
  const rank = [...TEAM_KEYS].sort((x, y) => held[y].length - held[x].length || sets[y] - sets[x] || gp[y] - gp[x]);
  return { spots, counts, gp, pets, sets, held, rank };
}

const countOf = (result, boss, item) => result.counts[boss.name + '|' + item] || perTeam(0);
// For a pet or a jar. A pet can come from more than one boss, such as both Gauntlets.
const petCounts = (result, pet) => Object.fromEntries(TEAM_KEYS.map(t =>
  [t, BOSSES.filter(b => b.pet === pet || b.jar?.name === pet).reduce((n, b) => n + countOf(result, b, pet)[t], 0)]));
const ranked = spot => [...TEAM_KEYS].sort((x, y) => spot.total[y] - spot.total[x] || (y === spot.holder) - (x === spot.holder));
const gpText = n => n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e8 ? Math.round(n / 1e6) + 'M' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(n);
