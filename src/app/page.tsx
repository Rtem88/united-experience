"use client";
import { SectionReveal } from "@/components/SectionReveal";
import ChapterMotion from "@/components/ChapterMotion";
import { Entrance } from "@/components/Entrance";
import dynamic from "next/dynamic";
import { AudioController } from "@/components/AudioController";
import { Hud } from "@/components/Shell";
import { StadiumJourney } from "@/components/Story";
import { JerseyViewer, LegendGallery, HistoryTimeline, ImpossibleNight, TrophyMuseum, FanFinale } from "@/components/Archive";
import { scrollToId } from "@/lib/motion";

// three.js is only loaded when the page runs in the browser
const LegendSphere = dynamic(() => import("@/components/LegendSphere"), {
  ssr: false,
  loading: () => <section id="icons" className="sphere" style={{ minHeight: "100vh" }} />,
});

export default function Page() {
  return (
    <AudioController>
      <SectionReveal />
      <ChapterMotion />
      <Entrance onEnter={(mode) => mode === "explore" ? setTimeout(() => scrollToId("explore"), 100) : window.location.hash && document.getElementById(window.location.hash.slice(1)) ? scrollToId(window.location.hash.slice(1)) : window.scrollTo({ top: 0, behavior: "instant" })} />
      <Hud />
      <div className="journey-atmosphere" aria-hidden="true" />
      <main>
        <StadiumJourney />
        <JerseyViewer />
        <LegendGallery />
        <LegendSphere />
        <HistoryTimeline />
        <ImpossibleNight />
        <TrophyMuseum />
        <FanFinale />
      </main>
    </AudioController>
  );
}
