// Sorpresas del cielo: la luna golosa, la estrella fugaz, la aurora boreal,
// el nombre escrito con estrellas y el trineo que cruza delante de la luna.
import { sparklePath } from "../christmas-art.js";
import { NOTES, createLayer, onLongPress, onRepeatedTaps, textPoints } from "./core.js";

const SKY_VIEW = { width: 1440, height: 900, moon: { x: 1290, y: 150, r: 52 } };
const SKY_COLOR = "#0d1c34";
const GOLD = "#ffd979";

const sparkle = (size, fill = GOLD, points = 4) =>
  `<svg viewBox="0 0 40 40" width="${size}" height="${size}"><path d="${sparklePath(20, 20, 19, points, 0.2)}" fill="${fill}"/></svg>`;

// Posición en pantalla de la luna dibujada en el SVG del cielo (preserveAspectRatio slice).
function moonOnScreen() {
  const sky = document.querySelector(".xmas-backdrop-sky img");
  if (!sky) return null;
  const box = sky.getBoundingClientRect();
  const scale = Math.max(box.width / SKY_VIEW.width, box.height / SKY_VIEW.height);
  const left = box.left + (box.width - SKY_VIEW.width * scale) / 2;
  const top = box.top + (box.height - SKY_VIEW.height * scale) / 2;
  const moon = { x: left + SKY_VIEW.moon.x * scale, y: top + SKY_VIEW.moon.y * scale, r: SKY_VIEW.moon.r * scale };
  moon.visible = moon.x + moon.r < window.innerWidth && moon.x - moon.r > 0 && moon.y + moon.r > 0;
  return moon;
}

// Convierte el icono de un subtítulo en un botón discreto (para móvil y teclado).
function iconTrigger(selector, label) {
  const svg = document.querySelector(selector);
  if (!svg) return null;
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "egg-icon-trigger";
  trigger.setAttribute("aria-label", label);
  svg.replaceWith(trigger);
  trigger.append(svg);
  return trigger;
}

