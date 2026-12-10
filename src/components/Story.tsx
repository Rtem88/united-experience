"use client";
import { useEffect, useRef, useState } from "react";
import { journey } from "@/data/content";
import { reducedMotion, scrubVideo, scrollToPosition } from "@/lib/motion";
import { useAudio } from "./AudioController";
import StadiumExplorer from "./StadiumExplorer";

const last = journey.length - 1;
const clamp = (p: number) => Math.max(0, Math.min(1, p));
function dissolve(p: number) {
  const t = clamp(p);
  return t * t * (3 - 2 * t);
}

export function StadiumJourney() {
  const root = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLDivElement>(null);
  const frames = useRef<(HTMLDivElement | null)[]>([]);
  const films = useRef<(HTMLVideoElement | null)[]>([]);
  const caption = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const [idx, setIdx] = useState(0);
  const [guide, setGuide] = useState<HTMLDivElement | null>(null);
  const { setMood } = useAudio();

  function advance(stop: number, phase = 0, immediate = false) {
    if (!root.current || !first.current) return;
    const top = root.current.getBoundingClientRect().top + window.scrollY;
    scrollToPosition(top + (stop + phase) * first.current.getBoundingClientRect().height, immediate);
  }

  useEffect(() => {
    const el = root.current;
    const beat = first.current;
    if (!el || !beat) return;
    let raf = 0;
    const draw = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= innerHeight) return;
      const distance = Math.min(last, Math.max(0, -r.top / beat.getBoundingClientRect().height));
      const base = Math.floor(distance);
      const phase = distance - base;
      const mix = dissolve((phase - .56) / .44);
      const index = Math.min(last, base + (phase >= .78 ? 1 : 0));
      setIdx(index);
      if (caption.current) {
        const alpha = phase <= .78 ? 1 - dissolve((phase - .55) / .23) : dissolve((phase - .78) / .22);
        caption.current.style.opacity = String(alpha);
      }
      frames.current.forEach((frame, i) => {
        if (!frame) return;
        const visible = i === base || (i === base + 1 && phase > .56);
        frame.style.visibility = visible ? "visible" : "hidden";
        frame.style.opacity = String(i === base ? 1 : i === base + 1 ? mix : 0);
        if (!visible || i === last) return;
        const local = clamp((distance - i) / .58);
        const zoom = reducedMotion() ? 1 : 1 + .085 * local;
        frame.style.setProperty("--zoom", String(zoom));
        if (!reducedMotion() && !document.documentElement.classList.contains("scene-story")) scrubVideo(films.current[i], local);
        if (i === index && slider.current) slider.current.value = String(Math.round(local * 100));
      });
      if (r.bottom > innerHeight * .55) setMood(index === 0 ? "rain" : index === last ? "fans" : "tunnel");
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const jump = (event: Event) => {
      const index = journey.findIndex(scene => scene.id === (event as CustomEvent<string>).detail);
      if (index >= 0) advance(index);
    };
    const resize = new ResizeObserver(schedule);
    resize.observe(beat);
    draw();
    el.addEventListener("loadeddata", schedule, true);
    window.addEventListener("scroll", schedule, {passive:true});
    window.addEventListener("united-viewpoint", jump);
    window.addEventListener("united-scene-cut", draw);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(raf);
      el.removeEventListener("loadeddata",schedule,true);
      window.removeEventListener("scroll",schedule);
      window.removeEventListener("united-viewpoint",jump);
      window.removeEventListener("united-scene-cut",draw);
    };
  }, [setMood]);

  useEffect(() => {
    const film = films.current[idx];
    if (!film || reducedMotion()) return;
    const play = () => { if (!document.hidden) void film.play().catch(() => {}); };
    if (!document.querySelector(".loader")) play();
    window.addEventListener("united-enter", play);
    return () => { film.pause(); window.removeEventListener("united-enter", play); };
  }, [idx]);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const r = root.current?.getBoundingClientRect();
      if (idx === last || !r || r.top > 5 || r.bottom < innerHeight * .55 ||
          document.querySelector(".menu.open,.loader,[role=dialog]:not([inert])") ||
          (event.target instanceof HTMLElement && event.target.matches("input,textarea"))) return;
      const direction = event.key.toLowerCase();
      if (direction === "w" || direction === "s") advance(Math.min(last, Math.max(0, idx + (direction === "w" ? 1 : -1))));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown",key);
  }, [idx]);

  return <>
    <div className="match-route" ref={root} aria-label="Matchday walk into Old Trafford">
      <div className="route-distances" aria-hidden="true">
        <div id="intro" ref={first} className="route-beat"/>
        <div id="journey" style={{height:`calc(var(--beat) * ${last - 1})`}}/>
        <div id="explore" className="arrival-distance"/>
      </div>
      <div className="route-stage" onPointerMove={e => {
        if (e.pointerType !== "mouse" || reducedMotion()) return;
        const box = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--drift", ((e.clientX - box.left) / box.width - .5) * 10 + "px");
      }}>
        {journey.map((scene,i) => <div key={scene.id} ref={el => {frames.current[i] = el;}}
          className={"route-shot" + (i === last ? " arrival" : "")} aria-hidden={i !== idx} inert={i !== idx}>
          {i === last ? <StadiumExplorer current={idx === last} guide={guide}/> : <>
            <div className="route-lens">
              <img src={scene.img} className="fill" alt="" loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"}/>
              {scene.video && <video ref={el => {films.current[i] = el;}} className="fill" muted playsInline
                preload={i === 0 ? "auto" : "metadata"} poster={scene.img} src={scene.video}
                onTimeUpdate={e => { const v=e.currentTarget; if(i===idx && scene.id==="dressing" && slider.current && v.duration && !v.paused) slider.current.value=String(Math.round(100*v.currentTime/v.duration)); }}
                onError={e => {e.currentTarget.style.display = "none";}}/>}
            </div>
            <div className="route-scrim"/>
          </>}
        </div>)}
        <div ref={caption} className="route-caption" hidden={idx === last}>
            {idx === 0 ? <>
              <p className="est">Est. 1878</p>
              <h1 className="display">Manchester<br/><span className="red">United</span></h1>
              <p className="route-intro">Matchday on Sir Matt Busby Way. Follow the players’ route to the pitch.</p>
            </> : idx < last ? <>
              <p key={journey[idx].id+"-label"} className="kicker">{journey[idx].kicker}</p>
              <h2 key={journey[idx].id} className="display">{journey[idx].title}</h2>
            </> : null}
          </div>
          {idx < last && <div className="route-controls">
            {journey[idx].id === "dressing" && <label>Scrub film <input aria-label="Dressing room film position" type="range" min="0" max="100" ref={slider}
              onChange={e => {const p = Number(e.currentTarget.value)/100; films.current[idx]?.pause(); scrubVideo(films.current[idx],p); if(!document.documentElement.classList.contains("scene-story")) advance(idx,p*.58,true);}}/></label>}
            <nav aria-label="Walk viewpoints">{journey.map((s,i) => <button key={s.id}
              aria-label={"Go to "+s.title} aria-current={idx === i ? "step" : undefined} onClick={() => advance(i)}>
              {String(i+1).padStart(2,"0")}</button>)}</nav>
          </div>}
      </div>
    </div>
    <div className="ground-guide" ref={setGuide}/>
  </>;
}
