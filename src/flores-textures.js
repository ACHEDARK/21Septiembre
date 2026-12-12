// Pinturas en canvas para la galaxia de flores amarillas.
// Cada función devuelve un <canvas> dibujado a mano en código: flores con pétalos
// de verdad, pétalos sueltos, estrellas de 4/5/8 puntas, corazones, cometas y un
// cielo en acuarela. galaxy.js las convierte en texturas de Three.js.

const TAU = Math.PI * 2;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(width, height = width) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c;
}

// Mancha orgánica de contorno irregular (base de la acuarela y de los halos).
function blobPath(ctx, cx, cy, r, rand, jitter = 0.28, points = 14) {
  const pts = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * TAU;
    const rr = r * (1 - jitter / 2 + rand() * jitter);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  ctx.beginPath();
  for (let i = 0; i <= points; i++) {
    const [x, y] = pts[i % points];
    const [nx, ny] = pts[(i + 1) % points];
    const mx = (x + nx) / 2,
      my = (y + ny) / 2;
    if (i === 0) ctx.moveTo(mx, my);
    else ctx.quadraticCurveTo(x, y, mx, my);
  }
  ctx.closePath();
}

// Capas translúcidas superpuestas con bordes irregulares: imita una aguada.
function wash(ctx, cx, cy, r, color, rand, layers = 9, alpha = 0.07) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < layers; i++) {
    ctx.globalAlpha = alpha * (0.6 + rand() * 0.8);
    blobPath(
      ctx,
      cx + (rand() - 0.5) * r * 0.35,
      cy + (rand() - 0.5) * r * 0.35,
      r * (0.55 + (i / layers) * 0.55),
      rand,
      0.42,
    );
    ctx.fill();
  }
  ctx.restore();
}

function petalPath(ctx, base, tip, width) {
  const len = tip - base;
  ctx.beginPath();
  ctx.moveTo(0, -base);
  ctx.bezierCurveTo(width, -base - len * 0.25, width * 0.9, -tip + len * 0.28, 0, -tip);
  ctx.bezierCurveTo(-width * 0.9, -tip + len * 0.28, -width, -base - len * 0.25, 0, -base);
  ctx.closePath();
}

function linear(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}

// Girasol pintado: dos coronas de pétalos con veta y luz, disco marrón con
// semillas en espiral de Fibonacci y un brillo en media luna.
export function paintSunflower(size = 256, { petals = 21, seed = 7, core = 0.3 } = {}) {
  const c = canvas(size);
  const ctx = c.getContext("2d");
  const rand = rng(seed);
  const R = size * 0.47;
  ctx.translate(size / 2, size / 2);
  // Sombra plana bajo la flor.
  ctx.save();
  ctx.fillStyle = "rgba(60, 28, 6, .28)";
  blobPath(ctx, R * 0.04, R * 0.07, R * 0.9, rand, 0.12, 18);
  ctx.fill();
  ctx.restore();
  const crowns = [
    { tip: 0.98, width: 0.2, offset: 0.5, stops: [[0, "#a65511"], [0.5, "#e08a1a"], [1, "#f2b02c"]] },
    { tip: 0.9, width: 0.17, offset: 0, stops: [[0, "#d27a14"], [0.4, "#f7b52a"], [0.85, "#ffd84f"], [1, "#ffe486"]] },
  ];
  for (const crown of crowns) {
    for (let i = 0; i < petals; i++) {
      ctx.save();
      ctx.rotate(((i + crown.offset) / petals) * TAU + (rand() - 0.5) * 0.08);
      const tip = R * crown.tip * (0.92 + rand() * 0.1);
      const base = R * core * 0.85;
      const width = R * crown.width * (0.85 + rand() * 0.3);
      ctx.fillStyle = linear(ctx, -base, -tip, crown.stops);
      petalPath(ctx, base, tip, width);
      ctx.fill();
      // Luz en un costado del pétalo.
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "rgba(255, 246, 196, .38)";
      ctx.beginPath();
      ctx.ellipse(-width * 0.42, -(base + tip) / 2, width * 0.32, (tip - base) * 0.42, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
      // Veta central.
      ctx.strokeStyle = "rgba(150, 78, 10, .35)";
      ctx.lineWidth = size / 220;
      ctx.beginPath();
      ctx.moveTo(0, -base - 2);
      ctx.quadraticCurveTo(width * 0.12, -(base + tip) / 2, 0, -tip + (tip - base) * 0.16);
      ctx.stroke();
      ctx.restore();
    }
  }
  // Disco central.
  const coreR = R * core;
  ctx.fillStyle = "#3b1f0b";
  ctx.beginPath();
  ctx.arc(0, 0, coreR * 1.06, 0, TAU);
  ctx.fill();
  const disk = ctx.createRadialGradient(-coreR * 0.3, -coreR * 0.35, coreR * 0.1, 0, 0, coreR);
  disk.addColorStop(0, "#8a5423");
  disk.addColorStop(0.55, "#5c3214");
  disk.addColorStop(1, "#40210b");
  ctx.fillStyle = disk;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.fill();
  const seeds = Math.round(coreR * 5);
  for (let i = 0; i < seeds; i++) {
    const r = Math.sqrt(i / seeds) * coreR * 0.92;
    const a = i * 2.39996;
    ctx.fillStyle = i % 4 === 0 ? "rgba(214, 150, 70, .75)" : i % 2 ? "rgba(32, 15, 4, .75)" : "rgba(130, 78, 32, .8)";
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, Math.max(0.8, size / 190), 0, TAU);
    ctx.fill();
  }
  // Brillo en media luna sobre el disco.
  ctx.strokeStyle = "rgba(255, 214, 150, .35)";
  ctx.lineWidth = size / 70;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, coreR * 0.72, Math.PI * 1.1, Math.PI * 1.55);
  ctx.stroke();
  return c;
}

