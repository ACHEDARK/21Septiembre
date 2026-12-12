// Ilustraciones SVG de la plantilla de celebraciones: San Valentín (cartas, corazones
// de papel y flores) y cumpleaños (banderines, globos, confeti de papel y pastel).
// Semilla fija para que la escena sea estable entre visitas.

const round = (value) => Math.round(value * 10) / 10;

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function heartPath(cx, cy, s) {
  return `M${round(cx)} ${round(cy + s * 0.92)}C${round(cx - s * 1.35)} ${round(cy + s * 0.08)} ${round(cx - s * 0.95)} ${round(cy - s * 0.95)} ${round(cx)} ${round(cy - s * 0.34)}C${round(cx + s * 0.95)} ${round(cy - s * 0.95)} ${round(cx + s * 1.35)} ${round(cy + s * 0.08)} ${round(cx)} ${round(cy + s * 0.92)}Z`;
}
function heartHalf(cx, cy, s) {
  return `M${round(cx)} ${round(cy - s * 0.34)}C${round(cx + s * 0.95)} ${round(cy - s * 0.95)} ${round(cx + s * 1.35)} ${round(cy + s * 0.08)} ${round(cx)} ${round(cy + s * 0.92)}Z`;
}

// Corazón recortado en papel: dos tonos (pliegue central) y sombra plana.
export function paperHeart(cx, cy, s, [light, shade], shadow = "#45182a") {
  return `<path d="${heartPath(cx + s * 0.12, cy + s * 0.16, s)}" fill="${shadow}" opacity=".16"/><path d="${heartPath(cx, cy, s)}" fill="${light}"/><path d="${heartHalf(cx, cy, s)}" fill="${shade}"/><path d="M${round(cx - s * 0.55)} ${round(cy - s * 0.38)}q${round(s * 0.2)} ${round(-s * 0.22)} ${round(s * 0.42)} ${round(-s * 0.08)}" stroke="#fff" stroke-opacity=".55" stroke-width="${round(Math.max(1.4, s * 0.12))}" stroke-linecap="round" fill="none"/>`;
}

const HEART_TONES = [
  ["#e0506f", "#c43c5b"],
  ["#f19a7d", "#dc7e62"],
  ["#ffc7b6", "#f2a896"],
  ["#fff6f2", "#f5d9d1"],
  ["#c43c5b", "#a12d48"],
];

function rope(x1, y1, x2, y2, sag, stroke, onPoint) {
  const cx = (x1 + x2) / 2;
  const cy = Math.max(y1, y2) + sag * 2;
  let art = `<path d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="2.4"/>`;
  let index = 0;
  for (let t = 0.07; t < 0.95; t += 0.085) {
    const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2;
    const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2;
    const dx = 2 * (1 - t) * (cx - x1) + 2 * t * (x2 - cx);
    const dy = 2 * (1 - t) * (cy - y1) + 2 * t * (y2 - cy);
    art += onPoint(px, py, (Math.atan2(dy, dx) * 180) / Math.PI, index++);
  }
  return art;
}

/* ------------------------------------------------------------------ */
/* San Valentín                                                        */
/* ------------------------------------------------------------------ */

