// Escena ilustrada de la portada: cielo nocturno con luna y estrellas
// dibujadas, colinas y un campo de girasoles en tres planos con parallax.
// También dibuja las flores del jardín secreto y la ilustración de las notas.
// Todo es SVG generado aquí; los colores salen de variables CSS (--fl-*) para
// que los planos lejanos se vean más oscuros sin duplicar los dibujos.

const NS = "http://www.w3.org/2000/svg";

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n) => Math.round(n * 10) / 10;
const fill = (v) => `style="fill:var(${v})"`;

// ---------- Piezas reutilizables (<defs>) ----------
function petalRing(count, href, offset, scale = 1, extra = "") {
  let out = "";
  for (let i = 0; i < count; i++)
    out += `<use href="${href}" transform="rotate(${f(offset + (i * 360) / count)}) scale(${scale})" ${extra}/>`;
  return out;
}

const DEFS = `
<defs>
  <path id="fl-petal-shape" d="M0-12C6.6-18 7.8-32 0-47C-7.8-32-6.6-18 0-12Z"/>
  <g id="fl-petal">
    <use href="#fl-petal-shape" ${fill("--fl-petal")}/>
    <path d="M0-12C4.4-16 5-21 4-27C1.2-23-1.6-18 0-12Z" ${fill("--fl-petal-shade")}/>
    <path d="M-2.6-21C-3.6-29-2.8-36-.8-42" fill="none" stroke-width="1.7" stroke-linecap="round" style="stroke:var(--fl-petal-light)"/>
  </g>
  <g id="fl-disk">
    <circle r="16.5" ${fill("--fl-disk-dark")}/>
    <circle r="14.2" ${fill("--fl-disk")}/>
    <circle r="11.4" fill="none" stroke-width="2.2" stroke-dasharray=".1 3.6" stroke-linecap="round" style="stroke:var(--fl-seed)"/>
    <circle r="7.6" fill="none" stroke-width="2" stroke-dasharray=".1 3.2" stroke-linecap="round" style="stroke:var(--fl-disk-dark)"/>
    <circle r="3.8" fill="none" stroke-width="1.8" stroke-dasharray=".1 2.8" stroke-linecap="round" style="stroke:var(--fl-seed)"/>
    <path d="M-10.4-5.2A11.6 11.6 0 0 1-2-11.4" fill="none" stroke-width="2.2" stroke-linecap="round" stroke="#ffe2a8" opacity=".38"/>
  </g>
  <g id="fl-sunflower">
    <circle r="40" cx="2.5" cy="3.5" ${fill("--fl-shadow")} opacity=".32"/>
    <g ${fill("--fl-petal-back")}>${petalRing(16, "#fl-petal-shape", 11.25, 1.03)}</g>
    ${petalRing(16, "#fl-petal", 0, 0.94)}
    <use href="#fl-disk"/>
  </g>
  <g id="fl-daisy">
    ${petalRing(
      8,
      "#fl-round-petal",
      0,
    )}
    <circle r="10" ${fill("--fl-daisy-core-dark")}/>
    <circle r="8" ${fill("--fl-daisy-core")}/>
    <circle r="5.2" fill="none" stroke-width="1.8" stroke-dasharray=".1 2.8" stroke-linecap="round" style="stroke:var(--fl-daisy-core-dark)"/>
  </g>
  <g id="fl-round-petal">
    <path d="M0-8C9-12 12-30 5-38C3-34-3-34-5-38C-12-30-9-12 0-8Z" ${fill("--fl-petal")}/>
    <path d="M0-8C5-11 7-18 6-24C3-20-2-16 0-8Z" ${fill("--fl-petal-shade")}/>
  </g>
  <g id="fl-leaf">
    <path d="M0 0C9-15 30-19 48-7C32 2 13 5 0 0Z" ${fill("--fl-leaf")}/>
    <path d="M0 0C14 5 33 4 48-7C32-1 15 1 0 0Z" ${fill("--fl-leaf-dark")}/>
    <path d="M3-1C16-4 30-6 42-7" fill="none" stroke-width="1.3" stroke-linecap="round" style="stroke:var(--fl-leaf-vein)"/>
  </g>
  <path id="fl-star4" d="M0-10C1-3 3-1 10 0C3 1 1 3 0 10C-1 3-3 1-10 0C-3-1-1-3 0-10Z"/>
  <g id="fl-star8">
    <use href="#fl-star4" transform="rotate(45) scale(.55)"/>
    <use href="#fl-star4"/>
  </g>
  <g id="fl-twinkle">
    <use href="#fl-star4" fill="#f7dc93"/>
    <use href="#fl-star4" fill="#fffaf0" transform="scale(.5)"/>
  </g>
</defs>`;

