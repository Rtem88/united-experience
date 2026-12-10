"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { journey } from "@/data/content";
import { reducedMotion, scrollToPosition, setupMotion } from "@/lib/motion";

function stopPositions() {
  const stops = [0];
  const height = innerHeight;
  const add = (n:number) => stops.push(Math.max(0, Math.min(document.documentElement.scrollHeight-height,n)));
  const beat = document.querySelector(".route-beat")?.getBoundingClientRect().height ?? height;
  journey.forEach((_,i)=>add(beat*i));
  const blocks = document.querySelectorAll<HTMLElement>(".ground-guide,main > section,.seven,.tl-item");
  for (const el of blocks) {
    const r = el.getBoundingClientRect(), top = scrollY+r.top;
    add(top);
    // Include intermediate panels of tall chapters and horizontally pinned galleries.
    if(el.id==="history") continue;
    const count = Math.ceil(r.height/height);
    for(let i=1;i<count;i++) add(top+i*(r.height-height)/Math.max(1,count-1));
  }
  add(document.documentElement.scrollHeight-height);
  return stops.sort((a,b)=>a-b).filter((v,i,all)=>!i || v-all[i-1]>2);
}

export default function StoryPlayback() {
  const [ready,setReady]=useState(false);
  const [playing,setPlaying]=useState(false);
  const controls=useRef<HTMLDivElement>(null);
  const actions=useRef<{step:(direction:number)=>void; toggle:()=>void} | null>(null);
  useEffect(()=>{
    let active=false, entered=false, busy=false, elapsed=0, timer=0, previous=performance.now();
    const media=matchMedia("(prefers-reduced-motion: reduce)");
    const set=(next:boolean)=>{active=next;setPlaying(next);elapsed=0;previous=performance.now();};
    const step=async(direction:number)=>{
      if(!entered || busy || document.querySelector('.menu.open,[role="dialog"]:not([inert])')) return;
      const stops=stopPositions(), from=window.scrollY;
      const beat=document.querySelector(".route-beat")?.getBoundingClientRect().height || 0;
      const visibleShot=[...document.querySelectorAll<HTMLElement>(".route-shot")].findIndex(el=>!el.inert);
      const nextShot=visibleShot+direction;
      const inWalk=beat>0 && from<=beat*(journey.length-1)+3 && visibleShot>=0 && nextShot>=0 && nextShot<journey.length;
      const to=inWalk ? beat*nextShot : direction>0 ? stops.find(p=>p>from+innerHeight*.14) : stops.slice().reverse().find(p=>p<from-innerHeight*.14);
      if(to===undefined){set(false);return;}
      busy=true;elapsed=0;
      const move=()=>{
        scrollToPosition(to,true);
        setupMotion().ScrollTrigger.update();
        flushSync(()=>window.dispatchEvent(new Event("united-scene-cut")));
      };
      try {
        if(document.startViewTransition && !reducedMotion()) {
          const transition=document.startViewTransition(move);
          await transition.finished;
        } else {
          await move();
          if(!reducedMotion())document.querySelector("main")?.animate([{opacity:.48},{opacity:1}],{duration:550,easing:"ease-out"});
        }
      } finally {busy=false;previous=performance.now();}
    };
    const toggle=()=>{
      if(!active && scrollY+innerHeight>=document.documentElement.scrollHeight-4)scrollToPosition(0,true);
      set(!active);
    };
    actions.current={step,toggle};
    const tick=(now:number)=>{
      const dt=Math.min(120,now-previous);previous=now;
      if(active && !busy && !document.hidden) {
        const beat=document.querySelector(".route-beat")?.getBoundingClientRect().height || 0;
        const pitch=beat*(journey.length-1);
        if(beat && scrollY<pitch-2) {
          // The camera stays pinned; only its film position advances.
          elapsed+=dt;
          const increment=beat*dt/4900;
          if(elapsed>800){
            const next=Math.min(pitch,scrollY+increment);
            scrollToPosition(next,true);
            if(next>=pitch-2)elapsed=0;
          }
        } else {
          elapsed+=dt;
          if(elapsed>=5900)void step(1);
        }
      }
      timer=requestAnimationFrame(tick);
    };
    const enter=(e:Event)=>{entered=true;setReady(true);set((e as CustomEvent).detail!=="explore" && !media.matches && !location.hash);};
    const pause=(e:Event)=>{
      if(!entered || controls.current?.contains(e.target as Node))return;
      set(false);
    };
    const visibility=()=>{previous=performance.now();};
    const preference=()=>{if(media.matches)set(false);};
    window.addEventListener("united-enter",enter);
    window.addEventListener("wheel",pause,{passive:true});
    window.addEventListener("pointerdown",pause,true);
    window.addEventListener("keydown",pause,true);
    document.addEventListener("visibilitychange",visibility);
    media.addEventListener("change",preference);
    timer=requestAnimationFrame(tick);
    return ()=>{cancelAnimationFrame(timer);window.removeEventListener("united-enter",enter);window.removeEventListener("wheel",pause);window.removeEventListener("pointerdown",pause,true);window.removeEventListener("keydown",pause,true);document.removeEventListener("visibilitychange",visibility);media.removeEventListener("change",preference);};
  },[]);
  return ready ? <div className="story-playback pill" ref={controls} role="group" aria-label="Story playback">
    <button aria-label="Previous scene" onClick={()=>actions.current?.step(-1)}>‹</button>
    <button onClick={()=>actions.current?.toggle()} aria-label={playing?"Pause tour":"Play tour"}>{playing?"Ⅱ Pause":"▶ Play"}</button>
    <button aria-label="Next scene" onClick={()=>actions.current?.step(1)}>›</button>
  </div> : null;
}
