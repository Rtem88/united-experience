"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import ArchivePrelude from "./ArchivePrelude";
import { A } from "@/data/content";
import { useAudio } from "./AudioController";
import { reducedMotion, stopLenis } from "@/lib/motion";

type Mode = "story" | "explore";
type Point = [number, number];

// Neighbouring fragments share vertices, so the assembled silhouette has no gaps.
const points: Point[][] = Array.from({ length: 5 }, (_, y) =>
  Array.from({ length: 5 }, (_, x) => [
    x * 25 + (x === 0 || x === 4 ? 0 : Math.sin(x * 5 + y * 8) * 8),
    y * 25 + (y === 0 || y === 4 ? 0 : Math.cos(x * 7 + y * 6) * 8),
  ])
);
const shards: CSSProperties[] = [];
for (let y = 0; y < 4; y++) {
  for (let x = 0; x < 4; x++) {
    const a = points[y][x], b = points[y][x + 1], c = points[y + 1][x], d = points[y + 1][x + 1];
    for (const corners of [[a,b,c], [b,d,c]]) {
      const n = shards.length;
      shards.push({
        clipPath: "polygon(" + corners.map(([px,py]) => px.toFixed(3) + "% " + py.toFixed(3) + "%").join(",") + ")",
        "--dx": ((x - 1.5) * 75 + Math.sin(n) * 22).toFixed(3) + "%",
        "--dy": ((y - 1.5) * 55 + Math.cos(n) * 22).toFixed(3) + "%",
        "--spin": (n * 19 % 91 - 45) + "deg",
        "--tint": (n * 13 % 22 - 11) + "deg",
        "--delay": (n * 17 % 180) + "ms",
      } as CSSProperties);
    }
  }
}

export function Entrance({ onEnter }: { onEnter: (mode: Mode) => void }) {
  const [phase, setPhase] = useState<"montage" | "arrive" | "release" | "done">("montage");
  const exitMode = useRef<Mode>("story");
  const { on, toggle } = useAudio();
  const background = useRef<HTMLElement[]>([]);
  const impact = useRef<HTMLAudioElement>(null);

  const unveil = useCallback(() => setPhase("arrive"), []);
  const enter = useCallback((mode: Mode) => {
    exitMode.current = mode;
    setPhase("release");
  }, []);
  useEffect(() => {
    document.body.classList.add("locked");
    background.current = [...document.querySelectorAll<HTMLElement>("main,.hud")].filter(el=>!el.inert);
    background.current.forEach(el=>{el.inert=true;});
    stopLenis(true);
    return () => {document.body.classList.remove("locked");background.current.forEach(el=>{el.inert=false;});stopLenis(false);};
  }, []);
  useEffect(() => {
    if (phase !== "arrive") return;
    const timer = window.setTimeout(() => enter("story"), reducedMotion() ? 600 : 1850);
    return () => clearTimeout(timer);
  }, [enter, phase]);
  useEffect(() => {
    if (phase !== "release") return;
    const timer = window.setTimeout(() => {
      document.body.classList.remove("locked");
      background.current.forEach(el=>{el.inert=false;});
      stopLenis(false);
      setPhase("done");
      onEnter(exitMode.current);
      requestAnimationFrame(() => window.dispatchEvent(new CustomEvent("united-enter",{detail:exitMode.current})));
    }, reducedMotion() ? 0 : 650);
    return () => clearTimeout(timer);
  }, [phase, onEnter]);

  if (phase === "done") return null;
  return <div className={"loader glass-intro " + phase} role="dialog" aria-modal="true" aria-label="The Red Devil Experience">
    {(phase === "montage" || phase === "arrive") && <ArchivePrelude finish={unveil} leaving={phase !== "montage"}/>}
    {phase !== "montage" && <>
    <div className="glass-backdrop" aria-hidden="true" />
    <div className="glass-symbol" role="img" aria-label="Manchester United red devil with trident">
      {shards.map((style, i) => <i key={i} style={style}><b /></i>)}
    </div>
    <div className="glass-caption">
      <h2 className="display">Red Devil Experience</h2>
      <div className="glass-actions">
        <button disabled={phase === "release"} onClick={() => enter("story")}>Enter the Theatre</button>
        <button disabled={phase === "release"} onClick={() => enter("explore")}>Explore the Club</button>
        <button aria-pressed={on} onClick={() => {
          if (!on) { const a = impact.current; if (a) { a.volume = .42; void a.play().catch(() => {}); } }
          else impact.current?.pause();
          toggle();
        }}>Sound {on ? "on" : "off"}</button>
      </div>
    </div>
    </>}
    <audio ref={impact} preload="none" src={A + "/audio/glass-contact.mp3"} />
  </div>;
}
