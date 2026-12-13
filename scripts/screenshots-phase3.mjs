// Use a local production server with STUDIO_ENABLED=1 and an isolated class database.
// These are genuine interactions from adult test notebooks; the script uses no grading service.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {mkdir,readFile} from "node:fs/promises";
import {join} from "node:path";

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||"playwright");
const base=process.argv[2]||"http://localhost:3173";
const out=process.argv[3]||"docs/screens/phase3";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHANNEL||undefined});
const errors=[];
const button=(p,name)=>p.getByRole("button",{name,exact:true});
const heading=(p,name)=>p.getByRole("heading",{name,exact:true});
async function phone(width=390,height=844){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  page.on("pageerror",error=>errors.push(error.message));
  page.on("dialog",dialog=>dialog.accept());
  return page;
}
async function snap(p,file){
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),"Phone horizontal overflow");
  await p.screenshot({path:join(out,file),animations:"disabled"});
}
async function shop(p,second=false,help=false){
  await p.goto(base+"/?mode=offline");
  await button(p,"Open the book").click();
  await p.locator(".feature-ticket").filter({hasText:"Guava Shop"}).click();
  if(help){
    await button(p,"I’ll do it").click();
    await p.getByRole("button",{name:/Help me/}).click();
    await button(p,"Let’s do one together").click();
    await button(p,"Give ₹2").click();
    await heading(p,"You do").waitFor();
  }else{
    await button(p,"Give ₹5").click();
    await button(p,"Give ₹2").click();
  }
  if(second){
    await button(p,"Teach Mithu").click();
    await button(p,"Let Mithu try").click();
    await button(p,"Give ₹5").click();
    await p.getByText("₹20 − ₹15 = ₹5",{exact:true}).waitFor();
  }
  await button(p,"Stop / Bas").click();
  await button(p,"Open the book").waitFor();
}
async function joinClass(p,code,includeEarlier=false){
  await p.goto(base+"/parent");
  const section=p.getByRole("region",{name:"Connect to a class"});
  const prior=section.getByRole("checkbox",{name:"Include earlier visits"});
  assert.equal(await prior.isChecked(),false);
  if(includeEarlier)await prior.check();
  await section.getByRole("textbox").fill(code);
  await button(p,"Join class").click();
  await section.getByText(includeEarlier?"Joined and synced.":"Joined. Future visits will be shared.",{exact:true}).waitFor();
  return section;
}
async function refresh(p,text){
  await button(p,"Refresh results").click();
  await p.getByText(text,{exact:true}).waitFor();
}

