import * as THREE from "three";
import { paletteFor, sceneImage } from "./menu-art.js";

// Mesa de postales 3D del menú. Cada postal lleva por delante la escena ilustrada
// de su fecha (SVG rasterizado) y por detrás una nota escrita a mano.

const monthNames = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const notes = {
  "flores-amarillas": "Hay detalles que siguen floreciendo en la memoria, incluso cuando cambian las estaciones.",
  navidad: "Ojalá esta noche encuentre una forma sencilla de abrigarte el corazón.",
  "ano-nuevo": "Que lo nuevo te trate bonito. Guardo con cariño lo que alguna vez compartimos.",
  "san-valentin": "Lo bonito que vivimos sigue teniendo un lugar tranquilo en mi memoria.",
  cumpleanos: "Hoy deseo que la vida te devuelva un poco de toda la luz que has dado.",
};
const W = 760, H = 1020, CARD_W = 2.75, CARD_H = 3.7, CARD_DEPTH = 0.09;
const ART = { x: 44, y: 44, w: 672, h: 560 };
const FONTS = { display: "'Fraunces', Georgia, serif", body: "'Nunito', 'Segoe UI', sans-serif", hand: "'Caveat Brush', 'Segoe Print', cursive" };
const poses = [
  [-5.3, -0.28, -0.15, -0.035, -0.18, -0.13],
  [0, 0.28, 0.58, 0.025, -0.025, -0.035],
  [-2.65, -0.12, 0.11, -0.015, -0.11, 0.10],
  [2.65, 0.22, 0.13, 0.02, 0.11, -0.09],
  [5.3, -0.3, -0.18, -0.04, 0.18, 0.14],
];

let fontsReady = null;
function loadFonts() {
  if (!fontsReady) {
    const wanted = [`600 78px ${FONTS.display}`, `500 30px ${FONTS.body}`, `700 24px ${FONTS.body}`, `50px ${FONTS.hand}`];
    const loading = document.fonts ? Promise.all(wanted.map((font) => document.fonts.load(font))) : Promise.resolve();
    fontsReady = Promise.race([loading, new Promise((resolve) => setTimeout(resolve, 2500))]).catch(() => undefined);
  }
  return fontsReady;
}

function roundedShape(width, height, radius) {
  const x = -width / 2, y = -height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y); shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius); shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height); shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius); shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function wrapLines(ctx, text, maxWidth, maxLines) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) return lines;
    } else line = test;
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function star4(ctx, x, y, r, color) {
  const k = r * 0.22;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + k, y - k, x + r, y);
  ctx.quadraticCurveTo(x + k, y + k, x, y + r);
  ctx.quadraticCurveTo(x - k, y + k, x - r, y);
  ctx.quadraticCurveTo(x - k, y - k, x, y - r);
  ctx.fill();
}

function paintPaper(ctx, celebration, palette) {
  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 0, W, H);
  // Grano de papel: motas y fibras con semilla fija para que cada postal sea estable.
  let seed = celebration.day * 71 + celebration.month * 29;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = random() > 0.45 ? "rgba(92,70,45,.05)" : "rgba(255,255,255,.35)";
    ctx.fillRect(random() * W, random() * H, 1 + random() * 2, 1 + random() * 2);
  }
  ctx.strokeStyle = "rgba(92,70,45,.06)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 60; i++) {
    const x = random() * W, y = random() * H;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 10, y + random() * 6, x + 20 + random() * 30, y + random() * 4); ctx.stroke();
  }
  const edge = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75);
  edge.addColorStop(0, "rgba(120,90,50,0)");
  edge.addColorStop(1, "rgba(120,90,50,.14)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, W, H);
}

