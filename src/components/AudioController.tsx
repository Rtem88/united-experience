"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { A } from "@/data/content";

type Mood = "rain" | "dark" | "tunnel" | "crowd" | "archive" | "goal" | "trophy" | "fans";
const levels: Record<Mood, readonly [number, number, number, number, number, number]> = {
  // Rain, supporters, match theme, trophy theme, original terrace ambience, then the crowd low-pass frequency.
  rain: [.48,.035,.12,0,0,950], dark: [.03,.025,.53,0,0,450], tunnel: [.10,.23,.18,0,0,720],
  crowd: [0,.52,.20,0,0,8500], archive: [0,.018,.17,0,0,1350], goal: [0,.85,.48,0,0,12500],
  fans: [0,0,0,0,.70,1200],
  trophy: [0,.10,0,.62,0,4400],
};
const AudioCtx = createContext<{on:boolean; toggle:()=>void; setMood:(m:Mood)=>void}>({ on:false, toggle:()=>{}, setMood:()=>{} });
export const useAudio = () => useContext(AudioCtx);
const tracks = ["rain","supporters","match-score","trophy-theme","terrace-ambience"];
export function AudioController({children}:{children:React.ReactNode}) {
  const [on,setOn] = useState(false);
  const playing = useRef(false);
  const mood = useRef<Mood>("dark");
  const engine = useRef<{ ctx: AudioContext; gains: GainNode[]; filter:BiquadFilterNode; master:GainNode; audio:HTMLAudioElement[] } | null>(null);
  const mix = useCallback((next:Mood) => {
    mood.current=next;
    const n=engine.current;
    if (!n) return;
    n.gains.forEach((g,i)=>g.gain.setTargetAtTime(levels[next][i], n.ctx.currentTime, .42));
    n.filter.frequency.setTargetAtTime(levels[next][5], n.ctx.currentTime, .42);
  },[]);
  const setMood = useCallback((m:Mood)=>{if (m !== mood.current) mix(m);},[mix]);
  const toggle = useCallback(()=>{
    if (!engine.current) {
      const ctx=new AudioContext(), master=ctx.createGain(), filter=ctx.createBiquadFilter();
      filter.type="lowpass"; master.gain.value=0; master.connect(ctx.destination);
      const gains=tracks.map(()=>{
        const gain=ctx.createGain();
        gain.gain.value=0;
        return gain;
      });
      const audio=tracks.map((name,i)=>{
        const a=new Audio(A+"/audio/"+name+".mp3"); a.loop=true;
        const src=ctx.createMediaElementSource(a); src.connect(gains[i]);
        if(i===1) gains[i].connect(filter).connect(master); else gains[i].connect(master);
        return a;
      });
      engine.current={ctx,master,filter,gains,audio}; mix(mood.current);
    }
    const n=engine.current; playing.current=!playing.current;
    if(playing.current) {void n.ctx.resume(); n.audio.forEach(a=>void a.play().catch(()=>{}));}
    else n.audio.forEach(a=>a.pause());
    n.master.gain.setTargetAtTime(playing.current ? .72 : 0,n.ctx.currentTime,.12);
    setOn(playing.current);
  },[mix]);
  useEffect(()=>()=>{const n=engine.current;if(n){n.audio.forEach(a=>a.pause());void n.ctx.close();engine.current=null;}},[]);
  return <AudioCtx.Provider value={{on,toggle,setMood}}>{children}</AudioCtx.Provider>;
}
