// Phone screenshots (390×844) and behaviour checks for Mithu's Paper Theatre.
// Usage: node scripts/screenshots.mjs [baseUrl] [outDir]
// Env: PLAYWRIGHT_PATH (playwright package), BAS_WAV (optional WAV of a child saying "बस" for the spoken-stop check),
//      SPOKEN_STOP_LIVE=1 to send that speech through /api/theatre (needs keys),
//      CHANNEL for an installed Chrome or Edge instead of bundled Chromium.
import {createRequire} from "node:module";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_PATH || "playwright");
const base=process.argv[2]??"http://localhost:3000", out=process.argv[3]??"docs/screens/phase2";
mkdirSync(out,{recursive:true});
const micArgs=["--autoplay-policy=no-user-gesture-required","--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream"];
const browser=await chromium.launch({channel:process.env.CHANNEL||undefined,args:micArgs});
const errors=[], results=[];
const phone={viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true};
const OPENED="mithu.theatre.opened.v1";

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
const shot=(page,name)=>page.screenshot({path:join(out,name)});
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
  results.push(path+": mic "+states.join(","));
}
/** Skip the first-run opening (returning visitor). */
async function firstNotebook(page){
  await page.getByRole("region",{name:"Notebooks"}).waitFor();
  const leaf=page.getByRole("button",{name:"Pick leaf",exact:true});
  if(await leaf.count())await leaf.click();
}
async function openBook(page,returning=true){
  await firstNotebook(page);
  if(returning)await page.evaluate(k=>localStorage.setItem(k,"1"),OPENED);
  await page.getByRole("button",{name:"Open the book"}).click();
  await page.getByRole("button",{name:/Magic Spoon/}).waitFor();
}
const pickShow=(page,title)=>page.getByRole("button",{name:new RegExp(title)}).click();
async function freeze(page,ms){await page.evaluate(t=>document.getAnimations().forEach(a=>{a.pause();a.currentTime=t;}),ms);}
async function iDoIt(page){await page.getByRole("button",{name:/Just watch/}).click();await page.getByRole("button",{name:/I’ll do it/}).click();}
const only=process.env.ONLY_SPOKEN==="1";
if(!only){
// 1. First visit: closed book, the opening (start / mid / open), Show Cards.
{
  const page=await newPage();
  await page.goto(base);await page.waitForTimeout(400);
  await shot(page,"01-closed-book.png");
  await firstNotebook(page);
  await page.getByRole("button",{name:"Open the book"}).click();
  await page.waitForTimeout(40);
  await freeze(page,120);await shot(page,"02-opening-start.png");
  await freeze(page,330);await shot(page,"03-opening-mid.png");
  await freeze(page,1250);await shot(page,"03b-opening-gag.png");
  await page.evaluate(()=>document.getAnimations().forEach(a=>a.play()));
  await page.waitForTimeout(2400);
  await shot(page,"04-opening-open.png");
  await page.waitForFunction(() => {
    const eye = document.querySelector(".cards-stage .mithu .lid");
    return eye && new DOMMatrixReadOnly(getComputedStyle(eye).transform).d < .1;
  });
  await shot(page,"05-show-cards.png");
  // Returning visitor: a tap goes straight to the open theatre.
  await page.reload();const t0=Date.now();
  await page.getByRole("button",{name:"Open the book"}).click();
  await page.getByRole("button",{name:/Guava Shop/}).waitFor({timeout:600});
  results.push(`Returning visitor: Show Cards ready ${Date.now()-t0} ms after the tap`);
  await page.close();
}
// 2. prefers-reduced-motion: closed → open with no tilt.
{
  const page=await newPage(browser,{...phone,reducedMotion:"reduce"});
  await page.goto(base);await firstNotebook(page);await page.getByRole("button",{name:"Open the book"}).click();
  await page.getByRole("button",{name:/Guava Shop/}).waitFor({timeout:600});
  const running=await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==="running"&&a.effect?.getTiming().duration>50).length);
  assert.equal(running,0,"reduced motion should not run the opening");
  results.push("Reduced motion: opens straight to Show Cards, no opening animation");
  await page.close();
}
// 3. Guava Shop: start, ₹7 change paid, then Bow Time and the Prop Box.
{
  const page=await newPage();
  await page.goto(base);await openBook(page);
  await pickShow(page,"Guava Shop");await page.waitForTimeout(1200);
  await shot(page,"06-guava-shop-start.png");
  await iDoIt(page);
  const small=await page.evaluate(()=>[...document.querySelectorAll(".stage-bar button,.hit")].map(b=>{const r=b.getBoundingClientRect();return {name:b.getAttribute("aria-label")||b.textContent.trim(),w:Math.round(r.width),h:Math.round(r.height),prop:!b.classList.contains("tab")&&b.classList.contains("hit")};}).filter(b=>b.w<48||b.h<48||(b.prop&&(b.w<52||b.h<52))));
  assert.deepEqual(small,[],"controls under 48 px, or prop targets under 52 px");
  await micOn(page);
  for(const n of [5,2])await page.getByRole("button",{name:"Give ₹"+n,exact:true}).click();
  await page.getByText("Exactly ₹7 in change",{exact:false}).waitFor();await page.waitForTimeout(500);
  await shot(page,"07-guava-change-paid.png");
  assert.match(await page.getByRole("img",{name:/Guava Shop/}).getAttribute("aria-label"),/₹7 in Chikki’s hand/);
  await page.getByRole("button",{name:/I’ll do it/}).click();await page.getByRole("button",{name:/Bow Time/}).click();
  await page.getByRole("heading",{name:"Bow Time"}).waitFor();
  await expectEnded(page,"Bow Time from the modes sheet");
  await page.waitForTimeout(1100);await shot(page,"09-bow-time.png");
  await page.getByRole("button",{name:/₹50 note/}).click();await page.waitForTimeout(500);
  await page.locator(".bow-panel").evaluate(el=>el.scrollIntoView({block:"end"}));await page.waitForTimeout(300);
  await shot(page,"10-prop-box.png");
  await page.getByRole("button",{name:"Back to Show Cards"}).click();
  await expectEnded(page,"Back to Show Cards");
  await page.close();
}
// 4. Magic Spoon: cold spoon with droplets; then the Stop button.
{
  const page=await newPage();
  await page.goto(base);await openBook(page);await pickShow(page,"Magic Spoon");await micOn(page);
  await iDoIt(page);
  await page.getByRole("button",{name:"Warm spoon"}).click();await page.getByRole("button",{name:"Cold spoon"}).click();
  await page.waitForTimeout(1600);await shot(page,"08-magic-spoon-cold-spoon.png");
  await page.getByRole("button",{name:"Stop / Bas"}).click();
  await page.getByRole("button",{name:"Open the book"}).waitFor();
  await expectEnded(page,"Stop button");
  await page.close();
}
// 5. Watch Guava Shop to the end: Bow Time with the mic on.
{
  const page=await newPage();
  await page.goto(base);await openBook(page);await pickShow(page,"Guava Shop");await micOn(page);
  await page.getByText("That’s nine.",{exact:false}).waitFor({timeout:90000});
  await page.getByRole("heading",{name:"Bow Time"}).waitFor({timeout:90000});
  await expectEnded(page,"Bow Time (Guava Shop played to the end)");
  await page.close();
}
// 6. Family timer (2 min) with a fake clock.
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
// 7. Page hidden.
{
  const page=await newPage();
  await page.goto(base);await openBook(page);await pickShow(page,"Magic Spoon");await micOn(page);
  await page.evaluate(()=>{Object.defineProperty(document,"visibilityState",{value:"hidden",configurable:true});document.dispatchEvent(new Event("visibilitychange"));});
  await page.getByRole("button",{name:"Open the book"}).waitFor();
  await expectEnded(page,"Page hidden (visibilitychange)");
  await page.close();
}
// 8. Leaving mid-show by navigation saves the visit so far.
{
  const page=await newPage();
  await page.goto(base);await openBook(page);await pickShow(page,"Magic Spoon");await micOn(page);
  await page.getByRole("button",{name:"Grown-ups"}).click();
  await page.getByRole("link",{name:"Parent voice note"}).click();
  await page.waitForURL("**/parent");await page.getByRole("heading",{name:"Magic Spoon"}).waitFor();
  await expectEnded(page,"Navigate to /parent mid-show (visit saved: Magic Spoon)");
  await page.close();
}
// 9. Browser back mid-show (route change + unmount) also saves the visit.
{
  const page=await newPage();
  await page.goto(base+"/parent");await page.getByRole("link",{name:/Paper Theatre/}).click();await page.waitForURL(base+"/");
  await openBook(page);await pickShow(page,"Guava Shop");await micOn(page);
  await page.goBack();await page.waitForURL("**/parent");
  await page.getByRole("heading",{name:"Guava Shop"}).waitFor();
  await expectEnded(page,"Browser back mid-show (visit saved: Guava Shop)");
  await page.close();
}
// 10. No horizontal scroll at 360 px; desktop shows the phone-sized stage centred.
{
  const page=await newPage(browser,{...phone,viewport:{width:360,height:740}});
  const wide=async where=>{const w=await page.evaluate(()=>document.documentElement.scrollWidth);assert(w<=360,where+" scrollWidth "+w);};
  await page.goto(base);await wide("closed book");
  await page.getByRole("button",{name:"Grown-ups"}).click();await wide("grown-ups");await page.getByRole("button",{name:"Close"}).click();
  await openBook(page);await wide("show cards");
  await pickShow(page,"Guava Shop");await page.waitForTimeout(500);await wide("guava shop");
  await page.getByRole("button",{name:/Just watch/}).click();await wide("modes sheet");await page.getByRole("button",{name:/Bow Time/}).click();
  await page.getByRole("heading",{name:"Bow Time"}).waitFor();await wide("bow time");
  await page.goto(base+"/teacher");await wide("teacher");await page.goto(base+"/parent");await wide("parent");
  results.push("No horizontal scroll at 360 px on any screen");
  await page.close();
  const desk=await newPage(browser,{viewport:{width:1440,height:900}});
  await desk.goto(base);await openBook(desk);await desk.waitForTimeout(400);
  const box=await desk.locator(".cards-stage").boundingBox();
  assert(box.width<=440&&Math.abs(box.x+box.width/2-720)<4,"desktop stage should be phone-sized and centred");
  await desk.screenshot({path:join(out,"11-desktop-open-theatre.png")});
  results.push(`Desktop 1440×900: stage ${Math.round(box.width)}×${Math.round(box.height)} px, centred`);
  await desk.close();
}
}
await browser.close();
// 11. Spoken "bas" through a fake mic file.
if(process.env.BAS_WAV){
  const spoken=await chromium.launch({channel:process.env.CHANNEL||undefined,args:[...micArgs,"--use-file-for-fake-audio-capture="+process.env.BAS_WAV]});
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
