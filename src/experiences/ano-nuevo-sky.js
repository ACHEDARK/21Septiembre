// Fuegos artificiales dibujados (rayos con trazo variable, estrellas de 4 y 8 puntas
// y serpentinas) y chispas en forma de estrella al tocar el cielo.
// Cada estallido es un <svg> pequeño posicionado en una capa fija; solo se animan
// transform y opacity con la Web Animations API, y se elimina al terminar.

import { starPath, star8Path } from "./ano-nuevo-art.js";

const PALETTES = [
  ["#f3d79b", "#fff3d6"],
  ["#c5b0ff", "#f3d79b"],
  ["#6fc3c9", "#e9fbff"],
  ["#f29bb5", "#fff3d6"],
  ["#ffb36b", "#f3d79b"],
];
const SVG_NS = "http://www.w3.org/2000/svg";
const f = (value) => Math.round(value * 10) / 10;

function polar(radius, angle) {
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
}

// Rayo en forma de lente: fino en los extremos y ancho cerca del centro.
function rayPath(angle, r0, r1, width) {
  const [x0, y0] = polar(r0, angle);
  const [x1, y1] = polar(r1, angle);
  const [mx, my] = polar(r0 + (r1 - r0) * 0.38, angle);
  const nx = -Math.sin(angle) * width;
  const ny = Math.cos(angle) * width;
  return `M${f(x0)} ${f(y0)}Q${f(mx + nx)} ${f(my + ny)} ${f(x1)} ${f(y1)}Q${f(mx - nx)} ${f(my - ny)} ${f(x0)} ${f(y0)}Z`;
}

// Serpentina rizada que sale del centro.
function streamerPath(angle, length, curl) {
  let path = "M0 0";
  const steps = 14;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const r = length * t;
    const wobble = Math.sin(t * Math.PI * 3) * curl * (1 - t * 0.4);
    const x = Math.cos(angle) * r - Math.sin(angle) * wobble;
    const y = Math.sin(angle) * r + Math.cos(angle) * wobble + t * t * 22;
    path += `L${f(x)} ${f(y)}`;
  }
  return path;
}

function burstMarkup(kind, radius, [main, accent]) {
  let art = "";
  if (kind === "peony" || kind === "streamers") {
    const count = kind === "peony" ? 16 : 10;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (kind === "peony" ? 0 : 0.2);
      const long = i % 2 === 0;
      const r1 = radius * (long ? 1 : 0.72);
      art += `<path fill="${long ? main : accent}" d="${rayPath(angle, radius * 0.16, r1, long ? 7.5 : 4.8)}"/>`;
      if (long) {
        const [sx, sy] = polar(r1 + 10, angle);
        art += `<path fill="${accent}" d="${starPath(sx, sy, 8.5)}"/>`;
      }
    }
    for (let i = 0; i < 8; i++) {
      const [sx, sy] = polar(radius * 0.48, (i / 8) * Math.PI * 2 + 0.39);
      art += `<path fill="#fff3d6" d="${starPath(sx, sy, 3.6)}"/>`;
    }
  }
  if (kind === "ring") {
    const count = 11;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const [sx, sy] = polar(radius * 0.92, angle);
      art += `<path fill="${i % 2 ? main : accent}" d="${star8Path(sx, sy, i % 2 ? 9 : 6.5)}"/>`;
      art += `<path fill="${main}" opacity=".85" d="${rayPath(angle, radius * 0.2, radius * 0.66, 3.6)}"/>`;
    }
  }
  if (kind === "streamers") {
    const colors = [main, accent, "#f29bb5", "#6fc3c9", "#c5b0ff"];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + 0.5;
      art += `<path class="ny-streamer" pathLength="100" d="${streamerPath(angle, radius * 1.05, 9)}" fill="none" stroke="${colors[i % colors.length]}" stroke-width="4" stroke-linecap="round"/>`;
    }
  }
  art += `<path fill="#fff8e6" d="${star8Path(0, 0, radius * 0.2)}"/>`;
  return art;
}

