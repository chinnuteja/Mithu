import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {POST} from "@/app/api/theatre/route";
import {handleTurn,resetLiveMemory} from "./server";
import {theatreCapabilities,liveConfig} from "./config";
import {encodeWav} from "./wav";

function call(form:Record<string,string|Blob>,signal?:AbortSignal){
  const data=new FormData();
  for(const [key,value] of Object.entries(form))data.set(key,value);
  return POST(new Request("http://localhost:3000/api/theatre",{method:"POST",body:data,signal,headers:{"x-forwarded-for":"event-wifi"}}));
}
async function start(){
  const response=await call({action:"start",scene:"stall"});
  expect(response.status).toBe(200);
  return (await response.json()).token as string;
}
const wav=()=>new Blob([encodeWav([Float32Array.from({length:8000},(_,i)=>Math.sin(i/5)*0.3)],16000)],{type:"audio/wav"});
const turn=(token:string,extra:Record<string,string>={},signal?:AbortSignal)=>call({token,scene:"stall",voiceProtocol:"4",file:wav(),...extra},signal);

beforeEach(()=>{
  for(const name of ["SARVAM_API_KEY","LLM_API_KEY","LLM_PROVIDER","MOCK_LIVE","MAX_SESSIONS_PER_DAY","MITHU_ENABLE_MODEL_ROUTING","MITHU_ENABLE_MODEL_GRADING","LLM_MODEL"])
    vi.stubEnv(name,undefined);
  resetLiveMemory();
});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();resetLiveMemory();});

it("starts keyless without a cloud connection and never enables production mock",async()=>{
  vi.stubEnv("NODE_ENV","production");
  vi.stubEnv("MOCK_LIVE","1");
  expect(theatreCapabilities(liveConfig())).toMatchObject({transcription:false,grading:false,mock:false});
  expect((await call({action:"start",scene:"stall"})).status).toBe(503);
});

it("runs STT only, blocks explanation uploads on the server, and refuses the obsolete live call",async()=>{
  vi.stubEnv("SARVAM_API_KEY","fixture");
  const fetcher=vi.fn(async()=>Response.json({transcript:"give her five"}));
  vi.stubGlobal("fetch",fetcher);
  const token=await start();
  expect(await (await turn(token)).json()).toMatchObject({cue:{action:"give",amount:5}});
  expect((await turn(token,{explain:"exact-change"})).status).toBe(409);
  expect((await handleTurn(new Request("http://localhost:3000/api/turn",{method:"POST"}))).status).toBe(503);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it("never uses the Gemini Developer API in theatre, even with feature flags",async()=>{
  vi.stubEnv("SARVAM_API_KEY","fixture");vi.stubEnv("LLM_API_KEY","fixture");vi.stubEnv("LLM_PROVIDER","gemini");
  vi.stubEnv("MITHU_ENABLE_MODEL_ROUTING","1");vi.stubEnv("MITHU_ENABLE_MODEL_GRADING","1");
  const fetcher=vi.fn(async()=>Response.json({transcript:"some gibberish"}));
  vi.stubGlobal("fetch",fetcher);
  const token=await start();
  expect((await turn(token)).status).toBe(200);
  expect((await turn(token,{explain:"exact-change"})).status).toBe(409);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it("exposes routing and grading as independently opted-in capabilities",()=>{
  vi.stubEnv("SARVAM_API_KEY","fixture");vi.stubEnv("LLM_API_KEY","fixture");vi.stubEnv("LLM_PROVIDER","openai");
  expect(theatreCapabilities(liveConfig())).toMatchObject({modelRouting:false,grading:false});
  vi.stubEnv("MITHU_ENABLE_MODEL_GRADING","1");
  expect(theatreCapabilities(liveConfig())).toMatchObject({modelRouting:false,grading:true});
});

it("admits sixty scene opens and 240 actions from one venue IP, while bounding abusive scenes",async()=>{
  vi.stubEnv("SARVAM_API_KEY","fixture");
  vi.stubGlobal("fetch",vi.fn(async()=>Response.json({transcript:"give five"})));
  const tokens=await Promise.all(Array.from({length:60},start));
  const results=await Promise.all(tokens.flatMap(token=>Array.from({length:4},()=>turn(token))));
  expect(results.every(response=>response.status===200)).toBe(true);
  const one=tokens[0];
  for(let i=0;i<20;i++)expect((await turn(one)).status).toBe(200);
  expect((await turn(one)).status).toBe(429);
  expect((await turn("bad-token")).status).toBe(410);
});

it("forwards an abort to speech processing and drops any late result",async()=>{
  vi.stubEnv("SARVAM_API_KEY","fixture");
  const ctrl=new AbortController();
  const token=await start();
  vi.stubGlobal("fetch",vi.fn(async(_url:string,init:RequestInit)=>{
    expect(init.signal?.aborted).toBe(false);
    ctrl.abort();
    expect(init.signal?.aborted).toBe(true);
    return Response.json({transcript:"give five"});
  }));
  expect((await turn(token,{},ctrl.signal)).status).toBe(410);
});

it("passes a temporary transcription rate limit through without relaying words",async()=>{
  vi.stubEnv("SARVAM_API_KEY","fixture");
  vi.stubGlobal("fetch",vi.fn(async()=>new Response(null,{status:429})));
  expect((await turn(await start())).status).toBe(429);
});

it("returns a grade from the configured test adapter only",async()=>{
  vi.stubEnv("SARVAM_API_KEY","fixture");vi.stubEnv("LLM_API_KEY","fixture");
  vi.stubEnv("LLM_PROVIDER","openai");vi.stubEnv("LLM_MODEL","test-success");
  vi.stubEnv("MITHU_ENABLE_MODEL_GRADING","1");
  const fetcher=vi.fn(async(url:string)=>url.includes("sarvam")?
    Response.json({transcript:"Keep thirteen and add seven to check the twenty"}):
    Response.json({output:[{content:[{type:"output_text",text:JSON.stringify({
      understandableAndOnTopic:true,firstPoint:true,secondPoint:true,misconception:null,
    })}]}]}));
  vi.stubGlobal("fetch",fetcher);
  expect(await (await turn(await start(),{explain:"exact-change"})).json())
    .toMatchObject({grade:{label:"said",mask:3}});
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it("bounds the model's queue and reply by an eight-second interactive budget",async()=>{
  vi.stubEnv("SARVAM_API_KEY","fixture");vi.stubEnv("LLM_API_KEY","fixture");
  vi.stubEnv("LLM_PROVIDER","openai");vi.stubEnv("LLM_MODEL","test-timeout");
  vi.stubEnv("MITHU_ENABLE_MODEL_GRADING","1");
  const fetcher=vi.fn(async(url:string,init:RequestInit)=>url.includes("sarvam")?
    Response.json({transcript:"Keep thirteen and add seven to check the twenty"}):
    new Promise<Response>((_,reject)=>{
      const signal=init.signal!;
      signal.addEventListener("abort",()=>reject(signal.reason),{once:true});
    }));
  vi.stubGlobal("fetch",fetcher);
  const token=await start(),began=performance.now();
  const result=await (await turn(token,{explain:"exact-change"})).json();
  const elapsed=performance.now()-began;
  expect(result).toMatchObject({grade:{label:"couldn't judge"}});
  expect(elapsed).toBeGreaterThan(7_500);
  expect(elapsed).toBeLessThan(9_500);
  expect(fetcher).toHaveBeenCalledTimes(2);
},12_000);
