"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { journey, night1999 } from "@/data/content";
import { jumpToPosition, setupMotion } from "@/lib/motion";

const holdTime = 4900;
const pageTop = (el:Element) => el.getBoundingClientRect().top + window.scrollY;

function sceneStops() {
  const height = innerHeight;
  const end = document.documentElement.scrollHeight - height;
  const beat = document.querySelector(".route-beat")?.getBoundingClientRect().height ?? height;
  const stops = journey.map((_, i) => beat * i);
  const panels = (top:number, bottom:number, stride=height*.89) => {
    const span=Math.max(0,bottom-top);
    const count=Math.ceil(span/stride);
    stops.push(top);
    for(let n=1;n<=count;n++) stops.push(top+span*n/count);
  };
  const triggers=setupMotion().ScrollTrigger.getAll();
  for(const el of document.querySelectorAll<HTMLElement>(".ground-guide, main > section")) {
    const top=pageTop(el), bottom=top+el.offsetHeight;
    const pin=el.querySelector(".pin");
    const range=pin && triggers.find(t=>t.pin===pin);
    if(el.id==="history"){
      stops.push(top);
      el.querySelectorAll(".tl-item").forEach(row=>panels(pageTop(row),pageTop(row)+row.getBoundingClientRect().height-height));
    }else if(el.id==="legends" && range){
      panels(range.start,range.end,innerWidth*.8);
      const seven=el.querySelector(".seven");
      if(seven)panels(pageTop(seven),bottom-height);
    }else if(el.id==="night1999" && range){
      const span=range.end-range.start;
      night1999.forEach((_,i)=>stops.push(range.start+span*.8*(i+.1)/night1999.length));
      stops.push(range.start+span*.96);
    }else{
      panels(top,bottom-height);
    }
  }
  stops.push(end);
  return stops.map(y => Math.max(0, Math.min(end,y))).sort((a,b) => a-b)
    .filter((y,i,all) => !i || y-all[i-1]>2);
}

function localScroller(target:EventTarget|null, delta:number) {
  for(let el=target instanceof HTMLElement ? target : null; el && el!==document.body && el!==document.documentElement; el=el.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight>el.clientHeight+2 &&
      (delta>0 ? el.scrollTop+el.clientHeight<el.scrollHeight-2 : el.scrollTop>2)) return true;
  }
  return false;
}

