import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshMatcapMaterial,
  Object3D,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import matcapWhiteUrl from "../../assets/textures/matcap-white.webp";
import matcapBlackUrl from "../../assets/textures/matcap-black.webp";
import { animateElephpant, createElephpant } from "../../three/objects/room/elephpant";

// 3D scenes of the error pages, with the desk's elePHPant as the lead.
//
//   404  the 0 is a float ring that got away. The elePHPant walks to the pointer,
//        pushes the ring along the floor and jumps over it on a press. Rolled back
//        between the two 4s, the ring hops home and there is confetti.
//   403  the night lab. The digits are holograms behind a force field and the
//        elePHPant, with a guard's cap, keeps itself between them and the pointer.
//        A press ripples the field, turns it red and gets a shake of the head.
//
// World units: a digit is 2.6 tall and stands on y = 0. The stage is fitted to the box
// of `slot`; the canvas itself covers the whole page.

export type StatusCode = "404" | "403";
export type StatusScene = ReturnType<typeof createStatusScene>;

type Options = {
  canvas: HTMLCanvasElement;
  slot: HTMLElement;
  code: StatusCode;
  still: boolean; // reduced motion: one finished picture, redrawn only on changes
  onReady: () => void;
  onSolved: (solved: boolean) => void; // 404: the ring is back home / out again
};

const HEIGHT = 2.6;
const TUBE = 0.33;
const RING = HEIGHT / 2; // outer radius of the 0, also its rolling radius
const SPACING = 2.5;
const LANE = 1.45; // z of the strip the elephant and the loose ring move along
const CONTACT = RING + 0.45; // elephant centre to ring centre when they touch
const STAGE = { w: 8.1, h: 4.1, y: 1.45 };
const FOV = 24;
const LEG_REACH = 0.2;

const NAVY = 0x263c70;
const ORANGE = 0xff8400;
const CREAM = 0xfff6e8;
const CYAN = 0x34bfff;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const damp = (from: number, to: number, speed: number, dt: number) => from + (to - from) * Math.min(1, dt * speed);

// --- Digits: fat round strokes, like balloons ---------------------------------

const bar = (ax: number, ay: number, bx: number, by: number, material: Material) => {
  const from = new Vector3(ax, ay, 0);
  const to = new Vector3(bx, by, 0);
  const mesh = new Mesh(new CapsuleGeometry(TUBE, from.distanceTo(to), 10, 28), material);
  mesh.position.lerpVectors(from, to, 0.5);
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.sub(from).normalize());
  return mesh;
};

const createFour = (material: Material) => {
  const group = new Group();
  const top = HEIGHT - TUBE;
  group.add(bar(0.36, TUBE, 0.36, top, material));
  group.add(bar(0.36, top, -0.78, 0.98, material));
  group.add(bar(-0.78, 0.98, 0.8, 0.98, material));
  return group;
};

const createThree = (material: Material) => {
  const group = new Group();
  const radius = (HEIGHT - TUBE * 2) / 4;
  const arc = Math.PI * 1.3;
  const end = new SphereGeometry(TUBE, 24, 16);
  for (const upper of [true, false]) {
    const start = upper ? -Math.PI / 2 : Math.PI / 2 - arc;
    const bowl = new Mesh(new TorusGeometry(radius, TUBE, 24, 48, arc), material);
    bowl.rotation.z = start;
    bowl.position.set(-0.05, upper ? HEIGHT - TUBE - radius : TUBE + radius, 0);
    group.add(bowl);
    const angle = upper ? start + arc : start;
    const cap = new Mesh(end, material);
    cap.position.set(
      bowl.position.x + Math.cos(angle) * radius,
      bowl.position.y + Math.sin(angle) * radius,
      0,
    );
    group.add(cap);
  }
  return group;
};

// Origin at the ring's centre, so it can roll. The cream bands make the roll visible.
const createRing = (material: Material, bands?: Material) => {
  const group = new Group();
  group.add(new Mesh(new TorusGeometry(RING - TUBE, TUBE, 28, 72), material));
  if (bands) {
    const geometry = new TorusGeometry(RING - TUBE, TUBE + 0.012, 28, 14, 0.42);
    for (let i = 0; i < 4; i++) {
      const band = new Mesh(geometry, bands);
      band.rotation.z = (i * Math.PI) / 2 + Math.PI / 4 - 0.21;
      group.add(band);
    }
  }
  return group;
};

