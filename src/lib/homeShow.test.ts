import {expect,it,vi} from "vitest";
import {createStage} from "./stageSession.ts";
import {enterHomeShow} from "./homeShow.ts";

it("ends capture and outstanding requests before switching to the family stage",async()=>{
  const stage=createStage();
  const track={readyState:"live",stop(){this.readyState="ended";}};
  stage.onEnd(()=>track.stop());
  let settle:(value:number)=>void=()=>{};
  const waiting=stage.request(signal=>new Promise<number>(resolve=>{
    settle=resolve;
    signal.addEventListener("abort",()=>resolve(1),{once:true});
  }));
  const perform=vi.fn(()=>expect(track.readyState).toBe("ended"));
  enterHomeShow(stage,perform);
  settle(2);
  expect(await waiting).toEqual({ok:false,stale:true});
  expect(perform).toHaveBeenCalledTimes(1);
  expect(stage.pending).toBe(0);
});
