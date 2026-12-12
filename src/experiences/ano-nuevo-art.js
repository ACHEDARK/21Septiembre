// Ilustraciones SVG del capítulo "Año Nuevo": cielo, pueblo en capas, guirnalda,
// luna, reloj despertador de papel y farolito. Todo se genera con una semilla fija
// para que la escena sea siempre la misma (y ligera: sin imágenes externas).

export function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (value) => Math.round(value * 10) / 10;
const pick = (rand, list) => list[Math.floor(rand() * list.length)];

// Estrella de N puntas con lados cóncavos (curvas), como recortada a mano.
export function starPath(cx, cy, radius, { points = 4, pinch = 0.24, rotation = -90 } = {}) {
  const inner = radius * pinch;
  let path = "";
  for (let i = 0; i < points; i++) {
    const tip = ((rotation + (360 / points) * i) * Math.PI) / 180;
    const next = ((rotation + (360 / points) * (i + 1)) * Math.PI) / 180;
    const mid = (tip + next) / 2;
    const tx = cx + Math.cos(tip) * radius;
    const ty = cy + Math.sin(tip) * radius;
    const nx = cx + Math.cos(next) * radius;
    const ny = cy + Math.sin(next) * radius;
    const mx = cx + Math.cos(mid) * inner;
    const my = cy + Math.sin(mid) * inner;
    if (i === 0) path += `M${round(tx)} ${round(ty)}`;
    path += `Q${round(mx)} ${round(my)} ${round(nx)} ${round(ny)}`;
  }
  return `${path}Z`;
}

// Estrella de 8 puntas: una de 4 grande y otra de 4 girada, más pequeña.
export function star8Path(cx, cy, radius) {
  return starPath(cx, cy, radius, { pinch: 0.2 }) + starPath(cx, cy, radius * 0.56, { pinch: 0.3, rotation: -45 });
}

const STAR_COLORS = ["#fff3d6", "#f3d79b", "#e3d4ff", "#fff3d6"];

