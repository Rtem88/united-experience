"use client";
import { useEffect } from "react";

const cards = ".locker,.legend.poster,.seven-row article,.tl-photo,.goal-card,.real-view,.tlist li,.tdetail .view,.tour-map";
const numbers = ".tl-item .y,.tlist .c,.tdetail .big,.yrs,.poster-yrs,.scoreboard,.board strong,.route-controls nav button";
const headings = "h1,h2,h3,h4,.sphere .center .display";
const type = "p,figcaption,dt,dd,.seven-name,.tlist .nm,.kicker,.facts li,.poster-band .display,.finale-actions button,.score,.tour-bar strong";
const selectable = [cards,numbers,type].join(",");

export default function ChapterMotion() {
  useEffect(()=>{
    const main=document.querySelector("main");
    if(!main || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen=new WeakSet<Element>();
    const waiting=new Set<Element>();
    const animations=new Set<Animation>();
    let started=false;
    const play=(el:Element,delay:number)=>{
      const card=el.matches(cards), num=el.matches(numbers), memorial=el.closest(".memorial,.history");
      const frames = memorial ? [{opacity:0},{opacity:1}] : [
        {opacity:0,translate:card?"0 32px":num?"0 .52em":"0 .32em",scale:card?".964":"1",filter:card?"none":"blur(3px)"},
        {opacity:1,translate:"0 0",scale:"1",filter:"none"}
      ];
      const anim=el.animate(frames,{duration:card?900:680,delay,fill:"backwards",easing:"cubic-bezier(.18,.74,.2,1)"});
      animations.add(anim);anim.onfinish=()=>animations.delete(anim);
    };
    const revealHeadings=()=>{
      if(!started)return;
      main.querySelectorAll<HTMLElement>(headings).forEach(el=>{
        if(el.closest("[inert],[hidden]"))return;
        const r=el.getBoundingClientRect();
        if(!r.width || r.top>=innerHeight || r.bottom<=0 || r.left>=innerWidth || r.right<=0)return;
        const animation=el.animate([
          {clipPath:"inset(0 0 100% 0)",translate:"0 .22em",opacity:.15},
          {clipPath:"inset(-6% -2% -10% -2%)",translate:"0 0",opacity:1}
        ],{duration:680,easing:"cubic-bezier(.17,.74,.23,1)"});
        animations.add(animation);animation.onfinish=()=>animations.delete(animation);
      });
    };
    const observer=new IntersectionObserver(entries=>{
      if(document.documentElement.dataset.travel)return;
      const entering=entries.filter(e=>e.isIntersecting && !e.target.closest("[inert],[hidden],[aria-hidden=true]"));
      entering.sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top || a.boundingClientRect.left-b.boundingClientRect.left);
      entering.forEach(({target},i)=>{
        if(!started || seen.has(target))return;
        seen.add(target); waiting.delete(target); observer.unobserve(target);
        play(target,Math.min(i,7)*55);
      });
    },{threshold:.06});
    const watch=(el:Element)=>{
      if(seen.has(el) || el.closest(".loader,.sr,[aria-hidden=true]:not(.route-shot)"))return;
      waiting.add(el);observer.observe(el);
    };
    const register=(el:Element)=>{
      if(el.matches(selectable))watch(el);el.querySelectorAll(selectable).forEach(watch);
    };
    const enter=()=>{
      started=true;
      waiting.forEach(el=>observer.unobserve(el));
      register(main);
      revealHeadings();
    };
    const arrived=()=>{
      revealHeadings();
      // Re-evaluate the incoming cards after the departing snapshot has cleared.
      for(const el of waiting){observer.unobserve(el);observer.observe(el);}
    };
    const mutations=new MutationObserver(records=>{
      for(const r of records){
        if(r.type==="attributes" && r.target instanceof Element && !r.target.closest("[inert],[aria-hidden=true]")){
          r.target.querySelectorAll(selectable).forEach(el=>{if(waiting.has(el))observer.unobserve(el);watch(el);});
        }
        for(const node of r.addedNodes)if(node instanceof Element)register(node);
        if(r.type==="characterData" && r.target.parentElement?.matches(".big,.board strong,.tour-bar strong"))play(r.target.parentElement,0);
      }
    });
    register(main);
    if(!document.querySelector(".loader"))enter();
    window.addEventListener("united-enter",enter);
    window.addEventListener("united-scene-arrived",arrived);
    mutations.observe(main,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["inert","open","hidden"]});
    return ()=>{window.removeEventListener("united-scene-arrived",arrived);mutations.disconnect();observer.disconnect();animations.forEach(a=>a.cancel());window.removeEventListener("united-enter",enter);};
  },[]);
  return null;
}