export function valentineGarland() {
  const art = [
    [-30, 10, 812, 20, 58],
    [788, 20, 1630, 6, 52],
  ]
    .map(([x1, y1, x2, y2, sag]) =>
      rope(x1, y1, x2, y2, sag, "#7d4d5c", (x, y, angle, i) => {
        const size = 15 + ((i * 7) % 3) * 3;
        const drop = 14 + (i % 2) * 10;
        const tilt = ((i % 3) - 1) * 7;
        return `<g transform="translate(${round(x)} ${round(y)}) rotate(${tilt})"><path d="M0 0V${drop}" stroke="#7d4d5c" stroke-width="1.4"/><rect x="-3" y="-5" width="6" height="11" rx="1.5" fill="#d9b48a"/>${paperHeart(0, drop + size * 0.62, size, HEART_TONES[i % HEART_TONES.length])}</g>`;
      }),
    )
    .join("");
  return `<svg viewBox="0 0 1600 150" preserveAspectRatio="xMidYMin slice" focusable="false">${art}
    <g transform="translate(800 22)"><path d="M0 0C-20-16-34-4-26 7-19 15-6 8 0 0ZM0 0C20-16 34-4 26 7 19 15 6 8 0 0Z" fill="#e0506f"/><path d="M0 0C-7 8-10 20-14 28M0 0C7 8 10 20 14 28" stroke="#c43c5b" stroke-width="5" stroke-linecap="round" fill="none"/><circle r="6" fill="#c43c5b"/></g>
  </svg>`;
}

function tulip(x, baseY, height, [petal, petalShade], lean = 0) {
  const top = baseY - height;
  const hx = x + lean;
  return `<g>
    <path d="M${x} ${baseY}Q${round(x + lean * 0.2)} ${round(baseY - height * 0.5)} ${round(hx)} ${round(top + 10)}" stroke="#4f8a5b" stroke-width="4.5" fill="none" stroke-linecap="round"/>
    <path d="M${x} ${round(baseY - 6)}C${round(x - 26)} ${round(baseY - height * 0.35)} ${round(x - 18)} ${round(baseY - height * 0.6)} ${round(x - 4)} ${round(baseY - height * 0.62)}C${round(x - 6)} ${round(baseY - height * 0.4)} ${round(x - 2)} ${round(baseY - 20)} ${x} ${round(baseY - 6)}Z" fill="#6aa874"/>
    <path d="M${x} ${round(baseY - 4)}C${round(x + 22)} ${round(baseY - height * 0.3)} ${round(x + 18)} ${round(baseY - height * 0.48)} ${round(x + 8)} ${round(baseY - height * 0.5)}C${round(x + 6)} ${round(baseY - height * 0.32)} ${round(x + 2)} ${round(baseY - 16)} ${x} ${round(baseY - 4)}Z" fill="#4f8a5b"/>
    <path d="M${round(hx - 15)} ${round(top - 6)}C${round(hx - 18)} ${round(top + 14)} ${round(hx - 8)} ${round(top + 24)} ${round(hx)} ${round(top + 24)}C${round(hx + 8)} ${round(top + 24)} ${round(hx + 18)} ${round(top + 14)} ${round(hx + 15)} ${round(top - 6)}L${round(hx + 7)} ${round(top + 2)}L${round(hx)} ${round(top - 12)}L${round(hx - 7)} ${round(top + 2)}Z" fill="${petal}"/>
    <path d="M${round(hx)} ${round(top - 12)}L${round(hx + 7)} ${round(top + 2)}L${round(hx + 15)} ${round(top - 6)}C${round(hx + 18)} ${round(top + 14)} ${round(hx + 8)} ${round(top + 24)} ${round(hx)} ${round(top + 24)}Z" fill="${petalShade}"/>
  </g>`;
}

function daisy(x, y, r) {
  let petals = "";
  for (let i = 0; i < 9; i++) {
    const a = (i * 40 * Math.PI) / 180;
    petals += `<ellipse cx="${round(x + Math.cos(a) * r * 0.62)}" cy="${round(y + Math.sin(a) * r * 0.62)}" rx="${round(r * 0.48)}" ry="${round(r * 0.22)}" transform="rotate(${i * 40} ${round(x + Math.cos(a) * r * 0.62)} ${round(y + Math.sin(a) * r * 0.62)})" fill="${i % 2 ? "#fff6f2" : "#ffe9e2"}"/>`;
  }
  return `<g><path d="M${x} ${round(y + r)}V${round(y + r * 4)}" stroke="#4f8a5b" stroke-width="3"/>${petals}<circle cx="${x}" cy="${y}" r="${round(r * 0.34)}" fill="#ffc94d"/><circle cx="${round(x + r * 0.08)}" cy="${round(y + r * 0.08)}" r="${round(r * 0.2)}" fill="#f0a830"/></g>`;
}

