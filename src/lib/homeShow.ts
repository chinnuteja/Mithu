import type {Stage} from "./stageSession.ts";

/** The family stage never claims a mic. All capture and work from the previous stage ends first. */
export function enterHomeShow(previous:Stage,show:()=>void){
  previous.endStage("home-show");
  show();
}
