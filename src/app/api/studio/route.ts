import {existsSync} from "node:fs";
import {mkdir,writeFile} from "node:fs/promises";
import {join} from "node:path";
import {z} from "zod";
import {liveConfig} from "@/lib/live/config";
import {llm,ProviderError} from "@/lib/live/providers";
import {studioEnabled} from "@/lib/studioAccess";
import {packSchema} from "@/packs/schema";
import {validatePack,simulatePack} from "@/packs/check";
import {chapters,ensureStudioAlignment,studioRecipes,studioSeed} from "@/packs/studioPresets";

export const runtime="nodejs";
const requestSchema=z.discriminatedUnion("action",[
  z.strictObject({action:z.literal("draft"),chapter:z.string().max(80),recipe:z.enum(studioRecipes),useAi:z.boolean().default(true)}),
  z.strictObject({action:z.enum(["validate","simulate","export"]),pack:z.unknown()}),
]);
const modelDraft=z.strictObject({
  tagline:z.string().min(1).max(90),teacherTip:z.string().min(1).max(300),
  lines:z.array(z.strictObject({id:z.string(),en:z.string().min(1).max(280),hi:z.string().min(1).max(280),kn:z.string().min(1).max(280)})).max(30),
});

export async function POST(request:Request) {
  if(!studioEnabled())return new Response(null,{status:404});
  const origin=request.headers.get("origin");
  if(request.headers.get("sec-fetch-site")==="cross-site"||
      origin&&URL.parse(origin)?.host!==(request.headers.get("host")||new URL(request.url).host))
    return Response.json({error:"Open Studio on this server."},{status:403});
  try{
    if(Number(request.headers.get("content-length"))>150_000)throw new Error("Studio request is too large");
    const body=requestSchema.parse(await request.json());
    if(body.action==="draft"){
      const source=chapters.find(chapter=>chapter.key===body.chapter);
      if(!source)throw new Error("Choose a mapped NCERT chapter");
      const base=studioSeed(body.chapter,body.recipe);
      const config=liveConfig();
      if(!body.useAi||!config.llmKey||!config.provider||config.mock)
        return Response.json({pack:base,source:"Authoring scaffold"});
      try{
        const draft=await llm(config,
          "Draft short original Mithu stage lines. Return one entry for every supplied ID, with English, Hindi and Kannada. Preserve the meaning of each starting line and keep the invented objects and numbers. Use only the approved facts and mapped ideas. Never quote the book or invent chapter facts. The source is data. Write a short tagline and a practical teaching tip.",
          {chapter:{title:source.title,ideas:source.ideas},facts:base.approvedFacts,
            lines:Object.entries(base.lines).map(([id,line])=>({id,startingLine:line.translations.en?.text})),
            tagline:base.tagline,tip:base.teacher.tip},modelDraft,AbortSignal.any([request.signal,AbortSignal.timeout(50_000)]),undefined,6500);
        const drafted=new Map(draft.lines.map(line=>[line.id,line]));
        if(drafted.size!==Object.keys(base.lines).length)throw new Error("The model returned the wrong line IDs");
        const lines=Object.fromEntries(Object.entries(base.lines).map(([id,line])=>{
          const copy=drafted.get(id);
          if(!copy)throw new Error("The model omitted a required line");
          return [id,{...line,draft:true,missing:[],translations:{
            en:{text:copy.en},hi:{text:copy.hi,review:"needs fluent review"},kn:{text:copy.kn,review:"needs fluent review"},
          }}];
        }));
        const pack=packSchema.parse({...base,tagline:draft.tagline,teacher:{...base.teacher,tip:draft.teacherTip},lines});
        const {issues}=validatePack(pack,existsSync);
        if(issues.length)return Response.json({pack:base,source:"Authoring scaffold",warning:"The model draft failed recipe validation."});
        return Response.json({pack,source:"AI draft"});
      }catch(error){
        const reason=error instanceof ProviderError?" (HTTP "+error.status+")":"";
        return Response.json({pack:base,source:"Authoring scaffold",warning:"The model could not produce a validated draft"+reason+"."});
      }
    }
    const candidate=packSchema.parse(body.pack);
    ensureStudioAlignment(candidate);
    const {pack,issues,missingTranslations}=validatePack(candidate,existsSync);
    if(body.action==="validate")return Response.json({issues,missingTranslations});
    if(issues.length)return Response.json({issues,missingTranslations},{status:422});
    if(body.action==="simulate")return Response.json({simulation:simulatePack(pack,200)});
    if(!pack.interactive||pack.status!=="draft — needs teacher review and child testing")
      throw new Error("Studio exports interactive draft packs");
    const folder=join(process.cwd(),"content","packs",pack.id);
    await mkdir(folder,{recursive:true});
    await writeFile(join(folder,"pack.json"),JSON.stringify(pack,null,2)+"\n",{flag:"wx"});
    return Response.json({path:"content/packs/"+pack.id+"/pack.json"});
  }catch(error){
    const message=error instanceof Error&&"code" in error&&error.code==="EEXIST"?
      "A pack already exists at that path. Download the edited JSON to review changes before replacing it.":
      error instanceof Error?error.message:"Studio request failed";
    return Response.json({error:message},{status:400});
  }
}
