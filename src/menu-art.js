// Ilustraciones del menú "Cuento ilustrado".
// Cada fecha tiene una pequeña escena vectorial propia (viewBox 600×500) que se usa
// en el sello de "La próxima carta" y se rasteriza como textura de las postales 3D.
// Las paletas replican los tokens --tale-* de shared/storybook.css, porque el canvas
// no puede leer variables CSS de un elemento que aún no existe.

export const TALES = {
  menu: { paper: "#f6ecd8", deep: "#ecdcbc", ink: "#2b2236", soft: "#5d5266", night: "#1d2243", accent: "#e0613f", accent2: "#3f7f6e", glow: "#f6c453", stamp: "#c24c2e" },
  flores: { paper: "#fbf0d4", deep: "#f2dfae", ink: "#241f3d", soft: "#5b5576", night: "#15183a", accent: "#f2a922", accent2: "#6c9a4f", glow: "#ffd45e", stamp: "#a8640f" },
  navidad: { paper: "#f8f0e2", deep: "#ecd9bb", ink: "#1f2b29", soft: "#55625d", night: "#10233a", accent: "#c2363f", accent2: "#24584a", glow: "#f1c065", stamp: "#b02f38" },
  "ano-nuevo": { paper: "#f4eefb", deep: "#e2d6f3", ink: "#251b3f", soft: "#625a7d", night: "#1a1336", accent: "#a98bf0", accent2: "#6fc3c9", glow: "#f3d79b", stamp: "#6a4cc0" },
  "san-valentin": { paper: "#fdeee9", deep: "#f6d4cc", ink: "#45182a", soft: "#7d4d5c", night: "#3a1222", accent: "#e0506f", accent2: "#f19a7d", glow: "#ffc7b6", stamp: "#bf3557" },
  cumpleanos: { paper: "#fff4df", deep: "#fbe1b4", ink: "#3b2620", soft: "#775f55", night: "#24324a", accent: "#ff8a5c", accent2: "#58b89a", glow: "#ffd970", stamp: "#c9502a" },
};

// Cada celebración de special-dates.js se asocia a un cuento (paleta), un icono del
// sistema compartido y un tono de acento legible sobre papel claro.
const TALE_BY_ID = {
  "flores-amarillas": "flores",
  navidad: "navidad",
  "ano-nuevo": "ano-nuevo",
  "san-valentin": "san-valentin",
  cumpleanos: "cumpleanos",
};
const ICON_BY_ID = {
  "flores-amarillas": "sunflower",
  navidad: "tree",
  "ano-nuevo": "firework",
  "san-valentin": "heart",
  cumpleanos: "cake",
};
const ICON_BY_TONE = { sunflower: "sunflower", winter: "tree", midnight: "firework", rose: "heart", birthday: "cake" };
const TALE_BY_TONE = { sunflower: "flores", winter: "navidad", midnight: "ano-nuevo", rose: "san-valentin", birthday: "cumpleanos" };

export const taleFor = (celebration) => TALE_BY_ID[celebration.id] || TALE_BY_TONE[celebration.tone] || "menu";
export const iconFor = (celebration) => ICON_BY_ID[celebration.id] || ICON_BY_TONE[celebration.tone] || "sparkle";
export const paletteFor = (celebration) => TALES[taleFor(celebration)];

/* ---------------- utilidades de dibujo ---------------- */

const f = (n) => Math.round(n * 10) / 10;

function seeded(seed) {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// Estrella de 4 puntas con lados cóncavos, como dibujada con pincel.
export function star4(x, y, r, fill, extra = "") {
  const k = r * 0.2;
  return `<path d="M${f(x)} ${f(y - r)}Q${f(x + k)} ${f(y - k)} ${f(x + r)} ${f(y)}Q${f(x + k)} ${f(y + k)} ${f(x)} ${f(y + r)}Q${f(x - k)} ${f(y + k)} ${f(x - r)} ${f(y)}Q${f(x - k)} ${f(y - k)} ${f(x)} ${f(y - r)}Z" fill="${fill}" ${extra}/>`;
}

// Estrella de 8 puntas: una de 4 grande y otra girada más pequeña.
export function star8(x, y, r, fill, inner) {
  return `<g transform="rotate(45 ${f(x)} ${f(y)})">${star4(x, y, r * 0.55, inner || fill, 'opacity=".85"')}</g>${star4(x, y, r, fill)}`;
}

function starField(rand, count, { x0 = 0, x1 = 600, y0 = 0, y1 = 260, colors, minR = 3, maxR = 9 }) {
  let out = "";
  for (let i = 0; i < count; i++) {
    const x = x0 + rand() * (x1 - x0);
    const y = y0 + rand() * (y1 - y0);
    const r = minR + rand() * rand() * (maxR - minR);
    const color = colors[i % colors.length];
    if (r > maxR * 0.7) out += star8(x, y, r, color, "#ffffff");
    else if (r < minR + 1.2) out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.38)}" fill="${color}" opacity=".85"/>`;
    else out += star4(x, y, r, color);
  }
  return out;
}

