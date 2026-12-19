// The event: teams, spots on the map and dates.
const EVENT = { title: 'Gielinor Conquest', day: 9, days: 14 };
const TEAMS = {
  c: { name: 'Crimson Guard', rgb: [232, 52, 46] },
  a: { name: 'Azure Order', rgb: [48, 140, 255] },
  v: { name: 'Verdant Pact', rgb: [70, 205, 80] },
};
// x and y are positions on the 1780 x 1115 map. id is the region's number in assets/regions.png; shade tells neighbors apart.
const SPOTS = [
  { key: 'kourend', name: 'Kourend', x: 360, y: 335, id: 1 },
  { key: 'varlamore', name: 'Varlamore', x: 335, y: 745, id: 2 },
  { key: 'tirannwn', name: 'Tirannwn', x: 758, y: 540, id: 3, shade: 1.12 },
  { key: 'kandarin', name: 'Kandarin', x: 945, y: 505, id: 4, shade: 0.8 },
  { key: 'fremennik', name: 'Fremennik', x: 1035, y: 305, id: 5, shade: 1.12 },
  { key: 'asgarnia', name: 'Asgarnia', x: 1325, y: 478, id: 6 },
  { key: 'wilderness', name: 'Wilderness', x: 1370, y: 245, id: 7, shade: 0.8 },
  { key: 'morytania', name: 'Morytania', x: 1620, y: 430, id: 8, shade: 0.82 },
  { key: 'desert', name: 'Desert', x: 1465, y: 750, id: 9 },
  { key: 'karamja', name: 'Karamja', x: 1168, y: 768, id: 10, pets: true },   // goes to the most pets
  { key: 'cox', name: 'CoX', full: 'Chambers of Xeric', x: 82, y: 460, raid: true },
  { key: 'tob', name: 'ToB', full: 'Theatre of Blood', x: 1695, y: 590, raid: true },
  { key: 'toa', name: 'ToA', full: 'Tombs of Amascut', x: 1495, y: 920, raid: true },
  { key: 'tfa', name: 'TFA', full: 'The Fractured Archive', x: 1392, y: 610, raid: true },
];
// Tiebreakers only: nobody holds these.
const CHALLENGES = [
  { key: 'jad', name: 'Jad', full: 'TzTok-Jad', x: 1102, y: 632, art: 'jad.webp' },
  { key: 'zuk', name: 'Zuk', full: 'TzKal-Zuk', x: 1226, y: 632, art: 'zuk.gif' },
  { key: 'sol', name: 'Sol', full: 'Sol Heredit', x: 492, y: 682, art: 'sol.png' },
];