const createGuardCap = (navy: Material, ink: Material, badge: Material) => {
  const cap = new Group();
  const band = new Mesh(new CylinderGeometry(0.27, 0.27, 0.1, 32), ink);
  const crown = new Mesh(new CylinderGeometry(0.36, 0.27, 0.14, 32), navy);
  crown.position.y = 0.12;
  const top = new Mesh(new SphereGeometry(0.36, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), navy);
  top.scale.y = 0.22;
  top.position.y = 0.19;
  const visor = new Mesh(new CylinderGeometry(0.25, 0.25, 0.03, 32), ink);
  visor.scale.set(0.85, 1, 1);
  visor.position.set(0.17, -0.05, 0);
  visor.rotation.z = -0.22;
  const star = new Mesh(new SphereGeometry(0.06, 16, 12), badge);
  star.scale.x = 0.5;
  star.position.set(0.32, 0.12, 0);
  cap.add(band, crown, top, visor, star);
  cap.position.set(-0.02, 0.36, 0);
  cap.rotation.z = -0.08;
  return cap;
};

const shadowTexture = () => {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.45, "rgba(255,255,255,0.55)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return new CanvasTexture(canvas);
};

// --- Night lab materials --------------------------------------------------------

const createHologram = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uAlarm: { value: 0 }, uColor: { value: new Color(CYAN) } },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      varying float vY;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vec4 view = viewMatrix * world;
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-view.xyz);
        vY = world.y;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uAlarm;
      uniform vec3 uColor;
      varying vec3 vNormal;
      varying vec3 vView;
      varying float vY;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 1.7);
        float lines = 0.72 + 0.28 * sin(vY * 70.0 - uTime * 3.0);
        float sweep = smoothstep(0.16, 0.0, abs(vY - mod(uTime * 0.9, 4.2) + 0.6));
        vec3 color = mix(uColor, vec3(1.0, 0.3, 0.12), uAlarm);
        float alpha = (0.16 + rim * 0.95) * lines + sweep * 0.5;
        gl_FragColor = vec4(color, alpha);
      }`,
  });

const RIPPLES = 4;

// Invisible until something gets close: hexagons light up around the pointer and
// under the rings that spread from each press.
const createField = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAlarm: { value: 0 },
      uPointer: { value: new Vector3(0, 1.3, 0) }, // x, y, strength
      uRipples: { value: Array.from({ length: RIPPLES }, () => new Vector3(0, 0, -10)) }, // x, y, start
    },
    vertexShader: /* glsl */ `
      varying vec2 vPos;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vPos = world.xy;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uAlarm;
      uniform vec3 uPointer;
      uniform vec3 uRipples[${RIPPLES}];
      varying vec2 vPos;
      float hexEdge(vec2 p) {
        const vec2 s = vec2(1.0, 1.7320508);
        vec2 a = mod(p, s) - s * 0.5;
        vec2 b = mod(p + s * 0.5, s) - s * 0.5;
        vec2 g = abs(dot(a, a) < dot(b, b) ? a : b);
        return max(dot(g, s * 0.5), g.x);
      }
      void main() {
        float edge = smoothstep(0.42, 0.5, hexEdge(vPos * 2.4));
        float near = uPointer.z * exp(-pow(distance(vPos, uPointer.xy) * 0.95, 2.0));
        float wave = 0.0;
        for (int i = 0; i < ${RIPPLES}; i++) {
          float age = uTime - uRipples[i].z;
          float ring = distance(vPos, uRipples[i].xy) - age * 6.5;
          wave += exp(-ring * ring * 5.0) * exp(-age * 1.9) * step(0.0, age);
        }
        float light = near * 0.75 + wave * 1.5;
        vec3 color = mix(vec3(0.2, 0.75, 1.0), vec3(1.0, 0.32, 0.12), clamp(uAlarm, 0.0, 1.0));
        float alpha = light * (0.1 + edge * 0.9) * smoothstep(0.0, 0.25, vPos.y);
        gl_FragColor = vec4(color, min(alpha, 0.9));
      }`,
  });

const createGrid = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vPos;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vPos = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vPos;
      void main() {
        vec2 cell = abs(fract(vPos - 0.5) - 0.5) / fwidth(vPos);
        float line = 1.0 - min(min(cell.x, cell.y), 1.0);
        float fade = 1.0 - smoothstep(2.0, 11.0, length(vPos));
        gl_FragColor = vec4(0.2, 0.75, 1.0, (line * 0.42 + 0.05) * fade);
      }`,
  });

