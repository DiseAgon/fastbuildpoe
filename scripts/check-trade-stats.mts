/**
 * Local vs global stat choice, PoE2 weapon bases and rune lines. Run:
 *   node --experimental-strip-types --no-warnings scripts/check-trade-stats.mts
 */
import assert from "node:assert/strict";
import { parseItemText } from "../src/lib/pob/parseItemText.ts";
import { buildItemQuery } from "../src/lib/trade/queryBuilder.ts";
import { getWeaponBase } from "../src/lib/trade/weaponBase.ts";
import type { GameId } from "../src/lib/game/registry.ts";

async function statIds(game: GameId, slot: string, head: string, mods: string[]) {
  const item = parseItemText(`Rarity: RARE\nX\n${head}\nImplicits: 0\n${mods.join("\n")}`, slot);
  assert.ok(item);
  const built = await buildItemQuery(game, item, 80);
  return Object.fromEntries(built.filters.map((f) => [f.text, f.statId]));
}

// Armour pieces search the local stat; the trade site indexes them by it.
const helmet = await statIds("poe2", "Helmet", "Knight Armour", [
  "+50 to Armour",
  "+30 to maximum Energy Shield",
  "35% increased Evasion Rating",
]);
assert.equal(helmet["+50 to Armour"], "explicit.stat_3484657501");
assert.equal(helmet["+30 to maximum Energy Shield"], "explicit.stat_4052037485");
assert.equal(helmet["35% increased Evasion Rating"], "explicit.stat_124859000");

const gloves = await statIds("poe1", "Gloves", "Titan Gauntlets", ["+30 to maximum Energy Shield"]);
assert.equal(gloves["+30 to maximum Energy Shield"], "explicit.stat_4052037485");

// The same words on jewellery are the global stat.
const ring = await statIds("poe2", "Ring 1", "Ruby Ring", ["+50 to Armour", "+40 to Evasion Rating"]);
assert.equal(ring["+50 to Armour"], "explicit.stat_809229260");
assert.equal(ring["+40 to Evasion Rating"], "explicit.stat_2144192055");

// PoE2 weapon crit has no "(Local)" label but is still the local stat.
const sword = await statIds("poe2", "Weapon 1", "Shortsword", [
  "+100 to Accuracy Rating",
  "20% increased Critical Hit Chance",
]);
assert.equal(sword["+100 to Accuracy Rating"], "explicit.stat_691932474");
assert.equal(sword["20% increased Critical Hit Chance"], "explicit.stat_2375316951");
const amulet = await statIds("poe2", "Amulet", "Gold Amulet", ["20% increased Critical Hit Chance"]);
assert.equal(amulet["20% increased Critical Hit Chance"], "explicit.stat_587431675");

// Charm prefix: the trade text carries an item-class qualifier PoB never writes.
const charm = parseItemText(`Rarity: MAGIC\nThawing Charm\nImplicits: 0\n18% increased Duration`, "Charm 1");
assert.ok(charm);
assert.equal((await buildItemQuery("poe2", charm, 80)).filters[0]?.statId, "explicit.stat_2541588185");

// PoB-PoE2 1.0 keys bases by metadata path; the snapshot must key by name.
assert.equal(getWeaponBase("poe2", "Shortsword")?.physMin, 6);
// PoE2 weapon crit: flat base crit before the increase (5 + 1.5) * 1.2 = 7.8,
// and the crit mods stay off while the Crit % property filter carries them.
const critSword = parseItemText(
  `Rarity: RARE\nX\nShortsword\nImplicits: 0\n+1.5% to Critical Hit Chance\n20% increased Critical Hit Chance`,
  "Weapon 1",
);
assert.ok(critSword);
const critQuery = await buildItemQuery("poe2", critSword, 80);
assert.equal(critQuery.equipment.find((e) => e.field === "crit")?.itemValue, 7.8);
assert.ok(critQuery.filters.every((f) => f.group === "off"));
// Runeforged bases share a name across different stats: no single DPS base.
assert.equal(getWeaponBase("poe2", "Runemastered Vampiric Longsword"), null);

// Runes are socketed by the buyer: matched to the augment stat, off by default.
const runed = parseItemText(
  `Rarity: RARE\nX\nKnight Armour\nImplicits: 1\n{rune}+12% to Fire Resistance\n+80 to maximum Life`,
  "Body Armour",
);
assert.ok(runed);
const runedQuery = await buildItemQuery("poe2", runed, 80);
const rune = runedQuery.filters.find((f) => f.text === "+12% to Fire Resistance");
assert.equal(rune?.statId, "rune.stat_3372524247");
assert.equal(rune?.group, "off");
assert.ok(!JSON.stringify(runedQuery.query.stats).includes("rune.stat_"));

console.log("check-trade-stats: ok");
