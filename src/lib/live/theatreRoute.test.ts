import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {POST} from "@/app/api/theatre/route";
import {resetLiveMemory} from "./server";
import {encodeWav} from "./wav";

function call(form:Record<string,string|Blob>,ip="10.0.0.1"){
  const data=new FormData();for(const [k,v] of Object.entries(form))data.set(k,v);
  return POST(new Request("http://localhost:3000/api/theatre",{method:"POST",body:data,headers:{"x-forwarded-for":ip}}));
}
const speech=()=>new Blob([encodeWav([Float32Array.from({length:8000},(_,i)=>Math.sin(i/5)*0.3)],16000)],{type:"audio/wav"});

describe("theatre scene starts",()=>{
  beforeEach(()=>{resetLiveMemory();vi.stubEnv("MOCK_LIVE","1");vi.stubEnv("MAX_SESSIONS_PER_DAY","2");});
  afterEach(()=>{vi.unstubAllEnvs();resetLiveMemory();});
  it("counts each live scene start toward MAX_SESSIONS_PER_DAY",async()=>{
    const first=await call({action:"start",scene:"stall"},"10.0.0.1");
    const second=await call({action:"start",scene:"water"},"10.0.0.2");
    const third=await call({action:"start",scene:"stall"},"10.0.0.3");
    expect([first.status,second.status,third.status]).toEqual([200,200,429]);
    const {token}=await first.json() as {token:string};
    const turn=await call({scene:"stall",token,file:speech()});
    expect(turn.status).toBe(200);
    expect(await turn.json()).toEqual({cue:{action:"give",amount:5}});
  });
  it("refuses turns without a started scene",async()=>{
    expect((await call({scene:"stall",file:speech()})).status).toBe(410);
    expect((await call({scene:"stall",token:"made-up",file:speech()})).status).toBe(410);
    expect((await call({action:"start",scene:"home"})).status).toBe(400);
  });
});
