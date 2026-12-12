// Iconos dibujados a mano para el sistema "Cuento ilustrado".
// Sustituyen los símbolos de texto (✦ ✿ ♡ ✳ ♫ Ⅱ ⌄ …) usados antes como iconos.
// Uso en HTML: <i data-icon="gift" data-label="Regalo"></i> y luego mountIcons().
// Uso en JS:   element.innerHTML = icon("heart");
// Todos usan viewBox 24×24, trazo redondeado y heredan currentColor (estilos en shared/storybook.css).

const PATHS = {
  sparkle: '<path d="M12 2.8c.5 4.6 2 6.6 8.9 9.1-6.6 2.2-8.3 4.3-8.9 9.3-.8-5.1-2.6-7.1-8.9-9.3 6.4-2.4 8.3-4.4 8.9-9.1Z"/>',
  "sparkle-small": '<path d="M12 6c.3 2.8 1.3 4 5.6 5.9-4 1.4-5.2 2.6-5.6 5.9-.5-3.2-1.6-4.4-5.6-5.9 4-1.6 5.2-2.8 5.6-5.9Z"/>',
  star: '<path d="M12 3.2l2.5 5.4 5.8.7-4.3 4 1.2 5.8L12 16.2l-5.2 2.9 1.2-5.8-4.3-4 5.8-.7L12 3.2Z"/>',
  flower: '<circle cx="12" cy="12" r="2.6"/><path d="M12 9.4C10 6.6 10.4 3.6 12 3c1.6.6 2 3.6 0 6.4ZM12 14.6c2 2.8 1.6 5.8 0 6.4-1.6-.6-2-3.6 0-6.4ZM9.4 12C6.6 14 3.6 13.6 3 12c.6-1.6 3.6-2 6.4 0ZM14.6 12c2.8-2 5.8-1.6 6.4 0-.6 1.6-3.6 2-6.4 0ZM10.2 10.2c-3.3-.6-4.8-3.1-4.3-4.6 1.5-.5 4 1 4.3 4.6ZM13.8 13.8c3.3.6 4.8 3.1 4.3 4.6-1.5.5-4-1-4.3-4.6ZM13.8 10.2c.6-3.3 3.1-4.8 4.6-4.3.5 1.5-1 4-4.6 4.3ZM10.2 13.8c-.6 3.3-3.1 4.8-4.6 4.3-.5-1.5 1-4 4.6-4.3Z"/>',
  sunflower: '<circle cx="12" cy="10" r="3.2"/><path d="M12 6.8V3.5M12 13.2v1.3M15.2 10h3.3M5.5 10h3.3M14.3 7.7l2.3-2.3M7.4 14.6l1.4-1.4M14.3 12.3l2.3 2.3M7.4 5.4l2.3 2.3"/><path d="M12 14.5c.2 2.5-.3 4.7-.8 6.7M11.6 18c-1.8-1.6-3.8-1.8-5-1.2 1.2 1.6 3.2 2.1 5 1.2ZM11.9 16.6c1.6-1.4 3.4-1.5 4.6-.9-1.1 1.4-2.9 1.8-4.6.9Z"/>',
  heart: '<path d="M12 20.2c-5.7-3.6-8.6-7-8.6-10.6 0-2.7 2-4.8 4.5-4.8 1.7 0 3.1.9 4.1 2.5 1-1.6 2.4-2.5 4.1-2.5 2.5 0 4.5 2.1 4.5 4.8 0 3.6-2.9 7-8.6 10.6Z"/>',
  snowflake: '<path d="M12 2.8v18.4M4 7.4l16 9.2M20 7.4 4 16.6"/><path d="M9.6 4.3 12 6.4l2.4-2.1M9.6 19.7l2.4-2.1 2.4 2.1M4.4 10.4l3.1-.6-1-3M19.6 13.6l-3.1.6 1 3M19.6 10.4l-3.1-.6 1-3M4.4 13.6l3.1.6-1 3"/>',
  moon: '<path d="M19.4 14.6A7.9 7.9 0 0 1 9.4 4.6a8 8 0 1 0 10 10Z"/><path d="M16.5 4.2l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5.5-1.4Z"/>',
  gift: '<rect x="3.6" y="9.2" width="16.8" height="11.4" rx="1.6"/><path d="M2.8 6.6h18.4v2.6H2.8zM12 6.6v14"/><path d="M12 6.6C10.3 3.4 6.8 3 6.6 5c-.2 1.6 3 1.8 5.4 1.6ZM12 6.6c1.7-3.2 5.2-3.6 5.4-1.6.2 1.6-3 1.8-5.4 1.6Z"/>',
  tree: '<path d="M12 2.6 6.6 9.4h2.8L5 15h3.4l-3.8 4.6h14.8L15.6 15H19l-4.4-5.6h2.8L12 2.6Z"/><path d="M12 19.6v2"/>',
  envelope: '<rect x="3" y="5.6" width="18" height="13" rx="2"/><path d="m3.6 6.6 8.4 6.6 8.4-6.6"/><path d="M12 15.6c-1.1-.8-1.8-1.6-1.8-2.4 0-.6.5-1.1 1-1.1.4 0 .7.2.8.5.1-.3.4-.5.8-.5.5 0 1 .5 1 1.1 0 .8-.7 1.6-1.8 2.4Z"/>',
  cake: '<path d="M4 20.4h16M5.2 20.4v-6.6c0-1 .8-1.8 1.8-1.8h10c1 0 1.8.8 1.8 1.8v6.6"/><path d="M5.2 15.6c1.3 1.2 2.6 1.2 3.4 0 .8 1.2 2.6 1.2 3.4 0 .8 1.2 2.6 1.2 3.4 0 .8 1.2 2.1 1.2 3.4 0"/><path d="M12 12V8.6"/><path d="M12 7.6c-1-1-1.1-2.2 0-3.8 1.1 1.6 1 2.8 0 3.8Z"/>',
  firework: '<path d="M12 12V3M12 12l6.4-6.4M12 12h9M12 12l6.4 6.4M12 12v9M12 12l-6.4 6.4M12 12H3M12 12 5.6 5.6"/><circle cx="12" cy="12" r="1.4"/>',
  candle: '<path d="M9 21h6M10 21V10.5h4V21"/><path d="M12 8.6c-1.4-1.2-1.6-2.6 0-5 1.6 2.4 1.4 3.8 0 5Z"/>',
  "music-on": '<path d="M9 18V5.6l10-2v12"/><circle cx="6.6" cy="18" r="2.4"/><circle cx="16.6" cy="15.6" r="2.4"/><path d="M9 9.4l10-2"/>',
  "music-off": '<path d="M9 18V5.6l10-2v9"/><circle cx="6.6" cy="18" r="2.4"/><path d="M3.4 3.4l17.2 17.2"/>',
  pause: '<path d="M8.4 5.2v13.6M15.6 5.2v13.6"/>',
  play: '<path d="M7.4 4.6v14.8l12-7.4-12-7.4Z"/>',
  close: '<path d="M5.6 5.4c4 4.4 8.6 8.8 12.8 13.2M18.4 5.6C14 9.6 9.6 14.2 5.4 18.4"/>',
  "arrow-down": '<path d="M12 4.4c-.2 5-.1 10 .1 15M6.4 13.6c2.2 2.1 4 4 5.7 5.8 1.7-1.9 3.6-3.8 5.6-5.8"/>',
  "arrow-right": '<path d="M4.4 12.1c5-.2 10-.1 15 .1M13.6 6.4c2.1 2.2 4 4 5.8 5.7-1.9 1.7-3.8 3.6-5.8 5.6"/>',
  "arrow-left": '<path d="M19.6 12.1c-5-.2-10-.1-15 .1M10.4 6.4C8.3 8.6 6.4 10.4 4.6 12.1c1.9 1.7 3.8 3.6 5.8 5.6"/>',
  "arrow-up-right": '<path d="M6 18 18.2 5.8M8.4 5.6c3.4-.1 6.6 0 9.8.2.2 3.2.3 6.4.2 9.8"/>',
  home: '<path d="M3.6 11.4 12 4l8.4 7.4M6 9.6v10.6h12V9.6"/><path d="M10 20.2v-5.4h4v5.4"/>',
  lock: '<rect x="5" y="10.4" width="14" height="10" rx="2.4"/><path d="M8.2 10.4V7.6a3.8 3.8 0 0 1 7.6 0v2.8M12 14.4v2.2"/>',
  eye: '<path d="M2.8 12c2.4-4.4 5.5-6.6 9.2-6.6s6.8 2.2 9.2 6.6c-2.4 4.4-5.5 6.6-9.2 6.6S5.2 16.4 2.8 12Z"/><circle cx="12" cy="12" r="2.8"/>',
  hourglass: '<path d="M6.4 3.6h11.2M6.4 20.4h11.2M7.6 3.6c0 4.4 4.4 5.6 4.4 8.4s-4.4 4-4.4 8.4M16.4 3.6c0 4.4-4.4 5.6-4.4 8.4s4.4 4 4.4 8.4"/>',
  comet: '<circle cx="16.4" cy="7.6" r="3"/><path d="M14.2 9.8 4 20M13.2 7.6 6 14.8M16.4 10.6l-5.6 5.6"/>',
  bell: '<path d="M6 16.6V11a6 6 0 0 1 12 0v5.6l1.6 1.8H4.4L6 16.6Z"/><path d="M10.2 20.4a1.9 1.9 0 0 0 3.6 0"/>',
  squiggle: '<path d="M1 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0 3 3 4 1"/>',
};

