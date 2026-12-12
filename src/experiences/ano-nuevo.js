import { celebrations, getDateStatus, isDeveloperPreview } from "../special-dates.js";
import { mountIcons } from "../shared/icons.js";
import { clockSVG, farTownSVG, garlandSVG, lanternSVG, midTownSVG, moonSVG, nearHillSVG, skySVG, starPath } from "./ano-nuevo-art.js";
import { createSky } from "./ano-nuevo-sky.js";

const occasion = celebrations.find((item) => item.id === "ano-nuevo");
if (getDateStatus(occasion).unlocked || isDeveloperPreview()) {
  document.body.hidden = false;
  startNewYear();
} else {
  location.replace("/");
}

function startNewYear() {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  mountIcons();
  paintScene();
  setupParallax(reducedMotion);

  const sky = createSky(document.querySelector("#ny-fx"), { reducedMotion });
  const clock = setupClock(reducedMotion, () => celebrateMidnight());
  const hero = document.querySelector("#ny-hero");

  function celebrateMidnight() {
    hero.classList.add("is-midnight");
    document.querySelector("#ny-clock-tag").textContent = "¡una página nueva!";
    sky.show(5);
  }

  document.querySelector("#sky-button").addEventListener("click", () => {
    if (clock.isMidnight()) sky.show(4);
    else clock.strikeMidnight();
  });

  hero.addEventListener("pointerdown", (event) => {
    if (event.target.closest("a, button, figure, .ny-clock")) return;
    sky.sparks(event.clientX, event.clientY);
  });

  setupWish(sky, reducedMotion);
}

function paintScene() {
  const layers = {
    "#ny-sky": skySVG(),
    "#ny-moon": moonSVG(),
    "#ny-far": farTownSVG(),
    "#ny-mid": midTownSVG(),
    "#ny-near": nearHillSVG(),
    "#ny-garland": garlandSVG(),
    "#ny-clock": clockSVG(),
  };
  for (const [selector, markup] of Object.entries(layers)) document.querySelector(selector).innerHTML = markup;

  // Cielo más calmado para la sección del deseo: solo estrellas dibujadas.
  let stars = "";
  for (let i = 0; i < 46; i++) {
    const x = (i * 137.5) % 1000;
    const y = ((i * 71.3) % 560) + 10;
    const r = 2 + ((i * 7) % 5);
    stars += `<path class="${i % 4 === 0 ? "ny-twinkle" : ""}" style="--d:${(i % 7) * 0.6}s" fill="${i % 3 ? "#fff3d6" : "#f3d79b"}" opacity="${i % 5 === 0 ? 1 : 0.7}" d="${starPath(x, y, r)}"/>`;
  }
  document.querySelector("#ny-wish-sky").innerHTML = `<svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMin slice" focusable="false">${stars}</svg>`;
}

// Parallax suave: el puntero desplaza las capas según su profundidad y el scroll las separa.
function setupParallax(reducedMotion) {
  if (reducedMotion) return;
  const scene = document.querySelector(".ny-scene");
  let frame = 0;
  let pointerX = 0;
  let pointerY = 0;
  const update = () => {
    frame = 0;
    scene.style.setProperty("--px", pointerX.toFixed(3));
    scene.style.setProperty("--py", pointerY.toFixed(3));
    scene.style.setProperty("--sy", Math.min(window.scrollY, 900).toFixed(0));
  };
  const request = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      pointerX = event.clientX / window.innerWidth - 0.5;
      pointerY = event.clientY / window.innerHeight - 0.5;
      request();
    },
    { passive: true },
  );
  window.addEventListener("scroll", request, { passive: true });
}

