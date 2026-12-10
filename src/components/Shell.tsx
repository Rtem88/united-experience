"use client";
import { useEffect, useState } from "react";
import StoryPlayback from "./StoryPlayback";
import { chapters, locations, A } from "@/data/content";
import { scrollToId, setupMotion, startLenis, stopLenis } from "@/lib/motion";
import { useAudio } from "./AudioController";

/** Original trident mark used as the recurring Devil motif (not the club crest). */
export function TridentMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 30" className={className} aria-hidden="true">
      <path d="M10 0l2 6h-1.2v6.5c2.2-.4 3.6-2.3 3.8-5.5L13.2 8 16 3.5 18.6 8 17 7.4c-.3 4.4-2.8 7.3-6.2 7.7V30H9.2V15.1C5.8 14.7 3.3 11.8 3 7.4L1.4 8 4 3.5 6.8 8 5.4 7c.2 3.2 1.6 5.1 3.8 5.5V6H8z" fill="currentColor" />
    </svg>
  );
}

/**
 * Official club crest slot. Drop the owner-supplied file at
 * public/assets/brand/crest.svg (or crest.png). Nothing is redrawn or generated here;
 * without the file the original trident mark is shown instead.
 */
const CREST_SRCS = [`${A}/brand/crest.svg`, `${A}/brand/crest.png`];
export function Crest({ className = "", fallback = false }: { className?: string; fallback?: boolean }) {
  const [i, setI] = useState(0);
  if (i >= CREST_SRCS.length) return fallback ? <TridentMark className={className} /> : null;
  return <img className={className} src={CREST_SRCS[i]} alt="Manchester United crest" onError={() => setI((n) => n + 1)} draggable={false} />;
}

/** Use the same supplied devil silhouette throughout the experience. */
export function DevilLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`devil-logo ${className}`} aria-hidden="true">
      <img src={`${A}/brand/red-devil.webp`} alt="" />
    </span>
  );
}

export function Hud() {
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);
  const [menu, setMenu] = useState(false);
  const [mode, setMode] = useState<"story" | "explore">("story");
  const { on, toggle, setMood } = useAudio();
  useEffect(() => {
    const id = chapters[active].id;
    if (id === "night1999" || id === "journey") return;
    setMood(id === "intro" ? "rain" : id === "fans" || id === "explore" ? "fans" : id === "trophies" ? "trophy" : "archive");
  }, [active, setMood]);

  useEffect(() => {
    const { ScrollTrigger } = setupMotion();
    startLenis();
    const prog = ScrollTrigger.create({ start: 0, end: "max", refreshPriority: -10, onUpdate: (s) => {
      setProgress(s.progress);
      // active chapter = the section crossing 55% of the viewport
      const y = innerHeight * 0.55;
      const i = chapters.findIndex((c) => { const r = document.getElementById(c.id)?.getBoundingClientRect(); return !!r && r.top <= y && r.bottom > y; });
      if (i >= 0) { setActive(i); setMode(chapters[i].id === "explore" ? "explore" : "story"); }
    } });
    // section pins are created after the HUD mounts; recompute once they exist
    const r1 = setTimeout(() => ScrollTrigger.refresh(), 400);
    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener("load", onLoad);
    return () => { prog.kill(); clearTimeout(r1); window.removeEventListener("load", onLoad); };
  }, []);

  useEffect(() => {
    stopLenis(menu);
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "Escape") setMenu((m) => !m);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  const go = (id: string, viewpoint?: string) => {
    setMenu(false);
    stopLenis(false);
    setTimeout(() => {
      if (viewpoint) window.dispatchEvent(new CustomEvent("united-viewpoint", {detail: viewpoint}));
      else scrollToId(id);
    }, 60);
  };

  return (
    <>
      <div className="hud">
        <div className="hud-top">
          <a className="pill brand" href="#intro" onClick={(e) => { e.preventDefault(); go("intro"); }} aria-label="UNITED, back to the start">
            <DevilLogo /><span>United</span><small>Red Devil Experience</small>
          </a>
          <div className="hud-actions">
            <div className="pill seg" role="group" aria-label="Mode">
              <button className={mode === "story" ? "on" : ""} aria-pressed={mode === "story"} onClick={() => { setMode("story"); go("intro"); }}>Story</button>
              <button className={mode === "explore" ? "on" : ""} aria-pressed={mode === "explore"} onClick={() => { setMode("explore"); go("explore"); }}>Explore</button>
              <i className="seg-thumb" style={{ transform: `translateX(${mode === "story" ? 0 : 100}%)` }} />
            </div>
            <div className="pill icons">
              <button onClick={toggle} aria-pressed={on} aria-label={`Ambient sound ${on ? "on" : "off"}`} title="Sound">
                <span className={`eq ${on ? "on" : ""}`}><i /><i /><i /></span>
              </button>
              <button onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label={menu ? "Close menu" : "Open menu"} title="Menu (Esc)">
                <span className={`burger ${menu ? "x" : ""}`}><i /><i /></span>
              </button>
            </div>
          </div>
        </div>
        <nav className="hud-dots" aria-label="Chapters">
          {chapters.map((c, i) => (
            <button key={c.id} className={i === active ? "on" : ""} onClick={() => go(c.id)} aria-label={`Chapter ${c.n}: ${c.label}`}>
              <span>{c.label}</span><i />
            </button>
          ))}
        </nav>
        <div className="pill hud-progress" aria-hidden="true">
          <span className="n">{chapters[active].n}</span>
          <span className="track"><i style={{ transform: `scaleX(${progress})` }} /></span>
          <span>{chapters[active].label}</span>
        </div>
        <StoryPlayback />
      </div>
      <div className={`menu ${menu ? "open" : ""}`} aria-hidden={!menu} inert={!menu}>
        <div>
          <h3 className="kicker">Story mode — chapters</h3>
          <ol>
            {chapters.map((c, i) => (
              <li key={c.id}><button className={i === active ? "on" : ""} onClick={() => go(c.id)}><small>{c.n}</small>{c.label}</button></li>
            ))}
          </ol>
        </div>
        <div>
          <h3 className="kicker">Explore mode — locations</h3>
          <ol className="locs">
            {locations.map((l) => (
              <li key={l.label}><button onClick={() => go(l.id, l.viewpoint)}>{l.label}</button></li>
            ))}
          </ol>
          <div className="keys">
            <span><kbd>W</kbd> next viewpoint (walk) · enter a seat (stadium)</span>
            <span><kbd>S</kbd> previous viewpoint · back to overview</span>
            <span><kbd>A</kbd><kbd>D</kbd> switch stands in the stadium</span>
            <span><kbd>Esc</kbd> this menu · arrows scroll normally</span>
          </div>
        </div>
      </div>
    </>
  );
}