export function skySVG() {
  const rand = seeded(11);
  let small = "";
  let big = "";
  for (let i = 0; i < 170; i++) {
    const x = rand() * 1600;
    const y = Math.pow(rand(), 1.25) * 640;
    const r = 1.8 + rand() * 3.6;
    const twinkle = rand() < 0.35;
    const delay = (rand() * 5).toFixed(2);
    small += `<path class="${twinkle ? "ny-twinkle" : ""}" style="--d:${delay}s" fill="${pick(rand, STAR_COLORS)}" d="${starPath(x, y, r)}"/>`;
  }
  for (let i = 0; i < 22; i++) {
    const x = 40 + rand() * 1520;
    const y = 30 + rand() * 470;
    const r = 7 + rand() * 8;
    const delay = (rand() * 6).toFixed(2);
    big += `<g class="ny-twinkle ny-twinkle--slow" style="--d:${delay}s"><path fill="${pick(rand, ["#f3d79b", "#fff3d6"])}" d="${star8Path(x, y, r)}"/></g>`;
  }
  const clouds = [cloud(180, 430, 420, 0.9), cloud(1120, 360, 520, 0.8), cloud(720, 520, 360, 0.6)].join("");
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice" focusable="false">
    <g>${clouds}</g><g>${small}</g><g>${big}</g>
    <path d="M300 160 Q 420 120 560 150" fill="none" stroke="#e3d4ff" stroke-width="1.4" stroke-dasharray="2 7" stroke-linecap="round" opacity=".35"/>
    <path d="M1050 120 Q 1160 90 1290 130 T 1480 110" fill="none" stroke="#e3d4ff" stroke-width="1.4" stroke-dasharray="2 7" stroke-linecap="round" opacity=".3"/>
  </svg>`;
}

// Nube pintada en dos tonos: base y lomo iluminado.
function cloud(x, y, width, opacity) {
  const h = width * 0.16;
  const bumps = [
    [0.18, 0.55, 0.2],
    [0.38, 0.3, 0.26],
    [0.6, 0.4, 0.22],
    [0.8, 0.6, 0.17],
  ];
  const base = bumps
    .map(([px, py, pr]) => `<ellipse cx="${round(x + px * width)}" cy="${round(y + py * h)}" rx="${round(pr * width)}" ry="${round(pr * width * 0.62)}"/>`)
    .join("");
  const top = bumps
    .map(([px, py, pr]) => `<ellipse cx="${round(x + px * width - 6)}" cy="${round(y + py * h - 8)}" rx="${round(pr * width * 0.82)}" ry="${round(pr * width * 0.45)}"/>`)
    .join("");
  return `<g opacity="${opacity}"><g fill="#2a1d5c">${base}<rect x="${x}" y="${round(y + h * 0.5)}" width="${width}" height="${round(h * 0.6)}" rx="${round(h * 0.3)}"/></g><g fill="#3a2a74">${top}</g></g>`;
}

export function moonSVG() {
  return `<svg viewBox="0 0 160 160" focusable="false">
    <circle cx="80" cy="80" r="76" fill="#f3d79b" opacity=".07"/>
    <circle cx="80" cy="80" r="62" fill="#f3d79b" opacity=".1"/>
    <circle cx="80" cy="80" r="48" fill="#f7e7bf"/>
    <path d="M118 62a48 48 0 0 1-70 59A48 48 0 0 0 118 62Z" fill="#e7cf98"/>
    <circle cx="62" cy="58" r="8" fill="#eedbb0"/><circle cx="60" cy="56" r="5" fill="#f9eccb"/>
    <circle cx="104" cy="96" r="6" fill="#ddc28a"/><circle cx="96" cy="58" r="4" fill="#eedbb0"/>
    <path d="M58 82q6 6 12 0M88 82q6 6 12 0" fill="none" stroke="#5b4470" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="56" cy="93" rx="7" ry="4" fill="#f3a9a4" opacity=".7"/><ellipse cx="104" cy="93" rx="7" ry="4" fill="#f3a9a4" opacity=".7"/>
    <path d="M75 96q5 4 10 0" fill="none" stroke="#5b4470" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;
}

// Pueblo lejano: siluetas con tejados variados y ventanas encendidas.
export function farTownSVG() {
  const rand = seeded(23);
  let buildings = "";
  let windows = "";
  let x = -20;
  while (x < 1620) {
    const w = 46 + rand() * 60;
    const h = 60 + rand() * 120 * (Math.abs(x - 800) < 260 ? 1.15 : 0.9);
    const base = 262;
    const top = base - h;
    const roof = pick(rand, ["flat", "pitch", "pitch", "dome", "spire"]);
    let roofPath = "";
    if (roof === "pitch") roofPath = `<path d="M${round(x - 4)} ${round(top)} L${round(x + w / 2)} ${round(top - w * 0.42)} L${round(x + w + 4)} ${round(top)}Z" fill="#54409a"/>`;
    if (roof === "dome") roofPath = `<path d="M${round(x + 4)} ${round(top)} A${round(w / 2 - 4)} ${round(w / 2 - 4)} 0 0 1 ${round(x + w - 4)} ${round(top)}Z" fill="#54409a"/><path fill="#f3d79b" d="${starPath(x + w / 2, top - w / 2 + 2, 5)}"/>`;
    if (roof === "spire") roofPath = `<path d="M${round(x + w * 0.2)} ${round(top)} L${round(x + w / 2)} ${round(top - w * 1.1)} L${round(x + w * 0.8)} ${round(top)}Z" fill="#54409a"/>`;
    if (roof === "flat") roofPath = `<rect x="${round(x - 3)}" y="${round(top - 6)}" width="${round(w + 6)}" height="7" fill="#54409a"/>`;
    buildings += `<rect x="${round(x)}" y="${round(top)}" width="${round(w)}" height="${round(h + 40)}" fill="#47358a"/><rect x="${round(x + w * 0.72)}" y="${round(top)}" width="${round(w * 0.28)}" height="${round(h + 40)}" fill="#3f2f7d"/>${roofPath}`;
    for (let wy = top + 14; wy < base - 12; wy += 18) {
      for (let wx = x + 8; wx < x + w - 12; wx += 15) {
        const chance = rand();
        if (chance < 0.3) windows += `<rect x="${round(wx)}" y="${round(wy)}" width="6" height="8" rx="1" fill="#f3d79b" opacity=".75"/>`;
        else if (chance < 0.55) windows += `<rect class="ny-late" style="--d:${(rand() * 1.4).toFixed(2)}s" x="${round(wx)}" y="${round(wy)}" width="6" height="8" rx="1" fill="#f3d79b"/>`;
      }
    }
    x += w + 2 + rand() * 18;
  }
  return `<svg viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice" focusable="false">
    <path d="M0 300V236Q200 205 400 228T800 214T1200 226T1600 210V300Z" fill="#3d2d78"/>
    <g>${buildings}</g><g>${windows}</g>
    <path d="M0 300V262Q260 248 520 262T1040 258T1600 264V300Z" fill="#33256b"/>
  </svg>`;
}