// El reloj empieza a las 11:59:40; al llegar a las 12 (o al pulsar el botón) suena.
function setupClock(reducedMotion, onMidnight) {
  const hands = Object.fromEntries([...document.querySelectorAll("#ny-clock .ny-hand")].map((hand) => [hand.dataset.hand, hand]));
  const clockElement = document.querySelector("#ny-clock");
  let seconds = 40;
  let midnight = false;
  let timer = 0;

  const angles = () => {
    const total = 11 * 3600 + 59 * 60 + seconds;
    return {
      hour: ((total / 3600) % 12) * 30,
      minute: ((total / 60) % 60) * 6,
      second: (total % 60) * 6,
    };
  };
  const draw = ({ hour, minute, second }) => {
    hands.hour.setAttribute("transform", `translate(160 200) rotate(${hour.toFixed(2)})`);
    hands.minute.setAttribute("transform", `translate(160 200) rotate(${minute.toFixed(2)})`);
    hands.second.setAttribute("transform", `translate(160 200) rotate(${second.toFixed(2)})`);
  };
  const ring = () => {
    midnight = true;
    clockElement.setAttribute("aria-label", "Reloj marcando las doce en punto");
    clockElement.classList.remove("is-ringing");
    void clockElement.offsetWidth;
    clockElement.classList.add("is-ringing");
    onMidnight();
  };
  const tick = () => {
    if (midnight) {
      seconds += 1;
      draw({ hour: 360 + (seconds / 120) * 1, minute: 360 + (seconds / 10) * 1, second: (seconds % 60) * 6 });
      return;
    }
    seconds += 1;
    if (seconds >= 60) {
      seconds = 0;
      draw({ hour: 360, minute: 360, second: 360 });
      ring();
      return;
    }
    draw(angles());
  };

  draw(angles());
  timer = window.setInterval(tick, 1000);

  // Adelanta las agujas hasta las 12 con una animación corta.
  function strikeMidnight() {
    if (midnight) return;
    window.clearInterval(timer);
    const from = angles();
    const to = { hour: 360, minute: 360, second: 360 };
    const duration = reducedMotion ? 0 : 900;
    const start = performance.now();
    const step = (now) => {
      const t = duration ? Math.min(1, (now - start) / duration) : 1;
      const ease = 1 - Math.pow(1 - t, 3);
      draw({
        hour: from.hour + (to.hour - from.hour) * ease,
        minute: from.minute + (to.minute - from.minute) * ease,
        second: from.second + (to.second - from.second) * ease,
      });
      if (t < 1) requestAnimationFrame(step);
      else {
        seconds = 0;
        ring();
        timer = window.setInterval(tick, 1000);
      }
    };
    requestAnimationFrame(step);
  }

  return { strikeMidnight, isMidnight: () => midnight };
}

function setupWish(sky, reducedMotion) {
  const form = document.querySelector("#wish-form");
  const input = document.querySelector("#wish-input");
  const length = document.querySelector("#wish-length");
  const status = document.querySelector("#wish-status");
  const lanterns = document.querySelector("#ny-lanterns");
  const section = document.querySelector("#deseo");

  input.addEventListener("input", () => {
    length.textContent = `${input.value.length} / 150`;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const wish = input.value.trim();
    if (!wish) {
      input.focus();
      status.textContent = "Escribe tu deseo primero; aquí lo esperamos.";
      return;
    }
    status.textContent = `Tu deseo ya va subiendo: “${wish}”`;
    releaseLantern(wish);
    input.value = "";
    length.textContent = "0 / 150";
  });

  // El deseo se escribe letra a letra en una etiqueta y sube colgado de un farolito.
  function releaseLantern(wish) {
    const sectionBox = section.getBoundingClientRect();
    const formBox = form.getBoundingClientRect();
    const lantern = document.createElement("div");
    lantern.className = "ny-lantern";
    lantern.innerHTML = `${lanternSVG()}<p class="ny-lantern-tag"></p>`;
    const tag = lantern.querySelector(".ny-lantern-tag");
    const letters = [...wish];
    const pace = Math.min(45, 1800 / letters.length);
    letters.forEach((letter, index) => {
      const span = document.createElement("span");
      span.textContent = letter;
      span.style.animationDelay = `${(index * pace).toFixed(0)}ms`;
      tag.append(span);
    });
    const left = formBox.left - sectionBox.left + formBox.width / 2;
    const top = Math.max(40, formBox.top - sectionBox.top - 250);
    lantern.style.left = `${left}px`;
    lantern.style.top = `${top}px`;
    lanterns.append(lantern);

    const writing = reducedMotion ? 0 : letters.length * pace + 500;
    const rise = top + 220;
    const sway = Math.random() < 0.5 ? -1 : 1;
    const keyframes = reducedMotion
      ? [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
      : [
          { transform: "translate(-50%, 0) rotate(0deg)", opacity: 1 },
          { transform: "translate(-50%, -30px) rotate(0deg)", opacity: 1, offset: 0.08 },
          { transform: `translate(calc(-50% + ${sway * 40}px), -${rise * 0.35}px) rotate(${sway * 3}deg)`, opacity: 1, offset: 0.4 },
          { transform: `translate(calc(-50% - ${sway * 30}px), -${rise * 0.7}px) rotate(${-sway * 3}deg)`, opacity: 1, offset: 0.72 },
          { transform: `translate(calc(-50% + ${sway * 20}px), -${rise}px) rotate(0deg) scale(.7)`, opacity: 0 },
        ];
    const flight = lantern.animate(keyframes, { duration: reducedMotion ? 6000 : 9000, delay: writing, easing: "ease-in-out", fill: "both" });
    if (!reducedMotion) {
      window.setTimeout(() => {
        const box = lantern.getBoundingClientRect();
        sky.sparks(box.left + box.width / 2, box.top + 40);
      }, writing);
    }
    flight.onfinish = () => lantern.remove();
  }
}
