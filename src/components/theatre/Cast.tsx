import { memo, type ReactNode } from "react";
import { CoinFace, ink } from "./paper";
import "./cast.css";

export type Look = "left" | "right" | "child" | "up" | "down";
export type Mouth = "closed" | "narrow" | "open" | "round";
export type Pose = "idle" | "lean" | "bow" | "hop" | "point" | "thinking";
export type Expression = "neutral" | "happy" | "proud" | "confused" | "surprised" | "thinking" | "sad" | "upset";

export const castBounds = { mithu: [120, 210], chikki: [110, 110], tinku: [72, 88] } as const;

const pivot = (x: number, y: number) => ({ transformOrigin: `${x}px ${y}px` });
const mirrorLook = (look: Look, flip: boolean): Look =>
  flip && look === "left" ? "right" : flip && look === "right" ? "left" : look;
const gaze: Record<Look, [number, number]> = {
  left: [-.29, .03], right: [.29, .03], child: [.04, .09], up: [.05, -.27], down: [.07, .27],
};

type CutShape = [edge: string, face: string, shade: string, light: string];
type Stock = [face: string, shade: string, light: string];
const leaf: Stock = ["#83B958", "#568A4F", "#A6CC70"];
const cheek: Stock = ["#9DC869", "#73A256", "#C5D994"];
const pine: Stock = ["#407D58", "#28594E", "#65A167"];
const cream: Stock = ["#FFF2D3", "#DCCEB0", "#FFFBEC"];
const walnut: Stock = ["#97889D", "#6F6079", "#BDADC0"];
const mouse: Stock = ["#B9A9BB", "#96849E", "#DCCCDD"];
const pink: Stock = ["#D89496", "#AA6774", "#F0B8B2"];
const copper: Stock = ["#CC5941", "#963F36", "#E88D6E"];
const bark: Stock = ["#88705A", "#634F46", "#AF9274"];
const tin: Stock = ["#A8B7AC", "#7B968A", "#DBDFCB"];
const oldPaper: Stock = ["#DFC386", "#B89B64", "#F4DEAC"];

/** The face inset is hand cut into the outline. Each stock has one shadow and one light. */
function Plate({ shape: [edge, face, shade, light], stock, part, className }: {
  shape: CutShape; stock: Stock; part?: string; className?: string;
}) {
  return <g data-part={part} className={className}>
    <path d={edge} fill={ink.pencil}/>
    <path d={face} fill={stock[0]}/>
    <path d={shade} fill={stock[1]}/>
    <path d={light} fill={stock[2]}/>
  </g>;
}

function Joint({ x, y, r }: { x: number; y: number; r: number }) {
  return <g data-part="split-pin" transform={`translate(${x} ${y})`}>
    <circle r={r + 1} fill={ink.pencil}/>
    <circle cy={-.3} r={r} fill={ink.brass}/>
    <path d={`M${-r*.42} ${r*.66} Q${r*.85} ${r*.46} ${r*.63} ${-r*.32} Q${r*1.16} ${r*.64} ${r*.1} ${r*.94}Z`} fill="#A77730"/>
    <circle cx={-r*.32} cy={-r*.4} r={r*.31} fill="#F7DE95"/>
    <path d={`M${-r*.3} ${r*.23} l${r*.82} ${-r*.24} l${r*.1} ${r*.25} l${-r*.82} ${r*.24}Z`} fill="#75552E"/>
  </g>;
}

function Ground({ cx, cy, rx, ry }: {cx: number; cy: number; rx: number; ry: number}) {
  return <g data-part="ground-shadow">
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={ink.pencil} opacity={.12}/>
    <ellipse cx={cx} cy={cy + .5} rx={rx*.76} ry={ry*.57} fill={ink.pencil} opacity={.17}/>
  </g>;
}

function Eye({ cx, cy, r, look, surface, dark = false }: {
  cx: number; cy: number; r: number; look: Look; surface: string; dark?: boolean;
}) {
  const [dx, dy] = gaze[look];
  return <g data-part="eye" transform={`translate(${cx} ${cy})`}>
    <circle cy={.6} r={r + .9} fill={ink.pencil}/>
    <circle r={r} fill={dark ? "#675466" : "#FFFCED"}/>
    <g className="pupil" style={{ transform: `translate(${dx*r}px,${dy*r}px)` }}>
      <circle r={r*(dark ? .68 : .51)} fill="#2F2B31"/>
      <circle cx={-r*.23} cy={-r*.25} r={r*.19} fill="#FFFCED"/>
    </g>
    <circle className="lid" r={r + 1.35} fill={surface} style={pivot(0, -r)}/>
  </g>;
}