// Flor amarilla pequeña de pétalos redondos y muesca en la punta.
export function paintDaisy(size = 256, { petals = 8, seed = 3 } = {}) {
  const c = canvas(size);
  const ctx = c.getContext("2d");
  const rand = rng(seed);
  const R = size * 0.46;
  ctx.translate(size / 2, size / 2);
  ctx.fillStyle = "rgba(70, 36, 6, .22)";
  ctx.beginPath();
  ctx.arc(R * 0.05, R * 0.08, R * 0.86, 0, TAU);
  ctx.fill();
  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate((i / petals) * TAU + (rand() - 0.5) * 0.1);
    const tip = R * (0.92 + rand() * 0.08);
    const w = R * 0.34;
    ctx.fillStyle = linear(ctx, -R * 0.15, -tip, [[0, "#f0a521"], [0.45, "#ffd23f"], [1, "#fff0a0"]]);
    ctx.beginPath();
    ctx.moveTo(0, -R * 0.15);
    ctx.bezierCurveTo(w * 1.1, -R * 0.3, w, -tip * 0.98, w * 0.3, -tip);
    ctx.quadraticCurveTo(0, -tip * 0.9, -w * 0.3, -tip);
    ctx.bezierCurveTo(-w, -tip * 0.98, -w * 1.1, -R * 0.3, 0, -R * 0.15);
    ctx.fill();
    ctx.strokeStyle = "rgba(196, 112, 12, .35)";
    ctx.lineWidth = size / 160;
    ctx.beginPath();
    ctx.moveTo(0, -R * 0.3);
    ctx.lineTo(0, -tip * 0.78);
    ctx.stroke();
    ctx.restore();
  }
  const coreR = R * 0.28;
  const g = ctx.createRadialGradient(-coreR * 0.3, -coreR * 0.3, 1, 0, 0, coreR);
  g.addColorStop(0, "#ffb347");
  g.addColorStop(0.7, "#d66a12");
  g.addColorStop(1, "#9c440a");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.fill();
  for (let i = 0; i < 26; i++) {
    const r = Math.sqrt(i / 26) * coreR * 0.8,
      a = i * 2.4;
    ctx.fillStyle = "rgba(110, 44, 4, .6)";
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, size / 150, 0, TAU);
    ctx.fill();
  }
  return c;
}

// Pétalo suelto, curvado, en dos tonos con veta.
export function paintPetal(size = 256, tone = ["#e58e18", "#ffcf3d", "#fff0a6"]) {
  const c = canvas(size);
  const ctx = c.getContext("2d");
  drawPetalShape(ctx, size / 2, size / 2, size * 0.42, tone);
  return c;
}

function drawPetalShape(ctx, cx, cy, h, tone) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.35);
  const w = h * 0.46;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.bezierCurveTo(w * 1.2, h * 0.35, w * 0.9, -h * 0.7, 0, -h);
  ctx.bezierCurveTo(-w * 0.7, -h * 0.55, -w * 1.15, h * 0.3, 0, h);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, h, 0, -h);
  g.addColorStop(0, tone[0]);
  g.addColorStop(0.5, tone[1]);
  g.addColorStop(1, tone[2]);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "rgba(160, 80, 0, .22)";
  ctx.beginPath();
  ctx.ellipse(w * 0.55, h * 0.1, w * 0.45, h * 0.9, 0.1, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 250, 215, .4)";
  ctx.beginPath();
  ctx.ellipse(-w * 0.35, -h * 0.2, w * 0.22, h * 0.55, 0.15, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(150, 70, 0, .4)";
  ctx.lineWidth = Math.max(1, h / 40);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, h * 0.85);
  ctx.quadraticCurveTo(w * 0.2, 0, -w * 0.05, -h * 0.7);
  ctx.stroke();
  ctx.restore();
}

