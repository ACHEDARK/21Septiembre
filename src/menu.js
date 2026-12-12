import { createPostcardWorld } from "./menu-world.js";
import { iconFor, sceneSVG, taleFor } from "./menu-art.js";
import { initMenuCover } from "./menu-cover.js";
import { celebrations, getDateStatus, isDeveloperPreview } from "./special-dates.js";
import { icon, mountIcons } from "./shared/icons.js";

const list = document.querySelector("#celebration-list");
const count = document.querySelector("#memory-count");
const cards = new Map();
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const DAY = 86400000;

const monthShort = (month) =>
  new Intl.DateTimeFormat("es", { month: "short" })
    .format(new Date(2026, month - 1, 1))
    .replace(".", "")
    .toUpperCase();

const pad = (value) => String(value).padStart(2, "0");

function splitTime(milliseconds) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor((seconds % 86400) / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
  };
}

function spokenCountdown(milliseconds) {
  const { days, hours, minutes } = splitTime(milliseconds);
  return `Faltan ${days} días, ${hours} horas y ${minutes} minutos`;
}

function seasonalStage(status) {
  if (status.unlocked) return "today";
  const days = Math.ceil(status.remaining / DAY);
  if (days <= 1) return "eve";
  if (days <= 7) return "week";
  if (days <= 30) return "near";
  return "distant";
}

const STAGE_LABELS = { distant: "", near: "A pocos días", week: "Esta semana", eve: "Mañana", today: "Hoy" };

function previewPath(celebration) {
  if (location.hostname !== "localhost" && location.hostname !== "127.0.0.1") return celebration.path;
  const pages = { "flores-amarillas": "/flores-amarillas.html", navidad: "/navidad.html", "ano-nuevo": "/ano-nuevo.html" };
  return pages[celebration.id] || `/experiencia.html?celebration=${encodeURIComponent(celebration.id)}`;
}

/* ---------------- Índice ---------------- */

function entryMarkup(celebration, index) {
  return `
    <span class="entry-chapter" aria-hidden="true"><small>Capítulo</small><b>${ROMAN[index] || index + 1}</b></span>
    <span class="entry-icon" aria-hidden="true">${icon(iconFor(celebration))}</span>
    <div class="entry-main">
      <h4 class="entry-title"><span>${celebration.title}</span><span class="entry-leader" aria-hidden="true"></span></h4>
      <p class="entry-description">${celebration.description}</p>
    </div>
    <span class="entry-stamp" role="img" aria-label="${celebration.date}"><b>${pad(celebration.day)}</b>${monthShort(celebration.month)}</span>
    <div class="entry-state">
      <p class="entry-status"><span class="entry-status-icon"></span><span class="card-status"></span><span class="entry-season"></span></p>
      <p class="entry-countdown"></p>
      <div class="card-entry"></div>
    </div>`;
}

function countdownMarkup(milliseconds) {
  const { days, hours, minutes, seconds } = splitTime(milliseconds);
  return `${icon("hourglass")}<span class="card-countdown"><b>${days}</b>d <b>${pad(hours)}</b>h <b>${pad(minutes)}</b>m <b>${pad(seconds)}</b>s</span>`;
}

function updateAvailability(card, unlocked) {
  const { article, message, statusIcon, entry, timer } = card;
  article.dataset.locked = String(!unlocked);
  const link = (label, href, iconName, extraClass = "") => {
    const anchor = document.createElement("a");
    anchor.className = `card-action ${extraClass}`.trim();
    anchor.href = href;
    anchor.innerHTML = `${label}${icon(iconName)}`;
    return anchor;
  };

  if (unlocked) {
    statusIcon.innerHTML = icon("eye");
    message.textContent = "Disponible hoy";
    timer.replaceChildren();
    timer.hidden = true;
    entry.replaceChildren(link("Abrir recuerdo", card.celebration.path, "arrow-right"));
    return;
  }

  statusIcon.innerHTML = icon("lock");
  timer.hidden = false;
  if (isDeveloperPreview()) {
    message.textContent = "Bloqueado para visitantes";
    entry.replaceChildren(link("Ver vista previa", previewPath(card.celebration), "eye", "preview-action"));
    return;
  }

  message.textContent = "Esperando su momento";
  const locked = document.createElement("span");
  locked.className = "card-locked";
  locked.textContent = "Este pequeño detalle todavía está esperando su momento.";
  entry.replaceChildren(locked);
}

function updateTimer(card, status) {
  if (status.unlocked) return;
  card.timer.innerHTML = countdownMarkup(status.remaining);
  card.timer.setAttribute("aria-label", spokenCountdown(status.remaining));
}

