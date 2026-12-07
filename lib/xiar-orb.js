var pt = Object.defineProperty;
var ft = (o, t, e) => t in o ? pt(o, t, { enumerable: !0, configurable: !0, writable: !0, value: e }) : o[t] = e;
var ve = (o, t, e) => ft(o, typeof t != "symbol" ? t + "" : t, e);
import { useRef as ze, useEffect as Oe, useMemo as vt, useState as gt, createElement as wt } from "react";
import { createRoot as yt } from "react-dom/client";
import { jsx as Te, jsxs as $e } from "react/jsx-runtime";
import * as s from "three";
import { mergeVertices as bt } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const Mt = () => document.documentElement;
function I(o) {
  return getComputedStyle(Mt()).getPropertyValue(o).trim();
}
function y(o, t = 0) {
  const e = Number.parseFloat(I(o));
  return Number.isNaN(e) ? t : e;
}
function Be() {
  return performance.now();
}
function Je(o) {
  return requestAnimationFrame(o);
}
function St(o) {
  cancelAnimationFrame(o);
}
const xt = 0.05;
function Pt(o) {
  const t = o.image;
  o.dispose(), t && typeof t.close == "function" && t.close();
}
function Ct(o) {
  o.traverse((t) => {
    var n;
    const e = t;
    (n = e.geometry) == null || n.dispose();
    const a = Array.isArray(e.material) ? e.material : e.material ? [e.material] : [];
    for (const i of a) {
      for (const r of Object.values(i))
        r instanceof s.Texture && Pt(r);
      i.dispose();
    }
  });
}
function At(o, t, e = {}) {
  var F;
  let a;
  try {
    a = new s.WebGLRenderer({ alpha: !0, antialias: !0, powerPreference: "low-power" });
  } catch {
    return o.dataset.rendererUnavailable = "true", (F = e.onUnavailable) == null || F.call(e), Object.assign(() => {
    }, { setPaused: () => {
    } });
  }
  a.setPixelRatio(Math.min(window.devicePixelRatio || 1, y("--scene-dpr-max", 1.5))), a.setClearColor(0, 0), a.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block", o.appendChild(a.domElement);
  const n = new s.Scene(), i = new s.PerspectiveCamera(e.fov ?? 60, 1, 0.1, 400), d = t(n, i, a, () => a.render(n, i)), l = e.still === !0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches, h = 1e3 / Math.max(1, y("--scene-fps-max", 60));
  let c = 0, p = Be(), v = 0, u = !0, g = !1, w = !1;
  const m = (E) => {
    if (c = Je(m), E - v < h - 1) return;
    v = E;
    const R = Be(), Z = Math.min(xt, Math.max(0, (R - p) / 1e3));
    p = R, d(Z, R / 1e3), a.render(n, i);
  }, x = () => {
    c || l || g || !u || w || (p = Be(), c = Je(m));
  }, A = () => {
    St(c), c = 0;
  }, S = () => {
    const E = Math.max(1, o.clientWidth), R = Math.max(1, o.clientHeight);
    a.setSize(E, R, !1), i.aspect = E / R, i.updateProjectionMatrix(), l ? (d(0, 0), a.render(n, i)) : w && a.render(n, i);
  };
  S();
  const b = new ResizeObserver(S);
  b.observe(o);
  const M = new IntersectionObserver(([E]) => {
    u = E.isIntersecting, u ? x() : A();
  });
  M.observe(o);
  const j = (E) => {
    var R;
    E.preventDefault(), g = !0, A(), o.dataset.rendererUnavailable = "true", (R = e.onUnavailable) == null || R.call(e);
  };
  return a.domElement.addEventListener("webglcontextlost", j), x(), Object.assign(() => {
    var E;
    A(), b.disconnect(), M.disconnect(), a.domElement.removeEventListener("webglcontextlost", j), (E = d.dispose) == null || E.call(d), Ct(n), a.dispose(), a.forceContextLoss(), a.domElement.remove();
  }, {
    setPaused: (E) => {
      w = E, E ? (A(), a.render(n, i)) : x();
    }
  });
}
function Tt() {
  return ["--neon-gold", "--neon-pink", "--neon-cyan", "--neon-violet", "--neon-mint"].map(I);
}
function ne(o) {
  return I(o);
}
const we = 8, ye = -0.55, G = { radius: 0.5, height: 0.1 }, B = { radius: 0.3, height: 0.35 };
function kt() {
  const o = (n, i, r) => {
    const d = r / we * Math.PI * 2;
    return new s.Vector3(Math.cos(d) * n, i, Math.sin(d) * n);
  }, t = [new s.Plane(new s.Vector3(0, 1, 0), -0.35)], e = new s.Vector3(0, ye, 0);
  for (let n = 0; n < we; n++) {
    const i = o(G.radius, G.height, n), r = o(G.radius, G.height, n + 1);
    t.push(new s.Plane().setFromCoplanarPoints(i, r, o(B.radius, B.height, n))), t.push(new s.Plane().setFromCoplanarPoints(r, i, e));
  }
  const a = new s.Vector3(0, 0, 0);
  return t.map((n) => n.distanceToPoint(a) > 0 ? n.negate() : n);
}
function Et(o, t) {
  const e = new s.IcosahedronGeometry(1, o);
  e.deleteAttribute("normal"), e.deleteAttribute("uv");
  const a = bt(e), n = a.attributes.position, i = kt(), r = new s.Vector3(), d = (B.height + ye) / 2;
  for (let l = 0; l < n.count; l++) {
    r.fromBufferAttribute(n, l).normalize();
    let h = 1 / 0;
    for (const c of i) {
      const p = c.normal.dot(r);
      p > 1e-6 && (h = Math.min(h, -c.constant / p));
    }
    r.multiplyScalar(h), n.setXYZ(l, r.x * t, (r.y - d) * t, r.z * t);
  }
  return a.computeVertexNormals(), a;
}
function Rt(o) {
  const t = [new s.Vector2(0, ye), new s.Vector2(G.radius, G.height), new s.Vector2(B.radius, B.height), new s.Vector2(0, B.height)], e = [];
  for (let a = 0; a < t.length - 1; a++)
    for (let n = 0; n < o; n++) e.push(t[a].clone().lerp(t[a + 1], n / o));
  return e.push(t[t.length - 1].clone()), e;
}
function ht(o, t) {
  const e = new s.LatheGeometry(Rt(t), we);
  return e.translate(0, 0.20000000000000007 / 2, 0), e.scale(o, o, o), e;
}
const Lt = new s.Vector3(-0.4, 0.8, 0.5).normalize(), Qe = 0.45;
function It(o) {
  const t = ht(o, 1).toNonIndexed();
  t.computeVertexNormals();
  const e = t.attributes.normal, a = new Float32Array(e.count * 3), n = new s.Vector3();
  for (let i = 0; i < e.count; i++) {
    n.fromBufferAttribute(e, i);
    const r = Qe + (1 - Qe) * Math.max(0, n.dot(Lt));
    a.set([r, r, r], i * 3);
  }
  return t.setAttribute("color", new s.BufferAttribute(a, 3)), t;
}
const et = 0.5;
function zt() {
  const o = (a, n, i) => {
    const r = i / we * Math.PI * 2;
    return new s.Vector3(Math.cos(r) * a, n - (B.height + ye) / 2, Math.sin(r) * a);
  }, t = new s.Vector3(0, ye - (B.height + ye) / 2, 0), e = [Array.from({ length: we }, (a, n) => o(B.radius, B.height, n))];
  for (let a = 0; a < we; a++)
    e.push([o(G.radius, G.height, a), o(G.radius, G.height, a + 1), o(B.radius, B.height, a + 1), o(B.radius, B.height, a)]), e.push([o(G.radius, G.height, a + 1), o(G.radius, G.height, a), t]);
  return e;
}
const Ae = 128, Ot = 76, Gt = 28, Bt = new s.Vector3(-0.4, 0.8, 0.5).normalize(), tt = 0.45;
function _t(o, t, e, a, n) {
  const i = Math.cos(et), r = Math.sin(et), d = (u) => new s.Vector3(u.x, u.y * i - u.z * r, u.y * r + u.z * i), l = new s.Color(n), h = new s.Color(), c = new s.Vector3(), p = new s.Vector3(), v = zt().map((u) => u.map(d)).map((u) => {
    const g = c.subVectors(u[1], u[0]).cross(p.subVectors(u[2], u[0])).normalize().clone(), w = u.reduce((m, x) => m + x.z, 0) / u.length;
    return { corners: u, normal: g, depth: w };
  }).filter((u) => u.normal.z > 0).sort((u, g) => u.depth - g.depth);
  for (const { corners: u, normal: g } of v) {
    const w = tt + (1 - tt) * Math.max(0, g.dot(Bt));
    o.fillStyle = h.copy(l).multiplyScalar(w).getStyle(), o.beginPath(), u.forEach((m, x) => x ? o.lineTo(t + m.x * a, e - m.y * a) : o.moveTo(t + m.x * a, e - m.y * a)), o.closePath(), o.fill();
  }
}
const He = new s.Color(1, 1, 1), ce = (o, t) => `#${o.getHexString()}${Math.round(t * 255).toString(16).padStart(2, "0")}`;
function Dt(o = He) {
  const t = document.createElement("canvas");
  t.width = t.height = Ae;
  const e = t.getContext("2d"), a = new s.Color(o), n = Ae / 2, i = e.createRadialGradient(n, n, 0, n, n, n);
  i.addColorStop(0, ce(He, 1)), i.addColorStop(0.22, ce(a, 0.9)), i.addColorStop(0.55, ce(a, 0.25)), i.addColorStop(1, ce(a, 0)), e.fillStyle = i, e.fillRect(0, 0, Ae, Ae);
  const r = new s.CanvasTexture(t);
  return r.colorSpace = s.SRGBColorSpace, r;
}
function Ft(o) {
  const t = Ae * 2, e = document.createElement("canvas");
  e.width = e.height = t;
  const a = e.getContext("2d"), n = new s.Color(o), i = t / 2, r = a.createRadialGradient(i, i, 0, i, i, i);
  r.addColorStop(0, ce(n, 0.85)), r.addColorStop(0.45, ce(n, 0.35)), r.addColorStop(1, ce(n, 0)), a.fillStyle = r, a.fillRect(0, 0, t, t);
  const d = new s.CanvasTexture(e);
  return d.colorSpace = s.SRGBColorSpace, d;
}
function Vt(o, t) {
  const e = document.createElement("canvas"), a = e.getContext("2d"), n = o.length > 46 ? `${o.slice(0, 45)}…` : o, i = `600 34px ${I("--font-sans")}`;
  a.font = i, e.width = Math.ceil(a.measureText(n).width) + 80, e.height = Ot, a.font = i, a.fillStyle = I("--scene-card-bg"), a.strokeStyle = t, a.lineWidth = 3, a.beginPath(), a.roundRect(2, 2, e.width - 4, e.height - 4, 18), a.fill(), a.stroke(), _t(a, 30, e.height / 2, Gt, t), a.fillStyle = I("--scene-card-ink"), a.textBaseline = "middle", a.fillText(n, 52, e.height / 2 + 2);
  const r = new s.CanvasTexture(e);
  return r.colorSpace = s.SRGBColorSpace, [r, e.width / e.height];
}
function _e(o, t, e, a = 1) {
  const n = new s.Sprite(
    new s.SpriteMaterial({ map: o, color: t, transparent: !0, opacity: a, blending: s.AdditiveBlending, depthWrite: !1 })
  );
  return n.scale.setScalar(e), n;
}
function Nt(o, t) {
  return t.map(({ color: e, x: a, y: n, z: i, size: r, opacity: d }) => {
    const l = Ht(e, r, d);
    return l.position.set(a, n, i), o.add(l), l;
  });
}
function Ht(o, t, e) {
  const a = new s.Sprite(new s.SpriteMaterial({ map: Ft(o), transparent: !0, opacity: e, depthWrite: !1 }));
  return a.scale.setScalar(t), a;
}
function Wt(o, t, e, a) {
  const n = new s.BufferGeometry();
  return n.setAttribute("position", new s.BufferAttribute(o, 3)), n.setAttribute("color", new s.BufferAttribute(t, 3)), new s.Points(
    n,
    new s.PointsMaterial({ size: e, map: a, vertexColors: !0, transparent: !0, blending: s.AdditiveBlending, depthWrite: !1 })
  );
}
function jt(o, t, e) {
  const a = new Float32Array(o * 3), n = new s.Vector3();
  for (let i = 0; i < o; i++)
    n.randomDirection().multiplyScalar(t + Math.random() * (e - t)), a.set([n.x, n.y, n.z], i * 3);
  return a;
}
function Ut(o, t = 1) {
  const e = new s.BufferGeometry().setFromPoints([new s.Vector3(), new s.Vector3()]);
  return new s.Line(e, new s.LineBasicMaterial({ color: o, transparent: !0, opacity: t }));
}
function Xt(o, t) {
  const e = o.geometry.attributes.position;
  e.setXYZ(1, t.x, t.y, t.z), e.needsUpdate = !0;
}
const qt = (
  /* glsl */
  `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vToEye;
  varying float vSurge;
  void main() {
    vec3 p = position;
    float surge = 0.2 * sin(p.x * 2.7 + uTime * 1.1) * sin(p.y * 3.3 - uTime * 0.9) * sin(p.z * 3.1 + uTime * 0.7)
                + 0.035 * sin(p.y * 8.0 + p.x * 2.0 + uTime * 2.6);
    p += normal * surge;
    vSurge = surge;
    vNormal = normalize(normalMatrix * normal);
    vec4 viewPos = modelViewMatrix * vec4(p, 1.0);
    vToEye = normalize(-viewPos.xyz);
    gl_Position = projectionMatrix * viewPos;
  }
`
), Kt = (
  /* glsl */
  `
  uniform float uTime;
  uniform float uFlash;
  uniform vec3 uVeinColor;
  varying vec3 vNormal;
  varying vec3 vToEye;
  varying float vSurge;
  vec3 rainbow(float t) { return 0.55 + 0.45 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + t)); }
  void main() {
    float rim = pow(1.0 - max(dot(vNormal, vToEye), 0.0), 2.0);
    float vein = pow(abs(sin(vSurge * 34.0 + uTime * 1.8)), 12.0);
    vec3 colour = rainbow(uTime * 0.05 + vSurge * 1.4) * (0.04 + rim * 0.8) + uVeinColor * vein * 0.4 + uFlash * 0.5;
    gl_FragColor = vec4(colour, 1.0);
  }
`
), Yt = (
  /* glsl */
  `
  attribute vec4 aOrbit;   // radius, start angle, height, speed
  attribute vec3 aTint;
  uniform float uTime;
  uniform vec3 uPointer;
  uniform float uWave;
  varying vec3 vTint;
  varying float vOpacity;
  void main() {
    float radius = aOrbit.x;
    float angle = aOrbit.y + uTime * (1.5 / radius) * aOrbit.w;
    vec3 pos = vec3(cos(angle) * radius, aOrbit.z + sin(angle * 3.0 + uTime) * 0.15, sin(angle) * radius * 0.62);
    vec3 away = pos - uPointer;
    float push = exp(-dot(away, away) * 0.35);
    pos += normalize(away + 1e-4) * push * 1.6;
    float ring = exp(-pow(radius - uWave, 2.0) * 1.2);
    pos.y += ring * 1.4 * sin(angle * 5.0);
    pos.xz *= 1.0 + ring * 0.18;
    vTint = aTint * (0.9 + push * 1.8 + ring * 2.2);
    vOpacity = 0.6 + ring * 0.4;
    vec4 viewPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = (1.8 + aOrbit.w * 2.0 + ring * 4.0) * (30.0 / -viewPos.z);
    gl_Position = projectionMatrix * viewPos;
  }
`
), Zt = (
  /* glsl */
  `
  varying vec3 vTint;
  varying float vOpacity;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(vTint, smoothstep(0.5, 0.0, d) * vOpacity);
  }
`
), $t = 2, Jt = 0.9, Qt = 3, ot = 3, eo = 3.2, to = 0.3, nt = 3, oo = 6;
function no({ agents: o, headlines: t, pulse: e, centre: a }) {
  const n = ze(null), i = ze({ agents: o, headlines: t, pulse: e }), r = o.map((d) => d.id).join() + "|" + t.join("|");
  return Oe(() => {
    i.current = { agents: o, headlines: t, pulse: e };
  }), Oe(() => {
    const d = n.current;
    if (!d) return;
    const l = d.parentElement ?? d, h = new s.Vector2(9, 9), c = { startedAt: -10, now: 0 }, p = (w) => {
      const m = d.getBoundingClientRect();
      h.set((w.clientX - m.left) / m.width * 2 - 1, -((w.clientY - m.top) / m.height) * 2 + 1);
    }, v = (w) => {
      w.target.closest("a,button,input,textarea,label") || (c.startedAt = c.now);
    };
    l.addEventListener("pointermove", p), a || l.addEventListener("click", v);
    let u = i.current.pulse;
    const g = At(
      d,
      (w, m, x) => {
        const A = Tt(), S = Dt(He), b = new s.Group();
        w.add(b);
        const M = a == null ? void 0 : a(b, d, x), j = () => d.clientWidth / Math.max(1, d.clientHeight) > 1.1, he = () => ({ x: j() && !a ? 5.5 : 0, z: j() ? (M == null ? void 0 : M.cameraDistance) ?? 15 : M ? M.cameraDistance * 1.7 : 26, lookX: j() && !a ? 1.5 : 0 }), F = he();
        m.position.set(0, 3, F.z), b.position.x = F.x, Nt(w, [
          { color: ne("--scene-nebula-a"), x: -10, y: 4, z: -30, size: 34, opacity: 0.7 },
          { color: ne("--scene-nebula-b"), x: 14, y: -6, z: -30, size: 30, opacity: 0.7 },
          { color: ne("--scene-nebula-c"), x: 4, y: 9, z: -30, size: 26, opacity: 0.7 }
        ]);
        const E = new s.ShaderMaterial({
          uniforms: { uTime: { value: 0 }, uFlash: { value: 0 }, uVeinColor: { value: new s.Color(ne("--scene-plasma-veins")) } },
          vertexShader: qt,
          fragmentShader: Kt
        }), R = new s.Mesh(Et(Math.round(y("--scene-core-detail", 24)), y("--hero-core-size", 3.4)), E), Z = new s.Mesh(
          ht(y("--hero-cage-size", 5), $t),
          new s.MeshBasicMaterial({ color: ne("--scene-cage"), wireframe: !0, transparent: !0, opacity: 0.35 })
        ), V = _e(S, A[3], 8, 0.35);
        R.rotation.x = Z.rotation.x = y("--hero-gem-tilt", 0.4), M || b.add(R, Z, V);
        const U = new s.Group();
        U.rotation.x = y("--hero-gem-tilt", 0.4);
        const $ = new s.Group();
        for (let P = 0; P < ot; P++) {
          const C = new s.Mesh(
            new s.TorusGeometry(eo, 0.016, 8, 200),
            new s.MeshBasicMaterial({ color: A[P], transparent: !0, opacity: 0.8 })
          );
          C.rotation.y = P / ot * Math.PI, $.add(C);
        }
        U.add($), M || b.add(U);
        const H = Math.round(y("--scene-vortex-particles", 7e3)), X = new Float32Array(H * 4), q = new Float32Array(H * 3), Re = A.map((P) => new s.Color(P)), ue = new s.Color();
        for (let P = 0; P < H; P++) {
          const C = (M == null ? void 0 : M.clearance) ?? 3, z = C + Math.pow(Math.random(), 1.4) * (14 - C);
          X.set([z, Math.random() * Math.PI * 2, (Math.random() - 0.5) * (2.2 - z * 0.1), 0.25 + Math.random()], P * 4), ue.copy(Re[P % 5]).lerp(Re[(P + 2) % 5], Math.random() * 0.5), q.set([ue.r, ue.g, ue.b], P * 3);
        }
        const de = new s.BufferGeometry();
        de.setAttribute("position", new s.BufferAttribute(new Float32Array(H * 3), 3)), de.setAttribute("aOrbit", new s.BufferAttribute(X, 4)), de.setAttribute("aTint", new s.BufferAttribute(q, 3));
        const me = new s.ShaderMaterial({
          transparent: !0,
          depthWrite: !1,
          blending: s.AdditiveBlending,
          uniforms: { uTime: { value: 0 }, uPointer: { value: new s.Vector3(99, 0, 0) }, uWave: { value: 99 } },
          vertexShader: Yt,
          fragmentShader: Zt
        }), K = new s.Points(de, me);
        K.rotation.x = 0.32, K.frustumCulled = !1, b.add(K);
        const J = new s.Mesh(
          new s.RingGeometry(0.96, 1, 128),
          new s.MeshBasicMaterial({ color: ne("--scene-shockwave"), transparent: !0, side: s.DoubleSide, opacity: 0 })
        );
        J.rotation.x = -Math.PI / 2 + 0.32, b.add(J);
        const be = Math.round(y("--scene-star-count", 1500)), Me = Wt(jt(be, 30, 90), new Float32Array(be * 3).fill(0.9), 0.25, S);
        w.add(Me);
        const Le = new s.Color(ne("--scene-offline")), T = i.current.agents.map((P, C) => {
          const z = new s.Group();
          z.rotation.set(0.32 + (C - 2) * 0.12, 0, C % 2 ? 0.18 : -0.15), b.add(z);
          const re = new s.Mesh(It(y("--hero-orb-size", 0.8)), new s.MeshBasicMaterial({ color: P.color, vertexColors: !0 }));
          re.rotation.x = y("--hero-gem-tilt", 0.4);
          const Y = _e(S, P.color, 2.4), Se = Ut(P.color), xe = Array.from({ length: nt }, () => {
            const k = _e(S, P.color, 0.55);
            return b.add(k), k;
          });
          return z.add(re, Y), b.add(Se), { planet: re, halo: Y, beam: Se, packets: xe, radius: 5 + C * 0.9, speed: 0.22 - C * 0.025, phase: C * 1.25, color: new s.Color(P.color) };
        }), Q = i.current.headlines.slice(0, oo).map((P, C) => {
          const [z, re] = Vt(P, A[C % A.length]), Y = new s.Sprite(new s.SpriteMaterial({ map: z, transparent: !0, depthWrite: !1, color: ne("--scene-mute") }));
          return Y.scale.set(0.62 * re, 0.62, 1), b.add(Y), Y;
        }), pe = new s.Raycaster(), se = new s.Plane(new s.Vector3(0, 1, 0), 0), je = new s.Matrix4(), Ue = new s.Ray(), Xe = new s.Vector3(), ee = new s.Vector3();
        return Object.assign((P, C) => {
          c.now = C, M != null && M.update(P, C, m) && (c.startedAt = C), i.current.pulse !== u && (u = i.current.pulse, c.startedAt = C);
          const z = C - c.startedAt, re = i.current.agents;
          E.uniforms.uTime.value = C, E.uniforms.uFlash.value = Math.max(0, 1 - z * 2.5) * 0.9, me.uniforms.uTime.value = C, me.uniforms.uWave.value = z < Qt ? z * 7 : 99, J.scale.setScalar(0.5 + z * 7), J.material.opacity = Math.max(0, 1 - z / 2);
          const Y = 1 + Math.pow(Math.max(0, Math.sin(C * 2.4)), 10) * 0.25 + Math.max(0, 1 - z * 3) * 0.4;
          R.scale.setScalar(Y), V.scale.setScalar(8 * Y), R.rotation.y += P * 0.35, Z.rotation.y += P * 0.35, $.rotation.y += P * to, Me.rotation.y += P * 0.01, pe.setFromCamera(h, m), K.updateMatrixWorld(), je.copy(K.matrixWorld).invert(), Ue.copy(pe.ray).applyMatrix4(je);
          const Se = me.uniforms.uPointer.value;
          Ue.intersectPlane(se, Xe) ? Se.copy(Xe) : Se.set(99, 0, 0), T.forEach((k, te) => {
            var Ye;
            const oe = ((Ye = re[te]) == null ? void 0 : Ye.online) ?? !1, qe = k.phase + C * k.speed;
            k.planet.rotation.y += P * Jt, k.planet.position.set(Math.cos(qe) * k.radius, 0, Math.sin(qe) * k.radius), k.halo.position.copy(k.planet.position);
            const Ke = oe ? k.color : Le;
            k.planet.material.color.copy(Ke), k.halo.material.color.copy(Ke), k.halo.scale.setScalar(oe ? 2.2 + Math.sin(C * 4 + te) * 0.5 : 1), k.planet.getWorldPosition(ee), b.worldToLocal(ee);
            const Pe = M != null && M.radius ? Math.min(1, M.radius / Math.max(1e-3, ee.length())) : 0;
            if (Xt(k.beam, ee), Pe > 0) {
              const fe = k.beam.geometry.attributes.position;
              fe.setXYZ(0, ee.x * Pe, ee.y * Pe, ee.z * Pe), fe.needsUpdate = !0;
            }
            k.beam.material.opacity = oe ? 0.5 + Math.sin(C * 5 + te) * 0.25 : 0.05, k.packets.forEach((fe, mt) => {
              const Ze = (C * 0.6 + mt / nt + te * 0.17) % 1;
              fe.position.copy(ee).multiplyScalar(1 - Ze * (1 - Pe)), fe.visible = oe, fe.material.opacity = Math.sin(Ze * Math.PI);
            });
          }), Q.forEach((k, te) => {
            const oe = C * 0.09 + te * (Math.PI * 2 / Q.length);
            k.position.set(Math.cos(oe) * 9.2, Math.sin(C * 0.5 + te) * 0.7 + (te % 2 ? 1.6 : -1.4), Math.sin(oe) * 9.2 * 0.55), k.material.opacity = 0.35 + 0.65 * (Math.sin(oe) * 0.5 + 0.5);
          });
          const xe = he();
          b.position.x += (xe.x - b.position.x) * 0.1, m.position.x += (h.x * 2.5 - m.position.x) * 0.03, m.position.y += (3 + h.y * 2 - m.position.y) * 0.03, m.position.z += (xe.z - m.position.z) * 0.1, m.lookAt(xe.lookX, 0, 0);
        }, { dispose: () => M == null ? void 0 : M.dispose() });
      },
      { fov: 50 }
    );
    return () => {
      l.removeEventListener("pointermove", p), l.removeEventListener("click", v), g();
    };
  }, [r]), /* @__PURE__ */ Te("div", { ref: n, className: "scene-host scene-core", "aria-hidden": "true" });
}
var ao = Object.defineProperty, io = (o, t, e) => t in o ? ao(o, t, { enumerable: !0, configurable: !0, writable: !0, value: e }) : o[t] = e, O = (o, t, e) => io(o, typeof t != "symbol" ? t + "" : t, e);
function at(o) {
  return o.length ? o.reduce((t, e) => t + e, 0) / o.length : 0;
}
var f = /* @__PURE__ */ ((o) => (o.sil = "viseme_sil", o.PP = "viseme_PP", o.FF = "viseme_FF", o.TH = "viseme_TH", o.DD = "viseme_DD", o.kk = "viseme_kk", o.CH = "viseme_CH", o.SS = "viseme_SS", o.nn = "viseme_nn", o.RR = "viseme_RR", o.aa = "viseme_aa", o.E = "viseme_E", o.I = "viseme_I", o.O = "viseme_O", o.U = "viseme_U", o))(f || {});
const it = {
  [f.sil]: "silence",
  [f.PP]: "plosive",
  [f.FF]: "fricative",
  [f.TH]: "fricative",
  [f.DD]: "plosive",
  [f.kk]: "plosive",
  [f.CH]: "fricative",
  [f.SS]: "fricative",
  [f.nn]: "plosive",
  [f.RR]: "fricative",
  [f.aa]: "vowel",
  [f.E]: "vowel",
  [f.I]: "vowel",
  [f.O]: "vowel",
  [f.U]: "vowel"
  /* vowel */
};
class so {
  // Max duration in ms before penalty kicks in
  constructor(t = {
    fftSize: 2048,
    historySize: 10
  }) {
    O(this, "features", null), O(this, "viseme", f.sil), O(this, "audioContext"), O(this, "analyser"), O(this, "dataArray"), O(this, "history"), O(this, "historySize"), O(this, "sampleRate"), O(this, "binWidth"), O(this, "bands"), O(this, "audioSource"), O(this, "state", "silence"), O(this, "visemeStartTime", 0), O(this, "maxVisemeDuration", 100);
    const { fftSize: e = 2048, historySize: a = 10 } = t;
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)(), this.analyser = this.audioContext.createAnalyser(), this.analyser.fftSize = e, this.dataArray = new Uint8Array(this.analyser.frequencyBinCount), this.history = [], this.historySize = a, this.sampleRate = this.audioContext.sampleRate, this.binWidth = this.sampleRate / e, this.bands = [
      { start: 50, end: 200 },
      // Band 1: Low energy
      { start: 200, end: 400 },
      // Band 2: F1 lower
      { start: 400, end: 800 },
      // Band 3: F1 mid
      { start: 800, end: 1500 },
      // Band 4: F2 front
      { start: 1500, end: 2500 },
      // Band 5: F2/F3
      { start: 2500, end: 4e3 },
      // Band 6: Fricatives
      { start: 4e3, end: 8e3 }
      // Band 7: High fricatives
    ];
  }
  connectAudio(t) {
    if (this.audioContext.resume(), this.history = [], this.features = null, this.state = "silence", this.visemeStartTime = performance.now(), this.audioSource !== t) {
      if (this.audioSource = t, !t.src) {
        console.warn("An audio source must be set before connecting");
        return;
      }
      this.audioContext.createMediaElementSource(t).connect(this.analyser), this.analyser.connect(this.audioContext.destination);
    }
  }
  // Connect live microphone
  async connectMicrophone() {
    try {
      const t = await navigator.mediaDevices.getUserMedia({ audio: !0 }), e = this.audioContext.createMediaStreamSource(t);
      return e.connect(this.analyser), this.analyser.connect(this.audioContext.destination), e;
    } catch (t) {
      throw console.error("Error accessing microphone:", t), t;
    }
  }
  extractFeatures() {
    this.analyser.getByteFrequencyData(this.dataArray);
    const t = this.bands.map(({ start: l, end: h }) => {
      const c = Math.round(l / this.binWidth), p = Math.min(
        Math.round(h / this.binWidth),
        this.dataArray.length - 1
      );
      return at(Array.from(this.dataArray.slice(c, p))) / 255;
    });
    let e = 0, a = 0;
    for (let l = 0; l < this.dataArray.length; l++) {
      const h = l * this.binWidth, c = this.dataArray[l] / 255;
      e += c, a += h * c;
    }
    const n = e > 0 ? a / e : 0, i = at(t), r = t.map((l, h) => {
      if (this.history.length < 2) return 0;
      const c = this.history[this.history.length - 2].bands[h];
      return l - c;
    }), d = {
      bands: t,
      deltaBands: r,
      volume: i,
      centroid: n
    };
    return e > 0 && (this.history.push(d), this.history.length > this.historySize && this.history.shift()), d;
  }
  getAveragedFeatures() {
    const t = this.history.length, e = {
      volume: 0,
      centroid: 0,
      bands: Array(this.bands.length).fill(0)
    };
    for (const n of this.history)
      e.volume += n.volume, e.centroid += n.centroid, n.bands.forEach((i, r) => e.bands[r] += i);
    const a = e.bands.map((n) => n / t);
    return {
      volume: e.volume / t,
      centroid: e.centroid / t,
      bands: a,
      deltaBands: a
    };
  }
  detectState() {
    const t = this.history[this.history.length - 1];
    if (!t) {
      this.state = "silence", this.viseme = f.sil;
      return;
    }
    const e = this.getAveragedFeatures(), a = t.volume - e.volume, n = t.centroid - e.centroid, i = this.computeVisemeScores(
      t,
      e,
      a,
      n
    ), r = this.adjustScoresForConsistency(i);
    let d = -1 / 0, l = f.sil;
    for (const c in r)
      r[c] > d && (d = r[c], l = c);
    let h = it[l];
    l !== this.viseme && (this.visemeStartTime = performance.now()), this.state = h, this.viseme = l;
  }
  // Compute scores for each viseme
  computeVisemeScores(t, e, a, n) {
    const i = {
      [f.sil]: 0,
      [f.PP]: 0,
      [f.FF]: 0,
      [f.TH]: 0,
      [f.DD]: 0,
      [f.kk]: 0,
      [f.CH]: 0,
      [f.SS]: 0,
      [f.nn]: 0,
      [f.RR]: 0,
      [f.aa]: 0,
      [f.E]: 0,
      [f.I]: 0,
      [f.O]: 0,
      [f.U]: 0
    }, [r, d, l, h, c, p, v] = t.bands;
    if (e.volume < 0.2 && t.volume < 0.2 && (i[f.sil] = 1), Object.entries(it).forEach(([u, g]) => {
      g === "plosive" && (a < 0.01 && (i[u] -= 0.5), e.volume < 0.2 && (i[u] += 0.2), n > 1e3 && (i[u] += 0.2));
    }), t.centroid > 1e3 && t.centroid < 8e3 && (t.centroid > 7e3 ? i[f.DD] += 0.6 : t.centroid > 5e3 ? i[f.kk] += 0.6 : t.centroid > 4e3 ? (i[f.PP] += 1, v > 0.25 && t.centroid < 6e3 && (i[f.DD] += 1.4)) : i[f.nn] += 0.6), n > 1e3 && t.centroid > 6e3 && e.centroid > 5e3 && t.bands[6] > 0.4 && e.bands[6] > 0.3 && (i[f.FF] = 0.7), e.volume > 0.1 && e.centroid < 6e3 && t.centroid < 6e3) {
      const [u, g, w, m, x] = e.bands, A = Math.abs(u - g), S = Math.max(
        Math.abs(g - w),
        Math.abs(g - m),
        Math.abs(w - m)
      );
      (w > 0.1 || m > 0.1) && (m > w && (i[f.aa] = 0.8, w > g && (i[f.aa] += 0.2)), w > g && w > m && (i[f.I] = 0.7), A < 0.25 && (i[f.U] = 0.7), S < 0.25 && (i[f.O] = 0.9), g > w && w > m && (i[f.E] = 1), w < 0.2 && m > 0.3 && (i[f.I] = 0.7), w > 0.25 && x > 0.25 && (i[f.O] = 0.7), w < 0.15 && x < 0.15 && (i[f.U] = 0.7));
    }
    return i;
  }
  // Adjust scores based on current state and viseme for consistency
  adjustScoresForConsistency(t) {
    const e = { ...t };
    if (this.viseme && this.state) {
      const a = performance.now() - this.visemeStartTime;
      for (const n in e)
        if (n === this.viseme) {
          let i;
          if (a <= 100)
            i = 1.3;
          else if (a <= this.maxVisemeDuration) {
            const r = this.maxVisemeDuration - 100;
            i = 1.3 - 0.3 * ((a - 100) / r);
          } else {
            const r = a - this.maxVisemeDuration;
            i = Math.max(0.5, 1 - r / 1e3);
          }
          e[n] *= i;
        }
    }
    return e;
  }
  processAudio() {
    this.features = this.extractFeatures(), this.detectState();
  }
}
class ro {
  constructor() {
    ve(this, "audio", null);
    ve(this, "lipsync", null);
    ve(this, "speaking", !1);
    ve(this, "finishCurrent", null);
    ve(this, "spectrum", new Uint8Array(0));
  }
  /** Plays the clip and resolves when it ends, fails or is stopped. */
  async play(t) {
    this.stop();
    const e = this.audio ?? (this.audio = new Audio()), a = URL.createObjectURL(t);
    e.src = a, this.lipsync || (this.lipsync = new so(), this.lipsync.connectAudio(e)), await this.lipsync.audioContext.resume(), await new Promise((n) => {
      const i = () => {
        e.removeEventListener("ended", i), e.removeEventListener("error", i), URL.revokeObjectURL(a), this.speaking = !1, this.finishCurrent = null, n();
      };
      this.finishCurrent = i, e.addEventListener("ended", i), e.addEventListener("error", i), this.speaking = !0, e.play().catch(i);
    });
  }
  /** Whether a clip is being said right now (dictation stops listening while XIAR speaks, so it does not write down her voice). */
  get isSpeaking() {
    return this.speaking;
  }
  /**
    How loud the voice is right now (0 to 1) and, in `bars`, how much sound there is in each slice of the voice from low to high (each 0 to 1).
    Everything is 0 when nothing is being said. Call once per frame; it only reads the sound and changes nothing (the XIAR orb uses it).
  */
  levels(t) {
    var d;
    const e = this.speaking ? (d = this.lipsync) == null ? void 0 : d.analyser : void 0;
    if (!e)
      return t.fill(0), 0;
    this.spectrum.length !== e.frequencyBinCount && (this.spectrum = new Uint8Array(e.frequencyBinCount)), e.getByteFrequencyData(this.spectrum);
    const a = e.context.sampleRate / 2 / this.spectrum.length, n = Math.log(80), i = Math.log(7e3);
    let r = 0;
    for (let l = 0; l < t.length; l += 1) {
      const h = Math.max(1, Math.floor(Math.exp(n + (i - n) * l / t.length) / a)), c = Math.max(h + 1, Math.ceil(Math.exp(n + (i - n) * (l + 1) / t.length) / a));
      let p = 0;
      for (let v = h; v < c && v < this.spectrum.length; v += 1) p += this.spectrum[v];
      t[l] = p / (c - h) / 255, r += t[l];
    }
    return Math.min(1, r / t.length * 2.2);
  }
  /** Stops whatever is playing. */
  stop() {
    var t;
    this.finishCurrent && ((t = this.audio) == null || t.pause(), this.finishCurrent());
  }
  /**
    What the mouth should do for this moment, or null when nothing is being said. `viseme` is the mouth shape (`viseme_aa`,
    `viseme_PP`, ...) and `volume` how loud the sound is, which drives a model that only has an open-mouth shape. Call once per frame.
  */
  mouth() {
    var t;
    return !this.speaking || !this.lipsync ? null : (this.lipsync.processAudio(), { viseme: this.lipsync.viseme, volume: ((t = this.lipsync.features) == null ? void 0 : t.volume) ?? 0 });
  }
}
const lo = new ro();
function Ee(o, t, e, a, n, i, r) {
  const d = I("--orb-gold-light"), l = I("--orb-gold"), h = I("--orb-gold-deep"), c = r === "bright" ? [[0, h], [0.2, l], [0.4, d], [0.55, l], [0.8, h], [1, l]] : [[0, h], [0.3, h], [0.5, l], [0.68, h], [1, h]], p = o.createLinearGradient(t, e, a, n);
  for (let v = 0; v < i; v += 1)
    for (const [u, g] of c) p.addColorStop(Math.min(1, (v + u) / i), g);
  return p;
}
const W = 4096, ie = 2048, _ = 0.9, ge = Math.PI / 4;
function co(o) {
  let t = o >>> 0;
  return () => (t = Math.imul(t, 1664525) + 1013904223 >>> 0, t / 4294967296);
}
function ut(o, t) {
  const e = Math.hypot(o, t), a = Math.atan2(t, o), n = Math.sin(e), i = n * Math.cos(a), r = n * Math.sin(a), d = Math.cos(e), l = Math.atan2(i, d), h = Math.asin(Math.max(-1, Math.min(1, r)));
  return [(0.5 + l / (2 * Math.PI)) * W, (0.5 - h / Math.PI) * ie];
}
function D(o, t, e, a, n = 1) {
  if (t.length < 2) return;
  o.strokeStyle = a, o.globalAlpha = n, o.lineWidth = e, o.lineCap = "round", o.lineJoin = "round", o.beginPath();
  let i = null;
  for (let r = 0; r < t.length - 1; r += 1) {
    const d = t[r], l = t[r + 1], h = Math.max(1, Math.ceil(Math.hypot(l[0] - d[0], l[1] - d[1]) / 0.02));
    for (let c = 0; c <= h; c += 1) {
      const p = c / h, v = ut(d[0] + (l[0] - d[0]) * p, d[1] + (l[1] - d[1]) * p);
      !i || Math.abs(v[0] - i[0]) > W / 2 ? o.moveTo(v[0], v[1]) : o.lineTo(v[0], v[1]), i = v;
    }
  }
  o.stroke();
}
const ae = (o, t = 0, e = Math.PI * 2, a = 0.05) => {
  const n = [], i = Math.max(2, Math.ceil(Math.abs(e - t) / a));
  for (let r = 0; r <= i; r += 1) {
    const d = t + (e - t) * r / i;
    n.push([Math.cos(d) * o, Math.sin(d) * o]);
  }
  return n;
}, ke = (o, t) => [Math.cos(t) * o, Math.sin(t) * o];
function De(o, t, e, a, n) {
  D(o, ae(e, 0, Math.PI * 2, 0.5).map((i) => [i[0] + t[0], i[1] + t[1]]), 3, a, n), D(o, [t, [t[0] + 5e-4, t[1]]], 6, a, n);
}
const ho = (o, t) => Math.abs((o - t + Math.PI * 3) % (Math.PI * 2) - Math.PI);
function uo(o, t, e, a, n) {
  const i = [e];
  let [r, d] = e, l = Math.round(t / ge);
  for (let h = 0; h < a; h += 1) {
    const c = 0.07 + o() * 0.22;
    if (r += Math.cos(l * ge) * c, d += Math.sin(l * ge) * c, i.push([r, d]), Math.hypot(r, d) > 2.75) break;
    const p = o();
    let v = p < 0.35 ? l : p < 0.68 ? l + 1 : l - 1;
    ho(v * ge, Math.atan2(d, r) + n) > Math.PI / 2 + 0.01 && (v = l), l = v;
  }
  return i;
}
function mo(o, t) {
  return o.map((e, a) => {
    const n = o[Math.max(0, a - 1)], i = o[Math.min(o.length - 1, a + 1)], r = Math.atan2(i[1] - n[1], i[0] - n[0]) + Math.PI / 2;
    return [e[0] + Math.cos(r) * t, e[1] + Math.sin(r) * t];
  });
}
function po(o) {
  const t = I("--orb-circuit-pink"), e = Ee(o, W * 0.25, 0, W * 0.75, ie, 5, "bright"), a = Ee(o, W * 0.25, ie, W * 0.75, 0, 4, "deep"), n = co(20251102), i = Math.max(0.2, Number.parseFloat(I("--orb-circuit-density")) || 1), r = Math.round(150 * i);
  for (let l = 0; l < r; l += 1) {
    const h = _ * 1.1 + n() * (2.6 - _ * 1.1), c = n() * Math.PI * 2, p = ke(h, c), v = Math.floor(n() * 8), u = [p];
    let [g, w] = p, m = v;
    const x = 3 + Math.floor(n() * 6);
    for (let S = 0; S < x; S += 1) {
      const b = 0.05 + n() * 0.16;
      g += Math.cos(m * ge) * b, w += Math.sin(m * ge) * b, u.push([g, w]), m += n() < 0.5 ? 0 : n() < 0.5 ? 1 : -1;
    }
    const A = n() < 0.5 ? t : n() < 0.5 ? a : e;
    D(o, u, 2.2, A, 0.55), De(o, u[0], 0.012, A, 0.7), De(o, u[u.length - 1], 0.012, A, 0.7);
  }
  for (let l = 0; l < Math.round(26 * i); l += 1) {
    const h = ke(_ + 0.2 + n() * (2.5 - _ - 0.2), n() * Math.PI * 2), c = 0.05 + n() * 0.06, p = 0.035 + n() * 0.05, v = n() < 0.5 ? t : e;
    D(o, [[h[0] - c, h[1] - p], [h[0] + c, h[1] - p], [h[0] + c, h[1] + p], [h[0] - c, h[1] + p], [h[0] - c, h[1] - p]], 3, v, 0.85);
    for (let u = -2; u <= 2; u += 1)
      D(o, [[h[0] + u * (c / 2.4), h[1] - p], [h[0] + u * (c / 2.4), h[1] - p - 0.03]], 2.2, v, 0.8), D(o, [[h[0] + u * (c / 2.4), h[1] + p], [h[0] + u * (c / 2.4), h[1] + p + 0.03]], 2.2, v, 0.8);
  }
  const d = Math.round(104 * i);
  for (let l = 0; l < d; l += 1) {
    const h = l / d * Math.PI * 2 + (n() - 0.5) * 0.08, c = ke(_, h), p = uo(n, h, c, 5 + Math.floor(n() * 9), 0), v = Math.sin(h) > 0, u = n() < 0.72 ? v ? t : a : e, g = n() < 0.55 ? [0] : n() < 0.5 ? [-0.018, 0.018] : [-0.03, 0, 0.03];
    for (const w of g) {
      const m = w === 0 ? p : mo(p, w);
      D(o, m, w === 0 ? 3.4 : 2.6, u, 0.95), De(o, m[m.length - 1], 0.014, u, 0.9);
    }
  }
}
function fo(o) {
  const t = I("--orb-ring-accent"), e = Ee(o, W / 2 - 620, ie / 2 - 620, W / 2 + 620, ie / 2 + 620, 2, "bright");
  D(o, ae(_), 4, e, 0.95), D(o, ae(_ * 0.93), 2.4, e, 0.55);
  for (let n = 0; n < 360; n += 3) {
    const i = n * Math.PI / 180, r = n % 15 === 0;
    D(o, [ke(_ * (r ? 0.82 : 0.86), i), ke(_ * 0.91, i)], r ? 3.2 : 1.8, e, r ? 0.95 : 0.6);
  }
  const a = [[10, 75], [100, 160], [185, 250], [275, 345]];
  for (const [n, i] of a) D(o, ae(_ * 0.76, n * Math.PI / 180, i * Math.PI / 180), 11, e, 0.5);
  D(o, ae(_ * 0.76, 100 * Math.PI / 180, 160 * Math.PI / 180), 5, t, 0.9), D(o, ae(_ * 0.62), 4.4, e, 0.95), D(o, ae(_ * 0.5, 0, Math.PI * 2, 0.12), 2.2, e, 0.6);
}
function vo(o) {
  o.beginPath(), o.rect(0, 0, W, ie), ae(_, 0, Math.PI * 2, 0.02).forEach(([t, e], a) => {
    const [n, i] = ut(t, e);
    a === 0 ? o.moveTo(n, i) : o.lineTo(n, i);
  }), o.closePath(), o.clip("evenodd");
}
function go() {
  const o = document.createElement("canvas");
  o.width = W, o.height = ie;
  const t = o.getContext("2d"), e = document.createElement("canvas");
  e.width = W, e.height = ie;
  const a = e.getContext("2d");
  t && a && (t.save(), vo(t), po(t), t.restore(), fo(t), t.globalAlpha = 1, a.filter = "blur(7px)", a.drawImage(o, 0, 0), a.filter = "none", a.globalCompositeOperation = "lighter", a.drawImage(o, 0, 0));
  const n = new s.CanvasTexture(e);
  return n.minFilter = s.LinearMipmapLinearFilter, n.magFilter = s.LinearFilter, n.generateMipmaps = !0, n.anisotropy = 4, n;
}
function wo(o, t) {
  let e = 0, a = 0;
  const n = (i, r) => {
    const d = Math.hypot(i, r) / t, l = d > 1 ? 1 / d : 1;
    e = i / t * l, a = -r / t * l;
  };
  {
    const i = (r) => {
      const d = o.getBoundingClientRect();
      n(r.clientX - (d.left + d.width / 2), r.clientY - (d.top + d.height / 2));
    };
    return window.addEventListener("pointermove", i), { read: () => [e, a], stop: () => window.removeEventListener("pointermove", i) };
  }
}
const Ie = 32, Ge = 24, dt = 6, st = (
  /* glsl */
  `
  varying vec3 vNormalView;
  varying vec3 vObject;
  void main() {
    vNormalView = normalize(normalMatrix * normal);
    vObject = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
), yo = (
  /* glsl */
  `
  precision highp float;
  #define HISTORY ${Ie}
  #define BARS ${Ge}
  #define TOP_BARS ${dt}
  #define SPIKES 9
  #define SPIKE_SPACING 0.349
  #define SPIKE_HALF_WIDTH 0.1745
  uniform float uTime;
  uniform float uLevel;
  uniform float uHistory[HISTORY];
  uniform float uBars[BARS];
  uniform float uTop[TOP_BARS];
  uniform vec2 uGaze;
  uniform float uPixelRatio;
  uniform float uScanPitch;
  uniform float uScanLit;
  uniform float uScanDim;
  uniform float uBarGlow;
  uniform vec3 uBarLit;
  uniform float uDiamondMin;
  uniform float uDiamondMax;
  uniform float uRippleOpacity;
  uniform float uColumns;
  uniform float uRippleSeconds;
  uniform float uRings;
  uniform vec3 uDeep;
  uniform vec3 uDigits;
  uniform vec3 uRipple;
  uniform vec3 uBarColor;
  uniform vec3 uCore;
  uniform vec3 uGlass;
  uniform sampler2D uGlyphs;
  varying vec3 vNormalView;
  varying vec3 vObject;

  const float PI = 3.14159265;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  // the voice level that left the centre "age" (0 = just now, 1 = the oldest we remember), smoothly between samples
  float past(float age) {
    float at = clamp(age, 0.0, 1.0) * float(HISTORY - 1);
    int i = int(floor(at));
    int j = min(i + 1, HISTORY - 1);
    return mix(uHistory[i], uHistory[j], fract(at));
  }

  void main() {
    vec3 n = normalize(vNormalView);
    vec2 face = n.xy;                                   // where on the face of the globe we are, from -1 to 1
    float rim0 = clamp(length(face), 0.0, 1.0);         // 0 in the middle of the face, 1 at the rim (used by the glass)

    // everything inside the globe is centred on the core, and the core looks toward the mouse: the middle moves a little that way
    vec2 centre = uGaze * 0.42;
    float reach = 1.0 + length(centre);
    vec2 p = face - centre;
    float d = clamp(length(p) / reach, 0.0, 1.0);       // 0 at the core, 1 at the farthest rim

    // ---- the water: how loud she was when each ring left the core (the ring at d left d * uRippleSeconds ago)
    float spoken = past(d);
    float phase = (d - uTime / uRippleSeconds) * uRings * 2.0 * PI;
    float wave = sin(phase);                            // the height of the water at this spot
    float slope = cos(phase);                           // how steep it is here: steep water catches the light
    float swell = spoken * (1.0 - d * 0.4);

    // ---- digits in streams that run from the rim in to the core, seen through a fisheye lens.
    // Across the globe the streams are angles; along a stream the distance is ln(tan(angle / 2)) (a map of the ball that keeps every 0 and 1
    // square on its surface), so the digits are large at the rim and shrink toward the core like a tunnel.
    float theta = asin(d);                              // the angle between this spot and the core
    float along = log(max(tan(theta * 0.5), 0.0001)) + wave * swell * 0.11;   // the waves push the digits in and out, like a ripple on water
    float turn = atan(p.y, p.x) / (2.0 * PI) + 0.5 + slope * swell * 0.004;
    float spokeAt = turn * uColumns;
    float spoke = floor(spokeAt);
    float speed = 0.5 + 1.3 * hash(vec2(spoke, 3.0));
    float u = along * uColumns / (2.0 * PI) + uTime * speed;   // moving the pattern like this makes the digits flow inward
    vec2 cell = vec2(spoke, floor(u));
    vec2 inside = vec2(fract(spokeAt), fract(u));
    float which = step(0.5, hash(cell + floor(uTime * 0.5 * hash(cell)) * 7.0));
    float glyph = texture2D(uGlyphs, vec2((inside.x + which) * 0.5, inside.y)).r;
    float lit = step(0.28, hash(cell + 11.0));
    // a bright head to each stream, fading into a tail behind it
    float head = fract(u * 0.12 + hash(vec2(spoke, 9.0)));
    float tail = 0.25 + 0.75 * pow(head, 2.0);
    float nearCore = smoothstep(0.05, 0.16, d);         // the very middle is left to the glowing core
    // where the water is steep it catches the light: the digits there turn from blue toward pink and flare up
    float caught = clamp(abs(slope) * swell * 1.6, 0.0, 1.0) * uRippleOpacity;
    vec3 digitColour = mix(uDigits, uRipple, caught * 0.7);
    vec3 digits = digitColour * glyph * lit * tail * nearCore * (0.95 + 0.9 * uLevel + 1.6 * caught);

    // ---- a soft shine on the water itself, so the rings read as water and not as paint
    float crest = pow(max(wave, 0.0), 6.0) * swell;
    vec3 ripples = uRipple * crest * 0.55 * uRippleOpacity;

    // ---- the core: a soft red eye that glows brighter as she speaks and turns toward the mouse
    float disc = smoothstep(0.2, 0.04, d);
    float halo = exp(-d * 5.0);
    vec3 core = uCore * (disc * (0.7 + 0.8 * uLevel) + halo * (0.25 + 0.6 * uLevel));
    core += vec3(1.0) * pow(disc, 3.0) * 0.25 * (0.4 + uLevel);

    // ---- two layers of voice meters across the middle of the shell; they stand still on the face of the globe
    // Both analysers lie on the shell and turn with the core: the shell is turned (left-right, then up-down) so the spot the core looks toward
    // becomes the front, and everything below is measured on the turned shell. When the core looks at the mouse, the analysers go with it.
    vec3 look = vec3(centre, sqrt(max(0.0, 1.0 - dot(centre, centre))));
    float lookLon = atan(look.x, look.z);
    float lookLat = asin(clamp(look.y, -1.0, 1.0));
    vec3 turned = vec3(vObject.x * cos(lookLon) - vObject.z * sin(lookLon), vObject.y, vObject.x * sin(lookLon) + vObject.z * cos(lookLon));
    vec3 shell = vec3(turned.x, turned.y * cos(lookLat) - turned.z * sin(lookLat), turned.y * sin(lookLat) + turned.z * cos(lookLat));
    float lonRad = atan(shell.x, shell.z);                             // 0 facing the core, positive to the right
    float bandFade = smoothstep(0.0, 0.25, shell.z + 0.1);                 // fades toward the sides, where the band turns away

    // back layer: a row of red diamonds that lie on the shell itself, like a skin: they are measured round the globe (the way across) and up
    // from its middle line (the way up), so they curve with the glass and narrow where the shell turns away. Each keeps a fixed width with
    // straight edges running up and down to a point; the voice only stretches the top and bottom points.
    float lat = abs(asin(clamp(shell.y, -1.0, 1.0)));                // how far up or down the shell this spot is, in radians
    float body = 0.0;
    for (int i = 0; i < SPIKES; i += 1) {
      float middle = (float(i) - (float(SPIKES) - 1.0) * 0.5) * SPIKE_SPACING;          // where this diamond's middle sits round the globe, in radians
      float voiceAt = (abs(middle) / (2.0 * PI) + 0.5) * float(BARS);                    // the voice meter band that lies behind that spot
      int v0 = int(floor(voiceAt)) % BARS;
      int v1 = (v0 + 1) % BARS;
      float voice = mix(uBars[v0], uBars[v1], fract(voiceAt));
      float flicker = 0.8 + 0.2 * hash(vec2(float(min(i, SPIKES - 1 - i)), floor(uTime * 14.0)));   // the same for a diamond and its mirror, and small, so the order below always holds
      // tallest at the two ends and shorter and shorter toward the middle (the same for a diamond and its mirror)
      int place = min(i, SPIKES - 1 - i);
      float most = place == 0 ? 1.0 : place == 1 ? 0.82 : place == 2 ? 0.65 : place == 3 ? 0.48 : 0.32;   // the most each can grow, in radians
      float drive = 0.55 * uLevel + 0.45 * voice;                                        // mostly how loud she is, a little of the band behind it
      float grown = clamp(drive * 2.0, 0.0, 1.0);                                        // 0 at rest, 1 when stretched as far as it goes
      float reach = 0.07 + most * grown * flicker;                                       // how far its top and bottom points reach, in radians
      float seen = mix(uDiamondMin, uDiamondMax, grown);                                 // barely visible at rest, nearly (never fully) visible at full stretch
      float edge = abs(lonRad - middle) / SPIKE_HALF_WIDTH + lat / reach;                // below 1 inside the diamond
      body = max(body, smoothstep(1.0, 0.9, edge) * seen);
    }
    // the same fine horizontal lines as the hero panel's background: a line, then no line, over and over, down the diamonds
    float row = mod(gl_FragCoord.y / uPixelRatio, uScanPitch) / uScanPitch;
    float scan = mix(uScanDim, 1.0, step(row, uScanLit));
    vec3 spikes = uBarColor * body * scan * bandFade;

    // front layer: six bars, each the same size as before, standing across the face of the globe
    float deg = lonRad * 180.0 / PI;                                   // 0 facing us
    float place = (deg + 37.5) / 15.0;                                 // the bars sit side by side, 15 degrees apart, from -37.5 to +37.5
    float k = floor(place + 0.5);
    float inRow = step(-0.5, k) * step(k, float(TOP_BARS) - 0.5);
    float across = ((deg + 37.5) - k * 15.0) / 15.0 + 0.5;             // 0 to 1 over a bar's 15 degree slot
    float height = uTop[int(clamp(k, 0.0, float(TOP_BARS - 1)))];
    float up = lat / 0.22;                                             // 0 at the middle line, 1 at the edge of the band (measured on the shell, so the bars curve with it)
    float segments = 7.0;
    float segment = floor(up * segments);
    float segmentGap = step(0.32, fract(up * segments));            // the space between one bar and the next (twice what it was)
    float barGap = step(0.14, across) * step(across, 0.86);
    float lampOn = step(segment / segments + 0.001, height);           // a bar is lit only while the voice reaches it; at rest none are lit
    // the two middle columns (3 and 4) always show their first bar above the middle line and its twin below it, even in silence
    lampOn = max(lampOn, step(abs(k - 2.5), 0.6) * step(segment, 0.5));
    float inBand = step(up, 1.0);
    float lamp = inRow * inBand * lampOn * segmentGap * barGap * bandFade;
    // a lit bar is a lighter red than the diamonds behind it, so it stands out on them; an unlit bar is not drawn at all
    // a lit bar is solid: its colour replaces whatever is behind it (it is not added on top), so it is fully visible
    vec3 barSolid = uBarLit;

    // ---- glass: bright rim, a window reflection, a dark edge
    float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0);
    float window = pow(max(dot(n, normalize(vec3(-0.45, 0.62, 0.64))), 0.0), 36.0);
    vec3 glass = uGlass * (rim * 0.55 + window * 0.9);
    float edgeDark = smoothstep(0.82, 1.0, rim0);

    vec3 colour = uDeep + digits + ripples + core + spikes;
    colour = mix(colour, barSolid, lamp);
    // a soft glow round the lit part of each column: strongest touching the bars, fading away with the distance (in degrees on the shell)
    float glowBars = 0.0;
    for (int c = 0; c < TOP_BARS; c += 1) {
      float litTop = max(uTop[c], (c == 2 || c == 3) ? 1.0 / segments : 0.0);          // how far up this column is lit (3 and 4 always have their first bar)
      float sideDeg = max(0.0, abs(deg - (float(c) * 15.0 - 37.5)) - 5.4);            // how far to the side of the column's lit width
      float upDeg = max(0.0, up - litTop) * 0.22 * 57.3;                              // how far above its highest lit bar
      glowBars += exp(-length(vec2(sideDeg, upDeg)) / uBarGlow) * step(0.001, litTop);
    }
    glowBars = min(glowBars, 1.0) * bandFade;
    colour += barSolid * glowBars * 0.45 * (1.0 - lamp);
    colour += glass;
    colour *= 1.0 - edgeDark * 0.45;
    gl_FragColor = vec4(colour, 1.0);
  }
