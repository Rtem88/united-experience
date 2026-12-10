"use client";
import { Icon } from "./Icon";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { journey, night1999 } from "@/data/content";
import { jumpToPosition, setupMotion } from "@/lib/motion";

const holdTime = 4900;
const pageTop = (el:Element) => el.getBoundingClientRect().top + window.scrollY;

function sceneStops() {
  const last = document.documentElement.scrollHeight - innerHeight;
  const beat = document.querySelector(".route-beat")?.getBoundingClientRect().height ?? innerHeight;
  const stops = journey.map((_, i) => beat * i);
  const anchors = ".ground-guide,#dna,#legends,.seven,#icons,#history,#night1999,#trophies,#fans";
  for (const element of document.querySelectorAll(anchors)) {
    if (element.id === "night1999") {
      const pin = element.querySelector(".pin");
      const range = setupMotion().ScrollTrigger.getAll().find(trigger => trigger.pin === pin);
      if (range) {
        const span = range.end - range.start;
        night1999.forEach((_, i) => stops.push(range.start + span * .8 * (i+.1) / night1999.length));
        stops.push(range.start + span * .99);
        continue;
      }
    }
    stops.push(pageTop(element));
  }
  return stops.map(y => Math.max(0, Math.min(last, Math.round(y))));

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
    let stopIndex=0, resizeTimer=0;
    let wheelAt=0, wheelSum=0, wheelUsed=false;
    let touchX=0, touchY=0, touchTaken=false, touchStarted=false;
    const root=document.documentElement;
    const media=matchMedia("(prefers-reduced-motion: reduce)");
    const {ScrollTrigger}=setupMotion();
    const resetClock=()=>{elapsed=0;previous=performance.now();};
    const set=(next:boolean)=>{active=next;setPlaying(next); resetClock();};
    const blocked=()=>!!document.querySelector('.menu.open,[role="dialog"]:not([inert])');

    const history=document.getElementById("history")!;
    const atHistory=(y:number)=>Math.abs(y-pageTop(history))<3;
    const land=(y:number)=>{
      flushSync(()=>{
        jumpToPosition(y);
        ScrollTrigger.update();
        if(root.dataset.travel && !media.matches) root.dataset.arriving="";
        for(const trigger of ScrollTrigger.getAll()) {
          const scrub=trigger.getTween();
          if(scrub) scrub.progress(1);
        }
        window.dispatchEvent(new Event("united-scene-cut"));
      });
    };
    const travel=async(y:number)=>{
      if(!entered || busy || Math.abs(y-scrollY)<2)return;
      const stops=sceneStops();
      stopIndex=stops.reduce((nearest,stop,i)=>Math.abs(stop-y)<Math.abs(stops[nearest]-y)?i:nearest,0);
      busy=true;resetClock();
      if(atHistory(y) || atHistory(scrollY)){
        if(atHistory(y))history.scrollTop=y<scrollY ? history.scrollHeight : 0;
        land(y);busy=false;resetClock();
        window.dispatchEvent(new Event("united-scene-arrived"));
        return;
      }
      root.dataset.travel=y<scrollY?"back":"forward";
      try {
        if(media.matches){land(y);return;}
        if(document.startViewTransition){
          const transition=document.startViewTransition(()=>{land(y);});
          await transition.finished;
        }else{
          const plate = (document.elementFromPoint(innerWidth / 2,innerHeight / 2)?.closest(".route-stage,.pin,.tl-item,.seven,.ground-guide,main > section")) as HTMLElement | null;
          const mist = document.querySelector<HTMLElement>(".journey-atmosphere")!;
          const fog = mist.animate([{opacity:0},{opacity:.92,offset:.49},{opacity:0}],{duration:960});
          const out = plate?.animate([{scale:1,opacity:1},{scale:2.25,opacity:.12}],{duration:465,easing:"ease-in",fill:"forwards"});
          if (out) await out.finished;
          land(y);
          out?.cancel();
          await fog.finished;
        }
      } finally {delete root.dataset.travel;delete root.dataset.arriving; busy=false;resetClock();window.dispatchEvent(new Event("united-scene-arrived"));}
    };
    const step=(direction:number)=>{
      if(!entered || busy || blocked())return;
      if(atHistory(scrollY)){
        const end=history.scrollHeight-history.clientHeight;
        const to=Math.min(end,Math.max(0,history.scrollTop+direction*history.clientHeight*.78));
        if(Math.abs(to-history.scrollTop)>2){
          history.scrollTo({top:to,behavior:media.matches?"instant":"smooth"});resetClock();return;
        }
      }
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
      const stops=sceneStops();
      stopIndex=stops.reduce((nearest,stop,i)=>Math.abs(stop-scrollY)<Math.abs(stops[nearest]-scrollY)?i:nearest,0);
      entered=true;root.classList.add("scene-story");setReady(true);
      set((e as CustomEvent).detail!=="explore" && !media.matches && !location.hash);
    };
    const resize=()=>{
      clearTimeout(resizeTimer);
      resizeTimer=window.setTimeout(()=>{
        if(!entered)return;
        if(busy){resize();return;}
        ScrollTrigger.refresh();
        const destination=sceneStops()[stopIndex];
        if(destination!==undefined && Math.abs(destination-scrollY)>2)land(destination);
      },180);
    };
    const navigate=(e:Event)=>{
      if(!entered || !Number.isFinite((e as CustomEvent<number>).detail))return;
      e.preventDefault();void travel((e as CustomEvent<number>).detail);
    };

    const wheel=(e:WheelEvent)=>{
      if(!entered || e.ctrlKey || blocked())return;
      const target=e.target as HTMLElement;
      const rail=target.closest<HTMLElement>(".legend-track,.lockers,.seven-row");
      if(rail && rail.scrollWidth>rail.clientWidth+2 && Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
      if(localScroller(e.target,e.deltaY)){set(false);return;}
      if(Math.abs(e.deltaX)>Math.abs(e.deltaY) && target.closest(".lockers,.seat-grid"))return;
      const raw=Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX;
      if(!raw)return;
      e.preventDefault();e.stopImmediatePropagation();
      const now=performance.now();
      if(now-wheelAt>160){wheelUsed=false;wheelSum=0;}
      wheelAt=now;
      if(busy || wheelUsed)return;
      const distance=raw*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
      if(rail && rail.classList.contains("legend-track")){
        const remaining=distance>0 ? rail.scrollWidth-rail.clientWidth-rail.scrollLeft : rail.scrollLeft;
        if(remaining>2){rail.scrollLeft+=distance;set(false);return;}
      }
      wheelSum+=distance;
      if(Math.abs(wheelSum)>=20){wheelUsed=true;step(Math.sign(wheelSum));}
    };
    const touchStart=(e:TouchEvent)=>{
      touchStarted=entered && !blocked() && e.touches.length===1 && !(e.target as HTMLElement).closest('input,textarea,select,.story-playback');
      if(!touchStarted)return;
      touchX=e.touches[0].clientX;touchY=e.touches[0].clientY;touchTaken=false;
    };
    const touchMove=(e:TouchEvent)=>{
      if(!touchStarted || e.touches.length!==1 || blocked())return;
      const finger=e.touches[0], dy=touchY-finger.clientY, dx=touchX-finger.clientX;
      if(touchTaken){if(e.cancelable)e.preventDefault();return;}
      if(Math.abs(dx)>Math.abs(dy))return;
      if(localScroller(e.target,dy)){set(false);touchStarted=false;return;}
      if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();
      if(busy || touchTaken)return;
      if(Math.abs(dy)>38){touchTaken=true;step(Math.sign(dy));}
    };
    const touchEnd=()=>{touchStarted=false;};
    const key=(e:KeyboardEvent)=>{
      if(!entered || blocked() || e.altKey || e.metaKey || e.ctrlKey || (e.target as HTMLElement).closest("input,textarea,select,[contenteditable=true]"))return;
      if(e.key===" " && (e.target as HTMLElement).closest("button,a,summary"))return;
      const direction=["PageDown","ArrowDown"," "].includes(e.key)?1:["PageUp","ArrowUp"].includes(e.key)?-1:0;
      if(direction && localScroller(e.target,direction))return;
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
    window.addEventListener("resize",resize);
    window.addEventListener("united-enter",enter);
    window.addEventListener("united-navigate",navigate);
    window.addEventListener("wheel",wheel,{capture:true,passive:false});
    window.addEventListener("touchstart",touchStart,{capture:true,passive:true});
    window.addEventListener("touchmove",touchMove,{capture:true,passive:false});
    window.addEventListener("touchend",touchEnd,true);window.addEventListener("touchcancel",touchEnd,true);
    window.addEventListener("keydown",key,true);
    window.addEventListener("pointerdown",interact,true);
    media.addEventListener("change",preference);
    timer=requestAnimationFrame(tick);
    return ()=>{
      clearTimeout(resizeTimer);window.removeEventListener("resize",resize);
      cancelAnimationFrame(timer);root.classList.remove("scene-story");
      window.removeEventListener("united-enter",enter);window.removeEventListener("united-navigate",navigate);
      window.removeEventListener("wheel",wheel,true);window.removeEventListener("touchstart",touchStart,true);
      window.removeEventListener("touchmove",touchMove,true);window.removeEventListener("keydown",key,true);
      window.removeEventListener("touchend",touchEnd,true);window.removeEventListener("touchcancel",touchEnd,true);
      window.removeEventListener("pointerdown",interact,true);media.removeEventListener("change",preference);
    };
  },[]);
  return ready ? <div className="story-playback pill" role="group" aria-label="Story playback">
    <button aria-label="Previous scene" onClick={()=>actions.current?.step(-1)}><Icon name="prev"/></button>
    <button onClick={()=>actions.current?.toggle()} aria-label={playing?"Pause tour":"Play tour"}><Icon name={playing?"pause":"play"}/> {playing?"Pause":"Play"}</button>
    <button aria-label="Next scene" onClick={()=>actions.current?.step(1)}><Icon name="next"/></button>
  </div> : null;
}
