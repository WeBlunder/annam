// ANNAM hero — a gold bowl and swirling whole spices that pour into it as you scroll.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const canvas = document.getElementById("scene");
const hero = document.getElementById("hero");
const stepEls = [...document.querySelectorAll(".hero__steps li")];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

// ---------- Lights ----------
scene.add(new THREE.HemisphereLight(0xffffff, 0xbfe6e2, 1.3));
const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
key.position.set(-4, 7, 5);
scene.add(key);
const rim = new THREE.DirectionalLight(0x7fd6d6, 1.2);
rim.position.set(5, 2, -4);
scene.add(rim);
const fill = new THREE.DirectionalLight(0xfff4e0, 1.4);
fill.position.set(0, -2, 6);
scene.add(fill);

const world = new THREE.Group();
scene.add(world);

// ---------- Bowl ----------
const profile = [
  [0, -0.7], [0.62, -0.7], [0.68, -0.62], [0.92, -0.55], [1.35, -0.36], [1.7, -0.06],
  [1.92, 0.27], [1.97, 0.33], [1.9, 0.35], [1.8, 0.23], [1.55, -0.07], [1.15, -0.32],
  [0.6, -0.47], [0, -0.51],
].map(([x, y]) => new THREE.Vector2(x, y));
const bowlGeo = new THREE.LatheGeometry(profile, 128);
bowlGeo.computeVertexNormals();
const bowl = new THREE.Mesh(
  bowlGeo,
  new THREE.MeshPhysicalMaterial({ color: 0xe0b450, metalness: 0.85, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 1.6 })
);
world.add(bowl);

// thin teal band on the bowl, echoing the pouch
const band = new THREE.Mesh(
  new THREE.TorusGeometry(1.55, 0.025, 12, 160),
  new THREE.MeshPhysicalMaterial({ color: 0x1597a0, metalness: 0.4, roughness: 0.3, clearcoat: 1 })
);
band.rotation.x = Math.PI / 2;
band.position.y = -0.2;
band.scale.set(1.02, 1.02, 1);
world.add(band);

// soft contact shadow
const shadowTex = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, "rgba(7,58,63,0.45)");
  grd.addColorStop(0.5, "rgba(7,58,63,0.18)");
  grd.addColorStop(1, "rgba(7,58,63,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
})();
const shadow = new THREE.Mesh(
  new THREE.PlaneGeometry(4.6, 4.6),
  new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = -0.71;
world.add(shadow);

// ---------- Seed mound (grows as seeds land) ----------
const PALETTE = ["#93a15a", "#7d5f3e", "#1c1a18", "#eadcbc", "#a88a5c", "#6f7f3c"];
const moundTex = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d");
  g.fillStyle = "#8a7646";
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 14000; i++) {
    g.save();
    g.translate(Math.random() * 1024, Math.random() * 1024);
    g.rotate(Math.random() * Math.PI);
    g.fillStyle = PALETTE[(Math.random() * PALETTE.length) | 0];
    g.beginPath();
    g.ellipse(0, 0, 5 + Math.random() * 4, 2 + Math.random() * 1.5, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1.5);
  return t;
})();
const MOUND_R = 1.66, MOUND_Y = 0.08, MOUND_H = 0.32;
const mound = new THREE.Mesh(
  new THREE.SphereGeometry(1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2),
  new THREE.MeshStandardMaterial({ map: moundTex, roughness: 0.85 })
);
mound.position.y = MOUND_Y;
world.add(mound);

// ---------- Seeds ----------
function seedGeo(kind) {
  let g;
  if (kind === "capsule") g = new THREE.CapsuleGeometry(0.028, 0.11, 3, 8);
  else g = new THREE.SphereGeometry(1, 10, 8);
  return g;
}
const SEEDS = [
  { name: "fennel", geo: seedGeo("capsule"), scale: [1, 1, 0.8], color: 0x93a15a, rough: 0.6, count: 420 },
  { name: "black-sesame", geo: seedGeo("ellipsoid"), scale: [0.032, 0.062, 0.012], color: 0x1d1b19, rough: 0.3, count: 280 },
  { name: "white-til", geo: seedGeo("ellipsoid"), scale: [0.032, 0.062, 0.012], color: 0xeadcbc, rough: 0.5, count: 360 },
  { name: "dill", geo: seedGeo("ellipsoid"), scale: [0.03, 0.07, 0.013], color: 0x7d5f3e, rough: 0.7, count: 320 },
  { name: "carom", geo: seedGeo("ellipsoid"), scale: [0.022, 0.04, 0.02], color: 0xa88a5c, rough: 0.7, count: 240 },
];