function rose(x, y, r) {
  return `<g>
    <path d="M${x} ${round(y + r)}V${round(y + r * 4.2)}" stroke="#4f8a5b" stroke-width="4"/>
    <path d="M${x} ${round(y + r * 2.6)}c${round(-r * 1.4)} ${round(-r * 0.2)} ${round(-r * 1.6)} ${round(-r * 1)} ${round(-r * 1.2)} ${round(-r * 1.3)}c${round(r * 0.6)} 0 ${round(r * 1.1)} ${round(r * 0.5)} ${round(r * 1.2)} ${round(r * 1.3)}Z" fill="#6aa874"/>
    <circle cx="${x}" cy="${y}" r="${r}" fill="#c43c5b"/>
    <path d="M${round(x + r * 0.1)} ${round(y - r)}A${r} ${r} 0 0 1 ${round(x + r * 0.5)} ${round(y + r * 0.86)}A${r} ${r} 0 0 0 ${round(x + r * 0.1)} ${round(y - r)}Z" fill="#a12d48"/>
    <path d="M${round(x - r * 0.55)} ${round(y)}c0 ${round(-r * 0.6)} ${round(r * 0.9)} ${round(-r * 0.75)} ${round(r * 0.95)} ${round(-r * 0.1)}c0 ${round(r * 0.5)} ${round(-r * 0.7)} ${round(r * 0.6)} ${round(-r * 0.6)} ${round(r * 0.05)}" fill="none" stroke="#8f2443" stroke-width="${round(r * 0.16)}" stroke-linecap="round"/>
  </g>`;
}

export function valentineGround() {
  const rand = seeded(9);
  const tones = [
    ["#e0506f", "#c43c5b"],
    ["#ffc7b6", "#f2a896"],
    ["#fff6f2", "#f0d2ca"],
    ["#f19a7d", "#dc7e62"],
  ];
  let back = "";
  let front = "";
  for (let x = 20; x < 1600; x += 46 + rand() * 50) {
    const kind = rand();
    if (kind < 0.5) back += tulip(round(x), 200, 70 + rand() * 50, tones[Math.floor(rand() * tones.length)], (rand() - 0.5) * 16);
    else if (kind < 0.75) back += rose(round(x), round(118 + rand() * 30), 10 + rand() * 4);
    else back += daisy(round(x), round(132 + rand() * 30), 12 + rand() * 4);
  }
  for (let x = 40; x < 1600; x += 70 + rand() * 70) {
    front += rand() < 0.5 ? daisy(round(x), round(214 + rand() * 12), 9 + rand() * 3) : `<g transform="translate(${round(x)} ${round(222 + rand() * 10)}) rotate(${round((rand() - 0.5) * 30)})">${paperHeart(0, 0, 9, HEART_TONES[Math.floor(rand() * 3)])}</g>`;
  }
  const layer = (d, fill) => `<path d="${d}" transform="translate(0 -6)" fill="#45182a" opacity=".1"/><path d="${d}" fill="${fill}"/>`;
  return `<svg viewBox="0 0 1600 260" preserveAspectRatio="xMidYMax slice" focusable="false">
    ${layer("M0 260V120C200 70 380 110 560 95S950 60 1150 90S1450 70 1600 100V260Z", "#f8d9d0")}
    <g>${back}</g>
    ${layer("M0 260V175C240 140 420 178 640 160S1000 132 1250 160S1500 148 1600 158V260Z", "#f3a993")}
    ${layer("M0 260V222C260 198 520 228 800 212S1300 196 1600 216V260Z", "#e0506f")}
    <path d="M0 236C260 214 520 242 800 228S1300 214 1600 232" fill="none" stroke="#fff4f1" stroke-opacity=".5" stroke-width="2" stroke-dasharray="6 8"/>
    <g>${front}</g>
  </svg>`;
}

