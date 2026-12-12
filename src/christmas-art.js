// Ilustraciones SVG del cuento de Navidad: cielo, colinas nevadas, pinos,
// casita, guirnalda, sobre, sello de lacre y piezas de confeti.
// Todo se dibuja en código para que la escena sea nítida a cualquier tamaño.

const NIGHT = { top: "#0a1527", mid: "#13294a", low: "#21426a", horizon: "#3a6189" };
const SNOW = { light: "#f3f6fb", mid: "#dbe5f1", shade: "#b4c5dc", deep: "#8fa6c6" };
const PINE = { light: "#3f8a63", mid: "#2c6a4f", dark: "#1d4a3a", trunk: "#5b3a2a" };
const WARM = { glow: "#ffd679", core: "#ffe9a8", deep: "#f39a3b" };

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (value) => Math.round(value * 10) / 10;

// Estrella dibujada de 4 u 8 puntas con lados cóncavos (no un círculo).
export function sparklePath(cx, cy, radius, points = 4, pinch = .22, rotation = 0) {
  const step = Math.PI * 2 / points;
  let d = "";
  for (let index = 0; index < points; index += 1) {
    const angle = rotation + index * step - Math.PI / 2;
    const length = points === 8 && index % 2 ? radius * .55 : radius;
    const x = cx + Math.cos(angle) * length;
    const y = cy + Math.sin(angle) * length;
    const middle = angle + step / 2;
    const cxp = cx + Math.cos(middle) * radius * pinch;
    const cyp = cy + Math.sin(middle) * radius * pinch;
    const nextAngle = angle + step;
    const nextLength = points === 8 && (index + 1) % 2 ? radius * .55 : radius;
    const nx = cx + Math.cos(nextAngle) * nextLength;
    const ny = cy + Math.sin(nextAngle) * nextLength;
    d += `${index === 0 ? `M${round(x)} ${round(y)}` : ""}Q${round(cxp)} ${round(cyp)} ${round(nx)} ${round(ny)}`;
  }
  return `${d}Z`;
}

// Pino de tres o cuatro pisos con lado en sombra y nieve en las puntas.
export function pine(x, base, height, { tiers = 4, snow = true, palette = PINE, lean = 0 } = {}) {
  const width = height * .46;
  const trunkHeight = height * .1;
  let shapes = `<path d="M${round(x - width * .07)} ${round(base)}h${round(width * .14)}l-${round(width * .02)} -${round(trunkHeight * 1.6)}h-${round(width * .1)}Z" fill="${palette.trunk}"/>`;
  for (let tier = 0; tier < tiers; tier += 1) {
    const fraction = (tier + 1) / tiers;
    const top = base - trunkHeight - height * (1 - tier * .2) + height * .02;
    const bottom = base - trunkHeight - (tiers - 1 - tier) * height * .17;
    const half = width * (.3 + .7 * fraction) / 2;
    const apex = x + lean * (1 - fraction) * 4;
    const tall = bottom - top;
    const scallop = tall * .1;
    const left = `M${round(apex)} ${round(top)}C${round(apex - half * .22)} ${round(top + tall * .32)} ${round(x - half * .62)} ${round(top + tall * .72)} ${round(x - half)} ${round(bottom)}`;
    const edge = `Q${round(x - half * .66)} ${round(bottom + scallop)} ${round(x - half * .34)} ${round(bottom - scallop * .2)}Q${round(x)} ${round(bottom + scallop * 1.2)} ${round(x + half * .34)} ${round(bottom - scallop * .2)}Q${round(x + half * .66)} ${round(bottom + scallop)} ${round(x + half)} ${round(bottom)}`;
    const right = `C${round(x + half * .62)} ${round(top + tall * .72)} ${round(apex + half * .22)} ${round(top + tall * .32)} ${round(apex)} ${round(top)}Z`;
    shapes += `<path d="${left}${edge}${right}" fill="${palette.light}"/>`;
    // Mitad derecha en sombra: da volumen sin contorno.
    shapes += `<path d="M${round(apex)} ${round(top)}L${round(x + half * .05)} ${round(bottom + scallop * .9)}Q${round(x + half * .34)} ${round(bottom - scallop * .2)} ${round(x + half * .34)} ${round(bottom - scallop * .2)}Q${round(x + half * .66)} ${round(bottom + scallop)} ${round(x + half)} ${round(bottom)}${right}" fill="${palette.dark}" opacity=".72"/>`;
    if (snow) {
      const capBottom = top + tall * (tier === 0 ? .42 : .3);
      shapes += `<path d="M${round(apex)} ${round(top - 1)}C${round(apex - half * .16)} ${round(top + tall * .14)} ${round(x - half * .4)} ${round(capBottom)} ${round(x - half * .52)} ${round(capBottom + tall * .06)}Q${round(x - half * .3)} ${round(capBottom - tall * .02)} ${round(x - half * .14)} ${round(capBottom + tall * .05)}Q${round(apex)} ${round(capBottom - tall * .1)} ${round(x + half * .2)} ${round(capBottom - tall * .04)}C${round(apex + half * .1)} ${round(top + tall * .16)} ${round(apex + half * .04)} ${round(top + tall * .05)} ${round(apex)} ${round(top - 1)}Z" fill="${SNOW.light}"/>`;
      shapes += `<path d="M${round(x - half * .96)} ${round(bottom - 1)}Q${round(x - half * .72)} ${round(bottom + scallop * .4)} ${round(x - half * .48)} ${round(bottom - scallop * .5)}Q${round(x - half * .7)} ${round(bottom - scallop * 1.6)} ${round(x - half * .96)} ${round(bottom - 1)}Z" fill="${SNOW.mid}"/>`;
    }
  }
  return `<g class="xmas-pine">${shapes}</g>`;
}

