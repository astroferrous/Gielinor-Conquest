# Gielinor Conquest

A clan event for Old School RuneScape: teams fight over a map of Gielinor with the uniques they get. This is a clickable concept with made-up teams and drops.

## Rules

- There are 14 spots to hold: ten regions and four raids. The team holding the most at the end wins.
- A region goes to the team with the highest total GP from its bosses' uniques. A raid goes to the team with the highest total from that raid.
- Karamja goes to the team with the most pets from any boss, duplicates included. Jars count as pets.
- To take a spot, a team has to beat the holder, not just match them.
- If teams tie on spots, the most full sets wins. A full set is one Jad, one Zuk and one Sol. After that, it's total GP.

## Changing it

- Teams and spots: `js/config.js`
- Bosses and drops: `tools/drops.txt`, then run `python tools/prices.py` to fetch prices. Run it once when the event starts, so prices stay locked.
- Drops you can't sell until you turn them into something, like the Araxyte fang, are priced from what they make. The recipes are in `tools/drops.txt`.
- Boss animations: `assets/bosses`, named in the third column of `tools/drops.txt`
- Sample drops and KC: `js/demo.js`

Serve the folder to open it, such as with `python -m http.server`.

Unofficial, non-profit fan project. Old School RuneScape art and names belong to Jagex Ltd. Prices and item icons come from the [OSRS Wiki](https://oldschool.runescape.wiki). The fonts are RuneScape Chat by WolfieMario and RuneScape Bold by Bucket.