// Estrella de 4 u 8 puntas con lados cóncavos, núcleo claro y borde dorado.
function drawStar(ctx, cx, cy, r, points, inner, colors) {
  ctx.save();
  ctx.translate(cx, cy);
  // Puntas unidas por curvas cóncavas cuyo control queda cerca del centro.
  const tip = (i) => {
    const a = (i / points) * TAU - Math.PI / 2;
    const len = points === 8 && i % 2 ? r * 0.52 : r;
    return [Math.cos(a) * len, Math.sin(a) * len];
  };
  ctx.beginPath();
  ctx.moveTo(...tip(0));
  for (let i = 0; i < points; i++) {
    const mid = ((i + 0.5) / points) * TAU - Math.PI / 2;
    ctx.quadraticCurveTo(Math.cos(mid) * r * inner, Math.sin(mid) * r * inner, ...tip(i + 1));
  }
  ctx.closePath();
  ctx.fillStyle = colors[0];
  ctx.fill();
  // Mitad en sombra para dar volumen.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = colors[1];
  ctx.beginPath();
  ctx.moveTo(-r, r);
  ctx.lineTo(r, -r);
  ctx.lineTo(r, r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = colors[2];
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function paintStar(size = 128, points = 4, colors = ["#fff4cf", "#f3c862", "#ffffff"], halo = 0.18) {
  const c = canvas(size);
  const ctx = c.getContext("2d");
  if (halo > 0) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, `rgba(255, 236, 170, ${halo})`);
    g.addColorStop(1, "rgba(255, 236, 170, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  drawStar(ctx, size / 2, size / 2, size * 0.46, points, points === 4 ? 0.18 : 0.2, colors);
  return c;
}

function puffyStarPath(ctx, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU - Math.PI / 2;
    const rr = i % 2 ? r * 0.5 : r;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
}

// Estrella de 5 puntas abultada, pintada en grises para que el color del
// material la tiña (las estrellas de color comparten esta textura).
export function paintPuffyStar(size = 256, { tinted = true, halo = true } = {}) {
  const c = canvas(size);
  const ctx = c.getContext("2d");
  const r = size * (halo ? 0.3 : 0.36);
  ctx.translate(size / 2, size / 2);
  if (halo) {
    const rand = rng(11);
    wash(ctx, 0, 0, size * 0.44, tinted ? "#ffffff" : "#ffe08a", rand, 6, 0.035);
    // Destellos de cuatro puntas alrededor.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      drawStar(ctx, Math.cos(a) * size * 0.38, Math.sin(a) * size * 0.38, size * 0.06, 4, 0.2, ["#ffffff", "#e9e9e9", "#ffffff"]);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    fadeEdges(ctx, size);
    ctx.translate(size / 2, size / 2);
  }
  const [base, shade, light] = tinted ? ["#e8e8e8", "#a9a9a9", "#ffffff"] : ["#ffcf3f", "#e4931b", "#fff1a8"];
  ctx.lineJoin = "round";
  ctx.lineWidth = r * 0.32;
  // Silueta en sombra y, encima, la cara iluminada algo desplazada: volumen plano.
  puffyStarPath(ctx, r);
  ctx.fillStyle = shade;
  ctx.strokeStyle = shade;
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.translate(-r * 0.07, -r * 0.08);
  puffyStarPath(ctx, r * 0.9);
  ctx.fillStyle = base;
  ctx.strokeStyle = base;
  ctx.lineWidth = r * 0.26;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.42, r * 0.18, r * 0.1, -0.6, 0, TAU);
  ctx.fill();
  return c;
}

// Corazón en tres tonos con brillo.
export function paintHeart(size = 128) {
  const c = canvas(size);
  const ctx = c.getContext("2d");
  const s = size / 24;
  ctx.scale(s, s);
  const heart = new Path2D(
    "M12 21c-6-3.8-9.4-7.4-9.4-11.4C2.6 6.6 4.8 4.4 7.6 4.4c1.9 0 3.4 1 4.4 2.7 1-1.7 2.5-2.7 4.4-2.7 2.8 0 5 2.2 5 5.2 0 4-3.4 7.6-9.4 11.4Z",
  );
  ctx.fillStyle = "#ff8fae";
  ctx.fill(heart);
  ctx.save();
  ctx.clip(heart);
  ctx.fillStyle = "#e35d81";
  ctx.beginPath();
  ctx.ellipse(16, 15, 9, 7, -0.5, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ffd3df";
  ctx.beginPath();
  ctx.ellipse(7.2, 8.2, 1.9, 1.1, -0.7, 0, TAU);
  ctx.fill();
  return c;
}

// Cometa: cabeza de estrella con cola en aguada que se adelgaza.
export function paintComet(width = 256, height = 96) {
  const c = canvas(width, height);
  const ctx = c.getContext("2d");
  const cy = height / 2;
  const head = width * 0.84;
  const tail = ctx.createLinearGradient(0, 0, head, 0);
  tail.addColorStop(0, "rgba(158, 210, 255, 0)");
  tail.addColorStop(0.6, "rgba(170, 216, 255, .45)");
  tail.addColorStop(1, "rgba(230, 245, 255, .95)");
  ctx.fillStyle = tail;
  for (const [spread, alpha] of [[0.42, 0.55], [0.26, 0.8], [0.12, 1]]) {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(4, cy);
    ctx.quadraticCurveTo(head * 0.6, cy - height * spread, head, cy - height * spread * 0.55);
    ctx.lineTo(head, cy + height * spread * 0.55);
    ctx.quadraticCurveTo(head * 0.6, cy + height * spread, 4, cy);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawStar(ctx, head, cy, height * 0.36, 4, 0.22, ["#f4fbff", "#a9d6ff", "#ffffff"]);
  return c;
}

// Grano de polen: círculo pintado con borde oscuro y punto de luz.
function drawPollen(ctx, cx, cy, r) {
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  g.addColorStop(0, "#fff3b8");
  g.addColorStop(0.55, "#f4be3a");
  g.addColorStop(1, "#b9701a");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
}

// Atlas 2×2 para las partículas de la espiral: polen, pétalo, estrella de 4
// puntas y florecita. Cada celda deja margen para que el mipmap no se mezcle.
export function paintParticleAtlas(size = 512) {
  const c = canvas(size);
  const ctx = c.getContext("2d");
  const cell = size / 2;
  drawPollen(ctx, cell * 0.5, cell * 0.5, cell * 0.26);
  drawPetalShape(ctx, cell * 1.5, cell * 0.5, cell * 0.36, ["#e08914", "#ffcb38", "#fff2b0"]);
  drawStar(ctx, cell * 0.5, cell * 1.5, cell * 0.4, 4, 0.18, ["#fff6d6", "#f0c561", "#ffffff"]);
  const flower = paintDaisy(Math.round(cell * 0.8), { petals: 6, seed: 9 });
  ctx.drawImage(flower, cell * 1.1, cell * 1.1);
  return c;
}

// Desvanece el borde para que nunca se vea el cuadrado del sprite.
function fadeEdges(ctx, size) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.2, size / 2, size / 2, size / 2);
  g.addColorStop(0, "#000");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();
}

// Halo de luz cálida en aguada para el corazón de la galaxia.
export function paintHalo(size = 256) {
  const c = canvas(size);
  const ctx = c.getContext("2d");
  const rand = rng(21);
  wash(ctx, size / 2, size / 2, size * 0.46, "#ffcf6e", rand, 12, 0.06);
  wash(ctx, size / 2, size / 2, size * 0.26, "#fff0b8", rand, 8, 0.08);
  fadeEdges(ctx, size);
  return c;
}

// Cielo nocturno en acuarela: degradado índigo, nebulosas en aguada, grano de
// papel y algunas estrellas pintadas lejanas.
export function paintSky(width = 1024, height = 640) {
  const c = canvas(width, height);
  const ctx = c.getContext("2d");
  const rand = rng(1921);
  const base = ctx.createLinearGradient(0, 0, 0, height);
  base.addColorStop(0, "#0c0f2b");
  base.addColorStop(0.55, "#171a44");
  base.addColorStop(1, "#262150");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);
  const nebulae = [
    [0.22, 0.3, 0.34, "#4b3a8f"],
    [0.78, 0.22, 0.3, "#2c5a86"],
    [0.68, 0.72, 0.36, "#6a3c78"],
    [0.3, 0.78, 0.3, "#24506a"],
    [0.5, 0.5, 0.26, "#8a5a2c"],
    [0.12, 0.62, 0.2, "#5d3a6e"],
    [0.9, 0.55, 0.18, "#3b4a8c"],
  ];
  ctx.globalCompositeOperation = "screen";
  for (const [x, y, r, color] of nebulae) wash(ctx, x * width, y * height, r * width, color, rand, 9, 0.04);
  ctx.globalCompositeOperation = "source-over";
  // Grano de papel.
  const img = ctx.getImageData(0, 0, width, height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 14;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  for (let i = 0; i < 46; i++) {
    const r = 2 + rand() * (i % 7 === 0 ? 7 : 3.5);
    drawStar(ctx, rand() * width, rand() * height, r, i % 5 === 0 ? 8 : 4, 0.2, [
      "rgba(255, 244, 214, .85)",
      "rgba(232, 200, 140, .8)",
      "#fff",
    ]);
  }
  return c;
}
