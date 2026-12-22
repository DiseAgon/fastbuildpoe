/**
 * Parser checks for PoB 3.30 item text. Run:
 *   node --experimental-strip-types --no-warnings scripts/check-item-parse.mts
 */
import assert from "node:assert/strict";
import { parseItemText } from "../src/lib/pob/parseItemText.ts";

function modsOf(raw: string, slot?: string) {
  const item = parseItemText(raw, slot);
  assert.ok(item, "item parsed");
  return item;
}

const grouped = modsOf(`Rarity: UNIQUE
Example
Iron Ring
Version: Current
Version: Legacy
Selected Version: 1
Variant: Fire
Variant: Cold
Selected Variant Group: 1=2
{group:1}{variant:1}Ruby Ring
{group:1}{variant:2}Sapphire Ring
Quality: 20
Implicits: 2
{group:1}{variant:1}+10% to Fire Resistance
{group:1}{variant:2}+10% to Cold Resistance
{group:1}{variant:1}{version:1}Adds 5 to 10 Fire Damage
{group:1}{variant:2}{version:1}Adds 5 to 10 Cold Damage
{group:1}{variant:2}{version:2}Adds 1 to 2 Cold Damage
`);
assert.equal(grouped.baseType, "Sapphire Ring");
assert.equal(grouped.quality, 20);
assert.deepEqual(
  grouped.mods.map((m) => m.text),
  ["+10% to Cold Resistance", "Adds 5 to 10 Cold Damage"],
);
assert.equal(grouped.mods[0].type, "implicit");
assert.equal(grouped.mods[1].type, "explicit");

const classic = modsOf(`Rarity: UNIQUE
Mageblood
Heavy Belt
Selected Variant: 1
Has Alt Variant: true
Selected Alt Variant: 2
Implicits: 0
{variant:1}10% increased Flask Effect
{variant:2}15% increased Flask Effect
{variant:3}20% increased Flask Effect
`);
assert.deepEqual(
  classic.mods.map((m) => m.text),
  ["10% increased Flask Effect", "15% increased Flask Effect"],
);

const earlyBase = modsOf(`Rarity: UNIQUE
Name
Sapphire Ring
Item Level: 86
Selected Variant Group: 1=2
{group:1}{variant:1}Ruby Ring
{group:1}{variant:2}Sapphire Ring
Quality: 20
Implicits: 1
+30% to Cold Resistance
+80 to maximum Life
`);
assert.equal(earlyBase.baseType, "Sapphire Ring");
assert.equal(earlyBase.quality, 20);
assert.equal(earlyBase.itemLevel, 86);
assert.equal(earlyBase.mods[0].type, "implicit");
assert.equal(earlyBase.mods[0].text, "+30% to Cold Resistance");
assert.equal(earlyBase.mods[1].type, "explicit");

const escape = modsOf(`Rarity: UNIQUE
Impossible Escape
Viridian Jewel
League: Sentinel
Variant: Acrobatics
Variant: The Agnostic
Selected Variant: 2
Radius: Small
Limited to: 1
Implicits: 0
{variant:1}Passives in radius of Acrobatics can be allocated without being connected to your tree
{variant:2}Passives in radius of The Agnostic can be allocated without being connected to your tree
`);
assert.equal(escape.baseType, "Viridian Jewel");
assert.deepEqual(escape.mods.map((m) => m.text), [
  "Passives in radius of The Agnostic can be allocated without being connected to your tree",
]);

const colonName = modsOf(`
			Rarity: RARE
Leveling: minion wand
Calling Wand
Item Level: 25
Quality: 0
Implicits: 1
Minions deal 14% increased Damage
Minions deal 25% increased Damage
`);
assert.equal(colonName.name, "Leveling: minion wand");
assert.equal(colonName.baseType, "Calling Wand");
assert.equal(colonName.itemLevel, 25);
assert.equal(colonName.mods[0].type, "implicit");
assert.equal(colonName.mods.length, 2);

const rare = modsOf(`Rarity: RARE
Loath Cut
Vaal Regalia
Item Level: 84
Quality: 20
Implicits: 1
+12% to Cold Resistance
+50 to maximum Life
`);
assert.equal(rare.baseType, "Vaal Regalia");
assert.equal(rare.mods.length, 2);
assert.equal(rare.mods[0].type, "implicit");

const viscera = modsOf(
  `Item Class: Viscera
Flaming Furnace
Head
Take this to the Wickerman in a town or hideout to attach it.
+10% to Fire Resistance
`,
  "Wickerman Head",
);
assert.equal(viscera.rarity, "normal");
assert.equal(viscera.name, "Flaming Furnace");
assert.deepEqual(
  viscera.mods.map((m) => m.text),
  ["+10% to Fire Resistance"],
);

// PoB 3.30 item sets use the slot name "Head", and the label sits after Item Level.
const pobViscera = modsOf(
  `Rarity: NORMAL
Flaming Furnace
Item Level: 80
Head
+10% to Fire Resistance
Take this to the Wickerman in a town or hideout to attach it.
`,
  "Head",
);
assert.equal(pobViscera.name, "Flaming Furnace");
assert.equal(pobViscera.itemLevel, 80);
assert.deepEqual(
  pobViscera.mods.map((m) => m.text),
  ["+10% to Fire Resistance"],
);

const zwsp = modsOf(`Rarity: RARE
Name
Vaal Regalia
Implicits: 0
+50\u200b to maximum Life
`);
assert.equal(zwsp.mods[0].values[0], 50);
assert.equal(zwsp.mods[0].template, "# to maximum Life");

const doubled = modsOf(`Rarity: UNIQUE
Name
Iron Ring
Implicits: 0
+20 to maximum Life
Double Corrupted
`);
assert.equal(doubled.corrupted, true);
assert.equal(doubled.mods.length, 1);

// PoB-PoE2 1.0 (Item.lua BuildRaw): rune lines lead the implicit block,
// runeforging base choices are `{base:N}` lines, flags are PoE2 wording.
const poe2 = modsOf(`Rarity: UNIQUE
Morior Invictus
Grand Regalia
Armour: 300
Item Level: 82
Base Variant: Regular Base
Base Variant: Runemastered
Selected Base Variant: 2
{base:1}Grand Regalia
{base:2}Runemastered Grand Regalia
Quality: 20
Sockets: S S
Rune: Greater Iron Rune
Rune: None
Implicits: 3
{rune}+12% to Fire Resistance
{base:1}+20 to Strength
{base:2}+30 to Spirit
+100 to Armour
Desecrated Prefix
Sanctified
Twice Corrupted
`, "Body Armour");
assert.equal(poe2.baseType, "Runemastered Grand Regalia");
assert.equal(poe2.corrupted, true);
assert.deepEqual(
  poe2.mods.map((m) => [m.type, m.text]),
  [
    ["rune", "+12% to Fire Resistance"],
    ["implicit", "+30 to Spirit"],
    ["explicit", "+100 to Armour"],
  ],
);

// PoE2 1.0 weapons socket jewels.
const weaponJewel = modsOf(`Rarity: RARE
X
Ruby
Implicits: 0
+10% to Fire Resistance
`, "Weapon 1 Swap Jewel Socket 1");
assert.equal(weaponJewel.category, "jewel");

console.log("check-item-parse: ok");
