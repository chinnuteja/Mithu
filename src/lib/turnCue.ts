/** Child-facing turn cue: who acts now and how. Pure presentation; reads the real mic state, never drives it. */
export type MicStatus="off"|"opening"|"on"|"unavailable"|"busy"|"denied"|"expired"|"network";
export type MicState={status:MicStatus;thinking:boolean;directions:boolean};
export type TurnCueInput={
  mic:MicState;
  /** A recorded line is playing: the actor has the turn, not the child. */
  speaking?:string|null;
  /** The ungraded explanation turn: talk to a person, not the mic. */
  ungradedTeach?:boolean;
  /** The noun for the touch alternative, e.g. "coin", "spoon", "cup". */
  prop:string;
  /** A sentence shape (never an answer) to model when the mic can hear directions. */
  example?:string;
};
export type TurnCueView={kind:"actor"|"child"|"wait"|"thinking"|"talk";text:string;detail?:string};

export function turnCue({mic,speaking,ungradedTeach,prop,example}:TurnCueInput):TurnCueView{
  if(ungradedTeach)return {kind:"talk",text:"Mic off",detail:"Tell someone beside you"};
  if(mic.thinking)return {kind:"thinking",text:"Chikki is thinking…"};
  if(speaking)return {kind:"actor",text:`${speaking} is talking`,detail:"Listen"};
  switch(mic.status){
    case "off":return {kind:"child",text:"Your turn!",detail:`Tap Talk or tap a ${prop}`};
    case "opening":return {kind:"wait",text:"Wait for the mic…"};
    case "on":return mic.directions
      ?{kind:"child",text:"Speak now!",detail:example?`Try “${example}”`:undefined}
      :{kind:"child",text:"Mic on",detail:`Tap a ${prop}`};
    default:return {kind:"child",text:`Tap a ${prop} to play`};
  }
}