function miniEnvelope(color = "#fff6f2") {
  return `<svg viewBox="0 0 80 56" focusable="false"><rect x="3" y="5" width="74" height="48" rx="5" fill="#45182a" opacity=".14"/><rect x="0" y="0" width="74" height="48" rx="5" fill="${color}"/><path d="M0 48L37 22L74 48Z" fill="#f5d9d1"/><path d="M0 0L37 28L74 0Z" fill="#f2c4b8"/>${paperHeart(37, 26, 7, HEART_TONES[0])}</svg>`;
}

// Adornos sueltos alrededor del escenario: corazones, sobres y pétalos.
export function valentineFloaters() {
  return [
    { x: 6, y: 30, w: 64, r: -12, art: `<svg viewBox="-40 -40 80 80" focusable="false">${paperHeart(0, 0, 26, HEART_TONES[0])}</svg>` },
    { x: 86, y: 26, w: 78, r: 10, art: miniEnvelope() },
    { x: 92, y: 50, w: 44, r: 14, art: `<svg viewBox="-40 -40 80 80" focusable="false">${paperHeart(0, 0, 26, HEART_TONES[2])}</svg>` },
    { x: 3, y: 56, w: 70, r: 8, art: miniEnvelope("#ffe1d6"), wide: true },
    { x: 46, y: 18, w: 30, r: -8, art: `<svg viewBox="-40 -40 80 80" focusable="false">${paperHeart(0, 0, 26, HEART_TONES[1])}</svg>`, wide: true },
  ];
}

// Sobre interactivo: cuerpo, bolsillo frontal y solapa con sello de lacre.
export function envelopeParts() {
  return {
    back: `<svg viewBox="0 0 300 200" preserveAspectRatio="none" focusable="false" aria-hidden="true"><rect width="300" height="200" rx="12" fill="#d9788a"/><path d="M0 12Q0 0 12 0H288Q300 0 300 12V40L150 120L0 40Z" fill="#c4627a"/></svg>`,
    front: `<svg viewBox="0 0 300 200" preserveAspectRatio="none" focusable="false" aria-hidden="true">
      <path d="M0 26L136 118Q150 128 164 118L300 26V188Q300 200 288 200H12Q0 200 0 188Z" fill="#f4a9a4"/>
      <path d="M0 200L0 26L150 128Z" fill="#f7bcb3"/><path d="M300 200L300 26L150 128Z" fill="#ef9d97"/>
      <path d="M8 192L150 104L292 192" fill="none" stroke="#fff4f1" stroke-opacity=".55" stroke-width="1.6" stroke-dasharray="5 6"/>
      <path d="M0 200L150 106L300 200Z" fill="#f6b0a8"/>
    </svg>`,
    flap: `<svg viewBox="0 0 300 140" preserveAspectRatio="none" focusable="false" aria-hidden="true">
      <path d="M0 12Q0 0 12 0H288Q300 0 300 12L164 124Q150 136 136 124Z" fill="#f8c1b8"/>
      <path d="M150 0H288Q300 0 300 12L164 124Q157 130 150 130Z" fill="#f2aca3"/>
      <path d="M14 8L150 118L286 8" fill="none" stroke="#fff4f1" stroke-opacity=".6" stroke-width="1.6" stroke-dasharray="5 6"/>
    </svg>`,
    seal: `<svg viewBox="0 0 60 60" focusable="false" aria-hidden="true"><path d="M30 3C38 3 40 8 46 9S57 16 56 24 58 35 53 42 46 54 38 55 26 59 19 55 6 49 5 41 1 30 5 22 10 9 18 6 24 3 30 3Z" fill="#b8304e"/><circle cx="30" cy="30" r="20" fill="#c63b59"/><circle cx="30" cy="30" r="20" fill="none" stroke="#9c2440" stroke-width="2"/><path d="${heartPath(30, 30, 11)}" fill="#9c2440"/><path d="M19 22q4-7 12-6" stroke="#f08ba0" stroke-width="3" stroke-linecap="round" fill="none"/></svg>`,
  };
}

