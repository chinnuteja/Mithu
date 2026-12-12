import {z} from "zod";
import {difficulties} from "../engine/recipe.ts";
const id=z.string().regex(/^[a-z0-9][a-z0-9-]*$/);
const text=z.string().trim().min(1);
const positive=z.int().positive();
const minute=z.int().min(0).max(1439);
const point=z.tuple([z.int().nonnegative(),z.int().nonnegative()]);
const deal=z.enum(["ordinary","small","fifty"]);
const role=z.enum(["Mithu","Chikki","You"]);
const setup=z.enum(["warm","cold"]);
const coin=z.union([z.literal(1),z.literal(2),z.literal(5)]);
const language=z.enum(["en","hi","kn"]);
const mode=z.enum(["independent","together","watched","unclear"]);
const artRef=z.string().regex(/^(?:\/theatre\/|src\/components\/theatre\/)[\w./-]+$/).refine(p=>!p.includes(".."));
const audioRef=z.string().regex(/^\/theatre\/[a-z0-9-]+\.mp3$/);

export const recipeSchemas={
  shop:{
    config:z.strictObject({deal,seller:role,price:positive,paid:positive,stock:positive.max(100),
      examples:z.array(z.strictObject({price:positive,paid:positive})).min(1).optional()}),
    action:z.union([z.strictObject({action:z.enum(["give","take"]),amount:coin}),z.strictObject({action:z.enum(["swap","undo"])})]),
  },
  experiment:{
    config:z.strictObject({air:text,observeMs:positive.max(60_000),wetSetup:setup,
      examples:z.array(z.strictObject({air:text,observeMs:positive.max(60_000)})).min(1).optional()}),
    action:z.union([
      z.strictObject({action:z.literal("place"),setup,air:text.optional()}),
      z.strictObject({action:z.literal("wait"),ms:positive.max(60_000),setup:setup.optional()}),
      z.strictObject({action:z.enum(["observe","undo"])}),
      z.strictObject({action:z.literal("label"),idea:z.enum(["vapour","cooling","droplets"]),words:text}),
    ]),
  },
  builder:{
    config:z.strictObject({target:positive,shape:text.optional(),examples:z.array(positive).optional(),parts:z.array(z.strictObject({id,units:positive,shape:text})).min(1)}),
    action:z.strictObject({action:z.enum(["add","remove"]),part:id}),
  },
  sorter:{
    config:z.strictObject({rule:id,alternateRules:z.array(id).optional(),groups:z.array(id).min(1),
      items:z.array(z.strictObject({id,attributes:z.record(id,id)})).min(1)}),
    action:z.union([z.strictObject({action:z.literal("place"),item:id,group:id}),z.strictObject({action:z.literal("remove"),item:id})]),
  },
  clock:{
    config:z.strictObject({start:minute,target:minute,task:z.enum(["set","read","duration"]),examples:z.array(minute).optional()}),
    action:z.strictObject({action:z.enum(["set","read","duration"]),minutes:minute}),
  },
  journey:{
    config:z.strictObject({width:positive.max(30),height:positive.max(30),start:point,target:point,walls:z.array(point),examples:z.array(point).optional()}),
    action:z.strictObject({action:z.literal("walk"),direction:z.enum(["north","east","south","west"]),steps:positive}),
  },
  story:{
    config:z.strictObject({first:id,alternateEntrances:z.array(id).optional(),scenes:z.array(z.strictObject({id,
      lines:z.array(z.strictObject({id,speaker:text})),choices:z.record(id,id)})).min(1)}),
    action:z.union([z.strictObject({action:z.literal("say"),line:id,speaker:text}),z.strictObject({action:z.literal("choose"),choice:id})]),
  },
  judge:{
    config:z.strictObject({first:id.optional(),cases:z.array(z.strictObject({id,options:z.array(text).min(1),correct:text,reasons:z.array(text).min(1)})).min(1)}),
    action:z.union([z.strictObject({action:z.literal("hear")}),z.strictObject({action:z.literal("decide"),option:text}),z.strictObject({action:z.literal("reason"),reason:text})]),
  },
};

