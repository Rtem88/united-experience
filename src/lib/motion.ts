"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

let registered = false;
let lenis: Lenis | null = null;

export function setupMotion() {
  if (!registered) {
    gsap.registerPlugin(ScrollTrigger);
    registered = true;
  }
  return { gsap, ScrollTrigger };
}

export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function startLenis() {
  if (lenis || reducedMotion()) return lenis;
  setupMotion();
  lenis = new Lenis({ duration: 1.15, smoothWheel: true, allowNestedScroll: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis?.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export function jumpToPosition(top:number) {
  if(lenis) lenis.scrollTo(top,{immediate:true,force:true});
  else window.scrollTo({top,behavior:"instant"});
}
export function scrollToPosition(top: number, immediate = false) {
  if (!immediate && !window.dispatchEvent(new CustomEvent("united-navigate",{detail:top,cancelable:true})))return;
  if (lenis) lenis.scrollTo(top, { immediate: immediate || reducedMotion(), duration: 1.05 });
  else window.scrollTo({ top, behavior: immediate || reducedMotion() ? "instant" : "smooth" });
}

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  scrollToPosition(window.scrollY+el.getBoundingClientRect().top);
}

export function stopLenis(stop: boolean) {
  if (!lenis) return;
  if (stop) lenis.stop();
  else lenis.start();
}

/** Scrub a <video> to a 0..1 progress, used for generated camera-move clips. */
export function scrubVideo(v: HTMLVideoElement | null, p: number) {
  if (!v || !v.duration || Number.isNaN(v.duration)) return;
  const t = Math.min(v.duration - 0.05, Math.max(0, p * v.duration));
  if (Math.abs(v.currentTime - t) > 0.02) v.currentTime = t;
}