`
), bo = (
  /* glsl */
  `
  precision highp float;
  uniform sampler2D uCircuit;
  uniform float uTime;
  uniform vec3 uGlass;
  uniform float uLevel;
  uniform float uOpacity;
  uniform vec2 uGaze;
  varying vec3 vNormalView;
  varying vec3 vObject;
  const float PI = 3.14159265;
  void main() {
    vec3 n = normalize(vNormalView);
    float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.5);
    float window = pow(max(dot(n, normalize(vec3(-0.45, 0.62, 0.64))), 0.0), 60.0);
    float glassAlpha = clamp(rim * (0.5 + 0.3 * uLevel) + window * 0.45, 0.0, 1.0);

    // the skin turns with the eye: the shell is turned so the spot the eye looks toward becomes the front, where the centre piece is
    vec2 c = uGaze * 0.42;
    vec3 look = vec3(c, sqrt(max(0.0, 1.0 - dot(c, c))));
    float lookLon = atan(look.x, look.z);
    float lookLat = asin(clamp(look.y, -1.0, 1.0));
    vec3 q = normalize(vObject);
    vec3 turned = vec3(q.x * cos(lookLon) - q.z * sin(lookLon), q.y, q.x * sin(lookLon) + q.z * cos(lookLon));
    vec3 p = vec3(turned.x, turned.y * cos(lookLat) - turned.z * sin(lookLat), turned.y * sin(lookLat) + turned.z * cos(lookLat));
    vec2 uv = vec2(0.5 + atan(p.x, p.z) / (2.0 * PI), 0.5 + asin(clamp(p.y, -1.0, 1.0)) / PI);
    vec4 board = texture2D(uCircuit, uv);
    float away = acos(clamp(p.z, -1.0, 1.0));               // how far from the centre piece, in radians
    // rings of light run in toward the centre piece along the traces
    float wave = pow(0.5 + 0.5 * sin((away * 2.2 + uTime * 0.7) * PI), 5.0);
    float lift = 1.0 + wave * (0.45 + 0.8 * uLevel);
    vec3 circuit = board.rgb * board.a * uOpacity * (0.7 + 0.25 * uLevel) * lift;

    gl_FragColor = vec4(uGlass * glassAlpha + circuit, 1.0);
  }