/* ------------------------------------------------------------------ */
/* Cumpleaños                                                          */
/* ------------------------------------------------------------------ */

const FLAG_TONES = [
  ["#ff8a5c", "#e86f42"],
  ["#58b89a", "#3f9c80"],
  ["#ffd970", "#efbd45"],
  ["#c9a2f0", "#a987d6"],
  ["#ff9fb2", "#ea7f96"],
];

export function birthdayBunting() {
  const defs = `<defs>
    <pattern id="xp-dots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="1.8" fill="#fff" fill-opacity=".7"/></pattern>
    <pattern id="xp-stripes" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="3.5" height="9" fill="#fff" fill-opacity=".45"/></pattern>
  </defs>`;
  const art = [
    [-30, 12, 812, 18, 66],
    [788, 18, 1630, 8, 60],
  ]
    .map(([x1, y1, x2, y2, sag]) =>
      rope(x1, y1, x2, y2, sag, "#775f55", (x, y, angle, i) => {
        const [light, shade] = FLAG_TONES[i % FLAG_TONES.length];
        const pattern = i % 3 === 0 ? "xp-dots" : i % 3 === 1 ? "xp-stripes" : "";
        return `<g transform="translate(${round(x)} ${round(y)}) rotate(${round(angle)})"><path d="M-23 4L1 54L25 4Z" fill="#3b2620" opacity=".12"/><path d="M-24 0L24 0L0 50Z" fill="${light}"/><path d="M0 0L24 0L0 50Z" fill="${shade}"/>${pattern ? `<path d="M-24 0L24 0L0 50Z" fill="url(#${pattern})"/>` : ""}<path d="M-17 5L17 5L0 40Z" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.3" stroke-dasharray="3 3"/></g>`;
      }),
    )
    .join("");
  return `<svg viewBox="0 0 1600 150" preserveAspectRatio="xMidYMin slice" focusable="false">${defs}${art}<g transform="translate(800 20)"><circle r="12" fill="#ffd970"/><circle r="12" fill="none" stroke="#efbd45" stroke-width="3"/><circle r="4" fill="#efbd45"/></g></svg>`;
}

export function balloonSVG([color, shade], string = "#775f55") {
  return `<svg viewBox="0 0 100 230" focusable="false">
    <path d="M50 108C40 130 62 146 48 166S54 200 46 226" fill="none" stroke="${string}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M50 6C80 6 94 34 90 60 86 88 66 104 50 106 34 104 14 88 10 60 6 34 20 6 50 6Z" fill="${color}"/>
    <path d="M70 12C88 24 94 46 90 62 86 88 66 104 50 106 72 92 82 60 70 12Z" fill="${shade}"/>
    <ellipse cx="32" cy="34" rx="9" ry="15" transform="rotate(24 32 34)" fill="#fff" opacity=".55"/>
    <path d="M44 112L50 104L56 112Z" fill="${shade}"/>
  </svg>`;
}

export function birthdayFloaters() {
  return [
    { x: 5, y: 24, w: 96, r: -8, art: balloonSVG(FLAG_TONES[0]), bob: true },
    { x: 5, y: 56, w: 70, r: 6, art: balloonSVG(FLAG_TONES[1]), bob: true, wide: true },
    { x: 86, y: 22, w: 92, r: 8, art: balloonSVG(FLAG_TONES[3]), bob: true },
    { x: 92, y: 36, w: 74, r: -6, art: balloonSVG(FLAG_TONES[2]), bob: true, wide: true },
  ];
}

