import { notFound } from "next/navigation";
import { Chikki, Mithu, Place, Tinku, castBounds, type Expression, type Look, type Mouth, type Pose } from "@/components/theatre/Cast";
import "./sheet.css";

export const dynamic = "force-dynamic";

const cast = ["mithu", "chikki", "tinku"] as const;
type Name = typeof cast[number];
const names = { mithu: "Mithu", chikki: "Chikki", tinku: "Tinku" };
const expressions = ["neutral", "happy", "proud", "confused", "surprised", "thinking"] as const;
const poses: { label: string; pose: Pose; mouth?: Mouth; expression?: Expression }[] = [
  { label: "Idle", pose: "idle" },
  { label: "Talking", pose: "idle", mouth: "open" },
  { label: "Pointing", pose: "point" },
  { label: "Bowing", pose: "bow" },
  { label: "Surprised jump", pose: "hop", expression: "surprised" },
  { label: "Thinking", pose: "thinking", expression: "thinking" },
];

function Puppet({ name, expression = "neutral", pose = "idle", mouth }: {
  name: Name; expression?: Expression; pose?: Pose; mouth?: Mouth;
}) {
  const look: Look = expression === "thinking" ? "up" : expression === "confused" ? "left" :
    expression === "proud" || pose === "point" ? "right" : "child";
  if (name === "tinku") return <Tinku look={look} expression={expression} pose={pose} beat={mouth?"bell":"none"}/>;
  const opening = mouth ?? (expression === "surprised" ? "round" : "closed");
  return name === "mithu" ? <Mithu look={look} pose={pose} expression={expression} mouth={opening}/> :
    <Chikki look={look} pose={pose} expression={expression} mouth={opening}/>;
}

function Tile({ name, expression, pose, mouth, shape, label }: {
  name: Name; expression?: Expression; pose?: Pose; mouth?: Mouth; shape?: boolean; label?: string;
}) {
  const [w,h] = castBounds[name];
  return <figure className={shape ? "shape" : undefined}>
    <svg viewBox={`-14 -16 ${w+28} ${h+31}`} aria-hidden="true">
      <Puppet name={name} expression={expression} pose={pose} mouth={mouth}/>
    </svg>
    {label && <figcaption>{name === "tinku" && label === "Talking" ? "Sound cue · silent" : label}</figcaption>}
  </figure>;
}

export default function CastPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <main className="cast-lab">
    <header><h1>Mithu’s Paper Theatre</h1><p>Cast construction and pose sheet</p></header>
    <div className="hero-sheet">
      {cast.map(name => <section key={name}><h2>{names[name]}</h2><Tile name={name}/></section>)}
    </div>
    <section className="stage-lineup"><h2>On the same stage</h2>
      <svg viewBox="0 0 360 166" role="img" aria-label="Mithu, Chikki and Tinku at their relative stage heights">
        <path d="M20 142H340" stroke="#BB9E75" strokeDasharray="3 4"/>
        <Place x={48} y={12} w={83} h={145} vw={120} vh={210}><Mithu/></Place>
        <Place x={163} y={74} w={68} h={68} vw={110} vh={110}><Chikki holding={5}/></Place>
        <Place x={265} y={91} w={43} h={52} vw={72} vh={88}><Tinku/></Place>
      </svg>
    </section>
    {cast.map(name => <section key={name} className="character-sheet">
      <h2>{names[name]}</h2>
      <div className="expression-row">{expressions.map(expression =>
        <Tile key={expression} name={name} label={expression} expression={expression}/>)}
        <Tile name={name} shape label="Silhouette"/>
      </div>
      <div className="expression-row">{poses.map(({ label, ...variant }) =>
        <Tile key={label} name={name} label={label} {...variant}/>)}
      </div>
    </section>)}
  </main>;
}