try{
  const teacher=await phone(),family=await phone(),classmate=await phone(360,760);
  await teacher.goto(base+"/teacher");
  await button(teacher,"Create a class").click();
  const selector=teacher.getByLabel("Class code",{exact:true});
  await selector.waitFor();
  const code=await selector.inputValue();
  await shop(family,true);
  await family.goto(base+"/parent");
  await family.getByRole("region",{name:"First deal"}).getByText("₹7",{exact:true}).waitFor();
  await family.getByRole("region",{name:"Mithu’s second try"}).getByText("₹5",{exact:true}).waitFor();
  await family.getByText("No explanation assessment was recorded.",{exact:true}).waitFor();
  await snap(family,"01-parent-receipt.png");
  const clips=family.waitForResponse(r=>r.url().includes("/theatre/p5-topic-")&&r.ok());
  await button(family,"▶ Play voice note").click();
  await clips;
  await joinClass(family,code);
  await refresh(teacher,"1 joined notebook");
  await teacher.getByText("0 / 1",{exact:true}).waitFor();

  let synced;
  family.on("request",request=>{
    if(!request.url().endsWith("/api/classes")||request.method()!=="POST")return;
    const data=request.postDataJSON();
    if(data?.action==="sync")synced=data;
  });
  const schoolReply=family.waitForResponse(response=>response.url().endsWith("/api/classes")&&response.ok()&&response.request().postDataJSON()?.action==="sync");
  await shop(family);
  await schoolReply;
  await refresh(teacher,"1 / 1");
  assert.ok(synced);
  assert.equal(synced.visits.length,1);
  assert.ok(synced.visits.every(visit=>!("receipt" in visit)));
  await shop(classmate,false,true);
  await joinClass(classmate,code,true);
  await refresh(teacher,"2 / 2");
  assert.ok(await heading(teacher,"What to revisit tomorrow").isVisible());
  const exact=teacher.locator(".teacher-idea").filter({has:heading(teacher,"Giving the right change")});
  await exact.getByRole("button",{name:"1 alone",exact:true}).waitFor();
  await exact.getByRole("button",{name:"1 with help",exact:true}).waitFor();
  await exact.getByRole("button",{name:"2 not checked",exact:true}).waitFor();
  await snap(teacher,"02-teacher-tomorrow.png");
  await exact.getByRole("button",{name:"1 with help",exact:true}).click();
  await teacher.getByRole("region",{name:"Children in this count"}).getByText("Leaf",{exact:true}).waitFor();

  await family.goto(base+"/parent");
  await family.getByText("Connected to "+code+".",{exact:true}).waitFor();
  await family.route("**/api/classes",route=>route.request().postDataJSON().action==="leave"?route.abort():route.continue());
  await button(family,"Leave class").click();
  await button(family,"Retry leaving class").waitFor();
  const previousSync=synced;
  await shop(family);
  assert.equal(synced,previousSync,"A paused membership must not upload another visit");
  await family.unroute("**/api/classes");
  await family.goto(base+"/parent");
  await button(family,"Retry leaving class").click();
  await family.getByText(/The school copy was removed/).waitFor();
  await refresh(teacher,"1 joined notebook");
  await teacher.locator("details").filter({hasText:"Manage class sharing"}).locator("summary").click();
  await button(teacher,"Remove from class").click();
  await teacher.getByText("Notebook removed from this class.",{exact:true}).waitFor();
  await teacher.getByText("0 / 0",{exact:true}).waitFor();
  await family.locator("#data-and-sharing summary").click();
  await button(family,"Delete this notebook from this device").click();
  await family.getByText("After a show, its visits will appear here.",{exact:true}).waitFor();
  assert.equal(await family.evaluate(()=>Object.keys(localStorage).some(key=>key.startsWith("mithu.notebook."))),false);
  console.log("Parent receipt and note, future-only sharing, explicit past sharing, school advice, offline pause, school removal and local deletion passed.");

  const studio=await phone();
  await studio.goto(base+"/studio");
  const chapter=studio.getByLabel("NCERT chapter");
  const initial=await chapter.inputValue();
  const incompatible=await chapter.getByRole("option",{name:/Give and Take/}).getAttribute("value");
  assert.ok(incompatible);
  await chapter.selectOption(incompatible);
  assert.ok(await button(studio,"Draft pack").isDisabled());
  const bad=await studio.request.post(base+"/api/studio",{data:{action:"draft",chapter:incompatible,recipe:"story",useAi:false}});
  assert.equal(bad.status(),400);
  await chapter.selectOption(initial);
  await button(studio,"Draft pack").click();
  const ready=studio.getByRole("region",{name:"Chapter readiness"});
  await ready.getByText("Structure and rule proofs",{exact:true}).waitFor();
  await button(studio,"Validate").click();
  await ready.getByText("Passed",{exact:true}).first().waitFor();
  await button(studio,"Simulate").click();
  await ready.getByText("800 runs · 0 dead ends · 0 rule violations",{exact:true}).waitFor();
  assert.equal(await ready.getByText("Passed",{exact:true}).count(),2);
  assert.equal(await ready.getByText("Needed",{exact:true}).count(),4);
  await snap(studio,"03-studio-readiness.png");
  await ready.getByText("Record a completed review",{exact:true}).click();
  await ready.getByRole("checkbox",{name:"Curriculum alignment"}).check();
  await ready.getByText("Marked",{exact:true}).waitFor();
  await studio.getByRole("textbox",{name:"title (JSON)",exact:true}).fill('"Talking Toys – reviewed draft"');
  assert.equal(await ready.getByText("Pending",{exact:true}).count(),2);
  assert.equal(await ready.getByText("Needed",{exact:true}).count(),4);
  await button(studio,"Update preview").click();
  const download=studio.waitForEvent("download");
  await button(studio,"Download JSON").click();
  assert.match(await readFile(await (await download).path(),"utf8"),/Talking Toys – reviewed draft/);
  assert.deepEqual(errors,[]);
  console.log("Studio compatibility, mechanical checks, manual review reset, preview and download passed.");
}finally{await browser.close();}
