// Sorpresas a ras de página: la pingüinita patinadora, la tormenta de copos,
// las luces que tocan una canción, el muñeco de nieve, las cinco estrellas
// escondidas y la medianoche de Navidad.
import { sparklePath } from "../christmas-art.js";
import { isDeveloperPreview } from "../special-dates.js";
import { icon } from "../shared/icons.js";
import { NOTES, createLayer, onRepeatedTaps } from "./core.js";

const GOLD = "#ffd979";
const sparkle = (size, fill = GOLD, points = 4) =>
  `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true"><path d="${sparklePath(20, 20, 19, points, 0.2)}" fill="${fill}"/></svg>`;

export function mountGround({ book, bears, chimes, confetti, keepsake, reducedMotion }) {
  const layer = createLayer("egg-ground");

  // ---------- La pingüinita patinadora ----------
  // La osita, vestida de pingüinita, cruza patinando en 3D.
  let penguinBusy = false;
  const waveChime = () => chimes.play([[NOTES.G4, 0], [NOTES.E4 * 2, 0.15], [NOTES.C5, 0.3]], { volume: 0.1 });
  const skatePenguin = async () => {
    if (penguinBusy) return;
    penguinBusy = true;
    book.discover("pinguino");
    await bears.skate({ onWave: waveChime });
    penguinBusy = false;
  };
  for (const selector of ["#letter-signoff", "#closing-signature"]) {
    const signature = document.querySelector(selector);
    if (!signature) continue;
    signature.classList.add("egg-touchable");
    signature.addEventListener("click", skatePenguin);
  }

  // ---------- Tormenta de copos ----------
  let blizzardOn = false;
  const blizzard = () => {
    if (blizzardOn) return;
    blizzardOn = true;
    const flakeCount = reducedMotion ? 0 : window.innerWidth < 600 ? 70 : 140;
    for (let index = 0; index < flakeCount; index += 1) {
      const flake = document.createElement("span");
      flake.className = "egg-flake";
      flake.innerHTML = icon("snowflake");
      const size = 10 + Math.random() * 22;
      flake.style.cssText = `left:${Math.random() * 120 - 10}vw;width:${size}px;height:${size}px;opacity:${0.5 + Math.random() * 0.5}`;
      layer.append(flake);
      flake.animate([
        { transform: "translate(0, -40px) rotate(0deg)" },
        { transform: `translate(${-120 - Math.random() * 200}px, ${window.innerHeight + 60}px) rotate(${Math.random() * 540}deg)` },
      ], { duration: 2200 + Math.random() * 2600, delay: Math.random() * 5200, easing: "linear", fill: "backwards" }).onfinish = () => flake.remove();
    }
    const bank = document.createElement("div");
    bank.className = "egg-snowbank";
    bank.innerHTML = `<svg viewBox="0 0 1440 140" preserveAspectRatio="none" aria-hidden="true"><path d="M0 70C120 30 220 90 360 60s260-40 380 0 240 50 360 10 220-20 340 20V140H0Z" fill="#f3f6fb"/><path d="M0 100C160 70 300 120 480 96s300-30 460 0 300 20 500-10V140H0Z" fill="#dbe5f1"/></svg>`;
    layer.append(bank);
    bank.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)", offset: 0.25 }, { transform: "translateY(0)", offset: 0.8 }, { transform: "translateY(100%)" }], { duration: 15000, easing: "ease-in-out" }).onfinish = () => {
      bank.remove();
      blizzardOn = false;
    };
    book.say("¡Tormenta de copos!", "Ahora sí es oficialmente invierno. Abrígate bonito.", { iconName: "snowflake" });
    book.discover("tormenta");
  };
  const snowToggle = document.querySelector("#snow-toggle");
  if (snowToggle) {
    onRepeatedTaps(snowToggle, 5, 3200, () => {
      blizzard();
      // Tras tantos toques la nieve normal podría quedar en pausa: se reanuda cuando
      // el botón ya procesó este último toque.
      window.setTimeout(() => {
        if (snowToggle.getAttribute("aria-pressed") === "true") snowToggle.click();
      }, 0);
    });
  }

  // ---------- Las luces que cantan ----------
  const SCALE = [NOTES.C4, NOTES.D4, NOTES.E4, NOTES.F4, NOTES.G4, NOTES.A4, NOTES.B4, NOTES.C5];
  const NOTE_INDEX = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6, H: 7 };
  // Estribillo de "Jingle Bells" (James Lord Pierpont, 1857; dominio público). Letra = nota, número = tiempos.
  const CHORUS = "E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2 E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 G1 G1 F1 D1 C4";
  const OPENING = [2, 2, 2, 2, 2, 2, 2, 4, 0, 1, 2]; // mi mi mi, mi mi mi, mi sol do re mi
  const lights = document.createElement("div");
  lights.className = "egg-lights";
  lights.setAttribute("role", "group");
  lights.setAttribute("aria-label", "Una guirnalda de luces que suenan");
  const bulbColors = ["#e2574c", "#ffd56b", "#8fd0b0", "#fff1c4", "#e98fb0", "#7ec8ff", "#ffb86b", "#c79bff"];
  const names = ["do", "re", "mi", "fa", "sol", "la", "si", "do alto"];
  lights.innerHTML = `<svg class="egg-lights-wire" viewBox="0 0 800 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8Q100 46 200 12T400 12T600 12T800 8" fill="none" stroke="#1d4a3a" stroke-width="3"/></svg>`;
  const bulbs = SCALE.map((_, index) => {
    const bulb = document.createElement("button");
    bulb.type = "button";
    bulb.className = "egg-bulb";
    bulb.style.setProperty("--bulb", bulbColors[index]);
    bulb.style.setProperty("--drop", `${[22, 30, 18, 8, 16, 28, 20, 8][index]}px`);
    bulb.setAttribute("aria-label", `Luz ${index + 1}: ${names[index]}`);
    bulb.innerHTML = `<svg viewBox="0 0 24 40" aria-hidden="true"><rect x="8" y="0" width="8" height="8" rx="2" fill="#4b5563"/><path d="M12 7C5 12 4 22 6 28c1.4 4 4 7 6 7s4.6-3 6-7c2-6 1-16-6-21Z" class="egg-bulb-glass"/><path d="M9 14c-1.6 3-2 7-1.4 10" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
    lights.append(bulb);
    return bulb;
  });
  const flash = (index, ms = 360) => {
    const bulb = bulbs[index];
    bulb.classList.remove("is-lit");
    void bulb.offsetWidth;
    bulb.classList.add("is-lit");
    window.setTimeout(() => bulb.classList.remove("is-lit"), ms);
  };
  let played = [];
  let hinted = false;
  let concert = false;
  const playChorus = () => {
    concert = true;
    const beat = 0.27;
    let time = 0.4;
    for (const token of CHORUS.split(" ")) {
      const index = NOTE_INDEX[token[0]];
      const length = Number(token.slice(1)) * beat;
      chimes.bell(SCALE[index], time, { volume: 0.14, length: Math.max(0.5, length * 1.6) });
      window.setTimeout(() => flash(index, Math.max(180, length * 900)), time * 1000);
      time += length;
    }
    window.setTimeout(() => {
      concert = false;
      lights.classList.remove("is-concert");
      const bounds = lights.getBoundingClientRect();
      confetti(bounds.left + bounds.width / 2, bounds.top + 30, 46);
    }, time * 1000);
    lights.classList.add("is-concert");
    book.say("¡Jingle Bells!", "Las luces te reconocieron la canción y quisieron terminarla contigo.", { iconName: "music-on" });
    book.discover("luces");
  };
  bulbs.forEach((bulb, index) => bulb.addEventListener("click", () => {
    if (concert) return;
    chimes.bell(SCALE[index], 0, { volume: 0.16 });
    flash(index);
    played = [...played, index].slice(-OPENING.length);
    if (!hinted) {
      hinted = true;
      book.say("Las luces suenan", "¿Te sabes alguna canción navideña? Prueba con la más famosa de todas.", { iconName: "music-on" });
    }
    if (played.join() === OPENING.join()) {
      played = [];
      window.setTimeout(playChorus, 300);
    }
  }));
  document.querySelector("#winter-moment")?.prepend(lights);

  // ---------- Muñeco de nieve ----------
  const closing = document.querySelector(".closing-note");
  if (closing) {
    const snowman = document.createElement("button");
    snowman.type = "button";
    snowman.className = "egg-snowman";
    snowman.dataset.stage = "0";
    snowman.setAttribute("aria-label", "Un montoncito de nieve sin usar");
    snowman.innerHTML = `${snowmanSVG()}<p class="egg-snowman-bubble sb-hand" aria-hidden="true">¡Hola! Me hiciste con mucho cariño.</p>`;
    closing.append(snowman);
    const labels = ["Un montoncito de nieve sin usar", "Una bola de nieve", "Un muñeco de nieve a medias", "Un muñeco de nieve terminado"];
    snowman.addEventListener("click", () => {
      const stage = Math.min(3, Number(snowman.dataset.stage) + 1);
      snowman.dataset.stage = String(stage);
      snowman.setAttribute("aria-label", labels[stage]);
      chimes.bell([NOTES.C4, NOTES.E4, NOTES.G4][stage - 1] ?? NOTES.C5, 0, { volume: 0.12 });
      const bounds = snowman.getBoundingClientRect();
      confetti(bounds.left + bounds.width / 2, bounds.top + bounds.height * 0.4, 10);
      if (stage === 3 && book.discover("muneco") === false) {
        book.say("Un muñeco de nieve", "Sigue aquí, cuidando el final de la página.", { iconName: "snowflake" });
      }
    });
  }

  // ---------- Cinco estrellas escondidas ----------
  const STAR_KEY = "navidad:estrellas:v1";
  const starNotes = [
    "Una estrella por todas las veces que fuiste valiente sin que nadie lo notara.",
    "Una por tu risa, que tiene la costumbre de arreglar días.",
    "Una por lo mucho que te esfuerzas, incluso cuando estás cansada.",
    "Una por tu forma tan bonita de cuidar a los demás.",
    "Y una por ti, simplemente por ser tú.",
  ];
  const hideouts = [
    ["#recuerdos", "6%", "4%"],
    ["#regalos", "94%", "8%"],
    ["#carta", "3%", "92%"],
    ["#winter-moment", "96%", "88%"],
    [".christmas-footer", "50%", "50%"],
  ];
  let stars = new Set();
  try {
    stars = new Set(JSON.parse(localStorage.getItem(STAR_KEY) || "[]"));
  } catch {
    stars = new Set();
  }
  const saveStars = () => {
    try { localStorage.setItem(STAR_KEY, JSON.stringify([...stars])); } catch { /* sin almacenamiento */ }
  };
  hideouts.forEach(([selector, x, y], index) => {
    const host = document.querySelector(selector);
    if (!host || stars.has(index)) return;
    const star = document.createElement("button");
    star.type = "button";
    star.className = "egg-hidden-star";
    star.style.left = x;
    star.style.top = y;
    star.setAttribute("aria-label", "Una estrellita escondida");
    star.innerHTML = sparkle(22, GOLD, 4);
    host.classList.add("egg-host");
    host.append(star);
    star.addEventListener("click", () => {
      stars.add(index);
      saveStars();
      const from = star.getBoundingClientRect();
      const to = book.target();
      star.remove();
      chimes.play([[NOTES.E4 * 2, 0], [NOTES.A4 * 2, 0.1]], { volume: 0.1 });
      if (!reducedMotion) {
        const flyer = document.createElement("span");
        flyer.className = "egg-flyer";
        flyer.innerHTML = sparkle(26, GOLD, 8);
        layer.append(flyer);
        flyer.animate([
          { transform: `translate(${from.left}px, ${from.top}px) scale(1)` },
          { transform: `translate(${(from.left + to.x) / 2}px, ${Math.min(from.top, to.y) - 120}px) scale(1.6)`, offset: 0.5 },
          { transform: `translate(${to.x - 13}px, ${to.y - 13}px) scale(.4)` },
        ], { duration: 1100, easing: "cubic-bezier(.5,0,.3,1)" }).onfinish = () => flyer.remove();
      }
      book.say(`Estrella ${stars.size} de 5`, starNotes[index], { iconName: "star" });
      if (stars.size === hideouts.length) window.setTimeout(starFinale, 1600);
    });
  });
  const starFinale = () => {
    keepsake({
      image: "assets/image copy 8.png",
      alt: "Los dos ositos sentados en la rama de un cerezo en flor.",
      caption: "cinco estrellas para ti",
      text: "Encontraste las cinco. Igual que ellas, lo bonito de ti siempre termina dejándose encontrar.",
      constellation: true,
    });
    chimes.play([[NOTES.C5, 0], [NOTES.G4, 0.2], [NOTES.E4 * 2, 0.4], [NOTES.C5 * 2, 0.7]], { volume: 0.12 });
    book.discover("estrellas");
  };

  // ---------- Medianoche de Navidad (hora de Bogotá) ----------
  const bogota = () => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Bogota", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23",
    }).formatToParts(new Date()).map((part) => [part.type, Number(part.value)]));
    return parts;
  };
  const celebrateMidnight = () => {
    let bursts = 0;
    const timer = window.setInterval(() => {
      confetti(window.innerWidth * (0.15 + Math.random() * 0.7), window.innerHeight * (0.25 + Math.random() * 0.4), 40);
      if (++bursts >= 9) window.clearInterval(timer);
    }, 450);
    chimes.play([[NOTES.C5, 0], [NOTES.C5, 0.6], [NOTES.C5, 1.2], [NOTES.G4, 1.8], [NOTES.C5 * 2, 2.6]], { volume: 0.14, length: 2.4 });
    keepsake({ caption: "Son las 12", text: "Feliz Navidad. Justo ahora, en el primer minuto, alguien te está deseando lo más bonito del mundo.", iconName: "bell" });
    book.discover("medianoche");
  };
  const simulate = isDeveloperPreview() && new URLSearchParams(location.search).has("medianoche");
  const now = bogota();
  const isEve = now.month === 12 && now.day === 24 && now.hour === 23;
  const isMidnight = now.month === 12 && now.day === 25 && now.hour === 0;
  if (isMidnight) {
    const waitForEntry = window.setInterval(() => {
      if (!document.body.classList.contains("is-entered")) return;
      window.clearInterval(waitForEntry);
      celebrateMidnight();
    }, 1000);
  } else if (isEve || simulate) {
    const banner = document.createElement("p");
    banner.className = "egg-midnight sb-hand";
    banner.setAttribute("aria-live", "off");
    document.body.append(banner);
    const target = simulate ? Date.now() + 12000 : Date.now() + ((59 - now.minute) * 60 + (60 - now.second)) * 1000;
    const tick = () => {
      const left = Math.max(0, Math.round((target - Date.now()) / 1000));
      banner.textContent = `Faltan ${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")} para la medianoche de Navidad`;
      if (left > 0) return;
      window.clearInterval(timer);
      banner.textContent = "¡Feliz Navidad!";
      window.setTimeout(() => banner.remove(), 8000);
      celebrateMidnight();
    };
    const timer = window.setInterval(tick, 1000);
    tick();
  }

  return { skatePenguin, blizzard };
}

