"use client";
import { Icon } from "./Icon";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { stands, A } from "@/data/content";
import { photoCredits } from "@/data/people";
import { reducedMotion, scrubVideo, scrollToId } from "@/lib/motion";

type StandId = (typeof stands)[number]["id"];
/** Real photographs per stand (Wikimedia Commons, credited in the panel). */
const REAL: Record<StandId | "overview", { src: string; cap: string }> = {
  overview: { src: "real-aerial", cap: "Old Trafford from the air" },
  stretford: { src: "real-inside-stretford", cap: "Inside the ground, towards the Stretford End" },
  safs: { src: "real-saf-stand", cap: "Sir Alex Ferguson Stand from Sir Matt Busby Way" },
  eaststand: { src: "real-east-stand", cap: "East Stand and the forecourt" },
  sbcs: { src: "real-pitch-seats", cap: "Pitch level, in front of the main stand" },
};
const isLong = (id: StandId) => id === "safs" || id === "sbcs";
// deterministic "availability" so the illustrative grid is stable
const taken = (s: number, c: number, r: number) => ((s * 7 + c * 13 + r * 5) % 9) < 3;

/** Minimap — top view of the conceptual bowl. */
export function StadiumMinimap({ active, onPick }: { active: StandId | null; onPick: (id: StandId) => void }) {
  const R: Record<StandId, { x: number; y: number; w: number; h: number; tx: number; ty: number }> = {
    safs: { x: 30, y: 6, w: 140, h: 26, tx: 100, ty: 23 },
    sbcs: { x: 30, y: 128, w: 140, h: 22, tx: 100, ty: 143 },
    stretford: { x: 4, y: 36, w: 22, h: 88, tx: 15, ty: 80 },
    eaststand: { x: 174, y: 36, w: 22, h: 88, tx: 185, ty: 80 },
  };
  return (
    <svg className="minimap" viewBox="0 0 200 156" role="group" aria-label="Stadium minimap">
      <rect x="32" y="38" width="136" height="86" fill="#173a1f" stroke="#2f6a3a" />
      <line x1="100" y1="38" x2="100" y2="124" stroke="#2f6a3a" />
      <circle cx="100" cy="81" r="10" fill="none" stroke="#2f6a3a" />
      {stands.map((s) => (
        <g key={s.id}>
          <rect className={`st ${active === s.id ? "on" : ""}`} {...R[s.id]} tabIndex={0} role="button" aria-label={s.name} aria-pressed={active === s.id}
            onClick={() => onPick(s.id)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(s.id); } }} />
          <text x={R[s.id].tx} y={R[s.id].ty} textAnchor="middle" transform={!isLong(s.id) ? `rotate(-90 ${R[s.id].tx} ${R[s.id].ty})` : undefined}>
            {s.id === "stretford" ? "Stretford End" : s.id === "safs" ? "SAF Stand" : s.id === "sbcs" ? "SBC Stand" : "East Stand"}
          </text>
        </g>
      ))}
      <rect x="96" y="124" width="8" height="5" fill="#fbe122" />
    </svg>
  );
}