// Copo de nieve dibujado: seis brazos con ramitas.
function snowflake(x, y, r, color = "#ffffff", opacity = 0.9) {
  let arms = "";
  for (let i = 0; i < 6; i++) {
    arms += `<g transform="rotate(${i * 60} ${f(x)} ${f(y)})"><path d="M${f(x)} ${f(y)}V${f(y - r)}M${f(x)} ${f(y - r * 0.55)}l${f(-r * 0.28)} ${f(-r * 0.24)}M${f(x)} ${f(y - r * 0.55)}l${f(r * 0.28)} ${f(-r * 0.24)}"/></g>`;
  }
  return `<g stroke="${color}" stroke-width="${f(Math.max(1.2, r * 0.16))}" stroke-linecap="round" fill="none" opacity="${opacity}">${arms}</g>`;
}

function heartPath(x, y, s) {
  // Corazón centrado en (x, y) con ancho aproximado 2s.
  return `M${f(x)} ${f(y + s * 0.95)}C${f(x - s * 1.25)} ${f(y + s * 0.15)} ${f(x - s * 1.05)} ${f(y - s * 0.95)} ${f(x - s * 0.5)} ${f(y - s * 0.95)}C${f(x - s * 0.2)} ${f(y - s * 0.95)} ${f(x)} ${f(y - s * 0.7)} ${f(x)} ${f(y - s * 0.45)}C${f(x)} ${f(y - s * 0.7)} ${f(x + s * 0.2)} ${f(y - s * 0.95)} ${f(x + s * 0.5)} ${f(y - s * 0.95)}C${f(x + s * 1.05)} ${f(y - s * 0.95)} ${f(x + s * 1.25)} ${f(y + s * 0.15)} ${f(x)} ${f(y + s * 0.95)}Z`;
}

function heart(x, y, s, base, shade, light, rotate = 0) {
  return `<g transform="rotate(${rotate} ${f(x)} ${f(y)})"><path d="${heartPath(x, y, s)}" fill="${base}"/><path d="${heartPath(x, y, s)}" fill="${shade}" style="clip-path:inset(0 0 0 52%)"/><ellipse cx="${f(x - s * 0.5)}" cy="${f(y - s * 0.45)}" rx="${f(s * 0.22)}" ry="${f(s * 0.14)}" transform="rotate(-35 ${f(x - s * 0.5)} ${f(y - s * 0.45)})" fill="${light}" opacity=".85"/></g>`;
}

function grain(p, opacity = 0.22) {
  return `<filter id="${p}grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .3 0 0 0 0 .24 0 0 0 0 .18 0 0 0 ${opacity} 0"/></filter>`;
}

/* ---------------- escenas ---------------- */

function sunflower(cx, cy, r, tilt = 0, rand) {
  const petals = 16;
  let back = "";
  let front = "";
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * 360;
    const len = r * (0.95 + rand() * 0.12);
    const w = r * 0.2;
    const petal = (rr, ww, fill) =>
      `<path d="M0 ${f(-r * 0.32)}C${f(ww)} ${f(-r * 0.45)} ${f(ww * 0.9)} ${f(-rr * 0.85)} 0 ${f(-rr)}C${f(-ww * 0.9)} ${f(-rr * 0.85)} ${f(-ww)} ${f(-r * 0.45)} 0 ${f(-r * 0.32)}Z" fill="${fill}"/>`;
    back += `<g transform="rotate(${f(a + 360 / petals / 2)})">${petal(len * 1.02, w * 1.05, "#d9850f")}</g>`;
    front += `<g transform="rotate(${f(a)})">${petal(len * 0.92, w, i % 3 === 0 ? "#ffcf4a" : "#f7b52a")}<path d="M0 ${f(-r * 0.4)}Q${f(w * 0.3)} ${f(-len * 0.6)} 0 ${f(-len * 0.82)}" stroke="#fff2a8" stroke-width="${f(r * 0.035)}" stroke-linecap="round" fill="none" opacity=".7"/></g>`;
  }
  let seeds = "";
  for (let i = 0; i < 34; i++) {
    const a = i * 2.399963;
    const d = Math.sqrt(i / 34) * r * 0.3;
    seeds += `<circle cx="${f(Math.cos(a) * d)}" cy="${f(Math.sin(a) * d)}" r="${f(r * 0.03)}" fill="#3a200e"/>`;
  }
  return `<g transform="translate(${f(cx)} ${f(cy)}) rotate(${tilt})">${back}${front}<circle r="${f(r * 0.38)}" fill="#6b3c17"/><circle r="${f(r * 0.33)}" fill="#8a5222"/>${seeds}<path d="M${f(-r * 0.26)} ${f(-r * 0.12)}A${f(r * 0.3)} ${f(r * 0.3)} 0 0 1 ${f(r * 0.05)} ${f(-r * 0.3)}" stroke="#c98a43" stroke-width="${f(r * 0.05)}" stroke-linecap="round" fill="none" opacity=".75"/></g>`;
}

function leaf(x, y, len, angle, base, shade) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${angle})"><path d="M0 0C${f(len * 0.3)} ${f(-len * 0.32)} ${f(len * 0.78)} ${f(-len * 0.3)} ${f(len)} 0C${f(len * 0.7)} ${f(len * 0.26)} ${f(len * 0.28)} ${f(len * 0.22)} 0 0Z" fill="${base}"/><path d="M0 0C${f(len * 0.28)} ${f(len * 0.22)} ${f(len * 0.7)} ${f(len * 0.26)} ${f(len)} 0C${f(len * 0.6)} ${f(len * 0.06)} ${f(len * 0.3)} ${f(len * 0.04)} 0 0Z" fill="${shade}"/><path d="M${f(len * 0.08)} 0Q${f(len * 0.5)} ${f(-len * 0.04)} ${f(len * 0.9)} 0" stroke="${shade}" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
}

