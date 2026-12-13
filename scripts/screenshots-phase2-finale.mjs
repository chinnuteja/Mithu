// Adult test fixtures only. The browser captures a test tone; the HTTP boundary
// returns a typed direction. The stage, layouts, engine, and saved evidence are real.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {mkdir} from "node:fs/promises";
import {join} from "node:path";

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||"playwright");
const base=process.argv[2]||"http://localhost:3168";
const output=process.argv[3]||"docs/screens/finale";
await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHANNEL||undefined,args:["--autoplay-policy=no-user-gesture-required"]});

async function phone(width,height,reducedMotion="no-preference"){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion});
  const errors=[],responses=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.addInitScript(()=>{
    const tracks=[];
    let context,target;
    navigator.mediaDevices.getUserMedia=async()=>{
      if(context&&context.state!=="closed")await context.close();
      context=new AudioContext();
      await context.resume();
      target=context.createMediaStreamDestination();
      tracks.push(target.stream.getAudioTracks()[0]);
      return target.stream;
    };
    window.micTracks=()=>tracks.map(track=>track.readyState);
    window.speakFixture=()=>{
      const osc=context.createOscillator(),gain=context.createGain();
      gain.gain.value=.08;
      osc.frequency.value=183;
      osc.connect(gain).connect(target);
      osc.start();
      osc.stop(context.currentTime+.43);
    };
  });
  await page.route("**/api/theatre",route=>{
    const body=route.request().postDataBuffer()?.toString("latin1")??"";
    if(body.includes('name="action"\r\n\r\nstart'))return route.fulfill({json:{token:"finale-browser-fixture"}});
    assert.ok(!body.includes('name="explain"'),"STT-only browser must not upload a Teach answer");
    const next=responses.shift();
    assert.ok(next,"Each test microphone turn must have an expected result");
    return route.fulfill({json:{decision:next,trace:{source:"fixture",understandingMs:1}}});
  });
  const button=name=>page.getByRole("button",{name,exact:true});
  const speak=async(cue)=>{
    responses.push({intent:cue.action==="stop"?"navigate":"action",layer:"local",cue});
    await page.evaluate(()=>window.speakFixture());
  };
  const mic=async()=>{
    await button("Turn the mic on").click();
    await button("Mic on. Tap to turn the mic off.").waitFor();
  };
  const released=async()=>{
    await page.waitForFunction(()=>window.micTracks().length&&window.micTracks().every(state=>state==="ended"));
  };
  const open=async()=>{
    await button("Open the book").click();
    await page.locator(".feature-ticket:not([disabled])").waitFor();
  };
  const choose=async(name)=>{
    const featured=page.locator(".feature-ticket").filter({hasText:name});
    if(await featured.count())await featured.click();
    else{
      await button("More shows").click();
      await page.getByRole("dialog",{name:"More shows"}).getByRole("button",{name:new RegExp(name)}).click();
    }
    await page.getByRole("heading",{name,exact:true}).waitFor();
  };
  const visit=()=>page.evaluate(()=>Object.entries(localStorage).filter(([key])=>key.endsWith("idea-evidence.v1"))
    .flatMap(([,value])=>JSON.parse(value)).at(-1));
  const snap=name=>page.screenshot({path:join(output,name),animations:"disabled"});
  async function layout(){
    const size=await page.evaluate(()=>{
      const dock=document.querySelector(".stage-bar"),stop=dock?.querySelector(".stop");
      const {innerWidth:w,innerHeight:h}=window,box=stop?.getBoundingClientRect();
      return {over:document.documentElement.scrollWidth>w,stop:box?{top:box.top,bottom:box.bottom,left:box.left,right:box.right,width:box.width,height:box.height}:null,w,h};
    });
    assert.equal(size.over,false,"Horizontal overflow");
    if(size.stop){
      const {top,bottom,left,right,width,height}=size.stop;
      assert.ok(top>=0&&bottom<=size.h&&left>=0&&right<=size.w&&width>=44&&height>=44,"Stop must stay visible and within reach "+JSON.stringify(size));
    }
  }
  return {page,errors,button,speak,mic,released,open,choose,visit,snap,layout};
}