/** The same two feathers go under the book, through the curtain and onto the puppet. */
export function MithuTail() {
  return <g data-part="tail">
    <Plate stock={pine} shape={[
      "M7 0C4 21-5 46-25 81Q-30 87-37 85C-30 66-23 46-17 20Q-13 3 7 0Z",
      "M4 2C1 24-10 51-28 80Q-31 84-35 84C-28 65-21 43-16 20Q-12 6 4 2Z",
      "M4 2C1 26-11 55-29 81Q-32 84-35 84C-18 55-10 29-7 8Z",
      "M-15 21Q-13 12-8 9C-12 31-20 53-28 69C-22 49-19 36-15 21Z",
    ]}/>
    <Plate stock={leaf} shape={[
      "M12 2C13 26 8 56-2 74Q-7 83-12 78C-9 65-11 64-10 48Q-8 12 12 2Z",
      "M11 4C11 32 6 58-5 76Q-8 79-10 77C-6 64-9 64-8 47Q-6 16 11 4Z",
      "M11 4C10 36 6 61-5 76Q-8 79-10 77C-3 57 1 37 2 11Z",
      "M-7 45Q-6 22 0 16Q-2 38-7 56Z",
    ]}/>
  </g>;
}

const foot: CutShape = [
  "M2-19Q7-22 12-18L13-6C18-9 26-5 26 0Q25 5 18 4Q16 10 10 5Q5 10 1 4Q-4 1 0-5Z",
  "M3-18Q7-20 10-18L11-4C19-7 24-4 25 0Q24 3 17 2Q15 7 10 3Q5 7 2 3Q-2 0 1-4Z",
  "M10-18L11-4C19-7 24-4 25 0Q24 3 17 2Q15 7 10 3Q6 6 3 3Q10-1 7-19Z",
  "M4-16Q6-18 7-17L7-7L4-5Z",
];

const brows: Record<Expression, [number, number, number]> = {
  neutral: [0, 0, 0], happy: [-1, -1, -7], proud: [0, -2, -15],
  confused: [0, 2, 15], surprised: [0, -5, -8], thinking: [-1, 2, -11],
  sad: [0, 2, 20], upset: [0, 3, 10],
};