// Casas del plano medio con chimeneas, ventanas cálidas y una guirnalda de bombillas.
export function midTownSVG() {
  const rand = seeded(41);
  const houses = [];
  let x = -40;
  while (x < 1640) {
    const w = 120 + rand() * 70;
    const wall = 64 + rand() * 46;
    const roofH = 44 + rand() * 30;
    houses.push({ x, w, wall, roofH });
    x += w + 18 + rand() * 50;
  }
  const base = 240;
  let art = "";
  const anchors = [];
  houses.forEach((house, index) => {
    const { x: hx, w, wall, roofH } = house;
    const top = base - wall;
    const peak = top - roofH;
    const chimneyX = hx + w * (index % 2 ? 0.7 : 0.24);
    const chimneyTop = peak + roofH * 0.35 - 20;
    anchors.push([chimneyX + 9, chimneyTop + 2]);
    art += `<rect x="${round(chimneyX)}" y="${round(chimneyTop)}" width="18" height="${round(roofH * 0.7)}" fill="#261b50"/><rect x="${round(chimneyX - 3)}" y="${round(chimneyTop - 6)}" width="24" height="8" rx="2" fill="#352775"/>`;
    art += `<rect x="${round(hx)}" y="${round(top)}" width="${round(w)}" height="${round(wall + 10)}" fill="#21174a"/>`;
    art += `<rect x="${round(hx + w * 0.78)}" y="${round(top)}" width="${round(w * 0.22)}" height="${round(wall + 10)}" fill="#1b1240"/>`;
    art += `<path d="M${round(hx - 12)} ${round(top + 4)} L${round(hx + w / 2)} ${round(peak)} L${round(hx + w + 12)} ${round(top + 4)}Z" fill="#34266f"/>`;
    art += `<path d="M${round(hx + w / 2)} ${round(peak)} L${round(hx + w + 12)} ${round(top + 4)} L${round(hx + w / 2)} ${round(top + 4)}Z" fill="#251a55"/>`;
    art += `<path d="M${round(hx - 12)} ${round(top + 4)} L${round(hx + w / 2)} ${round(peak)}" stroke="#7562c4" stroke-width="4" stroke-linecap="round"/>`;
    // Ventanas con marco y cruz; algunas se encienden a medianoche.
    const count = w > 150 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const wx = hx + (count === 1 ? w / 2 - 13 : w * (0.22 + i * 0.4));
      const wy = top + wall * 0.28;
      const late = rand() < 0.35;
      const cls = late ? `class="ny-late" style="--d:${(0.3 + rand()).toFixed(2)}s"` : "";
      art += `<g ${cls}><ellipse cx="${round(wx + 13)}" cy="${round(wy + 16)}" rx="34" ry="36" fill="url(#ny-window-glow)"/><rect x="${round(wx)}" y="${round(wy)}" width="26" height="32" rx="3" fill="#ffcf75"/><rect x="${round(wx + 2)}" y="${round(wy + 2)}" width="22" height="13" rx="2" fill="#ffe7b0"/></g>`;
      art += `<rect x="${round(wx)}" y="${round(wy)}" width="26" height="32" rx="3" fill="none" stroke="#150e33" stroke-width="3"/><path d="M${round(wx + 13)} ${round(wy)}v32M${round(wx)} ${round(wy + 16)}h26" stroke="#150e33" stroke-width="2.4"/>`;
    }
    if (index % 3 === 1) {
      const ax = hx + w / 2;
      const ay = peak + roofH * 0.55;
      art += `<circle cx="${round(ax)}" cy="${round(ay)}" r="9" fill="#ffcf75"/><circle cx="${round(ax)}" cy="${round(ay)}" r="9" fill="none" stroke="#150e33" stroke-width="2.6"/><path d="M${round(ax - 9)} ${round(ay)}h18" stroke="#150e33" stroke-width="2"/>`;
    }
  });

  let garland = "";
  const bulbColors = ["#f3d79b", "#f29bb5", "#6fc3c9", "#c5b0ff"];
  for (let i = 0; i < anchors.length - 1; i++) {
    const [x1, y1] = anchors[i];
    const [x2, y2] = anchors[i + 1];
    const cx = (x1 + x2) / 2;
    const cy = Math.max(y1, y2) + 34;
    garland += `<path d="M${round(x1)} ${round(y1)}Q${round(cx)} ${round(cy)} ${round(x2)} ${round(y2)}" fill="none" stroke="#120b2b" stroke-width="2"/>`;
    for (let t = 0.14; t < 0.9; t += 0.17) {
      const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2;
      const by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2;
      const color = bulbColors[Math.floor(t * 10 + i) % bulbColors.length];
      garland += `<g class="ny-bulb" style="--d:${(rand() * 2).toFixed(2)}s"><circle cx="${round(bx)}" cy="${round(by + 7)}" r="9" fill="url(#ny-bulb-glow)" style="color:${color}"/><ellipse cx="${round(bx)}" cy="${round(by + 7)}" rx="3.6" ry="5" fill="${color}"/></g><rect x="${round(bx - 2.5)}" y="${round(by)}" width="5" height="3.5" rx="1" fill="#120b2b"/>`;
    }
  }
  return `<svg viewBox="0 0 1600 240" preserveAspectRatio="xMidYMax slice" focusable="false"><defs><radialGradient id="ny-window-glow"><stop offset="0" stop-color="#ffcf75" stop-opacity=".45"/><stop offset="1" stop-color="#ffcf75" stop-opacity="0"/></radialGradient><radialGradient id="ny-bulb-glow"><stop offset="0" stop-color="#fff3d6" stop-opacity=".5"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></radialGradient></defs><g>${art}</g><g>${garland}</g></svg>`;
}

