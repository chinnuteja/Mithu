import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { simulatePack, validatePack } from "../src/packs/check.ts";

const mode=process.argv[2];
if(mode!=="validate"&&mode!=="simulate")throw new Error("Use validate or simulate.");
const folder="content/packs";
const entries=existsSync(folder)?readdirSync(folder,{withFileTypes:true}).filter(e=>e.isDirectory()):[];
if(!entries.length)throw new Error("No chapter packs found in "+folder);
for(const {name} of entries){
  try{
    const {pack,issues,missingTranslations}=validatePack(JSON.parse(readFileSync(join(folder,name,"pack.json"),"utf8")),existsSync);
    if(pack.id!==name)issues.push("Folder name and pack ID differ");
    if(issues.length)throw new Error(issues.join("\n"));
    if(mode==="validate"){
      console.log(pack.id+": valid; "+pack.ideas.length+" ideas proved by replay; "+missingTranslations.length+" lines with translation gaps");
      for(const gap of missingTranslations)console.log("  "+gap);
    }else{
      const r=simulatePack(pack);
      console.log(pack.id+": "+JSON.stringify(r));
      if(r.deadEnds||r.violations)process.exitCode=1;
    }
  }catch(error){
    console.error(name+": "+error.message);process.exitCode=1;
  }
}
