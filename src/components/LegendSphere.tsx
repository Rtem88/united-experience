"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { A } from "@/data/content";
import { people, type Person } from "@/data/people";
import { setupMotion, stopLenis } from "@/lib/motion";
import { Crest, DevilLogo } from "./Shell";

/* Curved cards on the inside of a sphere (after halvor.framer.website).
   Every card is a GOAL-style poster drawn on a canvas from a real, freely licensed photo. */

const COLS = 22, ROWS = 5, R = 10;
const D_THETA = (Math.PI * 2) / COLS, D_PHI = 0.36;
const GAP = 0.07; // fraction of a cell left empty around each card

function cssVar(name: string) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "Impact"; }

function loadImg(src: string) {
  return new Promise<HTMLImageElement>((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(i); i.src = src; });
}

/** Draw one poster: photo, red wash, giant number, surname, crest band. */
function poster(p: Person, photo: HTMLImageElement, crest: HTMLImageElement, display: string, cond: string) {
  const W = 512, H = 640, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#e9e6df"; g.fillRect(0, 0, W, H);
  // giant red number / initial behind the photo
  g.save();
  g.fillStyle = "#da291c"; g.font = `${p.num ? 560 : 420}px ${display}`; g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.fillText(p.num || p.name.split(" ").pop()!.slice(0, 1), W / 2, H - 60);
  g.restore();
  // photo, inset with rounded corners
  const px = 70, py = 70, pw = W - 140, ph = H - 190;
  g.save();
  g.beginPath(); g.roundRect(px, py, pw, ph, 22); g.clip();
  if (photo.naturalWidth) {
    const s = Math.max(pw / photo.naturalWidth, ph / photo.naturalHeight);
    const dw = photo.naturalWidth * s, dh = photo.naturalHeight * s;
    g.filter = "brightness(1.04) contrast(.98)";
    g.drawImage(photo, px + (pw - dw) / 2, py + (ph - dh) * 0.15, dw, dh);
    g.filter = "none";
  }
  const grad = g.createLinearGradient(0, py + ph * 0.84, 0, py + ph);
  grad.addColorStop(0, "rgba(8,8,8,0)"); grad.addColorStop(1, "rgba(8,8,8,.56)");
  g.fillStyle = grad; g.fillRect(px, py, pw, ph);
  g.restore();
  // name on top, black, like the poster headline
  g.fillStyle = "#0b0b0b"; g.textAlign = "center";
  const last = p.name.split(" ").slice(-1)[0], first = p.name.split(" ").slice(0, -1).join(" ");
  g.font = `44px ${display}`; g.fillText(p.name.toUpperCase().length > 18 ? last.toUpperCase() : p.name.toUpperCase(), W / 2, 54);
  // role on the photo
  g.fillStyle = "#f4f1ea"; g.font = `600 22px ${cond}`; g.textAlign = "left";
  g.fillText(`${p.role.toUpperCase()}  ·  ${p.years}`, px + 20, py + ph - 22);
  if (first && p.name.length > 18) { g.font = `600 20px ${cond}`; g.fillText(first.toUpperCase(), px + 20, py + ph - 50); }
  // red score band: crest · MUFC · number
  g.fillStyle = "#da291c"; g.beginPath(); g.roundRect(24, H - 104, W - 48, 80, 16); g.fill();
  if (crest.naturalWidth) g.drawImage(crest, 44, H - 96, 62, 63);
  g.fillStyle = "#fff"; g.font = `52px ${display}`; g.textAlign = "center";
  g.fillText(p.num ? `Nº ${p.num}` : "MANAGER", W / 2 + 30, H - 44);
  return c;
}

/** A sphere patch so the card really bends (theta/phi spans around the centre). */
function curvedGeo(theta0: number, phi0: number, dT: number, dP: number) {
  const g = new THREE.PlaneGeometry(1, 1, 16, 16);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getY(i);
    const th = theta0 + u * dT, ph = phi0 + v * dP;
    pos.setXYZ(i, R * Math.cos(ph) * Math.sin(th), R * Math.sin(ph), -R * Math.cos(ph) * Math.cos(th));
  }
  g.computeVertexNormals();
  return g;
}