// Colina en primer plano con matas de hierba y florecitas.
export function nearHillSVG() {
  const rand = seeded(5);
  let tufts = "";
  for (let i = 0; i < 46; i++) {
    const x = rand() * 1600;
    const y = hillY(x) + 4;
    const s = 0.7 + rand() * 0.8;
    tufts += `<path d="M${round(x - 8 * s)} ${round(y + 3)}Q${round(x - 6 * s)} ${round(y - 10 * s)} ${round(x - 2 * s)} ${round(y - 16 * s)}Q${round(x - 1 * s)} ${round(y - 6 * s)} ${round(x)} ${round(y + 1)}Q${round(x + 2 * s)} ${round(y - 12 * s)} ${round(x + 8 * s)} ${round(y - 18 * s)}Q${round(x + 6 * s)} ${round(y - 6 * s)} ${round(x + 9 * s)} ${round(y + 3)}Z" fill="#2a1e57"/>`;
    if (rand() < 0.25) tufts += `<path fill="#f3d79b" d="${starPath(x + 12, y - 8, 4.5, { points: 5, pinch: 0.45 })}"/><circle cx="${round(x + 12)}" cy="${round(y - 8)}" r="1.6" fill="#f29bb5"/>`;
  }
  return `<svg viewBox="0 0 1600 160" preserveAspectRatio="xMidYMax slice" focusable="false">
    <path d="M0 160V74C260 40 520 64 800 52S1320 30 1600 66V160Z" fill="#160f31"/>
    <path d="M0 74C260 40 520 64 800 52S1320 30 1600 66" fill="none" stroke="#2c2059" stroke-width="4" stroke-linecap="round"/>
    <g>${tufts}</g>
  </svg>`;
}

