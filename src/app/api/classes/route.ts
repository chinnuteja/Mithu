import {join} from "node:path";
import {classRequest} from "@/lib/classes/contract";
import {openClasses} from "@/lib/classes/store";

export const runtime="nodejs";
const reply=(body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
let store:ReturnType<typeof openClasses>|undefined;

async function readBody(request:Request){
  const stream=request.body?.getReader();
  if(!stream)return;
  const decoder=new TextDecoder();
  let text="",length=0;
  try{
    while(true){
      const {done,value}=await stream.read();
      if(done)return JSON.parse(text+decoder.decode());
      length+=value.byteLength;
      if(length>16_384){await stream.cancel();return;}
      text+=decoder.decode(value,{stream:true});
    }
  }catch{return;}
}

export async function POST(request:Request) {
  const origin=request.headers.get("origin");
  if(request.headers.get("sec-fetch-site")==="cross-site"||origin&&URL.parse(origin)?.host!==(request.headers.get("host")||new URL(request.url).host))
    return reply({error:"origin"},403);
  const valid=classRequest.safeParse(await readBody(request));
  if(!valid.success)return reply({error:"Check the code and try again."},400);
  try{
    store??=openClasses(process.env.MITHU_CLASS_DB||join(process.cwd(),".data","classes.sqlite"));
    const cmd=valid.data;
    if(cmd.action==="create")return reply({access:store.create()});
    if(cmd.action==="join"){
      const membership=store.join(cmd.code,cmd.notebook);
      return membership?reply({membership}):reply({error:"That class code was not found."},404);
    }
    if(cmd.action==="sync")return store.sync(cmd.membership,cmd.visits)?reply({ok:true}):reply({error:"Class connection expired."},403);
    if(cmd.action==="leave")return store.leave(cmd.membership)?reply({ok:true}):reply({error:"This device cannot disconnect this notebook."},403);
    if(cmd.action==="remove")return store.remove(cmd.access,cmd.pupil)?reply({ok:true}):reply({error:"This device cannot change this class."},403);
    const roster=store.roster(cmd.access);
    return roster?reply({roster}):reply({error:"This device cannot open that class."},403);
  }catch{return reply({error:"The class register is unavailable. Try again later."},503);}
}
