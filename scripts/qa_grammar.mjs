#!/usr/bin/env node
import fs from "node:fs";
import grammar from "../js/grammar.js";

const real = JSON.parse(fs.readFileSync("data/real.json", "utf8"));
const handFakes = JSON.parse(fs.readFileSync("data/fakes.json", "utf8"));
const realIndex = grammar.buildRealIndex(real);

const avgLen = (arr) => (arr.reduce((s, t) => s + t.length, 0) / arr.length).toFixed(1);

const collisions = handFakes.filter((f) => grammar.isTooCloseToReal(f, realIndex));
const generated30 = grammar.generateBatch(30, real);

console.log(`Real corpus: ${real.length} titles (avg length ${avgLen(real.map((r) => r.title))} chars)`);
console.log(`Hand fakes:  ${handFakes.length} titles (avg length ${avgLen(handFakes)} chars)`);
console.log(`Hand collisions against real.json: ${collisions.length}`);
if (collisions.length) {
  for (const c of collisions) console.log(`  COLLISION: ${c}`);
}

console.log(`\n30 Generated Fakes (avg length ${avgLen(generated30)} chars):`);
generated30.forEach((t, i) => console.log(`${String(i + 1).padStart(2, " ")}. ${t}`));