type View = "aerial" | "pitch" | "stand" | "seat";
const ground = A + "/stadium/";
const seatPhotos = {
  stretford: {"width": 4608, "author": "Joris van Rooden", "source": "https://commons.wikimedia.org/wiki/File:Old_Trafford,_view_from_Stretford_End_1.jpg", "license": "CC BY-SA 4.0", "terms": "https://creativecommons.org/licenses/by-sa/4.0"},
  safs: {"width": 4608, "author": "WDM10", "source": "https://commons.wikimedia.org/wiki/File:The_East_Stand_%E2%80%93_Old_Trafford.jpg", "license": "CC BY-SA 4.0", "terms": "https://creativecommons.org/licenses/by-sa/4.0"},
  sbcs: {"width": 4128, "author": "HonorTheKing", "source": "https://commons.wikimedia.org/wiki/File:Sir_Alex_Ferguson_stand,_Old_Trafford.jpg", "license": "CC BY-SA 4.0", "terms": "https://creativecommons.org/licenses/by-sa/4.0"},
  eaststand: {"width": 2896, "author": "Abhijit Tembhekar", "source": "https://commons.wikimedia.org/wiki/File:View_of_Old_Trafford_from_East_Stand.jpg", "license": "CC BY 2.0", "terms": "https://creativecommons.org/licenses/by/2.0"},
};
const markers = [[1,0,30,86],[3,1,45,71],[6,1,65,70],[4,2,54,57],[3,3,44,47],[5,3,60,48]];
// Coordinates in the aerial film at the start and end of the camera move.
const anchors: Record<StandId, [number,number,number,number]> = {
  stretford: [69,53,70,50], safs: [39,57,36,55],
  eaststand: [27,34,26,35], sbcs: [56,36,54,34]
};
export default function StadiumExplorer({ current, guide }: {current: boolean; guide: HTMLDivElement | null}) {
  const [view, setView] = useState<View>("pitch");
  const [active, setActive] = useState<StandId | null>(null);
  const [seat, setSeat] = useState<[number, number]>([3,1]);
  const [position, setPosition] = useState(.02);
  const [pan, setPan] = useState(0);
  const [failed, setFailed] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const fly = useRef<HTMLVideoElement>(null);
  const pitch = useRef<HTMLVideoElement>(null);
  const drag = useRef<{x:number; start:number} | null>(null);
  const s = stands.find(item => item.id === active);
  const si = stands.findIndex(item => item.id === active);
  const ref = REAL[active ?? "overview"];
  const credit = photoCredits.find(c => c.id === ref.src);

  const tone = view === "pitch" || view === "seat" ? "#394237" : view === "stand" ? "#492c2b" : "#41403e";
  useEffect(() => { guide?.style.setProperty("--guide-tone",tone); },[guide,tone]);

  const showAerial = () => { setView("aerial"); setActive(null); setPan(0); setFailed(false); };
  const select = (id:StandId) => { setActive(id); setView("stand"); setPan(0); };
  const choose = (c:number,r:number) => { setSeat([c,r]); setPan(0); setView("seat"); };
  const seek = (p:number) => { const next=Math.max(0,Math.min(1,p)); setPosition(next); fly.current?.pause(); scrubVideo(fly.current,next); };
  useEffect(() => {
    if (current && view === "pitch" && !reducedMotion()) void pitch.current?.play().catch(() => {});
    if (!current) { pitch.current?.pause(); fly.current?.pause(); setView("pitch"); setActive(null); setPan(0); }
  },[current,view]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const bounds=frame.current?.getBoundingClientRect();
      if (!current || document.querySelector(".menu.open,.loader") || !bounds || bounds.bottom < innerHeight*.4 || bounds.top > innerHeight*.6 || (e.target instanceof HTMLElement && e.target.matches("input,textarea"))) return;
      const k=e.key.toLowerCase();
      if(k==="a" || k==="d") select(stands[(si+(k==="a"?-1:1)+stands.length)%stands.length].id);
      if(k==="s") showAerial();
      if(k==="w" && active) { const i=Array.from({length:32},(_,i)=>i).find(i=>!taken(si,i%8,Math.floor(i/8))) ?? 0; choose(i%8,Math.floor(i/8)); }
    };
    window.addEventListener("keydown",key);
    return () => window.removeEventListener("keydown",key);
  },[si,active,current]);
  const caption = view==="pitch" ? "Pitch level" : view==="seat" ? "Block "+(seat[0]+1)+" · Level "+(seat[1]+1) : view==="stand" ? "Choose a seat" : "Aerial view";

  return <>
    <div ref={frame} className={"tour-frame view-"+view} style={{"--guide-tone":tone} as React.CSSProperties}
      onPointerDown={e=>{
        if((view!=="aerial" && view!=="seat") || (e.target as HTMLElement).closest("button,input,a,label")) return;
        drag.current={x:e.clientX,start:view==="aerial"?position:pan};
        if(view==="aerial") fly.current?.pause();
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={e=>{
        if(!drag.current) return;
        const change=(e.clientX-drag.current.x)/e.currentTarget.clientWidth;
        if(view==="aerial") seek(drag.current.start-change*1.6);
        else if(view==="seat") setPan(Math.max(-1,Math.min(1,drag.current.start-change*3)));
      }}
      onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>
      {view==="aerial" && <div className="tour-image-space aerial-space">
        <img className="tour-photo" src={ground+"flight-start.webp"} alt="Old Trafford from the air, with the pitch enclosed by white stadium roofs"/>
        {!failed && <video muted playsInline ref={fly} className="tour-photo" preload="metadata" src={ground+"ground-flight.mp4"} poster={ground+"flight-start.webp"}
          onLoadedMetadata={e=>scrubVideo(e.currentTarget,position)}
          onLoadedData={e=>{const bounds=frame.current?.getBoundingClientRect();if (!reducedMotion() && bounds && bounds.top < innerHeight*.45 && bounds.bottom > innerHeight*.55) void e.currentTarget.play().catch(()=>{});}}
          onTimeUpdate={e=>{const v=e.currentTarget;if(!v.paused && v.duration)setPosition(v.currentTime/v.duration);}}
          onError={()=>setFailed(true)} />}
        {stands.map(st=>{const [x,y,ex,ey]=anchors[st.id];return <button key={st.id} className="tour-pin" aria-label={st.name} style={{left:(x+(ex-x)*position)+"%",top:(y+(ey-y)*position)+"%"}} onClick={()=>select(st.id)}><Icon name="location"/>{st.name}</button>;})}
      </div>}
      {view==="pitch" && <video ref={pitch} className="tour-full" muted playsInline preload="metadata" poster={ground+"07-panorama.webp"} src={ground+"07-panorama.mp4"} aria-label="Old Trafford seen from pitch level"/>}
      {view==="stand" && s && <div className="tour-image-space seat-space">
        <img className="tour-photo" src={ground+"seat-section.webp"} alt={"Red seats and aisles, illustrated seating section for "+s.name}/>
        {markers.filter(([c,r])=>!taken(si,c,r)).map(([c,r,x,y])=><button className="seat-target" key={c+"-"+r} style={{left:x+"%",top:y+"%"}} aria-label={`See the pitch from block ${c+1}, level ${r+1}`} onClick={()=>choose(c,r)}><Icon name="add"/></button>)}
      </div>}
      {view==="seat" && s && <picture key={s.id}>
        <source media="(orientation: portrait) and (min-resolution: 2dppx)" srcSet={ground+"view-"+s.id+"-large.webp"}/>
        <img className="tour-full seat-perspective"
        alt={"Old Trafford pitch viewed from the "+s.name}
        src={ground+"view-"+s.id+".webp?photo=2"}
        srcSet={ground+"view-"+s.id+".webp?photo=2 1920w, "+ground+"view-"+s.id+"-large.webp "+seatPhotos[s.id].width+"w"}
        sizes="(orientation: portrait) 180vh, 100vw" draggable={false}
        style={{objectPosition:(50+(seat[0]-3.5)*4+pan*22)+"% "+(45+seat[1]*4)+"%"}}/></picture>}
      <div className="tour-title"><p className="kicker">03 · Old Trafford</p><h2 className="display">{s ? s.name : view === "pitch" ? <>The Theatre<br/>of Dreams</> : "Stadium map"}</h2></div>
      <div className="tour-bar">
        <div><small>{s?.name ?? "Old Trafford"}</small><strong>{caption}</strong></div>
        {view==="aerial" && !failed && <label className="tour-seek">Camera <input aria-label="Aerial camera position" type="range" min="0" max="100" value={Math.round(position*100)} onChange={e=>seek(Number(e.currentTarget.value)/100)}/></label>}
        {view==="pitch" && <button onClick={()=>select("stretford")}>Choose a seat <Icon name="forward"/></button>}
        {view==="aerial" && <button onClick={()=>{setActive(null);setView("pitch");}}>Pitch level</button>}
        {view==="seat" && s && <button onClick={()=>select(s.id)}>Choose seat</button>}
        {view!=="aerial" && <button onClick={showAerial}>Aerial map</button>}
      </div>
    </div>
    {guide && createPortal(<aside className="tour-details">
      <div><p className="kicker">Seating guide</p><h3 className="display">{s ? s.side + " stand" : "Find your stand"}</h3>
        <p>{s?.note ?? "Choose a stand on the map, then select a seat to see its view of the pitch."}</p>
        <div className="ctrl-row"><button className="hud-btn" onClick={()=>{setPosition(0);showAerial();scrollToId("explore");scrubVideo(fly.current,0);}}>Reset camera</button><button className="hud-btn" onClick={()=>window.dispatchEvent(new CustomEvent("united-viewpoint",{detail:"dressing"}))}>Dressing room <Icon name="forward"/></button></div></div>
      <div className="tour-map"><StadiumMinimap active={active} onPick={id=>{select(id);scrollToId("explore");}}/>
      {s && <div className="seat-grid" role="group" aria-label={"Seats in "+s.name}>{Array.from({length:32},(_,n)=>{
        const c=n%8,r=3-Math.floor(n/8);return <button key={n} disabled={taken(si,c,r)} className={view==="seat" && seat[0]===c && seat[1]===r?"on":""} aria-label={`Block ${c+1}, level ${r+1}`} onClick={()=>{choose(c,r);scrollToId("explore");}}/>;
      })}</div>}</div>
      <figure className="real-view"><img src={ground+ref.src+".webp"} alt={ref.cap} loading="lazy"/><figcaption>{ref.cap}{credit ? " · "+credit.author+" · "+credit.license : ""}</figcaption></figure>
      <p className="tour-credit">The matchday walk combines generated stadium scenes with a photographed adidas home shirt. The blocks use representative photographs from each stand. Camera moves created in ElevenLabs. Aerial film adapted from <a href={photoCredits.find(c=>c.id==="real-aerial")?.source} target="_blank" rel="noreferrer">Arne Müseler’s Old Trafford photograph</a> (<a href="https://www.arne-mueseler.com/" target="_blank" rel="noreferrer">arne-mueseler.com</a>), shared under <a href="https://creativecommons.org/licenses/by-sa/3.0/de/" target="_blank" rel="noreferrer">CC BY-SA 3.0 DE</a>.</p>
      {s && <p className="tour-credit">Stand photograph · <a href={seatPhotos[s.id].source} target="_blank" rel="noreferrer">{seatPhotos[s.id].author}</a> · <a href={seatPhotos[s.id].terms} target="_blank" rel="noreferrer">{seatPhotos[s.id].license}</a> · Cropped to fit the screen.</p>}
    </aside>, guide)}
  </>;
}
