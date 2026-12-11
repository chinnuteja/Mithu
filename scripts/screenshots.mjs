import {createRequire} from "node:module";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_PATH || "playwright");
const base=process.argv[2]??"http://localhost:3000", out=process.argv[3]??"docs/screens";
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({...(process.env.CHANNEL?{channel:process.env.CHANNEL}:{}),args:["--autoplay-policy=no-user-gesture-required"]});
const errors=[];
async function visit(subject){
 const page=await browser.newPage({viewport:{width:1120,height:850},deviceScaleFactor:1});
 page.on("pageerror",e=>errors.push(e.message));
 page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
 await page.addInitScript(()=>{window.played=[];document.addEventListener("playing",e=>{if(e.target instanceof HTMLMediaElement)window.played.push(e.target.currentSrc)},true);
 const original=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(){return original.call(this).then(()=>{window.played.push(this.currentSrc);});};});
 await page.goto(base);await page.getByRole("button",{name:"Open the notebook"}).click();
 if(subject==="stall"){await page.waitForTimeout(650);await page.screenshot({path:join(out,"01-theatre-opening.png")});}
 const title=subject==="stall"?"Amrood ki Dukaan":"Pani ka Jadoo";
 await page.getByRole("button",{name:new RegExp(title)}).click();
 const line=subject==="stall"?"That’s nine.":"Oh! Did the water come";
 await page.getByText(line,{exact:false}).waitFor({timeout:90000});
 await page.screenshot({path:join(out,subject==="stall"?"02-stall-mid-scene.png":"03-cold-spoon.png")});
 await page.getByRole("heading",{name:"Curtain call"}).waitFor({timeout:90000});
 const played=await page.evaluate(()=>[...new Set(window.played.filter(x=>x.includes("/theatre/")).map(x=>x.split("/").at(-1)))]);
 for(const clip of subject==="stall"?["market","price","mistake","halt","five","count5","pair","count9","back","seven","bow"]:["sign","leak","test","warm","cold","air","vapour","cooling","droplets","dry"])assert(played.includes(clip+".mp3"),"Missing playback "+clip);
 if(subject==="stall"){
  await page.getByRole("button",{name:"₹50 customer",exact:true}).click();
  await page.getByRole("button",{name:"Tilli",exact:true}).click();
  await page.screenshot({path:join(out,"04-playbill-shelf.png")});
  await page.reload();await page.getByRole("button",{name:"Open the notebook"}).click();
  await page.getByRole("button",{name:/₹50 customer/}).click();
  await page.getByRole("img",{name:/paid ₹50.*Seller: Tilli/}).waitFor();
  const delay=await page.evaluate(async()=>{
    const button=[...document.querySelectorAll("button")].find(b=>b.textContent.includes("Stop / Bas"));
    const start=performance.now();button.click();
    await new Promise(resolve=>{function frame(){if(document.querySelector(".closed-book"))resolve();else requestAnimationFrame(frame)}frame();});return performance.now()-start;
  });
  assert(delay<300,"Stop took "+delay+" ms");console.log("Button to closed notebook:",Math.round(delay),"ms");
 }else{
  await page.getByRole("link",{name:"Parent note"}).click();await page.getByText("Watched the scene").waitFor();
  await page.getByRole("button",{name:"ಕನ್ನಡ"}).click();assert((await page.locator("audio").getAttribute("src")).endsWith("-kn.mp3"));
 }
 console.log(subject,"complete:",played.length,"distinct clips");
 await page.close();
}
try{await Promise.all([visit("stall"),visit("water")]);assert.deepEqual(errors,[]);console.log("Zero browser console errors.");}finally{await browser.close();}