function floresScene(p) {
  const rand = seeded(921);
  const stem = (x0, y0, x1, y1, bend) =>
    `<path d="M${x0} ${y0}Q${x0 + bend} ${(y0 + y1) / 2} ${x1} ${y1}" stroke="#3f6b33" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M${x0 - 2} ${y0}Q${x0 + bend - 3} ${(y0 + y1) / 2} ${x1 - 2} ${y1}" stroke="#6c9a4f" stroke-width="4" stroke-linecap="round" fill="none" opacity=".8"/>`;
  let distant = "";
  for (let i = 0; i < 16; i++) {
    const x = 20 + i * 37 + rand() * 18;
    const y = 352 + Math.sin(i * 0.9) * 10 + rand() * 14;
    const s = 4 + rand() * 3;
    distant += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s)}" fill="#f2a922"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 0.42)}" fill="#5a3418"/>`;
  }
  let grass = "";
  for (let i = 0; i < 46; i++) {
    const x = rand() * 600;
    const h = 18 + rand() * 30;
    grass += `<path d="M${f(x)} 500Q${f(x + 4 - rand() * 8)} ${f(500 - h * 0.6)} ${f(x + 8 - rand() * 16)} ${f(500 - h)}" stroke="${i % 2 ? "#2c4f2e" : "#4e7d3e"}" stroke-width="${f(2.5 + rand() * 2)}" stroke-linecap="round" fill="none"/>`;
  }
  let fireflies = "";
  for (let i = 0; i < 9; i++) {
    const x = 40 + rand() * 520;
    const y = 250 + rand() * 170;
    fireflies += `<circle cx="${f(x)}" cy="${f(y)}" r="9" fill="#ffd45e" opacity=".16"/><circle cx="${f(x)}" cy="${f(y)}" r="2.6" fill="#fff1b0"/>`;
  }
  return `<defs>
    <linearGradient id="${p}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121535"/><stop offset=".55" stop-color="#2a2c66"/><stop offset="1" stop-color="#5b4a86"/></linearGradient>
    <radialGradient id="${p}dusk" cx=".3" cy="1" r=".7"><stop offset="0" stop-color="#f2a922" stop-opacity=".45"/><stop offset="1" stop-color="#f2a922" stop-opacity="0"/></radialGradient>
    ${grain(p)}
  </defs>
  <rect width="600" height="500" fill="url(#${p}sky)"/>
  <rect width="600" height="500" fill="url(#${p}dusk)"/>
  ${starField(rand, 30, { y1: 250, colors: ["#ffd45e", "#fff3c4", "#f9e29a"] })}
  <circle cx="468" cy="104" r="78" fill="#ffe7a3" opacity=".09"/>
  <circle cx="468" cy="104" r="56" fill="#ffe7a3" opacity=".14"/>
  <circle cx="468" cy="104" r="40" fill="#fbe3a0"/>
  <path d="M468 64a40 40 0 0 1 0 80a52 52 0 0 0 0-80Z" fill="#efcd7c"/>
  <circle cx="455" cy="94" r="7" fill="#efcd7c"/><circle cx="478" cy="118" r="5" fill="#efcd7c"/><circle cx="452" cy="124" r="3.5" fill="#efcd7c"/>
  <path d="M0 330C90 290 170 300 250 318S430 286 600 312V500H0Z" fill="#26375c"/>
  <path d="M0 352C120 322 220 338 330 350S500 330 600 344V500H0Z" fill="#2f5a4f"/>
  ${distant}
  <path d="M0 392C140 370 260 384 380 392S540 376 600 382V500H0Z" fill="#3f6e45"/>
  <path d="M0 392C140 370 260 384 380 392S540 376 600 382" stroke="#6c9a4f" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${fireflies}
  ${stem(160, 500, 150, 300, -24)}${leaf(156, 420, 64, -160, "#5d8f46", "#3f6b33")}${leaf(152, 372, 54, -24, "#5d8f46", "#3f6b33")}
  ${stem(330, 500, 335, 250, 26)}${leaf(336, 405, 78, -20, "#5d8f46", "#3f6b33")}${leaf(334, 350, 62, -150, "#5d8f46", "#3f6b33")}
  ${stem(482, 500, 486, 336, -16)}${leaf(484, 440, 58, -165, "#5d8f46", "#3f6b33")}
  ${sunflower(150, 300, 56, -12, rand)}
  ${sunflower(335, 248, 70, 8, rand)}
  ${sunflower(486, 336, 46, 14, rand)}
  ${grass}
  <rect width="600" height="500" filter="url(#${p}grain)"/>`;
}

function garlandLights(x0, y0, x1, y1, sag, count, colors) {
  let out = `<path d="M${x0} ${y0}Q${(x0 + x1) / 2} ${y0 + sag} ${x1} ${y1}" stroke="#7a5a2f" stroke-width="2.4" fill="none"/>`;
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const cx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
    const cy = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag) + t * t * y1;
    const c = colors[i % colors.length];
    out += `<circle cx="${f(cx)}" cy="${f(cy + 4)}" r="9" fill="${c}" opacity=".22"/><ellipse cx="${f(cx)}" cy="${f(cy + 5)}" rx="4" ry="5.5" fill="${c}"/><circle cx="${f(cx - 1.3)}" cy="${f(cy + 3.5)}" r="1.4" fill="#fff" opacity=".8"/>`;
  }
  return out;
}

