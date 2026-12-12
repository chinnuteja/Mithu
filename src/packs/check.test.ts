import {expect,it} from "vitest";
import {simulatePack,validatePack} from "./check";

const give = (amount: number) => ({action:"give",amount});
const fixture = {
  version:1,id:"sample-shop",board:"NCERT",class:3,subject:"Maths",title:"Test shop",tagline:"Return change",book:"Maths Mela",
  chapter:{number:12,title:"Give and Take",link:"https://ncert.nic.in/textbook/pdf/cemm112.pdf"},
  recipe:{id:"shop",config:{deal:"ordinary",seller:"Mithu",price:13,paid:20,stock:2}},
  difficulty:["practice"],
  ideas:[
    {id:"move-coin",statement:"Move one coin",evidenceActions:["give"],explanationKeyPoints:["An amount moves from one side to the other."],proof:[give(1)]},
    {id:"exact-change",statement:"Pay the difference",evidenceActions:["give"],explanationKeyPoints:["Price plus change equals tender."],proof:[give(5),give(2)]},
    {id:"notice-excess",statement:"Notice too much change",evidenceActions:["give"],explanationKeyPoints:["Given amount exceeds the difference."],proof:[give(5),give(5)]},
  ],
  misconceptions:[{description:"Hand back too much",setup:[give(5)],action:give(5),expected:"accepted"}],
  lines:{count:{speaker:"chikki",durationMs:1000,
    translations:{en:{text:"Count"},hi:{text:"Gino",ttsText:"गिनो",audio:"/theatre/count.mp3"}},missing:["kn"]}},
  watch:{gapMs:450,steps:[{line:"count",moves:[give(5)]},{line:"count",moves:[give(2)]}]},
  why:{simple:"Count change",deeper:"Price plus change recovers tender",line:"count"},approvedFacts:["Price and change add up to tender."],
  help:{fromZero:["count"],moves:[]},explainQuestions:["Why does the buyer get change?"],variantParameters:["price"],
  parent:{recordings:Object.fromEntries(["independent","together","watched","unclear"].map(id=>[id,{hi:"count",kn:"count"}])),prompt:{hi:"Gino",kn:"ಎಣಿಸು"}},
  teacher:{rows:[{idea:"Move a coin",evidence:"coins"}],tip:"Try another note"},
  voiceHints:{en:{give:["give"]},hi:{give:["दो"]},kn:{give:["ಕೊಡು"]}},art:{set:"test",assets:["/theatre/stall.svg"],neededForMoreVariants:[]},
  presentation:{intro:["count"]},
};
it("replays evidence and checks missing assets and explicitly absent translation",()=>{
  const {pack,issues,missingTranslations}=validatePack(fixture,p=>!p.endsWith("stall.svg"));
  expect(issues).toEqual(["Missing art /theatre/stall.svg"]);
  expect(missingTranslations).toEqual(["count: kn"]);
  expect(simulatePack(pack,200)).toMatchObject({runs:800,goals:800,violations:0,deadEnds:0});
});
it("rejects malformed action JSON, unflagged language gaps and fake evidence",()=>{
  expect(()=>validatePack({...fixture,misconceptions:[{...fixture.misconceptions[0],action:give(50)}]},()=>true)).toThrow("invalid for shop");
  expect(()=>validatePack({...fixture,lines:{count:{...fixture.lines.count,missing:[]}}},()=>true)).toThrow("flag missing kn");
  const ideas=fixture.ideas.map(i=>({...i,id:i.id==="move-coin"?"invented":i.id}));
  expect(validatePack({...fixture,ideas},()=>true).issues).toContain("Unreachable idea invented");
});
it("reports an unreachable shop variant without counting it as a successful session",()=>{
  const recipe={...fixture.recipe,config:{...fixture.recipe.config,stock:2,examples:[{price:1,paid:40}]}};
  const {pack}=validatePack({...fixture,recipe},()=>true);
  expect(simulatePack(pack,2)).toMatchObject({goals:0,deadEnds:8,unreachableGoals:8});
});
