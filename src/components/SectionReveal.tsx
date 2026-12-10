"use client";
import { useEffect } from "react";

/** Once a chapter enters the viewport, its dissolve completes even if the camera is stationary. */
export function SectionReveal() {
  useEffect(()=>{
    const main=document.querySelector("main");
    if(!main || matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const seen=new WeakSet<Element>();
    const observe=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        const el=entry.target;
        seen.add(el);observe.unobserve(el);
        if(document.documentElement.classList.contains("scene-story"))continue;
        el.animate([{opacity:0},{opacity:1}],{duration:820,easing:"cubic-bezier(.22,.72,.2,1)"});
      }
    });
    const scan=()=>main.querySelectorAll("main > section,.ground-guide > aside,.seven").forEach(el=>{if(!seen.has(el))observe.observe(el);});
    scan();
    const mutation=new MutationObserver(scan);mutation.observe(main,{childList:true,subtree:true});
    return ()=>{mutation.disconnect();observe.disconnect();};
  },[]);
  return null;
}
