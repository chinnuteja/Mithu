import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {mkdir} from "node:fs/promises";
import {join} from "node:path";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||"playwright");
const base=process.argv[2]||"http://localhost:3160";
const out=process.argv[3]||"docs/screens/phase6";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHANNEL||undefined,args:["--autoplay-policy=no-user-gesture-required"]});
try {
  const page=await browser.newPage({viewport:{width:360,height:760},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("console",entry=>{if(entry.type()==="error")errors.push(entry.text());});
  await page.addInitScript(()=>{
    const tracks=[];let ctx,target;
    navigator.mediaDevices.getUserMedia=async()=>{
      if(ctx&&ctx.state!=="closed")await ctx.close();
      ctx=new AudioContext();target=ctx.createMediaStreamDestination();await ctx.resume();
      tracks.push(target.stream.getAudioTracks()[0]);return target.stream;
    };
    window.readTestTracks=()=>tracks.map(track=>track.readyState);
    window.answerTestQuestion=()=>{
      const oscillator=ctx.createOscillator(),gain=ctx.createGain();
      oscillator.frequency.value=183;gain.gain.value=.08;
      oscillator.connect(gain).connect(target);oscillator.start();oscillator.stop(ctx.currentTime+.44);
    };
  });
  let explanationPosts=0, spokenCue, homePosts;
  page.on("request",request=>{if(homePosts&&request.method()==="POST")homePosts.push(new URL(request.url()).pathname);});
  await page.route("**/api/theatre",async route=>{
    const form=route.request().postDataBuffer()?.toString("latin1")??"";
    if(form.includes('name="action"\r\n\r\nstart'))return route.fulfill({json:{token:"phase6-browser-fixture"}});
    if(form.includes('name="explain"\r\n\r\nsequence-talk')){
      explanationPosts++;
      return route.fulfill({json:{grade:{label:"said",mask:3,misconception:null}}});
    }
    if(spokenCue){
      const cue=spokenCue;spokenCue=undefined;
      return route.fulfill({json:{decision:{intent:"action",layer:"local",cue}}});
    }
    return route.fulfill({json:{decision:{intent:"unclear",layer:"repair"}}});
  });
  const button=name=>page.getByRole("button",{name,exact:true});
  const heading=name=>page.getByRole("heading",{name,exact:true});
  const width=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360),"No horizontal scroll at 360px");
  const snap=async name=>{await width();await page.screenshot({path:join(out,name),fullPage:true});};
  const open=()=>button("Open the book").click();
  const choose=async title=>{
    if(!await page.getByRole("dialog",{name:"More shows"}).isVisible())await button("More shows").click();
    await page.getByRole("button",{name:new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"))}).click();
    await heading(title).waitFor();await width();
    assert.ok(await page.locator(".chapter-show .caption-chit div").last().evaluate(el=>el.clientWidth>200),"Caption text has room to wrap normally");
  };
  const ended=async label=>{
    const tracks=await page.evaluate(()=>window.readTestTracks());
    assert.ok(tracks.length>0&&tracks.every(state=>state==="ended"),`${label}: ${tracks.join(",")}`);
  };
  const stop=async()=>{await button("Stop / Bas").click();await button("Open the book").waitFor();await ended("Tap Stop");};
  const say=async cue=>{spokenCue=cue;await page.evaluate(()=>window.answerTestQuestion());};
  const micOn=async()=>{await button("Turn the mic on").click();await button("Mic on. Tap to turn the mic off.").waitFor();};

  await page.goto(base+"/?mode=live",{waitUntil:"networkidle"});
  await button("Notebooks").click();
  await button("Pick leaf").click();
  await page.getByLabel("Class",{exact:true}).selectOption("5");
  await open();
  await button("More shows").click();
  const first=page.getByRole("region",{name:"Class 5 shows"});
  const remaining=page.getByRole("region",{name:"Other shows"});
  assert.equal(await first.getByRole("button").count(),3);
  assert.equal(await remaining.getByRole("button").count(),3);
  await snap("03-six-show-cards.png");

  await choose("Talking Toys");
  await button("Drum says hello").click();
  await button("Kite replies").click();
  await snap("04-talking-toys.png");
  await button("Play together").click();
  await button("Kite thanks Drum").click();
  await button("Teach Mithu").click();
  await snap("08-teach-mithu.png");
  await micOn();
  await page.evaluate(()=>window.answerTestQuestion());
  await page.getByText("Now I can explain it. Thank you!",{exact:true}).waitFor();
  await button("Back to the stage").click();
  await stop();
  assert.equal(explanationPosts,1);

  await open();await choose("Taking Charge of Waste");await micOn();
  await button("I’ll do it").click();await button("See Mithu’s try").click();
  await page.getByText(/tries to put the food peel/).waitFor();
  await button("Banana peel").click();await button("Recycle").click();
  await page.getByText(/Group does not match the rule/).waitFor();
  await button("Compost").click();
  await button("Clean paper").click();await button("Recycle").click();
  await button("Clean jar").click();await button("Use again").click();
  await snap("05-taking-charge-of-waste.png");await stop();

  await open();await choose("Maps and Locations");await micOn();
  await page.getByLabel("Steps",{exact:true}).selectOption("2");await button("East").click();await button("South").click();
  await page.getByText("The scene is ready for its bow.",{exact:true}).waitFor();
  await snap("06-maps-and-locations.png");await stop();

  await open();await choose("The Decision of the Panchayat");await micOn();
  await button("Hear both neighbours").click();await button("Take turns").click();
  await snap("07-panchayat.png");
  await button("Because both get a turn").click();await stop();

  await open();await micOn();
  await say({action:"show",scene:"maps-and-locations"});
  await heading("Maps and Locations").waitFor();
  await button("Mic on. Tap to turn the mic off.").waitFor();
  const handoff=await page.evaluate(()=>window.readTestTracks());
  assert.equal(handoff.at(-1),"live");
  assert.ok(handoff.slice(0,-1).every(state=>state==="ended"));
  await say({action:"stop"});await button("Open the book").waitFor();await ended("Spoken Stop");

  await open();await choose("Talking Toys");await micOn();
  await button("I’ll do it").click();await page.getByRole("button",{name:/Bow Time/}).click();
  await heading("Bow Time").waitFor();await ended("Bow Time");
  await button("Back to Show Cards").click();await micOn();
  homePosts=[];
  await button("Home Show").click();await heading("Home Show").waitFor();await ended("Home Show");
  await width();await page.setViewportSize({width:844,height:390});
  await page.getByText("Mic off",{exact:false}).waitFor();await button("Drum says hello").click();
  assert.deepEqual(homePosts,[]);homePosts=undefined;
  await button("← Back").click();await page.setViewportSize({width:360,height:760});

  await choose("Maps and Locations");await micOn();
  await page.evaluate(()=>{
    Object.defineProperty(document,"visibilityState",{value:"hidden",configurable:true});
    Object.defineProperty(document,"hidden",{value:true,configurable:true});
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.visibilityState;delete document.hidden;
  });
  await button("Open the book").waitFor();await ended("Hidden page");
  await open();await choose("The Decision of the Panchayat");await micOn();
  await button("Grown-ups").click();
  await page.getByRole("link",{name:"Parent voice note"}).click();
  await page.waitForURL("**/parent");await width();await ended("Parent navigation");
  await heading("The Decision of the Panchayat").waitFor();

  assert.deepEqual(errors,[]);
  console.log("Six Show Cards, all four recipes, Teach Mithu, mic teardown and upload-free landscape Home Show passed. No 360 px overflow or console errors.");
}finally {await browser.close();}
