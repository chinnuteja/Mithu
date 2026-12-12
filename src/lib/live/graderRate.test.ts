import {expect,it,vi} from "vitest";
import {createGraderThrottle,retryAfterMs} from "./graderRate.ts";
import {ProviderError} from "./providers.ts";

const newSignal=()=>new AbortController().signal;
function testClock(){
  let now=0;
  const wait=vi.fn(async (ms:number)=>{now+=ms;});
  return {now:()=>now,wait};
}

it("honours Retry-After seconds and HTTP dates",async()=>{
  expect(retryAfterMs("4",0)).toBe(4_000);
  expect(retryAfterMs("Thu, 01 Jan 1970 00:00:09 GMT",1_000)).toBe(8_000);
  expect(retryAfterMs("junk",0)).toBeUndefined();
  const clock=testClock(),gate=createGraderThrottle(5_000,clock);
  const request=vi.fn().mockRejectedValueOnce(new ProviderError("gemini",429,"8")).mockResolvedValue("ok");
  expect(await gate.run("gemini:flash",newSignal(),request)).toBe("ok");
  expect(clock.wait.mock.calls.map(([ms])=>ms)).toEqual([8_000]);
});

it("spaces each model independently, including requests submitted after a success",async()=>{
  const clock=testClock(),gate=createGraderThrottle(5_000,clock);
  const send=()=>Promise.resolve(clock.now());
  expect(await gate.run("gemini:flash",newSignal(),send)).toBe(0);
  expect(await gate.run("openai:preview",newSignal(),send)).toBe(0);
  expect(await gate.run("gemini:flash",newSignal(),send)).toBe(5_000);
});

it("backs off from four seconds and makes at most four retries",async()=>{
  const clock=testClock(),gate=createGraderThrottle(0,clock);
  const error=new ProviderError("gemini",429);
  const request=vi.fn().mockRejectedValue(error),retry=vi.fn();
  await expect(gate.run("gemini",newSignal(),request,retry)).rejects.toBe(error);
  expect(request).toHaveBeenCalledTimes(5);
  expect(retry).toHaveBeenCalledTimes(4);
  expect(clock.wait.mock.calls.map(([ms])=>ms)).toEqual([4_000,8_000,16_000,32_000]);
});

it("ends a queued retry when the stage aborts and does not retry other statuses",async()=>{
  const controller=new AbortController();
  const wait=vi.fn(async (_ms:number,signal:AbortSignal)=>{controller.abort();signal.throwIfAborted();});
  const gate=createGraderThrottle(5_000,{now:()=>0,wait});
  const request=vi.fn().mockRejectedValue(new ProviderError("gemini",429));
  await expect(gate.run("gemini",controller.signal,request)).rejects.toHaveProperty("name","AbortError");
  expect(request).toHaveBeenCalledTimes(1);
  const refused=vi.fn().mockRejectedValue(new ProviderError("gemini",403));
  await expect(gate.run("other",newSignal(),refused)).rejects.toHaveProperty("status",403);
  expect(refused).toHaveBeenCalledTimes(1);
});
