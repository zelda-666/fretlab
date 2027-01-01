import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { chord, range } from "./engine";
type Props = {
  name: string;
  capo: number;
  focus: number;
  lastS: number;
  lastF: number;
  flash: number;
};
const vector = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const fret = (n: number) => -34 + 65 * (1 - 2 ** (-n / 12));
const y = (s: number, x: number) => (s - 2.5) * (0.76 + (x + 34) * 0.0055);
function tex(dark = false) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const a = c.getContext("2d")!;
  a.fillStyle = dark ? "#563226" : "#dfa355";
  a.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 6100; i++) {
    const x = Math.random() * 1340 - 440,
      y = Math.random() * 512;
    a.beginPath();
    a.moveTo(x, y);
    a.quadraticCurveTo(
      x + 300,
      y + (Math.random() - 0.5) * 6,
      x + Math.random() * 700,
      y + Math.random() * 3,
    );
    a.strokeStyle = Math.random() > 0.5 ? "#ffdb972c" : "#34140926";
    a.lineWidth = 0.1 + Math.random() * 0.93;
    a.stroke();
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(0.017, 0.039);
  t.anisotropy = 4;
  return t;
}
function create(el: HTMLDivElement, initial: Props) {
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true });
  gl.setPixelRatio(Math.min(2, devicePixelRatio));
  el.append(gl.domElement);
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(31, 1, 0.2, 430);
  const controls = new OrbitControls(cam, gl.domElement);
  controls.enableDamping = true;
  controls.minDistance = 8;
  controls.maxDistance = 260;
  const wood = tex(),
    rose = tex(true);
  const mat = (
    color: string,
    metalness = 0,
    roughness = 0.6,
    map?: T.Texture,
  ) => new T.MeshStandardMaterial({ color, metalness, roughness, map });
  const spruce = mat("#fff3de", 0, 0.39, wood),
    mahogany = mat("#9e6952", 0, 0.45, rose),
    ivory = mat("#f0debb"),
    ebony = mat("#432b23"),
    chrome = mat("#e6e0cf", 0.55, 0.24),
    gold = mat("#ffb258", 0.28, 0.35),
    black = mat("#100e0c");
  const lamp = new T.DirectionalLight(0xffebd6, 2.4);
  lamp.position.set(-7, 25, 32);
  scene.add(lamp, new T.HemisphereLight(0xfff3ea, 0x958699, 1.65));
  const rim = new T.DirectionalLight(0xffac5a, 2.8);
  rim.position.set(1, 4, -9);
  scene.add(rim);
  const mesh = (
    g: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const a = new T.Mesh(g, m);
    a.position.set(x, y, z);
    scene.add(a);
    return a;
  };
  const box = (
    w: number,
    h: number,
    d: number,
    m: T.Material,
    x: number,
    y: number,
    z: number,
  ) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z);
  const disk = (
    r: number,
    d: number,
    m: T.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const obj = mesh(new T.CylinderGeometry(r, r, d, 60), m, x, y, z);
    obj.rotation.x = Math.PI / 2;
    return obj;
  };
  const segment = (
    start: T.Vector3,
    end: T.Vector3,
    r: number,
    m: T.Material,
  ) => {
    const p = start.clone().lerp(end, 0.5),
      s = mesh(
        new T.CylinderGeometry(r, r, start.distanceTo(end), 10),
        m,
        p.x,
        p.y,
        p.z,
      );
    s.quaternion.setFromUnitVectors(
      vector(0, 1, 0),
      end.clone().sub(start).normalize(),
    );
    return s;
  };
  const body = new T.Shape();
  body.moveTo(0, 0);
  body.bezierCurveTo(-0.6, 10, 5, 18, 15, 14);
  body.bezierCurveTo(27, 9, 27, 21, 39, 19);
  body.bezierCurveTo(48, 18, 51, 10, 51, 0);
  body.bezierCurveTo(51, -10, 48, -18, 39, -19);
  body.bezierCurveTo(27, -21, 27, -9, 15, -14);
  body.bezierCurveTo(5, -18, -0.6, -10, 0, 0);
  const hole = new T.Path();
  hole.absarc(19, 0, 5.35, 0, Math.PI * 2, false);
  body.holes.push(hole);
  function layer(z: number, d: number, m: T.Material) {
    mesh(
      new T.ExtrudeGeometry(body, {
        depth: d,
        bevelEnabled: false,
        curveSegments: 60,
      }),
      m,
      0,
      0,
      z,
    );
  }
  layer(-9, 8.65, mahogany);
  layer(-0.35, 0.16, ivory);
  layer(-0.19, 0.19, spruce);
  disk(5.42, 0.04, black, 19, 0, -0.2);
  [5.48, 5.67, 6.05, 6.31, 6.5].forEach((r, i) =>
    mesh(
      new T.RingGeometry(r, r + (i === 1 ? 0.35 : 0.13), 96),
      i === 2 ? ivory : ebony,
      19,
      0,
      0.016,
    ),
  );
  box(3.6, 15, 0.58, ebony, 32, 0, 0.29);
  box(0.25, 8, 0.48, ivory, 31, 0, 0.79);
  box(35, 4.45, 2.2, mahogany, -17, 0, -1.07);
  box(45, 5, 0.48, ebony, -11.5, 0, 0.25);
  box(15, 7, 1.55, mahogany, -41.6, 0, -0.98);
  box(0.4, 5, 0.72, ivory, -34, 0, 0.38);
  const wires: T.Mesh[] = [];
  for (const s of range(6)) {
    const x = -36.8 - 4.45 * (s > 2 ? 5 - s : s),
      sign = s < 3 ? -1 : 1;
    disk(0.53, 1.05, chrome, x, sign * 2.4, -0.01);
    box(1.75, 1.04, 0.75, chrome, x, sign * 4, -1.1);
    segment(
      vector(x, sign * 2.4, 0.45),
      vector(-34, y(s, -34), 0.82),
      0.047,
      chrome,
    );
    disk(0.25, 0.23, ivory, 33, y(s, 31), 0.66);
    wires.push(
      segment(
        vector(-34, y(s, -34), 0.82),
        vector(31, y(s, 31), 1.05),
        0.03 + s * 0.011,
        s < 3 ? chrome : gold,
      ),
    );
    segment(
      vector(31, y(s, 31), 1.05),
      vector(33, y(s, 31), 0.68),
      0.07,
      chrome,
    );
  }
  for (let f = 1; f < 21; f++) {
    let x = fret(f);
    segment(vector(x, -2.5, 0.52), vector(x, 2.5, 0.52), 0.074, chrome);
    if ([3, 5, 7, 9, 12, 15, 17, 19].includes(f))
      for (const j of f === 12 ? [-1.04, 1.04] : [0])
        disk(0.205, 0.04, ivory, (x + fret(f - 1)) / 2, j, 0.5);
  }
  const capo = box(0.64, 5.9, 0.82, chrome, 0, 0, 1.24);
  const markers = range(6).map(() => {
    const a = mesh(new T.SphereGeometry(0.41, 20, 12), gold, 0, 0, 1.14);
    a.visible = false;
    return a;
  });
  const pickShape = new T.Shape();
  pickShape.moveTo(0, -1);
  pickShape.bezierCurveTo(-0.5, -0.95, -2, 1.6, 0, 1.6);
  pickShape.bezierCurveTo(2, 1.6, 0.5, -0.95, 0, -1);
  const pick = mesh(
    new T.ExtrudeGeometry(pickShape, {
      depth: 0.1,
      bevelSize: 0.04,
      bevelThickness: 0.02,
    }),
    gold,
    18,
    0,
    2.7,
  );
  pick.rotation.x = 0.72;
  pick.rotation.z = 0.24;
  const target = vector(0, 0, 0),
    eye = vector(0, 0, 0);
  let moving = true,
    current = initial,
    stamp = 0,
    frame = 0,
    ready = false,
    lastMotion = performance.now();
  function focus() {
    const x = fret(current.capo + 2);
    const f = current.focus;
    target.set(f === 1 ? x : f === 2 ? 19 : 1, 0, 0);
    const size =
      f === 1
        ? Math.max(17, 28 / cam.aspect)
        : f === 2
          ? Math.max(21, 28 / cam.aspect)
          : Math.max(46, 109 / cam.aspect);
    eye.copy(target).add(vector(0, -size * 0.45, size * 1.78));
    if (!ready) {
      cam.position.copy(eye);
      controls.target.copy(target);
      ready = true;
    }
    moving = true;
  }
  controls.addEventListener("start", () => (moving = false));
  function size() {
    let w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    gl.setSize(w, h);
    focus();
  }
  const ro = new ResizeObserver(size);
  ro.observe(el);
  size();
  function update(p: Props) {
    const was = current;
    current = p;
    lastMotion = performance.now();
    if (p.focus !== was.focus || p.capo !== was.capo) focus();
    if (p.flash !== was.flash) stamp = performance.now();
    capo.visible = p.capo > 0;
    capo.position.x = fret(p.capo) - 0.5;
    const pos = chord(p.name).pos;
    for (const s of range(6)) {
      const f = s === p.lastS && p.lastF >= 0 ? p.lastF : p.name ? pos[s] : -1;
      markers[s].visible = f > 0 && p.capo + f <= 20;
      const x = fret(p.capo + f) - 0.52;
      markers[s].position.set(x, y(s, x), 1.14);
    }
  }
  let visible = true;
  const observer = new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
  });
  observer.observe(el);
  function tick(t: number) {
    frame = requestAnimationFrame(tick);
    if (!visible || document.hidden) return;
    if (moving) {
      cam.position.lerp(eye, 0.12);
      controls.target.lerp(target, 0.12);
      if (cam.position.distanceTo(eye) < 0.015) moving = false;
    }
    const age = t - stamp;
    const s = current.lastS,
      amount = age > 0 ? Math.exp(-age / 140) : 0;
    pick.position.y = T.MathUtils.lerp(
      pick.position.y,
      s < 0 ? 3.5 : y(s, 18),
      0.26,
    );
    pick.position.z = 2.5 - amount * 0.7;
    pick.rotation.x = 0.72 + amount * 0.65;
    for (let j = 0; j < 6; j++) {
      wires[j].position.z =
        0.935 + (s === j ? amount * Math.sin(age * 0.18) * 0.2 : 0);
      markers[j].scale.setScalar(s === j ? 1 + amount * 0.35 : 1);
    }
    if (controls.update() || moving) lastMotion = t;
    if (t - lastMotion < 250 || age < 1450) gl.render(scene, cam);
  }
  update(initial);
  tick(0);
  return {
    update,
    dispose() {
      cancelAnimationFrame(frame);
      ro.disconnect();
      observer.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      wood.dispose();
      rose.dispose();
      gl.dispose();
      gl.domElement.remove();
    },
  };
}
export default function Model(p: Props) {
  const el = useRef<HTMLDivElement>(null),
    instance = useRef<ReturnType<typeof create> | null>(null),
    [error, set] = useState(false);
  useEffect(() => {
    try {
      instance.current = create(el.current!, p);
    } catch {
      set(true);
    }
    return () => instance.current?.dispose();
  }, []);
  useEffect(() => instance.current?.update(p), [p]);
  return (
    <div className="model" ref={el}>
      {error && <p>当前浏览器无法启用 3D 加速，下方指板仍可正常演奏。</p>}
    </div>
  );
}
