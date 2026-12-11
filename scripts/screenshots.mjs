// Phone screenshots (390×844) and mic trust checks for Mithu's Paper Theatre.
// Usage: node scripts/screenshots.mjs [baseUrl] [outDir]
// Env: PLAYWRIGHT_PATH (playwright package), BAS_WAV (optional WAV of a child saying "बस" for the spoken-stop check).
import {createRequire} from "node:module";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_PATH || "playwright");
const base=process.argv[2]??"http://localhost:3000", out=process.argv[3]??"docs/screens/phase1";
mkdirSync(out,{recursive:true});
const micArgs=["--autoplay-policy=no-user-gesture-required","--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream"];
const browser=await chromium.launch({args:micArgs});
const errors=[], results=[];
const phone={viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true};

async function newPage(b=browser,options=phone){
  const context=await b.newContext(options);
  const page=await context.newPage();
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  await page.addInitScript(()=>{
    window.__tracks=[];
    const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia=async c=>{const s=await original(c);window.__tracks.push(...s.getTracks());return s;};
  });
  return page;
}
const tracks=page=>page.evaluate(()=>window.__tracks.map(t=>t.readyState));
async function micOn(page){
  await page.getByRole("button",{name:"Turn the mic on"}).click();
  await page.getByRole("button",{name:/Mic on/}).waitFor({timeout:10000});
  assert.deepEqual(await tracks(page),["live"],"mic should be live on stage");
}
async function expectEnded(page,path){
  const states=await tracks(page);
  assert(states.length>0,path+": no mic track was opened");
  assert(states.every(s=>s==="ended"),path+": mic track state "+states.join(","));
  results.push(path+": "+states.join(","));
}
const openBook=page=>page.getByRole("button",{name:"Open the book"}).click();
const pickShow=(page,title)=>page.getByRole("button",{name:new RegExp(title)}).click();