export const recipeConfigSchema=z.discriminatedUnion("id",[
  z.strictObject({id:z.literal("shop"),config:recipeSchemas.shop.config}),
  z.strictObject({id:z.literal("experiment"),config:recipeSchemas.experiment.config}),
  z.strictObject({id:z.literal("builder"),config:recipeSchemas.builder.config}),
  z.strictObject({id:z.literal("sorter"),config:recipeSchemas.sorter.config}),
  z.strictObject({id:z.literal("clock"),config:recipeSchemas.clock.config}),
  z.strictObject({id:z.literal("journey"),config:recipeSchemas.journey.config}),
  z.strictObject({id:z.literal("story"),config:recipeSchemas.story.config}),
  z.strictObject({id:z.literal("judge"),config:recipeSchemas.judge.config}),
]);
const direction=z.looseObject({action:id});
const translation=z.strictObject({text,ttsText:text.optional(),audio:audioRef.optional(),durationMs:positive.optional(),review:z.literal("needs fluent review").optional()}).refine(
  t=>Boolean(t.audio)===Boolean(t.ttsText),"Supply both audio and its TTS text, or neither.");
const line=z.strictObject({
  speaker:z.enum(["mithu","chikki","child","hindi","kannada"]), durationMs:positive,
  draft:z.literal(true).optional(),
  translations:z.partialRecord(language,translation), missing:z.array(language),
}).superRefine((line,ctx)=>{
  for(const lang of language.options){
    if(Boolean(line.translations[lang])===line.missing.includes(lang))ctx.addIssue({code:"custom",message:"Supply or explicitly flag missing "+lang,path:["translations",lang]});
  }
  if(new Set(line.missing).size!==line.missing.length)ctx.addIssue({code:"custom",message:"Duplicate language flag",path:["missing"]});
});
const note=z.strictObject({hi:id,kn:id});
export const packSchema=z.strictObject({
  version:z.literal(1),
  status:z.literal("draft — needs teacher review and child testing").optional(),
  interactive:z.strictObject({
    labels:z.record(id,text),
    controls:z.record(id,z.strictObject({label:text,move:direction})),
    aliases:z.array(text).min(1),
    teach:z.strictObject({idea:id,question:id,followUp:id}),
    dinner:z.record(language,text),
  }).optional(),
  id,board:z.enum(["CBSE/NCERT","NCERT"]),class:z.int().min(1).max(12),subject:z.enum(["Maths","English","EVS"]),
  title:text,tagline:text,book:text,chapter:z.strictObject({number:positive,title:text,link:z.url().refine(u=>["ncert.nic.in","www.ncert.nic.in"].includes(new URL(u).hostname))}),
  recipe:recipeConfigSchema,difficulty:z.array(z.enum(difficulties)).min(1),
  ideas:z.array(z.strictObject({id,statement:text,evidenceActions:z.array(id).min(1),explanationKeyPoints:z.array(text).min(1),
    proof:z.array(direction).min(1)})).min(3).max(5),
  misconceptions:z.array(z.strictObject({description:text,setup:z.array(direction),action:direction,expected:z.enum(["accepted","blocked"])})).min(1),
  lines:z.record(id,line),
  watch:z.strictObject({gapMs:z.int().nonnegative(),targetMs:positive.optional(),steps:z.array(z.strictObject({
    line:id,beat:id.optional(),moves:z.array(direction).default([]),
    effect:z.strictObject({focus:z.enum(["palm","warm","cold"]),sound:z.union([coin,z.literal("thunder")]).optional(),tin:z.enum(["tilt","thunder"]).optional()}).optional(),
  })).min(2)}),
  why:z.strictObject({simple:text,deeper:text,line:id}),
  approvedFacts:z.array(text).min(1),
  help:z.strictObject({fromZero:z.array(id).min(1),moves:z.array(direction),config:z.unknown().optional(),answerLine:id.optional()}),
  explainQuestions:z.array(text).min(1),
  variantParameters:z.array(id).min(1),
  parent:z.strictObject({recordings:z.record(mode,note),prompt:z.strictObject({hi:text,kn:text})}),
  teacher:z.strictObject({rows:z.array(z.union([
    z.strictObject({idea:text,evidence:z.enum(["coins","change","comparison"])}),
    z.strictObject({idea:text,unchecked:text}),
  ])).min(1),tip:text}),
  voiceHints:z.record(language,z.record(id,z.array(text).min(1))),
  art:z.strictObject({set:id,assets:z.array(artRef).min(1),neededForMoreVariants:z.array(text)}),
  presentation:z.strictObject({
    intro:z.array(id).min(1),byVariant:z.record(id,z.array(id).min(1)).optional(),
    actionLines:z.record(id,id).optional(),thinking:z.array(id).optional(),theoryLine:id.optional(),
    coinLines:z.array(z.strictObject({given:positive,due:positive,price:positive.optional(),paid:positive.optional(),unlessSeller:role.optional(),line:id})).optional(),
  }),
}).superRefine((p,ctx)=>{
  if(new Set(p.ideas.map(i=>i.id)).size!==p.ideas.length)ctx.addIssue({code:"custom",message:"Duplicate idea ID",path:["ideas"]});
  const sub=recipeSchemas[p.recipe.id];
  const paths=[
    ...p.ideas.flatMap((idea,i)=>idea.proof.map((a,j)=>({a,path:["ideas",i,"proof",j]}))),
    ...p.misconceptions.flatMap((m,i)=>[...m.setup.map((a,j)=>({a,path:["misconceptions",i,"setup",j]})),{a:m.action,path:["misconceptions",i,"action"]}]),
    ...p.watch.steps.flatMap((s,i)=>s.moves.map((a,j)=>({a,path:["watch","steps",i,"moves",j]}))),
    ...p.help.moves.map((a,i)=>({a,path:["help","moves",i]})),
    ...Object.entries(p.interactive?.controls??{}).map(([key,{move: a}])=>({a,path:["interactive","controls",key,"move"]})),
  ];
  for(const {a,path} of paths)if(!sub.action.safeParse(a).success)ctx.addIssue({code:"custom",path,message:"Action is invalid for "+p.recipe.id});
  if(p.help.config!==undefined&&!sub.config.safeParse(p.help.config).success)ctx.addIssue({code:"custom",path:["help","config"],message:"Help config is invalid for "+p.recipe.id});
  const refs=[...p.watch.steps.map(s=>s.line),...p.help.fromZero,p.why.line,...p.presentation.intro,
    ...Object.values(p.presentation.byVariant??{}).flat(),...Object.values(p.presentation.actionLines??{}),
    ...p.presentation.thinking??[],...p.presentation.coinLines?.map(l=>l.line)??[],...Object.values(p.parent.recordings).flatMap(x=>[x.hi,x.kn])];
  if(p.interactive){
    refs.push(p.interactive.teach.question,p.interactive.teach.followUp);
    if(!p.ideas.some(idea=>idea.id===p.interactive?.teach.idea))ctx.addIssue({code:"custom",path:["interactive","teach","idea"],message:"Unknown explanation idea"});
  }
  if(p.presentation.theoryLine)refs.push(p.presentation.theoryLine);
  if(p.help.answerLine)refs.push(p.help.answerLine);
  for(const ref of refs)if(!Object.hasOwn(p.lines,ref))ctx.addIssue({code:"custom",path:["lines",ref],message:"Missing referenced line"});
});
export type ChapterPack=z.infer<typeof packSchema>;
export type PackLanguage=z.infer<typeof language>;
export type Alignment="this week's classwork"|"planned for this week";
