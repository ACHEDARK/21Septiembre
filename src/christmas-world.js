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
  const tiers = [];
  const tierMaterialLight = new THREE.MeshToonMaterial({ color: 0x3f8a63, gradientMap: ramp });
  const tierMaterialDark = new THREE.MeshToonMaterial({ color: 0x2c6a4f, gradientMap: ramp });
  const snowMaterial = new THREE.MeshToonMaterial({ color: 0xf3f6fb, gradientMap: ramp });
  const tierCount = 5;
  for (let index = 0; index < tierCount; index += 1) {
    const fraction = index / (tierCount - 1);
    const radius = .55 + fraction * 1.15;
    const height = .95 + fraction * .25;
    const y = 1.25 - fraction * 2.05;
    // Cono con borde ondulado: los pisos del pino se leen como recortes de papel.
    const geometry = new THREE.ConeGeometry(radius, height, 28, 1);
    const positions = geometry.attributes.position;
    for (let vertex = 0; vertex < positions.count; vertex += 1) {
      if (positions.getY(vertex) < 0) {
        const angle = Math.atan2(positions.getZ(vertex), positions.getX(vertex));
        positions.setY(vertex, positions.getY(vertex) - Math.abs(Math.sin(angle * 4.5)) * .1);
      }
    }
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, index % 2 ? tierMaterialDark : tierMaterialLight);
    mesh.position.y = y;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(radius * .36, height * .32, 20), snowMaterial);
    cap.position.y = height * .34;
    if (index > 0) mesh.add(cap);
    tree.add(mesh);
    tiers.push({ mesh, y, reveal: .1 + (tierCount - 1 - index) / tierCount * .7 });
  }
  const topCap = new THREE.Mesh(new THREE.ConeGeometry(.2, .3, 20), snowMaterial);
  topCap.position.y = 1.62;
  tiers[0].mesh.add(topCap);
  topCap.position.set(0, .34, 0);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.14, .2, .55, 12), new THREE.MeshToonMaterial({ color: 0x6b4430, gradientMap: ramp }));
  trunk.position.y = -1.5;
  tree.add(trunk);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, Math.PI / 2), snowMaterial);
  mound.scale.set(1.9, .28, 1);
  mound.position.y = -1.78;
  tree.add(mound);

  const bulbs = [];
  const bulbGeometry = new THREE.SphereGeometry(.055, 12, 8);
  const bulbColors = [0xffd56b, 0xe2574c, 0x8fd0b0, 0xfff1c4, 0xe98fb0];
  for (let index = 0; index < 34; index += 1) {
    const progress = (index + .5) / 34;
    const angle = index * 2.399;
    const y = 1.35 - progress * 2.55;
    const radius = (.18 + progress * 1.45) * .92;
    const bulb = new THREE.Mesh(bulbGeometry, new THREE.MeshBasicMaterial({ color: bulbColors[index % bulbColors.length] }));
    bulb.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    bulb.scale.setScalar(.001);
    tree.add(bulb);
    bulbs.push({ mesh: bulb, progress });
  }
  const ornaments = [];
  const ornamentColors = [0xc2363f, 0xf1c065, 0xf3f6fb, 0x6fa8d6];
  for (let index = 0; index < 16; index += 1) {
    const progress = .2 + index / 16 * .75;
    const angle = index * 2.399 + .9;
    const radius = (.2 + progress * 1.4) * .95;
    const ornament = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12),
      new THREE.MeshToonMaterial({ color: ornamentColors[index % ornamentColors.length], gradientMap: ramp }));
    ornament.position.set(Math.cos(angle) * radius, 1.3 - progress * 2.45, Math.sin(angle) * radius);
    ornament.scale.setScalar(.001);
    tree.add(ornament);
    ornaments.push({ mesh: ornament, progress });
  }

  const starShape = new THREE.Shape();
  for (let index = 0; index < 10; index += 1) {
    const angle = Math.PI * index / 5 - Math.PI / 2;
    const radius = index % 2 === 0 ? .3 : .14;
    const x = Math.cos(angle) * radius;
    const y = -Math.sin(angle) * radius;
    index === 0 ? starShape.moveTo(x, y) : starShape.lineTo(x, y);
  }
  starShape.closePath();
  const treeStar = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape, {
    depth: .08, bevelEnabled: true, bevelThickness: .04, bevelSize: .03, bevelSegments: 2,
  }), new THREE.MeshToonMaterial({ color: 0xf6c453, emissive: 0x6b4a10, gradientMap: ramp }));
  treeStar.geometry.center();
  treeStar.position.y = 1.92;
  treeStar.scale.setScalar(.001);
  tree.add(treeStar);
  const starHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: starRaysTexture, color: 0xffe3a0, transparent: true, opacity: 0, depthWrite: false,
  }));
  starHalo.position.y = 1.92;
  starHalo.scale.setScalar(1.6);
  tree.add(starHalo);

  // La estrella guía y una estela corta de destellos dibujados.
  const guide = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkleTexture, color: 0xffe3a0, transparent: true, opacity: 0, depthWrite: false }));
  guide.scale.setScalar(.7);
  tree.add(guide);
  const trail = Array.from({ length: 7 }, (_, index) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkleTexture, color: 0xfff1c4, transparent: true, opacity: 0, depthWrite: false }));
    sprite.scale.setScalar(.42 - index * .04);
    tree.add(sprite);
    return sprite;
  });
  const guidePosition = (t, target) => {
    const angle = t * TAU * 2.6;
    const radius = (1 - t) * 1.55 + .05;
    return target.set(Math.cos(angle) * radius, -1.5 + t * 3.42, Math.sin(angle) * radius + .4);
  };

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
  burst.points.position.y = 1.92;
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
    [...snow, burst].forEach((layer) => { layer.material.uniforms.uScale.value = pixelScale; });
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

    // La estrella guía sube en espiral; a su paso crecen los pisos del pino.
    const climb = eased((elapsed - ceremonyTimes.TREE_FORMING) / (ceremonyTimes.STAR_FORMING - ceremonyTimes.TREE_FORMING));
    const guideIn = eased((elapsed - ceremonyTimes.SPIRIT_APPEARS) / 600);
    const guideOut = 1 - eased((elapsed - ceremonyTimes.STAR_FORMING) / 400);
    guide.material.opacity = guideIn * guideOut;
    guidePosition(climb, guide.position);
    guide.material.rotation = time * .002;
    guide.scale.setScalar(.62 + Math.sin(time * .006) * .08);
    trail.forEach((sprite, index) => {
      guidePosition(Math.max(0, climb - (index + 1) * .018), sprite.position);
      sprite.material.opacity = guide.material.opacity * (1 - index / trail.length) * .7 * (climb > 0 ? 1 : 0);
    });
    tiers.forEach((tier) => {
      const grow = eased((climb - tier.reveal * .9) / .2);
      tier.mesh.scale.set(Math.max(.001, grow), Math.max(.001, grow * (.6 + grow * .4)), Math.max(.001, grow));
    });
    const trunkIn = eased(climb / .12);
    trunk.scale.set(1, Math.max(.001, trunkIn), 1);
    mound.scale.set(1.9 * Math.max(.001, eased(elapsed / 1400)), .28, 1);
    bulbs.forEach((bulb, index) => {
      const on = eased((climb - (1 - bulb.progress) * .85) / .12);
      const twinkle = reducedMotion ? 1 : .85 + .15 * Math.sin(time * .004 + index * 1.7);
      bulb.mesh.scale.setScalar(Math.max(.001, on * twinkle));
    });
    ornaments.forEach((ornament) => {
      const on = eased((elapsed - ceremonyTimes.STAR_FORMING - ornament.progress * 500) / 450);
      ornament.mesh.scale.setScalar(Math.max(.001, on));
    });
    const starIn = eased((elapsed - ceremonyTimes.STAR_FORMING) / 600);
    const starPop = starIn < 1 ? starIn * (1 + Math.sin(starIn * Math.PI) * .35) : 1;
    treeStar.scale.setScalar(Math.max(.001, starPop));
    treeStar.rotation.y = Math.sin(time * .0012) * .3;
    starHalo.material.opacity = starIn * (.55 + Math.sin(time * .003) * .12);
    starHalo.material.rotation = time * .0002;

    const burstAge = (elapsed - ceremonyTimes.STAR_BURST) / 1000;
    if (burstAge >= 0) {
      const positions = burst.positions;
      for (let index = 0; index < burstCount; index += 1) {
        const velocity = burstVelocity[index];
        const travel = 1 - Math.exp(-2.2 * burstAge);
        positions[index * 3] = velocity.x * travel * 1.6 + Math.sin(burstAge * 2 + index) * .05;
        positions[index * 3 + 1] = velocity.y * travel * 1.4 - burstAge * burstAge * .22;
        positions[index * 3 + 2] = velocity.z * travel;
      }
      burst.geometry.attributes.position.needsUpdate = true;
      burst.material.uniforms.uTime.value = time * .001;
      burst.material.uniforms.uOpacity.value = 1 - eased((burstAge - 1.4) / 1.6);
    }
    tree.rotation.y = Math.sin(time * .0003) * .12;

    if (stage === "GIFT_SECTION") {
      ceremonyActive = false;
      ceremonyResolve?.();
      ceremonyResolve = null;
    }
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
      tiers.forEach((tier) => tier.mesh.scale.setScalar(.001));
      bulbs.forEach((bulb) => bulb.mesh.scale.setScalar(.001));
      ornaments.forEach((ornament) => ornament.mesh.scale.setScalar(.001));
      treeStar.scale.setScalar(.001);
      starHalo.material.opacity = 0;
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
      [...flakeTextures, sparkleTexture, starRaysTexture, ramp].forEach((texture) => texture.dispose());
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
