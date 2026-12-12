// Núcleo de las sorpresas de Navidad: cuaderno de descubrimientos, avisos,
// progreso guardado en el navegador y un pequeño sintetizador de campanitas.
import { icon } from "../shared/icons.js";

const STORAGE_KEY = "navidad:sorpresas:v1";
const TOAST_MS = 5200;

function readSaved() {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"));
  } catch {
    return new Set(); // almacenamiento bloqueado o dañado: se empieza de cero
  }
}

function save(found) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...found]));
  } catch {
    // Modo privado sin almacenamiento: el progreso dura solo esta visita.
  }
}

// catalog: [{ id, title, hint, story }]
export function createSurpriseBook(catalog, { onComplete } = {}) {
  const found = new Set([...readSaved()].filter((id) => catalog.some((item) => item.id === id)));

  const button = document.createElement("button");
  button.type = "button";
  button.className = "egg-book-button";
  button.innerHTML = `${icon("sparkle")}<span class="egg-book-label">Sorpresas</span><b class="egg-book-count"></b>`;

  const dialog = document.createElement("dialog");
  dialog.className = "egg-book";
  dialog.setAttribute("aria-labelledby", "egg-book-title");
  dialog.innerHTML = `
    <div class="egg-book-page sb-card sb-tape">
      <form method="dialog"><button class="dialog-close" aria-label="Cerrar">${icon("close")}</button></form>
      <p class="sb-kicker">${icon("sparkle-small")} Cuaderno de sorpresas</p>
      <h2 class="sb-display" id="egg-book-title">Cosas escondidas en esta noche</h2>
      <p class="egg-book-intro">Esta página guarda secretos. Cuando encuentres uno, se anota aquí. Las pistas ayudan si te quedas sin ideas.</p>
      <ol class="egg-book-list"></ol>
      <p class="egg-book-final sb-hand" hidden>Las encontraste todas. Gracias por mirar con tanta calma: así se descubren las cosas bonitas.</p>
    </div>`;

  const toast = document.createElement("div");
  toast.className = "egg-toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");

  document.body.append(button, dialog, toast);
  const list = dialog.querySelector(".egg-book-list");

  const render = () => {
    button.querySelector(".egg-book-count").textContent = `${found.size}/${catalog.length}`;
    button.setAttribute("aria-label", `Cuaderno de sorpresas: ${found.size} de ${catalog.length} encontradas`);
    list.innerHTML = "";
    for (const item of catalog) {
      const done = found.has(item.id);
      const entry = document.createElement("li");
      entry.className = done ? "is-found" : "";
      entry.innerHTML = `<span class="egg-book-mark">${icon(done ? "star" : "lock")}</span>
        <div><b></b><p></p></div>`;
      entry.querySelector("b").textContent = done ? item.title : "Todavía escondida";
      entry.querySelector("p").textContent = done ? item.story : `Pista: ${item.hint}`;
      list.append(entry);
    }
    dialog.querySelector(".egg-book-final").hidden = found.size < catalog.length;
  };
  render();

  button.addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  let toastTimer = 0;
  const say = (title, text, { iconName = "sparkle", tone = "" } = {}) => {
    toast.className = `egg-toast is-visible ${tone}`;
    toast.innerHTML = `<span class="egg-toast-icon">${icon(iconName)}</span><div><b></b><p></p></div>`;
    toast.querySelector("b").textContent = title;
    toast.querySelector("p").textContent = text;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), TOAST_MS);
  };

  return {
    say,
    has: (id) => found.has(id),
    discover(id) {
      const item = catalog.find((entry) => entry.id === id);
      if (!item || found.has(id)) return false;
      found.add(id);
      save(found);
      render();
      button.classList.remove("is-bumped");
      void button.offsetWidth; // reinicia la animación de "nuevo"
      button.classList.add("is-bumped");
      say(`Sorpresa ${found.size} de ${catalog.length}: ${item.title}`, item.story, { iconName: "star", tone: "is-discovery" });
      if (found.size === catalog.length) window.setTimeout(() => onComplete?.(), 2400);
      return true;
    },
    // Centro del botón del cuaderno, para que las estrellas encontradas "vuelen" hacia él.
    target() {
      const bounds = button.getBoundingClientRect();
      return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
    },
  };
}

