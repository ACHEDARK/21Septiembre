import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Mundo 3D del cuento de Navidad, con aspecto ilustrado:
// sombreado plano en tres tonos (MeshToonMaterial), papeles de regalo pintados
// en canvas, copos de nieve dibujados y estrellas de cuatro puntas.
// El paisaje de fondo es SVG (src/christmas-art.js); aquí solo vive lo que
// se beneficia del 3D: la nieve con profundidad, el árbol que crece y los regalos.

const TAU = Math.PI * 2;

function eased(value) {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

// Sale con un pequeño rebote por encima de 1 antes de asentarse.
function backOut(value) {
  const t = THREE.MathUtils.clamp(value, 0, 1) - 1;
  return 1 + 2.70158 * t * t * t + 1.70158 * t * t;
}

// Piso de pino: un cono cuyas puntas de rama salen y caen, con nieve en las
// puntas y la cara inferior en sombra (colores por vértice).
function makeTierGeometry(radius, height, { branches, green, shadow }) {
  const radialSegments = 84;
  const heightSegments = 6;
  const geometry = new THREE.ConeGeometry(radius, height, radialSegments, heightSegments);
  const positions = geometry.attributes.position;
  const torsoVertices = (radialSegments + 1) * (heightSegments + 1);
  const colors = new Float32Array(positions.count * 3);
  const snow = new THREE.Color(0xf4f8fc);
  const color = new THREE.Color();
  for (let vertex = 0; vertex < positions.count; vertex += 1) {
    const x = positions.getX(vertex);
    const y = positions.getY(vertex);
    const z = positions.getZ(vertex);
    const edge = Math.hypot(x, z) / radius;
    const angle = Math.atan2(z, x);
    const tip = Math.abs(Math.cos(angle * branches / 2)) ** 2.5;
    const push = 1 + edge * edge * (tip * .16 - .05);
    positions.setXYZ(vertex, x * push, y - edge ** 3 * (tip * .14 + .03) * height, z * push);
    if (vertex >= torsoVertices) {
      color.copy(shadow);
    } else {
      const snowAmount = THREE.MathUtils.clamp((edge - .78) / .18, 0, 1) * THREE.MathUtils.clamp((tip - .4) / .35, 0, 1);
      color.copy(shadow).lerp(green, .55 + .45 * tip).lerp(snow, snowAmount);
    }
    colors.set([color.r, color.g, color.b], vertex * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function canvasTexture(size, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  paint(context, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Tres tonos: sombra, medio, luz. Es lo que da el aspecto de libro ilustrado.
function toonRamp() {
  const data = new Uint8Array([96, 96, 96, 255, 176, 176, 176, 255, 255, 255, 255, 255]);
  const ramp = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.generateMipmaps = false;
  ramp.needsUpdate = true;
  return ramp;
}

function drawSnowflake(context, size, variant) {
  const c = size / 2;
  context.translate(c, c);
  context.lineCap = "round";
  context.lineJoin = "round";
  const arms = (stroke, width) => {
    context.strokeStyle = stroke;
    context.lineWidth = width;
    for (let arm = 0; arm < 6; arm += 1) {
      context.save();
      context.rotate(arm * TAU / 6);
      context.beginPath();
      if (variant === 0) {
        context.moveTo(0, 0); context.lineTo(0, -c * .82);
        context.moveTo(0, -c * .36); context.lineTo(-c * .2, -c * .54);
        context.moveTo(0, -c * .36); context.lineTo(c * .2, -c * .54);
        context.moveTo(0, -c * .58); context.lineTo(-c * .14, -c * .72);
        context.moveTo(0, -c * .58); context.lineTo(c * .14, -c * .72);
      } else if (variant === 1) {
        context.moveTo(0, -c * .24); context.lineTo(0, -c * .7);
        context.moveTo(-c * .12, -c * .52); context.lineTo(0, -c * .62); context.lineTo(c * .12, -c * .52);
      } else {
        context.moveTo(0, 0); context.lineTo(0, -c * .6);
      }
      context.stroke();
      context.restore();
    }
  };
  // Contorno azulado debajo para que el copo se lea también sobre la nieve.
  arms("rgba(110,145,190,.75)", size * .1);
  arms("#ffffff", size * .055);
  if (variant === 1) {
    context.beginPath();
    for (let side = 0; side <= 6; side += 1) {
      const angle = side * TAU / 6 - Math.PI / 2;
      context[side ? "lineTo" : "moveTo"](Math.cos(angle) * c * .26, Math.sin(angle) * c * .26);
    }
    context.fillStyle = "#ffffff";
    context.strokeStyle = "rgba(110,145,190,.75)";
    context.lineWidth = size * .035;
    context.stroke();
    context.fill();
  }
  if (variant === 2) {
    context.beginPath();
    context.arc(0, 0, c * .22, 0, TAU);
    context.fillStyle = "#ffffff";
    context.fill();
  }
}

function drawSparkle(context, size, rays = 4, color = "#ffffff") {
  const c = size / 2;
  context.translate(c, c);
  context.beginPath();
  for (let index = 0; index < rays; index += 1) {
    const angle = index * TAU / rays - Math.PI / 2;
    const next = angle + TAU / rays;
    const length = rays === 8 && index % 2 ? c * .5 : c * .94;
    const nextLength = rays === 8 && (index + 1) % 2 ? c * .5 : c * .94;
    if (index === 0) context.moveTo(Math.cos(angle) * length, Math.sin(angle) * length);
    context.quadraticCurveTo(Math.cos(angle + TAU / rays / 2) * c * .16, Math.sin(angle + TAU / rays / 2) * c * .16,
      Math.cos(next) * nextLength, Math.sin(next) * nextLength);
  }
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

// Puntos con textura dibujada, tamaño y giro propios por copo.
function makeSpriteMaterial(map) {
  return new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uTime: { value: 0 }, uScale: { value: 600 }, uOpacity: { value: 1 } },
    vertexShader: `
      attribute float aSize; attribute float aRot; attribute float aSpin; attribute vec3 aColor;
      uniform float uTime; uniform float uScale;
      varying float vRot; varying vec3 vColor;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uScale / max(.1, -mv.z);
        vRot = aRot + uTime * aSpin;
        vColor = aColor;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D uMap; uniform float uOpacity;
      varying float vRot; varying vec3 vColor;
      void main() {
        vec2 p = gl_PointCoord - .5;
        float s = sin(vRot), c = cos(vRot);
        vec2 uv = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + .5;
        if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) discard;
        vec4 tex = texture2D(uMap, vec2(uv.x, 1. - uv.y));
        if (tex.a < .02) discard;
        gl_FragColor = vec4(tex.rgb * vColor, tex.a * uOpacity);
      }`,
    transparent: true,
    depthWrite: false,
  });
}

function makeFlakes(count, map, { spreadX = 34, spreadY = 26, near = -2, far = -18, size = [.16, .34], color = [1, 1, 1] } = {}) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const rotations = new Float32Array(count);
  const spins = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const sway = new Float32Array(count);
  for (let index = 0; index < count; index += 1) {
    positions[index * 3] = (Math.random() - .5) * spreadX;
    positions[index * 3 + 1] = (Math.random() - .5) * spreadY;
    positions[index * 3 + 2] = near + Math.random() * (far - near);
    sizes[index] = size[0] + Math.random() * (size[1] - size[0]);
    rotations[index] = Math.random() * TAU;
    spins[index] = (Math.random() - .5) * .8;
    colors.set(color, index * 3);
    speeds[index] = .45 + Math.random() * .8;
    sway[index] = Math.random() * TAU;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aRot", new THREE.BufferAttribute(rotations, 1));
  geometry.setAttribute("aSpin", new THREE.BufferAttribute(spins, 1));
  geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  const material = makeSpriteMaterial(map);
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { points, geometry, material, positions, speeds, sway, spreadX, spreadY };
}

// Papel de regalo pintado: base, patrón dibujado y grano de papel.
function paintWrapping(variant) {
  const palettes = [
    { base: "#b8323b", shade: "#9e2731", ink: "#f8ead0", dot: "#f1c065" },
    { base: "#2c6a4f", shade: "#245a43", ink: "#f8ead0", dot: "#e2574c" },
    { base: "#f3e3bf", shade: "#e6d1a4", ink: "#3f6f9e", dot: "#c2363f" },
  ];
  const p = palettes[variant];
  return canvasTexture(256, (context, size) => {
    context.fillStyle = p.base;
    context.fillRect(0, 0, size, size);
    if (variant === 0) {
      for (let y = 0; y < size + 32; y += 32) {
        for (let x = (y / 32) % 2 ? 16 : 0; x < size + 32; x += 32) {
          context.fillStyle = p.ink;
          context.beginPath(); context.arc(x, y, 6.5, 0, TAU); context.fill();
          context.save(); context.translate(x + 16, y + 16);
          context.scale(.11, .11); context.translate(-64, -64);
          drawSparkleAt(context, 128, p.dot); context.restore();
        }
      }
    } else if (variant === 1) {
      context.save();
      context.rotate(-Math.PI / 4);
      for (let x = -size * 2; x < size * 2; x += 36) {
        context.fillStyle = p.ink; context.fillRect(x, -size * 2, 14, size * 4);
        context.fillStyle = p.dot; context.fillRect(x + 20, -size * 2, 4, size * 4);
      }
      context.restore();
    } else {
      for (let y = 32; y < size + 32; y += 64) {
        for (let x = (y / 64) % 2 ? 0 : 32; x < size + 32; x += 64) {
          context.save(); context.translate(x - 20, y - 20);
          context.scale(40 / 128, 40 / 128);
          drawSnowflakeInk(context, 128, p.ink); context.restore();
          context.fillStyle = p.dot;
          context.beginPath(); context.arc(x + 32, y + 32, 4, 0, TAU); context.fill();
        }
      }
    }
    // Grano de papel.
    for (let index = 0; index < 1400; index += 1) {
      context.fillStyle = Math.random() > .5 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.06)";
      context.fillRect(Math.random() * size, Math.random() * size, 1.4, 1.4);
    }
  });
}

function drawSparkleAt(context, size, color) {
  context.save();
  drawSparkle(context, size, 4, color);
  context.restore();
}

function drawSnowflakeInk(context, size, ink) {
  const c = size / 2;
  context.translate(c, c);
  context.strokeStyle = ink;
  context.lineWidth = size * .07;
  context.lineCap = "round";
  for (let arm = 0; arm < 6; arm += 1) {
    context.save();
    context.rotate(arm * TAU / 6);
    context.beginPath();
    context.moveTo(0, 0); context.lineTo(0, -c * .85);
    context.moveTo(0, -c * .45); context.lineTo(-c * .22, -c * .64);
    context.moveTo(0, -c * .45); context.lineTo(c * .22, -c * .64);
    context.stroke();
    context.restore();
  }
}

// Cinta de raso con bordes claros y pespunte.
function paintRibbon(color, edge) {
  const texture = canvasTexture(64, (context, size) => {
    context.fillStyle = color;
    context.fillRect(0, 0, size, size);
    context.fillStyle = edge;
    context.fillRect(0, 0, size * .12, size);
    context.fillRect(size * .88, 0, size * .12, size);
    context.strokeStyle = edge;
    context.setLineDash([5, 5]);
    context.lineWidth = 2;
    context.beginPath(); context.moveTo(size * .22, 0); context.lineTo(size * .22, size);
    context.moveTo(size * .78, 0); context.lineTo(size * .78, size); context.stroke();
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function makeGift(index, ramp, glowTexture) {
  const wrap = paintWrapping(index % 3);
  wrap.wrapS = wrap.wrapT = THREE.RepeatWrapping;
  const ribbonColors = [["#f1c065", "#fbe3a6"], ["#c2363f", "#ec8a8a"], ["#c2363f", "#ec8a8a"]][index % 3];
  const ribbon = paintRibbon(...ribbonColors);
  const [width, height, depth] = [[.96, .76, .78], [.82, .92, .72], [1.04, .68, .82]][index % 3];
  const group = new THREE.Group();
  const paper = new THREE.MeshToonMaterial({ map: wrap, gradientMap: ramp });
  const satin = new THREE.MeshToonMaterial({ map: ribbon, gradientMap: ramp });
  const satinPlain = new THREE.MeshToonMaterial({ color: ribbonColors[0], gradientMap: ramp });

  const body = new THREE.Mesh(new RoundedBoxGeometry(width, height, depth, 4, .08), paper);
  group.add(body);
  const bodyBand = new THREE.Mesh(new RoundedBoxGeometry(.15, height + .02, depth + .02, 2, .03), satin);
  body.add(bodyBand);
  body.add(new THREE.Mesh(new RoundedBoxGeometry(width + .02, height + .02, .15, 2, .03), satin));

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, height * .5 - .03, -depth * .5);
  const lid = new THREE.Group();
  lid.position.z = depth * .5;
  lidPivot.add(lid);
  lid.add(new THREE.Mesh(new RoundedBoxGeometry(width + .09, .17, depth + .09, 4, .05), paper));
  const lidBand = new THREE.Mesh(new RoundedBoxGeometry(.15, .18, depth + .11, 2, .03), satin);
  lid.add(lidBand);
  lid.add(new THREE.Mesh(new RoundedBoxGeometry(width + .11, .18, .15, 2, .03), satin));
  // Cara interior de la tapa en cartón, para que abierta se lea como tapa.
  const lidInside = new THREE.Mesh(new THREE.PlaneGeometry(width + .07, depth + .07), new THREE.MeshToonMaterial({ color: 0xd9b98c, gradientMap: ramp }));
  lidInside.rotation.x = Math.PI / 2;
  lidInside.position.y = -.093;
  lid.add(lidInside);
  for (const side of [-1, 1]) {
    const loop = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, .1, 0), new THREE.Vector3(side * .18, .16, .06),
      new THREE.Vector3(side * .34, .32, .02), new THREE.Vector3(side * .26, .38, -.05),
      new THREE.Vector3(side * .08, .24, -.02), new THREE.Vector3(0, .1, 0),
    ]);
    const loopMesh = new THREE.Mesh(new THREE.TubeGeometry(loop, 28, .05, 8, false), satinPlain);
    loopMesh.scale.z = .55;
    lid.add(loopMesh);
    const tail = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, .1, .03), new THREE.Vector3(side * .1, .05, .12), new THREE.Vector3(side * .2, -.02, .16),
    ]);
    lid.add(new THREE.Mesh(new THREE.TubeGeometry(tail, 12, .04, 6, false), satinPlain));
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(.085, 14, 10), satinPlain);
  knot.position.set(0, .12, .02);
  lid.add(knot);
  group.add(lidPivot);

  // Interior oscuro y una luz cálida que sale de la caja al abrirse.
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(width - .1, depth - .1), new THREE.MeshBasicMaterial({ color: 0x3b2320 }));
  inside.rotation.x = -Math.PI / 2;
  inside.position.y = height * .5 + .004;
  inside.visible = false;
  body.add(inside);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color: 0xffe3a0, transparent: true, opacity: 0, depthWrite: false }));
  glow.position.y = height * .5 + .35;
  glow.scale.setScalar(.001);
  group.add(glow);

  const shadowTexture = canvasTexture(64, (context) => {
    const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 31);
    gradient.addColorStop(0, "rgba(40,60,100,.5)");
    gradient.addColorStop(.6, "rgba(40,60,100,.25)");
    gradient.addColorStop(1, "rgba(40,60,100,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.9, depth * 1.6),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -height * .5 - .02;
  group.add(shadow);

  group.userData = {
    body, lidPivot, height, inside, glow, textures: [wrap, ribbon, shadowTexture],
    baseZ: -6.4, layoutX: 0, layoutY: 0, baseScale: .5,
    openedAt: -1, opened: false,
  };
  return group;
}

export function createChristmasWorld(canvas, { reducedMotion = false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas, alpha: true, antialias: true, powerPreference: "low-power",
      failIfMajorPerformanceCaveat: false,
    });
  } catch {
    return null;
  }

  // Si el contexto WebGL se pierde un instante, el lienzo se oculta en vez de
  // mostrarse en blanco sobre el paisaje; three.js lo restaura solo.
  canvas.addEventListener("webglcontextlost", () => { canvas.style.visibility = "hidden"; });
  canvas.addEventListener("webglcontextrestored", () => {
    canvas.style.visibility = "";
    requestAnimationFrame(() => renderOnce());
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, .1, 70);
  camera.lookAt(0, 0, -12);
  scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x2a3550, 1.6));
  const keyLight = new THREE.DirectionalLight(0xfff0d0, 2.4);
  keyLight.position.set(-3, 5, 4);
  scene.add(keyLight);
  const ramp = toonRamp();

  const flakeTextures = [0, 1, 2].map((variant) => canvasTexture(128, (context, size) => drawSnowflake(context, size, variant)));
  const sparkleTexture = canvasTexture(128, (context, size) => drawSparkle(context, size, 4));
  // Halo cálido: un círculo suave con rayos dibujados de ocho puntas.
  const starRaysTexture = canvasTexture(256, (context, size) => {
    const halo = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    halo.addColorStop(0, "rgba(255,240,196,.95)");
    halo.addColorStop(.35, "rgba(255,214,121,.45)");
    halo.addColorStop(1, "rgba(255,214,121,0)");
    context.fillStyle = halo;
    context.fillRect(0, 0, size, size);
    context.globalAlpha = .8;
    drawSparkle(context, size, 8, "#fff1c4");
  });

  const isSmall = window.innerWidth < 700;
  const flakeCount = reducedMotion ? 24 : isSmall ? 46 : 80;
  const snow = [
    makeFlakes(flakeCount, flakeTextures[0], { size: [.17, .3], near: -6 }),
    makeFlakes(flakeCount, flakeTextures[1], { size: [.15, .26], near: -6 }),
    makeFlakes(Math.round(flakeCount * 1.2), flakeTextures[2], { size: [.08, .14], near: -8, far: -20 }),
  ];
  snow.forEach((layer) => scene.add(layer.points));

  const giftStage = new THREE.Group();
  const gifts = [0, 1, 2].map((index) => makeGift(index, ramp, starRaysTexture));
  gifts.forEach((gift) => giftStage.add(gift));
  giftStage.visible = false;
  scene.add(giftStage);

  // ---------- Ceremonia: una estrella guía hace crecer el árbol ----------
  const treeCenter = new THREE.Group();
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    color: 0x0a1527, transparent: true, opacity: 0, depthWrite: false,
  }));
  shade.position.z = -40;
  scene.add(shade);

  const tree = new THREE.Group();
  tree.position.z = -5.8;
  treeCenter.add(tree);

  // Texturas de luz: brillo suave, rayos largos de la estrella y onda expansiva.
  const glowTexture = canvasTexture(128, (context, size) => {
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(.16, "rgba(255,255,255,.85)");
    gradient.addColorStop(.42, "rgba(255,255,255,.22)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  });
  const raysTexture = canvasTexture(512, (context, size) => {
    const c = size / 2;
    context.translate(c, c);
    context.filter = "blur(3px)";
    for (let ray = 0; ray < 16; ray += 1) {
      const length = c * (ray % 2 ? .5 : ray % 4 === 0 ? .97 : .78);
      const width = c * (ray % 2 ? .03 : .05);
      context.save();
      context.rotate(ray * TAU / 16);
      const gradient = context.createLinearGradient(0, 0, 0, -length);
      gradient.addColorStop(0, "rgba(255,248,222,.95)");
      gradient.addColorStop(.5, "rgba(255,226,150,.45)");
      gradient.addColorStop(1, "rgba(255,214,121,0)");
      context.fillStyle = gradient;
      context.beginPath();
      context.moveTo(-width, 0); context.lineTo(0, -length); context.lineTo(width, 0);
      context.closePath();
      context.fill();
      context.restore();
    }
  });
  const ringTexture = canvasTexture(256, (context, size) => {
    const gradient = context.createRadialGradient(size / 2, size / 2, size * .3, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(255,240,200,0)");
    gradient.addColorStop(.65, "rgba(255,244,214,.85)");
    gradient.addColorStop(.8, "rgba(255,214,121,.4)");
    gradient.addColorStop(1, "rgba(255,214,121,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  });
  // Bolas pintadas a mano: franja clara con zigzag y lunares.
  const ornamentTextures = [
    ["#c2363f", "#f8ead0", "#f1c065"],
    ["#3f78b5", "#f8ead0", "#f1c065"],
    ["#2c6a4f", "#f8ead0", "#e2574c"],
  ].map(([base, ink, dot]) => canvasTexture(128, (context, size) => {
    context.fillStyle = base;
    context.fillRect(0, 0, size, size);
    context.fillStyle = ink;
    context.fillRect(0, size * .43, size, size * .14);
    context.strokeStyle = ink;
    context.lineWidth = size * .025;
    for (const [top, bottom] of [[size * .3, size * .37], [size * .7, size * .63]]) {
      context.beginPath();
      for (let step = 0; step <= 16; step += 1) {
        context[step ? "lineTo" : "moveTo"](step * size / 16, step % 2 ? top : bottom);
      }
      context.stroke();
    }
    context.fillStyle = dot;
    for (let step = 0; step < 8; step += 1) {
      context.beginPath();
      context.arc((step + .5) * size / 8, size * .5, size * .035, 0, TAU);
      context.fill();
    }
  }));
  const additive = (map, color, opacity = 0) => new THREE.SpriteMaterial({
    map, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
  });

  // Aura cálida detrás del árbol: se enciende con las luces.
  const aura = new THREE.Sprite(additive(glowTexture, 0xffb860));
  aura.position.set(0, .1, -1.4);
  aura.scale.set(6.2, 6.8, 1);
  tree.add(aura);

  // Pisos del pino: ramas que caen, puntas nevadas y un tono por piso.
  const TIER_COUNT = 6;
  const tierMaterial = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
  const tierSpecs = Array.from({ length: TIER_COUNT }, (_, index) => {
    const fraction = index / (TIER_COUNT - 1);
    return { fraction, radius: .42 + fraction * 1.32, height: .86 + fraction * .34, y: 1.32 - fraction * 2.36 };
  });
  // Radio exterior del pino a una altura dada (el piso que más sobresale).
  function surfaceRadius(y) {
    let best = 0;
    for (const spec of tierSpecs) {
      const local = y - spec.y;
      if (Math.abs(local) <= spec.height / 2) best = Math.max(best, spec.radius * (.5 - local / spec.height));
    }
    return best;
  }
  const tiers = tierSpecs.map((spec, index) => {
    const green = new THREE.Color(0x4c9a6a).lerp(new THREE.Color(0x2a6449), spec.fraction);
    const mesh = new THREE.Mesh(makeTierGeometry(spec.radius, spec.height, {
      branches: 7 + index, green, shadow: new THREE.Color(0x173d2e),
    }), tierMaterial);
    mesh.position.y = spec.y;
    tree.add(mesh);
    return { mesh, y: spec.y, twist: index * .55, reveal: (1 - spec.fraction) * .76 };
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.15, .24, .6, 12), new THREE.MeshToonMaterial({ color: 0x5e3a28, gradientMap: ramp }));
  trunk.position.y = -1.5;
  tree.add(trunk);
  const snowMaterial = new THREE.MeshToonMaterial({ color: 0xdfe8f4, gradientMap: ramp });
  const MOUND = { x: 2.3, y: .34, z: 2.3, base: -1.78 };
  // Montículo con borde ondulado y montoncitos, para que no parezca un plato.
  const moundGeometry = new THREE.SphereGeometry(1, 64, 14, 0, TAU, 0, Math.PI / 2);
  const moundPositions = moundGeometry.attributes.position;
  for (let vertex = 0; vertex < moundPositions.count; vertex += 1) {
    const x = moundPositions.getX(vertex);
    const z = moundPositions.getZ(vertex);
    const angle = Math.atan2(z, x);
    const lump = 1 + .07 * Math.sin(angle * 5 + 1) + .04 * Math.sin(angle * 11);
    moundPositions.setXYZ(vertex, x * lump, moundPositions.getY(vertex) * (1 + .25 * Math.sin(angle * 3)), z * lump);
  }
  moundGeometry.computeVertexNormals();
  const mound = new THREE.Mesh(moundGeometry, snowMaterial);
  mound.position.y = MOUND.base;
  tree.add(mound);
  const moundY = (x, z) => MOUND.base + MOUND.y * Math.sqrt(Math.max(0, 1 - (x / MOUND.x) ** 2 - (z / MOUND.z) ** 2));

  // La estrella guía sube en espiral desde la base hasta la punta.
  const STAR_Y = 2;
  const guidePosition = (t, target) => {
    const angle = t * TAU * 2.6;
    const radius = (1 - t) * 1.95 + .08;
    return target.set(Math.cos(angle) * radius, -1.5 + t * (STAR_Y + 1.5), Math.sin(angle) * radius + .4);
  };
  const revealAtHeight = (y) => (y + 1.5) / (STAR_Y + 1.5);

  // Guirnalda de cuentas doradas que se enrolla detrás de la estrella guía.
  const BEAD_COUNT = isSmall ? 200 : 280;
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(.03, 8, 6),
    new THREE.MeshToonMaterial({ color: 0xf1c065, emissive: 0x4a3208, gradientMap: ramp }), BEAD_COUNT);
  const beadReveal = new Float32Array(BEAD_COUNT);
  const placement = new THREE.Object3D();
  for (let index = 0; index < BEAD_COUNT; index += 1) {
    const t = index / (BEAD_COUNT - 1);
    const y = -1.48 + t * 2.95;
    const angle = t * TAU * 3.3 + Math.PI;
    const radius = surfaceRadius(y) * 1.06 + .035;
    placement.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    placement.updateMatrix();
    beads.setMatrixAt(index, placement.matrix);
    beadReveal[index] = revealAtHeight(y);
  }
  beads.count = 0;
  tree.add(beads);

  // Luces: bombillo y halo aditivo que titila; se encienden al paso de la guía.
  const bulbPalette = [0xffd56b, 0xff7a5c, 0x9be3c0, 0xfff1c4, 0xff9ec4, 0x8cc8ff];
  const bulbMaterials = bulbPalette.map((color) => new THREE.MeshBasicMaterial({ color }));
  const bulbGeometry = new THREE.SphereGeometry(.045, 10, 8);
  const BULB_COUNT = isSmall ? 46 : 62;
  const bulbs = Array.from({ length: BULB_COUNT }, (_, index) => {
    const t = (index + .5) / BULB_COUNT;
    const y = -1.42 + t * 2.95;
    const angle = t * TAU * 4.4;
    const radius = surfaceRadius(y) * 1.08 + .05;
    const mesh = new THREE.Mesh(bulbGeometry, bulbMaterials[index % bulbPalette.length]);
    mesh.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    const glow = new THREE.Sprite(additive(glowTexture, bulbPalette[index % bulbPalette.length]));
    glow.position.copy(mesh.position);
    tree.add(mesh, glow);
    return { mesh, glow, t, reveal: revealAtHeight(y), phase: (index * 2.399) % TAU };
  });

  // Bolas colgantes: caen desde arriba, rebotan y se balancean.
  const ornamentMaterials = [
    ...ornamentTextures.map((map) => new THREE.MeshToonMaterial({ map, gradientMap: ramp })),
    new THREE.MeshToonMaterial({ color: 0xf1c065, emissive: 0x3a2808, gradientMap: ramp }),
    new THREE.MeshToonMaterial({ color: 0xe8eef6, gradientMap: ramp }),
    new THREE.MeshToonMaterial({ color: 0xd9668f, gradientMap: ramp }),
  ];
  const capMaterial = new THREE.MeshToonMaterial({ color: 0xc99a3c, gradientMap: ramp });
  const capGeometry = new THREE.CylinderGeometry(.028, .032, .045, 8);
  const ornaments = [];
  tierSpecs.forEach((spec, tierIndex) => {
    const count = tierIndex + 1;
    for (let slot = 0; slot < count; slot += 1) {
      const order = ornaments.length;
      const size = .075 + ((order * 37) % 11) / 11 * .05;
      const angle = slot / count * TAU + tierIndex * .9 + .4;
      const y = spec.y - spec.height / 2 + .1 + (slot % 2) * .12;
      const radius = surfaceRadius(y) * 1.04 + size * .4;
      const pivot = new THREE.Group();
      pivot.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(size, 18, 14), ornamentMaterials[order % ornamentMaterials.length]);
      ball.position.y = -size - .02;
      ball.rotation.y = order;
      pivot.add(ball, new THREE.Mesh(capGeometry, capMaterial));
      tree.add(pivot);
      ornaments.push({
        pivot, y, phase: order * 1.7,
        start: (tiers[tierIndex].reveal + .2 + slot * .025),
      });
    }
  });

  // Estrella de cinco puntas con núcleo de luz, rayos largos y onda expansiva.
  const starShape = new THREE.Shape();
  for (let index = 0; index < 10; index += 1) {
    const angle = Math.PI * index / 5 - Math.PI / 2;
    const radius = index % 2 === 0 ? .36 : .15;
    const x = Math.cos(angle) * radius;
    const y = -Math.sin(angle) * radius;
    index === 0 ? starShape.moveTo(x, y) : starShape.lineTo(x, y);
  }
  starShape.closePath();
  const treeStar = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape, {
    depth: .1, bevelEnabled: true, bevelThickness: .05, bevelSize: .035, bevelSegments: 3,
  }), new THREE.MeshToonMaterial({ color: 0xf6c453, emissive: 0x8a5a10, gradientMap: ramp }));
  treeStar.geometry.center();
  treeStar.position.y = STAR_Y;
  tree.add(treeStar);
  const starCore = new THREE.Sprite(additive(glowTexture, 0xffe6a8));
  const starRays = new THREE.Sprite(additive(raysTexture, 0xfff1c4));
  const starHalo = new THREE.Sprite(additive(starRaysTexture, 0xffe3a0));
  const starRing = new THREE.Sprite(additive(ringTexture, 0xfff1c4));
  [starCore, starRays, starHalo, starRing].forEach((sprite) => {
    sprite.position.set(0, STAR_Y, -.05);
    tree.add(sprite);
  });

  const guide = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkleTexture, color: 0xffe3a0, transparent: true, opacity: 0, depthWrite: false }));
  guide.scale.setScalar(.7);
  tree.add(guide);
  const guideGlow = new THREE.Sprite(additive(glowTexture, 0xffd88a));
  tree.add(guideGlow);
  const trail = Array.from({ length: 9 }, (_, index) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkleTexture, color: 0xfff1c4, transparent: true, opacity: 0, depthWrite: false }));
    sprite.scale.setScalar(.42 - index * .035);
    tree.add(sprite);
    return sprite;
  });

  // Regalos al pie del árbol, sobre el montículo de nieve.
  const presents = [
    { x: -1.05, z: 1.8, size: [.52, .38, .46], paper: 0xc2363f, ribbon: 0xf1c065, turn: .3 },
    { x: .6, z: 1.95, size: [.42, .52, .4], paper: 0x3f78b5, ribbon: 0xf3f6fb, turn: -.25 },
    { x: 1.75, z: 1.25, size: [.38, .3, .38], paper: 0xf3e3bf, ribbon: 0xc2363f, turn: .5 },
    { x: -.25, z: 2.2, size: [.3, .26, .3], paper: 0x2c6a4f, ribbon: 0xe2574c, turn: -.6 },
  ].map(({ x, z, size: [width, height, depth], paper, ribbon, turn }) => {
    const group = new THREE.Group();
    const ribbonMaterial = new THREE.MeshToonMaterial({ color: ribbon, gradientMap: ramp });
    group.add(new THREE.Mesh(new RoundedBoxGeometry(width, height, depth, 3, .03), new THREE.MeshToonMaterial({ color: paper, gradientMap: ramp })));
    group.add(new THREE.Mesh(new THREE.BoxGeometry(width + .012, height + .012, .07), ribbonMaterial));
    group.add(new THREE.Mesh(new THREE.BoxGeometry(.07, height + .012, depth + .012), ribbonMaterial));
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(.065, .022, 6, 14), ribbonMaterial);
      loop.position.set(side * .06, height / 2 + .04, 0);
      loop.rotation.set(0, Math.PI / 2, side * .5);
      group.add(loop);
    }
    group.rotation.y = turn;
    const y = moundY(x, z) + height / 2 - .02;
    group.position.set(x, y, z);
    tree.add(group);
    return { group, y };
  });

  // Luciérnagas doradas que suben en espiral cuando la estrella se enciende.
  const fireflyCount = reducedMotion ? 16 : isSmall ? 26 : 40;
  const fireflies = makeFlakes(fireflyCount, sparkleTexture, { size: [.1, .2] });
  const fireflyColors = [[1, .86, .5], [1, .95, .8], [1, .7, .55]];
  for (let index = 0; index < fireflyCount; index += 1) {
    fireflies.geometry.attributes.aColor.array.set(fireflyColors[index % fireflyColors.length], index * 3);
  }
  fireflies.geometry.attributes.aColor.needsUpdate = true;
  fireflies.material.uniforms.uOpacity.value = 0;
  fireflies.material.blending = THREE.AdditiveBlending;
  tree.add(fireflies.points);

  // Estallido: estrellas de papel dorado, rojas y verdes que caen despacio.
  const burstCount = reducedMotion ? 30 : 90;
  const burst = makeFlakes(burstCount, sparkleTexture, { size: [.22, .44] });
  const burstColors = [[1, .86, .5], [1, .95, .8], [.89, .34, .3], [.56, .82, .69]];
  const burstVelocity = [];
  for (let index = 0; index < burstCount; index += 1) {
    burst.geometry.attributes.aColor.array.set(burstColors[index % burstColors.length], index * 3);
    const angle = index * 2.399;
    const speed = .5 + ((index * 37) % 17) / 17 * 1.3;
    burstVelocity.push(new THREE.Vector3(Math.cos(angle) * speed * 1.2, Math.sin(angle) * speed + .45, ((index * 13) % 7 - 3) * .08));
  }
  burst.geometry.attributes.aColor.needsUpdate = true;
  burst.material.uniforms.uOpacity.value = 0;
  burst.points.position.y = STAR_Y;
  tree.add(burst.points);

  scene.add(treeCenter);
  treeCenter.visible = false;

  let frame = 0;
  let previousTime = 0;
  let disposed = false;
  let snowPaused = reducedMotion;
  let pointerX = 0, pointerY = 0, targetPointerX = 0, targetPointerY = 0;
  let ceremonyStarted = 0;
  let ceremonyActive = false;
  let ceremonyResolve = null;
  let ceremonyOnState = null;
  let ceremonyState = "IDLE";
  const ceremonyScale = reducedMotion ? .3 : 1;
  const ceremonyTimes = {
    DARKEN: 0, SPIRIT_APPEARS: 900, TREE_FORMING: 1500,
    STAR_FORMING: 5400, STAR_BURST: 6300, MESSAGE_REVEAL: 6900, GIFT_SECTION: 10400,
  };
  let selectedGift = -1;
  let giftSectionElement = null;
  let giftAnchorElements = [];
  const scratch = new THREE.Vector3();

  function giftWorldPoint(clientX, clientY, z) {
    const rayPoint = new THREE.Vector3(
      (clientX / window.innerWidth) * 2 - 1,
      1 - (clientY / window.innerHeight) * 2,
      .5,
    ).unproject(camera);
    const direction = rayPoint.sub(camera.position).normalize();
    const distance = (z - camera.position.z) / direction.z;
    return camera.position.clone().addScaledVector(direction, distance);
  }

  function updateGiftLayout() {
    if (!giftSectionElement) return;
    const root = canvas.closest(".christmas-world");
    const bounds = giftSectionElement.getBoundingClientRect();
    const inViewport = bounds.bottom > 0 && bounds.top < window.innerHeight;
    // Los regalos nunca se dibujan encima del encabezado fijo.
    const header = document.querySelector(".christmas-header")?.getBoundingClientRect();
    const headerBottom = header && header.height ? Math.max(0, header.bottom) : 0;
    const clipTop = inViewport ? THREE.MathUtils.clamp(Math.max(bounds.top, headerBottom), 0, window.innerHeight) : window.innerHeight;
    const clipBottom = inViewport ? THREE.MathUtils.clamp(window.innerHeight - bounds.bottom, 0, window.innerHeight) : 0;
    root?.style.setProperty("--gift-clip-top", `${clipTop}px`);
    root?.style.setProperty("--gift-clip-bottom", `${clipBottom}px`);
    giftStage.visible = inViewport && !ceremonyActive;
    root?.classList.toggle("is-gifts-front", giftStage.visible);
    camera.updateMatrixWorld(true);
    const smallScreen = window.innerWidth <= 700;
    const scale = smallScreen ? .4 : .5;
    gifts.forEach((gift, index) => {
      const anchor = giftAnchorElements[index];
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const point = giftWorldPoint(rect.left + rect.width / 2, rect.top + (smallScreen ? 44 : 62), gift.userData.baseZ);
      gift.userData.layoutX = point.x;
      gift.userData.layoutY = point.y;
      gift.userData.baseScale = scale;
    });
    if (!frame) renderOnce();
  }

  function resize() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const pixelScale = height * renderer.getPixelRatio() / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    [...snow, burst, fireflies].forEach((layer) => { layer.material.uniforms.uScale.value = pixelScale; });
    const visibleHeight = 2 * 40 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    shade.scale.set(visibleHeight * camera.aspect * 1.2, visibleHeight * 1.2, 1);
    // El árbol se aleja en pantallas estrechas para que quepa entero sobre el mensaje.
    const treeDistance = 10.5 / Math.min(1, Math.sqrt(camera.aspect / 1.1));
    tree.position.set(0, treeDistance * .07, -treeDistance);
    updateGiftLayout();
  }

  function renderOnce() {
    if (disposed) return;
    placeGifts(performance.now());
    renderer.render(scene, camera);
  }

  function driftSnow(delta, time) {
    if (snowPaused) return;
    for (const layer of snow) {
      const { positions, speeds, sway } = layer;
      for (let index = 0; index < speeds.length; index += 1) {
        const offset = index * 3;
        positions[offset + 1] -= speeds[index] * delta;
        positions[offset] += Math.sin(time * .0005 + sway[index]) * .12 * delta;
        if (positions[offset + 1] < -layer.spreadY / 2) {
          positions[offset + 1] = layer.spreadY / 2;
          positions[offset] = (Math.random() - .5) * layer.spreadX;
        }
      }
      layer.geometry.attributes.position.needsUpdate = true;
      layer.material.uniforms.uTime.value = time * .001;
    }
  }

  function placeGifts(time) {
    gifts.forEach((gift, index) => {
      const data = gift.userData;
      gift.position.set(data.layoutX, data.layoutY, data.baseZ);
      gift.scale.setScalar(data.baseScale);
      gift.rotation.y = (index - 1) * -.18 + Math.sin(time * .0006 + index) * (reducedMotion ? 0 : .04);
      gift.rotation.x = .18;
      const since = data.openedAt < 0 ? Infinity : (time - data.openedAt) / 1000;
      const selected = index === selectedGift;
      // La tapa salta, gira y queda apoyada; la caja se aplasta un instante.
      let lift = 0, tilt = 0, roll = 0, squash = 1;
      if (data.opened) {
        const pop = reducedMotion ? 1 : eased(since / .28);
        const settle = reducedMotion ? 1 : eased((since - .28) / .7);
        const bounce = reducedMotion ? 0 : Math.sin(Math.min(since, 1.2) * 9) * Math.exp(-since * 3.2) * .06;
        const restLift = selected ? .04 : .1;
        lift = THREE.MathUtils.lerp(.62 * pop, restLift, settle) + bounce;
        tilt = THREE.MathUtils.lerp(-.4 * pop, selected ? -1.8 : -.38, settle);
        roll = THREE.MathUtils.lerp(.18 * pop, selected ? .05 : .08, settle) * (index % 2 ? -1 : 1);
        squash = reducedMotion ? 1 : 1 - Math.sin(Math.min(1, since / .32) * Math.PI) * .12;
      }
      data.inside.visible = data.opened;
      const shine = selected && data.opened ? eased((since - .15) / .6) : 0;
      data.glow.material.opacity = shine * (reducedMotion ? .8 : .7 + Math.sin(time * .004) * .15);
      data.glow.scale.setScalar(Math.max(.001, shine * 1.1));
      data.glow.material.rotation = reducedMotion ? 0 : time * .0004;
      data.lidPivot.position.y = data.height * .5 - .03 + lift;
      data.lidPivot.rotation.x = tilt;
      data.lidPivot.rotation.z = roll;
      data.body.scale.set(2 - squash, squash, 2 - squash);
      data.body.position.y = -(1 - squash) * data.height * .5;
    });
  }

  function draw(time) {
    frame = 0;
    if (disposed || document.hidden) return;
    const delta = Math.min((time - previousTime) / 1000 || 0, .05);
    previousTime = time;
    pointerX = THREE.MathUtils.damp(pointerX, targetPointerX, 1.4, delta);
    pointerY = THREE.MathUtils.damp(pointerY, targetPointerY, 1.4, delta);
    if (!giftStage.visible) {
      camera.position.x = pointerX * .2;
      camera.position.y = -pointerY * .1;
    } else {
      camera.position.set(0, 0, 0);
    }
    camera.lookAt(camera.position.x * .2, camera.position.y * .2, -12);
    camera.updateMatrixWorld(true);

    if (ceremonyActive) runCeremony(time);
    placeGifts(time);
    driftSnow(delta, time);
    renderer.render(scene, camera);
    if (!reducedMotion || ceremonyActive) frame = requestAnimationFrame(draw);
  }

  function runCeremony(time) {
    const elapsed = (time - ceremonyStarted) / ceremonyScale;
    const stage = elapsed >= ceremonyTimes.GIFT_SECTION ? "GIFT_SECTION"
      : elapsed >= ceremonyTimes.MESSAGE_REVEAL ? "MESSAGE_REVEAL"
      : elapsed >= ceremonyTimes.STAR_BURST ? "STAR_BURST"
      : elapsed >= ceremonyTimes.STAR_FORMING ? "STAR_FORMING"
      : elapsed >= ceremonyTimes.TREE_FORMING ? "TREE_FORMING"
      : elapsed >= ceremonyTimes.SPIRIT_APPEARS ? "SPIRIT_APPEARS" : "DARKEN";
    if (stage !== ceremonyState) {
      ceremonyState = stage;
      ceremonyOnState?.(stage);
    }
    shade.material.opacity = eased(elapsed / 1100) * .78;
    animateTree(elapsed, time);

    if (stage === "GIFT_SECTION") {
      ceremonyActive = false;
      ceremonyResolve?.();
      ceremonyResolve = null;
    }
  }

  // Todo el árbol se deriva del tiempo transcurrido: se puede reiniciar o
  // saltar a cualquier instante sin estado acumulado.
  function animateTree(elapsed, time) {
    const T = ceremonyTimes;
    const motion = reducedMotion ? 0 : 1;
    const climb = eased((elapsed - T.TREE_FORMING) / (T.STAR_FORMING - T.TREE_FORMING));
    const sinceBurst = elapsed - T.STAR_BURST;

    // Estrella guía con su estela.
    const guideIn = eased((elapsed - T.SPIRIT_APPEARS) / 600);
    const guideOut = 1 - eased((elapsed - T.STAR_FORMING) / 400);
    guide.material.opacity = guideIn * guideOut;
    guidePosition(climb, guide.position);
    guideGlow.position.copy(guide.position);
    guideGlow.material.opacity = guide.material.opacity * .55;
    guideGlow.scale.setScalar(1.3 + Math.sin(time * .008) * .15 * motion);
    guide.material.rotation = time * .002 * motion;
    guide.scale.setScalar(.62 + Math.sin(time * .006) * .08 * motion);
    trail.forEach((sprite, index) => {
      guidePosition(Math.max(0, climb - (index + 1) * .016), sprite.position);
      sprite.material.opacity = guide.material.opacity * (1 - index / trail.length) * .7 * (climb > 0 ? 1 : 0);
    });

    // Montículo, tronco y pisos: cada piso brota girando y rebota un poco.
    const moundIn = Math.max(.001, eased(elapsed / 1400));
    mound.scale.set(MOUND.x * moundIn, MOUND.y, MOUND.z * moundIn);
    trunk.scale.set(1, Math.max(.001, eased(climb / .12)), 1);
    tiers.forEach((tier) => {
      const t = (climb - tier.reveal) / .24;
      const pop = Math.max(.001, backOut(t));
      const settle = eased(t);
      tier.mesh.scale.set(pop, Math.max(.001, settle * (.7 + .3 * pop)), pop);
      tier.mesh.position.y = tier.y - (1 - settle) * .35;
      tier.mesh.rotation.y = tier.twist + (1 - settle) * 1.6 * motion;
    });

    // Guirnalda: aparece cuenta a cuenta detrás de la guía.
    let shown = 0;
    while (shown < BEAD_COUNT && beadReveal[shown] < climb - .05) shown += 1;
    beads.count = shown;

    // Luces: se encienden al paso de la guía; al estallar la estrella una ola
    // de brillo baja desde la punta y después titilan cada una a su ritmo.
    let lit = 0;
    bulbs.forEach((bulb) => {
      const on = eased((climb - bulb.reveal - .03) / .06);
      lit += on;
      const twinkle = motion ? .5 + .5 * Math.sin(time * .0035 + bulb.phase) : .7;
      const wave = sinceBurst > 0 ? Math.exp(-((((sinceBurst / 700) - (1 - bulb.t)) * 4) ** 2)) : 0;
      const level = on * (.45 + .4 * twinkle + .9 * wave);
      bulb.mesh.scale.setScalar(Math.max(.001, on * (.85 + .25 * twinkle + .3 * wave)));
      bulb.glow.material.opacity = Math.min(1, level * .8);
      bulb.glow.scale.setScalar(Math.max(.001, .24 + level * .22));
    });
    lit /= BULB_COUNT;

    // Bolas: caen, rebotan y quedan meciéndose.
    const formDuration = T.STAR_FORMING - T.TREE_FORMING;
    ornaments.forEach((ornament) => {
      const age = elapsed - (T.TREE_FORMING + ornament.start * formDuration);
      const t = age / 480;
      const drop = eased(t);
      ornament.pivot.scale.setScalar(Math.max(.001, backOut(t)));
      ornament.pivot.position.y = ornament.y + (1 - drop) * .45;
      const swing = age > 0 ? Math.sin(age * .011) * .45 * Math.exp(-age / 650) : 0;
      ornament.pivot.rotation.z = motion * (swing + Math.sin(time * .0016 + ornament.phase) * .06);
      ornament.pivot.rotation.x = motion * Math.sin(time * .0013 + ornament.phase * 1.3) * .04;
    });

    // Estrella: entra girando, se enciende con un destello y una onda de luz.
    const starT = (elapsed - T.STAR_FORMING) / 750;
    const starIn = eased(starT);
    const ignite = sinceBurst >= 0 ? Math.exp(-sinceBurst / 450) : 0;
    treeStar.scale.setScalar(Math.max(.001, backOut(starT) * (1 + ignite * .25)));
    treeStar.rotation.y = motion * ((1 - starIn) * TAU * 1.25 + Math.sin(time * .0012) * .28);
    starCore.material.opacity = starIn * (.75 + .15 * Math.sin(time * .004) * motion) + ignite * .25;
    starCore.scale.setScalar(.6 + starIn * .7 + ignite * 1.2);
    starHalo.material.opacity = starIn * .4;
    starHalo.material.rotation = -time * .0003 * motion;
    starHalo.scale.setScalar(1.5 + Math.sin(time * .003) * .1 * motion);
    starRays.material.opacity = eased((sinceBurst + 250) / 500) * (.62 + .15 * Math.sin(time * .003) * motion) + ignite * .35;
    starRays.material.rotation = time * .00015 * motion;
    starRays.scale.setScalar(2.5 + ignite * 1.6 + Math.sin(time * .002) * .12 * motion);
    const ring = THREE.MathUtils.clamp(sinceBurst / 1100, 0, 1);
    starRing.material.opacity = sinceBurst >= 0 && ring < 1 ? (1 - ring) * .9 : 0;
    starRing.scale.setScalar(.4 + eased(ring) * 5.5);

    aura.material.opacity = lit * .28 + starIn * .14 + ignite * .12;

    // Regalos: brotan uno tras otro al pie del árbol.
    presents.forEach((present, index) => {
      const t = (sinceBurst - 150 - index * 170) / 520;
      present.group.scale.setScalar(Math.max(.001, backOut(t)));
      present.group.position.y = present.y + (1 - eased(t)) * .5;
    });

    // Luciérnagas en espiral alrededor del pino.
    const fly = eased(sinceBurst / 900);
    fireflies.material.uniforms.uOpacity.value = fly * .95;
    if (fly > 0) {
      const positions = fireflies.positions;
      for (let index = 0; index < fireflyCount; index += 1) {
        const speed = fireflies.speeds[index];
        const rise = ((time * .00006 * speed * motion) + index / fireflyCount) % 1;
        const y = -1.5 + rise * 3.4;
        const angle = fireflies.sway[index] + time * .0005 * speed * motion;
        const radius = surfaceRadius(y) + .3 + Math.sin(time * .002 + index) * .12 * motion;
        positions[index * 3] = Math.cos(angle) * radius;
        positions[index * 3 + 1] = y;
        positions[index * 3 + 2] = Math.sin(angle) * radius;
      }
      fireflies.geometry.attributes.position.needsUpdate = true;
      fireflies.material.uniforms.uTime.value = time * .001;
    }

    if (sinceBurst >= 0) {
      const burstAge = sinceBurst / 1000;
      const positions = burst.positions;
      const travel = 1 - Math.exp(-2.2 * burstAge);
      for (let index = 0; index < burstCount; index += 1) {
        const velocity = burstVelocity[index];
        positions[index * 3] = velocity.x * travel * 1.6 + Math.sin(burstAge * 2 + index) * .05;
        positions[index * 3 + 1] = velocity.y * travel * 1.4 - burstAge * burstAge * .22;
        positions[index * 3 + 2] = velocity.z * travel;
      }
      burst.geometry.attributes.position.needsUpdate = true;
      burst.material.uniforms.uTime.value = time * .001;
      burst.material.uniforms.uOpacity.value = 1 - eased((burstAge - 1.4) / 1.6);
    }
    // Un giro lento deja ver la guirnalda y las luces dando la vuelta.
    tree.rotation.y = motion ? elapsed * .00007 - .35 : 0;
  }

  function wake() {
    if (!document.hidden && !frame && (!reducedMotion || ceremonyActive)) frame = requestAnimationFrame(draw);
  }
  function sleep() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }
  function visibilityChange() { document.hidden ? sleep() : wake(); }
  function pointerMove(event) {
    targetPointerX = (event.clientX / window.innerWidth - .5) * 2;
    targetPointerY = (event.clientY / window.innerHeight - .5) * 2;
  }
  function pointerLeave() { targetPointerX = 0; targetPointerY = 0; }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("scroll", updateGiftLayout, { passive: true });
  window.addEventListener("pointermove", pointerMove, { passive: true });
  window.addEventListener("blur", pointerLeave);
  document.addEventListener("visibilitychange", visibilityChange);
  resize();
  if (reducedMotion) renderOnce(); else wake();

  return {
    setGiftAnchors(section, anchors) {
      giftSectionElement = section;
      giftAnchorElements = anchors;
      updateGiftLayout();
    },
    giftScreenPosition(index) {
      const gift = gifts[index];
      if (!gift) return null;
      gift.updateMatrixWorld(true);
      const point = gift.localToWorld(scratch.set(0, .3, 0)).project(camera);
      return { x: (point.x + 1) / 2 * window.innerWidth, y: (1 - point.y) / 2 * window.innerHeight };
    },
    selectGift(index) {
      selectedGift = index;
      const gift = gifts[index];
      if (gift) {
        gift.userData.opened = true;
        gift.userData.openedAt = performance.now();
      }
      updateGiftLayout();
      if (reducedMotion) renderOnce();
    },
    playGreeting(onState = null) {
      treeCenter.visible = true;
      giftStage.visible = false;
      animateTree(0, performance.now());
      burst.material.uniforms.uOpacity.value = 0;
      burst.positions.fill(0);
      burst.geometry.attributes.position.needsUpdate = true;
      shade.material.opacity = 0;
      ceremonyStarted = performance.now();
      ceremonyActive = true;
      ceremonyState = "IDLE";
      ceremonyOnState = onState;
      wake();
      return new Promise((resolve) => { ceremonyResolve = resolve; });
    },
    endGreeting() {
      treeCenter.visible = false;
      shade.material.opacity = 0;
      ceremonyActive = false;
      ceremonyOnState = null;
      updateGiftLayout();
      renderOnce();
    },
    setSnowPaused(value) {
      snowPaused = Boolean(value);
      if (!snowPaused) wake();
    },
    dispose() {
      disposed = true;
      sleep();
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", updateGiftLayout);
      window.removeEventListener("pointermove", pointerMove);
      window.removeEventListener("blur", pointerLeave);
      document.removeEventListener("visibilitychange", visibilityChange);
      gifts.forEach((gift) => gift.userData.textures.forEach((texture) => texture.dispose()));
      [...flakeTextures, ...ornamentTextures, sparkleTexture, starRaysTexture, glowTexture, raysTexture, ringTexture, ramp].forEach((texture) => texture.dispose());
      const geometries = new Set();
      const materials = new Set();
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        const list = Array.isArray(object.material) ? object.material : [object.material];
        list.filter(Boolean).forEach((material) => materials.add(material));
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      renderer.dispose();
    },
  };
}
