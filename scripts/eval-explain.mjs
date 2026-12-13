import {readFile,writeFile,mkdir} from "node:fs/promises";
import {gradeExplanation} from "../src/lib/gradeExplanation.ts";
import {liveConfig} from "../src/lib/live/config.ts";
import {createGraderThrottle,GRADER_INTERVAL_MS} from "../src/lib/live/graderRate.ts";

try{process.loadEnvFile(process.env.MITHU_ENV_FILE||".env");}catch{/* Shell credentials also work. */}
const config=liveConfig();
const args=process.argv.slice(2);
const coreOnly=args.includes("--core-only"),unseenOnly=args.includes("--unseen-only");
if(coreOnly&&unseenOnly)throw new Error("Choose one split, or run the full benchmark");
const phase6Only=args.includes("--phase6-only");
const output=args.find(a=>a.startsWith("--report="))?.slice("--report=".length)??"docs/explain-eval.md";
const interval=Number(process.env.MITHU_EVAL_INTERVAL_MS??GRADER_INTERVAL_MS);
if(!Number.isSafeInteger(interval)||interval<1000)throw new Error("MITHU_EVAL_INTERVAL_MS must be an integer of at least 1000");
const throttle=createGraderThrottle(interval);
const sets=await Promise.all((coreOnly?["core"]:unseenOnly?["unseen"]:["core","unseen"]).map(async group=>({
  group,rows:(await Promise.all((phase6Only?["phase6-"+group]:[group,"phase6-"+group]).map(file=>
    readFile("content/explain-tests/"+file+".json","utf8").then(JSON.parse)))).flat(),
})));
const size=sets.reduce((sum,set)=>sum+set.rows.length,0);
const unseen=sets.find(set=>set.group==="unseen")?.rows.length;
if(unseen!==undefined&&unseen!==(phase6Only?20:50))throw new Error("The held-out explanation set is incomplete");
const configured=Boolean(config.llmKey&&config.provider&&!config.mock);
const exact=rows=>rows.filter(row=>row.got===row.label&&!row.unavailable).length+"/"+rows.length;
let report="# Explanation grading evaluation\n\n"+size+" authored transcript fixtures"+(unseen===undefined?".":unseenOnly?", all held out.":", including "+unseen+" unseen fixtures.")+
  " Requests start at least "+(interval/1000)+" seconds apart per provider and model, including retries.\n\n";
let incomplete=false,blocked;
if(!configured){
  report+="No live model configured. No agreement was measured.\n";
  incomplete=true;
}else{
  report+="Provider and model `"+config.provider+"/"+config.model+"`.\n\n";
  for(const {group,rows} of sets){
    const results=[];
    let retries=0,recovered=0,transientRetries=0;
    for(const row of rows){
      if(blocked)break;
      let unavailable,rowRetries=0;
      const grade=()=>gradeExplanation({scene:row.scene,idea:row.idea,language:row.language,utterance:row.text,
        state:row.scene==="stall"?{price:13,paid:20,owed:7,given:7}:{warm:true,cold:true}},
      config,AbortSignal.timeout(120_000),{
        throttle,onUnavailable:reason=>{unavailable=reason;},onRetry:()=>{rowRetries++;},
      });
      let outcome=await grade();
      // Retry a transient provider response within the same paced queue before counting it unavailable.
      if(/^HTTP (502|503|504)$/.test(unavailable??"")){
        transientRetries++;unavailable=undefined;outcome=await grade();
      }
      results.push({...row,got:outcome.label,unavailable,retries:rowRetries});
      retries+=rowRetries;
      if(rowRetries&&!unavailable)recovered++;
      if(unavailable&&(/^HTTP (401|403|404|429)$/.test(unavailable)||rowRetries>0)){
        blocked=unavailable;
        console.log("Stopping after unrecovered "+unavailable+" on "+row.id+".");
      }else if(results.length%10===0||results.length===rows.length){
        console.log(group+" "+results.length+"/"+rows.length+" cases processed");
      }
    }
    const usable=results.filter(row=>!row.unavailable);
    const unavailable=results.filter(row=>row.unavailable);
    const remaining=rows.length-results.length;
    const complete=unavailable.length===0&&remaining===0;
    incomplete||=!complete;
    report+="## "+(group==="unseen"?"Unseen":"Core")+" · "+(complete?exact(usable):"incomplete")+
      "\n\nCoverage "+usable.length+"/"+rows.length+". Recovered "+recovered+" cases after "+retries+
      " HTTP 429 retries. Transient provider retries "+transientRetries+". Unavailable "+unavailable.length+". Unattempted "+remaining+".\n\n";
    for(const [heading,key] of [["By pack","scene"],["By language","language"],["By expected label","label"]]){
      report+="### "+heading+"\n\n| Group | Agreement on scored cases | Coverage |\n| --- | ---: | ---: |\n";
      for(const value of [...new Set(rows.map(row=>row[key]))].sort()){
        const scored=usable.filter(row=>row[key]===value);
        report+="| "+value+" | "+(scored.length?exact(scored):"—")+" | "+scored.length+"/"+rows.filter(row=>row[key]===value).length+" |\n";
      }
      report+="\n";
    }
    if(!complete)report+="Agreement on a subset is diagnostic and cannot stand in for agreement on the full set.\n\n";
    if(unavailable.length)report+="### Unavailable cases\n\n"+unavailable.map(row=>"- "+row.id+" · "+row.unavailable).join("\n")+"\n\n";
    report+="### Disagreements\n\n"+(usable.filter(row=>row.got!==row.label).map(row=>"- "+row.id+" · expected "+row.label+" → "+row.got).join("\n")||"None among scored cases.")+"\n\n";
    console.log(group+" "+exact(usable)+(complete?"":" (partial coverage)"));
  }
}
await mkdir("docs",{recursive:true});
await writeFile(output,report.trimEnd()+"\n");
if(incomplete){
  console.log("Incomplete run. See "+output+".");
  process.exitCode=1;
}
