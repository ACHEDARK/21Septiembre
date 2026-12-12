// Los ositos en 3D para dos sorpresas: la osita vestida de pingüinita que cruza
// patinando y el oso que conduce el trineo con su reno.
// El modelo sale de blend/ositos.blend con scripts/blender/build_ositos.py y se
// descarga solo la primera vez que hace falta.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

const MODEL_URL = "assets/models/ositos-navidad.glb";
const DRACO_PATH = "assets/draco/";
const FOV = 30;
const CAMERA_Z = 10;
// Medidas del modelo en sus propias unidades.
const OSITA_HEIGHT = 1.32;
const SLEIGH_LENGTH = 3.4;
const SLEIGH_HEIGHT = 1.35;

let modelPromise = null;

function loadModel() {
  if (!modelPromise) {
    const draco = new DRACOLoader().setDecoderPath(DRACO_PATH);
    modelPromise = new GLTFLoader().setDRACOLoader(draco).loadAsync(MODEL_URL)
      .finally(() => draco.dispose());
    // Si falla, el siguiente intento vuelve a descargar.
    modelPromise.catch(() => { modelPromise = null; });
  }
  return modelPromise;
}

// three.js quita los puntos de los nombres de nodo ("mano.L" → "manoL").
function find(root, name) {
  return root.getObjectByName(name) || root.getObjectByName(name.replace(/\./g, ""));
}

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeIn = (t) => t * t * t;

