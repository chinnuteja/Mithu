// Run against Phase 5 with MOCK_LIVE=1. Only the explanation response is stubbed;
// actual child actions, browser capture, local storage and the class APIs run normally.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {mkdirSync} from "node:fs";
import {join} from "node:path";

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||"playwright");
const base=process.argv[2]||"http://localhost:3156";
const out=process.argv[3]||"docs/screens/phase5";
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHANNEL,args:["--autoplay-policy=no-user-gesture-required"]});
const errors=[];
const phone={viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:"reduce"};
const button=(p,name)=>p.getByRole("button",{name,exact:true});
const heading=(p,name)=>p.getByRole("heading",{name,exact:true});
async function tab(){
  const page=await browser.newPage(phone);
  page.on("pageerror",error=>errors.push(error.message));
  page.on("console",entry=>{if(entry.type()==="error")errors.push(entry.text());});
  return page;
}
async function capture(p,name,locator){
  await locator.scrollIntoViewIfNeeded();
  await p.screenshot({path:join(out,name)});
}
async function assertWidth(page,width){
  assert.ok(await page.evaluate(w=>document.documentElement.scrollWidth<=w,width));
}
async function createNotebook(page,mark,name){
  await page.getByRole("textbox",{name:"Nickname (optional)"}).fill(name);
  await button(page,"Pick "+mark).click();
}
async function openBook(page){
  await button(page,"Open the book").click();
  await page.getByRole("button",{name:/Guava Shop/}).waitFor();
}
async function enterShop(page){
  await page.getByRole("button",{name:/Guava Shop/}).click();
  await heading(page,"Guava Shop").waitFor();
}
async function finish(page){
  await button(page,"I’ll do it").click();
  await page.getByRole("button",{name:/Bow Time/}).click();
  await heading(page,"Bow Time").waitFor();
}
async function mic(page){
  await button(page,"Turn the mic on").click();
  await button(page,"Mic on. Tap to turn the mic off.").waitFor();
}

