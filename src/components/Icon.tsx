import { A } from "@/data/content";

type IconName = "prev" | "next" | "forward" | "external" | "close" | "add" | "play" | "pause" | "volume" | "mute" | "menu" | "location" | "dot";

// SVG paths exported from LaserProfi → Icons → Vuesax Linear.
export function Icon({name}: {name: IconName}) {
  return <svg className={"ui-icon icon-"+name} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <use href={A+"/brand/laserprofi-icons.svg#"+name}/>
  </svg>;
}
