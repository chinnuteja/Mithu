import {describe,expect,it} from "vitest";
import {turnCue,type MicState} from "./turnCue";

const mic=(status:MicState["status"],directions=true,thinking=false):MicState=>({status,directions,thinking});

describe("turnCue",()=>{
  it("hands the turn to the child with a touch alternative while the mic is off",()=>{
    expect(turnCue({mic:mic("off"),prop:"coin"})).toEqual({kind:"child",text:"Your turn!",detail:"Tap Talk or tap a coin"});
  });
  it("only invites speech when the mic can truly hear directions",()=>{
    expect(turnCue({mic:mic("on"),prop:"coin",example:"Give …"}).text).toBe("Speak now!");
    expect(turnCue({mic:mic("on",false),prop:"coin",example:"Give …"})).toEqual({kind:"child",text:"Mic on",detail:"Tap a coin"});
    expect(turnCue({mic:mic("opening"),prop:"coin"}).text).toBe("Wait for the mic…");
  });
  it("never asks for speech while a recorded line plays or a turn is pending",()=>{
    expect(turnCue({mic:mic("on"),speaking:"Mithu",prop:"coin"})).toMatchObject({kind:"actor",text:"Mithu is talking"});
    expect(turnCue({mic:mic("on",true,true),prop:"coin"}).kind).toBe("thinking");
  });
  it("offers only touch when voice is unavailable",()=>{
    for(const s of ["unavailable","busy","denied","expired","network"] as const)
      expect(turnCue({mic:mic(s),prop:"spoon"}).text).toBe("Tap a spoon to play");
  });
  it("sends an ungraded explanation to a person beside the child",()=>{
    expect(turnCue({mic:mic("off"),ungradedTeach:true,prop:"coin"})).toEqual({kind:"talk",text:"Mic off",detail:"Tell someone beside you"});
  });
  it("models a sentence shape, never a number",()=>{
    const view=turnCue({mic:mic("on"),prop:"coin",example:"Give …"});
    expect(view.detail).toBe("Try “Give …”");expect(view.detail).not.toMatch(/\d/);
  });
});
