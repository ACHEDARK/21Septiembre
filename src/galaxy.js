import * as THREE from "three";
import { CONFIG, qualitySettings } from "./config.js";
import {
  paintComet,
  paintDaisy,
  paintHalo,
  paintHeart,
  paintParticleAtlas,
  paintPetal,
  paintPuffyStar,
  paintSky,
  paintStar,
  paintSunflower,
} from "./flores-textures.js";
const random = (a, b) => a + Math.random() * (b - a);
const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function toTexture(canvas, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}
// Tipos de partícula del atlas pintado (ver paintParticleAtlas).
const POLLEN = 0,
  PETAL = 1,
  SPARKLE = 2,
  BLOSSOM = 3;
function particleKind(r) {
  const x = Math.random();
  // El centro es más denso en polen; los brazos, en pétalos y florecitas.
  if (x < (r < 3 ? 0.46 : 0.26)) return POLLEN;
  if (x < 0.7) return PETAL;
  if (x < 0.87) return SPARKLE;
  return BLOSSOM;
}
export class Galaxy {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor("#0c0f2b");
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 180);
    this.camera.position.set(0, 0, 25);
    this.pointer = new THREE.Vector2(5, 5);
    this.raycaster = new THREE.Raycaster();
    this.quality = qualitySettings();
    this.time = 0;
    this.mode = "intro";
    this.textures = {
      sunflower: toTexture(paintSunflower(256)),
      hero: toTexture(paintSunflower(512, { petals: 26, seed: 21 })),
      daisy: toTexture(paintDaisy(256)),
      petal: toTexture(paintPetal(128)),
      star: toTexture(paintPuffyStar(256)),
      goldStar: toTexture(paintPuffyStar(128, { tinted: false, halo: false })),
      sparkle: toTexture(paintStar(128, 4)),
      sparkle8: toTexture(paintStar(128, 8)),
      heart: toTexture(paintHeart(128)),
      comet: toTexture(paintComet()),
      halo: toTexture(paintHalo()),
      // El atlas se muestrea en un ShaderMaterial sin conversión de color:
      // se deja en espacio sRGB tal cual para que los tonos pintados se respeten.
      atlas: toTexture(paintParticleAtlas(), false),
    };
    this.scene.background = toTexture(paintSky());
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.flowerGroup = new THREE.Group();
    this.scene.add(this.flowerGroup);
    this.bursts = [];
    this.createStars();
    this.resize();
  }
  // Cielo lejano: estrellas dibujadas de 4 y 8 puntas en lugar de puntos.
  createStars() {
    this.stars = new THREE.Group();
    const sets = [
      { count: 170, map: this.textures.sparkle, size: 0.75, color: 0xfff1cf },
      { count: 46, map: this.textures.sparkle8, size: 1.5, color: 0xffe6a8 },
    ];
    for (const set of sets) {
      const positions = [];
      for (let i = 0; i < set.count; i++)
        positions.push(random(-60, 60), random(-38, 38), random(-70, -12));
      const geo = new THREE.BufferGeometry();
      geo.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(positions, 3),
      );
      this.stars.add(
        new THREE.Points(
          geo,
          new THREE.PointsMaterial({
            map: set.map,
            size: set.size,
            color: set.color,
            transparent: true,
            opacity: 0.7,
            alphaTest: 0.02,
            depthWrite: false,
          }),
        ),
      );
    }
    this.scene.add(this.stars);
  }
  disposeObject(object) {
    object.traverse((child) => {
      child.geometry?.dispose();
      child.material?.dispose();
    });
  }
  clear() {
    for (const group of [this.group, this.flowerGroup]) {
      while (group.children.length) {
        const child = group.children[0];
        group.remove(child);
        this.disposeObject(child);
      }
    }
    for (const b of this.bursts) {
      this.scene.remove(b.mesh);
      this.disposeObject(b.mesh);
    }
    this.bursts = [];
  }
  sprite(map, options = {}) {
    return new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        ...options,
      }),
    );
  }
  start(special, name) {
    this.clear();
    this.special = special;
    this.time = 0;
    this.mode = "galaxy";
    this.quality = qualitySettings();
    this.name = name;
    const count = Math.floor(
      CONFIG.galaxyParticles * this.quality.factor * (special ? 1 : 0.78),
    );
    this.count = count;
    const positions = new Float32Array(count * 3),
      seeds = new Float32Array(count),
      kinds = new Float32Array(count),
      targets = new Float32Array(count * 3);
    const points = this.namePoints(name);
    for (let i = 0; i < count; i++) {
      const r = Math.pow(Math.random(), i % 4 === 0 ? 2.8 : 0.64) * 10.8,
        a =
          ((i % 5) / 5) * Math.PI * 2 +
          r * 0.66 +
          random(-0.38, 0.38) * (r / 10 + 0.2);
      positions.set(
        [Math.cos(a) * r, random(-0.36, 0.36) * (1 - r / 13), Math.sin(a) * r],
        i * 3,
      );
      seeds[i] = Math.random();
      kinds[i] = particleKind(r);
      const p = points[Math.floor((i / count) * points.length)];
      targets.set(
        [
          p.x + random(-0.014, 0.014),
          p.y + random(-0.014, 0.014),
          random(-0.07, 0.07),
        ],
        i * 3,
      );
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("seed", new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute("kind", new THREE.BufferAttribute(kinds, 1));
    geo.setAttribute("target", new THREE.BufferAttribute(targets, 3));
    this.uniforms = {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uMorph: { value: 0 },
      uBloom: { value: 0 },
      uFade: { value: 1 },
      uSpread: { value: 0 },
      uSpeed: { value: special ? 0.045 : 0.075 },
      uNameScale: { value: 1 },
      uDpr: { value: 1 },
      uPointer: { value: new THREE.Vector2(99, 99) },
      uAtlas: { value: this.textures.atlas },
    };
    // Cada partícula es un recorte del atlas pintado (polen, pétalo, destello o
    // florecita) que gira sobre sí mismo; al formar palabras se encoge para que
    // las letras de la constelación se lean nítidas.
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute float seed,kind;attribute vec3 target;uniform float uTime,uReveal,uMorph,uBloom,uSpread,uSpeed,uDpr,uNameScale;uniform vec2 uPointer;varying float vSeed,vRadius,vVisible,vKind,vAngle;void main(){vSeed=seed;vKind=kind;float r=length(position.xz);vRadius=r/11.;float a=atan(position.z,position.x)+uTime*uSpeed/(.45+r*.14);vec3 p=vec3(cos(a)*r,position.y,sin(a)*r);float flowerR=r*(.74+.23*cos(a*5.));p.x=mix(p.x,cos(a)*flowerR,uBloom);p.z=mix(p.z,sin(a)*flowerR,uBloom);p=vec3(p.x,p.y*.91-p.z*.42,p.y*.42+p.z*.91);p.xy+=normalize(p.xy-uPointer+vec2(.0001))*exp(-length(p.xy-uPointer)*1.2)*.35;p=mix(p,target*uNameScale,uMorph);p*=1.+uSpread*(1.+seed*2.);p.z+=uSpread*(seed-.5)*14.;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float base=kind<.5?3.4:kind<1.5?6.4:kind<2.5?5.6:8.6;float size=base*(.72+seed*.6)*mix(1.,mix(.8,1.,step(1.5,kind)*step(kind,2.5)),uMorph);gl_PointSize=clamp(size*uDpr*22./-mv.z,1.,40.);vAngle=seed*6.2831+uTime*(seed-.5)*.5;vVisible=step(seed,uReveal);}`,
      fragmentShader: `uniform sampler2D uAtlas;uniform float uTime,uFade,uMorph;varying float vSeed,vRadius,vVisible,vKind,vAngle;void main(){vec2 q=gl_PointCoord-.5;float c=cos(vAngle),s=sin(vAngle);q=mat2(c,-s,s,c)*q*1.12+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;vec2 cell=vec2(mod(vKind,2.),floor(vKind/2.));vec4 t=texture2D(uAtlas,vec2((cell.x+q.x)*.5,1.-(cell.y+q.y)*.5));vec3 tint=mix(vec3(1.05,1.02,.95),vec3(1.,.84,.68),clamp(vRadius,0.,1.));float twinkle=vKind>1.5&&vKind<2.5?.55+.45*sin(uTime*(1.2+vSeed*2.)+vSeed*40.):.9+.1*sin(uTime*(.5+vSeed)+vSeed*70.);float alpha=t.a*twinkle*vVisible*uFade;if(alpha<.03)discard;vec3 ink=mix(t.rgb*tint,vec3(1.,.93,.7)*(.82+.18*t.r),uMorph*.9);gl_FragColor=vec4(ink,min(1.,alpha*(1.+uMorph*.4)));}`,
    });
    this.particles = new THREE.Points(geo, material);
    this.particles.frustumCulled = false;
    this.group.add(this.particles);
    this.glow = this.sprite(this.textures.halo, {
      color: 0xffd485,
      blending: THREE.AdditiveBlending,
    });
    this.glow.scale.set(10, 4, 1);
    this.group.add(this.glow);
    this.flowers = [];
    const flowerCount = Math.floor(
      CONFIG.flowerCount * this.quality.flowers * (special ? 1 : 1.2),
    );
    for (let i = 0; i < flowerCount; i++) {
      const map =
        i > 0 && i % 7 === 0
          ? this.textures.petal
          : (!special && i % 3 === 0) || (special && i % 5 === 2)
            ? this.textures.daisy
            : this.textures.sunflower;
      const sprite = this.sprite(map);
      // Cada flor nace sobre uno de los brazos, en vez de flotar como un
      // adorno separado: comparte radio y fase con el polvo estelar.
      const r = random(2.7, 10.6),
        arm = i % 5,
        a = (arm / 5) * Math.PI * 2 + r * 0.66 + random(-0.22, 0.22);
      sprite.userData = {
        angle: a,
        r,
        arm,
        size: i === 0 ? 0.12 : random(0.3, 0.92),
        phase: random(0, 6),
        hidden: i === 0,
        born: false,
        index: i,
      };
      this.flowers.push(sprite);
      this.flowerGroup.add(sprite);
    }
    this.starMarkers = [];
    const starCount = special ? 15 : 10;
    const starColors = [0xffd866, 0x79baff, 0xd09aff, 0xff8c9e, 0x72e8b0];
    for (let i = 0; i < starCount; i++) {
      const star = this.sprite(this.textures.star);
      const angle = (i / starCount) * Math.PI * 2;
      star.userData = {
        interactiveStar: true,
        angle,
        radius: 4.5 + (i % 4) * 1.7,
        phase: i * 1.4,
        speed: 0.025 + (i % 4) * 0.009,
        color: starColors[i % starColors.length],
        secretType: ["heart", "comet", "rain", "constellation"][i % 4],
      };
      star.material.color.setHex(star.userData.color);
      star.position.set(
        Math.cos(angle) * star.userData.radius,
        Math.sin(angle) * 3.2,
        -1.5 + (i % 3),
      );
      this.starMarkers.push(star);
      this.flowerGroup.add(star);
    }
    this.hero = this.sprite(this.textures.hero);
    this.hero.position.z = 3.4;
    this.flowerGroup.add(this.hero);
    // Escena reservada para el último verso: una flor central y pétalos que
    // aparecen alrededor de ella como una pequeña celebración.
    this.finalPetals = [];
    for (let i = 0; i < 18; i++) {
      const petal = this.sprite(
        i % 5 === 0 ? this.textures.daisy : this.textures.petal,
      );
      petal.userData = {
        angle: (i / 18) * Math.PI * 2,
        radius: 2.4 + (i % 3) * 1.25,
        phase: i * 0.7,
      };
      this.finalPetals.push(petal);
      this.flowerGroup.add(petal);
    }
    this.fireworkStage = -1;
    this.resize();
  }
  setConstellation(text, offsetY = 0) {
    const points = this.namePoints(text, false);
    const target = this.particles.geometry.attributes.target;
    for (let i = 0; i < target.count; i++) {
      const point = points[Math.floor((i / target.count) * points.length)];
      target.setXYZ(
        i,
        point.x + random(-0.012, 0.012),
        point.y + offsetY + random(-0.012, 0.012),
        random(-0.04, 0.04),
      );
    }
    target.needsUpdate = true;
  }
  namePoints(name, uppercase = true) {
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 400;
    const ctx = c.getContext("2d");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const font = (size) => `600 ${size}px Fraunces, Georgia, serif`;
    let size = 160;
    ctx.font = font(size);
    const lines = (uppercase ? name.toLocaleUpperCase("es") : name).split("\n");
    size *= Math.min(
      1,
      1100 / Math.max(...lines.map((line) => ctx.measureText(line).width)),
    );
    ctx.font = font(size);
    lines.forEach((line, index) =>
      ctx.fillText(
        line,
        600,
        200 + (index - (lines.length - 1) / 2) * size * 1.4,
      ),
    );
    const data = ctx.getImageData(0, 0, 1200, 400).data,
      points = [];
    for (let y = 0; y < 400; y += 2)
      for (let x = 0; x < 1200; x += 2)
        if (data[(y * 1200 + x) * 4 + 3] > 120)
          points.push({ x: (x - 600) / 65, y: (200 - y) / 65 + 1 });
    // Barajado: así cada tipo de partícula (polen, pétalo, destello) se reparte
    // por todas las letras en lugar de agruparse por zonas.
    for (let i = points.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [points[i], points[j]] = [points[j], points[i]];
    }
    return points.length ? points : [{ x: 0, y: 0 }];
  }
  resize() {
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.quality.dpr));
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    if (this.uniforms) {
      this.uniforms.uDpr.value = this.renderer.getPixelRatio();
      this.uniforms.uNameScale.value = innerWidth < 600 ? 0.65 : 1;
    }
    this.baseDistance = innerWidth < 600 ? 37 : 25;
    // El cielo pintado se recorta como "cover" para no deformar la acuarela.
    const sky = this.scene.background;
    const ratio = innerWidth / innerHeight / (sky.image.width / sky.image.height);
    sky.repeat.set(Math.min(1, ratio), Math.min(1, 1 / ratio));
    sky.offset.set((1 - sky.repeat.x) / 2, (1 - sky.repeat.y) / 2);
    this.burstScale = innerWidth < 600 ? 1.35 : 1;
  }
  move(x, y) {
    this.pointer.set((x / innerWidth) * 2 - 1, (-y / innerHeight) * 2 + 1);
    if (this.uniforms)
      this.uniforms.uPointer.value.set(
        this.pointer.x * 14,
        this.pointer.y * 10,
      );
  }
  hit(x, y) {
    this.move(x, y);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.raycaster.intersectObjects(
      [...this.flowers, ...(this.starMarkers || [])].filter(
        (f) => f.material.opacity > 0.3,
      ),
    )[0]?.object;
  }
  // Sorpresas dibujadas: pétalos, corazones, cometa, lluvia de estrellas
  // doradas, constelación con su hilo y fuegos de destellos.
  burst(position = new THREE.Vector3(), options = {}) {
    if (this.bursts.length > 24) return;
    const shape = options.shape || (options.firework ? "firework" : "petals");
    const look = {
      petals: { map: this.textures.petal, size: 0.95, color: 0xffffff },
      heart: { map: this.textures.heart, size: 1.25, color: 0xffffff },
      comet: { map: this.textures.sparkle, size: 0.85, color: 0xd6ecff },
      rain: { map: this.textures.goldStar, size: 1.05, color: 0xffffff },
      constellation: { map: this.textures.sparkle8, size: 1.5, color: 0xe6dbff },
      firework: { map: this.textures.sparkle, size: 0.95, color: options.color },
    }[shape];
    // Las formas ilustradas son más grandes que los antiguos puntos: bastan menos.
    const count = Math.max(
      8,
      Math.round((options.count || 100) * (shape === "constellation" ? 0.06 : 0.42)),
    );
    const p = [],
      v = [];
    let nodes = null;
    if (shape === "constellation") {
      nodes = [];
      let x = position.x - 2.6,
        y = position.y + random(-0.6, 0.6);
      for (let i = 0; i < count; i++) {
        nodes.push(x, y, position.z);
        x += random(0.5, 1.1);
        y += random(-0.9, 0.9);
      }
    }
    for (let i = 0; i < count; i++) {
      if (shape === "rain") {
        p.push(
          position.x + random(-3.6, 3.6),
          position.y + random(1.2, 4.2),
          position.z + random(-0.5, 0.5),
        );
        v.push(random(-0.12, 0.12), random(-1.9, -0.9), 0);
        continue;
      }
      if (nodes) {
        p.push(nodes[i * 3], nodes[i * 3 + 1], nodes[i * 3 + 2]);
        v.push(random(-0.03, 0.03), random(-0.03, 0.03), 0);
        continue;
      }
      p.push(position.x, position.y, position.z);
      if (shape === "heart") {
        const theta = (i / count) * Math.PI * 2;
        const x = 16 * Math.sin(theta) ** 3;
        const y =
          13 * Math.cos(theta) -
          5 * Math.cos(2 * theta) -
          2 * Math.cos(3 * theta) -
          Math.cos(4 * theta);
        v.push(x * 0.12, y * 0.12, random(-0.18, 0.18));
      } else if (shape === "comet") {
        v.push(random(1.2, 3.2), random(-0.45, 0.45) + 0.6, random(-0.2, 0.2));
      } else if (shape === "firework") {
        const angle = (i / count) * Math.PI * 2 + random(-0.06, 0.06);
        const speed = random(1.4, 3.2);
        v.push(
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          random(-0.2, 0.2),
        );
      } else v.push(random(-1, 1), random(-1, 1), random(-1, 1));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    const mesh = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        map: look.map,
        color: look.color ?? options.color ?? 0xffda79,
        size: look.size * this.burstScale,
        transparent: true,
        opacity: 1,
        alphaTest: 0.02,
        depthWrite: false,
      }),
    );
    const burst = {
      mesh,
      v,
      age: 0,
      duration: options.duration || 2.7,
      shape,
    };
    if (nodes) {
      // Hilo de la constelación: puntadas de destellos que se dibujan de
      // estrella en estrella, como un bordado sobre el cielo.
      const stitches = [];
      for (let i = 0; i < nodes.length / 3 - 1; i++)
        for (let s = 1; s < 6; s++) {
          const k = s / 6;
          for (let axis = 0; axis < 3; axis++)
            stitches.push(
              nodes[i * 3 + axis] * (1 - k) + nodes[(i + 1) * 3 + axis] * k,
            );
        }
      const threadGeo = new THREE.BufferGeometry();
      threadGeo.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(stitches, 3),
      );
      threadGeo.setDrawRange(0, 0);
      burst.line = new THREE.Points(
        threadGeo,
        new THREE.PointsMaterial({
          map: this.textures.sparkle,
          color: 0xd9ccff,
          size: 0.42 * this.burstScale,
          transparent: true,
          opacity: 0.85,
          alphaTest: 0.02,
          depthWrite: false,
        }),
      );
      mesh.add(burst.line);
      burst.duration = Math.max(burst.duration, 4.6);
    }
    if (shape === "comet") {
      burst.comet = this.sprite(this.textures.comet, { opacity: 1 });
      burst.comet.scale.set(3.4 * this.burstScale, 1.28 * this.burstScale, 1);
      burst.comet.position.copy(position);
      burst.comet.material.rotation = Math.atan2(0.6, 2.4);
      mesh.add(burst.comet);
    }
    this.scene.add(mesh);
    this.bursts.push(burst);
  }
  update(dt, elapsed, finalAge = -1, dedication = null) {
    this.time += dt * CONFIG.speed;
    const t = this.time;
    this.stars.rotation.z = t * 0.001;
    this.stars.children.forEach((set, index) => {
      const twinkle = 0.78 + 0.22 * Math.sin(t * (0.7 + index * 0.4) + index * 2);
      set.material.opacity = (this.mode === "intro" ? 0.35 : 0.85) * twinkle;
    });
    if (this.mode !== "intro") {
      this.uniforms.uTime.value = CONFIG.autoRotate ? t : 0;
      this.uniforms.uReveal.value = dedication
        ? 1
        : smooth(0.8, this.special ? 10 : 7, elapsed);
      const lastDedication = dedication?.index === 8;
      const morph = dedication
        ? smooth(0, 2.8, dedication.age) *
          (1 -
            smooth(dedication.seconds - 2, dedication.seconds, dedication.age))
        : finalAge < 0
          ? 0
          : smooth(0, 6, finalAge);
      this.uniforms.uMorph.value = morph;
      // Mientras forman palabras, las partículas se dibujan por encima de las
      // flores para que la constelación se lea entera.
      this.particles.renderOrder = morph > 0.05 ? 2 : 0;
      this.uniforms.uBloom.value =
        finalAge < 0 && !dedication
          ? smooth(16, 23, elapsed) * (1 - smooth(31, 38, elapsed))
          : 0;
      this.uniforms.uSpread.value =
        finalAge > 26 ? smooth(26, 36, finalAge) * 2 : 0;
      this.uniforms.uFade.value = 1 - smooth(27, 37, finalAge);
      // En el último verso el halo acompaña a la flor (arriba) y no lava las letras.
      this.glow.position.y = lastDedication ? (innerWidth < 600 ? 3.7 : 2.8) : 0;
      this.glow.material.opacity = lastDedication
        ? 0.55 * smooth(0, 3, dedication.age)
        : smooth(2, 11, elapsed) * 0.6 * CONFIG.glow * (1 - morph);
      this.glow.material.rotation = Math.sin(t * 0.08) * 0.08;
      this.flowers.forEach((f) => {
        const d = f.userData,
          a = d.angle + t * (this.special ? 0.025 : 0.043),
          reveal = smooth(7 + d.index * 0.055, 11 + d.index * 0.055, elapsed);
        f.position.set(
          Math.cos(a) * d.r,
          Math.sin(a) * d.r * 0.42 + Math.sin(t * 0.35 + d.phase) * 0.25,
          Math.sin(a) * 2.5 + Math.sin(t * 0.2 + d.phase) * 0.55,
        );
        const dx = f.position.x - this.pointer.x * 14,
          dy = f.position.y - this.pointer.y * 10,
          dist = Math.hypot(dx, dy);
        if (dist < 2) {
          f.position.x += dx * 0.15;
          f.position.y += dy * 0.15;
        }
        f.scale.setScalar(
          d.size * reveal * (1 + Math.sin(t * 0.3 + d.phase) * 0.12),
        );
        f.material.rotation = a * 0.3;
        f.material.opacity = reveal * (1 - morph) * 0.97;
        if (reveal > 0.7 && !d.born) {
          d.born = true;
          if (d.index % 9 === 0) this.burst(f.position);
        }
      });
      (this.starMarkers || []).forEach((star) => {
        const d = star.userData;
        const orbitAngle = d.angle + t * d.speed;
        star.position.set(
          Math.cos(orbitAngle) * d.radius,
          Math.sin(orbitAngle) * d.radius * 0.48,
          -2.8 + Math.cos(orbitAngle * 2 + d.phase) * 1.4,
        );
        star.material.opacity =
          smooth(3, 8, elapsed) *
          (0.8 + 0.2 * Math.sin(t * 1.5 + d.phase)) *
          (1 - morph * 0.75);
        star.scale.setScalar(
          1.35 + Math.max(0, Math.sin(t * 1.2 + d.phase)) * 0.28,
        );
        star.material.rotation = Math.sin(t * 0.6 + d.phase) * 0.25;
      });
      const opening =
        dedication && lastDedication
          ? smooth(0, 3.5, dedication.age) *
            (1 - smooth(12, 15, dedication.age))
          : dedication
            ? 0
            : finalAge < 0
              ? smooth(21, 28, elapsed) * (1 - smooth(34, 41, elapsed))
              : smooth(31, 37, finalAge) * (1 - smooth(46, 51, finalAge));
      // En móvil el texto final queda más abajo: la flor sube y se achica
      // un poco para no taparlo.
      const narrow = innerWidth < 600;
      this.hero.position.y = lastDedication ? (narrow ? 3.7 : 2.8) : 0;
      this.hero.material.opacity = opening;
      this.hero.scale.setScalar(
        (lastDedication ? (narrow ? 5.6 : 7.4) : finalAge < 0 ? 2.7 : 2.1) *
          opening,
      );
      this.hero.material.rotation = Math.sin(t * 0.15) * 0.06;
      this.finalPetals.forEach((petal, index) => {
        const d = petal.userData;
        const bloom = lastDedication
          ? smooth(1, 5, dedication.age) * (1 - smooth(12, 15, dedication.age))
          : 0;
        const angle = d.angle + t * (index % 2 ? -0.08 : 0.06);
        const radius =
          d.radius * (0.45 + bloom * 1.25) + Math.sin(t + d.phase) * 0.12;
        petal.position.set(
          Math.cos(angle) * radius,
          2.8 + Math.sin(angle) * radius * 0.75,
          1.2 + Math.sin(angle) * 0.8,
        );
        petal.scale.setScalar(bloom * (0.5 + (index % 4) * 0.1));
        petal.material.opacity = bloom * 0.92;
        petal.material.rotation = angle + Math.PI / 2;
      });
      if (lastDedication) {
        const stage =
          dedication.age > 10
            ? 2
            : dedication.age > 4
              ? 1
              : dedication.age > 1.5
                ? 0
                : -1;
        if (stage !== this.fireworkStage) {
          this.fireworkStage = stage;
          if (stage === 0) {
            [-6, 0, 6].forEach((x, i) =>
              this.burst(new THREE.Vector3(x, 2 + (i % 2) * 2, -1), {
                firework: true,
                count: 150,
                color: i === 1 ? 0xfff3a4 : 0xffc83d,
                duration: 3.8,
              }),
            );
          } else if (stage === 1) {
            [-8, -4, 4, 8].forEach((x, i) =>
              this.burst(new THREE.Vector3(x, random(0, 6), -1), {
                firework: true,
                count: 130,
                color: i % 2 ? 0xffe88a : 0xffb52e,
                duration: 3.8,
              }),
            );
          } else if (stage === 2) {
            [-9, -5, 0, 5, 9].forEach((x, i) =>
              this.burst(new THREE.Vector3(x, random(1, 7), -1), {
                firework: true,
                count: 120,
                color: i % 2 ? 0xfff6bd : 0xffc334,
                duration: 4.2,
              }),
            );
          }
        }
      }
      if (elapsed > 25 && !this.heroBorn) {
        this.heroBorn = true;
        this.burst(this.hero.position);
      }
      const target =
        this.baseDistance +
        (dedication ? 0 : (1 - smooth(0, 12, elapsed)) * -9) +
        smooth(27, 40, finalAge) * 7;
      this.camera.position.z +=
        (target - this.camera.position.z) * Math.min(1, dt * 1.5);
      const px = Math.abs(this.pointer.x) <= 1 ? this.pointer.x : 0,
        py = Math.abs(this.pointer.y) <= 1 ? this.pointer.y : 0;
      this.camera.position.x +=
        (px * CONFIG.cameraSpeed - this.camera.position.x) * dt * 2;
      this.camera.position.y +=
        (py * CONFIG.cameraSpeed - this.camera.position.y) * dt * 2;
      this.camera.lookAt(0, 0, 0);
    }
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      const p = b.mesh.geometry.attributes.position;
      for (let j = 0; j < p.array.length; j++) p.array[j] += b.v[j] * dt * 0.8;
      p.needsUpdate = true;
      const fade = Math.max(0, 1 - b.age / b.duration);
      b.mesh.material.opacity = fade;
      if (b.line) {
        const nodes = b.line.geometry.attributes.position.count;
        b.line.geometry.setDrawRange(0, Math.min(nodes, Math.floor(b.age * 22)));
        b.line.material.opacity = 0.85 * fade;
      }
      if (b.comet) {
        b.comet.position.x += 2.4 * dt * 1.4;
        b.comet.position.y += 0.6 * dt * 1.4;
        b.comet.material.opacity = fade;
      }
      if (b.age > b.duration) {
        this.scene.remove(b.mesh);
        this.disposeObject(b.mesh);
        this.bursts.splice(i, 1);
      }
    }
    this.renderer.render(this.scene, this.camera);
  }
  reset() {
    this.clear();
    this.mode = "intro";
    this.heroBorn = false;
    this.camera.position.set(0, 0, 25);
  }
}