try{
  const p=await phone(390,844);
  const {page,button,speak,mic,released,open,choose,visit,snap,layout}=p;
  await page.goto(base+"/?mode=live");
  assert.equal(await page.getByRole("textbox").count(),0);
  await snap("01-open-the-book.png");
  await open();
  assert.equal(await page.locator(".feature-ticket").count(),1);
  await snap("02-todays-show.png");
  await button("More shows").click();
  const shelf=page.getByRole("dialog",{name:"More shows"});
  assert.equal(await shelf.locator(".show-card").count(),6);
  assert.equal(await shelf.getByText(/Draft preview/).count(),4);
  await page.keyboard.press("Escape");
  await shelf.waitFor({state:"hidden"});
  await choose("Guava Shop");
  await layout();
  await mic();
  await speak({action:"goal",direction:"give",amount:9});
  await page.getByRole("img",{name:/₹9 in Chikki’s hand/}).waitFor();
  assert.equal(await button("Teach Mithu").isVisible(),false);
  await speak({action:"take",amount:2});
  await button("Teach Mithu").click();
  await released();
  await page.getByText("Tell someone how you checked", {exact:false}).waitFor();
  assert.ok(await button("Turn the mic on").isDisabled());
  assert.equal(await page.locator(".flagship-dialogue .caption-chit").count(),0);
  await snap("03-teach-mithu.png");
  const secondVoice=page.waitForResponse(response=>response.url().includes("/second-shop-ask-en.mp3")&&response.ok());
  await button("Let Mithu try").click();
  await secondVoice;
  await page.getByRole("heading",{name:"Mithu’s second try"}).waitFor();
  await page.getByRole("img",{name:/Price ₹15, paid ₹20, ₹0/}).waitFor();
  assert.equal(await button("Bow Time").isVisible(),false);
  await page.getByText("What change should I give back?",{exact:false}).waitFor();
  await layout();
  await snap("04-new-customer.png");
  await mic();
  await speak({action:"give",amount:2});
  await page.getByRole("img",{name:/₹2 in Chikki’s hand/}).waitFor();
  assert.equal(await button("Bow Time").isVisible(),false);
  await speak({action:"give",amount:2});
  await page.getByRole("img",{name:/₹4 in Chikki’s hand/}).waitFor();
  await speak({action:"give",amount:1});
  await page.getByText("₹20 − ₹15 = ₹5",{exact:true}).waitFor();
  await layout();
  await snap("05-mithu-gets-it.png");
  await button("Bow Time").click();
  await released();
  const shop=await visit();
  assert.ok(shop.rows.some(row=>row.idea==="exact-change"&&row.action==="alone"));
  assert.ok(!shop.rows.some(row=>row.explanation));
  await button("Back to Show Cards").click();
  await choose("Magic Spoon");
  await button("Warm spoon").click();
  await button("Cold spoon").click();
  await button("Teach Mithu").click();
  await button("Let Mithu try").click();
  await page.getByRole("img",{name:/No observations yet/}).waitFor();
  assert.equal(await page.locator(".cup-drop").count(),0);
  await snap("06-predict-before-the-reveal.png");
  await mic();
  await speak({action:"cold"});
  await page.getByRole("img",{name:/Drops on the cold cup/}).waitFor();
  assert.equal(await page.locator(".cup-drop").count(),4);
  await page.getByText("Drops on the cold cup!",{exact:false}).waitFor();
  await snap("07-drops-from-the-air.png");
  await speak({action:"stop"});
  await released();
  const science=await visit();
  assert.ok(science.rows.some(row=>row.idea==="notice-droplets"&&row.action==="alone"));
  assert.deepEqual(p.errors,[]);
  console.log("390 × 844: cover, catalogue, shop, second deal by voice, no fabricated grade, cup prediction, spoken Stop and genuine evidence");

  for(const [width,height] of [[320,640],[360,760]]){
    const small=await phone(width,height,"reduce");
    await small.page.goto(base+"/?mode=offline");
    await small.open();
    await small.layout();
    await small.choose("Magic Spoon");
    await small.button("Warm spoon").click();
    await small.button("Cold spoon").click();
    await small.button("Teach Mithu").click();
    await small.layout();
    await small.button("Let Mithu try").click();
    await small.layout();
    await small.button("Predict warm cup").click();
    await small.page.getByRole("img",{name:/Drops on the cold cup/}).waitFor();
    await small.page.getByText("Look at the cold cup.",{exact:false}).waitFor();
    await small.button("Stop / Bas").click();
    const attempt=await small.visit();
    assert.ok(attempt.rows.some(row=>row.idea==="notice-droplets"&&row.action==="watched"));
    assert.deepEqual(small.errors,[]);
    console.log(width+" × "+height+": reduced motion, Stop stays within reach, keyless wrong prediction records observation only");
    await small.page.close();
  }
}finally{await browser.close();}
