// Author the first wave through the internal Studio and capture the authoring flow.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {join} from "node:path";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||"playwright");
const base=process.argv[2]||"http://localhost:3160";
const out=process.argv[3]||"docs/screens/phase6";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHANNEL||undefined});
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const problems=[];
  page.on("pageerror",error=>problems.push(error.message));
  page.on("console",entry=>{if(entry.type()==="error")problems.push(entry.text());});
  const button=name=>page.getByRole("button",{name,exact:true});
  const chapters=["Talking Toys","Taking Charge of Waste","Maps and Locations","The Decision of the Panchayat"];
  const drafted=[];
  async function ship(action,name){
    const response=page.waitForResponse(response=>response.url().endsWith("/api/studio")&&
      response.request().postDataJSON()?.action===action,{timeout:100000});
    await button(name).click();
    return response.then(value=>value.json());
  }
  await page.goto(base+"/studio",{waitUntil:"networkidle"});
  await page.getByRole("heading",{name:"Chapter Studio"}).waitFor();
  for(const [i,title] of chapters.entries()){
    const option=page.locator("select").first().locator("option").filter({hasText:title}).first();
    await page.getByLabel("NCERT chapter").selectOption(await option.getAttribute("value"));
    const waiting=page.waitForResponse(response=>response.url().endsWith("/api/studio")&&
      response.request().postDataJSON()?.action==="draft",{timeout:100000});
    await button("Draft pack").click();
    if(i===0){await button("Working…").waitFor();await page.screenshot({path:join(out,"01-studio-drafting.png")});}
    const draft=await waiting.then(response=>response.json());
    assert.ok(draft.pack,JSON.stringify(draft));
    await page.getByRole("heading",{name:title,exact:true}).waitFor();
    const validated=await ship("validate","Validate");
    assert.deepEqual(validated.issues,[]);
    const simulation=(await ship("simulate","Simulate")).simulation;
    assert.equal(simulation.runs,800);
    assert.equal(simulation.violations+simulation.deadEnds,0);
    if(i===0){
      await button("Play this beat").click();
      await page.getByRole("region",{name:"Stage preview"}).scrollIntoViewIfNeeded();
      await page.screenshot({path:join(out,"02-studio-preview-validation.png"),fullPage:true});
    }
    if(process.env.STUDIO_POLISH){
      if(draft.source==="AI draft"){
        const file=join("content","packs",draft.pack.id,"pack.json");
        const authored=JSON.parse(await readFile(file,"utf8"));
        // The original English wording is the hand-edited source of truth for numbers and character turns.
        for(const [id,line] of Object.entries(authored.lines)){
          const generated=draft.pack.lines[id];
          for(const language of ["hi","kn"]){
            if(!line.translations[language]&&generated?.translations[language])
              line.translations[language]=generated.translations[language];
          }
          line.missing=["en","hi","kn"].filter(language=>!line.translations[language]);
        }
        await writeFile(file,JSON.stringify(authored,null,2)+"\n");
      }
    }else if(!process.env.STUDIO_PREVIEW_ONLY){
      const written=await ship("export","Export");
      assert.equal(written.path,"content/packs/"+draft.pack.id+"/pack.json",JSON.stringify(written));
    }
    drafted.push([title,draft.source,draft.warning??""]);
    console.log(title+" · "+draft.source+(draft.warning?" · "+draft.warning:""));
  }
  assert.deepEqual(problems,[]);
  const exported=!process.env.STUDIO_POLISH&&!process.env.STUDIO_PREVIEW_ONLY;
  console.log("Studio draft, preview, validation and simulation passed."+(exported?" Export passed.":""));
}finally{await browser.close();}