const vert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const frag = `
uniform sampler2D map; uniform float hover; uniform float ready; uniform float aspect; varying vec2 vUv;
float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q,0.0)) + min(max(q.x,q.y),0.0) - r; }
void main(){
  vec2 p = (vUv - .5) * vec2(aspect, 1.0);
  float d = rbox(p, vec2(aspect, 1.0) * .5, .045);
  float a = 1.0 - smoothstep(-.004, .002, d);
  vec4 c = texture2D(map, vUv);
  vec3 col = mix(vec3(.13), c.rgb, ready);
  float grey = dot(col, vec3(.299,.587,.114));
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  bool portrait = uv.x > 70.0/512.0 && uv.x < 442.0/512.0 && uv.y > 70.0/640.0 && uv.y < 520.0/640.0;
  if (portrait) col = mix(vec3(grey), col, hover);

  gl_FragColor = vec4(col, a * ready);
  #include <colorspace_fragment>
}`;

export function LegendSphere() {
  const root = useRef<HTMLElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<Person | null>(null);
  const [hoverName, setHoverName] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(0);

  useEffect(() => {
    const el = wrap.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setClearColor(0x0c0c0c);
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 100);
    const world = new THREE.Group();
    scene.add(world);

    const cellT = D_THETA, cellP = D_PHI;
    const dT = cellT * (1 - GAP), dP = cellP * (1 - GAP);
    const cardAspect = dT / dP; // width/height on the equator
    const meshes: THREE.Mesh[] = [];
    let n = 0;
    for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) {
      // stagger alternate rows by half a card so the wall feels hand-hung
      const th = col * cellT + (r % 2 ? cellT / 2 : 0);
      const ph = (r - (ROWS - 1) / 2) * cellP;
      const person = people[(n * 7 + r * 3) % people.length]; n++;
      const mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, transparent: true, side: THREE.DoubleSide,
        uniforms: { map: { value: null }, hover: { value: 0 }, ready: { value: 0 }, aspect: { value: cardAspect * Math.cos(ph) } } });
      const m = new THREE.Mesh(curvedGeo(th, ph, dT, dP), mat);
      m.userData.person = person;
      world.add(m); meshes.push(m);
    }

    // build one texture per person, shared by all its cards
    let disposed = false;
    const textures = new Map<string, THREE.CanvasTexture>();
    (async () => {
      const display = cssVar("--f-display"), cond = cssVar("--f-cond");
      await Promise.all([document.fonts.load(`40px ${display}`), document.fonts.load(`600 20px ${cond}`)]).catch(() => {});
      const crest = await loadImg(`${A}/brand/crest.svg`);
      let k = 0;
      for (const p of people) {
        if (disposed) return;
        const img = await loadImg(`${A}/legends/${p.slug}.webp`);
        const tex = new THREE.CanvasTexture(poster(p, img, crest, display, cond));
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8,renderer.capabilities.getMaxAnisotropy());
        textures.set(p.slug, tex);
        meshes.forEach((m) => { if ((m.userData.person as Person).slug === p.slug) { const u = (m.material as THREE.ShaderMaterial).uniforms; u.map.value = tex; m.userData.textured = true; } });
        setLoaded(++k);
      }
    })();

    // camera state: yaw/pitch with inertia; scroll adds a slow spin
    const st = { yaw: 0, pitch: 0, vy: 0, vp: 0, fov: 70, scrollYaw: 0 };
    let dragging = false, moved = 0, lx = 0, ly = 0;
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    let hovered: THREE.Mesh | null = null;
    const pick = (cx: number, cy: number) => {
      const b = el.getBoundingClientRect();
      ndc.set(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      return (ray.intersectObjects(meshes)[0]?.object as THREE.Mesh) || null;
    };
    const down = (e: PointerEvent) => { dragging = true; moved = 0; lx = e.clientX; ly = e.clientY; el.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (dragging) {
        const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
        st.vy = -dx * 0.0032; st.vp = dy * 0.0024;
        st.yaw += st.vy; st.pitch = Math.max(-0.55, Math.min(0.55, st.pitch + st.vp));
        return;
      }
      if (e.pointerType !== "mouse") return;
      const h = pick(e.clientX, e.clientY);
      if (h !== hovered) { hovered = h; el.style.cursor = h ? "pointer" : "grab"; setHoverName(h ? (h.userData.person as Person).name : null); }
    };
    const up = (e: PointerEvent) => {
      dragging = false;
      if (moved < 6) { const h = pick(e.clientX, e.clientY); if (h) setOpen(h.userData.person as Person); }
    };
    const leave = () => { hovered = null; setHoverName(null); };
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up);

    const resize = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; st.fov = w / h < 1 ? 92 : 70; camera.fov = st.fov; camera.updateProjectionMatrix(); };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(el);

    const { gsap, ScrollTrigger } = setupMotion();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "+=160%", scrub: 0.8, pin: ".sphere .pin" } })
        .fromTo(st, { scrollYaw: -0.9 }, { scrollYaw: 1.1, ease: "none" }, 0)
        .fromTo(camera, { zoom: 0.55 }, { zoom: 1, ease: "power2.out", duration: 0.5, onUpdate: () => camera.updateProjectionMatrix() }, 0)
        .fromTo(".sphere .center", { scale: 1.25, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3 }, 0.05);
    }, root);
    // this section mounts late (dynamic import) and adds pin spacing: recompute every trigger below it
    const rf = setTimeout(() => { ScrollTrigger.sort(); ScrollTrigger.refresh(); }, 60);

    let visible = false, raf = 0, arrival = 0;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 });
    io.observe(el);
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      if (!dragging) {
        st.yaw += st.vy; st.vy *= 0.94; st.vp *= 0.9;
        if (!reduce) st.yaw += 0.0009; // the wall keeps turning
        st.pitch *= 0.985;
      }
      world.rotation.set(0, 0, 0);
      camera.rotation.set(st.pitch, -(st.yaw + st.scrollYaw), 0, "YXZ");
      arrival += .032;
      meshes.forEach((m, index) => {
        const u = (m.material as THREE.ShaderMaterial).uniforms;
        if(m.userData.textured) u.ready.value = reduce ? 1 : Math.max(0, Math.min(1,arrival - (index % 9)*.09));
        u.hover.value += ((m === hovered ? 1 : 0) - u.hover.value) * 0.15;
      });
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      disposed = true; clearTimeout(rf); cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); ctx.revert();
      el.removeEventListener("pointerleave", leave); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up);
      meshes.forEach((m) => { m.geometry.dispose(); (m.material as THREE.Material).dispose(); });
      textures.forEach((t) => t.dispose());
      renderer.dispose(); renderer.domElement.remove();
    };
  }, []);

  // modal: Esc closes, arrows step through the squad
  useEffect(() => {
    stopLenis(!!open);
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const i = people.findIndex((p) => p.slug === open.slug);
      if (e.key === "Escape") { e.stopPropagation(); setOpen(null); }
      if (e.key === "ArrowRight") setOpen(people[(i + 1) % people.length]);
      if (e.key === "ArrowLeft") setOpen(people[(i - 1 + people.length) % people.length]);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  return (
    <section id="icons" className="sphere" ref={root} aria-label="The United universe: gallery of club icons">
      <div className="pin">
        <div className="sphere-canvas" ref={wrap} />
        <div className="edge-blur" aria-hidden="true" />
        <div className="center" aria-hidden="true">
          <DevilLogo className="big" />
          <span className="display">The United Universe</span>
        </div>
        <div className="sphere-top">
          <p className="kicker">06 · Icons of the club</p>
          {hoverName && <p className="pill hover-name">{hoverName}</p>}
        </div>
        <p className="pill sphere-hint">{loaded < people.length ? `Loading portraits ${loaded}/${people.length}` : `${people.length} icons from Busby to today. Drag to look around, click a frame to open it.`}</p>
        <ul className="sr">{people.map((p) => <li key={p.slug}><button onClick={() => setOpen(p)}>{p.name}, {p.role}, {p.years}</button></li>)}</ul>
      </div>

      <div className={`goal ${open ? "open" : ""}`} role="dialog" aria-modal="true" aria-label={open ? open.name : "Legend"} inert={!open} onClick={() => setOpen(null)}>
        {open && (
          <div className="goal-card" onClick={(e) => e.stopPropagation()} key={open.slug}>
            <p className="goal-name display">{open.name}</p>
            <span className="goal-word display" aria-hidden="true">{open.name.split(" ").pop()}</span>
            <div className="goal-photo">
              <img src={`${A}/legends/${open.slug}.webp`} alt={`${open.name}, photograph`} />
            </div>
            <div className="goal-band">
              <Crest className="goal-crest" />
              <span className="display">{open.num ? `Nº ${open.num}` : "Manager"}</span>
              <span className="goal-yrs">{open.role}<br />{open.years}</span>
            </div>
            <p className="goal-credit">Photo: {open.author || "Wikimedia Commons"} · {open.license} · <a href={open.source} target="_blank" rel="noreferrer">source</a></p>
            <div className="goal-nav">
              <button className="hud-btn" onClick={() => { const i = people.indexOf(open); setOpen(people[(i - 1 + people.length) % people.length]); }}>← Prev</button>
              <button className="hud-btn" onClick={() => setOpen(null)}>Close</button>
              <button className="hud-btn" onClick={() => { const i = people.indexOf(open); setOpen(people[(i + 1) % people.length]); }}>Next →</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default LegendSphere;