function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.3, "rgba(255,255,255,.6)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Un lienzo WebGL a pantalla completa que existe solo mientras dura la sorpresa.
function createStage() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = "egg-stage-3d";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xeef3ff, 0x3a4262, 2.3));
  const key = new THREE.DirectionalLight(0xfff0dc, 2.1);
  key.position.set(-3, 5, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fc4ff, 1.3);
  rim.position.set(4, 2, -4);
  scene.add(rim);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
  camera.position.set(0, 0, CAMERA_Z);

  const view = { halfHeight: 1, halfWidth: 1, perPixel: 1 };
  const resize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    view.halfHeight = CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    view.halfWidth = view.halfHeight * camera.aspect;
    view.perPixel = (2 * view.halfHeight) / window.innerHeight;
  };
  resize();
  window.addEventListener("resize", resize);

  const glow = glowTexture();
  const projected = new THREE.Vector3();
  return {
    scene, view, glow,
    worldY: (pixelY) => view.halfHeight - pixelY * view.perPixel,
    toScreen(point) {
      projected.copy(point).project(camera);
      return { x: (projected.x + 1) / 2 * window.innerWidth, y: (1 - projected.y) / 2 * window.innerHeight };
    },
    render: () => renderer.render(scene, camera),
    dispose() {
      window.removeEventListener("resize", resize);
      scene.traverse((object) => { if (object.isSprite) object.material.dispose(); });
      glow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

// Destellos que se quedan atrás y se apagan.
function createTrail(stage, { color, size, count = 40, life = 900 }) {
  const sparks = Array.from({ length: count }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: stage.glow, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    stage.scene.add(sprite);
    return { sprite, born: -1, drift: 0 };
  });
  let next = 0;
  return {
    emit(position, time) {
      const spark = sparks[next++ % count];
      spark.sprite.position.copy(position);
      spark.born = time;
      spark.drift = (Math.random() - 0.5) * size;
    },
    update(time) {
      for (const spark of sparks) {
        if (spark.born < 0) continue;
        const age = (time - spark.born) / life;
        if (age >= 1) {
          spark.born = -1;
          spark.sprite.material.opacity = 0;
          continue;
        }
        spark.sprite.material.opacity = (1 - age) * 0.9;
        spark.sprite.scale.setScalar(size * (1 - age * 0.6));
        spark.sprite.position.y -= size * 0.012;
        spark.sprite.position.x += spark.drift * 0.01;
      }
    },
  };
}

function speechBubble(text) {
  const bubble = document.createElement("p");
  bubble.className = "egg-bear-bubble sb-hand";
  bubble.textContent = text;
  bubble.setAttribute("role", "status");
  document.body.append(bubble);
  return bubble;
}

// Bucle de animación con duración fija; se pausa solo si la pestaña se oculta.
function playFor(duration, frame) {
  return new Promise((resolve) => {
    let elapsed = 0;
    let last = performance.now();
    const tick = (now) => {
      const step = Math.min(Math.max(now - last, 0), 50);
      last = now;
      elapsed += step;
      frame(Math.min(elapsed, duration), step / 1000);
      if (elapsed >= duration) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

export function createBears({ reducedMotion }) {
  const busy = new Set();

  async function perform(name, run) {
    if (busy.has(name)) return true;
    busy.add(name);
    let stage = null;
    try {
      const gltf = await loadModel();
      stage = createStage();
      if (!stage) return false;
      await run(stage, gltf);
      return true;
    } catch (error) {
      console.warn("No se pudieron mostrar los ositos en 3D.", error);
      return false;
    } finally {
      stage?.dispose();
      busy.delete(name);
    }
  }

  // ---------- La pingüinita patinadora ----------
  const skate = ({ onWave } = {}) => perform("skate", async (stage, gltf) => {
    const root = find(gltf.scene, "Pinguinita");
    const { view } = stage;
    stage.scene.add(root);
    const heightPx = Math.min(210, window.innerHeight * 0.27, window.innerWidth * 0.45);
    const scale = (heightPx * view.perPixel) / OSITA_HEIGHT;
    root.scale.setScalar(scale);
    const groundY = -view.halfHeight + 18 * view.perPixel;
    const startX = -view.halfWidth - scale * 0.8;
    const endX = view.halfWidth + scale * 0.8;

    const mixer = new THREE.AnimationMixer(root);
    const skating = mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, "Patinar"));
    const waving = mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, "Saludar"));
    const trail = createTrail(stage, { color: 0xdff1ff, size: 0.09 * scale / 0.5 });
    const bubble = speechBubble("¡Feliz Navidad!");
    const feet = new THREE.Vector3();
    const head = new THREE.Vector3();
    const T = reducedMotion
      ? { in: 0, spin: 0, wave: 0, out: 4200, end: 4200 }
      : { in: 2600, spin: 3500, wave: 3500, out: 5900, end: 8400 };
    let waved = false;
    let returned = false;
    let lastSpark = 0;
    if (!reducedMotion) skating.play();

    await playFor(T.end, (time, delta) => {
      let x = 0;
      let turn = 0;
      if (time < T.in) {
        x = THREE.MathUtils.lerp(startX, 0, easeOut(time / T.in));
        turn = 0.55;
      } else if (time < T.spin) {
        turn = 0.55 + easeInOut((time - T.in) / (T.spin - T.in)) * (Math.PI * 2 - 0.55);
      } else if (time >= T.out && !reducedMotion) {
        const leave = clamp01((time - T.out) / (T.end - T.out));
        x = THREE.MathUtils.lerp(0, endX, easeIn(leave));
        turn = 0.55 * clamp01(leave * 3);
      }
      const moving = !reducedMotion && (time < T.in || time >= T.out);
      root.position.set(x, groundY + (moving ? Math.abs(Math.sin(time * 0.006)) * 0.03 * scale : 0), 0);
      root.rotation.y = turn;

      if (time >= T.wave && !waved) {
        waved = true;
        bubble.classList.add("is-shown");
        onWave?.();
        if (!reducedMotion) {
          waving.reset().play();
          skating.crossFadeTo(waving, 0.35, false);
        }
      }
      if (time >= T.out && !returned) {
        returned = true;
        bubble.classList.remove("is-shown");
        if (!reducedMotion) {
          skating.reset().play();
          waving.crossFadeTo(skating, 0.35, false);
        }
      }
      if (moving && time - lastSpark > 55) {
        lastSpark = time;
        trail.emit(feet.set(x - 0.1 * scale, groundY + 0.02 * scale, 0.2 * scale), time);
      }
      if (time >= T.in && time < T.spin && time - lastSpark > 40) {
        lastSpark = time;
        const angle = Math.random() * Math.PI * 2;
        trail.emit(feet.set(Math.cos(angle) * 0.35 * scale, groundY + 0.05 * scale, Math.sin(angle) * 0.35 * scale), time);
      }
      trail.update(time);
      mixer.update(delta);
      const tip = stage.toScreen(head.set(x, groundY + OSITA_HEIGHT * scale * 1.02, 0));
      bubble.style.transform = `translate(${tip.x}px, ${tip.y}px)`;
      stage.render();
    });

    mixer.stopAllAction();
    mixer.uncacheRoot(root);
    // Se devuelve al modelo cargado para poder repetir la sorpresa.
    gltf.scene.add(root);
    bubble.remove();
  });

  // ---------- El oso conduce el trineo ----------
  const fly = ({ skyY = window.innerHeight * 0.22 } = {}) => perform("fly", async (stage, gltf) => {
    const root = find(gltf.scene, "Trineo");
    const { view } = stage;
    stage.scene.add(root);
    const lengthPx = Math.min(480, window.innerWidth * 0.58);
    const scale = (lengthPx * view.perPixel) / SLEIGH_LENGTH;
    root.scale.setScalar(scale);
    // En la cima del vuelo el trineo pasa a la altura de la luna, sin tapar el encabezado.
    const heightPx = (SLEIGH_HEIGHT * scale) / view.perPixel;
    const headerBottom = document.querySelector(".christmas-header")?.getBoundingClientRect().bottom ?? 0;
    const peakY = stage.worldY(Math.max(skyY + 40, headerBottom + heightPx + 24));
    const startX = -view.halfWidth - 2.6 * scale;
    const endX = view.halfWidth + 1.1 * scale;

    const bear = find(root, "Oso");
    const mixer = new THREE.AnimationMixer(bear);
    const driving = mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, "Conducir"));
    const waving = mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, "SaludarTrineo"));
    const reindeer = find(root, "Reno");
    const reindeerBaseY = reindeer.position.y;
    const legs = ["Reno_PataDI", "Reno_PataDD", "Reno_PataTI", "Reno_PataTD"].map((name) => find(root, name));
    const legPhase = [0, Math.PI, Math.PI / 2, Math.PI * 1.5];
    const hands = [find(bear, "mano.L"), find(bear, "mano.R")].filter(Boolean);
    const harness = find(root, "Reno_Riendas");
    const nose = find(root, "Reno_Nariz");
    const noseGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: stage.glow, color: 0xff5a4a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    noseGlow.scale.setScalar(0.3);
    nose?.add(noseGlow);
    const reinMaterial = new THREE.MeshBasicMaterial({ color: 0xe8b54a });
    const reinGeometry = new THREE.CylinderGeometry(1, 1, 1, 6);
    const reins = hands.map(() => {
      const mesh = new THREE.Mesh(reinGeometry, reinMaterial);
      stage.scene.add(mesh);
      return mesh;
    });
    const trail = createTrail(stage, { color: 0xffe3a0, size: 0.16 * scale / 0.5, count: 60, life: 1300 });
    const bubble = speechBubble("¡Voy con los regalos!");
    const from = new THREE.Vector3();
    const to = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const point = new THREE.Vector3();
    const duration = reducedMotion ? 4200 : 7600;
    const waveStart = reducedMotion ? 0 : duration * 0.4;
    const waveEnd = reducedMotion ? duration : waveStart + 2400;
    let waved = false;
    let resumed = false;
    let lastSpark = 0;
    if (!reducedMotion) driving.play();

    await playFor(duration, (time, delta) => {
      const u = time / duration;
      const x = reducedMotion ? -0.6 * scale : THREE.MathUtils.lerp(startX, endX, u);
      const dip = reducedMotion ? 0 : (1 - Math.sin(u * Math.PI)) * 0.8 * scale;
      const bob = reducedMotion ? 0 : Math.sin(time * 0.004) * 0.06 * scale;
      root.position.set(x, peakY - dip + bob, 0);
      root.rotation.set(0, -0.3, reducedMotion ? 0 : Math.cos(u * Math.PI) * 0.1);
      if (!reducedMotion) {
        reindeer.position.y = reindeerBaseY + Math.abs(Math.sin(time * 0.007)) * 0.08;
        legs.forEach((leg, index) => { if (leg) leg.rotation.z = Math.sin(time * 0.014 + legPhase[index]) * 0.6; });
      }
      noseGlow.material.opacity = 0.55 + Math.sin(time * 0.006) * 0.3;

      if (time >= waveStart && !waved) {
        waved = true;
        bubble.classList.add("is-shown");
        if (!reducedMotion) {
          waving.reset().play();
          driving.crossFadeTo(waving, 0.3, false);
        }
      }
      if (time >= waveEnd && !resumed) {
        resumed = true;
        bubble.classList.remove("is-shown");
        if (!reducedMotion) {
          driving.reset().play();
          waving.crossFadeTo(driving, 0.3, false);
        }
      }
      mixer.update(delta);
      root.updateMatrixWorld(true);

      // Riendas: del puño del oso al arnés del reno.
      hands.forEach((hand, index) => {
        hand.getWorldPosition(from);
        harness.getWorldPosition(to);
        to.z += (index ? -0.12 : 0.12) * scale;
        const rein = reins[index];
        rein.position.copy(from).add(to).multiplyScalar(0.5);
        rein.quaternion.setFromUnitVectors(up, point.copy(to).sub(from).normalize());
        rein.scale.set(0.012 * scale, from.distanceTo(to), 0.012 * scale);
      });

      if (!reducedMotion && time - lastSpark > 45) {
        lastSpark = time;
        trail.emit(root.localToWorld(point.set(-0.9, 0.05 + Math.random() * 0.3, 0)), time);
      }
      trail.update(time);
      bear.localToWorld(point.set(0, 1.25, 0));
      const top = stage.toScreen(point);
      bubble.style.transform = `translate(${top.x}px, ${top.y}px)`;
      stage.render();
    });

    mixer.stopAllAction();
    mixer.uncacheRoot(bear);
    reindeer.position.y = reindeerBaseY;
    legs.forEach((leg) => leg?.rotation.set(0, 0, 0));
    nose?.remove(noseGlow);
    noseGlow.material.dispose();
    reinGeometry.dispose();
    reinMaterial.dispose();
    // Se devuelve al modelo cargado para poder repetir la sorpresa.
    gltf.scene.add(root);
    bubble.remove();
  });

  return { skate, fly, preload: () => loadModel().catch(() => null) };
}