function navidadScene(p) {
  const rand = seeded(1225);
  const tier = (cy, w, h, base, shade) =>
    `<path d="M300 ${cy - h}L${300 + w} ${cy}Q${300 + w * 0.66} ${cy + 14} ${300 + w * 0.33} ${cy + 4}Q300 ${cy + 18} ${300 - w * 0.33} ${cy + 4}Q${300 - w * 0.66} ${cy + 14} ${300 - w} ${cy}Z" fill="${base}"/><path d="M300 ${cy - h}L${300 + w} ${cy}Q${300 + w * 0.66} ${cy + 14} ${300 + w * 0.33} ${cy + 4}Q300 ${cy + 18} 300 ${cy + 10}Z" fill="${shade}"/><path d="M${300 - w * 0.98} ${cy}Q${300 - w * 0.66} ${cy + 14} ${300 - w * 0.33} ${cy + 4}Q300 ${cy + 18} ${300 + w * 0.33} ${cy + 4}Q${300 + w * 0.66} ${cy + 14} ${300 + w * 0.98} ${cy}" stroke="#f4f8fb" stroke-width="6" stroke-linecap="round" fill="none"/>`;
  let flakes = "";
  for (let i = 0; i < 26; i++) {
    const x = rand() * 600;
    const y = rand() * 440;
    if (i % 3 === 0) flakes += snowflake(x, y, 6 + rand() * 6, "#ffffff", 0.85);
    else flakes += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.6 + rand() * 2.4)}" fill="#fff" opacity=".85"/>`;
  }
  let pines = "";
  [40, 82, 118, 470, 515, 560].forEach((x, i) => {
    const h = 46 + (i % 3) * 14;
    const y = 338 - (i % 2) * 6;
    pines += `<path d="M${x} ${y - h}L${x + 20} ${y}H${x - 20}Z" fill="#1c3b4a"/><path d="M${x} ${y - h}L${x + 20} ${y}H${x}Z" fill="#16303d"/>`;
  });
  const gift = (x, y, w, h, base, shade, ribbon) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${base}"/><rect x="${x + w * 0.62}" y="${y}" width="${w * 0.38}" height="${h}" rx="3" fill="${shade}"/><rect x="${x + w / 2 - 4}" y="${y}" width="8" height="${h}" fill="${ribbon}"/><rect x="${x - 3}" y="${y - 8}" width="${w + 6}" height="12" rx="3" fill="${base}"/><rect x="${x + w * 0.62}" y="${y - 8}" width="${w * 0.38 + 3}" height="12" rx="3" fill="${shade}"/><rect x="${x + w / 2 - 4}" y="${y - 8}" width="8" height="12" fill="${ribbon}"/><path d="M${x + w / 2} ${y - 8}c-14-14-24-2-12 2ZM${x + w / 2} ${y - 8}c14-14 24-2 12 2Z" fill="${ribbon}"/>`;
  return `<defs>
    <linearGradient id="${p}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1a2d"/><stop offset=".6" stop-color="#173456"/><stop offset="1" stop-color="#2f5578"/></linearGradient>
    <radialGradient id="${p}glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f1c065" stop-opacity=".55"/><stop offset="1" stop-color="#f1c065" stop-opacity="0"/></radialGradient>
    ${grain(p)}
  </defs>
  <rect width="600" height="500" fill="url(#${p}sky)"/>
  ${starField(rand, 22, { y1: 220, colors: ["#f1c065", "#fff6ea", "#cfe3f2"] })}
  <path d="M112 62a34 34 0 1 0 40 46a27 27 0 1 1-40-46Z" fill="#f6e7c4"/>
  <path d="M0 330C110 296 200 312 300 322S480 300 600 318V500H0Z" fill="#c4d6e6"/>
  ${pines}
  <path d="M0 350C130 330 240 342 340 348S520 330 600 340V500H0Z" fill="#dfeaf3"/>
  <g>
    <rect x="452" y="296" width="96" height="62" fill="#a8323a"/>
    <rect x="510" y="296" width="38" height="62" fill="#8a2830"/>
    <path d="M440 300L500 252L560 300Z" fill="#5a3226"/>
    <path d="M436 302Q470 262 500 248Q530 262 564 302Q548 296 534 300Q516 292 500 296Q482 290 466 300Q452 294 436 302Z" fill="#f4f8fb"/>
    <rect x="520" y="252" width="14" height="30" fill="#5a3226"/><rect x="517" y="248" width="20" height="8" rx="3" fill="#f4f8fb"/>
    <path d="M527 244c-8-10 8-14 0-26s6-14 2-22" stroke="#c9d6e2" stroke-width="5" stroke-linecap="round" fill="none" opacity=".6"/>
    <circle cx="482" cy="326" r="30" fill="url(#${p}glow)"/>
    <rect x="468" y="312" width="28" height="26" rx="3" fill="#f1c065"/>
    <path d="M482 312V338M468 325H496" stroke="#a8323a" stroke-width="3"/>
    <rect x="518" y="320" width="20" height="38" rx="2" fill="#5a3226"/>
  </g>
  <path d="M0 400C160 380 300 392 420 398S560 386 600 392V500H0Z" fill="#eef4f8"/>
  <path d="M0 440C120 426 250 436 380 444S540 430 600 436V500H0Z" fill="#cfdde9"/>
  <ellipse cx="300" cy="432" rx="140" ry="16" fill="#b6c8d8"/>
  <rect x="286" y="396" width="28" height="40" rx="4" fill="#6b4227"/><rect x="300" y="396" width="14" height="40" rx="4" fill="#53321d"/>
  ${tier(400, 128, 110, "#24584a", "#1b4439")}
  ${tier(330, 104, 96, "#2c6a57", "#21503f")}
  ${tier(266, 80, 86, "#357a63", "#285d4b")}
  ${tier(206, 56, 76, "#3d8a6f", "#2e6a55")}
  ${garlandLights(204, 304, 400, 386, 44, 9, ["#f1c065", "#c2363f", "#fff6ea"])}
  ${garlandLights(222, 242, 380, 318, 36, 7, ["#c2363f", "#f1c065", "#fff6ea"])}
  ${garlandLights(246, 186, 358, 244, 28, 5, ["#fff6ea", "#f1c065", "#c2363f"])}
  <circle cx="262" cy="356" r="9" fill="#c2363f"/><circle cx="259" cy="353" r="3" fill="#fff" opacity=".7"/>
  <circle cx="344" cy="290" r="8" fill="#f1c065"/><circle cx="341" cy="287" r="2.6" fill="#fff" opacity=".7"/>
  <circle cx="276" cy="226" r="7" fill="#c2363f"/><circle cx="274" cy="224" r="2.2" fill="#fff" opacity=".7"/>
  <circle cx="300" cy="112" r="36" fill="url(#${p}glow)"/>
  <path d="M300 92L307 106L322 108L311 118L314 133L300 126L286 133L289 118L278 108L293 106Z" fill="#f1c065"/>
  <path d="M300 92L307 106L322 108L311 118L314 133L300 126Z" fill="#d9a347"/>
  ${gift(196, 404, 52, 38, "#c2363f", "#9c2932", "#f1c065")}
  ${gift(352, 410, 44, 32, "#f8f0e2", "#ddd0b8", "#24584a")}
  ${gift(250, 420, 34, 24, "#f1c065", "#d4a14a", "#c2363f")}
  ${flakes}
  <rect width="600" height="500" filter="url(#${p}grain)"/>`;
}