const only=process.env.ONLY_SPOKEN==="1";
if(!only){
// 1. Screens, Guava Shop to Bow Time with the mic on.
{
  const page=await newPage();
  await page.goto(base);await page.waitForTimeout(400);
  await page.screenshot({path:join(out,"01-closed-book.png")});
  await page.getByRole("button",{name:"Grown-ups"}).click();await page.getByRole("dialog").waitFor();
  await page.screenshot({path:join(out,"06-grownups-panel.png")});
  await page.getByRole("button",{name:"Close"}).click();
  await openBook(page);await page.waitForTimeout(700);
  await page.screenshot({path:join(out,"02-show-cards.png")});
  await pickShow(page,"Guava Shop");await micOn(page);
  await page.getByText("That’s nine.",{exact:false}).waitFor({timeout:90000});
  await page.screenshot({path:join(out,"03-guava-shop-mid-scene.png")});
  const small=await page.evaluate(()=>[...document.querySelectorAll(".stage-bar button,.prop-tray button")].map(b=>{const r=b.getBoundingClientRect();return {name:b.textContent.trim()||b.getAttribute("aria-label"),w:Math.round(r.width),h:Math.round(r.height)};}).filter(b=>b.w<48||b.h<48));
  assert.deepEqual(small,[],"controls under 48px");
  await page.getByRole("heading",{name:"Bow Time"}).waitFor({timeout:90000});
  await expectEnded(page,"Bow Time (Guava Shop played to the end)");
  await page.waitForTimeout(600);
  await page.screenshot({path:join(out,"05-bow-time.png")});
  await page.getByRole("button",{name:"Back to Show Cards"}).click();
  await expectEnded(page,"Back to Show Cards");
  await page.getByRole("button",{name:"Grown-ups"}).click();await page.getByRole("link",{name:"Parent voice note"}).click();
  await page.getByText("Watched the show").waitFor();await page.waitForTimeout(400);
  await page.screenshot({path:join(out,"07-parent-view.png")});
  await page.close();
}
// 2. Magic Spoon cold spoon, then the Stop button.
{
  const page=await newPage();
  await page.goto(base);await openBook(page);await pickShow(page,"Magic Spoon");await micOn(page);
  await page.getByText("Oh! Did the water come",{exact:false}).waitFor({timeout:90000});
  await page.screenshot({path:join(out,"04-magic-spoon-cold-spoon.png")});
  await page.getByRole("button",{name:"Stop / Bas"}).click();
  await page.getByRole("button",{name:"Open the book"}).waitFor();
  await expectEnded(page,"Stop button");
  await page.close();
}
// 3. Family timer (2 min) with a fake clock.
{
  const page=await newPage();
  await page.clock.install();
  await page.goto(base);await page.evaluate(()=>localStorage.setItem("mithu.theatre.limit","2"));
  await openBook(page);await pickShow(page,"Guava Shop");await micOn(page);
  await page.clock.fastForward("02:01");
  await page.getByRole("button",{name:"Open the book"}).waitFor();
  await expectEnded(page,"Family timer (2 min)");
  await page.close();
}
// 4. Page hidden.
{
  const page=await newPage();
  await page.goto(base);await openBook(page);await pickShow(page,"Magic Spoon");await micOn(page);
  await page.evaluate(()=>{Object.defineProperty(document,"visibilityState",{value:"hidden",configurable:true});document.dispatchEvent(new Event("visibilitychange"));});
  await page.getByRole("button",{name:"Open the book"}).waitFor();
  await expectEnded(page,"Page hidden (visibilitychange)");
  await page.close();
}
// 5. Bow Time chosen from the modes sheet.
{
  const page=await newPage();
  await page.goto(base);await openBook(page);await pickShow(page,"Magic Spoon");await micOn(page);
  await page.getByRole("button",{name:/Just watch/}).click();await page.getByRole("dialog").waitFor();
  await page.getByRole("button",{name:/Bow Time/}).click();
  await page.getByRole("heading",{name:"Bow Time"}).waitFor();
  await expectEnded(page,"Bow Time from the modes sheet");
  await page.goto(base+"/teacher");await page.getByText("Not checked yet").waitFor();
  await page.screenshot({path:join(out,"08-teacher-magic-spoon.png")});
  await page.close();
}
// 6. Navigate to another route from the Grown-ups panel (unmounts the stage), then the parent view.
{
  const page=await newPage();
  await page.goto(base);await openBook(page);await pickShow(page,"Magic Spoon");await micOn(page);
  await page.getByRole("button",{name:"Grown-ups"}).click();
  await page.getByRole("link",{name:"Parent voice note"}).click();
  await page.waitForURL("**/parent");await page.getByRole("heading",{name:"Parent voice note"}).waitFor();
  await expectEnded(page,"Navigate to /parent");
  await page.close();
}
// 7. Browser back button while on stage (route change + unmount).
{
  const page=await newPage();
  await page.goto(base+"/parent");await page.getByRole("link",{name:/Paper Theatre/}).click();await page.waitForURL(base+"/");
  await openBook(page);await pickShow(page,"Guava Shop");await micOn(page);
  await page.goBack();await page.waitForURL("**/parent");
  await expectEnded(page,"Browser back (unmount)");
  await page.close();
}
// 8. No horizontal scroll at 360 px.
{
  const page=await newPage(browser,{...phone,viewport:{width:360,height:740}});
  const wide=async where=>{const w=await page.evaluate(()=>document.documentElement.scrollWidth);assert(w<=360,where+" scrollWidth "+w);};
  await page.goto(base);await wide("closed book");
  await page.getByRole("button",{name:"Grown-ups"}).click();await wide("grown-ups");await page.getByRole("button",{name:"Close"}).click();
  await openBook(page);await page.waitForTimeout(700);await wide("show cards");
  await pickShow(page,"Guava Shop");await page.waitForTimeout(500);await wide("guava shop");
  await page.getByRole("button",{name:/Just watch/}).click();await wide("modes sheet");await page.getByRole("button",{name:/Bow Time/}).click();
  await page.getByRole("heading",{name:"Bow Time"}).waitFor();await wide("bow time");
  await page.goto(base+"/teacher");await wide("teacher");await page.goto(base+"/parent");await wide("parent");
  results.push("No horizontal scroll at 360 px: closed book, Grown-ups, Show Cards, Guava Shop, modes, Bow Time, teacher, parent");
  await page.close();
}
}
await browser.close();
// 9. Spoken "bas" through a fake mic file.
if(process.env.BAS_WAV){
  const spoken=await chromium.launch({args:[...micArgs,"--use-file-for-fake-audio-capture="+process.env.BAS_WAV]});
  // SPOKEN_STOP_LIVE=1 sends the speech through /api/theatre (needs keys); otherwise the on-device keyword ear.
  const live=process.env.SPOKEN_STOP_LIVE==="1";
  const page=await newPage(spoken);
  const turns=[];page.on("response",r=>{if(r.url().endsWith("/api/theatre"))turns.push(r.status());});
  await page.goto(base+(live?"/?mode=live":""));await openBook(page);await pickShow(page,"Magic Spoon");await micOn(page);
  await page.getByRole("button",{name:"Open the book"}).waitFor({timeout:30000});
  await expectEnded(page,"Spoken “bas” (fake mic file, "+(live?"live server STT, responses "+turns.join(","):"on-device keyword")+")");
  await spoken.close();
}
for(const r of results)console.log("✓",r);
assert.deepEqual(errors,[],"browser console errors");
console.log("Zero browser console errors.");