try{
  const teacher=await tab();
  await teacher.goto(base+"/teacher",{waitUntil:"networkidle"});
  await button(teacher,"Create a class").click();
  const codeControl=teacher.getByRole("combobox").first();
  await codeControl.waitFor();
  const code=await codeControl.inputValue();
  assert.match(code,/^[A-HJ-NP-Z2-9]{6}$/);

  const child=await tab(),grades=[],homePosts=[];
  let inHome=false;
  child.on("request",r=>{if(inHome&&r.method()==="POST")homePosts.push(new URL(r.url()).pathname);});
  await child.addInitScript(()=>{
    const tracks=[];
    let context,target;
    navigator.mediaDevices.getUserMedia=async()=>{
      if(context&&context.state!=="closed")await context.close();
      context=new AudioContext();
      target=context.createMediaStreamDestination();
      await context.resume();
      tracks.push(target.stream.getAudioTracks()[0]);
      return target.stream;
    };
    window.trackStates=()=>tracks.map(t=>t.readyState);
    window.replyToMithu=()=>{
      const tone=context.createOscillator(),volume=context.createGain();
      volume.gain.value=.08;tone.connect(volume).connect(target);tone.start();tone.stop(context.currentTime+.42);
    };
  });
  await child.route("**/api/theatre",async route=>{
    const form=route.request().postDataBuffer().toString("latin1");
    if(!form.includes('name="explain"'))return route.continue();
    assert.match(form,/name="explain"\r\n\r\nexact-change/);
    assert.ok(grades.length,"An explanation sent without an expected response");
    const grade=grades.shift();
    if(grade.delay)await new Promise(resolve=>setTimeout(resolve,grade.delay));
    const {label,mask,misconception}=grade;
    await route.fulfill({json:{grade:{label,mask,misconception}}});
  });

  await child.goto(base+"/?mode=live");
  await button(child,"Notebooks").click();
  const picker=child.getByRole("region",{name:"Notebooks"});
  await capture(child,"01-profile-picker.png",picker);
  await createNotebook(child,"leaf","Golu");
  await button(child,"Add a notebook").click();
  await createNotebook(child,"boat","Bun");
  await button(child,"Golu").click();
  assert.equal(await button(child,"Golu").getAttribute("aria-pressed"),"true");
  await openBook(child);
  await enterShop(child);
  await button(child,"I’ll do it").click();
  await child.getByRole("button",{name:/Help me/}).click();
  const help=child.getByRole("region",{name:"Help me steps"});
  await capture(child,"02-help-i-show.png",heading(child,"I show"));
  await button(child,"Let’s do one together").click();
  await capture(child,"03-help-we-do.png",heading(child,"We do"));
  await button(child,"Give ₹2").click();
  await capture(child,"04-help-you-do.png",heading(child,"You do"));
  assert.ok(await help.isVisible());
  await button(child,"Give ₹5").click();
  await button(child,"Teach Mithu").click();
  const teach=child.getByRole("region",{name:"Teach Mithu"});
  await capture(child,"05-teach-mithu.png",teach);
  grades.push({label:"not yet",mask:1,misconception:null,delay:5_200});
  await mic(child);
  await child.evaluate(()=>window.replyToMithu());
  await button(child,"Keep playing").waitFor();
  assert.ok((await child.evaluate(()=>window.trackStates())).includes("live"));
  await capture(child,"06-teach-follow-up.png",heading(child,"Mithu has one more question"));
  grades.push({label:"not yet",mask:0,misconception:"add-price"});
  await mic(child);
  await child.evaluate(()=>window.replyToMithu());
  await teach.getByText(/Thanks for helping me think/).waitFor();
  await button(child,"Back to the stage").click();
  await finish(child);
  await child.getByRole("button",{name:/₹50 note/}).click();
  await button(child,"Me").click();
  await button(child,"Back to Show Cards").click();
  await enterShop(child);
  await heading(child,"A new try").waitFor();
  await child.getByText(/Add the price to the note/).waitFor();
  assert.match(await child.getByRole("img",{name:/Guava Shop/}).getAttribute("aria-label"),/₹50/);
  await capture(child,"07-adapted-next-visit.png",child.getByRole("region",{name:"Next visit"}));
  await button(child,"Let’s test it").click();
  await button(child,"Give ₹1").click();
  await button(child,"Stop / Bas").click();

  await child.setViewportSize({width:360,height:740});
  await assertWidth(child,360);
  await openBook(child);
  await mic(child);
  assert.ok((await child.evaluate(()=>window.trackStates())).includes("live"));
  await button(child,"Home Show").click();
  inHome=true;
  await child.setViewportSize({width:844,height:390});
  await heading(child,"Home Show").waitFor();
  assert.ok((await child.evaluate(()=>window.trackStates())).every(state=>state==="ended"));
  await child.getByText("Mic off",{exact:false}).waitFor();
  await button(child,"Customer").click();await button(child,"Your line").click();
  await button(child,"Give ₹5").click();await button(child,"Ring for the bow").click();
  assert.ok((await child.locator(".home-set .stage-svg").boundingBox()).height>=300);
  await capture(child,"10-home-show-landscape.png",heading(child,"Home Show"));
  assert.deepEqual(homePosts,[]);inHome=false;
  await button(child,"← Back").click();

  await child.setViewportSize({width:390,height:844});
  await child.goto(base+"/parent");
  await heading(child,"Parent voice note").waitFor();
  await child.getByText("Visit history",{exact:true}).waitFor();
  const section=child.getByRole("region",{name:"Connect to a class"});
  await section.getByRole("textbox").fill(code);
  await section.getByRole("checkbox",{name:"Include earlier visits"}).check();
  await button(child,"Join class").click();
  await section.getByText("Joined and synced.",{exact:true}).waitFor();
  const audio=child.waitForResponse(r=>r.url().includes("/theatre/p5-")&&r.ok());
  await button(child,"▶ Play voice note").click();
  await audio;
  assert.equal(await child.locator(".evidence-page > details:not(.privacy-note)").count(),2,"Only the two actual visits appear");
  await capture(child,"08-parent-evidence.png",heading(child,"Parent voice note"));
  await child.setViewportSize({width:360,height:740});await assertWidth(child,360);
  await child.getByRole("link",{name:/Paper Theatre/}).click();
  await button(child,"Notebooks").click();
  await button(child,"Bun").click();
  await child.goto(base+"/parent");
  await child.getByText("After a show, its visits will appear here.",{exact:true}).waitFor();
  await button(teacher,"Refresh results").click();
  await teacher.getByText("1 joined notebook",{exact:true}).waitFor();
  const exactIdea=teacher.locator("section").filter({has:heading(teacher,"Giving the right change")});
  await exactIdea.getByRole("button",{name:"1 not yet",exact:true}).click();
  const names=teacher.getByRole("region",{name:"Children in this count"});
  await names.getByText("Golu",{exact:true}).waitFor();
  await capture(teacher,"09-teacher-class.png",names);
  await teacher.setViewportSize({width:360,height:740});await assertWidth(teacher,360);
  await teacher.getByRole("link",{name:"View Sample class",exact:true}).click();
  await teacher.getByText("Sample class · example register",{exact:true}).waitFor();

  assert.deepEqual(grades,[]);
  assert.deepEqual(errors,[]);
  console.log("Profiles, all Help steps, explanation and follow-up, adaptation, parent audio, real class storage and silent Home Show passed. No 360 px overflow or browser errors.");
}finally{
  await browser.close();
}