/** 120 × 210. An oval crown, bean chest, and a hooked beak joined at the cheek. */
export const Mithu = memo(function Mithu({
  look = "child", mouth = "closed", talking = false, moustache = false, flip = false,
  pose = "idle", expression = "neutral",
}: { look?: Look; mouth?: Mouth; talking?: boolean; moustache?: boolean; flip?: boolean; pose?: Pose; expression?: Expression }) {
  const [bx, by, angle] = brows[expression];
  const eyeSize = expression === "surprised" ? 1.05 : expression === "thinking" ? .9 : 1;
  const eye = mirrorLook(look, flip);
  return <g className={`cast mithu pose-${pose} mood-${expression} mouth-${mouth === "round" ? "open" : mouth}${talking ? " talking" : ""}`}>
    <Ground cx={56} cy={183} rx={43} ry={6}/>
    <g className="m-body puppet-body" data-part="body" style={pivot(57, 179)}>
      <g className="m-tail" transform="translate(53 111) rotate(10) scale(.88)"><MithuTail/></g>
      <g data-part="legs" className="m-legs" style={pivot(64, 140)}>
        <g transform="translate(49 172)"><Plate stock={bark} shape={foot}/></g>
        <g transform="translate(70 178) scale(1.06)"><Plate stock={bark} shape={foot}/></g>
      </g>
      <Plate part="torso" stock={leaf} shape={[
        "M40 66C56 57 83 59 88 83C100 108 92 140 73 156C57 170 32 162 26 142C19 120 21 83 40 66Z",
        "M41 68C57 59 81 61 86 84C97 109 90 136 72 153C57 167 35 159 29 140C22 120 24 84 41 68Z",
        "M76 66Q84 73 86 84C97 109 90 136 72 153Q58 165 44 157C65 153 88 110 76 66Z",
        "M39 88C31 104 28 129 34 141C23 131 27 101 34 90Q37 85 39 88Z",
      ]}/>
      <Joint x={69} y={146} r={3.5}/>
      <g className="m-wing" data-part="wing" style={pivot(46, 107)}>
        <Plate className="m-wing-folded" stock={pine} shape={[
          "M41 99C27 100 23 123 29 138Q38 158 54 144C65 137 73 126 68 118Q61 107 41 99Z",
          "M41 101C29 102 26 123 32 136Q40 153 53 142C63 135 70 126 66 119Q58 108 41 101Z",
          "M29 120Q33 139 45 140Q57 138 66 121C68 127 61 137 53 142Q40 153 32 136Z",
          "M35 106Q44 102 54 113Q43 108 34 117Q32 115 35 106Z",
        ]}/>
        <Plate className="m-wing-extended" stock={pine} shape={[
          "M42 103C56 101 65 110 79 107Q91 104 100 95Q104 98 100 105Q106 103 111 100Q113 108 98 116Q102 118 105 113C104 123 90 128 76 126Q57 129 44 118Q37 112 42 103Z",
          "M43 104C57 103 65 112 79 109Q91 106 99 97Q102 99 97 108Q104 106 110 102Q110 109 95 117Q101 120 103 116C101 123 89 126 76 124Q59 127 45 116Q39 111 43 104Z",
          "M49 116C66 124 84 124 101 117Q98 126 76 124Q60 127 49 116Z",
          "M48 105Q56 104 66 111Q56 108 46 110Z",
        ]}/>
        <Joint x={46} y={107} r={4.5}/>
      </g>
      <g className="m-head" data-part="head" style={pivot(62, 82)}>
        <Plate stock={cheek} shape={[
          "M19 49C19 23 39 8 63 9C88 7 107 25 107 47C109 70 94 89 71 94C43 99 18 78 19 49Z",
          "M21 49C21 25 40 10 63 11C87 9 105 26 105 47C107 69 92 86 70 91C44 96 21 77 21 49Z",
          "M103 40C109 61 98 83 70 91C56 94 44 90 34 80C59 87 94 78 103 40Z",
          "M29 39C33 24 50 15 67 17C53 19 41 25 36 40Q31 46 29 39Z",
        ]}/>
        <g data-part="neck-ring">
          <path d="M27 69C40 82 65 88 89 78L86 85C62 95 39 86 30 77Z" fill="#DE8693"/>
          <path d="M30 76C46 86 69 91 87 83L82 90C64 97 43 93 33 82Z" fill={ink.pencil}/>
        </g>
        <g data-part="eyes">
          <Eye cx={86} cy={43} r={9.5*eyeSize} look={eye} surface={cheek[0]}/>
          <Eye cx={63} cy={45} r={14*eyeSize} look={eye} surface={cheek[0]}/>
        </g>
        <g data-part="eyebrows" className="m-brows" style={{ transform: `translate(${bx}px,${by}px) rotate(${angle}deg)`, ...pivot(68, 29) }}>
          <path d="M47 29Q55 20 73 25L74 29Q56 27 49 34Z M80 27Q87 21 95 26L95 29Q88 27 81 31Z" fill={ink.green}/>
        </g>
        <g data-part="beak" className="m-beak">
          <g data-part="jaw" className="m-jaw" style={pivot(84, 57)}>
            <Plate stock={["#AA493D", "#75362E", "#D0715C"]} shape={[
              "M82 54Q97 49 111 56C107 69 96 75 89 72Q82 69 82 54Z",
              "M84 55Q98 52 109 57C105 67 96 73 90 70Q84 67 84 55Z",
              "M108 57Q106 66 96 70L90 70Q99 67 103 57Z",
              "M85 56Q90 54 96 55L92 59L85 60Z",
            ]}/>
          </g>
          <Plate part="upper-beak" stock={copper} shape={[
            "M81 49C83 39 96 35 106 40C118 43 121 57 114 66Q111 69 106 67Q109 56 97 55Q88 63 81 59Z",
            "M82 49C85 41 96 37 105 42C116 45 119 56 113 64Q112 66 108 66Q111 54 97 53Q87 61 82 58Z",
            "M115 51Q119 58 113 64Q112 66 108 66Q111 54 97 53Q106 47 115 51Z",
            "M86 46Q95 39 103 43Q94 44 89 49Q86 52 86 46Z",
          ]}/>
          <ellipse cx={91} cy={47} rx={1.5} ry={1} fill="#783D31"/>
        </g>
        {moustache && <g data-part="moustache" transform="translate(0 2)">
          <path d="M75 63Q83 67 90 59Q95 55 99 60Q103 54 111 60Q116 65 119 61Q117 75 101 69Q92 74 84 69Q80 69 75 63Z" fill="#473631"/>
          <path d="M97 57Q100 56 103 58L102 64L98 64Z" fill="#E7CA88"/>
        </g>}
        {expression === "sad" && <g data-part="tears" className="m-tears" aria-hidden="true">
          <path className="tear" d="M58 58Q51 69 58 74Q65 69 58 58Z" fill="#8CC9EC" stroke="#3E6F8C" strokeWidth={1}/>
          <path className="tear late" d="M86 53Q81 62 86 66Q91 62 86 53Z" fill="#8CC9EC" stroke="#3E6F8C" strokeWidth={1}/>
          <path className="tear later" d="M64 60Q59 68 64 72Q69 68 64 60Z" fill="#B5DDF3" stroke="#3E6F8C" strokeWidth={.8}/>
        </g>}
      </g>
    </g>
  </g>;
});