function burst(cx, cy, r, c1, c2, rays = 16) {
  let out = `<circle cx="${cx}" cy="${cy}" r="${r * 1.15}" fill="${c1}" opacity=".08"/>`;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    const r0 = r * 0.28;
    const r1 = r * (i % 2 ? 0.78 : 1);
    const color = i % 2 ? c2 : c1;
    out += `<path d="M${f(cx + Math.cos(a) * r0)} ${f(cy + Math.sin(a) * r0)}L${f(cx + Math.cos(a) * r1)} ${f(cy + Math.sin(a) * r1)}" stroke="${color}" stroke-width="${i % 2 ? 3 : 4.5}" stroke-linecap="round"/>`;
    out += `<circle cx="${f(cx + Math.cos(a) * (r1 + 9))}" cy="${f(cy + Math.sin(a) * (r1 + 9))}" r="${i % 2 ? 2.4 : 3.4}" fill="${color}"/>`;
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    out += `<circle cx="${f(cx + Math.cos(a) * r * 0.5)}" cy="${f(cy + Math.sin(a) * r * 0.5)}" r="2.2" fill="#fff" opacity=".9"/>`;
  }
  return out + star4(cx, cy, r * 0.22, "#fff8e6");
}

function anoNuevoScene(p) {
  const rand = seeded(101);
  const house = (x, w, roofH, wallH, base, side, roof, windows) => {
    const y = 500 - wallH;
    let win = "";
    windows.forEach(([wx, wy, lit]) => {
      win += `<rect x="${x + wx}" y="${y + wy}" width="16" height="20" rx="2" fill="${lit ? "#f3d79b" : "#2a2050"}"/>${lit ? `<path d="M${x + wx + 8} ${y + wy}V${y + wy + 20}" stroke="${base}" stroke-width="2"/>` : ""}`;
    });
    return `<rect x="${x}" y="${y}" width="${w}" height="${wallH}" fill="${base}"/><rect x="${x + w * 0.7}" y="${y}" width="${w * 0.3}" height="${wallH}" fill="${side}"/><path d="M${x - 8} ${y + 2}L${x + w / 2} ${y - roofH}L${x + w + 8} ${y + 2}Z" fill="${roof}"/><path d="M${x + w / 2} ${y - roofH}L${x + w + 8} ${y + 2}H${x + w / 2}Z" fill="#000" opacity=".18"/>${win}`;
  };
  const trail = (x0, y0, x1, y1, c) => `<path d="M${x0} ${y0}Q${(x0 + x1) / 2 + 12} ${(y0 + y1) / 2} ${x1} ${y1}" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 9" fill="none" opacity=".75"/>`;
  return `<defs>
    <linearGradient id="${p}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140e2c"/><stop offset=".55" stop-color="#2e2160"/><stop offset="1" stop-color="#5a3f86"/></linearGradient>
    ${grain(p)}
  </defs>
  <rect width="600" height="500" fill="url(#${p}sky)"/>
  ${starField(rand, 34, { y1: 330, colors: ["#f3d79b", "#ffffff", "#d8c8ff"], maxR: 7 })}
  <path d="M520 54a26 26 0 1 0 22 40a21 21 0 1 1-22-40Z" fill="#f3e6c4"/>
  ${trail(170, 420, 160, 186, "#f3d79b")}${trail(330, 420, 360, 112, "#bdf0f0")}${trail(470, 420, 470, 220, "#d8c8ff")}
  ${burst(160, 170, 76, "#f3d79b", "#ffb86b", 18)}
  ${burst(366, 104, 90, "#6fc3c9", "#bdf0f0", 20)}
  ${burst(474, 212, 58, "#a98bf0", "#e6dbff", 14)}
  <path d="M0 500V390H40V362H66V390H108V372L150 344L196 372V500Z" fill="#3a2d6b"/>
  <path d="M190 500V380L236 350L282 380V500ZM404 500V370H436V346H452V370H520V500ZM520 500V384L560 356L600 384V500Z" fill="#3a2d6b"/>
  ${house(20, 92, 44, 108, "#2b2052", "#231a45", "#1b1336", [[16, 30, true], [54, 30, false], [16, 66, false], [54, 66, true]])}
  ${house(150, 110, 54, 132, "#33275f", "#2a2052", "#1f1640", [[18, 34, false], [52, 34, true], [18, 74, true], [52, 74, false]])}
  ${house(300, 84, 40, 96, "#2b2052", "#231a45", "#1b1336", [[14, 26, true], [50, 26, true]])}
  ${house(424, 120, 58, 120, "#33275f", "#2a2052", "#1f1640", [[18, 32, true], [56, 32, false], [18, 72, false], [56, 72, true]])}
  <rect x="460" y="306" width="16" height="34" fill="#1f1640"/><rect x="456" y="302" width="24" height="8" fill="#2b2052"/>
  <path d="M86 364v-22M76 352h20M80 344h12" stroke="#1b1336" stroke-width="3" stroke-linecap="round"/>
  <g transform="translate(346 354) scale(.9)">
    <ellipse cx="0" cy="0" rx="14" ry="11" fill="#140e2c"/>
    <circle cx="-8" cy="-12" r="8" fill="#140e2c"/>
    <path d="M-14 -16l2-9 5 6ZM-4 -18l3-8 3 8Z" fill="#140e2c"/>
    <path d="M12 4q14 2 10-12" stroke="#140e2c" stroke-width="4" stroke-linecap="round" fill="none"/>
  </g>
  ${garlandLights(112, 392, 300, 404, 30, 10, ["#f3d79b", "#a98bf0", "#6fc3c9"])}
  <rect width="600" height="500" filter="url(#${p}grain)"/>`;
}

