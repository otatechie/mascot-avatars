// Smoke tests for mascot-avatars. Run: npm test
const assert = require("assert");
const { renderAvatar, PALETTES, SPECIES_NAMES } = require("./avatar.js");

// deterministic: same seed → same output
assert.strictEqual(renderAvatar({ seed: "ada" }), renderAvatar({ seed: "ada" }));
assert.notStrictEqual(renderAvatar({ seed: "ada" }), renderAvatar({ seed: "bob" }));

// every species × every palette renders valid-looking SVG
for (const species of SPECIES_NAMES) {
  for (const { name } of PALETTES) {
    const svg = renderAvatar({ seed: "t", species, palette: name });
    assert.ok(svg.startsWith("<svg"), `${species}/${name} not SVG`);
    assert.ok(svg.includes("</svg>"), `${species}/${name} unterminated`);
  }
}

// mono mode renders
renderAvatar({ seed: "t", mode: "mono" });

// corner: lower-left by default and for "auto"; "right" is an explicit opt-in
// that changes nothing but placement (it mirrors the left position)
const txOf = (svg) => parseFloat(svg.match(/translate\(([-\d.]+) /)[1]);
for (const seed of ["ada", "bob", "t", "zed"]) {
  const left = renderAvatar({ seed });
  assert.strictEqual(left, renderAvatar({ seed, corner: "left" }), `${seed}: default is left`);
  assert.strictEqual(left, renderAvatar({ seed, corner: "auto" }), `${seed}: auto is left`);
  const right = renderAvatar({ seed, corner: "right" });
  assert.ok(txOf(left) < 256 && txOf(right) > 256, `${seed}: corner placement`);
  assert.ok(Math.abs(txOf(left) + txOf(right) - 512) < 0.2, `${seed}: right mirrors left`);
}

// bad options throw
assert.throws(() => renderAvatar({ seed: "t", species: "dragon" }));
assert.throws(() => renderAvatar({ seed: "t", palette: "Nope" }));
assert.throws(() => renderAvatar({ seed: "t", corner: "top" }));

// different avatars use different internal SVG ids (safe to inline together)
const idOf = (svg) => svg.match(/clipPath id="([^"]+)"/)[1];
assert.notStrictEqual(idOf(renderAvatar({ seed: "ada" })), idOf(renderAvatar({ seed: "bob" })));
assert.notStrictEqual(
  idOf(renderAvatar({ seed: "ada", species: "cat" })),
  idOf(renderAvatar({ seed: "ada", species: "ghost" }))
);

// ESM entry exposes the same API
import("./avatar.mjs").then((esm) => {
  assert.strictEqual(esm.renderAvatar({ seed: "ada" }), renderAvatar({ seed: "ada" }));
  console.log("ok:", SPECIES_NAMES.length, "species ×", PALETTES.length, "palettes; ids unique; esm ok");
});