const ear: CutShape = [
  "M-3 16C-17 14-22 4-18-6C-13-17 1-19 11-12C21-4 16 11 6 16Z",
  "M-3 14C-15 12-20 4-16-6C-12-15 1-17 10-10C19-3 14 10 5 14Z",
  "M11-9C20 2 11 15 2 14Q-9 14-14 7Q-4 13 5 8Q12 3 11-9Z",
  "M-14-6Q-9-16 2-14Q-5-12-10-5Q-14-1-14-6Z",
];
const paw: CutShape = [
  "M-13 2Q-12-7-4-8Q6-11 13-4Q17 1 12 6Q7 10 0 7Q-10 8-13 2Z",
  "M-12 2Q-11-6-4-7Q6-10 12-3Q15 1 11 5Q6 8 0 5Q-9 7-12 2Z",
  "M12-3Q15 1 11 5Q6 8 0 5Q-8 7-10 4Q4 3 12-3Z",
  "M-8-3Q-4-7 4-6Q0-3-7 0Z",
];
const apron: CutShape = [
  "M43 63Q58 68 74 62C80 73 80 90 76 99Q56 105 38 96C38 86 39 72 43 63Z",
  "M44 65Q59 70 73 64C78 74 78 90 74 98Q56 103 40 95C40 85 41 74 44 65Z",
  "M72 64Q77 75 74 98Q66 100 58 100Q72 88 67 67Z",
  "M44 67Q48 69 50 69L47 94L42 93Q42 80 44 67Z",
];

