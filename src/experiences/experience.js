import { celebrations, getDateStatus, isDeveloperPreview } from "../special-dates.js";
import { icon, mountIcons } from "../shared/icons.js";
import {
  birthdayBunting,
  birthdayFloaters,
  birthdayTable,
  birthdayWall,
  cakeSVG,
  envelopeParts,
  paperHeart,
  valentineFloaters,
  valentineGarland,
  valentineGround,
} from "./experience-art.js";

const NOTE = "Este pequeño momento fue preparado con cariño, solo para ti.";
// Paleta del sistema compartido para cada celebración que usa esta plantilla.
const TALES = { "san-valentin": "san-valentin", cumpleanos: "cumpleanos", "flores-amarillas": "flores", navidad: "navidad", "ano-nuevo": "ano-nuevo" };

const id = new URLSearchParams(location.search).get("celebration");
const celebration = celebrations.find((item) => item.id === id);
if (!celebration || (!getDateStatus(celebration).unlocked && !isDeveloperPreview())) {
  location.replace("/");
} else {
  start(celebration);
}

function start(item) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isBirthday = item.id === "cumpleanos";
  document.title = `${item.title} · Un pequeño universo`;
  document.body.dataset.tale = TALES[item.id] || "san-valentin";
  document.body.classList.add(isBirthday ? "xp-page--birthday" : "xp-page--letter");

  const [day, ...rest] = item.date.split(" ");
  const month = rest[rest.length - 1] || "";
  const stamp = document.querySelector("#experience-date");
  stamp.innerHTML = `<b>${day}</b>${month}`;
  stamp.setAttribute("aria-label", item.date);
  document.querySelector("#experience-title").textContent = item.title;
  document.querySelector("#experience-description").textContent = item.description;
  document.querySelector("#xp-kicker").innerHTML = `${icon(isBirthday ? "cake" : "heart")} Un capítulo para ti`;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (isBirthday) meta.content = "#fff4df";

  mountIcons();
  const fx = createEffects(document.querySelector("#xp-fx"), reducedMotion);
  if (isBirthday) setupBirthday(fx, reducedMotion);
  else setupLetter(fx);
  document.body.hidden = false;
}

function paintBackdrop({ wall = "", garland, floaters, ground }) {
  document.querySelector("#xp-wall").innerHTML = wall;
  document.querySelector("#xp-garland").innerHTML = garland;
  document.querySelector("#xp-ground").innerHTML = ground;
  document.querySelector("#xp-floaters").innerHTML = floaters
    .map(
      (floater, index) =>
        `<span class="xp-floater${floater.bob ? " xp-floater--bob" : ""}${floater.wide ? " xp-floater--wide" : ""}" style="left:${floater.x}%;top:${floater.y}%;width:${floater.w}px;--tilt:${floater.r}deg;--d:${index * -1.3}s">${floater.art}</span>`,
    )
    .join("");
}