function starField({ width, height, seed, count = 80, horizon = .7 }) {
  const random = seeded(seed);
  let dots = "";
  let sparkles = "";
  for (let index = 0; index < count; index += 1) {
    const x = random() * width;
    const y = Math.pow(random(), 1.35) * height * horizon;
    const r = .7 + random() * 1.4;
    dots += `<circle cx="${round(x)}" cy="${round(y)}" r="${round(r)}" opacity="${round(.35 + random() * .55)}"/>`;
  }
  for (let index = 0; index < Math.round(count / 4); index += 1) {
    const x = random() * width;
    const y = Math.pow(random(), 1.2) * height * horizon * .92;
    const big = random() > .82;
    const r = big ? 10 + random() * 6 : 4 + random() * 4.5;
    sparkles += `<path d="${sparklePath(x, y, r, big ? 8 : 4, big ? .2 : .24)}"/>`;
  }
  return `<g fill="#f6ecd2">${dots}</g><g fill="#ffe3a0">${sparkles}</g>`;
}

export function skySVG() {
  return `<svg xmlns="http://www.w3.org/2000/svg" class="xmas-layer xmas-sky" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="xmas-sky-g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${NIGHT.top}"/><stop offset=".5" stop-color="${NIGHT.mid}"/>
        <stop offset=".82" stop-color="${NIGHT.low}"/><stop offset="1" stop-color="${NIGHT.horizon}"/>
      </linearGradient>
      <radialGradient id="xmas-moon-halo"><stop offset="0" stop-color="#fbeec8" stop-opacity=".28"/><stop offset="1" stop-color="#fbeec8" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1440" height="900" fill="url(#xmas-sky-g)"/>
    <circle cx="1290" cy="150" r="190" fill="url(#xmas-moon-halo)"/>
    ${starField({ width: 1440, height: 900, seed: 25, count: 96 })}
    <g class="xmas-moon">
      <circle cx="1290" cy="150" r="52" fill="#f8ebc6"/>
      <path d="M1290 98a52 52 0 0 1 0 104a40 52 0 0 0 0-104Z" fill="#e8d4a2"/>
      <circle cx="1272" cy="136" r="9" fill="#ecdcae"/><circle cx="1300" cy="170" r="6" fill="#ecdcae"/><circle cx="1268" cy="172" r="4" fill="#ecdcae"/>
    </g>
    <g fill="#1d3a5d" opacity=".85">
      <path d="M180 214c10-26 52-30 66-8 12-18 46-16 54 8 22-2 36 10 36 24H150c0-14 12-24 30-24Z"/>
      <path d="M930 96c8-20 40-24 52-6 10-14 36-12 42 6 18-2 28 8 28 18H906c0-10 10-18 24-18Z" opacity=".7"/>
    </g>
  </svg>`;
}

function hillPath(points, bottom = 900) {
  let d = `M${points[0][0]} ${bottom}L${points[0][0]} ${points[0][1]}`;
  for (let index = 1; index < points.length; index += 1) {
    const [x0, y0] = points[index - 1];
    const [x1, y1] = points[index];
    const mx = (x0 + x1) / 2;
    d += `C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`;
  }
  return `${d}L${points[points.length - 1][0]} ${bottom}Z`;
}