function hillY(x) {
  // Aproximación de la curva de nearHillSVG para apoyar la hierba en el borde.
  const t = x / 1600;
  return 74 - 44 * Math.sin(Math.PI * t) * (0.6 + 0.4 * Math.cos(Math.PI * t * 2.2)) + 10 * t;
}

// Guirnalda de banderines de papel cosidos, colgada de dos cuerdas.
export function garlandSVG() {
  const colors = [
    ["#a98bf0", "#8a6bd6"],
    ["#f3d79b", "#dcb66a"],
    ["#6fc3c9", "#4ea4ab"],
    ["#f29bb5", "#d97898"],
    ["#fff3d6", "#e6d4b0"],
  ];
  const ropes = [
    [-30, 16, 812, 24, 78],
    [788, 24, 1630, 12, 70],
  ];
  let art = "";
  let colorIndex = 0;
  for (const [x1, y1, x2, y2, sag] of ropes) {
    const cx = (x1 + x2) / 2;
    const cy = Math.max(y1, y2) + sag * 2;
    art += `<path d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}" fill="none" stroke="#e8dcff" stroke-width="2.2" opacity=".7"/>`;
    for (let t = 0.05; t < 0.97; t += 0.075) {
      const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2;
      const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2;
      const dx = 2 * (1 - t) * (cx - x1) + 2 * t * (x2 - cx);
      const dy = 2 * (1 - t) * (cy - y1) + 2 * t * (y2 - cy);
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      const [light, shade] = colors[colorIndex++ % colors.length];
      const hasStar = colorIndex % 3 === 0;
      art += `<g class="ny-flag" style="--d:${(t * 2).toFixed(2)}s" transform="translate(${round(px)} ${round(py)}) rotate(${round(angle)})">
        <path d="M-22 0L22 0L1 46Z" fill="${light}"/><path d="M1 0L22 0L1 46Z" fill="${shade}"/>
        <path d="M-16 4L16 4L1 37Z" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="3 3"/>
        ${hasStar ? `<path fill="#1a1336" opacity=".55" d="${starPath(0, 15, 6)}"/>` : ""}
      </g>`;
    }
  }
  // Nudo central con lazo.
  art += `<g transform="translate(800 26)"><path d="M0 0C-18-14-30-4-24 6-18 14-6 8 0 0ZM0 0C18-14 30-4 24 6 18 14 6 8 0 0Z" fill="#f29bb5"/><path d="M0 0C-8 6-12 18-16 26M0 0C8 6 12 18 16 26" stroke="#d97898" stroke-width="5" stroke-linecap="round" fill="none"/><circle r="6" fill="#d97898"/></g>`;
  return `<svg viewBox="0 0 1600 150" preserveAspectRatio="xMidYMin slice" focusable="false">${art}</svg>`;
}

