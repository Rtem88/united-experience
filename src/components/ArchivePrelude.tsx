"use client";
import { Icon } from "./Icon";
import { useEffect, useRef } from "react";
import { A } from "@/data/content";
import { reducedMotion } from "@/lib/motion";

const plates = [
  ["stadium/real-aerial","Old Trafford"],["legends/seven-cantona","Eric Cantona"],
  ["history/fa-cup-1999","FA Cup · 1999"],["legends/matt-busby","Sir Matt Busby"],
  ["history/busby-babes-1957","The Busby Babes"],["history/1999-final","Barcelona · 1999"],
  ["legends/seven-beckham","David Beckham"],["history/museum","The trophy room"],
  ["stadium/real-east-stand","East Stand"],["legends/alex-ferguson","Sir Alex Ferguson"],
  ["legends/seven-best","Wembley · 1968"],["history/moscow-double","Moscow · 2008"],
  ["legends/roy-keane","Roy Keane"],["history/newton-heath","Newton Heath"],
  ["legends/seven-ronaldo","Cristiano Ronaldo"],["history/first-premier","Champions · 1993"],
  ["stadium/real-inside-stretford","Stretford End"],["history/trinity","The United Trinity"],
  ["stadium/real-trinity", "United Trinity"],
  ["legends/wayne-rooney", "Wayne Rooney"],
  ["history/early-united", "United · 1905–06"],
  ["jerseys/1999-print", "The Treble shirt"],
  ["legends/peter-schmeichel", "Peter Schmeichel"],
  ["stadium/real-saf-stand", "North Stand"],
  ["legends/ryan-giggs", "Ryan Giggs"],
  ["history/munich-clock", "Munich memorial"],
  ["legends/bobby-charlton", "Sir Bobby Charlton"],
  ["jerseys/1968-print", "European Cup · 1968"],
  ["stadium/real-pitch-seats", "Pitch level"],
  ["legends/denis-law", "Denis Law"],
  ["history/team-1960", "United · 1960"],
  ["legends/paul-scholes", "Paul Scholes"],
  ["stadium/real-pitch-rooney", "Matchday"],
  ["jerseys/2004-print", "The captain’s shirt"],
  ["legends/duncan-edwards", "Duncan Edwards"],
  ["history/fergie-statue", "Sir Alex Ferguson statue"],
  ["legends/rio-ferdinand", "Rio Ferdinand"],
  ["legends/gary-neville", "Gary Neville"],
  ["stadium/home-dressing", "Home dressing room"],
  ["jerseys/2008-print", "Moscow · 2008"],
  ["legends/ole-gunnar-solskjaer", "Ole Gunnar Solskjær"],
  ["legends/andy-cole", "Andy Cole"],
  ["legends/dwight-yorke", "Dwight Yorke"],
  ["stadium/05-tunnel", "Players’ tunnel"],
  ["legends/bryan-robson", "Bryan Robson"],
  ["jerseys/1993-print", "Champions · 1993"],
  ["legends/edwin-van-der-sar", "Edwin van der Sar"],
  ["legends/park-ji-sung", "Park Ji-sung"],
  ["stadium/07-panorama", "Theatre of Dreams"],
  ["legends/nemanja-vidic", "Nemanja Vidić"],
  ["legends/patrice-evra", "Patrice Evra"],
  ["jerseys/2013-print", "Title number twenty"],
  ["legends/mark-hughes", "Mark Hughes"],
  ["legends/nobby-stiles", "Nobby Stiles"],
  ["legends/steve-bruce", "Steve Bruce"],
  ["legends/harry-gregg", "Harry Gregg"],
];
// Distribute neighbouring cards across the frame and offset their depth cycles.
const lanes = plates.map((_,i) => {
  const cell = (i * 23) % 56;
  return [((cell % 8) + .5) / 4 - 1, (Math.floor(cell / 8) + .5) / 3.5 - 1];
});
export default function ArchivePrelude({ finish, leaving }: { finish:()=>void; leaving:boolean }) {
  const gallery = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLElement|null)[]>([]);
  useEffect(()=>{
    if (leaving || !gallery.current) return;
    const reduce = reducedMotion();
    const el = gallery.current;
    let frame = 0, elapsed = 0, last = performance.now(), touch = 0, mx = 0, my = 0;
    const tick = (now:number) => {
      elapsed += document.hidden ? 0 : Math.min(80,now-last); last=now;
      const p = Math.min(1,elapsed/(reduce ? 650 : 5000));
      el.style.setProperty("--progress",String(p));
      cards.current.forEach((card,i)=>{
        if (!card) return;
        const lane = lanes[i];
        const depth = reduce ? .35 + (i*.618034 % .5) : (i*.381966 + p*1.18)%1;
        const spread = .46 + 1.04*depth;
        const x = lane[0]*innerWidth*.51*spread + mx*depth;
        const y = lane[1]*innerHeight*.62*spread + my*depth;
        card.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}px,0) scale(${.31+depth*1.36})`;
        card.style.opacity = String(Math.min(1,depth*5,(1-depth)*10)*(.66+depth*.34));
        card.style.zIndex = String(Math.floor(depth*30));
      });
      if(p>=1) finish(); else frame=requestAnimationFrame(tick);
    };
    const wheel=(e:WheelEvent)=>{e.preventDefault();elapsed+=Math.min(360,Math.abs(e.deltaY)*2);};
    const start=(e:TouchEvent)=>{touch=e.touches[0].clientY;};
    const move=(e:TouchEvent)=>{if(e.cancelable)e.preventDefault();elapsed+=Math.abs(touch-e.touches[0].clientY)*5;touch=e.touches[0].clientY;};
    const pointer=(e:PointerEvent)=>{if(!reduce){mx=(e.clientX/innerWidth-.5)*20;my=(e.clientY/innerHeight-.5)*15;}};
    el.addEventListener("wheel",wheel,{passive:false});el.addEventListener("touchstart",start,{passive:true});
    el.addEventListener("touchmove",move,{passive:false});el.addEventListener("pointermove",pointer);
    frame=requestAnimationFrame(tick);
    return ()=>{cancelAnimationFrame(frame);el.removeEventListener("wheel",wheel);el.removeEventListener("touchstart",start);el.removeEventListener("touchmove",move);el.removeEventListener("pointermove",pointer);};
  },[finish,leaving]);
  return <div ref={gallery} className={"archive-prelude"+(leaving?" leave":"")} inert={leaving} aria-hidden={leaving}>
    <div className="prelude-field" aria-hidden="true">{plates.map(([asset,name],i)=><figure key={asset} ref={node=>{cards.current[i]=node;}}>
      <img src={A+"/prelude/"+asset.replace("/","-")+".webp"} alt="" decoding="async"/><figcaption>{name}</figcaption>
    </figure>)}</div>
    <p className="prelude-name display">United</p>
    <div className="prelude-foot"><span>Manchester United · Club archive</span><button onClick={finish}>Skip intro <Icon name="forward"/></button></div>
  </div>;
}