`
), We = 1.45, N = 2048, L = N / 2 / We, Ce = Math.PI / 180;
function rt(o) {
  const t = document.createElement("canvas");
  t.width = N, t.height = N;
  const e = t.getContext("2d");
  if (e) {
    e.translate(N / 2, N / 2), e.lineCap = "butt";
    const n = Ee(e, -N / 2, -N / 2, N / 2, N / 2, 3, "bright"), i = Ee(e, N / 2, -N / 2, -N / 2, N / 2, 3, "deep"), r = I("--orb-ring-accent");
    let d = o === 0 ? 7 : 19;
    const l = () => (d = Math.imul(d, 1664525) + 1013904223 >>> 0, d / 4294967296), h = (u, g, w, m, x = []) => {
      e.setLineDash(x), e.strokeStyle = w, e.globalAlpha = m, e.lineWidth = g, e.beginPath(), e.arc(0, 0, u * L, 0, Math.PI * 2), e.stroke(), e.setLineDash([]);
    }, c = (u, g, w, m, x, A) => {
      e.strokeStyle = x, e.globalAlpha = A, e.lineWidth = m, e.beginPath(), e.arc(0, 0, u * L, g * Ce, w * Ce), e.stroke();
    }, p = (u, g, w, m, x, A) => {
      for (let S = 0; S < 360; S += w) {
        const b = S % m === 0, M = S * Ce;
        e.strokeStyle = A, e.globalAlpha = b ? 0.95 : 0.6, e.lineWidth = b ? 11 : 6, e.beginPath(), e.moveTo(Math.cos(M) * (b ? u - x : u) * L, Math.sin(M) * (b ? u - x : u) * L), e.lineTo(Math.cos(M) * g * L, Math.sin(M) * g * L), e.stroke();
      }
    }, v = (u, g, w, m, x, A) => {
      for (let S = 0; S < m; S += 1) {
        const b = (g + (w - g) * S / m) * Ce, M = 0.02 + l() * x;
        e.strokeStyle = A, e.globalAlpha = 0.7, e.lineWidth = 20, e.beginPath(), e.moveTo(Math.cos(b) * u * L, Math.sin(b) * u * L), e.lineTo(Math.cos(b) * (u + M) * L, Math.sin(b) * (u + M) * L), e.stroke();
      }
    };
    if (o === 0)
      h(1.4, 10, n, 1), p(1.33, 1.37, 2, 10, 0.04, n), c(1.22, 8, 72, 34, n, 0.6), c(1.22, 96, 152, 34, n, 0.5), c(1.22, 178, 262, 34, n, 0.6), c(1.22, 288, 346, 34, n, 0.5), c(1.22, 178, 262, 14, r, 1), h(1.17, 8, n, 0.95), h(1.1, 10, i, 0.85, [14, 20]), v(1.13, 200, 345, 56, 0.1, i);
    else {
      for (let u = 0; u < 24; u += 1) c(1.3, u * 15 + 1.5, u * 15 + 11, 26, n, u % 5 === 0 ? 1 : 0.7);
      h(1.22, 8, n, 0.9), p(1.15, 1.19, 3, 15, 0.035, n), c(1.26, 300, 420, 16, r, 1), h(1.08, 12, i, 0.85, [4, 22]);
      for (const u of [0, 90, 180, 270]) {
        const g = u * Ce;
        e.fillStyle = n, e.globalAlpha = 0.95, e.beginPath(), e.moveTo(Math.cos(g) * 1.4 * L, Math.sin(g) * 1.4 * L), e.lineTo(Math.cos(g + 0.04) * 1.33 * L, Math.sin(g + 0.04) * 1.33 * L), e.lineTo(Math.cos(g - 0.04) * 1.33 * L, Math.sin(g - 0.04) * 1.33 * L), e.closePath(), e.fill();
      }
      v(1.12, 20, 160, 44, 0.09, i);
    }
    e.globalAlpha = 1;
  }
  const a = new s.CanvasTexture(t);
  return a.colorSpace = s.SRGBColorSpace, a.anisotropy = 8, a;
}
const Fe = 2.3, lt = 1.035, Mo = 1.4, So = 0.6, xo = 1.4, Ve = 0.55, Ne = 0.1, ct = Ge / 2;
function Po() {
  const o = document.createElement("canvas");
  o.width = 128, o.height = 64;
  const t = o.getContext("2d");
  t && (t.clearRect(0, 0, 128, 64), t.fillStyle = I("--orb-glyph"), t.font = `700 54px ${I("--font-mono") || "monospace"}`, t.textAlign = "center", t.textBaseline = "middle", t.fillText("0", 32, 34), t.fillText("1", 96, 34));
  const e = new s.CanvasTexture(o);
  return e.minFilter = s.LinearFilter, e.generateMipmaps = !1, e;
}
const le = (o) => new s.Color(I(o));
function Co(o) {
  return (t, e, a) => {
    const n = new s.Group();
    n.scale.setScalar(Fe), t.add(n);
    const i = y("--orb-ripple-seconds", 1.4), r = Po(), d = new Float32Array(Ie), l = new Float32Array(Ge), h = new Float32Array(dt), c = {
      uTime: { value: 0 },
      uLevel: { value: 0 },
      uHistory: { value: d },
      uBars: { value: l },
      uTop: { value: h },
      uGaze: { value: new s.Vector2(0, 0) },
      uPixelRatio: { value: a.getPixelRatio() },
      uScanPitch: { value: y("--orb-scan-pitch", 4) },
      uScanLit: { value: y("--orb-scan-lit", 0.25) },
      uBarLit: { value: le("--orb-bar-lit") },
      uBarGlow: { value: y("--orb-bar-glow", 3.5) },
      uScanDim: { value: y("--orb-scan-dim", 0.03) },
      uDiamondMin: { value: y("--orb-diamond-min-opacity", 0.1) },
      uDiamondMax: { value: y("--orb-diamond-max-opacity", 0.9) },
      uRippleOpacity: { value: y("--orb-ripple-opacity", 0.35) },
      uColumns: { value: y("--orb-digit-columns", 26) },
      uRippleSeconds: { value: i },
      uRings: { value: y("--orb-ripple-rings", 5) },
      uDeep: { value: le("--orb-deep") },
      uDigits: { value: le("--orb-digits") },
      uRipple: { value: le("--orb-ripple") },
      uBarColor: { value: le("--orb-bars") },
      uCore: { value: le("--orb-core") },
      uGlass: { value: le("--orb-glass") },
      uGlyphs: { value: r }
    }, p = go(), v = new s.Mesh(new s.SphereGeometry(1, 96, 64), new s.ShaderMaterial({ uniforms: c, vertexShader: st, fragmentShader: yo })), u = new s.Mesh(
      new s.SphereGeometry(lt, 64, 48),
      new s.ShaderMaterial({
        uniforms: { uGlass: c.uGlass, uLevel: c.uLevel, uTime: c.uTime, uGaze: c.uGaze, uCircuit: { value: p }, uOpacity: { value: y("--orb-circuit-opacity", 0.65) } },
        vertexShader: st,
        fragmentShader: bo,
        transparent: !0,
        depthWrite: !1,
        blending: s.AdditiveBlending
      })
    );
    v.renderOrder = 0, u.renderOrder = 2;
    const g = new s.Group();
    g.rotation.order = "YXZ";
    const w = [rt(0), rt(1)], m = new s.PlaneGeometry(We * 2, We * 2), x = w.map((V, U) => {
      const $ = new s.MeshBasicMaterial({ map: V, transparent: !0, depthWrite: !1, blending: s.AdditiveBlending, side: s.DoubleSide }), H = new s.Mesh(m, $);
      H.renderOrder = 3;
      const X = new s.Group(), q = U === 0 ? y("--orb-ring-top-tilt", 0.8) : y("--orb-ring-bottom-tilt", 0.84);
      return X.rotation.x = U === 0 ? -q : q, X.add(H), g.add(X), { disc: H, material: $ };
    });
    n.add(v, u, g);
    const A = new Float32Array(ct);
    let S = 0, b = 0;
    const M = i / (Ie - 1), j = y("--orb-ring-spin", 1.2) * (Math.PI * 2 / 60), he = wo(e, y("--orb-gaze-reach", 700)), F = new s.Vector2(0, 0), E = y("--orb-gaze-ease", 0.12);
    let R = !1, Z = -10;
    return {
      // the line from each agent gem ends on the glass shell, and the particle donut keeps clear of the ring layers
      radius: lt * Fe,
      get cameraDistance() {
        return y("--orb-camera-distance", 7.5) * (o.current.zoom ?? 1);
      },
      clearance: Mo * Fe + So,
      update: (V, U, $) => {
        n.lookAt($.position);
        const H = o.current.gain, X = Math.min(1, lo.levels(A) * H * 1.4);
        S += (X - S) * (X > S ? Ve : Ne);
        for (let T = 0; T < ct; T += 1) {
          const Q = Math.min(1, A[T] * H * (1.2 + T * 0.16)), pe = Q > l[T] ? Ve : Ne, se = l[T] + (Q - l[T]) * pe;
          l[T] = se, l[Ge - 1 - T] = se;
        }
        const q = (T) => Math.min(1, (A[T] + A[T + 1]) / 2 * H * (1.3 + T * 0.14)), Re = [y("--orb-bar-middle-max", 1), y("--orb-bar-inner-max", 0.7), y("--orb-bar-outer-max", 0.4)], ue = [q(2), q(4), q(6)];
        for (let T = 0; T < 3; T += 1) {
          const Q = ue[T] * Re[T], pe = Q > h[2 - T] ? Ve : Ne, se = h[2 - T] + (Q - h[2 - T]) * pe;
          h[2 - T] = se, h[3 + T] = se;
        }
        for (b += V; b >= M; )
          b -= M, d.copyWithin(1, 0, Ie - 1), d[0] = S;
        const [de, me] = he.read();
        F.x += (de - F.x) * E, F.y += (me - F.y) * E, c.uGaze.value.copy(F);
        const K = F.x * 0.42, J = F.y * 0.42;
        g.rotation.set(-Math.asin(Math.max(-1, Math.min(1, J))), Math.atan2(K, Math.sqrt(Math.max(0, 1 - K * K - J * J))), 0), c.uPixelRatio.value = a.getPixelRatio(), x[0].disc.rotation.z += V * j, x[1].disc.rotation.z -= V * j * 1.35;
        for (const T of x) T.material.opacity = 0.5 + 0.5 * S;
        c.uTime.value += V, c.uLevel.value = S;
        const be = o.current.shockwave, Me = S > (be > 0 ? 0.45 / be : 1 / 0), Le = Me && !R && U - Z > xo;
        return Le && (Z = U), R = Me, Le;
      },
      dispose: () => {
        he.stop(), r.dispose(), p.dispose(), m.dispose();
        for (const V of x) V.material.dispose();
        for (const V of w) V.dispose();
        v.geometry.dispose(), u.geometry.dispose(), v.material.dispose(), u.material.dispose();
      }
    };
  };
}
function Ao({ gain: o = 1, shockwave: t = 1, zoom: e = 1, agents: a = [], headlines: n = [] }) {
  const i = ze({ gain: o, shockwave: t, zoom: e });
  Oe(() => {
    i.current = { gain: o, shockwave: t, zoom: e };
  });
  const r = vt(() => Co(i), []);
  return /* @__PURE__ */ Te(no, { agents: a, headlines: n, pulse: 0, centre: r });
}
function To({ gain: o = y("--orb-popup-gain", 0.4), shockwave: t = y("--orb-popup-shockwave", 0.9), zoomButtons: e = !0 }) {
  const [a, n] = gt(1), i = ze(null), r = y("--orb-zoom-min", 0.4), d = y("--orb-zoom-max", 2.2), l = y("--orb-zoom-step", 1.15), h = (c) => Math.min(d, Math.max(r, c));
  return Oe(() => {
    const c = i.current;
    if (!c) return;
    const p = (v) => {
      v.preventDefault(), n((u) => h(v.deltaY > 0 ? u * l : u / l));
    };
    return c.addEventListener("wheel", p, { passive: !1 }), () => c.removeEventListener("wheel", p);
  }, []), /* @__PURE__ */ $e("div", { ref: i, className: "xiar-scene", children: [
    /* @__PURE__ */ Te(Ao, { gain: o, shockwave: t, zoom: a }),
    e && /* @__PURE__ */ $e("div", { className: "xiar-zoom", children: [
      /* @__PURE__ */ Te("button", { type: "button", className: "xiar-zoom-button", "aria-label": "Zoom out", onClick: () => n((c) => h(c * l)), children: "−" }),
      /* @__PURE__ */ Te("button", { type: "button", className: "xiar-zoom-button", "aria-label": "Zoom in", onClick: () => n((c) => h(c / l)), children: "+" })
    ] })
  ] });
}
function Oo(o, t = {}) {
  const e = yt(o);
  return e.render(wt(To, t)), () => e.unmount();
}
export {
  Ao as XiarOrb,
  To as XiarOrbStage,
  Oo as mountXiarOrb,
  lo as voicePlayer
};