function cloud(x, y, s, base, shade) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-60 20C-80 20-80-6-58-8C-58-32-24-38-12-20C-4-44 36-44 42-16C66-22 76 12 54 20Z" fill="${base}"/><path d="M-60 20C-70 18-74 10-70 4C-50 14 20 16 66 8C66 16 60 20 54 20Z" fill="${shade}"/></g>`;
}

function sanValentinScene(p) {
  const rand = seeded(214);
  let small = "";
  for (let i = 0; i < 12; i++) {
    const x = 30 + rand() * 540;
    const y = 40 + rand() * 250;
    small += `<path d="${heartPath(x, y, 5 + rand() * 6)}" fill="${i % 2 ? "#ffc7b6" : "#f6a3b4"}" opacity=".85"/>`;
  }
  const balloon = (x, y, s, rot, sx, sy) =>
    `<path d="M${x} ${y + s * 0.95}C${x - 6} ${y + s * 1.8} ${x + 10} ${y + s * 2.4} ${sx} ${sy}" stroke="#7d4d5c" stroke-width="2" fill="none"/>${heart(x, y, s, "#e0506f", "#c03a5b", "#ff9db0", rot)}`;
  let tulips = "";
  [[60, 470], [104, 480], [520, 466], [560, 478], [470, 484]].forEach(([x, y], i) => {
    const c = i % 2 ? "#fdeee9" : "#f19a7d";
    tulips += `<path d="M${x} ${y + 30}V${y}" stroke="#5f7d4c" stroke-width="4"/><path d="M${x - 10} ${y - 18}L${x - 10} ${y - 2}Q${x} ${y + 8} ${x + 10} ${y - 2}L${x + 10} ${y - 18}L${x + 4} ${y - 10}L${x} ${y - 20}L${x - 4} ${y - 10}Z" fill="${c}"/><path d="M${x} ${y - 20}L${x + 4} ${y - 10}L${x + 10} ${y - 18}L${x + 10} ${y - 2}Q${x + 5} ${y + 4} ${x} ${y + 4}Z" fill="#000" opacity=".1"/>`;
  });
  return `<defs>
    <linearGradient id="${p}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a1630"/><stop offset=".5" stop-color="#a23a58"/><stop offset="1" stop-color="#f4a98f"/></linearGradient>
    <radialGradient id="${p}sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe3c8"/><stop offset="1" stop-color="#ffe3c8" stop-opacity="0"/></radialGradient>
    ${grain(p)}
  </defs>
  <rect width="600" height="500" fill="url(#${p}sky)"/>
  ${starField(rand, 14, { y1: 140, colors: ["#ffc7b6", "#fff4f1"], maxR: 7 })}
  <circle cx="300" cy="350" r="150" fill="url(#${p}sun)" opacity=".7"/>
  <circle cx="300" cy="352" r="62" fill="#ffd9be"/>
  ${cloud(110, 150, 1.1, "#fdeee9", "#f3cfc6")}${cloud(486, 108, 0.9, "#fdeee9", "#f3cfc6")}${cloud(420, 262, 0.7, "#f8dcd4", "#ecbdb3")}
  ${small}
  ${balloon(126, 230, 38, -10, 200, 382)}${balloon(470, 196, 46, 8, 400, 380)}${balloon(186, 120, 26, -4, 214, 372)}
  <path d="M0 380C120 352 220 372 300 380S480 352 600 370V500H0Z" fill="#c24a63"/>
  <path d="M0 418C140 400 260 414 360 420S520 404 600 412V500H0Z" fill="#8f2d4a"/>
  <g transform="translate(300 372) rotate(-4)">
    <rect x="-112" y="-20" width="224" height="132" rx="8" fill="#e6c3ba"/>
    <g transform="translate(0 -46)">
      <rect x="-88" y="-48" width="176" height="128" rx="6" fill="#fffaf6"/>
      <path d="M-62 -18H62M-62 2H48M-62 22H56" stroke="#e7c6c9" stroke-width="5" stroke-linecap="round"/>
      ${heart(0, -34, 11, "#e0506f", "#c03a5b", "#ff9db0")}
    </g>
    <path d="M-112 -20L0 52L112 -20V104Q112 112 104 112H-104Q-112 112-112 104Z" fill="#fdeee9"/>
    <path d="M-112 104L-24 40M112 104L24 40" stroke="#efcfc7" stroke-width="4"/>
    <path d="M0 52L112 -20V104Q112 112 104 112H40Z" fill="#000" opacity=".05"/>
    <circle cx="0" cy="54" r="20" fill="#c03a5b"/><circle cx="0" cy="54" r="16" fill="#e0506f"/>
    <path d="${heartPath(0, 54, 8)}" fill="#ffd5dc"/>
  </g>
  ${tulips}
  <rect width="600" height="500" filter="url(#${p}grain)"/>`;
}

