"use client";
import { useEffect, useRef, useState } from "react";
import { A, jerseys, legends, number7, timeline, night1999, trophies } from "@/data/content";
import { scrollToId, setupMotion, stopLenis, reducedMotion } from "@/lib/motion";
import { useAudio } from "./AudioController";
import { Crest } from "./Shell";
import { kitViews } from "@/data/kitViews";
import { people, photoCredits } from "@/data/people";

const personOf = (name: string) => people.find((p) => name.endsWith(p.name));
const creditOf = (id: string) => photoCredits.find((c) => c.id === id);

/* ---------------- 04 · The Red DNA (locker room + jersey viewer) ---------------- */
export function JerseyViewer() {
  const [open, setOpen] = useState<number | null>(null);
  const [rot, setRot] = useState(0); // degrees, 0 = front, 180 = back
  const stage = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const j = open !== null ? jerseys[open] : null;
  const kitPhoto = (id: string, detail = false) => `${A}/jerseys/${id}-${detail ? "second" : "front"}.webp`;

  useEffect(() => {
    stopLenis(open !== null);
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); setOpen(null); }
      if (e.key === "ArrowRight") setOpen((o) => (o! + 1) % jerseys.length);
      if (e.key === "ArrowLeft") setOpen((o) => (o! - 1 + jerseys.length) % jerseys.length);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);



  // drag = controlled rotation between the two real photographed angles (front / back)
  const drag = useRef<{ x: number; r: number } | null>(null);
  const face = ((rot % 360) + 360) % 360;
  const showBack = face > 90 && face < 270;
  const onMove = (e: React.PointerEvent) => {
    if (drag.current) { setRot(drag.current.r + (e.clientX - drag.current.x) * 0.5); return; }
    const L = lens.current, S = stage.current;
    if (!L || !S || !j || e.pointerType !== "mouse") return;
    const r = S.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    L.style.opacity = "1";
    L.style.left = `${x - 100}px`; L.style.top = `${y - 100}px`;
    L.style.backgroundImage = `url(${kitPhoto(j.id, showBack)})`;
    const photo = S.querySelector<HTMLImageElement>(showBack ? ".back img" : ".front img");
    const card = S.querySelector<HTMLElement>(".card3d");
    if (!photo?.naturalWidth || !card) return;
    const scale = Math.min(card.clientWidth / photo.naturalWidth, card.clientHeight / photo.naturalHeight);
    const width = photo.naturalWidth * scale, height = photo.naturalHeight * scale;
    L.style.backgroundSize = `${width * 2.5}px ${height * 2.5}px`;
    L.style.backgroundPosition = `${100-(x-(r.width-width)/2)*2.5}px ${100-(y-(r.height-height)/2)*2.5}px`;
  };

  return (
    <section id="dna" className="dna" aria-label="The Red DNA jersey archive">
      <div className="section-head">
        <div>
          <p className="kicker">04 · The dressing room · Jersey archive</p>
          <h2 className="display">The Red <span className="red">DNA</span></h2>
        </div>
        <p>Choose a print to open the original shirt. Drag to turn it, or hover to inspect the details.</p>
      </div>
      <div className="lockers">
        {jerseys.map((jj, i) => (
          <button key={jj.id} className="locker" onClick={() => { setOpen(i); setRot(0); }} aria-label={`Open the ${jj.season} shirt, ${jj.id === "2004" ? "Roy Keane No. 16" : jj.era}`}>
            <img className="match-print" src={`${A}/jerseys/${jj.id}-print.webp`} alt="" loading="lazy" />
            <span className="print-action" aria-hidden="true">View shirt <b>↗</b></span>
          </button>
        ))}
      </div>

      <div className={`viewer ${open !== null ? "open" : ""}`} role="dialog" aria-modal="true" aria-label={j ? `${j.season} shirt` : "Jersey viewer"} inert={open === null}>
        <button className="hud-btn close" onClick={() => setOpen(null)}>Close ✕</button>
        {j && (
          <>
            <div className="stage" ref={stage}
              onPointerDown={(e) => { drag.current = { x: e.clientX, r: rot }; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
              onPointerUp={() => { drag.current = null; setRot((r) => Math.round(r / 180) * 180); }}
              onPointerMove={onMove} onPointerLeave={() => lens.current && (lens.current.style.opacity = "0")}>
              <span className="bignum" aria-hidden="true">{j.number || j.id.slice(2)}</span>
              <div className="card3d" style={{ transform: `rotateY(${rot}deg)`, transition: drag.current ? "none" : "transform .9s cubic-bezier(.22,1,.36,1)" }}>
                <div className="face front"><img src={kitPhoto(j.id)} alt={j.season + " shirt, front"} /></div>
                <div className="face back"><img src={kitPhoto(j.id,true)} alt={j.season + " shirt, " + kitViews[j.id].view.toLowerCase()} /></div>
              </div>
              <div className="lens" ref={lens} aria-hidden="true" />
              <span className="gen-tag"><a href={kitViews[j.id].source} target="_blank" rel="noreferrer">{j.id === "2004" ? "Photo: @rare_football_shirts · KitComps ↗" : "Kit photograph ↗"}</a></span>
            </div>
            <div className="info">
              <p className="kicker">{j.era}</p>
              <h3 className="display">{j.season}</h3>
              <p>{j.note}</p>
              <dl>
                <dt>Shirt sponsor</dt><dd>{j.sponsor}</dd>
                <dt>Collar</dt><dd>{j.collar}</dd>
                <dt>Edition</dt><dd>{j.player}{j.number ? " · No. " + j.number : ""}</dd>
              </dl>
              <label className="cond" htmlFor="rot">Browse both views</label>
              <input id="rot" className="slider" type="range" min={0} max={180} value={Math.abs(face > 180 ? 360 - face : face)} onChange={(e) => setRot(+e.target.value)} />
              <div className="ctrl-row">
                <button className="hud-btn" onClick={() => setRot(0)}>Front</button>
                <button className="hud-btn" onClick={() => setRot(180)}>{kitViews[j.id].view}</button>
              </div>
              <p className="cond">Generations</p>
              <div className="gens">
                {jerseys.map((x, i) => <button key={x.id} className={i === open ? "on" : ""} onClick={() => { setOpen(i); setRot(0); }}>{x.season}</button>)}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/* ---------------- 05 · Legends never die ---------------- */
export function LegendGallery() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const { gsap } = setupMotion();
    const ctx = gsap.context(() => {
      const track = root.current!.querySelector<HTMLElement>(".legend-track")!;
      const dist = () => track.scrollWidth - innerWidth;
      gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: ".legends .pin", start: "top top", end: () => `+=${dist()}`, scrub: 0.6, pin: true, invalidateOnRefresh: true } });
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    <section id="legends" className="legends" ref={root} aria-label="Hall of Legends">
      <div className="pin">
        <div className="section-head">
          <div>
            <p className="kicker" style={{ color: "#666" }}>05 · Hall of Legends</p>
            <h2 className="display">Legends never <span className="red">die.</span></h2>
          </div>
          <p>Fourteen names from Busby to Solskjær, each with a real photograph. Drag the page on: the gallery of every icon follows.</p>
        </div>
        <div className="legend-track">
          {legends.map((l) => {
            const p = personOf(l.name);
            const last = l.name.split(" ").slice(-1)[0];
            return (
              <article className="legend poster" key={l.name} tabIndex={0}>
                <p className="poster-name display">{l.name}</p>
                <span className="poster-word display" aria-hidden="true">{last.replace("Solskjær", "Ole")}</span>
                <div className="poster-photo">
                  {p && <img src={`${A}/legends/${p.slug}.webp`} alt={`${l.name}, photograph`} loading="lazy" />}
                  <ul>{l.facts.map((f) => <li key={f}>{f}</li>)}</ul>
                </div>
                <div className="poster-band">
                  <Crest className="poster-crest" />
                  <span className="display">{l.num ? `Nº ${l.num}` : "Boss"}</span>
                  <span className="poster-yrs">{l.role}<br />{l.years}</span>
                </div>
                {p && <p className="poster-credit"><a href={p.source} target="_blank" rel="noreferrer">Photo: {p.author || "Wikimedia Commons"} ↗</a></p>}
              </article>
            );
          })}
        </div>
      </div>
      <div className="seven">
        <span className="giant" aria-hidden="true">7</span>
        <p className="kicker" style={{ color: "rgba(244,241,234,.8)" }}>A shirt with a soul</p>
        <h2 className="display">The legacy<br />of number 7</h2>
        <div className="seven-row">
          {number7.map((p) => (
            <article key={p.name}>
              <details>
                <summary aria-label={"View archive photograph of " + p.name}>
                  <span className="seven-image"><img className="seven-photo" src={A+"/legends/seven-"+p.photo+".webp"} alt={p.alt} loading="lazy" style={{objectPosition:p.focus}}/></span>
                  <span className="seven-copy"><span className="yrs">{p.years}</span><span className="display seven-name">{p.name}</span></span>
                  <span className="seven-expand" aria-hidden="true">+</span>
                </summary>
                <div className="seven-notes"><p>{p.line}</p><a href={p.source} target="_blank" rel="noreferrer">Club photo archive ↗</a></div>
              </details>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- 06 · The United timeline ---------------- */
export function HistoryTimeline() {
  useEffect(() => {
    // IntersectionObserver instead of ScrollTrigger: late-mounting pinned sections above can't shift it
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("in", e.isIntersecting)), { rootMargin: "-30% 0px -30% 0px" });
    document.querySelectorAll<HTMLElement>(".tl-item").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <section id="history" className="history" aria-label="The United timeline">
      <div className="section-head">
        <div>
          <p className="kicker">07 · The United timeline</p>
          <h2 className="display">1878 → <span className="red">now</span></h2>
        </div>
        <p>From the railway yards of Newton Heath to Wembley. Monochrome until the club becomes the club we know, then colour.</p>
      </div>
      <ol className="tl" style={{ listStyle: "none" }}>
        {timeline.map((t) => (
          <li key={t.year} className={`tl-item ${t.mono ? "mono" : "color"} ${t.memorial ? "memorial" : ""}`}>
            <span className="y">{t.year}</span>
            <div className="tl-body">
              <div>
                <h3 className="display">{t.memorial && <span className="flower" aria-hidden="true" />}{t.title}</h3>
                <p>{t.body}</p>
              </div>
              {(t.year === "2017" || t.year === "2024") && <figure className="match-record tl-photo" aria-label={t.title+" final score"}>
                <span className="cond">{t.year === "2017" ? "UEFA Europa League" : "Football Association Challenge Cup"}</span>
                <strong className="display">{t.year === "2017" ? "2 — 0" : "2 — 1"}</strong>
                <figcaption>Manchester United · {t.year === "2017" ? "Ajax" : "Manchester City"}</figcaption>
              </figure>}
              {t.img && (() => {
                const id = t.img.split("/").pop()!.replace(".webp", "");
                const c = creditOf(id) || (personOf(t.cap || "") ? { author: personOf(t.cap || "")!.author, license: personOf(t.cap || "")!.license } : undefined);
                return (
                  <figure className="tl-photo">
                    <img src={`${A}/${t.img}`} alt={t.cap} loading="lazy" />
                    <figcaption>{t.cap}{c ? ` · Photo: ${c.author || "Wikimedia Commons"}, ${c.license}` : ""}</figcaption>
                  </figure>
                );
              })()}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------------- 07 · The impossible night ---------------- */
export function ImpossibleNight() {
  const root = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);
  const { setMood } = useAudio();
  useEffect(() => {
    const { gsap } = setupMotion();
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: "top top", end: "+=360%", scrub: 0.5, pin: ".night .pin",
          onUpdate: (s) => {
            const beat = Math.min(night1999.length - 1, Math.floor(s.progress / .8 * night1999.length));
            setI(beat);
            if(s.isActive) setMood(beat >= 4 ? "goal" : "crowd");
          },
          onEnter: () => setMood("crowd"), onEnterBack: () => setMood("crowd") },
      });
      tl.fromTo(".night .bg", { scale: 1.15 }, { scale: 1, ease: "none", duration: 1 }, 0)
        .to(".night .copy", { opacity: 0, duration: 0.08 }, 0.8)
        .to(".night .final", { opacity: 1, duration: 0.1 }, 0.84)
        .fromTo(".night .final h2 span", { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.03, duration: 0.1 }, 0.84);
    }, root);
    return () => ctx.revert();
  }, [setMood]);
  const s = night1999[i];
  const heat = s.tone === "joy" ? "grayscale(0) brightness(.8) saturate(1.4)" : s.tone === "lift" ? "grayscale(.3) brightness(.55)" : s.tone === "tense" ? "grayscale(.85) brightness(.32)" : "grayscale(1) brightness(.3)";
  // ball positions on the mini pitch per beat (illustrative)
  const ball = [[50, 50], [12, 52], [8, 40], [90, 50], [94, 46], [96, 52]][i];
  return (
    <section id="night1999" className="night" ref={root} aria-label="The impossible night, 1999">
      <div className="pin vignette">
        <div className="bg" style={{ backgroundImage: `url(${A}/history/1999-final.webp)`, filter: heat }} />
        <div className="board" aria-live="polite">
          <span>MUN</span><span className="sc">{s.score[0]}–{s.score[1]}</span><span>BAY</span><span className="clock">{s.min}</span>
        </div>
        <div className="copy">
          <p className="kicker">08 · Camp Nou · 26 May 1999</p>
          <span className="min" aria-hidden="true">{s.min}</span>
          <p>{s.text}</p>
        </div>
        <svg className="pitch" viewBox="0 0 100 64" aria-hidden="true">
          <rect x="1" y="1" width="98" height="62" fill="rgba(8,8,8,.6)" stroke="rgba(244,241,234,.5)" />
          <line x1="50" y1="1" x2="50" y2="63" stroke="rgba(244,241,234,.3)" />
          <circle cx="50" cy="32" r="8" fill="none" stroke="rgba(244,241,234,.3)" />
          <rect x="1" y="20" width="12" height="24" fill="none" stroke="rgba(244,241,234,.3)" />
          <rect x="87" y="20" width="12" height="24" fill="none" stroke="rgba(244,241,234,.3)" />
          <circle cx={ball[0]} cy={(ball[1] / 100) * 64} r="2.2" fill="#fbe122" style={{ transition: "all .8s cubic-bezier(.22,1,.36,1)" }} />
        </svg>
        <div className="final">
          <div>
            <h2 className="display"><span style={{ display: "block" }}>Never</span><span style={{ display: "block" }} className="red">give up.</span></h2>
            <p className="kicker" style={{ marginTop: 20 }}>1999 · Against all odds · Manchester United 2–1 Bayern Munich · The Treble</p>
          </div>
        </div>
        <span className="gen-tag">AI-generated recreation, not archive footage</span>
      </div>
    </section>
  );
}

/* ---------------- 08 · Trophy room ---------------- */
const angles = [
  { o: "50% 40%", s: 1.6, label: "Front" },
  { o: "22% 45%", s: 2.1, label: "Left" },
  { o: "80% 45%", s: 2.1, label: "Right" },
  { o: "50% 30%", s: 3, label: "Macro" },
];
export function TrophyMuseum() {
  const [sel, setSel] = useState(0);
  const [ang, setAng] = useState(0);
  const t = trophies[sel];

  return (
    <section id="trophies" className="trophy-room" aria-label="Trophy Room">
      <div className="bg"><img src={`${A}/history/museum.webp`} alt="" loading="lazy" style={{ transform: `scale(${1.05 + sel * 0.01})` }} /></div>
      <div className="section-head">
        <div>
          <p className="kicker">09 · The Trophy Room</p>
          <h2 className="display">Glory never <span className="red">fades.</span></h2>
        </div>
        <p>Every major honour, as listed by the club&apos;s own trophy room. Choose one to examine it and read its seasons.</p>
      </div>
      <div className="cabinet">
        <ul className="tlist">
          {trophies.map((x, k) => (
            <li key={x.id}>
              <button className={k === sel ? "on" : ""} onClick={() => { setSel(k); setAng(0); }} aria-pressed={k === sel}>
                <span className="c">{x.count}</span>
                <span><span className="nm">{x.name}</span>{x.sub && <><br /><span className="sub">{x.sub}</span></>}</span>
                <span className="cond">→</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="tdetail" aria-live="polite">
          <div className="view">
            <img src={`${A}/trophies/trophy-room.webp`} alt={`${t.name}, ${angles[ang].label.toLowerCase()} view (AI-generated display)`} style={{ transformOrigin: angles[ang].o, transform: `scale(${angles[ang].s})` }} />
            <span className="gen-tag">AI-generated display</span>
          </div>
          <div className="view real">
            <img src={`${A}/history/museum.webp`} alt="Silverware on display in the Manchester United museum (photograph)" loading="lazy" />
            <span className="gen-tag">Real photo · the club museum · {creditOf("museum")?.license}</span>
          </div>
          <div className="body">
            <div className="ctrl-row">{angles.map((a, k) => <button key={a.label} className="hud-btn" aria-pressed={k === ang} style={k === ang ? { borderColor: "#fbe122", color: "#fbe122" } : undefined} onClick={() => setAng(k)}>{a.label}</button>)}</div>
            <span className="big">{t.count}</span>
            <p className="kicker">{t.name}</p>
            <p className="seasons">{t.seasons}</p>
            <p style={{ color: "rgba(244,241,234,.75)" }}>{t.story}</p>
            <p className="disclaimer-sm">Source: manutd.com trophy room, checked 10 Dec 2026.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- 09 · One United ---------------- */
export function FanFinale() {
  const root = useRef<HTMLElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const { gsap } = setupMotion();
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "+=220%", scrub: 0.6, pin: ".finale .pin",
        onToggle: (s) => { if (!vid.current || reducedMotion()) return; if (s.isActive) vid.current.play().catch(() => {}); else vid.current.pause(); } } });
      tl.fromTo(".finale .crowd", { scale: 1.1 }, { scale: 1, duration: 0.4, ease: "none" }, 0)
        .to(".finale .crowd", { opacity: 0, duration: 0.2 }, 0.4)
        .fromTo(".finale .aerial", { scale: 1.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "power2.out" }, 0.4)
        .fromTo(".finale-copy h2 span", { yPercent: 80, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.08, duration: 0.25 }, 0.55)
        .fromTo(".finale-actions", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.15 }, 0.85);
    }, root);
    return () => ctx.revert();
  }, []);
  const share = async () => {
    const data = { title: "UNITED — The Red Devil Experience", text: "One Club. One Heart. One United.", url: location.href };
    if (navigator.share) { try { await navigator.share(data); } catch { /* cancelled */ } }
    else { await navigator.clipboard?.writeText(location.href); alert("Link copied"); }
  };
  return (
    <section id="fans" className="finale" ref={root} aria-label="The fan experience">
      <div className="pin vignette">
        <div className="media crowd fill">
          <img className="fill" src={`${A}/stadium/08-fans.webp`} alt="Supporters seen from behind with red scarves and flares (AI-generated scene)" loading="lazy" />
          <video ref={vid} className="fill" src={`${A}/stadium/08-fans.mp4`} muted loop playsInline preload="metadata" aria-hidden="true" onError={(e) => (e.currentTarget.style.display = "none")} />
        </div>
        <div className="media aerial fill"><img className="fill" src={`${A}/stadium/09-aerial.webp`} alt="Aerial view of the stadium at dusk among Manchester streets (AI-generated scene)" loading="lazy" style={{ filter: "brightness(.55)" }} /></div>
        <div className="finale-copy">
          <h2 className="display"><span>One club.</span><span>One heart.</span><span className="red">One United.</span></h2>
          <div className="finale-actions">
            <button className="btn primary" onClick={() => scrollToId("intro")}>Explore again</button>
            <button className="btn" onClick={() => scrollToId("journey")}>Return to Old Trafford</button>
            <button className="btn" onClick={() => scrollToId("legends")}>View club legends</button>
            <button className="btn" onClick={share}>Share the experience</button>
          </div>
        </div>
        <span className="gen-tag">AI-generated scenes</span>
      </div>
      <footer>
        <span>An independent fan experience by <strong>RTEM Design</strong>.</span>
        <span>Unofficial fan concept. Not affiliated with, endorsed by or connected to Manchester United Football Club. Scenes marked AI are generated. Photographs are credited to their individual archives; the crest is the club&apos;s trademark, used here for a non-commercial portfolio concept.</span>
      </footer>
    </section>
  );
}