function paintFront(ctx, celebration, palette, image) {
  paintPaper(ctx, celebration, palette);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(ART.x, ART.y, ART.w, ART.h, 22); ctx.clip();
  if (image) ctx.drawImage(image, ART.x, ART.y, ART.w, ART.h);
  else { ctx.fillStyle = palette.night; ctx.fillRect(ART.x, ART.y, ART.w, ART.h); }
  ctx.restore();
  ctx.strokeStyle = palette.ink; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(ART.x, ART.y, ART.w, ART.h, 22); ctx.stroke();

  // Cinta adhesiva que "pega" la ilustración.
  ctx.save(); ctx.translate(W / 2, ART.y + 4); ctx.rotate(-0.06);
  ctx.globalAlpha = 0.78; ctx.fillStyle = palette.glow; ctx.fillRect(-82, -22, 164, 44);
  ctx.globalAlpha = 0.5; ctx.strokeStyle = "#fff"; ctx.setLineDash([3, 5]); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-82, -22); ctx.lineTo(-82, 22); ctx.moveTo(82, -22); ctx.lineTo(82, 22); ctx.stroke();
  ctx.restore();

  // Sello de fecha.
  const sx = W - 122, sy = ART.y + ART.h + 6;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(-0.16);
  ctx.fillStyle = palette.paper; ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = palette.stamp; ctx.lineWidth = 4; ctx.setLineDash([9, 7]);
  ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = palette.stamp; ctx.textAlign = "center";
  ctx.font = `600 64px ${FONTS.display}`; ctx.fillText(String(celebration.day).padStart(2, "0"), 0, 14);
  ctx.font = `800 20px ${FONTS.body}`; ctx.fillText(monthNames[celebration.month - 1].slice(0, 3).toUpperCase(), 0, 42);
  ctx.restore();

  ctx.textAlign = "left"; ctx.fillStyle = palette.ink;
  ctx.font = `600 74px ${FONTS.display}`;
  const titleLines = wrapLines(ctx, celebration.title, W - 230, 2);
  let y = ART.y + ART.h + 112;
  titleLines.forEach((line) => { ctx.fillText(line, 58, y); y += 76; });
  ctx.fillStyle = palette.soft; ctx.font = `500 31px ${FONTS.body}`;
  y += 4 - (titleLines.length > 1 ? 30 : 0);
  wrapLines(ctx, celebration.description, W - 120, 3).forEach((line) => { ctx.fillText(line, 60, y); y += 44; });

  ctx.fillStyle = palette.stamp; ctx.font = `40px ${FONTS.hand}`;
  ctx.fillText("Para volver cuando quieras", 98, H - 58);
  star4(ctx, 72, H - 70, 16, palette.stamp);
}