// Reloj despertador de latón con esfera de papel. Las agujas son grupos que el
// módulo de la página gira con el atributo transform (centro en 160,200).
export function clockSVG() {
  const cx = 160;
  const cy = 200;
  const speck = seeded(3);
  let ticks = "";
  for (let i = 0; i < 60; i++) {
    const a = (i * 6 * Math.PI) / 180;
    const hour = i % 5 === 0;
    const r1 = hour ? 80 : 86;
    const r2 = 91;
    if (hour && i % 15 !== 0) {
      const sx = cx + Math.sin(a) * 76;
      const sy = cy - Math.cos(a) * 76;
      ticks += `<path fill="#a98bf0" d="${starPath(sx, sy, 6)}"/>`;
      continue;
    }
    if (hour) continue;
    ticks += `<line x1="${round(cx + Math.sin(a) * r1)}" y1="${round(cy - Math.cos(a) * r1)}" x2="${round(cx + Math.sin(a) * r2)}" y2="${round(cy - Math.cos(a) * r2)}" stroke="#8d7fa6" stroke-width="1.6" stroke-linecap="round"/>`;
  }
  let specks = "";
  for (let i = 0; i < 46; i++) {
    const a = speck() * Math.PI * 2;
    const r = Math.sqrt(speck()) * 92;
    specks += `<circle cx="${round(cx + Math.cos(a) * r)}" cy="${round(cy + Math.sin(a) * r)}" r="${round(0.6 + speck() * 1.2)}" fill="#c9b68f" opacity=".45"/>`;
  }
  const numeral = (text, x, y) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" class="ny-clock-num">${text}</text>`;
  const bell = (x, rot) => `<g transform="translate(${x} 92) rotate(${rot})">
      <rect x="-5" y="-60" width="10" height="16" rx="3" fill="#b9853a"/>
      <circle cx="0" cy="-62" r="7" fill="#e2b45f"/>
      <path d="M-46 14C-46-30-26-48 0-48S46-30 46 14Z" fill="#e2b45f"/>
      <path d="M14-46C34-38 46-18 46 14H22C24-12 22-32 14-46Z" fill="#b9853a"/>
      <path d="M-30-14C-28-30-18-40-6-42" fill="none" stroke="#fbe2a6" stroke-width="6" stroke-linecap="round"/>
      <rect x="-52" y="10" width="104" height="12" rx="6" fill="#c8913f"/>
    </g>`;
  return `<svg class="ny-clock-svg" viewBox="0 0 320 360" focusable="false" aria-hidden="true">
    <ellipse cx="160" cy="344" rx="128" ry="12" fill="#0b0620" opacity=".55"/>
    <g class="ny-clock-body">
      <path d="M96 290L66 336" stroke="#9c6a2c" stroke-width="16" stroke-linecap="round"/>
      <path d="M224 290L254 336" stroke="#9c6a2c" stroke-width="16" stroke-linecap="round"/>
      <circle cx="64" cy="338" r="10" fill="#c8913f"/><circle cx="256" cy="338" r="10" fill="#c8913f"/>
      <path d="M84 104C100 40 220 40 236 104" fill="none" stroke="#8a5a24" stroke-width="12" stroke-linecap="round"/>
      <path d="M90 98C106 46 214 46 230 98" fill="none" stroke="#e2b45f" stroke-width="5" stroke-linecap="round"/>
      <g class="ny-bell ny-bell--left">${bell(86, -24)}</g>
      <g class="ny-bell ny-bell--right">${bell(234, 24)}</g>
      <rect x="153" y="64" width="14" height="24" rx="4" fill="#9c6a2c"/>
      <g class="ny-hammer"><path d="M160 70V48" stroke="#9c6a2c" stroke-width="6" stroke-linecap="round"/><circle cx="160" cy="44" r="9" fill="#c8913f"/></g>
      <circle cx="${cx}" cy="${cy}" r="120" fill="#d39f50"/>
      <path d="M262 136A120 120 0 0 1 90 297 120 120 0 0 0 262 136Z" fill="#a8732f"/>
      <path d="M68 150A112 112 0 0 1 170 82" fill="none" stroke="#f7d993" stroke-width="7" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="104" fill="#7e5021"/>
      <circle cx="${cx}" cy="${cy}" r="99" fill="#e4d3b1"/>
      <clipPath id="ny-face-clip"><circle cx="${cx}" cy="${cy}" r="99"/></clipPath>
      <g clip-path="url(#ny-face-clip)">
        <circle cx="${cx + 5}" cy="${cy + 7}" r="97" fill="#fbf3e1"/>
        ${specks}
      </g>
      <circle cx="${cx}" cy="${cy}" r="93" fill="none" stroke="#e7d9bd" stroke-width="1.4" stroke-dasharray="1 4"/>
      ${ticks}
      ${numeral("12", cx, cy - 72)}${numeral("3", cx + 73, cy + 2)}${numeral("6", cx, cy + 74)}${numeral("9", cx - 73, cy + 2)}
      <text x="${cx}" y="${cy + 40}" text-anchor="middle" class="ny-clock-script">un año nuevo</text>
      <g class="ny-hand" data-hand="hour" transform="translate(${cx} ${cy}) rotate(359)">
        <path d="M-6 14L-7-28C-12-36-8-48 0-54 8-48 12-36 7-28L6 14Z" fill="#251b3f"/>
        <circle cy="-38" r="4.4" fill="#fbf3e1"/>
      </g>
      <g class="ny-hand" data-hand="minute" transform="translate(${cx} ${cy}) rotate(354)">
        <path d="M-4 16L-4.5-62C-6-70-2-78 0-82 2-78 6-70 4.5-62L4 16Z" fill="#3a2d5e"/>
      </g>
      <g class="ny-hand" data-hand="second" transform="translate(${cx} ${cy}) rotate(0)">
        <path d="M0 24V-84" stroke="#e86f86" stroke-width="2.2" stroke-linecap="round"/>
        <path fill="#e86f86" d="${starPath(0, 24, 7)}"/>
      </g>
      <circle cx="${cx}" cy="${cy}" r="9" fill="#d39f50"/><circle cx="${cx}" cy="${cy}" r="3.4" fill="#7e5021"/>
      <path d="M92 168A72 72 0 0 1 138 128" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55"/>
      <path d="M86 190A76 76 0 0 1 88 180" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55"/>
    </g>
  </svg>`;
}