/** 110 × 110. Upright pear body, round ears and visible working paws. */
export const Chikki = memo(function Chikki({
  look = "child", mouth = "closed", talking = false, holding = null, flip = false,
  pose = "idle", ruler = true, expression = "neutral", reaching = false,
}: { look?: Look; mouth?: Mouth; talking?: boolean; holding?: 1|2|5|null; flip?: boolean; pose?: Pose;
  ruler?: boolean; expression?: Expression; reaching?: boolean }) {
  const eye = mirrorLook(look, flip);
  return <g className={`cast chikki pose-${pose} mood-${expression} mouth-${mouth === "narrow" ? "open" : mouth}${talking ? " talking" : ""}`}>
    <Ground cx={58} cy={104} rx={39} ry={5}/>
    <g className="c-body puppet-body" data-part="body" style={pivot(55, 101)}>
      <Plate part="tail" stock={pink} shape={[
        "M38 93C23 110 2 100 3 84C4 75 13 69 19 75Q20 79 16 79Q10 75 8 85C7 96 23 99 35 88Z",
        "M37 92C23 108 3 99 4 84C5 76 13 71 18 75Q19 78 16 78Q10 74 7 85C6 97 23 100 35 90Z",
        "M37 92C23 108 3 99 4 84C5 95 16 103 29 96Z",
        "M5 83Q7 75 13 75Q8 78 7 84Z",
      ]}/>
      <Plate part="torso" stock={walnut} shape={[
        "M55 47C40 51 30 68 28 85C26 102 43 107 60 106C79 107 90 96 87 81C84 62 73 48 55 47Z",
        "M55 49C42 52 32 69 30 85C28 99 44 105 60 104C77 105 88 96 85 81C82 63 72 50 55 49Z",
        "M69 53C83 63 88 82 84 94Q79 105 60 104Q75 92 70 77Z",
        "M32 85Q34 71 41 65Q36 79 38 91Q33 92 32 85Z",
      ]}/>
      <g data-part="feet"><g transform="translate(44 100)"><Plate stock={mouse} shape={paw}/></g>
        <g transform="translate(74 100) scale(.92 1)"><Plate stock={mouse} shape={paw}/></g></g>
      <g data-part="apron">
        <Plate stock={pine} shape={apron}/>
        <path d="M48 71q3-4 6 0q-3 4-6 0Zm12 0q3-4 6 0q-3 4-6 0Zm-15 7q3-4 6 0q-3 4-6 0Zm24 0q3-4 6 0q-3 4-6 0ZM45 88q3-4 6 0q-3 4-6 0Zm25 0q3-4 6 0q-3 4-6 0ZM49 95q3-4 6 0q-3 4-6 0Zm13 0q3-4 6 0q-3 4-6 0Z" fill="#D5B775"/>
        <path d="M53 83L70 82Q71 93 62 95Q54 96 53 83Z" fill="#346753"/>
        <g data-part="tools">
          <path d="M56 88L52 69L55 66L60 87Z" fill="#DAB064"/><path d="M52 69L52 65L55 66Z" fill={ink.pencil}/>
          {ruler&&<><path d="M62 88L65 69L70 70L67 89Z" fill="#EAD098"/>
            <path d="M65 72l3 .5m-3.5 3l2 .4m-2.5 3l3 .4m-3.5 3l2 .4" fill="none" stroke="#79583E" strokeWidth=".7"/></>}
        </g>
        <path d="M53 85Q61 88 70 85Q69 94 62 95Q55 96 53 85Z" fill="#5E9471"/>
      </g>
      <g className="c-head" data-part="head" style={pivot(58, 58)}>
        <g className="c-ear c-ear-left" data-part="ear-folded" style={pivot(43, 32)}>
          <g transform="translate(32 20) rotate(-18)"><Plate stock={mouse} shape={ear}/>
            <path d="M-11 1C-11-7 1-9 6-3Q8 3 3 10Q-7 11-11 1Z" fill={pink[0]}/>
            <path d="M-17-6Q-10-17 0-14Q7-14 10-9Q1-9-2 1Q-12 0-17-6Z" fill={mouse[2]}/>
            <path d="M-13-4Q-7-1-1-1Q-5 2-10 1Z" fill={mouse[1]}/>
          </g>
        </g>
        <g className="c-ear c-ear-right" data-part="ear" style={pivot(72, 26)}>
          <g transform="translate(74 18) rotate(17) scale(.87)"><Plate stock={mouse} shape={ear}/>
            <path d="M-11 1C-10-8 1-10 7-3Q11 3 3 10Q-8 11-11 1Z" fill={pink[0]}/>
            <path d="M7-3Q11 3 3 10Q-3 11-7 6Q3 9 7-3Z" fill={pink[1]}/>
            <path d="M-8-2Q-6-7 0-7Q-4-4-5 0Z" fill={pink[2]}/>
          </g>
        </g>
        <Plate stock={mouse} shape={[
          "M26 40C28 22 51 15 71 22C86 27 92 38 93 48C99 54 97 64 89 68C76 75 61 75 47 70C32 66 23 56 26 40Z",
          "M28 41C30 24 51 17 70 24C84 28 90 39 91 49C97 55 95 63 88 66C76 73 61 73 47 68C33 64 25 56 28 41Z",
          "M29 51C47 70 73 66 91 59Q94 57 95 56Q94 64 88 66C70 76 40 70 32 61Z",
          "M31 40C35 29 47 24 54 25Q40 29 38 41Q34 46 31 40Z",
        ]}/>
        <g data-part="cheeks">
          <path d="M47 55Q57 47 72 51Q82 47 94 53Q96 64 85 68Q67 73 52 66Q46 62 47 55Z" fill={cream[0]}/>
          <path d="M52 64Q74 71 92 58Q92 65 85 68Q67 73 52 66Z" fill={cream[1]}/>
          <path d="M51 57Q57 51 64 53Q54 56 53 59Z" fill={cream[2]}/>
        </g>
        <g className="c-whiskers" data-part="whiskers" fill="#605365">
          <path d="M57 57Q46 48 34 50Q47 52 56 59Z M55 60Q44 55 29 57Q46 58 55 62Z M56 62Q45 61 32 65Q47 63 57 64Z"/>
          <path d="M88 54Q96 46 106 47Q98 49 89 56Z M89 57Q98 52 109 54Q98 55 89 59Z M89 60Q100 58 108 63Q98 60 89 62Z"/>
        </g>
        <g data-part="eyes">
          <Eye cx={61} cy={43} r={9.6} look={eye} surface={mouse[0]} dark/>
          <Eye cx={82} cy={41} r={7.3} look={eye} surface={mouse[0]} dark/>
        </g>
        {expression === "upset"
          ? <path data-part="brows" className="c-brows upset" d="M52 28Q59 29 66 34L65 36Q58 32 53 31Z M74 35Q80 29 87 28L87 31Q81 32 75 37Z" fill="#69586E"/>
          : <path data-part="brows" className="c-brows" d="M52 32Q57 26 65 30L65 32Q58 30 53 34Z M75 31Q80 26 87 30L87 32Q80 30 76 33Z" fill="#69586E"/>}
        {expression === "upset" && <g data-part="huff" className="c-huff" aria-hidden="true" stroke="#B0412F" strokeWidth={2.4} strokeLinecap="round" fill="none">
          <path d="M92 18l8-7M97 27l11-3M88 12l2-10"/>
        </g>}
        <g data-part="mouth">
          <path className="mouth-pose m-closed" d="M68 62Q75 67 82 61Q79 70 73 67Q69 66 68 62Z" fill="#583845"/>
          <path className="mouth-pose m-smile" d="M66 60Q75 67 84 59Q81 70 74 69Q68 67 66 60Z" fill="#583845"/>
          <path className="mouth-pose m-open" d="M68 60Q75 63 82 60Q80 70 75 70Q70 70 68 60Z" fill="#583845"/>
          <ellipse className="mouth-pose m-round" cx={76} cy={65} rx={4} ry={4.4} fill="#583845"/>
          <path className="mouth-pose m-frown" d="M67 67Q75 59 83 67Q80 65 75 64Q70 65 67 67Z" fill="#583845"/>
        </g>
        <g data-part="nose"><path d="M81 50Q87 47 93 50Q94 54 87 57Q82 56 81 50Z" fill="#9B5969"/>
          <path d="M82 50Q87 48 91 50Q91 53 87 55Q83 54 82 50Z" fill={pink[0]}/>
          <path d="M83 50Q86 49 88 50Q86 52 83 51Z" fill={pink[2]}/></g>
      </g>
      <g className={`c-arms${reaching ? " reaching" : ""}`} data-part="arms" style={pivot(62, 75)}>
        <path d="M38 71Q51 66 62 83Q76 69 84 72Q92 75 86 88Q72 104 58 93Q39 96 38 76Z" fill={walnut[1]}/>
        <Joint x={43} y={74} r={2.8}/><Joint x={80} y={75} r={2.5}/>
        {holding&&<g data-part="held-coin" transform="translate(65 80) scale(.73)"><CoinFace value={holding}/></g>}
        <g data-part="paws"><g transform="translate(49 87) rotate(12)"><Plate stock={mouse} shape={paw}/></g>
          <g transform="translate(82 87) rotate(-10)"><Plate stock={mouse} shape={paw}/>
            <path d="M5 0Q6 2 5 4L6 4Q8 2 6 0Z M9-1Q10 1 9 3L10 3Q12 1 10-1Z" fill={walnut[1]}/></g></g>
      </g>
    </g>
  </g>;
});