function paintBack(ctx, celebration, palette, image, isPreview) {
  paintPaper(ctx, celebration, palette);
  ctx.strokeStyle = palette.ink; ctx.globalAlpha = 0.25; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(28, 28, W - 56, H - 56, 20); ctx.stroke(); ctx.globalAlpha = 1;

  // Sello postal perforado con un recorte de la escena.
  const bx = W - 232, by = 60, bw = 160, bh = 190;
  ctx.save(); ctx.translate(bx + bw / 2, by + bh / 2); ctx.rotate(0.05); ctx.translate(-bw / 2, -bh / 2);
  ctx.fillStyle = "#fffdf7"; ctx.fillRect(0, 0, bw, bh);
  ctx.fillStyle = palette.paper;
  for (let x = 0; x <= bw; x += 16) { ctx.beginPath(); ctx.arc(x, 0, 5, 0, Math.PI * 2); ctx.arc(x, bh, 5, 0, Math.PI * 2); ctx.fill(); }
  for (let yy = 0; yy <= bh; yy += 16) { ctx.beginPath(); ctx.arc(0, yy, 5, 0, Math.PI * 2); ctx.arc(bw, yy, 5, 0, Math.PI * 2); ctx.fill(); }
  if (image) ctx.drawImage(image, 170, 110, 260, 312, 14, 14, bw - 28, bh - 28);
  else { ctx.fillStyle = palette.night; ctx.fillRect(14, 14, bw - 28, bh - 28); }
  ctx.restore();
  ctx.strokeStyle = palette.ink; ctx.globalAlpha = 0.35; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const yy = 120 + i * 22;
    ctx.beginPath(); ctx.moveTo(bx - 120, yy);
    for (let x = bx - 120; x < bx + 40; x += 20) ctx.quadraticCurveTo(x + 5, yy - 7, x + 10, yy), ctx.quadraticCurveTo(x + 15, yy + 7, x + 20, yy);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(bx - 34, 142, 54, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;

  ctx.textAlign = "left"; ctx.fillStyle = palette.ink; ctx.font = `600 52px ${FONTS.display}`;
  ctx.fillText("Una nota", 60, 128); ctx.fillText("para ti", 60, 184);
  ctx.strokeStyle = palette.stamp; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(62, 212); ctx.bezierCurveTo(120, 200, 170, 224, 250, 208); ctx.stroke();

  const top = 352, gap = 70;
  ctx.strokeStyle = palette.ink; ctx.globalAlpha = 0.14; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(60, top + i * gap); ctx.lineTo(W - 60, top + i * gap); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.fillStyle = palette.ink; ctx.font = `48px ${FONTS.hand}`;
  wrapLines(ctx, notes[celebration.id] || "Guardo este momento con mucho cariño.", W - 140, 6)
    .forEach((line, i) => ctx.fillText(line, 66, top + i * gap - 14));

  ctx.textAlign = "right"; ctx.fillStyle = palette.stamp; ctx.font = `46px ${FONTS.hand}`;
  ctx.fillText("Con cariño, siempre", W - 70, top + 7 * gap - 10);
  ctx.textAlign = "center"; ctx.fillStyle = palette.soft; ctx.font = `700 25px ${FONTS.body}`;
  ctx.fillText(isPreview ? "Toca otra vez para abrir esta sorpresa" : "Cada cosa bonita llega a su tiempo", W / 2, H - 64);
}

function makeTexture(celebration, side, isPreview) {
  const palette = paletteFor(celebration);
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  paintPaper(ctx, celebration, palette);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  Promise.all([loadFonts(), sceneImage(celebration).catch((error) => { console.warn(error.message); return null; })])
    .then(([, image]) => {
      if (side === "front") paintFront(ctx, celebration, palette, image);
      else paintBack(ctx, celebration, palette, image, isPreview);
      texture.needsUpdate = true;
    });
  return texture;
}

function makeCardShadow() {
  const canvas = document.createElement("canvas"); canvas.width = 256; canvas.height = 320;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(128, 160, 12, 128, 160, 150);
  gradient.addColorStop(0, "rgba(74,50,30,.34)"); gradient.addColorStop(0.5, "rgba(74,50,30,.16)"); gradient.addColorStop(1, "rgba(74,50,30,0)");
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 256, 320);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
}

