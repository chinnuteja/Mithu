import {setTimeout as sleep} from "node:timers/promises";
import {ProviderError} from "./providers.ts";

export const GRADER_INTERVAL_MS=5_000;
const MAX_RETRIES=4;
const INITIAL_BACKOFF_MS=4_000;

export function retryAfterMs(header:string|null,now:number):number|undefined {
  if(!header?.trim())return;
  const value=header.trim();
  const delay=/^\d+(?:\.\d+)?$/.test(value)?Number(value)*1000:Date.parse(value)-now;
  if(Number.isFinite(delay))return Math.max(0,delay);
}

export function createGraderThrottle(intervalMs=GRADER_INTERVAL_MS, clock={
  now:Date.now,
  wait:async(ms:number,signal:AbortSignal)=>{await sleep(ms,undefined,{signal});},
}) {
  // Shared by all turns in this process using the same provider and model.
  const readyAt=new Map<string,number>();

  async function run<T>(providerAndModel:string,signal:AbortSignal,request:()=>Promise<T>,onRetry?:()=>void):Promise<T> {
    for(let retry=0;;retry++){
      for(;;){
        signal.throwIfAborted();
        const now=clock.now();
        const wait=(readyAt.get(providerAndModel)??now)-now;
        if(wait<=0){
          readyAt.set(providerAndModel,now+intervalMs);
          break;
        }
        await clock.wait(wait,signal);
      }

      try{return await request();}
      catch(error){
        if(!(error instanceof ProviderError)||error.status!==429)throw error;
        const now=clock.now();
        const wait=retryAfterMs(error.retryAfter,now)??INITIAL_BACKOFF_MS*2**Math.min(retry,MAX_RETRIES-1);
        readyAt.set(providerAndModel,Math.max(readyAt.get(providerAndModel)??now,now+wait));
        if(retry===MAX_RETRIES)throw error;
        onRetry?.();
      }
    }
  }
  return {run};
}

export type GraderThrottle=ReturnType<typeof createGraderThrottle>;
export const liveGraderThrottle=createGraderThrottle();