function buildIndex(now) {
  list.replaceChildren(
    ...celebrations.map((celebration, index) => {
      const status = getDateStatus(celebration, now);
      const article = document.createElement("li");
      article.className = "memory-card index-entry";
      article.style.setProperty("--entry-index", index);
      article.dataset.tale = taleFor(celebration);
      article.dataset.tone = celebration.tone;
      article.innerHTML = entryMarkup(celebration, index);
      const card = {
        article,
        celebration,
        message: article.querySelector(".card-status"),
        statusIcon: article.querySelector(".entry-status-icon"),
        season: article.querySelector(".entry-season"),
        timer: article.querySelector(".entry-countdown"),
        entry: article.querySelector(".card-entry"),
      };
      cards.set(celebration.id, card);
      updateAvailability(card, status.unlocked);
      return article;
    }),
  );
}

/* ---------------- La próxima carta ---------------- */

const nextLetter = {
  root: document.querySelector("#next-letter"),
  stamp: document.querySelector("#next-stamp"),
  day: document.querySelector("#next-day"),
  month: document.querySelector("#next-month"),
  title: document.querySelector("#next-title"),
  label: document.querySelector("#next-label"),
  countdown: document.querySelector("#next-countdown"),
  current: "",
};

function updateNextLetter(upcoming) {
  const { celebration, status } = upcoming;
  if (nextLetter.current !== celebration.id) {
    nextLetter.current = celebration.id;
    nextLetter.root.dataset.tale = taleFor(celebration);
    nextLetter.stamp.innerHTML = sceneSVG(celebration, { idPrefix: "stamp-" });
    nextLetter.day.textContent = pad(celebration.day);
    nextLetter.month.textContent = monthShort(celebration.month);
    nextLetter.title.textContent = celebration.title;
  }
  const daysLeft = Math.ceil(status.remaining / DAY);
  nextLetter.label.textContent = status.unlocked
    ? "Ya puedes abrir esta sorpresa"
    : daysLeft <= 1
      ? "Llega mañana"
      : `Faltan ${daysLeft} días para abrirla`;
  const parts = splitTime(status.remaining);
  for (const unit of nextLetter.countdown.querySelectorAll("[data-unit]")) {
    const value = parts[unit.dataset.unit];
    unit.textContent = unit.dataset.unit === "days" ? String(value) : pad(value);
  }
  nextLetter.countdown.hidden = status.unlocked;
  nextLetter.countdown.setAttribute("aria-label", status.unlocked ? "Disponible hoy" : spokenCountdown(status.remaining));
}

/* ---------------- Ciclo ---------------- */

function render() {
  const now = new Date();
  if (!cards.size) buildIndex(now);
  const statuses = [];
  for (const card of cards.values()) {
    const status = getDateStatus(card.celebration, now);
    const stage = seasonalStage(status);
    statuses.push({ celebration: card.celebration, status });
    if (card.article.dataset.proximity !== stage) {
      card.article.dataset.proximity = stage;
      card.season.textContent = STAGE_LABELS[stage];
      card.season.hidden = !STAGE_LABELS[stage];
    }
    if (card.article.dataset.locked !== String(!status.unlocked)) updateAvailability(card, status.unlocked);
    updateTimer(card, status);
  }
  const upcoming = statuses.reduce((best, item) => {
    const time = item.status.unlocked ? -1 : item.status.remaining;
    const bestTime = best.status.unlocked ? -1 : best.status.remaining;
    return time < bestTime ? item : best;
  });
  updateNextLetter(upcoming);
  document.body.dataset.seasonalStage = seasonalStage(upcoming.status);
}

count.innerHTML = `${icon("envelope")}<span>${celebrations.length} recuerdos</span>`;
if (isDeveloperPreview()) {
  const note = document.querySelector("#timezone-note");
  note.innerHTML = `${icon("eye")}<span>Vista previa para desarrollo · todas las fechas abiertas</span>`;
  note.classList.add("preview-notice");
}
mountIcons(document);
render();
window.setInterval(render, 1000);

const worldCanvas = document.querySelector("#postcard-canvas");
const postcardWorld = createPostcardWorld(worldCanvas, celebrations, isDeveloperPreview(), (celebration) => {
  const link = cards.get(celebration.id)?.article.querySelector(".card-entry a");
  if (link) window.location.assign(link.href);
});
if (!postcardWorld) {
  document.querySelector("#postcard-world")?.classList.add("is-fallback");
  const instruction = document.querySelector("#world-instruction");
  if (instruction) instruction.textContent = "Este dispositivo no pudo abrir las postales 3D. Puedes elegir una desde el índice.";
}

initMenuCover(document.querySelector("#cover-art"), document.querySelector("#cursor-glitter"));