/* ---------------- San Valentín: abrir el sobre ---------------- */
function setupLetter(fx) {
  paintBackdrop({ garland: valentineGarland(), floaters: valentineFloaters(), ground: valentineGround() });
  document.querySelector("#xp-prompt").textContent = "Hay una carta esperando dentro del sobre.";
  const parts = envelopeParts();
  const stage = document.querySelector("#xp-stage");
  stage.innerHTML = `
    <div class="xp-envelope-scene">
      <figure class="sb-polaroid sb-tape xp-polaroid">
        <img src="assets/image copy 10.png" alt="Los dos ositos se regalan flores amarillas" width="736" height="736" />
        <figcaption>con flores, como siempre</figcaption>
      </figure>
      <div class="xp-env" id="xp-env">
        <div class="xp-env-back">${parts.back}</div>
        <article class="xp-letter" id="xp-letter" aria-hidden="true">
          <p class="sb-hand xp-letter-hello">Para ti,</p>
          <p class="xp-letter-note">${NOTE}</p>
          <span class="xp-letter-heart">${icon("heart")}</span>
        </article>
        <div class="xp-env-front">${parts.front}</div>
        <div class="xp-env-flap">${parts.flap}<span class="xp-env-seal">${parts.seal}</span></div>
        <button class="xp-env-hit" id="xp-env-hit" type="button" aria-controls="xp-letter" aria-expanded="false"><span class="sb-visually-hidden">Abrir el sobre</span></button>
      </div>
    </div>
    <p class="sb-visually-hidden" id="xp-live" aria-live="polite"></p>`;

  const envelope = document.querySelector("#xp-env");
  const letter = document.querySelector("#xp-letter");
  const hit = document.querySelector("#xp-env-hit");
  const action = document.querySelector("#xp-action");
  const live = document.querySelector("#xp-live");
  let open = false;
  let timers = [];

  const label = () => {
    action.innerHTML = open ? `${icon("envelope")} Guardar la carta` : `${icon("envelope")} Abrir el sobre`;
    hit.setAttribute("aria-expanded", String(open));
    action.setAttribute("aria-expanded", String(open));
    hit.querySelector("span").textContent = open ? "Guardar la carta en el sobre" : "Abrir el sobre";
    letter.setAttribute("aria-hidden", String(!open));
  };
  action.setAttribute("aria-controls", "xp-letter");

  // Abrir: solapa → la carta sube → la carta pasa al frente. Cerrar: en orden inverso.
  const toggle = () => {
    timers.forEach(clearTimeout);
    open = !open;
    label();
    if (open) {
      envelope.classList.add("is-open");
      timers = [
        setTimeout(() => envelope.classList.add("is-out"), 380),
        setTimeout(() => {
          envelope.classList.add("is-front");
          const box = envelope.getBoundingClientRect();
          fx.hearts(box.left + box.width / 2, box.top + box.height * 0.3);
        }, 1000),
      ];
      live.textContent = `Carta abierta. Para ti: ${NOTE}`;
    } else {
      envelope.classList.remove("is-front");
      timers = [setTimeout(() => envelope.classList.remove("is-out"), 450), setTimeout(() => envelope.classList.remove("is-open"), 950)];
      live.textContent = "La carta volvió a su sobre.";
    }
  };
  label();
  hit.addEventListener("click", toggle);
  action.addEventListener("click", toggle);
  letter.addEventListener("click", () => open && toggle());
}

/* ---------------- Cumpleaños: soplar las velas ---------------- */
function setupBirthday(fx, reducedMotion) {
  paintBackdrop({ wall: birthdayWall(), garland: birthdayBunting(), floaters: birthdayFloaters(), ground: birthdayTable() });
  document.querySelector("#xp-prompt").textContent = "Las velas ya están encendidas. Sopla cuando quieras.";
  const stage = document.querySelector("#xp-stage");
  stage.innerHTML = `
    <div class="xp-cake-scene">
      <figure class="sb-polaroid sb-tape xp-polaroid">
        <img src="assets/image copy 13.png" alt="Los ositos, disfrazados, celebran en casa con banderines" width="537" height="571" />
        <figcaption>¡a celebrar!</figcaption>
      </figure>
      <div class="xp-cake" id="xp-cake">${cakeSVG(5)}</div>
      <div class="sb-card xp-wish-card" id="xp-wish-card" hidden>
        <p class="sb-hand xp-wish-title">¡Pide un deseo!</p>
        <p class="xp-wish-note">${NOTE}</p>
      </div>
    </div>
    <p class="sb-visually-hidden" id="xp-live" aria-live="polite"></p>`;

  const cake = document.querySelector("#xp-cake");
  const candles = [...cake.querySelectorAll(".xp-candle")];
  const card = document.querySelector("#xp-wish-card");
  const action = document.querySelector("#xp-action");
  const live = document.querySelector("#xp-live");
  let celebrated = false;

  const setAction = () => {
    action.innerHTML = celebrated ? `${icon("candle")} Encender otra vez` : `${icon("candle")} Soplar las velas`;
  };

  const remaining = () => candles.filter((candle) => !candle.classList.contains("is-out")).length;

  const blowOut = (candle) => {
    if (candle.classList.contains("is-out")) return;
    candle.classList.add("is-out");
    candle.setAttribute("aria-pressed", "true");
    candle.setAttribute("aria-label", `Vela ${Number(candle.dataset.candle) + 1} apagada`);
    const left = remaining();
    live.textContent = left ? `Quedan ${left} velas encendidas.` : "";
    if (!left) celebrate();
  };

  const celebrate = () => {
    celebrated = true;
    setAction();
    card.hidden = false;
    cake.classList.add("is-done");
    live.textContent = `¡Pide un deseo! ${NOTE}`;
    fx.confetti();
  };

  const relight = () => {
    celebrated = false;
    card.hidden = true;
    cake.classList.remove("is-done");
    candles.forEach((candle, index) => {
      candle.classList.remove("is-out");
      candle.setAttribute("aria-pressed", "false");
      candle.setAttribute("aria-label", `Soplar la vela ${index + 1}`);
    });
    live.textContent = "Las velas están encendidas otra vez.";
    setAction();
  };

  // Un soplido: las llamas se inclinan y se apagan una tras otra.
  const blowAll = () => {
    cake.classList.add("is-blowing");
    const lit = candles.filter((candle) => !candle.classList.contains("is-out"));
    lit.forEach((candle, index) => setTimeout(() => blowOut(candle), reducedMotion ? 0 : 260 + index * 140));
    setTimeout(() => cake.classList.remove("is-blowing"), reducedMotion ? 0 : 900);
  };

  candles.forEach((candle) => {
    candle.addEventListener("click", () => blowOut(candle));
    candle.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        blowOut(candle);
      }
    });
  });
  action.addEventListener("click", () => (celebrated ? relight() : blowAll()));
  setAction();
}