export function farHillsSVG() {
  const random = seeded(7);
  let trees = "";
  for (let x = -20; x < 1480; x += 16 + random() * 22) {
    const ground = 640 + Math.sin(x / 210) * 26 + Math.cos(x / 97) * 10;
    const h = 26 + random() * 34;
    trees += `<path d="M${round(x)} ${round(ground - h)}L${round(x + h * .24)} ${round(ground)}H${round(x - h * .24)}Z"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" class="xmas-layer xmas-far" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <g fill="#2c4c74" opacity=".9">${trees}</g>
    <path d="${hillPath([[-20, 650], [260, 612], [560, 668], [880, 604], [1180, 650], [1460, 618]])}" fill="#7f9ec4"/>
    <path d="${hillPath([[-20, 690], [300, 660], [620, 700], [940, 652], [1260, 694], [1460, 672]])}" fill="#93afd0"/>
    <path d="${hillPath([[-20, 700], [300, 676], [620, 712], [940, 668], [1260, 706], [1460, 690]])}" fill="#a7bfdc" opacity=".55"/>
  </svg>`;
}

export function midHillsSVG() {
  const placements = [
    [70, 770, 150], [150, 784, 112], [250, 774, 176], [1230, 760, 164], [1320, 776, 128], [1405, 768, 188],
    [480, 746, 84], [1010, 742, 92], [1060, 750, 70],
  ];
  const trees = placements.map(([x, y, h], index) => pine(x, y, h, { lean: index % 2 ? 1 : -1 })).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" class="xmas-layer xmas-mid" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <path d="${hillPath([[-20, 740], [320, 712], [700, 762], [1080, 716], [1460, 748]])}" fill="${SNOW.shade}"/>
    <path d="${hillPath([[-20, 756], [340, 726], [720, 774], [1090, 730], [1460, 760]])}" fill="${SNOW.mid}"/>
    ${trees}
  </svg>`;
}

export function foregroundSVG() {
  const random = seeded(31);
  let glints = "";
  for (let index = 0; index < 26; index += 1) {
    const x = random() * 1440;
    const y = 838 + random() * 56;
    glints += `<path d="${sparklePath(x, y, 2 + random() * 3, 4, .2)}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" class="xmas-layer xmas-front" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <path d="${hillPath([[-20, 820], [260, 796], [560, 838], [900, 812], [1200, 842], [1460, 808]])}" fill="${SNOW.mid}"/>
    <path d="${hillPath([[-20, 838], [280, 818], [600, 852], [930, 830], [1220, 858], [1460, 826]])}" fill="${SNOW.light}"/>
    <path d="M-20 900V850C160 846 300 870 460 884C300 880 120 878 -20 900Z" fill="${SNOW.shade}" opacity=".5"/>
    <g fill="#ffffff" opacity=".9">${glints}</g>
    ${pine(30, 900, 300, { tiers: 5 })}
    ${pine(1426, 900, 250, { tiers: 4 })}
  </svg>`;
}

// Casita con ventanas cálidas, corona en la puerta y humo en la chimenea.
export function cottageSVG() {
  let logs = "";
  for (let y = 132; y < 232; y += 14) logs += `<path d="M46 ${y}H274" stroke="#6b3c27" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>`;
  const roofLights = [44, 72, 100, 128, 156, 184, 212, 240, 268].map((x, index) => {
    const y = 120 - Math.sin((x - 20) / 280 * Math.PI) * 4;
    const color = ["#ffd56b", "#e2574c", "#8fd0b0", "#fff1c4"][index % 4];
    return `<circle cx="${x}" cy="${round(y + 10)}" r="3.6" fill="${color}"/>`;
  }).join("");
  const window = (x) => `
    <rect x="${x - 4}" y="146" width="58" height="52" rx="6" fill="#f2e2c0"/>
    <rect x="${x}" y="150" width="50" height="44" rx="4" fill="url(#xmas-window)"/>
    <path d="M${x + 25} 150V194M${x} 172H${x + 50}" stroke="#c98a4a" stroke-width="3"/>
    <path d="M${x - 8} 198H${x + 58}q-4 7-12 6H${x + 2}q-8 1-10-6Z" fill="${SNOW.light}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="xmas-cottage" viewBox="0 -24 320 294" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="xmas-window" cx=".5" cy=".55" r=".7"><stop offset="0" stop-color="${WARM.core}"/><stop offset=".6" stop-color="${WARM.glow}"/><stop offset="1" stop-color="${WARM.deep}"/></radialGradient>
      <radialGradient id="xmas-spill"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="160" cy="246" rx="170" ry="30" fill="url(#xmas-spill)"/>
    <g fill="#c7d4e7">
      <circle cx="236" cy="34" r="9" opacity=".45"/><circle cx="246" cy="18" r="12" opacity=".32"/><circle cx="262" cy="2" r="14" opacity=".2"/>
    </g>
    <rect x="222" y="44" width="28" height="56" fill="#7b4433"/><rect x="236" y="44" width="14" height="56" fill="#5c3226"/>
    <path d="M218 46q16-10 36 0v-6q-18-9-36 0Z" fill="${SNOW.light}"/>
    <rect x="40" y="112" width="240" height="122" fill="#8d5538"/>
    <rect x="200" y="112" width="80" height="122" fill="#6f4029"/>
    ${logs}
    ${window(62)}${window(206)}
    <rect x="138" y="160" width="44" height="74" rx="20" ry="20" fill="#5b2f22"/>
    <rect x="138" y="196" width="44" height="38" fill="#5b2f22"/>
    <circle cx="173" cy="200" r="2.6" fill="#f1c065"/>
    <circle cx="160" cy="180" r="11" fill="none" stroke="#2f6b55" stroke-width="6"/>
    <circle cx="160" cy="180" r="11" fill="none" stroke="#3f8a63" stroke-width="3" stroke-dasharray="3 4"/>
    <path d="M155 190l5-5 5 5-5 3Z" fill="#c2363f"/>
    <path d="M12 124L160 36l148 88Z" fill="#5a2f24"/>
    <path d="M160 36L308 124h-36L160 58Z" fill="#40211a"/>
    <path d="M4 122Q2 116 10 112L160 26l150 86q8 4 6 10q-10 8-20 2q-6 12-18 4q-10 10-22 2q-8 10-20 2q-12 8-22-2l-74-44-74 44q-10 10-22 2q-12 8-20-2q-12 8-22-2q-10 8-18 0Q14 132 4 122Z" fill="${SNOW.light}"/>
    <path d="M160 26l150 86q8 4 6 10q-10 8-20 2q-6 12-18 4q-10 10-22 2q-8 10-20 2q-12 8-22-2l-74-44Z" fill="${SNOW.mid}"/>
    <path d="M60 130v9M98 128v7M222 128v11M262 130v6" stroke="#e8f1fb" stroke-width="3" stroke-linecap="round"/>
    ${roofLights}
    <path d="M-6 270C10 240 70 232 160 234S300 242 326 270Z" fill="${SNOW.light}"/>
    <path d="M150 238h20l6 32h-32Z" fill="${SNOW.mid}"/>
  </svg>`;
}

// Guirnalda de pino con bombillas que se cuelga en la parte superior.
export function garlandSVG({ width = 1440, sag = 70, swags = 3 } = {}) {
  const span = width / swags;
  let rope = "M-10 10";
  const bulbs = [];
  const colors = ["#e2574c", "#ffd56b", "#8fd0b0", "#fff1c4", "#e98fb0"];
  for (let swag = 0; swag < swags; swag += 1) {
    const x0 = swag * span;
    const x1 = x0 + span;
    rope += `Q${round((x0 + x1) / 2)} ${10 + sag * 2} ${round(x1 + (swag === swags - 1 ? 10 : 0))} 10`;
    for (let step = 1; step < 8; step += 1) {
      const t = step / 8;
      const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
      const y = (1 - t) * (1 - t) * 10 + 2 * (1 - t) * t * (10 + sag * 2) + t * t * 10;
      bulbs.push([x, y, colors[(swag * 7 + step) % colors.length], (swag * 7 + step) * .19]);
    }
  }
  const bulbMarkup = bulbs.map(([x, y, color, delay]) => `
    <g transform="translate(${round(x)} ${round(y)})">
      <circle cy="16" r="15" fill="${color}" opacity=".28"/>
      <rect x="-3.5" y="2" width="7" height="7" rx="1.5" fill="#3b3a35"/>
      <path d="M0 8c6 3 8 9 6 14-1 4-4 6-6 6s-5-2-6-6c-2-5 0-11 6-14Z" fill="${color}"/>
      <path d="M-2.4 13c-1.6 2-2 5-1 7" stroke="#fff" stroke-opacity=".7" stroke-width="1.8" stroke-linecap="round" fill="none"/>
    </g>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" class="xmas-garland" viewBox="0 0 ${width} ${sag + 70}" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
    <path d="${rope}" fill="none" stroke="#1d4a3a" stroke-width="16" stroke-linecap="round"/>
    <path d="${rope}" fill="none" stroke="#2c6a4f" stroke-width="10" stroke-linecap="round" stroke-dasharray="2 7"/>
    <path d="${rope}" fill="none" stroke="#4d9a6e" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9"/>
    ${bulbMarkup}
  </svg>`;
}

// Sello de lacre con borde irregular y un pino en relieve.
export function waxSealSVG() {
  const random = seeded(12);
  let edge = "";
  for (let index = 0; index <= 18; index += 1) {
    const angle = index / 18 * Math.PI * 2;
    const r = 44 + (random() - .5) * 7;
    edge += `${index ? "L" : "M"}${round(50 + Math.cos(angle) * r)} ${round(50 + Math.sin(angle) * r)}`;
  }
  return `<svg class="xmas-seal" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    <path d="${edge}Z" fill="#9e2731" stroke="#9e2731" stroke-width="6" stroke-linejoin="round"/>
    <circle cx="50" cy="50" r="31" fill="#b8323b"/>
    <circle cx="50" cy="50" r="31" fill="none" stroke="#7d1d26" stroke-width="2.4"/>
    <path d="M50 27l-11 15h6l-9 12h7l-8 11h30l-8-11h7l-9-12h6Z" fill="#7d1d26"/>
    <path d="M48 67h4v6h-4Z" fill="#7d1d26"/>
    <path d="M30 34q8-10 20-11" stroke="#e86c6f" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/>
  </svg>`;
}

// Piezas de confeti de papel recortado y estrellas dibujadas.
export const confettiShapes = [
  (color) => `<svg viewBox="0 0 20 12"><path d="M1 2.4 18.6 1l.4 8.6L1.6 11Z" fill="${color}"/></svg>`,
  (color) => `<svg viewBox="0 0 20 20"><path d="${sparklePath(10, 10, 9.5, 4, .24)}" fill="${color}"/></svg>`,
  (color) => `<svg viewBox="0 0 20 20"><path d="M10 1.6l2.4 5.3 5.8.6-4.3 3.9 1.2 5.7L10 14.2l-5.1 2.9 1.2-5.7L1.8 7.5l5.8-.6Z" fill="${color}"/></svg>`,
  (color) => `<svg viewBox="0 0 20 20"><path d="M3 10c0-5 4-7.5 7.4-7 4 .6 6.8 3.4 6.4 7.4-.4 4-3.8 6.6-7.4 6.4C5.4 16.6 3 14.6 3 10Z" fill="${color}"/></svg>`,
  (color) => `<svg viewBox="0 0 24 10"><path d="M1 6c3-5 5 3 8-1s5 3 8-1 4 2 6 0" stroke="${color}" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>`,
];

// Ramita de acebo para la esquina de la carta.
export function hollySVG() {
  const leaf = (rotate, fill, shade) => `<g transform="rotate(${rotate} 60 52)">
    <path d="M60 52C52 44 40 40 26 42c2 4 0 7-4 8 4 2 5 6 2 9 4 0 7 2 7 6 3-3 7-3 10-1 0-4 3-7 7-7-2-3-1-7 2-9 4 2 8 3 10 4Z" fill="${fill}"/>
    <path d="M60 52C52 47 41 45 28 47" stroke="${shade}" stroke-width="2" fill="none" stroke-linecap="round"/>
  </g>`;
  return `<svg viewBox="0 0 120 96" aria-hidden="true" focusable="false">
    ${leaf(-8, "#2c6a4f", "#1d4a3a")}${leaf(150, "#3f8a63", "#2c6a4f")}${leaf(70, "#2c6a4f", "#1d4a3a")}
    <circle cx="58" cy="56" r="8" fill="#b8323b"/><circle cx="70" cy="60" r="7" fill="#c2363f"/><circle cx="62" cy="68" r="7" fill="#9e2731"/>
    <circle cx="55.5" cy="53.5" r="2.4" fill="#f6b3a8"/><circle cx="68" cy="57.6" r="2" fill="#f6b3a8"/>
  </svg>`;
}

// Matasellos ondulado para el sobre.
export function postmarkSVG() {
  return `<svg viewBox="0 0 150 70" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
    <circle cx="36" cy="35" r="27"/><circle cx="36" cy="35" r="20" stroke-dasharray="3 4"/>
    <text x="36" y="32" fill="currentColor" stroke="none" text-anchor="middle" font-family="Nunito, sans-serif" font-size="9" font-weight="800" letter-spacing="1">25 DIC</text>
    <text x="36" y="44" fill="currentColor" stroke="none" text-anchor="middle" font-family="Nunito, sans-serif" font-size="7" font-weight="700" letter-spacing="1">POLO NORTE</text>
    <path d="M70 18c10-6 18 6 28 0s18 6 28 0 14 4 20 2M70 30c10-6 18 6 28 0s18 6 28 0 14 4 20 2M70 42c10-6 18 6 28 0s18 6 28 0 14 4 20 2M70 54c10-6 18 6 28 0s18 6 28 0 14 4 20 2"/>
  </svg>`;
}

// Suelo nevado donde descansan los regalos 3D, con un pino a cada lado.
export function giftGroundSVG() {
  const random = seeded(19);
  let glints = "";
  for (let index = 0; index < 22; index += 1) glints += `<path d="${sparklePath(random() * 1440, 90 + random() * 200, 2 + random() * 3, 4, .2)}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SNOW.mid}"/><stop offset=".45" stop-color="#9fb7d6"/><stop offset="1" stop-color="#4d6c96"/></linearGradient></defs>
    <path d="M-10 420V70C200 34 420 52 720 58S1200 30 1450 66V420Z" fill="${SNOW.shade}"/>
    <path d="M-10 420V88C220 56 460 74 720 78S1210 52 1450 86V420Z" fill="url(#g)"/>
    <path d="M-10 96C220 64 460 82 720 86S1210 60 1450 94" fill="none" stroke="${SNOW.light}" stroke-width="10" stroke-linecap="round"/>
    <g fill="#ffffff" opacity=".75">${glints}</g>
    ${pine(70, 150, 200)}${pine(150, 140, 130)}${pine(1300, 140, 210)}${pine(1385, 150, 150)}
  </svg>`;
}

// Paisaje completo para el cierre: mismas capas que la portada, en línea.
export function closingSceneSVG() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <path d="${hillPath([[-20, 250], [300, 214], [640, 262], [980, 206], [1300, 250], [1460, 228]], 420)}" fill="#7f9ec4"/>
    <path d="${hillPath([[-20, 300], [340, 266], [720, 318], [1090, 270], [1460, 304]], 420)}" fill="${SNOW.shade}"/>
    <path d="${hillPath([[-20, 316], [340, 282], [720, 330], [1090, 288], [1460, 318]], 420)}" fill="${SNOW.mid}"/>
    ${[[90, 330, 170], [180, 336, 120], [1270, 320, 180], [1370, 330, 140], [560, 300, 80], [880, 296, 96]].map(([x, y, h]) => pine(x, y, h)).join("")}
    <path d="${hillPath([[-20, 372], [360, 350], [760, 384], [1100, 356], [1460, 380]], 420)}" fill="${SNOW.light}"/>
  </svg>`;
}

// Convierte una ilustración estática en <img>: se rasteriza una vez y las capas
// se mueven con transform sin volver a pintar el SVG en cada fotograma.
export function asImage(markup, className = "") {
  return `<img class="${className}" alt="" aria-hidden="true" decoding="async" draggable="false" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}" />`;
}

// Estrellas que titilan, como elementos sueltos animados solo con transform/opacity.
export function twinkleStars(count = 16, seed = 41) {
  const random = seeded(seed);
  let markup = "";
  for (let index = 0; index < count; index += 1) {
    const big = index % 5 === 0;
    const size = big ? 22 + random() * 10 : 9 + random() * 8;
    const x = round(random() * 100);
    const y = round(Math.pow(random(), 1.3) * 52);
    markup += `<span class="xmas-twinkle" style="left:${x}%;top:${y}%;width:${round(size)}px;--delay:${round(-random() * 4)}s"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="${sparklePath(20, 20, 19, big ? 8 : 4, .2)}"/></svg></span>`;
  }
  return markup;
}
