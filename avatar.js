// mascot-avatars — procedural avatars following the "IP as Logo" rules:
// one silhouette of 4–7 large rounded shapes, two IP colors + one solid,
// gently muted background, features die-cut in the background color, a tiny
// optional mouth, barely-there internal shading, and the character emerging
// from the lower-left corner filling 85–95% of the canvas.
// Works in Node (module.exports) and the browser (window.MascotAvatar).

(function () {
    "use strict";

    // ---------- deterministic RNG ----------

    function seedHash(str) { // xmur3
        let h = 1779033703 ^ str.length;
        for (let i = 0; i < str.length; i++) {
            h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
            h = (h << 13) | (h >>> 19);
        }
        h = Math.imul(h ^ (h >>> 16), 2246822507);
        h = Math.imul(h ^ (h >>> 13), 3266489909);
        return (h ^= h >>> 16) >>> 0;
    }

    function mulberry32(a) {
        return function () {
            a |= 0; a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

    // ---------- palettes: [background, primary, secondary] ----------
    // Backgrounds are gently muted but clearly chromatic: never vivid, never gray.

    const PALETTES = [
        { name: "Navy Cream", bg: "#223154", p: "#f2e8d5", s: "#e2795b" },
        { name: "Coral Pop", bg: "#da6458", p: "#ffe8d1", s: "#37415e" },
        { name: "Forest", bg: "#1f3a2d", p: "#b7dba8", s: "#f0c75e" },
        { name: "Grape", bg: "#3b2a56", p: "#cbb1f0", s: "#ffb45c" },
        { name: "Ocean", bg: "#14405c", p: "#7fd1e0", s: "#f2f7f5" },
        { name: "Sunny", bg: "#eec765", p: "#33302b", s: "#fdf3dd" },
        { name: "Rose", bg: "#8c2f4f", p: "#ffd9e0", s: "#f7a072" },
        { name: "Slate", bg: "#232f3e", p: "#e6e8ea", s: "#9aa3ad" },
        { name: "Emerald", bg: "#0f7a5a", p: "#d8f3e6", s: "#ffd166" },
        { name: "Tangerine", bg: "#e88456", p: "#3a2e39", s: "#ffedd8" },
    ];

    // ---------- shape helpers ----------

    const F = (n) => Math.round(n * 10) / 10;

    function circle(cx, cy, r, fill) {
        return `<circle cx="${F(cx)}" cy="${F(cy)}" r="${F(r)}" fill="${fill}"/>`;
    }
    function ellipse(cx, cy, rx, ry, fill, rot) {
        const t = rot ? ` transform="rotate(${rot} ${F(cx)} ${F(cy)})"` : "";
        return `<ellipse cx="${F(cx)}" cy="${F(cy)}" rx="${F(rx)}" ry="${F(ry)}" fill="${fill}"${t}/>`;
    }
    function rrect(x, y, w, h, r, fill) {
        return `<rect x="${F(x)}" y="${F(y)}" width="${F(w)}" height="${F(h)}" rx="${F(r)}" fill="${fill}"/>`;
    }
    // Triangle with a visibly blunt, rounded tip (no sharp points allowed).
    function bluntTri(bx1, by1, bx2, by2, tx, ty, tipR, fill) {
        const d1 = Math.hypot(tx - bx1, ty - by1);
        const d2 = Math.hypot(tx - bx2, ty - by2);
        const ax = tx + ((bx1 - tx) * tipR) / d1, ay = ty + ((by1 - ty) * tipR) / d1;
        const cx = tx + ((bx2 - tx) * tipR) / d2, cy = ty + ((by2 - ty) * tipR) / d2;
        return `<path d="M ${F(bx1)} ${F(by1)} L ${F(ax)} ${F(ay)} Q ${F(tx)} ${F(ty)} ${F(cx)} ${F(cy)} L ${F(bx2)} ${F(by2)} Z" fill="${fill}"/>`;
    }

    // Seeded face-trait variants shared across species (V = { eyes, mouth }).
    function eyePair(V, C, dx, dy, s) {
        s = s || 1;
        if (V.eyes === "round") {
            return [circle(-dx, dy, 15 * s, C.bg), circle(dx, dy, 15 * s, C.bg)];
        }
        return [ellipse(-dx, dy, 15 * s, 23 * s, C.bg), ellipse(dx, dy, 15 * s, 23 * s, C.bg)];
    }
    // The mouth is tiny and optional: it appears only for some seeds.
    function mouthShape(V, C, y, w) {
        if (V.mouth === "none") return "";
        w *= 0.8;
        if (V.mouth === "smile") {
            return `<path d="M ${F(-w)} ${F(y)} Q 0 ${F(y + w * 0.9)} ${F(w)} ${F(y)}" fill="none" stroke="${C.bg}" stroke-width="11" stroke-linecap="round"/>`;
        }
        return ellipse(0, y + 8, w, w * 0.72, C.bg);
    }

    // ---------- species ----------
    // Each draws in local coords with the head centered near (0,0) and the torso
    // extending down past y=400 (cropped by the canvas bottom). Returns:
    //   body: primary/secondary silhouette shapes (also used as the shading clip)
    //   face: eyes + mouth, die-cut in the background color
    //   topY: highest local point, used to size the 85–95% fill
    //   side: half-width that must stay on-canvas so paired identifying features
    //         (ears, horns, antennae, wings) remain visible; the torso may crop

    const SPECIES = {
        ghost(rng, C, V) {
            const eyeY = -30 + rng() * 14;
            return {
                topY: -150,
                side: 185,
                body: [
                    circle(0, 0, 150, C.p),
                    rrect(-150, 0, 300, 420, 0, C.p),
                    ellipse(-178, 85, 46, 68, C.p, 16),
                    ellipse(178, 85, 46, 68, C.p, -16),
                    ellipse(0, 260, 92, 145, C.s),
                ],
                face: [...eyePair(V, C, 52, eyeY, 1.15), mouthShape(V, C, 42, 24)],
            };
        },

        cat(rng, C, V) {
            const eyeY = -12 + rng() * 12;
            return {
                topY: -218,
                side: 150,
                body: [
                    circle(0, 20, 150, C.p),
                    bluntTri(-138, -25, -35, -118, -142, -218, 32, C.p),
                    bluntTri(138, -25, 35, -118, 142, -218, 32, C.p),
                    bluntTri(-112, -58, -55, -110, -112, -168, 18, C.s),
                    bluntTri(112, -58, 55, -110, 112, -168, 18, C.s),
                    ellipse(0, 340, 195, 210, C.p),
                ],
                face: [
                    ...eyePair(V, C, 58, eyeY, 1.05),
                    bluntTri(-22, 52, 22, 52, 0, 84, 9, C.bg),
                ],
            };
        },

        bear(rng, C, V) {
            const eyeY = -18 + rng() * 12;
            return {
                topY: -163,
                side: 158,
                body: [
                    circle(-100, -105, 58, C.p),
                    circle(100, -105, 58, C.p),
                    circle(0, 20, 150, C.p),
                    circle(-100, -105, 30, C.s),
                    circle(100, -105, 30, C.s),
                    ellipse(0, 330, 200, 205, C.p),
                    ellipse(0, 78, 78, 56, C.s),
                ],
                face: [...eyePair(V, C, 62, eyeY), ellipse(0, 62, 25, 17, C.bg)],
            };
        },

        bunny(rng, C, V) {
            const tilt = 8 + rng() * 6;
            return {
                topY: -268,
                side: 142,
                body: [
                    ellipse(-60, -145, 41, 125, C.p, -tilt),
                    ellipse(60, -145, 41, 125, C.p, tilt),
                    ellipse(-60, -140, 20, 82, C.s, -tilt),
                    ellipse(60, -140, 20, 82, C.s, tilt),
                    circle(0, 50, 142, C.p),
                    ellipse(0, 350, 190, 210, C.p),
                ],
                face: [...eyePair(V, C, 55, 25, 0.95), mouthShape(V, C, 88, 20)],
            };
        },

        robot(rng, C, V) {
            const mouthW = 70 + rng() * 30;
            return {
                topY: -222,
                side: 178,
                body: [
                    rrect(-9, -190, 18, 85, 9, C.p),
                    circle(0, -196, 26, C.p),
                    rrect(-178, -45, 36, 90, 16, C.p),
                    rrect(142, -45, 36, 90, 16, C.p),
                    rrect(-140, -125, 280, 240, 52, C.p),
                    rrect(-112, 115, 224, 300, 42, C.p),
                    rrect(-95, -78, 190, 76, 34, C.s),
                ],
                face: [
                    ...eyePair(V, C, 45, -40, 0.95),
                    rrect(-mouthW / 2, 32, mouthW, 26, 13, C.bg),
                ],
            };
        },

        blob(rng, C, V) {
            const tuftTilt = 8 + rng() * 12;
            return {
                topY: -200,
                side: 166,
                body: [
                    ellipse(0, -158, 25, 44, C.p, tuftTilt),
                    ellipse(0, 15, 166, 156, C.p),
                    ellipse(0, 320, 185, 210, C.p),
                    circle(-98, 58, 26, C.s),
                    circle(98, 58, 26, C.s),
                ],
                face: [...eyePair(V, C, 52, -18, 1.1), mouthShape(V, C, 55, 28)],
            };
        },

        bird(rng, C, V) {
            const eyeY = -35 + rng() * 12;
            return {
                topY: -192,
                side: 165,
                body: [
                    ellipse(28, -152, 22, 40, C.p, 20),
                    circle(0, 0, 142, C.p),
                    ellipse(-146, 170, 54, 95, C.p, 12),
                    ellipse(146, 170, 54, 95, C.p, -12),
                    ellipse(0, 290, 200, 215, C.p),
                    bluntTri(-36, 38, 36, 38, 0, 112, 15, C.s),
                ],
                face: eyePair(V, C, 55, eyeY),
            };
        },

        dog(rng, C, V) {
            const earTilt = 10 + rng() * 8;
            return {
                topY: -140,
                side: 190,
                body: [
                    ellipse(-152, 50, 50, 118, C.p, earTilt),
                    ellipse(152, 50, 50, 118, C.p, -earTilt),
                    circle(0, 10, 150, C.p),
                    ellipse(0, 330, 200, 205, C.p),
                    ellipse(0, 82, 82, 58, C.s),
                ],
                face: [...eyePair(V, C, 58, -25), ellipse(0, 62, 24, 16, C.bg)],
            };
        },

        frog(rng, C, V) {
            const eyeY = -112 + rng() * 8;
            return {
                topY: -164,
                side: 162,
                body: [
                    circle(-78, -110, 50, C.p),
                    circle(78, -110, 50, C.p),
                    ellipse(0, 15, 162, 135, C.p),
                    ellipse(0, 320, 190, 210, C.p),
                    circle(-108, 55, 24, C.s),
                    circle(108, 55, 24, C.s),
                ],
                face: [...eyePair(V, C, 78, eyeY, 0.75), mouthShape(V, C, 45, 42)],
            };
        },

        penguin(rng, C, V) {
            const eyeY = -42 + rng() * 12;
            return {
                topY: -140,
                side: 185,
                body: [
                    ellipse(-168, 150, 50, 100, C.p, 15),
                    ellipse(168, 150, 50, 100, C.p, -15),
                    circle(0, 0, 140, C.p),
                    ellipse(0, 290, 195, 225, C.p),
                    ellipse(0, 265, 115, 185, C.s),
                    bluntTri(-28, 18, 28, 18, 0, 68, 10, C.bg),
                ],
                face: eyePair(V, C, 52, eyeY, 0.9),
            };
        },

        alien(rng, C, V) {
            const eyeY = -22 + rng() * 10;
            return {
                topY: -223,
                side: 150,
                body: [
                    rrect(-62, -195, 14, 80, 7, C.p),
                    rrect(48, -195, 14, 80, 7, C.p),
                    circle(-55, -205, 18, C.p),
                    circle(55, -205, 18, C.p),
                    ellipse(0, -10, 150, 135, C.p),
                    ellipse(0, 320, 185, 210, C.p),
                    ellipse(0, 70, 55, 32, C.s),
                ],
                face: [...eyePair(V, C, 58, eyeY, 1.4), mouthShape(V, C, 62, 17)],
            };
        },

        mouse(rng, C, V) {
            const eyeY = 0 + rng() * 12;
            return {
                topY: -182,
                side: 190,
                body: [
                    circle(-118, -110, 72, C.p),
                    circle(118, -110, 72, C.p),
                    circle(-118, -110, 40, C.s),
                    circle(118, -110, 40, C.s),
                    circle(0, 35, 140, C.p),
                    ellipse(0, 340, 190, 205, C.p),
                ],
                face: [...eyePair(V, C, 52, eyeY, 0.9), mouthShape(V, C, 78, 17)],
            };
        },
    };

    const SPECIES_NAMES = Object.keys(SPECIES);
    const SIZE = 512;

    // ---------- rendering ----------

    /**
     * Render an avatar as an SVG string.
     * @param {object} opts
     * @param {string} opts.seed     any string; same seed → same avatar
     * @param {string} [opts.species="auto"]  one of SPECIES_NAMES or "auto"
     * @param {string} [opts.palette="auto"]  a PALETTES name or "auto"
     * @param {string} [opts.mode="two"]      "two" or "mono"
     * @param {string} [opts.corner="left"]   "left" (default), "right" (explicit
     *   opt-in), or "auto" (alias for "left", kept for compatibility)
     * @returns {string} SVG markup (512×512 viewBox)
     */
    function renderAvatar(opts) {
        opts = opts || {};
        const rng = mulberry32(seedHash(opts.seed || "avatar"));

        const speciesName = opts.species && opts.species !== "auto"
            ? opts.species : pick(rng, SPECIES_NAMES);
        const palette = opts.palette && opts.palette !== "auto"
            ? PALETTES.find((x) => x.name === opts.palette)
            : pick(rng, PALETTES);
        if (!SPECIES[speciesName]) throw new Error(`unknown species: ${speciesName}`);
        if (!palette) throw new Error(`unknown palette: ${opts.palette}`);
        if (opts.corner && !["left", "right", "auto"].includes(opts.corner)) {
            throw new Error(`unknown corner: ${opts.corner}`);
        }
        // Characters always emerge from the lower-left unless "right" is asked
        // for explicitly. The roll that used to pick a side at random is still
        // drawn, so each seed keeps its v0.2 species, palette and face traits,
        // and the corner never changes anything but placement.
        rng();
        const corner = opts.corner === "right" ? "right" : "left";

        const C = { bg: palette.bg, p: palette.p, s: palette.s };
        if (opts.mode === "mono") C.s = C.p;

        // Seeded face-trait variants, shared across species.
        const eyeRoll = rng(), mouthRoll = rng();
        const V = {
            eyes: eyeRoll < 0.5 ? "oval" : "round",
            mouth: mouthRoll < 0.35 ? "oval" : mouthRoll < 0.65 ? "none" : "smile",
        };

        const m = SPECIES[speciesName](rng, C, V);

        // Scale so the visible character (top of head to bottom crop) fills 85–95%
        // of the canvas. Crop lands mid-torso (~y=330).
        const fill = 0.85 + rng() * 0.10;
        const s = (fill * SIZE) / (330 - m.topY);
        // Push the character as far into its corner as it can go while keeping
        // paired identifying features on-canvas; the torso is free to crop at
        // the side edge, which is what makes it read as emerging from the corner.
        const inset = s * m.side + 6 + rng() * 20;
        const tx = corner === "left" ? inset : SIZE - inset;
        const ty = SIZE * (1 - fill) - s * m.topY;

        const body = m.body.join("");
        // SVG ids are document-global, so inlining several avatars on one page
        // needs per-avatar ids; identical content sharing an id is harmless.
        const uid = seedHash(body).toString(36);
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}">
<defs>
  <clipPath id="sil-${uid}">${body}</clipPath>
  <filter id="soft-${uid}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="30"/></filter>
</defs>
<rect width="${SIZE}" height="${SIZE}" fill="${C.bg}"/>
<g transform="translate(${F(tx)} ${F(ty)}) scale(${F(s * 1000) / 1000})">
  ${body}
  <g clip-path="url(#sil-${uid})">
    <ellipse cx="-65" cy="-75" rx="150" ry="120" fill="#ffffff" opacity="0.06" filter="url(#soft-${uid})"/>
    <ellipse cx="90" cy="240" rx="200" ry="185" fill="#000000" opacity="0.05" filter="url(#soft-${uid})"/>
  </g>
  ${m.face.join("")}
</g>
</svg>`;
    }

    const MascotAvatar = { renderAvatar, PALETTES, SPECIES_NAMES, SIZE };
    if (typeof module !== "undefined" && module.exports) module.exports = MascotAvatar;
    if (typeof window !== "undefined") window.MascotAvatar = MascotAvatar;
})();