/* ---------------- Efectos: corazones y confeti de papel ---------------- */
function createEffects(layer, reducedMotion) {
  const random = (min, max) => min + Math.random() * (max - min);
  const tones = [
    ["#e0506f", "#c43c5b"],
    ["#f19a7d", "#dc7e62"],
    ["#ffc7b6", "#f2a896"],
  ];

  function hearts(x, y) {
    const count = reducedMotion ? 4 : 12;
    for (let i = 0; i < count; i++) {
      const size = random(18, 34);
      const holder = document.createElement("span");
      holder.className = "xp-fx-piece";
      holder.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`;
      holder.innerHTML = `<svg viewBox="-30 -30 60 60">${paperHeart(0, 0, 22, tones[i % tones.length])}</svg>`;
      layer.append(holder);
      const dx = random(-220, 220);
      const dy = random(-260, -90);
      const keyframes = reducedMotion
        ? [{ opacity: 0, transform: `translate(${dx * 0.4}px, ${dy * 0.4}px)` }, { opacity: 1, offset: 0.3 }, { opacity: 0 }]
        : [
            { transform: "translate(0,0) scale(.2) rotate(0deg)", opacity: 1 },
            { transform: `translate(${dx}px, ${dy}px) scale(1) rotate(${random(-30, 30)}deg)`, opacity: 1, offset: 0.55 },
            { transform: `translate(${dx * 1.1}px, ${dy - 60}px) scale(.9) rotate(${random(-40, 40)}deg)`, opacity: 0 },
          ];
      holder.animate(keyframes, { duration: random(1500, 2200), easing: "cubic-bezier(.2,.8,.3,1)", fill: "both" }).onfinish = () => holder.remove();
    }
  }

  function confetti() {
    const colors = ["#ff8a5c", "#58b89a", "#ffd970", "#c9a2f0", "#ff9fb2"];
    const width = window.innerWidth;
    const height = window.innerHeight;
    const count = reducedMotion ? 0 : 90;
    for (let i = 0; i < count; i++) {
      const piece = document.createElement("span");
      const kind = i % 4;
      piece.className = `xp-fx-piece xp-confetti xp-confetti--${kind}`;
      piece.style.left = `${random(0, width)}px`;
      piece.style.top = "-30px";
      piece.style.setProperty("--c", colors[i % colors.length]);
      if (kind === 3) piece.innerHTML = `<svg viewBox="0 0 24 10"><path d="M2 6q5-7 10 0t10 0" fill="none" stroke="${colors[i % colors.length]}" stroke-width="3" stroke-linecap="round"/></svg>`;
      layer.append(piece);
      const fall = height + 60;
      const sway = random(-80, 80);
      const spin = random(240, 720) * (Math.random() < 0.5 ? -1 : 1);
      piece.animate(
        [
          { transform: "translate(0,0) rotate(0deg) rotateX(0deg)" },
          { transform: `translate(${sway}px, ${fall * 0.5}px) rotate(${spin / 2}deg) rotateX(180deg)`, offset: 0.5 },
          { transform: `translate(${-sway * 0.4}px, ${fall}px) rotate(${spin}deg) rotateX(360deg)` },
        ],
        { duration: random(2600, 4200), delay: random(0, 700), easing: "cubic-bezier(.3,.1,.6,1)", fill: "both" },
      ).onfinish = () => piece.remove();
    }
  }

  return { hearts, confetti };
}
