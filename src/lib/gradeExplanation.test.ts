import {expect,it,vi} from "vitest";
import {gradeExplanation} from "./gradeExplanation.ts";
import {liveConfig} from "./live/config.ts";
import {combineExplanation} from "./explainRubric.ts";

const input={scene:"stall",idea:"exact-change",utterance:"I subtracted thirteen from twenty."} as const;
const signal=new AbortController().signal;
it("retries an invalid JSON response once and keeps only the rubric result",async()=>{
  const mock=vi.fn().mockResolvedValueOnce('{"firstPoint":"yes"}')
    .mockResolvedValueOnce(JSON.stringify({understandableAndOnTopic:true,firstPoint:true,secondPoint:false,misconception:null}));
  expect(await gradeExplanation(input,liveConfig(),signal,mock)).toEqual({label:"not yet",mask:1,misconception:null});
  expect(mock).toHaveBeenCalledTimes(2);
});
it("uses couldn't judge for repeated invalid JSON, silence and private input",async()=>{
  const mock=vi.fn().mockResolvedValue('{}');
  expect((await gradeExplanation(input,liveConfig(),signal,mock)).label).toBe("couldn't judge");
  expect((await gradeExplanation({...input,utterance:""},liveConfig(),signal,mock)).label).toBe("couldn't judge");
  expect((await gradeExplanation({...input,utterance:"my name is Sam"},liveConfig(),signal,mock)).label).toBe("couldn't judge");
  expect(mock).toHaveBeenCalledTimes(2);
});
it("allows one bounded follow-up to supply the other key point",()=>{
  expect(combineExplanation({label:"not yet",mask:1,misconception:null},{label:"not yet",mask:2,misconception:null}).label).toBe("said");
});