function cumpleanosScene(p) {
  const rand = seeded(318);
  const flagColors = ["#ff8a5c", "#ffd970", "#58b89a", "#fff4df", "#f19a7d"];
  let flags = "";
  for (let i = 0; i < 11; i++) {
    const t = (i + 0.5) / 11;
    const x = t * 600;
    const y = 30 + Math.sin(t * Math.PI) * 46;
    const c = flagColors[i % flagColors.length];
    flags += `<path d="M${f(x - 22)} ${f(y - 4)}L${f(x + 22)} ${f(y + 2)}L${f(x + 2)} ${f(y + 50)}Z" fill="${c}"/><path d="M${f(x)} ${f(y - 1)}L${f(x + 22)} ${f(y + 2)}L${f(x + 2)} ${f(y + 50)}Z" fill="#000" opacity=".12"/>`;
  }
  let confetti = "";
  for (let i = 0; i < 30; i++) {
    const x = rand() * 600;
    const y = 90 + rand() * 230;
    const c = flagColors[i % flagColors.length];
    confetti += i % 3 ? `<rect x="${f(x)}" y="${f(y)}" width="10" height="4" rx="2" fill="${c}" transform="rotate(${f(rand() * 180)} ${f(x)} ${f(y)})"/>` : `<circle cx="${f(x)}" cy="${f(y)}" r="3" fill="${c}"/>`;
  }
  const candle = (x, y, h, c) =>
    `<circle cx="${x}" cy="${y - h - 14}" r="22" fill="#ffd970" opacity=".18"/><rect x="${x - 6}" y="${y - h}" width="12" height="${h}" rx="3" fill="${c}"/><path d="M${x - 6} ${y - h + 8}L${x + 6} ${y - h + 2}M${x - 6} ${y - h + 20}L${x + 6} ${y - h + 14}M${x - 6} ${y - h + 32}L${x + 6} ${y - h + 26}" stroke="#fff" stroke-width="3"/><path d="M${x} ${y - h - 30}C${x + 10} ${y - h - 16} ${x + 8} ${y - h - 4} ${x} ${y - h - 4}C${x - 8} ${y - h - 4} ${x - 10} ${y - h - 16} ${x} ${y - h - 30}Z" fill="#ffb347"/><path d="M${x} ${y - h - 22}C${x + 5} ${y - h - 13} ${x + 4} ${y - h - 7} ${x} ${y - h - 7}C${x - 4} ${y - h - 7} ${x - 5} ${y - h - 13} ${x} ${y - h - 22}Z" fill="#fff4c4"/>`;
  const drips = (x0, x1, y, color) => {
    let d = `M${x0} ${y}`;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const xa = x0 + ((x1 - x0) * i) / n;
      const xb = x0 + ((x1 - x0) * (i + 1)) / n;
      const depth = 14 + ((i * 7) % 3) * 9;
      d += `L${f(xa + 4)} ${y}Q${f(xa + 4)} ${y + depth} ${f((xa + xb) / 2)} ${y + depth}Q${f(xb - 4)} ${y + depth} ${f(xb - 4)} ${y}`;
    }
    return `<path d="${d}L${x1} ${y}V${y - 6}H${x0}Z" fill="${color}"/>`;
  };
  const balloon = (x, y, rx, c, shade) =>
    `<path d="M${x} ${y + rx * 1.2}q-8 40 6 80q10 40-4 90" stroke="#775f55" stroke-width="2" fill="none"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 1.2}" fill="${c}"/><path d="M${x} ${y - rx * 1.2}A${rx} ${rx * 1.2} 0 0 1 ${x} ${y + rx * 1.2}A${rx * 0.6} ${rx * 1.2} 0 0 0 ${x} ${y - rx * 1.2}Z" fill="${shade}"/><path d="M${x - 5} ${y + rx * 1.2}h10l-5 8Z" fill="${shade}"/><ellipse cx="${x - rx * 0.4}" cy="${y - rx * 0.5}" rx="${rx * 0.18}" ry="${rx * 0.3}" fill="#fff" opacity=".55" transform="rotate(25 ${x - rx * 0.4} ${y - rx * 0.5})"/>`;
  return `<defs>
    <linearGradient id="${p}wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f2c45"/><stop offset="1" stop-color="#34496b"/></linearGradient>
    <radialGradient id="${p}warm" cx=".5" cy=".62" r=".5"><stop offset="0" stop-color="#ffd970" stop-opacity=".35"/><stop offset="1" stop-color="#ffd970" stop-opacity="0"/></radialGradient>
    ${grain(p)}
  </defs>
  <rect width="600" height="500" fill="url(#${p}wall)"/>
  <rect width="600" height="500" fill="url(#${p}warm)"/>
  ${starField(rand, 12, { y0: 90, y1: 300, colors: ["#ffd970", "#fff4df"], maxR: 8 })}
  <path d="M0 30Q300 122 600 30" stroke="#fff4df" stroke-width="2.5" fill="none"/>
  ${flags}
  ${confetti}
  ${balloon(76, 200, 40, "#ff8a5c", "#e06a3e")}${balloon(530, 176, 44, "#58b89a", "#3f9a7e")}${balloon(470, 238, 30, "#ffd970", "#e8b94a")}
  <rect x="0" y="392" width="600" height="108" fill="#e9d2a6"/>
  <path d="M0 392H600V420Q585 436 570 420Q555 436 540 420Q525 436 510 420Q495 436 480 420Q465 436 450 420Q435 436 420 420Q405 436 390 420Q375 436 360 420Q345 436 330 420Q315 436 300 420Q285 436 270 420Q255 436 240 420Q225 436 210 420Q195 436 180 420Q165 436 150 420Q135 436 120 420Q105 436 90 420Q75 436 60 420Q45 436 30 420Q15 436 0 420Z" fill="#fff4df"/>
  <ellipse cx="300" cy="404" rx="150" ry="18" fill="#d8c7a6"/>
  <ellipse cx="300" cy="398" rx="140" ry="16" fill="#f3efe7"/>
  <rect x="180" y="300" width="240" height="98" rx="12" fill="#f6b38f"/>
  <rect x="340" y="300" width="80" height="98" rx="12" fill="#e2946c"/>
  <path d="M180 350H420" stroke="#fff4df" stroke-width="8"/>
  <path d="M180 350H420" stroke="#ff8a5c" stroke-width="3" stroke-dasharray="1 12" stroke-linecap="round"/>
  ${drips(180, 420, 306, "#fff4df")}
  <rect x="222" y="232" width="156" height="74" rx="10" fill="#ff8a5c"/>
  <rect x="326" y="232" width="52" height="74" rx="10" fill="#e06a3e"/>
  ${drips(222, 378, 238, "#fff4df")}
  <circle cx="246" cy="290" r="3" fill="#58b89a"/><circle cx="276" cy="294" r="3" fill="#ffd970"/><circle cx="306" cy="288" r="3" fill="#fff4df"/><circle cx="352" cy="292" r="3" fill="#58b89a"/>
  <circle cx="206" cy="380" r="3.5" fill="#ff8a5c"/><circle cx="252" cy="374" r="3.5" fill="#58b89a"/><circle cx="300" cy="382" r="3.5" fill="#ffd970"/><circle cx="350" cy="376" r="3.5" fill="#ff8a5c"/><circle cx="394" cy="380" r="3.5" fill="#58b89a"/>
  ${candle(254, 234, 46, "#58b89a")}${candle(300, 234, 56, "#ffd970")}${candle(346, 234, 46, "#f19a7d")}
  <rect width="600" height="500" filter="url(#${p}grain)"/>`;
}