let lanternCount = 0;
export function lanternSVG() {
  const id = `ny-lantern-glow-${++lanternCount}`;
  return `<svg viewBox="0 0 90 120" focusable="false" aria-hidden="true">
    <defs><radialGradient id="${id}"><stop offset="0" stop-color="#ffc66b" stop-opacity=".7"/><stop offset=".5" stop-color="#ff9d4d" stop-opacity=".25"/><stop offset="1" stop-color="#ff9d4d" stop-opacity="0"/></radialGradient></defs>
    <circle cx="45" cy="64" r="58" fill="url(#${id})"/>
    <path d="M17 16Q45 4 73 16L64 92Q45 99 26 92Z" fill="#f2924f"/>
    <path d="M24 19Q42 11 58 17L52 89Q42 93 31 90Z" fill="#ffbb6e"/>
    <ellipse cx="44" cy="78" rx="14" ry="10" fill="#fff0b3" opacity=".9"/>
    <path d="M33 14L36 93M45 9V96M57 14L54 93" stroke="#d26d33" stroke-width="1.4" opacity=".55"/>
    <path d="M17 16Q45 4 73 16" fill="none" stroke="#d26d33" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="45" cy="93" rx="19" ry="4.5" fill="#8a4a2a"/>
    <path class="ny-flame" d="M45 92C39 98 40 106 45 108 50 106 51 98 45 92Z" fill="#ffd25e"/>
    <path d="M45 98C43 101 43 104 45 105 47 104 47 101 45 98Z" fill="#fff8de"/>
  </svg>`;
}