export function createPostcardWorld(canvas, celebrations, isPreview, onOpen) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: false }); }
  catch (error) { console.warn("No se pudo abrir la mesa de postales 3D:", error); return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80); camera.position.set(0, 0.55, 12.2); camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xfffaf2, 0xd8c6a8, 2.3));
  const key = new THREE.DirectionalLight(0xfff6e8, 1.4); key.position.set(-3, 6, 9); scene.add(key);

  const world = new THREE.Group(); scene.add(world);
  const cards = []; const shadowTexture = makeCardShadow();
  const geometry = new THREE.ExtrudeGeometry(roundedShape(CARD_W, CARD_H, 0.18), { depth: CARD_DEPTH, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.03, bevelThickness: 0.03, curveSegments: 10 });
  geometry.computeVertexNormals();
  const faceGeometry = new THREE.PlaneGeometry(CARD_W - 0.06, CARD_H - 0.06);
  const shadowGeometry = new THREE.PlaneGeometry(CARD_W * 1.42, CARD_H * 1.12);
  const raycaster = new THREE.Raycaster(); const pointer = new THREE.Vector2();
  let hovered = null, drag = null, dragged = false, active = false, disposed = false, compact = false, focused = false;
  let selected = Math.max(0, celebrations.findIndex((item) => item.id === "navidad"));

  celebrations.forEach((celebration, index) => {
    const palette = paletteFor(celebration);
    const frontTexture = makeTexture(celebration, "front", isPreview);
    const backTexture = makeTexture(celebration, "back", isPreview);
    const edge = new THREE.MeshStandardMaterial({ color: palette.deep, roughness: 0.85, metalness: 0 });
    const board = new THREE.Mesh(geometry, [edge, edge]);
    const faceMaterial = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
    const front = new THREE.Mesh(faceGeometry, faceMaterial(frontTexture)); front.position.z = CARD_DEPTH + 0.032; board.add(front);
    const back = new THREE.Mesh(faceGeometry, faceMaterial(backTexture)); back.position.z = -0.032; back.rotation.y = Math.PI; board.add(back);
    board.userData.cardIndex = index; front.userData.cardIndex = index; back.userData.cardIndex = index;
    const pose = poses[index] || [0, 0, 0, 0, 0, 0];
    const shadowMaterial = new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
    shadow.position.set(0.12, -0.14, -0.12);
    const group = new THREE.Group(); group.add(shadow); group.add(board);
    const baseScale = celebration.id === "navidad" ? 1.06 : 0.96;
    group.position.set(pose[0], pose[1], pose[2]); group.rotation.set(pose[3], pose[4], pose[5]); group.scale.setScalar(baseScale); world.add(group);
    cards.push({ celebration, group, board, front, back, edge, frontTexture, backTexture, baseX: pose[0], baseY: pose[1], baseZ: pose[2], baseRotX: pose[3], baseRotY: pose[4], baseRotZ: pose[5], baseScale, shadowMaterial, phase: index * 1.4, flipped: false, flipTarget: 0, hover: 0, targetTiltX: 0, targetTiltY: 0 });
  });

  // Anuncia por lector de pantalla qué postal está elegida al usar el teclado.
  const announcer = document.createElement("p");
  announcer.className = "sb-visually-hidden"; announcer.setAttribute("aria-live", "polite");
  canvas.after(announcer);
  const describe = (card) => `${card.celebration.title}, ${card.celebration.date}. ${card.flipped ? "Postal abierta: pulsa Enter otra vez para abrir la experiencia." : "Pulsa Enter para darle la vuelta."}`;
  const announce = () => { announcer.textContent = describe(cards[selected]); };

  const size = () => { const rect = canvas.getBoundingClientRect(); if (!rect.width || !rect.height) return; renderer.setSize(rect.width, rect.height, false); camera.aspect = rect.width / rect.height; compact = camera.aspect < 0.82; camera.position.z = compact ? 11.6 : camera.aspect < 1.2 ? 13.6 : 13.4; camera.updateProjectionMatrix(); camera.lookAt(0, 0, 0); };
  size();
  const localPoint = (event) => { const rect = canvas.getBoundingClientRect(); pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, camera); return raycaster.intersectObjects(cards.map((c) => c.board), true); };
  const cardFrom = (hits) => { for (const hit of hits) { const index = hit.object.userData.cardIndex; if (Number.isInteger(index)) return cards[index]; } return null; };
  const flip = (card) => { card.flipped = !card.flipped; card.flipTarget = card.flipped ? Math.PI : 0; selected = cards.indexOf(card); announce(); };
  const activate = (card) => { if (!card.flipped) { flip(card); return; } onOpen(card.celebration); };
  const onDown = (event) => { canvas.setPointerCapture?.(event.pointerId); drag = { x: event.clientX, y: event.clientY, rx: world.rotation.x, ry: world.rotation.y }; dragged = false; };
  const onMove = (event) => {
    if (drag) { const dx = event.clientX - drag.x, dy = event.clientY - drag.y; if (Math.hypot(dx, dy) > 5) dragged = true; if (dragged) { world.rotation.y = THREE.MathUtils.clamp(drag.ry + dx * 0.003, -0.32, 0.32); world.rotation.x = THREE.MathUtils.clamp(drag.rx + dy * 0.002, -0.11, 0.11); canvas.style.cursor = "grabbing"; } return; }
    const hits = localPoint(event), card = cardFrom(hits);
    if (hovered !== card) { hovered = card; canvas.style.cursor = card ? "pointer" : "grab"; }
    if (card && hits[0]) { const local = card.board.worldToLocal(hits[0].point.clone()); card.targetTiltX = THREE.MathUtils.clamp(-local.y / CARD_H * 0.22, -0.2, 0.2); card.targetTiltY = THREE.MathUtils.clamp(local.x / CARD_W * 0.24, -0.22, 0.22); }
  };
  const onUp = (event) => { if (!drag) return; const didDrag = dragged; drag = null; if (!didDrag) { const card = cardFrom(localPoint(event)); if (card) activate(card); } canvas.style.cursor = "grab"; };
  const onLeave = () => { if (!drag && hovered) { hovered.targetTiltX = 0; hovered.targetTiltY = 0; hovered = null; } };
  const onKey = (event) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); selected = (selected + 1) % cards.length; announce(); }
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); selected = (selected - 1 + cards.length) % cards.length; announce(); }
    else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); activate(cards[selected]); }
  };
  canvas.addEventListener("pointerdown", onDown); canvas.addEventListener("pointermove", onMove); canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", () => { drag = null; }); canvas.addEventListener("pointerleave", onLeave); canvas.addEventListener("keydown", onKey);
  canvas.addEventListener("focus", () => { focused = true; announce(); }); canvas.addEventListener("blur", () => { focused = false; });
  canvas.style.cursor = "grab";

  let frameId = 0;
  const observer = new IntersectionObserver(([entry]) => { active = entry.isIntersecting; if (active && !frameId) frameId = requestAnimationFrame(draw); }); observer.observe(canvas);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches; let lastTime = 0;
  function draw(time) {
    if (disposed || !active) { frameId = 0; return; }
    const delta = Math.min((time - lastTime) / 1000 || 0, 0.05); lastTime = time;
    cards.forEach((card, index) => {
      const isFocusTarget = focused && index === selected;
      card.hover = THREE.MathUtils.damp(card.hover, card === hovered || isFocusTarget ? 1 : 0, 7, delta);
      const offset = index - selected;
      const x = compact ? offset * 0.78 : card.baseX;
      const y = compact ? -0.08 - Math.abs(offset) * 0.12 : card.baseY;
      const z = compact ? 0.48 - Math.abs(offset) * 0.46 : card.baseZ;
      const scale = compact ? (offset === 0 ? 1.02 : 0.78) : card.baseScale;
      card.group.position.x = THREE.MathUtils.damp(card.group.position.x, x, 5, delta);
      card.group.position.y = THREE.MathUtils.damp(card.group.position.y, y + (reduced ? 0 : Math.sin(time * 0.0008 + card.phase) * 0.06) + card.hover * 0.14, 5, delta);
      card.group.position.z = THREE.MathUtils.damp(card.group.position.z, z + card.hover * 0.5, 5, delta);
      card.group.scale.setScalar(THREE.MathUtils.damp(card.group.scale.x, scale, 5, delta));
      card.group.rotation.x = THREE.MathUtils.damp(card.group.rotation.x, card.baseRotX + card.targetTiltX - card.hover * 0.035, 6, delta);
      card.group.rotation.y = THREE.MathUtils.damp(card.group.rotation.y, card.baseRotY + card.targetTiltY, 6, delta);
      // Solo gira la cartulina: la sombra se queda detrás de la postal al darle la vuelta.
      card.board.rotation.y = THREE.MathUtils.damp(card.board.rotation.y, card.flipTarget, 6, delta);
      card.group.rotation.z = THREE.MathUtils.damp(card.group.rotation.z, card.baseRotZ * (1 - card.hover * 0.6) + (compact ? offset * 0.045 : 0), 5, delta);
    });
    renderer.render(scene, camera); frameId = requestAnimationFrame(draw);
  }
  const resizeObserver = new ResizeObserver(size); resizeObserver.observe(canvas);
  return {
    dispose() {
      disposed = true; observer.disconnect(); resizeObserver.disconnect(); if (frameId) cancelAnimationFrame(frameId);
      cards.forEach((c) => { c.frontTexture.dispose(); c.backTexture.dispose(); c.edge.dispose(); c.front.material.dispose(); c.back.material.dispose(); c.shadowMaterial.dispose(); });
      geometry.dispose(); faceGeometry.dispose(); shadowGeometry.dispose(); shadowTexture.dispose(); announcer.remove(); renderer.dispose();
    },
  };
}
