import {expect,it,vi} from "vitest";
import {gradeExplanation} from "./gradeExplanation.ts";
import {liveConfig} from "./live/config.ts";
import {combineExplanation} from "./explainRubric.ts";
import {createGraderThrottle} from "./live/graderRate.ts";

const input={scene:"stall",idea:"exact-change",utterance:"I subtracted thirteen from twenty."} as const;
const signal=new AbortController().signal;
it("retries an invalid JSON response once and keeps only the rubric result",async()=>{
  const mock=vi.fn().mockResolvedValueOnce('{"firstPoint":"yes"}')
    .mockResolvedValueOnce(JSON.stringify({understandableAndOnTopic:true,firstPoint:true,secondPoint:false,misconception:null}));
  expect(await gradeExplanation(input,liveConfig(),signal,{generate:mock})).toEqual({label:"not yet",mask:1,misconception:null});
  expect(mock).toHaveBeenCalledTimes(2);
});
it("uses couldn't judge for repeated invalid JSON, silence and private input",async()=>{
  const mock=vi.fn().mockResolvedValue('{}');
  expect((await gradeExplanation(input,liveConfig(),signal,{generate:mock})).label).toBe("couldn't judge");
  expect((await gradeExplanation({...input,utterance:""},liveConfig(),signal,{generate:mock})).label).toBe("couldn't judge");
  expect((await gradeExplanation({...input,utterance:"my name is Sam"},liveConfig(),signal,{generate:mock})).label).toBe("couldn't judge");
  expect(mock).toHaveBeenCalledTimes(2);
});
it("grades a live-shaped response after an HTTP 429",async()=>{
  let now=0;
  const throttle=createGraderThrottle(5_000,{now:()=>now,wait:async ms=>{now+=ms;}});
  const response={understandableAndOnTopic:true,firstPoint:true,secondPoint:true,misconception:null};
  const mock=vi.fn().mockResolvedValueOnce(new Response(null,{status:429,headers:{"Retry-After":"6"}}))
    .mockResolvedValueOnce(Response.json({candidates:[{content:{parts:[{text:JSON.stringify(response)}]}}]}));
  vi.stubGlobal("fetch",mock);
  try{
    const onRetry=vi.fn(),onUnavailable=vi.fn();
    const config={...liveConfig(),provider:"gemini" as const,model:"fixture",llmKey:"fixture"};
    expect(await gradeExplanation(input,config,signal,{throttle,onRetry,onUnavailable})).toEqual({label:"said",mask:3,misconception:null});
    expect(now).toBe(6_000);
    expect(mock).toHaveBeenCalledTimes(2);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onUnavailable).not.toHaveBeenCalled();
  }finally{vi.unstubAllGlobals();}
});
it("allows one bounded follow-up to supply the other key point",()=>{
  expect(combineExplanation({label:"not yet",mask:1,misconception:null},{label:"not yet",mask:2,misconception:null}).label).toBe("said");
});