export function mountSky({ book, bears, chimes, confetti, keepsake, reducedMotion }) {
  const layer = createLayer("egg-sky");

  // ---------- La luna golosa ----------
  const moon = document.createElement("button");
  moon.type = "button";
  moon.className = "egg-moon";
  moon.setAttribute("aria-label", "La luna");
  moon.innerHTML = `<svg viewBox="-60 -60 120 120" aria-hidden="true">
      <defs><clipPath id="egg-moon-disc"><circle r="52.4" /></clipPath></defs>
      <g class="egg-moon-face">
        <path class="egg-moon-eye-l" d="M-24 -6q8-9 16 0" />
        <path class="egg-moon-eye-r" d="M8 -6q8-9 16 0" />
        <circle class="egg-moon-wink" cx="16" cy="-8" r="4.2" />
        <ellipse cx="-24" cy="10" rx="8" ry="5" class="egg-moon-blush" /><ellipse cx="24" cy="10" rx="8" ry="5" class="egg-moon-blush" />
        <path class="egg-moon-mouth" d="M-8 14q8 8 16 0" />
      </g>
      <g class="egg-moon-zzz"><text x="34" y="-34">z</text><text x="46" y="-50">z</text><text x="58" y="-64">z</text></g>
      <g class="egg-moon-bite" clip-path="url(#egg-moon-disc)"><circle cx="40" cy="-36" r="27" fill="${SKY_COLOR}" /><circle cx="18" cy="-48" r="9" fill="${SKY_COLOR}" /><circle cx="52" cy="-12" r="10" fill="${SKY_COLOR}" /></g>
    </svg>`;
  layer.append(moon);
  moon.style.pointerEvents = "auto";

  let moonStage = 0;
  let healTimer = 0;
  const crumbs = () => {
    const bounds = moon.getBoundingClientRect();
    for (let index = 0; index < 9; index += 1) {
      const crumb = document.createElement("span");
      crumb.className = "egg-crumb";
      crumb.style.left = `${bounds.left + bounds.width * 0.75}px`;
      crumb.style.top = `${bounds.top + bounds.height * 0.25}px`;
      layer.append(crumb);
      crumb.animate([
        { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
        { transform: `translate(${(Math.random() - 0.3) * 80}px, ${160 + Math.random() * 160}px) rotate(${Math.random() * 360}deg)`, opacity: 0 },
      ], { duration: 1600 + Math.random() * 900, easing: "cubic-bezier(.3,.1,.7,1)" }).onfinish = () => crumb.remove();
    }
  };
  const tickleMoon = () => {
    moonStage = Math.min(3, moonStage + 1);
    moon.dataset.stage = String(moonStage);
    chimes.bell([NOTES.G4, NOTES.C5, NOTES.E4][moonStage - 1] * 2, 0, { volume: 0.1 });
    if (moonStage === 1) book.say("La luna te guiñó un ojo", "Parece que le caes muy bien.", { iconName: "moon" });
    if (moonStage === 2) book.say("Shh…", "La luna dice que hoy se queda despierta cuidando que duermas bonito.", { iconName: "moon" });
    if (moonStage === 3) {
      if (!reducedMotion) crumbs();
      keepsake({
        image: "assets/image copy 11.png",
        alt: "La osita panda come una galleta frente a su computadora mientras el osito café trabaja a su lado.",
        caption: "¿una galletita de luna?",
        text: "Alguien le dio un mordisco a la luna… y por las migas, tiene toda la pinta de haber sido una comelona.",
      });
      book.discover("luna");
      window.clearTimeout(healTimer);
      healTimer = window.setTimeout(() => {
        moonStage = 0;
        moon.dataset.stage = "0";
      }, 16000);
    }
  };
  moon.addEventListener("click", tickleMoon);
  // En móvil la luna queda fuera del encuadre: el icono de luna del subtítulo también le hace cosquillas.
  iconTrigger("#winter-moment .sb-kicker svg", "Hacerle cosquillas a la luna")?.addEventListener("click", tickleMoon);

  const placeMoon = () => {
    const geometry = moonOnScreen();
    const show = geometry?.visible && document.body.classList.contains("is-entered");
    moon.hidden = !show;
    if (!show) return;
    const size = geometry.r * 2.3;
    moon.style.width = `${size}px`;
    moon.style.height = `${size}px`;
    moon.style.transform = `translate(${geometry.x - size / 2}px, ${geometry.y - size / 2}px)`;
  };
  let moonFrame = 0;
  const followMoon = () => {
    placeMoon();
    moonFrame = document.hidden ? 0 : requestAnimationFrame(followMoon);
  };
  followMoon();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !moonFrame) followMoon();
  });

  // ---------- Estrella fugaz ----------
  const wishes = [
    "Que el año que viene te sorprenda con cosas que ni te atreviste a pedir.",
    "Que cada cansancio encuentre su descanso y cada esfuerzo, su recompensa.",
    "Que te rodees de gente que te cuide igual de bonito como tú cuidas.",
    "Que tu risa siga siendo de esas que contagian a todo el que está cerca.",
    "Que nunca te falte un motivo pequeño, tibio y tuyo para sonreír.",
  ];
  let wishIndex = 0;
  const launchShootingStar = () => {
    if (document.hidden || !document.body.classList.contains("is-entered") || document.querySelector("dialog[open]")) return;
    const star = document.createElement("button");
    star.type = "button";
    star.className = "egg-shooting-star";
    star.setAttribute("aria-label", "Atrapar la estrella fugaz");
    star.innerHTML = `<span class="egg-shooting-tail"></span>${sparkle(34, "#fff4c9", 8)}`;
    layer.append(star);
    const width = window.innerWidth;
    const height = window.innerHeight;
    const from = { x: width * (0.55 + Math.random() * 0.4), y: height * (0.12 + Math.random() * 0.12) };
    const to = { x: from.x - width * 0.45, y: from.y + height * 0.32 };
    const angle = Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI;
    star.style.setProperty("--angle", `${angle}deg`);
    const flight = reducedMotion
      ? star.animate([{ transform: `translate(${from.x}px, ${from.y}px)`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { transform: `translate(${from.x}px, ${from.y}px)`, opacity: 0 }], { duration: 5000 })
      : star.animate([
        { transform: `translate(${from.x}px, ${from.y}px)`, opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { opacity: 1, offset: 0.85 },
        { transform: `translate(${to.x}px, ${to.y}px)`, opacity: 0 },
      ], { duration: 2600, easing: "cubic-bezier(.4,.1,.6,1)" });
    flight.onfinish = () => star.remove();
    star.addEventListener("click", (event) => {
      flight.pause();
      star.remove();
      confetti(event.clientX, event.clientY, 34);
      chimes.play([[NOTES.C5, 0], [NOTES.E4 * 2, 0.12], [NOTES.G4 * 2, 0.24], [NOTES.C5 * 2, 0.4]], { volume: 0.12 });
      keepsake({ caption: "La atrapaste", text: `Pediste un deseo a tiempo: ${wishes[wishIndex++ % wishes.length]}`, iconName: "comet" });
      book.discover("fugaz");
    });
  };
  const scheduleShootingStar = (delay) => window.setTimeout(() => {
    launchShootingStar();
    scheduleShootingStar(24000 + Math.random() * 22000);
  }, delay);
  scheduleShootingStar(14000);

  // ---------- Aurora boreal ----------
  const aurora = document.createElement("div");
  aurora.className = "egg-aurora";
  aurora.setAttribute("aria-hidden", "true");
  aurora.innerHTML = ["#6ff2c1", "#7ec8ff", "#c79bff"].map((color, index) => `
    <svg class="egg-aurora-ribbon" style="--i:${index}" viewBox="0 0 1440 400" preserveAspectRatio="none">
      <defs><linearGradient id="egg-aurora-${index}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${color}" stop-opacity="0"/><stop offset=".55" stop-color="${color}" stop-opacity=".55"/><stop offset="1" stop-color="${color}" stop-opacity="0"/>
      </linearGradient></defs>
      <path d="M-40 ${210 + index * 22}C220 ${90 + index * 30} 420 ${300 - index * 20} 720 ${170 + index * 18}S1200 ${60 + index * 40} 1480 ${190 - index * 12}V${330 + index * 10}C1180 ${240 + index * 20} 980 ${360} 720 ${300 + index * 10}S220 ${250 + index * 30} -40 ${340}Z" fill="url(#egg-aurora-${index})"/>
    </svg>`).join("");
  document.querySelector(".xmas-backdrop-sky")?.after(aurora);
  let auroraTimer = 0;
  const showAurora = () => {
    aurora.classList.add("is-on");
    chimes.play([[NOTES.C4, 0], [NOTES.G4, 0.5], [NOTES.E4 * 2, 1], [NOTES.D4 * 2, 1.6], [NOTES.C5, 2.2]], { volume: 0.08, length: 3 });
    book.say("Aurora boreal", "El cielo también quería celebrar contigo.", { iconName: "sparkle" });
    book.discover("aurora");
    window.clearTimeout(auroraTimer);
    auroraTimer = window.setTimeout(() => aurora.classList.remove("is-on"), 26000);
  };
  const stamp = document.querySelector(".hero-stamp");
  if (stamp) onRepeatedTaps(stamp, 3, 2200, showAurora);

  // ---------- Nombre escrito con estrellas ----------
  const writeName = (name = "Zoraya") => {
    const box = Math.min(window.innerWidth * 0.92, 980);
    const points = textPoints(name, { width: Math.round(box), height: 240, step: window.innerWidth < 600 ? 8 : 10, font: "700 190px Georgia, serif" });
    const group = document.createElement("div");
    group.className = "egg-name";
    group.style.width = `${box}px`;
    layer.append(group);
    for (const [index, point] of points.entries()) {
      const star = document.createElement("span");
      star.className = "egg-name-star";
      star.innerHTML = sparkle(index % 7 === 0 ? 13 : 8, index % 5 === 0 ? "#fff6d8" : GOLD);
      star.style.left = `${point.x}px`;
      star.style.top = `${point.y}px`;
      group.append(star);
      const fromX = (Math.random() - 0.5) * window.innerWidth;
      const fromY = (Math.random() - 0.5) * window.innerHeight;
      star.animate(reducedMotion
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [{ transform: `translate(${fromX}px, ${fromY}px) scale(.2)`, opacity: 0 }, { transform: "translate(0,0) scale(1)", opacity: 1 }],
      { duration: 1800 + Math.random() * 900, delay: Math.random() * 300, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
    }
    chimes.play([[NOTES.E4 * 2, 0], [NOTES.G4 * 2, 0.18], [NOTES.C5 * 2, 0.36]], { volume: 0.1 });
    book.say("Tu nombre en las estrellas", "Hay nombres que el cielo se sabe de memoria.", { iconName: "star" });
    book.discover("nombre");
    window.setTimeout(() => {
      group.animate([{ opacity: 1, filter: "blur(0)" }, { opacity: 0, filter: "blur(6px)" }], { duration: 1600, fill: "forwards" }).onfinish = () => group.remove();
    }, 8500);
  };
  const heroTitle = document.querySelector("#christmas-title");
  if (heroTitle) onLongPress(heroTitle, 900, () => writeName());

  // ---------- Trineo delante de la luna ----------
  // El oso conduce el trineo en 3D.
  let sleighBusy = false;
  const flySleigh = async () => {
    if (sleighBusy) return;
    sleighBusy = true;
    const geometry = moonOnScreen();
    const skyY = geometry?.visible ? geometry.y : window.innerHeight * 0.22;
    chimes.sleighBells(3.2);
    await bears.fly({ skyY: Math.max(skyY, 120) });
    // El aviso llega cuando el trineo ya pasó, para no taparlo.
    book.discover("trineo");
    sleighBusy = false;
  };
  const bell = iconTrigger(".closing-card .sb-kicker svg", "Hacer sonar la campana");
  bell?.addEventListener("click", () => {
    bell.classList.remove("is-ringing");
    void bell.offsetWidth;
    bell.classList.add("is-ringing");
    flySleigh();
  });

  return { showAurora, writeName, flySleigh };
}