// Girasol completo con tallo de grosor variable, hojas y cabeza inclinada.
function plant(x, y, scale, { tilt = 0, squash = 1, stem = 170, leaves = 2, flip = false, head = "#fl-sunflower" } = {}) {
  const bend = flip ? -10 : 10;
  let leavesMarkup = "";
  for (let i = 0; i < leaves; i++) {
    const ly = 60 + i * 48;
    const side = (i % 2 ? -1 : 1) * (flip ? -1 : 1);
    leavesMarkup += `<use href="#fl-leaf" transform="translate(${f(bend * (ly / stem))} ${ly}) scale(${side} 1) rotate(${-18 + i * 6})"/>`;
  }
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(scale * 100) / 100})">
    <path d="M-3.4 12C${bend - 4} ${stem * 0.4} ${-bend * 0.4 - 3} ${stem * 0.75} -4.2 ${stem}L4.2 ${stem}C${-bend * 0.4 + 3} ${stem * 0.75} ${bend + 4} ${stem * 0.4} 3.4 12Z" ${fill("--fl-stem")}/>
    <path d="M1.2 14C${bend + 1} ${stem * 0.4} ${-bend * 0.4 + 2} ${stem * 0.75} 1.4 ${stem}" fill="none" stroke-width="1.6" style="stroke:var(--fl-stem-light)"/>
    ${leavesMarkup}
    <use href="${head}" transform="rotate(${tilt}) scale(${squash} 1)"/>
  </g>`;
}

function grassTuft(x, y, s, rand) {
  let d = "";
  const blades = 5 + Math.floor(rand() * 4);
  for (let i = 0; i < blades; i++) {
    const bx = (i - blades / 2) * 5;
    const h = 30 + rand() * 40;
    const lean = (rand() - 0.5) * 30;
    d += `M${f(bx - 3)} 0Q${f(bx + lean * 0.3)} ${f(-h * 0.6)} ${f(bx + lean)} ${f(-h)}Q${f(bx + lean * 0.25 + 2)} ${f(-h * 0.5)} ${f(bx + 3)} 0Z`;
  }
  return `<path transform="translate(${f(x)} ${f(y)}) scale(${s})" d="${d}" ${fill("--fl-grass")}/>`;
}

function svg(className, viewBox, preserve, body) {
  return `<svg class="${className}" xmlns="${NS}" viewBox="${viewBox}" preserveAspectRatio="${preserve}" aria-hidden="true" focusable="false">${body}</svg>`;
}

function skyLayer() {
  const rand = rng(921);
  let stars = "";
  for (let i = 0; i < 70; i++) {
    const x = rand() * 1440,
      y = rand() * 560;
    // Deja libre la zona del título para que las estrellas no crucen las letras.
    if (x > 180 && x < 860 && y > 90 && y < 560) continue;
    const s = 0.35 + rand() * (i % 6 === 0 ? 1.1 : 0.55);
    const twinkle = i % 4 === 0 ? ` class="fl-twinkle" style="--d:${f(rand() * 4)}s"` : "";
    const shape = i % 5 === 0 ? "#fl-star8" : "#fl-star4";
    stars += `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * 100) / 100})"><g${twinkle}><use href="${shape}" fill="${i % 3 ? "#f8e7b8" : "#fff8e6"}"/><use href="#fl-star4" fill="#ffffff" transform="scale(.4)"/></g></g>`;
  }
  // Velos de nube en aguada (dos tonos).
  const clouds = `
    <path d="M-40 250C120 210 260 236 380 214C470 198 560 214 640 236C520 262 380 272 240 280C120 286 20 282-40 276Z" fill="#3c3a78" opacity=".35"/>
    <path d="M820 330C940 300 1080 318 1180 300C1280 284 1390 300 1480 318C1360 344 1220 350 1080 356C960 360 860 352 820 330Z" fill="#4a3f80" opacity=".3"/>
    <path d="M900 344C1000 330 1120 338 1220 330" fill="none" stroke="#6a5aa0" stroke-width="3" stroke-linecap="round" opacity=".35"/>`;
  const comet = `<g class="fl-shooting" transform="translate(300 120) rotate(18)">
      <path d="M0 0C-60-4-130-3-190 0C-130 3-60 4 0 0Z" fill="#fff4d0" opacity=".55"/>
      <use href="#fl-twinkle" transform="scale(.9)"/>
    </g>`;
  return svg("fl-layer fl-layer--sky", "0 0 1440 900", "xMidYMid slice", clouds + stars + comet);
}

