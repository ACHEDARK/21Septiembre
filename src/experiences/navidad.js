import { christmasConfig as content } from "../christmas-config.js";
import { createChristmasWorld } from "../christmas-world.js";
import {
  asImage, twinkleStars, closingSceneSVG, confettiShapes, cottageSVG, farHillsSVG, foregroundSVG, garlandSVG,
  giftGroundSVG, hollySVG, midHillsSVG, postmarkSVG, skySVG, sparklePath, waxSealSVG,
} from "../christmas-art.js";
import { celebrations, getDateStatus, isDeveloperPreview } from "../special-dates.js";
import { icon, mountIcons, setIcon } from "../shared/icons.js";
import { mountAsciiWindow } from "../christmas-ascii.js";
import { mountSurprises } from "../christmas-surprises/index.js";

const christmas = celebrations.find((item) => item.id === "navidad");
if (!christmas || (!getDateStatus(christmas).unlocked && !isDeveloperPreview())) {
  location.replace("/");
} else {
  document.body.hidden = false;
  startChristmas();
}

function paintIllustrations() {
  const slot = (selector, markup) => {
    const element = document.querySelector(selector);
    if (element) element.innerHTML = markup;
  };
  slot('[data-depth="sky"]', asImage(skySVG(), "xmas-layer xmas-sky") + `<div class="xmas-twinkles">${twinkleStars()}</div>`);
  slot('[data-depth="far"]', asImage(farHillsSVG(), "xmas-layer"));
  slot('[data-depth="mid"]', asImage(midHillsSVG(), "xmas-layer"));
  slot('[data-depth="cottage"]', asImage(cottageSVG(), "xmas-cottage"));
  slot('[data-depth="front"]', asImage(foregroundSVG(), "xmas-layer"));
  slot('[data-art="garland"]', asImage(garlandSVG(), "xmas-garland-img"));
  slot('[data-art="gift-ground"]', asImage(giftGroundSVG(), "xmas-fill"));
  slot('[data-art="holly"]', hollySVG());
  slot('[data-art="postmark"]', postmarkSVG());
  slot('[data-art="seal"]', waxSealSVG());
  slot('[data-art="closing-scene"]', asImage(closingSceneSVG(), "xmas-fill"));
}

// Parallax suave del paisaje: el puntero y el scroll mueven cada capa a su ritmo.
function createParallax(reducedMotion) {
  const backdrop = document.querySelector("#xmas-backdrop");
  if (!backdrop || reducedMotion) return;
  let targetX = 0, targetY = 0, x = 0, y = 0, frame = 0;
  const step = () => {
    x += (targetX - x) * .08;
    y += (targetY - y) * .08;
    backdrop.style.setProperty("--px", x.toFixed(3));
    backdrop.style.setProperty("--py", y.toFixed(3));
    frame = Math.abs(targetX - x) + Math.abs(targetY - y) > .002 ? requestAnimationFrame(step) : 0;
  };
  const kick = () => { if (!frame) frame = requestAnimationFrame(step); };
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    targetX = event.clientX / window.innerWidth - .5;
    targetY = event.clientY / window.innerHeight - .5;
    kick();
  }, { passive: true });
  window.addEventListener("scroll", () => {
    backdrop.style.setProperty("--scroll", Math.min(1, window.scrollY / Math.max(1, window.innerHeight)).toFixed(3));
  }, { passive: true });
}