const rnd = (a, b) => a + Math.random() * (b - a);
const seeds = []; // per-instance state
const meshes = [];

SEEDS.forEach((type, ti) => {
  type.geo.scale(...type.scale);
  const mat = new THREE.MeshStandardMaterial({ color: type.color, roughness: type.rough, metalness: 0.05 });
  const mesh = new THREE.InstancedMesh(type.geo, mat, type.count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const col = new THREE.Color();
  for (let i = 0; i < type.count; i++) {
    // subtle colour variation per seed
    col.set(type.color).offsetHSL(rnd(-0.02, 0.02), rnd(-0.05, 0.05), rnd(-0.06, 0.06));
    mesh.setColorAt(i, col);

    // final resting place on the mound
    const r = MOUND_R * 0.97 * Math.sqrt(Math.random());
    const a = Math.random() * Math.PI * 2;
    const surf = MOUND_Y + MOUND_H * Math.sqrt(Math.max(0, 1 - (r / MOUND_R) ** 2));
    const target = new THREE.Vector3(Math.cos(a) * r, surf + 0.008, Math.sin(a) * r);
    const targetQ = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(Math.PI / 2 + rnd(-0.35, 0.35), rnd(-0.3, 0.3), Math.random() * Math.PI * 2, "YXZ")
    );
    // tilt with mound slope
    const slope = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(target.x * 0.35, 1, target.z * 0.35).normalize()
    );
    targetQ.premultiply(slope);

    seeds.push({
      mesh, i,
      rf: Math.sqrt(Math.random()),
      ang: Math.random() * Math.PI * 2,
      y0: rnd(0.55, 2.6),
      speed: rnd(0.08, 0.22) * (Math.random() < 0.5 ? 1 : 1.15),
      bob: Math.random() * Math.PI * 2,
      spin: new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(1.4),
      rot0: new THREE.Euler(rnd(0, 6.28), rnd(0, 6.28), rnd(0, 6.28)),
      delay: Math.random(),
      target, targetQ,
      push: new THREE.Vector3(),
    });
  }
  mesh.instanceColor.needsUpdate = true;
  world.add(mesh);
  meshes.push(mesh);
});

// ---------- Interaction ----------
const pointer = new THREE.Vector2(0, 0);
const pointerTarget = new THREE.Vector2(0, 0);
const pointerWorld = new THREE.Vector3(999, 999, 999);
const raycaster = new THREE.Raycaster();
const plane = new THREE.Plane();
let pointerActive = false;

window.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  pointerTarget.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  pointerActive = e.clientY >= rect.top && e.clientY <= rect.bottom;
});