function snowmanSVG() {
  return `<svg viewBox="0 0 160 210" aria-hidden="true">
    <path class="egg-snow-pile" d="M8 196c10-26 40-34 72-34s62 8 72 34Z" fill="#f3f6fb"/>
    <path class="egg-snow-pile" d="M20 196c8-14 30-20 60-20s52 6 60 20Z" fill="#dbe5f1"/>
    <g class="egg-snow-part" data-part="1">
      <ellipse cx="80" cy="166" rx="46" ry="38" fill="#f3f6fb"/><path d="M42 176c14 18 62 18 76 0" fill="none" stroke="#b4c5dc" stroke-width="4"/>
    </g>
    <g class="egg-snow-part" data-part="2">
      <ellipse cx="80" cy="112" rx="34" ry="30" fill="#f8fbff"/><path d="M52 122c10 12 46 12 56 0" fill="none" stroke="#c9d6e8" stroke-width="3"/>
      <circle cx="80" cy="104" r="3.6" fill="#24324a"/><circle cx="80" cy="118" r="3.6" fill="#24324a"/>
      <path d="M48 104 22 86M26 90l-8-2M26 90l-2-8M112 104l26-18M134 90l8-2M134 90l2-8" stroke="#6b3c27" stroke-width="3.4" stroke-linecap="round"/>
    </g>
    <g class="egg-snow-part" data-part="3">
      <circle cx="80" cy="66" r="25" fill="#fbfdff"/>
      <path d="M58 82c12 6 32 6 44 0l1 8c-14 6-32 6-46 0Z" fill="#c2363f"/><path d="M90 86l6 18-8 2-4-17Z" fill="#a52a33"/>
      <g class="egg-snowman-eyes"><circle cx="71" cy="60" r="3.4" fill="#24324a"/><circle cx="89" cy="60" r="3.4" fill="#24324a"/></g>
      <path d="M80 66l22 5-22 4Z" fill="#f39a3b"/>
      <path d="M70 76q10 6 20 0" fill="none" stroke="#24324a" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="66" cy="70" rx="5" ry="3" fill="#f4a3a8" opacity=".8"/><ellipse cx="94" cy="70" rx="5" ry="3" fill="#f4a3a8" opacity=".8"/>
      <path d="M58 46h44l-4-30H62Z" fill="#24324a"/><rect x="52" y="42" width="56" height="7" rx="3" fill="#1b2638"/><rect x="62" y="34" width="36" height="6" fill="#c2363f"/>
    </g>
    <g class="egg-snow-hint"><path d="${sparklePath(120, 160, 9, 4, 0.22)}" fill="${GOLD}"/></g>
  </svg>`;
}