// Confeti de papel pegado a la pared (acento, no fondo): pocas piezas, a los lados.
export function birthdayWall() {
  const rand = seeded(17);
  const colors = ["#ff8a5c", "#58b89a", "#ffd970", "#c9a2f0", "#ff9fb2"];
  let art = "";
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? rand() * 460 : 1140 + rand() * 460;
    const x = i % 5 === 0 ? 460 + rand() * 680 : side;
    const y = 150 + rand() * 520;
    const color = colors[i % colors.length];
    const rot = round(rand() * 180);
    const kind = i % 4;
    if (kind === 0) art += `<rect x="${round(x)}" y="${round(y)}" width="12" height="6" rx="1.5" fill="${color}" transform="rotate(${rot} ${round(x)} ${round(y)})"/>`;
    if (kind === 1) art += `<circle cx="${round(x)}" cy="${round(y)}" r="4.5" fill="${color}"/>`;
    if (kind === 2) art += `<path d="M${round(x)} ${round(y)}q5-7 10 0t10 0" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round" transform="rotate(${rot} ${round(x)} ${round(y)})"/>`;
    if (kind === 3) art += `<path d="M${round(x)} ${round(y)}l6 10h-12z" fill="${color}" transform="rotate(${rot} ${round(x)} ${round(y)})"/>`;
  }
  return `<svg viewBox="0 0 1600 800" preserveAspectRatio="xMidYMin slice" focusable="false" opacity=".85">${art}</svg>`;
}

export function birthdayTable() {
  let scallops = "M0 70";
  for (let x = 0; x < 1600; x += 50) scallops += `Q${x + 25} 112 ${x + 50} 70`;
  let dots = "";
  for (let x = 25; x < 1600; x += 50) dots += `<circle cx="${x}" cy="86" r="4" fill="#fff4df" opacity=".75"/>`;
  return `<svg viewBox="0 0 1600 200" preserveAspectRatio="xMidYMax slice" focusable="false">
    <rect y="40" width="1600" height="160" fill="#c9875f"/>
    <rect y="40" width="1600" height="14" fill="#e3a57a"/>
    <path d="${scallops}V40H0Z" fill="#58b89a"/>
    <path d="M0 40H1600V56H0Z" fill="#6cc9ab"/>
    ${dots}
    <path d="M0 140H1600M0 172H1600" stroke="#b77551" stroke-width="2"/>
  </svg>`;
}