// ---------- Layout ----------
let W = 1, H = 1, mobile = false;
function resize() {
  W = canvas.clientWidth;
  H = canvas.clientHeight;
  mobile = W < 900;
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

// ---------- Scroll progress through the sticky hero ----------
let progress = 0, progressSmooth = 0;
function readScroll() {
  const rect = hero.getBoundingClientRect();
  const total = hero.offsetHeight - window.innerHeight;
  progress = THREE.MathUtils.clamp(-rect.top / total, 0, 1);
}
window.addEventListener("scroll", readScroll, { passive: true });
readScroll();

let visible = true;
new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(hero);

// ---------- Animate ----------
const m4 = new THREE.Matrix4();
const pos = new THREE.Vector3();
const swirlPos = new THREE.Vector3();
const q = new THREE.Quaternion();
const qSwirl = new THREE.Quaternion();
const sc = new THREE.Vector3();
const eul = new THREE.Euler();
const away = new THREE.Vector3();
const clock = new THREE.Clock();
const smooth = (x) => x * x * (3 - 2 * x);
let time = 0, lastStep = -1;

function frame() {
  requestAnimationFrame(frame);
  if (!visible) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!reduceMotion) time += dt;

  progressSmooth += (progress - progressSmooth) * Math.min(1, dt * 5);
  const p = reduceMotion ? progress : progressSmooth;
  pointer.lerp(pointerTarget, Math.min(1, dt * 4));

  // Camera auto-fits a sphere around the plate + seed column to the canvas box,
  // so the scene always stays inside its own area at any screen size.
  const camP = smooth(THREE.MathUtils.clamp((p - 0.15) / 0.75, 0, 1));
  const centerY = THREE.MathUtils.lerp(1.1, -0.1, camP);
  const radius = THREE.MathUtils.lerp(2.55, 2.0, camP);
  const vHalf = THREE.MathUtils.degToRad(camera.fov / 2);
  const hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
  const dist = radius / Math.sin(Math.min(vHalf, hHalf));
  const el = THREE.MathUtils.lerp(0.2, 0.55, camP) + pointer.y * 0.05;
  const az = pointer.x * 0.12;
  camera.position.set(
    Math.sin(az) * Math.cos(el) * dist,
    centerY + Math.sin(el) * dist,
    Math.cos(az) * Math.cos(el) * dist
  );
  camera.lookAt(0, centerY, 0);

  world.rotation.y = time * 0.06;
  world.position.y = Math.sin(time * 0.8) * 0.04;

  // pointer position projected on a plane through the bowl, facing the camera
  if (pointerActive) {
    raycaster.setFromCamera(pointer, camera);
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(away).negate(), world.position);
    raycaster.ray.intersectPlane(plane, pointerWorld);
    world.worldToLocal(pointerWorld);
  } else pointerWorld.set(999, 999, 999);

  const gathered = smooth(THREE.MathUtils.clamp((p - 0.12) / 0.75, 0, 1));
  mound.scale.set(MOUND_R, Math.max(0.001, MOUND_H * gathered), MOUND_R);
  mound.visible = gathered > 0.01;

  for (let k = 0; k < seeds.length; k++) {
    const s = seeds[k];
    const local = smooth(THREE.MathUtils.clamp((p - 0.06 - s.delay * 0.5) / 0.34, 0, 1));

    // swirl orbit around the bowl
    const a = s.ang + time * s.speed;
    // funnel: narrow just above the plate, widening upward, always inside the rim (r≈1.95)
    s.rad = 0.12 + s.rf * (0.45 + (s.y0 - 0.55) * 0.62);
    swirlPos.set(
      Math.cos(a) * s.rad,
      s.y0 + Math.sin(time * 0.7 + s.bob) * 0.22,
      Math.sin(a) * s.rad
    );

    // cursor gently pushes nearby seeds away
    away.copy(swirlPos).sub(pointerWorld);
    const d = away.length();
    const force = Math.max(0, 1 - d / 1.3);
    away.normalize().multiplyScalar(force * 0.25);
    s.push.lerp(away, 0.08);
    swirlPos.add(s.push);

    // blend swirl → resting spot, with an arc as it falls in
    pos.lerpVectors(swirlPos, s.target, local);
    pos.y += Math.sin(local * Math.PI) * 0.35;

    eul.set(s.rot0.x + time * s.spin.x, s.rot0.y + time * s.spin.y, s.rot0.z + time * s.spin.z);
    qSwirl.setFromEuler(eul);
    q.slerpQuaternions(qSwirl, s.targetQ, local);

    const size = THREE.MathUtils.lerp(1.25, 1, local);
    sc.set(size, size, size);
    m4.compose(pos, q, sc);
    s.mesh.setMatrixAt(s.i, m4);
  }
  meshes.forEach((m) => (m.instanceMatrix.needsUpdate = true));

  // highlight the farm → sortex → bowl steps
  const step = p < 0.3 ? 0 : p < 0.66 ? 1 : 2;
  if (step !== lastStep) {
    stepEls.forEach((el, i) => el.classList.toggle("is-on", i === step));
    lastStep = step;
  }

  renderer.render(scene, camera);
}
frame();
