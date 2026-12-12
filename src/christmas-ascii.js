// Ventana de Navidad en arte ASCII animado.
// Los datos (carácter, color y tipo de cada celda) los genera scripts/ascii_window.py a partir
// de la ilustración original; aquí solo se dibujan en un canvas y se animan:
//   1. aparición: cada celda "decodifica" glifos al azar hasta asentarse, de arriba abajo;
//   2. luces del árbol que titilan y cambian de glifo; la estrella late con halo;
//   3. la chimenea parpadea con glifos de llama;
//   4. nieve ASCII que cae por el vidrio, delante de la escena.
// Con prefers-reduced-motion se dibuja la imagen final, quieta y sin nieve.

import art from "./christmas-ascii-data.js";

const FPS = 14;
const NOISE_GLYPHS = "@#%&*+=-:;!?/\\|<>~^01xo";
const LIGHT_GLYPHS = ["o", "O", "*", "@", "*", "o"];
const FIRE_GLYPHS = ["^", "(", ")", "{", "}", "*", "'", "~"];
const STAR_GLYPHS = ["*", "#", "@", "*", "+"];
const CHAR_STRETCH = 1.9;
const MESSAGE_GLYPHS = "#@%&8B";
const SNOW_GLYPHS = ["*", "+", ".", "o", "'"];
const GLASS_COLOR = "#170f0b";
const KIND = { base: "0", light: "1", star: "2", fire: "3" };
const TINT = 0.3;
const SWEEP_MS = 1400; // barrido de arriba abajo
const DECODE_MS = 450; // tiempo que una celda pasa decodificando
const REVEAL_END = SWEEP_MS + 600 + DECODE_MS;