export function createSky(layer, { reducedMotion }) {
  const random = (min, max) => min + Math.random() * (max - min);

  function place(element, x, y, size) {
    element.style.left = `${x - size / 2}px`;
    element.style.top = `${y - size / 2}px`;
    element.style.width = `${size}px`;
    element.style.height = `${size}px`;
    layer.append(element);
  }

  function makeSvg(className, size, markup) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", className);
    svg.setAttribute("viewBox", `${-size / 2} ${-size / 2} ${size} ${size}`);
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = markup;
    return svg;
  }

  function explode(x, y, options = {}) {
    const kinds = ["peony", "ring", "streamers"];
    const kind = options.kind || kinds[Math.floor(Math.random() * kinds.length)];
    const palette = options.palette || PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const radius = options.radius || random(78, 120);
    const size = Math.ceil(radius * 2.7);
    const svg = makeSvg("ny-burst", size, burstMarkup(kind, radius, palette));
    place(svg, x, y, size);
    const spin = random(-14, 14);
    const animation = reducedMotion
      ? svg.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0 }], { duration: 1600, easing: "ease-out" })
      : svg.animate(
          [
            { transform: `scale(.12) rotate(${spin}deg)`, opacity: 1 },
            { transform: "scale(1) rotate(0deg)", opacity: 1, offset: 0.42 },
            { transform: "translateY(26px) scale(1.06) rotate(0deg)", opacity: 0 },
          ],
          { duration: 2100, easing: "cubic-bezier(.12,.75,.3,1)" },
        );
    if (!reducedMotion) {
      for (const streamer of svg.querySelectorAll(".ny-streamer")) {
        streamer.style.strokeDasharray = "100";
        streamer.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 900, easing: "ease-out", fill: "forwards" });
      }
    }
    animation.onfinish = () => svg.remove();
  }

  // Cohete: una estrellita con estela que sube antes de estallar.
  function launch(x, y, options = {}) {
    if (reducedMotion) {
      explode(x, y, options);
      return;
    }
    const startY = Math.min(window.innerHeight, layer.clientHeight || window.innerHeight) * 0.98;
    const rocket = makeSvg("ny-rocket", 60, `<path fill="#f3d79b" opacity=".55" d="M-3 4Q0 40 3 4Z"/><path fill="#fff3d6" d="${starPath(0, 0, 7)}"/>`);
    place(rocket, x, startY, 60);
    const drift = random(-26, 26);
    const animation = rocket.animate(
      [
        { transform: "translate(0,0)", opacity: 0.2 },
        { transform: `translate(${drift}px, ${y - startY}px)`, opacity: 1 },
      ],
      { duration: random(620, 820), easing: "cubic-bezier(.2,.7,.35,1)" },
    );
    animation.onfinish = () => {
      rocket.remove();
      explode(x + drift, y, options);
    };
  }

  function sparks(x, y) {
    const count = reducedMotion ? 3 : 7;
    for (let i = 0; i < count; i++) {
      const star = makeSvg("ny-spark", 24, `<path fill="${PALETTES[i % PALETTES.length][0]}" d="${i % 3 ? starPath(0, 0, 9) : star8Path(0, 0, 10)}"/>`);
      place(star, x, y, 24);
      const angle = (i / count) * Math.PI * 2 + random(-0.3, 0.3);
      const distance = random(26, 58);
      const [dx, dy] = polar(distance, angle);
      const keyframes = reducedMotion
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [
            { transform: "translate(0,0) scale(.3) rotate(0deg)", opacity: 1 },
            { transform: `translate(${f(dx)}px, ${f(dy)}px) scale(1) rotate(${random(-90, 90)}deg)`, opacity: 1, offset: 0.55 },
            { transform: `translate(${f(dx * 1.2)}px, ${f(dy * 1.2 + 16)}px) scale(.5) rotate(${random(-120, 120)}deg)`, opacity: 0 },
          ];
      star.animate(keyframes, { duration: 820, easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = () => star.remove();
    }
  }

  // Una ronda de varios fuegos repartidos por la parte alta del cielo.
  function show(count = 4) {
    const width = window.innerWidth;
    const height = window.innerHeight;
    for (let i = 0; i < count; i++) {
      const x = width * (0.14 + (0.72 * (i + Math.random() * 0.8)) / count);
      const y = height * random(0.14, 0.42);
      window.setTimeout(() => launch(x, y), i * 320 + Math.random() * 160);
    }
  }

  return { launch, explode, sparks, show };
}