// Confeti de papel recortado y estrellas dibujadas que sale de un punto.
function createConfetti(layer, reducedMotion) {
  const colors = ["#c2363f", "#f1c065", "#2c6a4f", "#f8f0e2", "#6fa8d6", "#e98fb0"];
  return (x, y, amount = 28) => {
    if (reducedMotion || !layer) return;
    for (let index = 0; index < amount; index += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      const shape = confettiShapes[index % confettiShapes.length];
      piece.innerHTML = shape(colors[(index * 7) % colors.length]);
      const size = 10 + Math.random() * 12;
      piece.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
      layer.append(piece);
      const angle = -Math.PI / 2 + (Math.random() - .5) * 2.2;
      const distance = 90 + Math.random() * 170;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      const spin = (Math.random() - .5) * 720;
      const animation = piece.animate([
        { transform: "translate(-50%,-50%) scale(.3) rotate(0deg)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotate(${spin * .5}deg)`, opacity: 1, offset: .35 },
        { transform: `translate(calc(-50% + ${dx * 1.25}px), calc(-50% + ${dy + 240}px)) scale(.9) rotate(${spin}deg)`, opacity: 0 },
      ], { duration: 1500 + Math.random() * 900, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" });
      animation.onfinish = () => piece.remove();
    }
  };
}

// Escribe el deseo a mano: cada letra se revela con una máscara que avanza
// y una estrella dibujada va delante, como si llevara el deseo.
function createWishWriter(stage, liveText, reducedMotion) {
  let timer = 0;
  let current = null;
  const pen = document.createElement("span");
  pen.className = "wish-pen";
  pen.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${sparklePath(20, 20, 18, 4, .22)}"/></svg>`;
  return {
    write(message) {
      window.clearTimeout(timer);
      liveText.textContent = message;
      if (current) {
        const previous = current;
        previous.classList.add("is-leaving");
        window.setTimeout(() => previous.remove(), reducedMotion ? 0 : 900);
      }
      const line = document.createElement("p");
      line.className = "wish-line sb-hand";
      const letters = [];
      message.split(" ").forEach((word, wordIndex, words) => {
        const wordSpan = document.createElement("span");
        wordSpan.className = "wish-word";
        for (const char of word) {
          const letter = document.createElement("span");
          letter.className = "wish-letter";
          letter.textContent = char;
          wordSpan.append(letter);
          letters.push(letter);
        }
        line.append(wordSpan);
        if (wordIndex < words.length - 1) line.append(document.createTextNode(" "));
      });
      stage.append(line);
      current = line;
      if (reducedMotion) {
        letters.forEach((letter) => letter.classList.add("is-written"));
        return;
      }
      line.append(pen);
      let index = 0;
      const writeNext = () => {
        const letter = letters[index];
        if (!letter) {
          pen.classList.add("is-done");
          return;
        }
        letter.classList.add("is-written");
        pen.classList.remove("is-done");
        pen.style.transform = `translate(${letter.offsetLeft + letter.offsetWidth}px, ${letter.offsetTop}px)`;
        index += 1;
        const pause = /[,.;:]/.test(letter.textContent) ? 220 : 58 + Math.random() * 40;
        timer = window.setTimeout(writeNext, pause);
      };
      timer = window.setTimeout(writeNext, 380);
    },
  };
}

function startChristmas() {
  const $ = (selector) => document.querySelector(selector);
  const intro = $("#invitation");
  const experience = $("#experience");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  paintIllustrations();
  mountIcons(document);
  createParallax(reducedMotion);
  const asciiWindow = mountAsciiWindow($(".hero-window-frame"), { reducedMotion });
  const confetti = createConfetti($("#confetti-layer"), reducedMotion);
  mountSurprises({ confetti, asciiWindow, reducedMotion });
  const wishWriter = createWishWriter($("#wish-writing"), $("#wish-feedback"), reducedMotion);
  const world = createChristmasWorld($("#christmas-world-canvas"), { reducedMotion });
  if (!world) document.body.classList.add("no-webgl");

  $("#opening-greeting").textContent = content.openingGreeting;
  $("#greeting-name").textContent = content.recipientName.trim()
    ? `Para ${content.recipientName.trim()}`
    : "Para ti";
  $("#hero-message").textContent = content.heroMessage;
  $("#hero-signoff").textContent = content.heroSignoff;
  $("#letter-message").textContent = content.letter.message;
  $("#letter-date").textContent = content.letter.greeting;
  $("#letter-signoff").textContent = content.senderName;
  $("#closing-title").textContent = content.finalMessage;
  $("#closing-signature").textContent = content.senderName;
  $("#gift-progress").textContent = `Hay ${content.gifts.length} regalos esperando.`;

  // ---------- Postales ----------
  const gallery = $("#memory-gallery");
  const photoDialog = $("#photo-dialog");
  const largePhoto = $("#photo-large");
  const tilts = [-3.5, 2.5, -1.5];
  content.memories.forEach((memory, index) => {
    const item = document.createElement("div");
    item.className = "memory-item";
    const frame = document.createElement("figure");
    frame.className = "sb-polaroid sb-tape memory-frame";
    frame.style.setProperty("--tilt", `${tilts[index % tilts.length]}deg`);
    const image = document.createElement("img");
    image.src = memory.image;
    image.alt = memory.alt;
    image.loading = "lazy";
    const caption = document.createElement("figcaption");
    caption.textContent = memory.caption;
    const open = document.createElement("button");
    open.className = "memory-open";
    open.type = "button";
    open.setAttribute("aria-label", `Ampliar postal ${index + 1}: ${memory.caption}`);
    open.innerHTML = icon("eye");
    open.addEventListener("click", () => {
      largePhoto.src = memory.image;
      largePhoto.alt = memory.alt;
      $("#photo-caption").textContent = memory.caption;
      photoDialog.showModal();
    });
    frame.append(image, caption, open);
    const note = document.createElement("p");
    note.className = "memory-note";
    note.textContent = memory.note;
    item.append(frame, note);
    gallery.append(item);
  });
  photoDialog.addEventListener("click", (event) => {
    if (event.target === photoDialog) photoDialog.close();
  });

  // ---------- Regalos ----------
  const revealDialog = $("#reveal-dialog");
  const revealGift = (gift, origin) => {
    $("#reveal-title").textContent = gift.title;
    $("#reveal-message").textContent = gift.message;
    $("#reveal-signoff").textContent = "Con mucho cariño.";
    const image = $("#reveal-image");
    image.src = gift.image;
    image.alt = gift.alt || "";
    $("#reveal-caption").textContent = gift.caption || gift.title;
    const x = origin ? origin.x - window.innerWidth / 2 : 0;
    const y = origin ? origin.y - window.innerHeight / 2 : 0;
    revealDialog.style.setProperty("--gift-origin-x", `${x}px`);
    revealDialog.style.setProperty("--gift-origin-y", `${y}px`);
    revealDialog.showModal();
  };
  revealDialog.addEventListener("click", (event) => {
    if (event.target === revealDialog) revealDialog.close();
  });

  const centerOf = (element) => {
    const bounds = element.getBoundingClientRect();
    return { x: bounds.left + bounds.width / 2, y: bounds.top + Math.min(bounds.height / 2, 70) };
  };
  let openedGifts = 0;
  let giftRevealTimer = 0;
  const giftTable = $("#gift-table");
  const giftMeter = $("#gift-meter");
  const giftAnchors = [];
  const meterMarks = content.gifts.map(() => {
    const mark = document.createElement("span");
    mark.className = "gift-meter-mark";
    mark.innerHTML = icon("gift");
    giftMeter.append(mark);
    return mark;
  });
  content.gifts.forEach((gift, index) => {
    const button = document.createElement("button");
    button.className = "world-choice";
    button.type = "button";
    button.setAttribute("aria-label", `Abrir regalo: ${gift.title}`);
    button.setAttribute("aria-pressed", "false");
    button.style.setProperty("--tag-tilt", `${[-3, 2, -1.5][index % 3]}deg`);
    button.innerHTML = `<span class="gift-fallback" aria-hidden="true">${icon("gift")}</span>
      <span class="gift-tag"><span class="gift-name"></span><span class="gift-hint"></span></span>`;
    button.querySelector(".gift-name").textContent = gift.title;
    button.querySelector(".gift-hint").textContent = gift.hint;
    button.addEventListener("click", () => {
      giftTable.querySelectorAll(".world-choice").forEach((choice) => choice.classList.remove("is-selected"));
      button.classList.add("is-selected");
      world?.selectGift(index);
      const origin = world?.giftScreenPosition(index) ?? centerOf(button);
      window.setTimeout(() => confetti(origin.x, origin.y), reducedMotion ? 0 : 260);
      if (!button.classList.contains("is-opened")) {
        button.classList.add("is-opened");
        button.setAttribute("aria-pressed", "true");
        meterMarks[index].classList.add("is-on");
        openedGifts += 1;
        $("#gift-progress").textContent = `Has abierto ${openedGifts} de ${content.gifts.length} regalos.`;
      }
      if (openedGifts === content.gifts.length) {
        $("#gift-progress").textContent = "Los regalos ya están abiertos. Quedó uno más escondido.";
        $("#hidden-gift").hidden = false;
      }
      window.clearTimeout(giftRevealTimer);
      giftRevealTimer = window.setTimeout(() => revealGift(gift, origin), reducedMotion ? 0 : 1300);
    });
    giftTable.append(button);
    giftAnchors.push(button);
  });
  world?.setGiftAnchors($("#regalos"), giftAnchors);
  $("#hidden-gift").addEventListener("click", (event) => {
    const origin = centerOf(event.currentTarget);
    confetti(origin.x, origin.y, 36);
    window.setTimeout(() => revealGift(content.hiddenGift, origin), reducedMotion ? 0 : 500);
  });

  // ---------- Carta ----------
  const letterButton = $("#open-letter");
  const envelope = $("#letter-envelope");
  const openLetter = () => {
    const paper = $("#letter-paper");
    if (!paper.hidden) return;
    paper.hidden = false;
    envelope.classList.add("is-opening");
    letterButton.setAttribute("aria-expanded", "true");
    letterButton.hidden = true;
    window.setTimeout(() => envelope.classList.add("is-open"), reducedMotion ? 0 : 650);
    window.setTimeout(() => {
      envelope.classList.add("is-read");
      paper.setAttribute("tabindex", "-1");
      paper.focus({ preventScroll: true });
    }, reducedMotion ? 0 : 1500);
  };
  letterButton.addEventListener("click", openLetter);
  $("#reopen-letter").addEventListener("click", () => {
    $("#carta").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    openLetter();
  });

  // ---------- Cuenta atrás y deseos ----------
  const dateStatus = getDateStatus({
    month: content.specialDate.month,
    day: content.specialDate.day,
    firstYear: christmas.firstYear,
  });
  const days = Math.ceil(dateStatus.remaining / 86400000);
  const countdown = $("#christmas-countdown");
  if (dateStatus.unlocked) {
    countdown.textContent = "La Navidad ya llegó. Ojalá te encuentre en calma y rodeada de luz.";
  } else {
    const now = new Intl.DateTimeFormat("en", {
      timeZone: "America/Bogota", month: "numeric", day: "numeric",
    }).formatToParts(new Date());
    const parts = Object.fromEntries(now.map(({ type, value }) => [type, Number(value)]));
    const passedThisYear = parts.month > content.specialDate.month ||
      (parts.month === content.specialDate.month && parts.day > content.specialDate.day);
    countdown.textContent = passedThisYear
      ? `La Navidad de este año ya pasó. Faltan ${days} días para volver a encenderla.`
      : `Faltan ${days} días para Navidad.`;
  }

  let wishIndex = -1;
  $("#wish-button").addEventListener("click", (event) => {
    wishIndex = (wishIndex + 1) % content.wishes.length;
    wishWriter.write(content.wishes[wishIndex]);
    $("#wish-writing").scrollIntoView({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" });
    const star = $(".wish-bear img")?.getBoundingClientRect();
    if (star) confetti(star.left + star.width / 2, star.top + star.height * .7, 10);
    event.currentTarget.lastChild.textContent = " Dejar otro deseo";
  });

  // ---------- Nieve y música ----------
  const setToggleLabel = (button, name, text) => {
    setIcon(button, name);
    button.querySelector("span").textContent = text;
  };
  const snowToggle = $("#snow-toggle");
  if (!reducedMotion) {
    snowToggle.addEventListener("click", () => {
      const paused = snowToggle.getAttribute("aria-pressed") !== "true";
      world?.setSnowPaused(paused);
      snowToggle.setAttribute("aria-pressed", String(paused));
      setToggleLabel(snowToggle, paused ? "play" : "snowflake", paused ? "Reanudar nieve" : "Pausar nieve");
    });
  } else {
    setToggleLabel(snowToggle, "snowflake", "Nieve quieta");
    snowToggle.disabled = true;
    world?.setSnowPaused(true);
  }

  const audio = $("#christmas-audio");
  const audioToggle = $("#audio-toggle");
  const muteToggle = $("#mute-toggle");
  if (content.musicSrc.trim()) {
    audio.src = content.musicSrc;
    audioToggle.hidden = false;
    muteToggle.hidden = false;
    audioToggle.addEventListener("click", async () => {
      if (audio.paused) {
        try {
          await audio.play();
          setToggleLabel(audioToggle, "pause", "Pausar música");
          audioToggle.setAttribute("aria-pressed", "true");
        } catch {
          setToggleLabel(audioToggle, "music-off", "No se pudo reproducir");
          audioToggle.disabled = true;
        }
      } else {
        audio.pause();
        setToggleLabel(audioToggle, "music-on", "Escuchar música");
        audioToggle.setAttribute("aria-pressed", "false");
      }
    });
    muteToggle.addEventListener("click", () => {
      audio.muted = !audio.muted;
      setToggleLabel(muteToggle, audio.muted ? "music-off" : "bell", audio.muted ? "Activar sonido" : "Silenciar");
      muteToggle.setAttribute("aria-pressed", String(audio.muted));
    });
    audio.addEventListener("error", () => {
      setToggleLabel(audioToggle, "music-off", "Música no disponible");
      audioToggle.disabled = true;
    });
  }

  // ---------- Apertura: ceremonia del árbol ----------
  $("#open-experience").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    if (button.disabled) return;
    button.disabled = true;
    const openOrigin = centerOf(button);
    confetti(openOrigin.x, openOrigin.y, 22);
    const ceremony = $("#christmas-ceremony");
    const worldElement = $("#christmas-world");
    ceremony.hidden = false;
    ceremony.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-ceremony");
    intro.classList.add("is-ceremony");
    worldElement.classList.add("is-ceremony");
    requestAnimationFrame(() => ceremony.classList.add("is-active"));
    const onCeremonyState = (state) => {
      if (state === "MESSAGE_REVEAL") {
        ceremony.classList.add("has-message");
        $("#ceremony-copy").classList.add("is-shown");
      }
      if (state === "GIFT_SECTION") {
        experience.hidden = false;
        requestAnimationFrame(() => experience.classList.add("is-visible"));
      }
    };
    await (world?.playGreeting(onCeremonyState) ?? new Promise((resolve) => {
      window.setTimeout(() => { onCeremonyState("MESSAGE_REVEAL"); }, reducedMotion ? 600 : 2200);
      window.setTimeout(() => { onCeremonyState("GIFT_SECTION"); resolve(); }, reducedMotion ? 1400 : 5200);
    }));

    world?.endGreeting();
    worldElement.classList.remove("is-ceremony");
    document.body.classList.remove("is-ceremony");
    ceremony.classList.add("is-leaving");
    intro.classList.add("is-leaving");
    document.body.classList.add("is-entered");
    requestAnimationFrame(() => {
      experience.classList.add("is-visible");
      // El recorrido empieza desde arriba para ir descubriendo cada capítulo.
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    });
    window.setTimeout(() => {
      intro.hidden = true;
      ceremony.hidden = true;
      ceremony.setAttribute("aria-hidden", "true");
      ceremony.classList.remove("is-active", "is-leaving", "has-message");
      intro.classList.remove("is-ceremony");
      const title = $("#christmas-title");
      title.setAttribute("tabindex", "-1");
      title.focus({ preventScroll: true });
    }, reducedMotion ? 0 : 760);
  });
}