export default function StoryPlayback() {
  const [ready,setReady]=useState(false);
  const [playing,setPlaying]=useState(false);
  const actions=useRef<{step:(direction:number)=>void; toggle:()=>void} | null>(null);

  useEffect(()=>{
    let active=false, entered=false, busy=false, elapsed=0, timer=0, previous=performance.now();
    let wheelAt=0, wheelSum=0, wheelUsed=false, edgeAt=0;
    let touchX=0, touchY=0, touchLast=0, touchTaken=false, touchStarted=false;
    const root=document.documentElement;
    const media=matchMedia("(prefers-reduced-motion: reduce)");
    const {ScrollTrigger}=setupMotion();
    const resetClock=()=>{elapsed=0;previous=performance.now();};
    const set=(next:boolean)=>{active=next;setPlaying(next); resetClock();};
    const blocked=()=>!!document.querySelector('.menu.open,[role="dialog"]:not([inert])');

    const land=(y:number)=>{
      flushSync(()=>{
        jumpToPosition(y);
        ScrollTrigger.update();
        for(const trigger of ScrollTrigger.getAll()) trigger.getTween()?.progress(1);
        window.dispatchEvent(new Event("united-scene-cut"));
      });
    };
    const travel=async(y:number)=>{
      if(!entered || busy || Math.abs(y-scrollY)<2)return;
      busy=true;resetClock();
      root.dataset.travel=y<scrollY?"back":"forward";
      try {
        if(media.matches){land(y);return;}
        if(document.startViewTransition){
          const transition=document.startViewTransition(()=>{land(y);});
          await transition.finished;
        }else{
          const surface=document.querySelector<HTMLElement>("main")!;
          const mist=document.querySelector<HTMLElement>(".journey-atmosphere")!;
          surface.style.transformOrigin=`50% ${innerHeight*.46 + scrollY-pageTop(surface)}px`;
          const fog=mist.animate([{opacity:0},{opacity:.93,offset:.5},{opacity:0}],{duration:1000});
          const departing=surface.animate([{scale:1},{scale:1.85,filter:"blur(4px)"}],{duration:490,easing:"ease-in",fill:"forwards"});
          await departing.finished;
          land(y);departing.cancel();
          surface.style.transformOrigin=`50% ${innerHeight*.46 + scrollY-pageTop(surface)}px`;
          await Promise.all([fog.finished,surface.animate([{scale:1.09,opacity:.45},{scale:1,opacity:1}],{duration:510,easing:"ease-out"}).finished]);
          surface.style.removeProperty("transform-origin");
        }
      } finally {delete root.dataset.travel; busy=false;resetClock();}
    };
    const step=(direction:number)=>{
      if(!entered || busy || blocked())return;
      const stops=sceneStops();
      const next=direction>0 ? stops.find(p=>p>scrollY+8) : stops.reverse().find(p=>p<scrollY-8);
      if(next!==undefined)void travel(next);else if(direction>0)set(false);
    };
    actions.current={step,toggle:()=>{
      if(!active && scrollY+innerHeight>=document.documentElement.scrollHeight-3)void travel(0);
      set(!active);
    }};
    const tick=(now:number)=>{
      if(active && !busy && !document.hidden && !blocked()){
        elapsed+=Math.min(150,now-previous);
        if(elapsed>=holdTime)step(1);
      }
      previous=now;timer=requestAnimationFrame(tick);
    };
    const enter=(e:Event)=>{
      entered=true;root.classList.add("scene-story");setReady(true);
      set((e as CustomEvent).detail!=="explore" && !media.matches && !location.hash);
    };
    const navigate=(e:Event)=>{
      if(!entered || !Number.isFinite((e as CustomEvent<number>).detail))return;
      e.preventDefault();void travel((e as CustomEvent<number>).detail);
    };

    // The pinned poster rail consumes distance locally. Its boundary leads to a new scene.
    const slideRail=(delta:number)=>{
      const pin=document.querySelector(".legends .pin");
      const rail=ScrollTrigger.getAll().find(t=>t.pin===pin);
      if(!rail || scrollY<rail.start-1 || scrollY>rail.end+1)return false;
      const next=Math.max(rail.start,Math.min(rail.end,scrollY+delta));
      if(Math.abs(next-scrollY)<1)return false;
      jumpToPosition(next);edgeAt=performance.now();resetClock();return true;
    };
    const wheel=(e:WheelEvent)=>{
      if(!entered || e.ctrlKey || blocked() || localScroller(e.target,e.deltaY))return;
      const target=e.target as HTMLElement;
      if(Math.abs(e.deltaX)>Math.abs(e.deltaY) && target.closest(".lockers,.seat-grid"))return;
      const raw=Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX;
      if(!raw)return;
      e.preventDefault();e.stopImmediatePropagation();
      const now=performance.now();
      if(now-wheelAt>160){wheelUsed=false;wheelSum=0;}
      wheelAt=now;
      if(busy || wheelUsed)return;
      const distance=raw*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
      if(slideRail(distance))return;
      if(now-edgeAt<170)return;
      wheelSum+=distance;
      if(Math.abs(wheelSum)>=20){wheelUsed=true;step(Math.sign(wheelSum));}
    };
    const touchStart=(e:TouchEvent)=>{
      touchStarted=entered && !blocked() && e.touches.length===1 && !(e.target as HTMLElement).closest('input,textarea,select,.story-playback');
      if(!touchStarted)return;
      touchX=e.touches[0].clientX;touchY=touchLast=e.touches[0].clientY;touchTaken=false;
    };
    const touchMove=(e:TouchEvent)=>{
      if(!touchStarted || e.touches.length!==1 || blocked())return;
      const finger=e.touches[0], dy=touchY-finger.clientY, dx=touchX-finger.clientX;
      if(Math.abs(dx)>Math.abs(dy) || localScroller(e.target,dy))return;
      if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();
      const distance=touchLast-finger.clientY;touchLast=finger.clientY;
      if(busy || touchTaken)return;
      if(slideRail(distance))return;
      if(Math.abs(dy)>38 && performance.now()-edgeAt>170){touchTaken=true;step(Math.sign(dy));}
    };
    const key=(e:KeyboardEvent)=>{
      if(!entered || blocked() || e.altKey || e.metaKey || e.ctrlKey || (e.target as HTMLElement).closest("input,textarea,select,[contenteditable=true]"))return;
      if(e.key===" " && (e.target as HTMLElement).closest("button,a,summary"))return;
      const direction=["PageDown","ArrowDown"," "].includes(e.key)?1:["PageUp","ArrowUp"].includes(e.key)?-1:0;
      if(!direction && e.key!=="Home" && e.key!=="End")return;
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat){
        if(direction)step(e.shiftKey && e.key===" "?-1:direction);
        else void travel(e.key==="Home"?0:document.documentElement.scrollHeight-innerHeight);
      }
    };
    const interact=(e:Event)=>{
      if(entered && (e.target as HTMLElement).closest("main input,main summary,.locker,.sphere-canvas,.tour-bar button,.tour-pin,.seat-target,.tlist button,.menu .locs"))set(false);
    };
    const preference=()=>{if(media.matches)set(false);};
    window.addEventListener("united-enter",enter);
    window.addEventListener("united-navigate",navigate);
    window.addEventListener("wheel",wheel,{capture:true,passive:false});
    window.addEventListener("touchstart",touchStart,{capture:true,passive:true});
    window.addEventListener("touchmove",touchMove,{capture:true,passive:false});
    window.addEventListener("keydown",key,true);
    window.addEventListener("pointerdown",interact,true);
    media.addEventListener("change",preference);
    timer=requestAnimationFrame(tick);
    return ()=>{
      cancelAnimationFrame(timer);root.classList.remove("scene-story");
      window.removeEventListener("united-enter",enter);window.removeEventListener("united-navigate",navigate);
      window.removeEventListener("wheel",wheel,true);window.removeEventListener("touchstart",touchStart,true);
      window.removeEventListener("touchmove",touchMove,true);window.removeEventListener("keydown",key,true);
      window.removeEventListener("pointerdown",interact,true);media.removeEventListener("change",preference);
    };
  },[]);
  return ready ? <div className="story-playback pill" role="group" aria-label="Story playback">
    <button aria-label="Previous scene" onClick={()=>actions.current?.step(-1)}>‹</button>
    <button onClick={()=>actions.current?.toggle()} aria-label={playing?"Pause tour":"Play tour"}>{playing?"Ⅱ Pause":"▶ Play"}</button>
    <button aria-label="Next scene" onClick={()=>actions.current?.step(1)}>›</button>
  </div> : null;
}