// --- Scene ------------------------------------------------------------------------

export const createStatusScene = ({ canvas, slot, code, still, onReady, onSolved }: Options) => {
  // Throws without WebGL: the page then keeps its plain number.
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);

  const night = code === "403";
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 200);

  let disposed = false;
  let ready = false;
  let loaded = 0;
  const loader = new TextureLoader();
  const load = (url: string): Texture => {
    const texture = loader.load(url, () => {
      if (disposed || ++loaded < 2) return;
      ready = true;
      draw();
      onReady();
    });
    texture.colorSpace = SRGBColorSpace;
    return texture;
  };
  const matcapWhite = load(matcapWhiteUrl);
  const matcapBlack = load(matcapBlackUrl);

  const toy = (color: number) => new MeshMatcapMaterial({ color, matcap: matcapWhite });
  const hologram = night ? createHologram() : null;
  const field = night ? createField() : null;

  // Digits. Each hangs from a pivot on the floor that drops in and wobbles.
  const ring = hologram ? createRing(hologram) : createRing(toy(ORANGE), toy(CREAM));
  const body = hologram ?? toy(NAVY);
  const zero = new Group();
  ring.position.y = RING;
  zero.add(ring);
  const digits = [createFour(body), zero, night ? createThree(body) : createFour(body)].map((group, i) => {
    const pivot = new Group();
    pivot.position.x = (i - 1) * SPACING;
    pivot.add(group);
    scene.add(pivot);
    return { pivot, y: still ? 0 : 5 + i * 1.6, vy: 0, tilt: 0, vtilt: 0 };
  });
  if (night) {
    // The keyhole makes the 0 read as a lock.
    const brass = toy(ORANGE);
    const hole = new Mesh(new SphereGeometry(0.2, 28, 20), brass);
    const slit = new Mesh(new CylinderGeometry(0.07, 0.17, 0.42, 24), brass);
    slit.position.y = -0.27;
    const keyhole = new Group();
    keyhole.add(hole, slit);
    keyhole.position.y = 0.12;
    ring.add(keyhole);
  }

  // Soft blobs on the floor instead of real shadows (matcaps take no light).
  const shadowMap = shadowTexture();
  const shadowGeometry = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const createShadow = (width: number, depth: number, opacity: number) => {
    const material = new MeshBasicMaterial({
      map: shadowMap,
      color: night ? 0x000b2e : 0x8a5a2b,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const mesh = new Mesh(shadowGeometry, material);
    mesh.scale.set(width, 1, depth);
    mesh.position.y = 0.01;
    scene.add(mesh);
    return { mesh, material, opacity, width, depth };
  };
  const placeShadow = (shadow: ReturnType<typeof createShadow>, x: number, z: number, lift: number) => {
    const near = 1 / (1 + Math.max(0, lift) * 0.9);
    shadow.mesh.position.x = x;
    shadow.mesh.position.z = z;
    shadow.mesh.scale.set(shadow.width * (0.6 + near * 0.4), 1, shadow.depth * (0.6 + near * 0.4));
    shadow.material.opacity = shadow.opacity * near;
  };
  const digitShadows = digits.map(() => createShadow(2.7, 1.5, night ? 0.25 : 0.42));
  const elephantShadow = createShadow(2.1, 1.5, night ? 0.75 : 0.5);

  if (field) {
    const floor = new Mesh(new CircleGeometry(12, 48).rotateX(-Math.PI / 2), createGrid());
    floor.renderOrder = -1;
    scene.add(floor);
    const wall = new Mesh(new PlaneGeometry(40, 14), field);
    wall.position.set(0, 7, 0.65);
    wall.renderOrder = 2;
    scene.add(wall);
  }

  // The elePHPant.
  const rig = createElephpant(matcapWhite, matcapBlack);
  const root = new Group();
  root.add(rig.group);
  rig.group.position.x = -0.2;
  root.scale.setScalar(1.08);
  scene.add(root);
  const bodyRestY = rig.body.position.y;
  // The first 8 children are leg + sole pairs; diagonal pairs step together.
  const legs = [0, Math.PI, Math.PI, 0].map((phase, i) => {
    const leg = rig.group.children[i * 2] as Mesh;
    const sole = rig.group.children[i * 2 + 1] as Mesh;
    return { leg, sole, x: leg.position.x, phase };
  });
  if (night) rig.eyes[0]!.parent!.add(createGuardCap(toy(0x3a5aa8), toy(0x1a2440), toy(ORANGE)));

  // Confetti.
  const CONFETTI = 110;
  const confetti = new InstancedMesh(new BoxGeometry(0.11, 0.16, 0.02), toy(0xffffff), CONFETTI);
  confetti.instanceMatrix.setUsage(DynamicDrawUsage);
  confetti.frustumCulled = false;
  confetti.visible = false;
  const pieces = Array.from({ length: CONFETTI }, (_, i) => {
    confetti.setColorAt(i, new Color([ORANGE, NAVY, 0x8892bf, CYAN, 0xffd166][i % 5]!));
    return { pos: new Vector3(), vel: new Vector3(), spin: new Vector3() };
  });
  scene.add(confetti);
  const dummy = new Object3D();
  let confettiAge = 99;
  const burst = () => {
    confettiAge = 0;
    confetti.visible = true;
    for (const piece of pieces) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 3.5;
      piece.pos.set(0, RING, 0.5);
      piece.vel.set(Math.cos(angle) * speed, 4 + Math.random() * 5, Math.sin(angle) * speed * 0.5);
      piece.spin.set(Math.random() * 9, Math.random() * 9, Math.random() * 9);
    }
  };

  // --- State ----------------------------------------------------------------------
  let time = 0;
  let frame = 0;
  let last = 0;
  let half = 4; // half of the visible width on the lane
  let active = false;
  let alarm = 0;
  let denied = 9; // seconds since the last refused press
  let cheer = 0; // seconds of trumpeting left
  let trumpet = 0;
  let rippleIndex = 0;

  const restX = night ? -1.25 : -2.9;
  const elephant = {
    x: still ? restX : -14,
    v: 0,
    target: restX,
    facing: 1,
    yaw: -0.35,
    walk: 0,
    stride: 0,
    jump: null as null | { from: number; to: number; t: number },
    y: 0,
  };
  // `out` is how far the ring is from its place to the lane (0 home, 1 on the floor).
  const loose = { mode: "home" as "home" | "leaving" | "free" | "returning", x: 0, v: 0, t: 0, strayed: false, from: 0 };

  const pointer = { x: 0, y: 0, on: false };
  const lean = { x: 0, y: 0 };
  const ndc = new Vector2();
  const raycaster = new Raycaster();
  const hit = new Vector3();
  const lanePlane = new Plane(new Vector3(0, 0, 1), -LANE);
  const fieldPlane = new Plane(new Vector3(0, 0, 1), -0.65);

  const release = (direction: number) => {
    if (loose.mode !== "home") return;
    Object.assign(loose, { mode: "leaving", x: 0, v: direction * 4.6, t: 0, strayed: false });
    digits[1]!.vtilt = 0;
    onSolved(false);
  };
  const bringHome = () => {
    if (loose.mode !== "free") return;
    Object.assign(loose, { mode: "returning", t: 0, from: loose.x });
  };
  const landHome = () => {
    Object.assign(loose, { mode: "home", x: 0, v: 0 });
    cheer = 2.2;
    burst();
    digits.forEach((digit, i) => (digit.vy = 4 + i * 0.5));
    onSolved(true);
  };

  const stepRing = (dt: number) => {
    const edge = Math.max(half - RING * 0.9, SPACING);
    if (loose.mode === "leaving") {
      loose.t += dt / 0.55;
      loose.x += loose.v * dt * 0.5;
      if (loose.t >= 1) loose.mode = "free";
    } else if (loose.mode === "returning") {
      loose.t += dt / 0.6;
      loose.x = loose.from * (1 - Math.min(1, loose.t));
      if (loose.t >= 1) landHome();
    } else if (loose.mode === "free") {
      loose.x += loose.v * dt;
      loose.v *= Math.exp(-dt * 1.1);
      if (Math.abs(loose.x) > 0.9) loose.strayed = true;

      if (!elephant.jump) {
        const gap = loose.x - elephant.x;
        if (Math.abs(gap) < CONTACT) {
          const side = gap < 0 ? -1 : 1;
          loose.x = elephant.x + side * CONTACT;
          loose.v = side * Math.max(side * loose.v, side * elephant.v * 1.15, 0.6);
        }
      }
      if (Math.abs(loose.x) > edge) {
        const side = Math.sign(loose.x);
        loose.x = side * edge;
        loose.v = -side * Math.abs(loose.v) * 0.55;
        // Pinned against the edge of the screen: the elephant can't walk through it.
        const gap = loose.x - elephant.x;
        if (!elephant.jump && Math.abs(gap) < CONTACT && Math.sign(gap) === side) {
          elephant.x = loose.x - side * CONTACT;
          elephant.v = 0;
        }
      }
      if (loose.strayed && Math.abs(loose.x) < 0.28) bringHome();
    }
  };

  const stepElephant = (dt: number) => {
    const limit = half + 0.1;
    if (elephant.jump) {
      const jump = elephant.jump;
      jump.t = Math.min(1, jump.t + dt / 0.75);
      const previous = elephant.x;
      elephant.x = jump.from + (jump.to - jump.from) * jump.t;
      elephant.v = (elephant.x - previous) / dt;
      elephant.y = Math.sin(jump.t * Math.PI) * 2.9;
      if (jump.t >= 1) {
        elephant.jump = null;
        elephant.v = 0;
        // Landed next to (or on) the ring: knock it the other way.
        const gap = loose.x - elephant.x;
        if (loose.mode === "free" && Math.abs(gap) < CONTACT) loose.v = (gap < 0 ? -1 : 1) * 3.2;
        digits.forEach((digit) => {
          digit.vy = Math.max(digit.vy, 1.7);
          digit.vtilt += (digit.pivot.position.x > elephant.x ? -1 : 1) * 0.7;
        });
      }
    } else {
      elephant.y = damp(elephant.y, 0, 14, dt);
      const top = night ? 7.5 : 5;
      const wanted = clamp((clamp(elephant.target, -limit, limit) - elephant.x) * 5, -top, top);
      elephant.v = damp(elephant.v, wanted, 9, dt);
      elephant.x += elephant.v * dt;
    }

    const speed = Math.abs(elephant.v);
    if (speed > 0.35) elephant.facing = Math.sign(elephant.v);
    elephant.walk = damp(elephant.walk, elephant.jump ? 0 : Math.min(1, speed / 2.2), 9, dt);
    elephant.stride += speed * dt * 5.2;
    // Standing still, the guard turns to face whoever is trying to get in.
    const rest = night ? -1.12 : elephant.facing === 1 ? -0.42 : Math.PI + 0.42;
    const moving = elephant.facing === 1 ? -0.3 : Math.PI + 0.3;
    const facingYaw = night && elephant.facing === -1 && elephant.walk > 0.25 ? -Math.PI - -0.3 : moving;
    elephant.yaw = damp(elephant.yaw, elephant.walk > 0.25 ? (night ? facingYaw : moving) : rest, 8, dt);
  };

  const stepDigits = (dt: number) => {
    digits.forEach((digit, i) => {
      if (time < i * 0.12) return;
      digit.vy -= 26 * dt;
      digit.y += digit.vy * dt;
      if (digit.y < 0) {
        digit.y = 0;
        digit.vy = digit.vy < -1.2 ? -digit.vy * 0.34 : 0;
      }
      digit.vtilt += (-digit.tilt * 90 - digit.vtilt * 7) * dt;
      digit.tilt += digit.vtilt * dt;
    });
  };

  const stepConfetti = (dt: number) => {
    if (!confetti.visible) return;
    confettiAge += dt;
    if (confettiAge > 3.2) confetti.visible = false;
    pieces.forEach((piece, i) => {
      piece.vel.y -= 9 * dt;
      piece.vel.multiplyScalar(1 - dt * 0.9);
      piece.pos.addScaledVector(piece.vel, dt);
      if (piece.pos.y < 0.03) {
        piece.pos.y = 0.03;
        piece.vel.set(0, 0, 0);
      }
      dummy.position.copy(piece.pos);
      dummy.rotation.set(
        piece.spin.x * confettiAge,
        piece.spin.y * confettiAge,
        piece.spin.z * confettiAge,
      );
      dummy.scale.setScalar(clamp((3.2 - confettiAge) * 2, 0, 1));
      dummy.updateMatrix();
      confetti.setMatrixAt(i, dummy.matrix);
    });
    confetti.instanceMatrix.needsUpdate = true;
  };

  const step = (dt: number) => {
    const before = time;
    time += dt;
    denied += dt;
    cheer = Math.max(0, cheer - dt);
    // The story starts by itself: the 0 lands, hesitates and rolls away.
    if (!night && before < 1.7 && time >= 1.7) release(1);
    if (pointer.on && !elephant.jump) elephant.target = pointer.x;
    stepDigits(dt);
    if (time > 0.5) stepElephant(dt);
    stepRing(dt);
    stepConfetti(dt);
    alarm = damp(alarm, denied < 0.7 ? 1 : 0, denied < 0.7 ? 18 : 3, dt);
    trumpet = damp(trumpet, active || cheer > 0 ? 1 : 0, 7, dt);
    lean.x = damp(lean.x, pointer.on ? clamp(pointer.x / half, -1, 1) : 0, 2.5, dt);
    lean.y = damp(lean.y, pointer.on ? clamp((pointer.y - 1.3) / 3, -1, 1) : 0, 2.5, dt);
  };

  const pose = () => {
    digits.forEach((digit, i) => {
      digit.pivot.position.y = digit.y;
      digit.pivot.rotation.z = digit.tilt * 0.25;
      placeShadow(digitShadows[i]!, digit.pivot.position.x, 0.1, digit.y);
    });

    if (!night) {
      const { mode, t } = loose;
      const k = clamp(t, 0, 1);
      const out = mode === "home" ? 0 : mode === "free" ? 1 : mode === "leaving" ? k : 1 - k;
      const hop = mode === "leaving" || mode === "returning" ? Math.sin(k * Math.PI) * 0.75 : 0;
      ring.position.set(loose.x, RING + hop, out * LANE);
      ring.rotation.z = -loose.x / RING;
      ring.rotation.y = Math.sin(out * Math.PI) * 0.5;
      placeShadow(digitShadows[1]!, loose.x, out * LANE + 0.1, hop + digits[1]!.y);
    } else {
      ring.rotation.z = denied < 0.8 ? Math.sin(denied * 46) * 0.16 * Math.exp(-denied * 4) : 0;
    }

    root.position.set(elephant.x, elephant.y, LANE);
    root.rotation.y = elephant.yaw;
    const { walk, stride, jump } = elephant;
    for (const { leg, sole, x, phase } of legs) {
      const angle = jump ? (x > 0 ? 0.7 : -0.7) : Math.sin(stride + phase) * 0.55 * walk;
      leg.rotation.z = angle;
      leg.position.x = x + Math.sin(angle) * LEG_REACH;
      sole.position.x = x + Math.sin(angle) * LEG_REACH * 2;
    }
    rig.body.position.y = bodyRestY + Math.abs(Math.sin(stride)) * 0.05 * walk;
    rig.body.rotation.z = jump ? Math.cos(jump.t * Math.PI) * 0.3 : trumpet * 0.1;
    // "No": the whole front of the animal shakes, biggest at first.
    rig.body.rotation.y = denied < 1.1 && !still ? Math.sin(denied * 17) * 0.5 * (1 - denied / 1.1) : 0;
    placeShadow(elephantShadow, elephant.x, LANE, elephant.y);
    animateElephpant(rig, time, still, trumpet, Math.max(trumpet * 0.8, jump ? 1 : 0, alarm * 0.7));

    if (hologram && field) {
      hologram.uniforms.uTime!.value = time;
      hologram.uniforms.uAlarm!.value = alarm;
      field.uniforms.uTime!.value = time;
      field.uniforms.uAlarm!.value = alarm;
      const glow = field.uniforms.uPointer!.value as Vector3;
      glow.z += ((pointer.on ? 1 : 0) - glow.z) * 0.08;
    }

    camera.position.x = lean.x * 0.9;
    camera.position.y = camera.userData.y + lean.y * 0.35;
    camera.lookAt(0, STAGE.y, 0);
  };

  function draw() {
    if (!ready || disposed) return;
    pose();
    renderer.render(scene, camera);
  }

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000) / 2;
    last = now;
    if (!ready || dt <= 0) return;
    step(dt);
    step(dt);
    draw();
  };

  // --- Input ------------------------------------------------------------------------
  const readPointer = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((event.clientY - rect.top) / rect.height) * 2);
    raycaster.setFromCamera(ndc, camera);
    if (field && raycaster.ray.intersectPlane(fieldPlane, hit)) {
      const glow = field.uniforms.uPointer!.value as Vector3;
      glow.x = hit.x;
      glow.y = hit.y;
    }
    if (!raycaster.ray.intersectPlane(lanePlane, hit)) return;
    pointer.x = hit.x;
    pointer.y = hit.y;
  };
  const overControls = (event: Event) => !!(event.target as Element | null)?.closest?.("a, button");

  const onMove = (event: PointerEvent) => {
    if (overControls(event)) return;
    readPointer(event);
    pointer.on = true;
  };
  const jumpTo = (x: number) => {
    if (elephant.jump || time < 1) return;
    const limit = half + 0.1;
    elephant.target = clamp(x, -limit, limit);
    elephant.jump = { from: elephant.x, to: elephant.target, t: 0 };
    if (Math.abs(elephant.target - elephant.x) > 0.3) elephant.facing = Math.sign(elephant.target - elephant.x);
  };
  const refuse = () => {
    denied = 0;
    if (!field) return;
    const glow = field.uniforms.uPointer!.value as Vector3;
    const ripples = field.uniforms.uRipples!.value as Vector3[];
    ripples[rippleIndex++ % RIPPLES]!.set(glow.x, glow.y, time);
    digits.forEach((digit) => (digit.vtilt += (Math.random() - 0.5) * 2));
  };
  const onDown = (event: PointerEvent) => {
    if (overControls(event) || event.button > 0) return;
    onMove(event);
    if (night) return refuse();
    // With the 0 in place, a press on it lets it out again.
    if (loose.mode === "home" && time > 2 && Math.abs(pointer.x) < RING) return release(elephant.x > 0 ? -1 : 1);
    jumpTo(pointer.x);
  };
  const onUp = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") pointer.on = false;
  };
  const onLeave = () => (pointer.on = false);
  const onKey = (event: KeyboardEvent) => {
    if (overControls(event) || event.ctrlKey || event.metaKey || event.altKey) return;
    const direction = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (direction) {
      pointer.on = false;
      elephant.target = clamp(elephant.x + direction * 1.6, -half, half);
    } else if (event.key === " ") {
      event.preventDefault();
      if (night) refuse();
      else jumpTo(elephant.x + elephant.facing * CONTACT * 2.2);
    }
  };
  if (!still) {
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    window.addEventListener("keydown", onKey);
    document.documentElement.addEventListener("pointerleave", onLeave);
  }

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const box = slot.getBoundingClientRect();
    const w = rect.width || 1;
    const h = rect.height || 1;
    const unit = Math.max(10, Math.min(box.width / STAGE.w, box.height / STAGE.h)); // px per world unit
    const distance = h / unit / 2 / Math.tan((FOV * Math.PI) / 360);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.userData.y = STAGE.y + distance * 0.17; // looks slightly down on the stage
    camera.position.set(0, camera.userData.y, distance * 0.985);
    // Moves the picture so the stage is centred in the slot, not in the canvas.
    camera.setViewOffset(
      w,
      h,
      w / 2 - (box.left - rect.left + box.width / 2),
      h / 2 - (box.top - rect.top + box.height / 2),
      w,
      h,
    );
    camera.updateProjectionMatrix();
    // The lane runs across the page, unless the text sits beside the stage.
    const lane = box.width < w * 0.7 ? box.width : w;
    half = Math.min(((lane / unit / 2) * (distance - LANE)) / distance, 7.5);
    if (!night && time < 1.7) elephant.target = Math.max(-2.9, -half + 0.95);
    if (still) elephant.x = elephant.target;
    draw();
  };
  resize();

  return {
    resize,
    // The main action is hovered or focused: the 0 goes home, the elephant cheers.
    setActive(value: boolean) {
      active = value;
      if (still) {
        trumpet = value ? 1 : 0;
        draw();
      } else if (value) bringHome();
    },
    start() {
      if (frame || still) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      scene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        object.geometry.dispose();
        (object.material as Material).dispose();
      });
      matcapWhite.dispose();
      matcapBlack.dispose();
      shadowMap.dispose();
      renderer.dispose();
    },
  };
};
