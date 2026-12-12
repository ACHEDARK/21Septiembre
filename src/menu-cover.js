// Interacciones decorativas de la portada del menú:
// - parallax suave de las capas de la ventana ilustrada;
// - estela del cursor con estrellitas de cuatro puntas dibujadas (sutil, solo con ratón).
// Ambas se desactivan con prefers-reduced-motion y en pantallas táctiles.

const fine = () => matchMedia("(pointer: fine)").matches;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function initParallax(art) {
  if (!art || reduced() || !fine()) return;
  let frame = 0;
  let target = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };
  const step = () => {
    current.x += (target.x - current.x) * 0.08;
    current.y += (target.y - current.y) * 0.08;
    art.style.setProperty("--px", current.x.toFixed(3));
    art.style.setProperty("--py", current.y.toFixed(3));
    frame = Math.abs(target.x - current.x) + Math.abs(target.y - current.y) > 0.002 ? requestAnimationFrame(step) : 0;
  };
  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      const rect = art.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) return;
      target = {
        x: Math.max(-1, Math.min(1, (event.clientX - (rect.left + rect.width / 2)) / (rect.width * 0.9))),
        y: Math.max(-1, Math.min(1, (event.clientY - (rect.top + rect.height / 2)) / (rect.height * 0.9))),
      };
      if (!frame) frame = requestAnimationFrame(step);
    },
    { passive: true },
  );
}

const SPARK_COLORS = ["#e0613f", "#f6c453", "#3f7f6e", "#d99a2b"];

function drawSpark(context, x, y, radius, rotation, color, alpha) {
  const k = radius * 0.22;
  context.save();
  context.translate(x, y);
  context.rotate(rotation);
  context.globalAlpha = alpha;
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(0, -radius);
  context.quadraticCurveTo(k, -k, radius, 0);
  context.quadraticCurveTo(k, k, 0, radius);
  context.quadraticCurveTo(-k, k, -radius, 0);
  context.quadraticCurveTo(-k, -k, 0, -radius);
  context.fill();
  context.restore();
}

function initCursorSparkles(canvas) {
  const context = canvas?.getContext("2d");
  if (!context || !fine() || reduced()) {
    canvas?.remove();
    return;
  }
  const sparks = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let last = null;
  let travelled = 0;
  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = innerWidth;
    height = innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  const draw = (time) => {
    context.clearRect(0, 0, width, height);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const spark = sparks[i];
      const progress = (time - spark.born) / spark.life;
      if (progress >= 1) {
        sparks.splice(i, 1);
        continue;
      }
      const ease = 1 - progress;
      const scale = progress < 0.2 ? progress / 0.2 : 1 - (progress - 0.2) * 0.6;
      drawSpark(
        context,
        spark.x + spark.vx * progress * 18,
        spark.y + spark.vy * progress * 18 + progress * 10,
        spark.size * scale,
        spark.rotation + progress * spark.spin,
        spark.color,
        ease * 0.85,
      );
    }
    frame = sparks.length ? requestAnimationFrame(draw) : 0;
  };
  resize();
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      const point = { x: event.clientX, y: event.clientY };
      if (last) travelled += Math.hypot(point.x - last.x, point.y - last.y);
      last = point;
      if (travelled < 26) return;
      travelled = 0;
      sparks.push({
        x: point.x + (Math.random() - 0.5) * 10,
        y: point.y + (Math.random() - 0.5) * 10,
        vx: Math.random() - 0.5,
        vy: Math.random() - 0.5,
        size: 3.5 + Math.random() * 3.5,
        rotation: Math.random() * 0.6 - 0.3,
        spin: (Math.random() - 0.5) * 1.4,
        color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
        born: performance.now(),
        life: 700 + Math.random() * 400,
      });
      if (sparks.length > 28) sparks.shift();
      if (!frame) frame = requestAnimationFrame(draw);
    },
    { passive: true },
  );
}

export function initMenuCover(art, glitterCanvas) {
  initParallax(art);
  initCursorSparkles(glitterCanvas);
}