export function mountAsciiWindow(frame, { reducedMotion = false } = {}) {
  const image = frame.querySelector("img");
  const canvas = document.createElement("canvas");
  canvas.className = "ascii-window";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", image?.alt || "Ilustración en arte ASCII");
  frame.prepend(canvas);
  if (image) image.hidden = true;

  const ctx = canvas.getContext("2d");
  const { cols, rows, chars, colors, kinds, palette, code } = art;
  const total = cols * rows;
  const colorOf = (i) => palette[code.indexOf(colors[i])];

  // Desfase de aparición por celda: barrido de arriba abajo con algo de ruido.
  const revealAt = new Float32Array(total);
  const phase = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const row = Math.floor(i / cols);
    revealAt[i] = (row / rows) * SWEEP_MS + Math.random() * 600;
    phase[i] = Math.random() * Math.PI * 2;
  }
  const special = [];
  for (let i = 0; i < total; i++) if (kinds[i] !== KIND.base) special.push(i);

  let cellW = 0;
  let cellH = 0;
  let dpr = 1;
  let font = "";
  let flakes = [];
  let running = false;
  let visible = false;
  let raf = 0;
  let last = 0;
  let elapsed = 0;

  const resize = () => {
    const width = frame.clientWidth;
    // Oculta (p. ej. antes de abrir el regalo): se dibuja cuando el ResizeObserver avise.
    if (!width) return;
    const height = Math.round((width * 5) / 4);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.height = `${height}px`;
    cellW = canvas.width / cols;
    cellH = canvas.height / rows;
    // Ajusta el tamaño de letra para que el glifo llene la celda a lo ancho.
    ctx.font = "700 100px ui-monospace, Consolas, 'Courier New', monospace";
    const glyphWidth = ctx.measureText("M").width / 100;
    const size = Math.min(cellH * 1.02, (cellW / glyphWidth) * 1.08);
    font = `700 ${size}px ui-monospace, Consolas, 'Courier New', monospace`;
    paintBaseLayer();
    flakes = Array.from({ length: Math.round(cols * 0.45) }, () => newFlake(true));
    // Tras un cambio de tamaño en pausa, se redibuja el último estado.
    if (reducedMotion) drawStatic();
    else if (!running) drawFrame(elapsed);
  };

  const newFlake = (anywhere = false) => ({
    x: Math.random() * cols,
    y: anywhere ? Math.random() * rows : -1 - Math.random() * 6,
    speed: 0.08 + Math.random() * 0.16,
    drift: (Math.random() - 0.5) * 0.05,
    glyph: SNOW_GLYPHS[Math.floor(Math.random() * SNOW_GLYPHS.length)],
    alpha: 0.45 + Math.random() * 0.5,
  });

  const glyphAt = (i, x, y, glyph, color, alpha = 1, g = ctx) => {
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.fillText(glyph, x * cellW + cellW / 2, y * cellH + cellH / 2);
  };
  // Tinte suave del color de la celda detrás del glifo: da cuerpo a la imagen.
  const tintAt = (i, g = ctx) => {
    g.globalAlpha = TINT;
    g.fillStyle = colorOf(i);
    g.fillRect(Math.floor((i % cols) * cellW), Math.floor(Math.floor(i / cols) * cellH), Math.ceil(cellW), Math.ceil(cellH));
  };
  const setText = (g) => {
    g.font = font;
    g.textAlign = "center";
    g.textBaseline = "middle";
  };

  // Capa fija (vidrio, tintes y glifos que no se animan), pintada una vez por tamaño.
  const baseLayer = document.createElement("canvas");
  const paintBaseLayer = () => {
    baseLayer.width = canvas.width;
    baseLayer.height = canvas.height;
    const g = baseLayer.getContext("2d");
    g.fillStyle = GLASS_COLOR;
    g.fillRect(0, 0, baseLayer.width, baseLayer.height);
    setText(g);
    for (let i = 0; i < total; i++) {
      tintAt(i, g);
      if (kinds[i] === KIND.base) glyphAt(i, i % cols, Math.floor(i / cols), chars[i], colorOf(i), 1, g);
    }
  };

  const beginFrame = () => {
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.fillStyle = GLASS_COLOR;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setText(ctx);
  };

  const drawStatic = () => {
    if (!baseLayer.width) return;
    ctx.drawImage(baseLayer, 0, 0);
    setText(ctx);
    for (const i of special) glyphAt(i, i % cols, Math.floor(i / cols), chars[i], colorOf(i));
  };

  const drawFrame = (elapsed) => {
    if (!baseLayer.width) return;
    const t = elapsed / 1000;
    if (elapsed >= REVEAL_END) {
      ctx.globalAlpha = 1;
      ctx.drawImage(baseLayer, 0, 0);
      setText(ctx);
    } else {
      beginFrame();
      const step = Math.floor(elapsed / (1000 / FPS));
      for (let i = 0; i < total; i++) {
        const until = revealAt[i] - elapsed;
        if (until > DECODE_MS) continue; // aún no llega el barrido
        const x = i % cols;
        const y = Math.floor(i / cols);
        if (until > 0) {
          // Decodificando: glifo aleatorio que se va asentando.
          const noise = NOISE_GLYPHS[(step * 7 + i * 13) % NOISE_GLYPHS.length];
          glyphAt(i, x, y, noise, i % 3 ? "#7fe0a8" : "#ffd98a", 0.35 + (1 - until / DECODE_MS) * 0.5);
        } else if (kinds[i] === KIND.base) {
          tintAt(i);
          glyphAt(i, x, y, chars[i], colorOf(i));
        }
      }
    }

    for (const i of special) {
      if (revealAt[i] > elapsed) continue;
      const x = i % cols;
      const y = Math.floor(i / cols);
      if (elapsed < REVEAL_END) tintAt(i);
      if (kinds[i] === KIND.light) {
        const wave = Math.sin(t * 2.6 + phase[i]);
        const glyph = LIGHT_GLYPHS[Math.floor((t * 3 + phase[i]) % LIGHT_GLYPHS.length)];
        glyphAt(i, x, y, glyph, wave > 0.55 ? "#fff6d8" : colorOf(i), 0.55 + 0.45 * (wave * 0.5 + 0.5));
      } else if (kinds[i] === KIND.fire) {
        const flicker = Math.random();
        const glyph = FIRE_GLYPHS[Math.floor(Math.random() * FIRE_GLYPHS.length)];
        glyphAt(i, x, y, glyph, flicker > 0.6 ? "#ffd36b" : flicker > 0.25 ? "#ff8a3d" : "#e2462f", 0.7 + flicker * 0.3);
      }
    }

    // Estrella de la punta: glifo que cambia, halo y pulso.
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
    for (const i of special) {
      if (kinds[i] !== KIND.star || revealAt[i] > elapsed) continue;
      ctx.shadowColor = "#ffd75e";
      ctx.shadowBlur = (8 + pulse * 18) * dpr;
      glyphAt(i, i % cols, Math.floor(i / cols), STAR_GLYPHS[Math.floor(t * 4) % STAR_GLYPHS.length], pulse > 0.5 ? "#fff3b0" : "#ffd75e");
    }
    ctx.shadowBlur = 0;

    // Nieve por delante del vidrio, solo cuando la escena ya apareció en esa fila.
    for (const flake of flakes) {
      flake.y += flake.speed;
      flake.x += flake.drift + Math.sin(t + flake.y * 0.3) * 0.02;
      if (flake.y > rows + 1) Object.assign(flake, newFlake());
      if (flake.y < 0 || (flake.y / rows) * SWEEP_MS > elapsed) continue;
      glyphAt(-1, flake.x, flake.y, flake.glyph, "#ffffff", flake.alpha);
    }
    drawMessage(elapsed);
    ctx.globalAlpha = 1;
  };

  // ---------- Mensaje escondido: los caracteres se reacomodan para escribir un texto ----------
  let message = null; // { mask, start }
  const MESSAGE_MS = 5200;
  const messageMask = (lines) => {
    const probe = document.createElement("canvas");
    probe.width = cols;
    probe.height = rows;
    const g = probe.getContext("2d", { willReadFrequently: true });
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const lineHeight = rows / (lines.length + 1);
    lines.forEach((line, index) => {
      // Cada píxel de la máscara es una celda, y las celdas son ~1.9 veces más altas que
      // anchas: se aplasta el texto en vertical para que en pantalla tenga su forma normal.
      const size = (lineHeight * 0.85 * CHAR_STRETCH) / 0.72;
      g.font = `900 ${size}px "Arial Black", Arial, sans-serif`;
      const fit = Math.min(1, (cols * 0.94) / g.measureText(line).width);
      g.save();
      g.translate(cols / 2, lineHeight * (index + 1));
      g.scale(fit, fit / CHAR_STRETCH);
      g.fillText(line, 0, 0);
      g.restore();
    });
    const pixels = g.getImageData(0, 0, cols, rows).data;
    const mask = new Uint8Array(total);
    for (let i = 0; i < total; i++) mask[i] = pixels[i * 4 + 3] > 60 ? 1 : 0;
    return mask;
  };
  function drawMessage(now) {
    if (!message) return;
    const age = now - message.start;
    if (age > MESSAGE_MS) {
      message = null;
      return;
    }
    const fade = Math.min(1, age / 400, (MESSAGE_MS - age) / 500);
    ctx.globalAlpha = 0.86 * fade;
    ctx.fillStyle = GLASS_COLOR;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const t = now / 1000;
    for (let i = 0; i < total; i++) {
      if (!message.mask[i]) continue;
      const x = i % cols;
      const y = Math.floor(i / cols);
      const settle = Math.min(1, Math.max(0, (age - x * 9) / 380));
      const glyph = settle < 1
        ? NOISE_GLYPHS[(Math.floor(age / 60) + i * 7) % NOISE_GLYPHS.length]
        : MESSAGE_GLYPHS[(i + Math.floor(t * 3)) % MESSAGE_GLYPHS.length];
      const shine = 0.5 + 0.5 * Math.sin(t * 4 - x * 0.25);
      glyphAt(i, x, y, glyph, shine > 0.7 ? "#fff6d8" : "#ffd36b", fade * (0.65 + 0.35 * settle));
    }
  }
  const api = {
    showMessage(lines) {
      message = { mask: messageMask(Array.isArray(lines) ? lines : [lines]), start: reducedMotion ? 600 : elapsed };
      if (reducedMotion) {
        drawStatic();
        drawMessage(600 + 1000);
        window.setTimeout(() => { message = null; drawStatic(); }, 4200);
      }
    },
  };

  // Bucle limitado a FPS y pausado fuera de pantalla o con la pestaña oculta.
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (now - last < 1000 / FPS) return;
    elapsed += Math.min(now - last, 120);
    last = now;
    drawFrame(elapsed);
  };
  const update = () => {
    const shouldRun = visible && !document.hidden && !reducedMotion;
    if (shouldRun && !running) {
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    } else if (!shouldRun && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  };

  new ResizeObserver(resize).observe(frame);
  resize();
  if (reducedMotion) return api; // resize() ya dibuja la imagen quieta
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }, { threshold: 0.15 }).observe(frame);
  document.addEventListener("visibilitychange", update);
  return api;
}