// Pastel de dos pisos en su base, con velas que se pueden soplar una a una.
export function cakeSVG(candles = 5) {
  const sprinkleColors = ["#58b89a", "#ffd970", "#c9a2f0", "#ffffff", "#ff8a5c"];
  const rand = seeded(29);
  let sprinkles = "";
  for (let i = 0; i < 34; i++) {
    const top = i < 18;
    const x = top ? 108 + rand() * 144 : 66 + rand() * 228;
    const y = top ? 186 + rand() * 26 : 270 + rand() * 46;
    sprinkles += `<rect x="${round(x)}" y="${round(y)}" width="8" height="3" rx="1.5" fill="${sprinkleColors[i % sprinkleColors.length]}" transform="rotate(${round(rand() * 180)} ${round(x + 4)} ${round(y + 1.5)})"/>`;
  }
  const spacing = 136 / (candles - 1);
  let candleArt = "";
  for (let i = 0; i < candles; i++) {
    const x = 112 + i * spacing;
    const height = i % 2 ? 46 : 56;
    const top = 146 - height;
    const stripeColor = ["#ff8a5c", "#58b89a", "#c9a2f0"][i % 3];
    candleArt += `<g class="xp-candle" data-candle="${i}" tabindex="0" role="button" aria-label="Soplar la vela ${i + 1}" aria-pressed="false">
      <rect x="${round(x - 14)}" y="${round(top - 44)}" width="28" height="${round(height + 50)}" fill="transparent"/>
      <rect x="${round(x - 6)}" y="${top}" width="12" height="${height}" rx="3" fill="#fffaf0"/>
      <rect x="${round(x + 1)}" y="${top}" width="5" height="${height}" rx="2" fill="#efe2cc"/>
      <path d="M${round(x - 6)} ${top + 10}l12-7M${round(x - 6)} ${top + 24}l12-7M${round(x - 6)} ${top + 38}l12-7" stroke="${stripeColor}" stroke-width="4"/>
      <path d="M${round(x)} ${top}v-7" stroke="#3b2620" stroke-width="2" stroke-linecap="round"/>
      <g class="xp-flame">
        <circle cx="${round(x)}" cy="${top - 16}" r="17" fill="url(#xp-flame-glow)"/>
        <path d="M${round(x)} ${top - 34}C${round(x + 9)} ${top - 22} ${round(x + 9)} ${top - 7} ${round(x)} ${top - 5} ${round(x - 9)} ${top - 7} ${round(x - 9)} ${top - 22} ${round(x)} ${top - 34}Z" fill="#ffab45"/>
        <path d="M${round(x)} ${top - 26}C${round(x + 5)} ${top - 18} ${round(x + 5)} ${top - 9} ${round(x)} ${top - 8} ${round(x - 5)} ${top - 9} ${round(x - 5)} ${top - 18} ${round(x)} ${top - 26}Z" fill="#ffe680"/>
      </g>
      <path class="xp-smoke" d="M${round(x)} ${top - 8}c-8-8 8-14 0-22s8-14 0-22" fill="none" stroke="#b9a99a" stroke-width="3" stroke-linecap="round"/>
    </g>`;
  }
  return `<svg class="xp-cake-svg" viewBox="0 0 360 420" focusable="false">
    <defs><radialGradient id="xp-flame-glow"><stop offset="0" stop-color="#ffd970" stop-opacity=".75"/><stop offset="1" stop-color="#ffd970" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="180" cy="408" rx="120" ry="10" fill="#3b2620" opacity=".18"/>
    <path d="M150 352H210L222 400H138Z" fill="#58b89a"/><path d="M180 352H210L222 400H180Z" fill="#3f9c80"/>
    <ellipse cx="180" cy="401" rx="56" ry="8" fill="#3f9c80"/>
    <ellipse cx="180" cy="344" rx="166" ry="22" fill="#e9dcc6"/>
    <ellipse cx="180" cy="338" rx="166" ry="20" fill="#fffaf0"/>
    <path d="M24 338a156 14 0 0 0 312 0" fill="none" stroke="#efe2cc" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
    <!-- Piso inferior -->
    <path d="M52 238V320Q52 338 180 338T308 320V238Z" fill="#ffb3a3"/>
    <path d="M250 238H308V320Q308 334 250 336Z" fill="#f2917f"/>
    <ellipse cx="180" cy="238" rx="128" ry="18" fill="#fff8ea"/>
    <path d="M52 238Q52 258 62 262T74 280 88 266 104 262 118 286 134 266 152 266 168 284 184 266 200 264 214 290 230 266 248 264 262 280 276 264 292 262 300 276 308 238Z" fill="#fff8ea"/>
    <path d="M236 248Q262 246 300 240V256Q296 266 290 262 280 262 276 270 262 280 252 266Z" fill="#f1e2c8"/>
    <!-- Piso superior -->
    <path d="M96 150V222Q96 236 180 236T264 222V150Z" fill="#ffd970"/>
    <path d="M224 150H264V222Q264 232 224 235Z" fill="#efbd45"/>
    <ellipse cx="180" cy="150" rx="84" ry="14" fill="#ffc2cf"/>
    <path d="M96 150Q96 166 104 170T114 186 126 172 140 170 150 190 164 172 180 172 192 188 206 172 220 170 232 186 244 172 256 170 264 150Z" fill="#ffc2cf"/>
    <path d="M226 160Q248 158 262 152V168Q258 174 254 170 246 172 240 180 232 186 228 174Z" fill="#f4a6b6"/>
    ${sprinkles}
    
    ${candleArt}
  </svg>`;
}