const SCENES = {
  flores: floresScene,
  navidad: navidadScene,
  "ano-nuevo": anoNuevoScene,
  "san-valentin": sanValentinScene,
  cumpleanos: cumpleanosScene,
};

let uid = 0;

// Devuelve el SVG completo de la escena de una celebración.
// `idPrefix` evita choques de ids cuando la misma escena aparece varias veces en el documento.
export function sceneSVG(celebration, { idPrefix, className = "", standalone = false } = {}) {
  const tale = taleFor(celebration);
  const draw = SCENES[tale] || floresScene;
  const p = idPrefix || `ms${++uid}-`;
  const ns = standalone ? ' xmlns="http://www.w3.org/2000/svg" width="1200" height="1000"' : "";
  const cls = className ? ` class="${className}"` : "";
  return `<svg${ns}${cls} viewBox="0 0 600 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${draw(p)}</svg>`;
}

// Carga la escena como imagen para pintarla en un canvas (texturas de las postales).
const imageCache = new Map();
export function sceneImage(celebration) {
  const key = taleFor(celebration);
  if (!imageCache.has(key)) {
    imageCache.set(
      key,
      new Promise((resolve, reject) => {
        const image = new Image();
        image.decoding = "async";
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`No se pudo dibujar la escena ${key}`));
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sceneSVG(celebration, { idPrefix: "t-", standalone: true }))}`;
      }),
    );
  }
  return imageCache.get(key);
}