const FILLED = new Set(["play"]);

export const iconNames = Object.keys(PATHS);

export function icon(name, { className = "", label = "" } = {}) {
  const body = PATHS[name];
  if (!body) throw new Error(`Icono desconocido: ${name}`);
  const classes = ["sb-icon", FILLED.has(name) ? "sb-icon--fill" : "", className].filter(Boolean).join(" ");
  const a11y = label ? `role="img" aria-label="${escapeAttribute(label)}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="${classes}" viewBox="0 0 24 24" ${a11y}>${body}</svg>`;
}

// Reemplaza cada <i data-icon="nombre"> por su SVG en línea.
export function mountIcons(root = document) {
  for (const placeholder of root.querySelectorAll("i[data-icon]")) {
    const wrapper = document.createElement("span");
    wrapper.innerHTML = icon(placeholder.dataset.icon, {
      className: placeholder.className,
      label: placeholder.dataset.label || "",
    });
    placeholder.replaceWith(wrapper.firstElementChild);
  }
}

// Cambia el icono de un botón ya montado (p. ej. pausa ↔ reproducir).
export function setIcon(element, name, label = "") {
  const current = element.querySelector("svg.sb-icon");
  const holder = document.createElement("span");
  holder.innerHTML = icon(name, { label });
  if (current) current.replaceWith(holder.firstElementChild);
  else element.prepend(holder.firstElementChild);
}

function escapeAttribute(value) {
  return String(value).replace(/[&"<>]/g, (char) => ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[char]);
}
