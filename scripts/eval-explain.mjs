import {readFile,writeFile,mkdir} from "node:fs/promises";
import {gradeExplanation} from "../src/lib/gradeExplanation.ts";
import {liveConfig} from "../src/lib/live/config.ts";

try{process.loadEnvFile(process.env.MITHU_ENV_FILE||".env");}catch{/* Shell credentials also work. */}
const config=liveConfig();
const sets=await Promise.all(["core","unseen"].map(async group=>({
  group,rows:JSON.parse(await readFile("content/explain-tests/"+group+".json","utf8")),
})));
const size=sets.reduce((sum,set)=>sum+set.rows.length,0);
if(size<90||sets[1].rows.length!==30||new Set(sets.flatMap(set=>set.rows.map(row=>row.text.trim()).filter(Boolean))).size<
  sets.flatMap(set=>set.rows).filter(row=>row.text.trim()).length-4)throw new Error("Check corpus size and repeated explanations");
const configured=Boolean(config.llmKey&&config.provider&&!config.mock);
let report="# Explanation grading evaluation\n\n"+size+" synthetic transcript fixtures, including 30 written after the grader prompt was fixed. This measures agreement with authored labels.\n\n";
if(!configured){
  report+="No model configured. The result on unavailable turns is couldn't judge. No live agreement was measured.\n";
}else{
  for(const {group,rows} of sets){
    let cursor=0;
    const results=new Array(rows.length);
    await Promise.all(Array.from({length:4}, async ()=>{
      while(cursor<rows.length){
        const index=cursor++,row=rows[index];
        let unavailable;
        const outcome=await gradeExplanation({scene:row.scene,idea:row.idea,language:row.language,utterance:row.text,
          state:row.scene==="stall"?{price:13,paid:20,owed:7,given:7}:{warm:true,cold:true}},config,AbortSignal.timeout(15000),undefined,reason=>{unavailable=reason;});
        results[index]={...row,got:outcome.label,unavailable};
      }
    }));
    const exact=list=>list.filter(row=>row.got===row.label).length+"/"+list.length;
    report+="## "+(group==="unseen"?"Unseen":"Core")+" · "+exact(results)+"\n\n";
    for(const [heading,key] of [["By language","language"],["By expected label","label"]]){
      report+="### "+heading+"\n\n| Group | Agreement |\n| --- | ---: |\n";
      for(const value of [...new Set(rows.map(row=>row[key]))].sort()){
        report+="| "+value+" | "+exact(results.filter(row=>row[key]===value))+" |\n";
      }
      report+="\n";
    }
    const unavailable=results.filter(row=>row.unavailable);
    if(unavailable.length){const reasons=Object.groupBy(unavailable,row=>row.unavailable);
      report+="Provider or schema fallback: "+Object.entries(reasons).map(([reason,items])=>items.length+" "+reason).join(", ")+". These rows returned couldn’t judge and are included in the totals.\n\n";}
    report+="### Disagreements\n\n"+(results.filter(row=>row.got!==row.label).map(row=>"- "+row.id+" · expected "+row.label+" → "+row.got+(row.unavailable?" ("+row.unavailable+")":"")).join("\n")||"None.")+"\n\n";
    console.log(group+" "+exact(results));
  }
}
await mkdir("docs",{recursive:true});
await writeFile("docs/explain-eval.md",report.trimEnd()+"\n");
if(!configured)console.log("No model configured. See docs/explain-eval.md.");