export type TinkuBeat = "none" | "bell" | "thunder" | "tilt" | "bow";

/** 72 × 88. Tea tin with a permanent left dent. He acts through the lid, handle and eyes. */
export const Tinku = memo(function Tinku({
  beat = "none", look = "child", pose = "idle", expression = "neutral",
}: { beat?: TinkuBeat; look?: Look; pose?: Pose; expression?: Expression }) {
  const [dx, dy] = gaze[look];
  return <g className={`cast tinku pose-${pose} mood-${expression} beat-${beat}`}>
    <Ground cx={36} cy={83} rx={31} ry={4.6}/>
    <g className="t-body puppet-body" data-part="body" style={pivot(36, 79)}>
      <g className="t-handle" data-part="handle" style={pivot(35, 32)}>
        <Plate stock={pine} shape={[
          "M9 31C2 10 17 1 33 1C54 0 66 12 64 30L59 32C62 15 51 7 34 7C16 7 9 16 14 30Z",
          "M10 30C4 11 17 2 33 2C52 1 65 12 63 29L60 30C62 15 51 6 34 6C16 6 8 16 13 30Z",
          "M52 7Q66 17 63 29L60 30Q63 17 52 7Z",
          "M8 20Q8 6 28 3Q13 8 8 20Z",
        ]}/>
      </g>
      <Plate part="dent-and-drum" stock={tin} shape={[
        "M6 24C14 17 62 19 66 28L64 73C63 84 14 87 8 76L9 63Q17 56 8 49Z",
        "M8 25C16 19 60 21 64 28L62 73C60 81 15 84 10 75L11 63Q19 56 10 48Z",
        "M54 22Q62 24 64 28L62 73C59 81 40 82 32 81Q52 74 53 63Z",
        "M13 29Q17 24 21 26L17 47Q17 51 18 53L12 48Z",
      ]}/>
      <Joint x={10} y={33} r={2.5}/><Joint x={61} y={34} r={2.6}/>
      <Plate part="tea-paper" stock={oldPaper} shape={[
        "M16 39Q38 45 59 40L58 67Q37 75 15 68L17 62Q20 56 16 51Z",
        "M17 40Q38 46 58 41L57 66Q37 73 16 67L18 62Q21 56 17 51Z",
        "M51 43L58 41L57 66Q53 68 48 69Z",
        "M19 43Q23 45 29 46Q25 47 20 46Z",
      ]}/>
      <g data-part="leaf-mark" transform="translate(14 1)">
        <path d="M31 65Q30 58 40 55Q42 62 31 65Z" fill={ink.green}/>
        <path d="M32 63Q35 58 39 57Q37 61 32 63Z" fill="#92A77F"/>
      </g>
      <g data-part="eyes" className="t-eyes pupil" style={{ transform: `translate(${dx*5}px,${dy*4}px)`, ...pivot(38,52) }}>
        <circle cx={27} cy={51} r={2.5} fill={ink.pencil}/><circle cx={46} cy={51} r={2.5} fill={ink.pencil}/>
        <circle cx={26.4} cy={50.3} r={.65} fill="#FFF9DC"/><circle cx={45.4} cy={50.3} r={.65} fill="#FFF9DC"/>
        <path className="lid" d="M23 47H50V55H23Z" fill={oldPaper[0]} style={pivot(36, 47)}/>
      </g>
      <g className="t-lid" data-part="lid" style={pivot(11, 27)}>
        <g transform="rotate(-5 35 24)">
        <Plate stock={tin} shape={[
          "M3 25Q5 15 28 15C50 15 70 18 70 24Q70 33 42 33Q7 34 3 25Z",
          "M4 24Q8 17 28 17C50 17 68 19 68 24Q68 31 42 31Q9 32 4 24Z",
          "M5 24Q28 29 68 23Q69 30 42 31Q11 32 5 24Z",
          "M9 21Q22 16 42 19Q27 19 13 23Q10 24 9 21Z",
        ]}/>
        <path d="M26 16Q25 10 32 9Q38 10 37 16Z" fill={ink.pencil}/>
        <path d="M27 15Q27 11 32 10Q36 11 36 15Z" fill={ink.brass}/>
        <path d="M28 13Q30 10 33 11L31 13Z" fill="#F7DE95"/>
        </g>
      </g>
    </g>
  </g>;
});

/** Places a puppet on stage without changing its local drawing grid. */
export function Place({ x, y, w, h, vw, vh, flip = false, className, children }: {
  x: number; y: number; w: number; h: number; vw: number; vh: number;
  flip?: boolean; className?: string; children: ReactNode;
}) {
  return <g className={className} style={{ transform: `translate(${x}px,${y}px)` }}>
    <svg width={w} height={h} viewBox={`0 0 ${vw} ${vh}`} overflow="visible">
      {flip?<g transform={`translate(${vw} 0) scale(-1 1)`}>{children}</g>:children}
    </svg>
  </g>;
}