function moon() {
  return `<svg class="fl-moon" xmlns="${NS}" viewBox="0 0 220 220" aria-hidden="true" focusable="false">
    <circle cx="110" cy="110" r="106" fill="#f6dfa0" opacity=".05"/>
    <circle cx="110" cy="110" r="86" fill="#f6dfa0" opacity=".07"/>
    <circle cx="110" cy="110" r="68" fill="#f6dfa0" opacity=".1"/>
    <circle cx="110" cy="110" r="52" fill="#fbefc6"/>
    <path d="M110 58a52 52 0 0 1 0 104a42 52 0 0 0 0-104Z" fill="#ead08c"/>
    <ellipse cx="94" cy="96" rx="9" ry="7" fill="#efd897"/>
    <path d="M86 92a9 7 0 0 1 14-2" fill="none" stroke="#fff8e0" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="124" cy="128" rx="12" ry="9" fill="#e2c47c"/>
    <ellipse cx="102" cy="138" rx="5" ry="4" fill="#ecd391"/>
    <ellipse cx="130" cy="88" rx="4.5" ry="3.6" fill="#e6cb86"/>
    <path d="M72 92a42 42 0 0 1 26-28" fill="none" stroke="#fffbea" stroke-width="4" stroke-linecap="round" opacity=".75"/>
    <path d="M40 168c18-14 40-14 54-6 10-12 34-14 46-2 14-6 34-2 42 10-46 8-96 8-142-2Z" fill="#3b3a74"/>
    <path d="M58 170c14-6 30-6 40 0 12-6 28-6 38 2" fill="none" stroke="#5c5a9a" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

function hillsLayer() {
  const rand = rng(77);
  let far = "";
  // Fila lejana: cabezas de girasol diminutas sobre la colina.
  for (let i = 0; i < 60; i++) {
    const x = (i / 60) * 1480 - 20 + rand() * 14;
    const y = 214 + Math.sin(x / 140) * 12 + rand() * 16;
    far += `<use href="#fl-sunflower" transform="translate(${f(x)} ${f(y)}) scale(${f(0.13 + rand() * 0.06)})"/>`;
  }
  return svg(
    "fl-layer fl-layer--hills",
    "0 0 1440 420",
    "xMidYMin slice",
    `<path d="M0 132C120 70 260 64 400 112C520 154 620 150 720 112C840 66 980 48 1120 98C1240 140 1340 112 1440 84V420H0Z" fill="#3a3c7c"/>
     <path d="M0 132C120 70 260 64 400 112M720 112C840 66 980 48 1120 98" fill="none" stroke="#7c7cc6" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>
     <path d="M0 214C160 170 320 178 470 206C620 234 760 190 900 168C1060 144 1240 196 1440 188V420H0Z" fill="#284a62"/>
     <path d="M900 168C1060 144 1240 196 1440 188M0 214C160 170 320 178 470 206" fill="none" stroke="#4f7d98" stroke-width="3" stroke-linecap="round" opacity=".7"/>
     <g class="fl-far">${far}</g>`,
  );
}

function fieldLayer() {
  const rand = rng(5);
  let body = `<path d="M0 128C180 96 330 116 500 108C700 98 860 82 1040 100C1200 116 1330 92 1440 98V420H0Z" ${fill("--fl-ground")}/>
    <path d="M0 128C180 96 330 116 500 108C700 98 860 82 1040 100C1200 116 1330 92 1440 98" fill="none" stroke="#3b5f63" stroke-width="3" stroke-linecap="round"/>`;
  const row = [];
  for (let i = 0; i < 24; i++) {
    const x = (i / 23) * 1500 - 30 + (rand() - 0.5) * 30;
    row.push({ x, y: 112 + rand() * 40, s: 0.52 + rand() * 0.22, tilt: -18 + rand() * 30, squash: 0.82 + rand() * 0.18, flip: rand() > 0.5 });
  }
  // Segunda fila, más cerca y más grande, para llenar el campo.
  for (let i = 0; i < 13; i++) {
    const x = (i / 12) * 1500 - 40 + (rand() - 0.5) * 60;
    row.push({ x, y: 205 + rand() * 50, s: 0.78 + rand() * 0.2, tilt: -14 + rand() * 28, squash: 0.85 + rand() * 0.15, flip: rand() > 0.5 });
  }
  row.sort((a, b) => a.y - b.y);
  body += row
    .map((p) => plant(p.x, p.y, p.s, { tilt: f(p.tilt), squash: f(p.squash), stem: 200, leaves: 2, flip: p.flip }))
    .join("");
  for (let i = 0; i < 16; i++) body += grassTuft(rand() * 1440, 300 + rand() * 120, 0.9 + rand() * 0.6, rand);
  return svg("fl-layer fl-layer--field", "0 0 1440 420", "xMidYMin slice", body);
}

function frontLayer(side) {
  const rand = rng(side === "left" ? 31 : 47);
  const flip = side === "right";
  let body = "";
  const plants =
    side === "left"
      ? [
          [70, 70, 1.15, -14],
          [210, 150, 0.85, 8],
          [-20, 210, 0.9, -24],
        ]
      : [
          [330, 60, 1.2, 16],
          [190, 150, 0.85, -6],
          [420, 200, 0.9, 22],
        ];
  for (const [x, y, s, tilt] of plants)
    body += plant(x, y, s, { tilt, squash: 0.9, stem: 300, leaves: 3, flip });
  for (let i = 0; i < 7; i++) body += grassTuft(rand() * 400 + 20, 420, 1.4 + rand() * 0.8, rand);
  // Chispas que flotan sobre el campo.
  for (let i = 0; i < 4; i++)
    body += `<g transform="translate(${f(60 + rand() * 300)} ${f(20 + rand() * 120)}) scale(${f(0.5 + rand() * 0.5)})"><g class="fl-firefly" style="--d:${f(rand() * 5)}s"><use href="#fl-twinkle"/></g></g>`;
  return svg(`fl-layer fl-layer--front fl-layer--${side}`, "0 0 440 420", `${side === "left" ? "xMinYMax" : "xMaxYMax"} meet`, body);
}

// Las piezas se definen una sola vez en el documento (IDs únicos) y todas
// las ilustraciones las reutilizan con <use>.
export function mountDefs() {
  if (document.getElementById("fl-petal")) return;
  const holder = document.createElement("div");
  holder.innerHTML = `<svg class="fl-defs" width="0" height="0" aria-hidden="true" focusable="false">${DEFS}</svg>`;
  document.body.prepend(holder.firstElementChild);
}

// Monta la escena dentro del contenedor y activa un parallax suave.
export function mountIntroScene(container, { reducedMotion = false } = {}) {
  if (!container) return () => {};
  mountDefs();
  container.innerHTML =
    skyLayer() +
    moon() +
    hillsLayer() +
    fieldLayer() +
    frontLayer("left") +
    frontLayer("right");
  if (reducedMotion) return () => {};
  const depth = [
    [".fl-layer--sky", 6],
    [".fl-moon", 10],
    [".fl-layer--hills", 12],
    [".fl-layer--field", 20],
    [".fl-layer--front", 34],
  ];
  const layers = depth.flatMap(([selector, amount]) =>
    [...container.querySelectorAll(selector)].map((el) => [el, amount]),
  );
  let frame = 0,
    tx = 0,
    ty = 0;
  const apply = () => {
    frame = 0;
    for (const [el, amount] of layers)
      el.style.translate = `${f(-tx * amount)}px ${f(-ty * amount * 0.5)}px`;
  };
  return (x, y) => {
    tx = x / innerWidth - 0.5;
    ty = y / innerHeight - 0.5;
    if (!frame) frame = requestAnimationFrame(apply);
  };
}

// Jardín del secreto: girasoles y flores pequeñas con tallo que se mecen.
export function bloomMarkup(count = 11) {
  let out = "";
  for (let i = 0; i < count; i++) {
    const head = i % 3 === 1 ? "#fl-daisy" : "#fl-sunflower";
    out += `<span class="bloom-flower" style="--i:${i}"><svg viewBox="-60 -60 120 300" aria-hidden="true" focusable="false">${plant(0, 0, 1, {
      stem: 230,
      leaves: 2,
      flip: i % 2 === 1,
      head,
      tilt: (i % 2 ? 8 : -8),
    })}</svg></span>`;
  }
  return out;
}

// Ilustración pequeña para la esquina de las notas.
export function noteFlowerMarkup() {
  return `<svg class="note-flower" viewBox="-60 -60 120 260" aria-hidden="true" focusable="false">${plant(0, 0, 1, { stem: 200, leaves: 2, tilt: -12 })}</svg>`;
}
