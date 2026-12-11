import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {createStage,type StageEndReason} from "./stageSession";

/** A stand-in for a live mic: tracks end only when the stage cleanup stops them. */
function fakeMic(stage:ReturnType<typeof createStage>){
  const track={readyState:"live" as "live"|"ended",stop(){this.readyState="ended";}};
  stage.onEnd(()=>track.stop());
  return track;
}
function fakeClip(){
  const listeners=new Map<string,()=>void>();
  return {paused:false,src:"/theatre/five.mp3",onended:null as null|(()=>void),
    pause(){this.paused=true;},removeAttribute(){this.src="";},
    addEventListener(name:string,fn:()=>void){listeners.set(name,fn);},end(){listeners.get("ended")?.();}};
}

describe("stage cleanup",()=>{
  beforeEach(()=>vi.useFakeTimers());
  afterEach(()=>vi.useRealTimers());
  const exits:StageEndReason[]=["stop","spoken-stop","timer","bow","show-cards","navigate","hidden","unmount"];
  it.each(exits)("%s stops the mic, audio, pending requests and timers",async reason=>{
    const stage=createStage();
    const track=fakeMic(stage);
    const clip=fakeClip();stage.clip(clip as unknown as HTMLAudioElement);
    const timer=vi.fn();stage.later(timer,1000);
    let aborted=false;
    const reply=stage.request(signal=>new Promise<string>(resolve=>{signal.addEventListener("abort",()=>{aborted=true;});setTimeout(()=>resolve("give five"),5000);}));
    stage.endStage(reason);
    expect(track.readyState).toBe("ended");
    expect(clip.paused).toBe(true);expect(clip.src).toBe("");
    expect(aborted).toBe(true);
    vi.advanceTimersByTime(6000);
    expect(timer).not.toHaveBeenCalled();
    // The fake server ignored the abort and answered late: the answer is dropped.
    expect(await reply).toEqual({ok:false,stale:true});
    expect(stage.pending).toBe(0);expect(stage.lastReason).toBe(reason);
  });
  it("delivers replies and timers while the stage is still open",async()=>{
    const stage=createStage();
    const timer=vi.fn();stage.later(timer,100);vi.advanceTimersByTime(100);expect(timer).toHaveBeenCalledOnce();
    expect(await stage.request(async()=>"ok")).toEqual({ok:true,value:"ok"});
    expect(stage.pending).toBe(0);
  });
  it("keeps cleaning up when one cleanup throws",()=>{
    const stage=createStage();
    stage.onEnd(()=>{throw new Error("broken");});
    const track=fakeMic(stage);
    expect(()=>stage.endStage("stop")).not.toThrow();
    expect(track.readyState).toBe("ended");
  });
  it("a token from an ended stage never comes back to life",()=>{
    const stage=createStage();const token=stage.claim();
    stage.endStage("bow");fakeMic(stage);
    expect(token.live()).toBe(false);expect(stage.claim().live()).toBe(true);
  });
  it("tells each cleanup why the stage ended (the visit recorder uses this)",()=>{
    const stage=createStage();const seen:string[]=[];
    stage.onEnd(reason=>seen.push(reason));stage.endStage("navigate");
    stage.onEnd(reason=>seen.push(reason));stage.endStage("unmount");
    expect(seen).toEqual(["navigate","unmount"]);
  });
  it("a finished clip unregisters itself",()=>{
    const stage=createStage();const clip=fakeClip();stage.clip(clip as unknown as HTMLAudioElement);
    expect(stage.pending).toBe(1);clip.end();expect(stage.pending).toBe(0);
  });
  it("cancelled timers do not fire",()=>{
    const stage=createStage();const timer=vi.fn();const cancel=stage.later(timer,100);cancel();
    vi.advanceTimersByTime(200);expect(timer).not.toHaveBeenCalled();expect(stage.pending).toBe(0);
  });
});