// Campanitas sintetizadas con Web Audio: sin archivos de audio ni derechos de terceros.
export function createChimes() {
  let context = null;
  const ready = () => {
    if (!context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
    }
    if (context.state === "suspended") context.resume();
    return context;
  };
  const bell = (frequency, when = 0, { volume = 0.18, length = 1.6 } = {}) => {
    const audio = ready();
    if (!audio) return;
    const start = audio.currentTime + when;
    const master = audio.createGain();
    master.gain.setValueAtTime(0.0001, start);
    master.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    master.gain.exponentialRampToValueAtTime(0.0001, start + length);
    master.connect(audio.destination);
    // Fundamental y parciales inarmónicos suaves: timbre de glockenspiel.
    for (const [ratio, gain] of [[1, 1], [2.76, 0.32], [5.4, 0.12]]) {
      const oscillator = audio.createOscillator();
      const partial = audio.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency * ratio;
      partial.gain.value = gain;
      oscillator.connect(partial).connect(master);
      oscillator.start(start);
      oscillator.stop(start + length);
    }
  };
  return {
    bell,
    // notes: [[frecuencia, inicio en segundos, duración opcional]]
    play(notes, options) {
      for (const [frequency, when] of notes) bell(frequency, when, options);
    },
    sleighBells(duration = 2.4) {
      for (let time = 0; time < duration; time += 0.11) bell(1900 + Math.random() * 900, time, { volume: 0.05, length: 0.25 });
    },
  };
}

// Do4 a Do5 (escala de Do mayor).
export const NOTES = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25 };

export function prefersReducedMotion() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Capa fija para efectos sobre la página. Solo sus hijos marcados reciben clics.
export function createLayer(className) {
  const layer = document.createElement("div");
  layer.className = `egg-layer ${className}`;
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  return layer;
}

// Varios toques seguidos sobre un mismo elemento (por ejemplo, 5 toques en 3 s).
export function onRepeatedTaps(element, count, windowMs, callback) {
  let taps = [];
  element.addEventListener("click", () => {
    const now = performance.now();
    taps = taps.filter((time) => now - time < windowMs);
    taps.push(now);
    if (taps.length >= count) {
      taps = [];
      callback();
    }
  });
}

// Mantener presionado (ratón, dedo o teclado no aplica).
export function onLongPress(element, ms, callback) {
  let timer = 0;
  const cancel = () => window.clearTimeout(timer);
  element.addEventListener("pointerdown", () => {
    cancel();
    timer = window.setTimeout(callback, ms);
  });
  for (const type of ["pointerup", "pointerleave", "pointercancel"]) element.addEventListener(type, cancel);
}

// Puntos de un texto rasterizado, para formar palabras con estrellas.
export function textPoints(text, { width, height, step = 9, font = "900 160px Georgia, serif" }) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.font = font;
  const measured = ctx.measureText(text).width;
  const scale = Math.min(1, (width * 0.86) / measured);
  ctx.translate(width / 2, height / 2);
  ctx.scale(scale, scale);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.fillText(text, 0, 0);
  const data = ctx.getImageData(0, 0, width, height).data;
  const points = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (data[(y * width + x) * 4 + 3] > 120) points.push({ x, y });
    }
  }
  return points;
}

// Tarjeta de recuerdo que aparece al descubrir algo: polaroid opcional, texto y cierre.
// Con `constellation` dibuja alrededor una constelación que se va uniendo.
export function createKeepsake() {
  const dialog = document.createElement("dialog");
  dialog.className = "egg-keepsake";
  dialog.setAttribute("aria-labelledby", "egg-keepsake-caption");
  document.body.append(dialog);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  return ({ image = "", alt = "", caption, text, iconName = "sparkle", constellation = false }) => {
    dialog.innerHTML = `
      ${constellation ? constellationSVG() : ""}
      <div class="egg-keepsake-card sb-card sb-tape">
        <form method="dialog"><button class="dialog-close" aria-label="Cerrar">${icon("close")}</button></form>
        ${image ? `<figure class="sb-polaroid egg-keepsake-photo" style="--tilt:-3deg"><img alt="" /><figcaption></figcaption></figure>` : `<span class="egg-keepsake-icon">${icon(iconName)}</span>`}
        <h2 class="sb-hand egg-keepsake-title" id="egg-keepsake-caption"></h2>
        <p class="egg-keepsake-text"></p>
      </div>`;
    if (image) {
      const photo = dialog.querySelector("img");
      photo.src = image;
      photo.alt = alt;
      dialog.querySelector("figcaption").textContent = caption;
    }
    dialog.querySelector("h2").textContent = caption;
    dialog.querySelector(".egg-keepsake-text").textContent = text;
    document.querySelector("dialog[open]:not(.egg-keepsake)")?.close();
    if (!dialog.open) dialog.showModal();
  };
}

function constellationSVG() {
  // Cinco estrellas en forma de estrella grande, unidas trazo a trazo.
  const points = [[50, 6], [62, 40], [96, 40], [68, 60], [80, 94], [50, 72], [20, 94], [32, 60], [4, 40], [38, 40]];
  const path = points.map(([x, y], index) => `${index ? "L" : "M"}${x} ${y}`).join("") + "Z";
  const stars = points.filter((_, index) => index % 2 === 0)
    .map(([x, y], index) => `<circle class="egg-constellation-star" style="--i:${index}" cx="${x}" cy="${y}" r="1.8"/>`).join("");
  return `<svg class="egg-constellation" viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="${path}"/>${stars}</svg>`;
}
