// npm run demo:check [-- --no-build]
// Headless phone checks (390 × 844) against the production standalone build, started the same way as
// `npm run fallback`. No provider is ever contacted: every server runs with outbound network refused,
// and no real key is used.
//
// (a) Guava Shop by voice, including Mithu's second try.
// (b) Off-script inputs from the mithu-probes.mjs set, spoken through the mic.
// (c) Provider failure and network off: STT failing, 429, 410, a dropped request, no keys at all,
//     and Watch plus touch play with every non-local request blocked.
//
// How voice is exercised: the browser's mic is a test tone. For (a) and (b) the /api/theatre reply is
// produced in this script by the real local router (routeLocal) for a known transcript, exactly as the
// server does when model routing is off. Speech-to-text itself is therefore NOT tested here.
// In (c) the requests reach the real server, whose speech-to-text call fails because the network is off.
// Needs the playwright package (set PLAYWRIGHT_PATH if it is not installed here). Uses installed Chrome when
// present, otherwise Playwright's Chromium; CHANNEL overrides (CHANNEL= forces the bundled browser).
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
import {prepareBuild,root,startServer} from "./standalone.mjs";

const src=file=>import(pathToFileURL(join(root,"src",file)).href);
const {routeLocal}=await src("lib/voice/router.ts");
const {allPacks}=await src("packs/library.ts");
const {explainMentions}=await src("lib/storyFlow.ts");
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||"playwright");

const build=!process.argv.includes("--no-build");
prepareBuild({build});
const scratch=mkdtempSync(join(tmpdir(),"mithu-demo-check-"));
// Outbound network refused for the whole server process: any provider call fails as if offline.
const offline={NODE_USE_ENV_PROXY:"1",HTTPS_PROXY:"http://127.0.0.1:9",HTTP_PROXY:"http://127.0.0.1:9",NO_PROXY:"localhost,127.0.0.1"};
const noModel={LLM_API_KEY:"",LLM_PROVIDER:"",LLM_MODEL:""};
// A placeholder key turns speech-to-text on; it can never reach Sarvam because the network is refused.
const voice=startServer({port:3241,db:join(scratch,"voice.sqlite"),env:{...offline,...noModel,SARVAM_API_KEY:"demo-check-placeholder"}},"ignore");
const keyless=startServer({port:3242,db:join(scratch,"keyless.sqlite"),env:{...offline,...noModel,SARVAM_API_KEY:""}},"ignore");
await Promise.all([voice.ready(),keyless.ready()]);

const results=[];
// Prefer installed Chrome (what phones and presenters run). Playwright's bundled Chromium crashes the tab
// when the keyless mic probes on-device speech recognition; installed Chrome does not.
const launchArgs={args:["--autoplay-policy=no-user-gesture-required"]};
const channel=process.env.CHANNEL??"chrome";
const browser=await chromium.launch({...launchArgs,channel}).catch(()=>chromium.launch(launchArgs));
console.log("Browser:",browser.browserType().name(),browser.version(),channel==="chrome"&&!process.env.CHANNEL?"(installed Chrome if found)":"");
const notes=[];

async function phone(base,{fixture=false}={}){
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const page=await context.newPage();
  const errors=[],external=[],failedLocal=[],queue=[];
  let served=0,starts=0;
  page.on("pageerror",error=>errors.push(error.message));
  // A clip cut short by the next line is aborted on purpose; anything else that fails, or answers 4xx/5xx, is a fault.
  page.on("requestfailed",request=>{const url=new URL(request.url()),why=request.failure()?.errorText;
    if(url.hostname==="localhost"&&!url.pathname.endsWith("/api/theatre")&&why!=="net::ERR_ABORTED")failedLocal.push(url.pathname+" "+why);});
  page.on("response",response=>{const url=new URL(response.url());
    if(url.hostname==="localhost"&&!url.pathname.endsWith("/api/theatre")&&response.status()>=400)failedLocal.push(url.pathname+" HTTP "+response.status());});
  // Network off for the page: anything that is not this laptop is refused.
  await context.route(url=>url.hostname!=="localhost",route=>{external.push(route.request().url());return route.abort("internetdisconnected");});
  await page.addInitScript(()=>{
    const tracks=[];let audio,target;
    navigator.mediaDevices.getUserMedia=async()=>{
      if(audio&&audio.state!=="closed")await audio.close();
      audio=new AudioContext();await audio.resume();
      target=audio.createMediaStreamDestination();
      tracks.push(target.stream.getAudioTracks()[0]);
      return target.stream;
    };
    window.micTracks=()=>tracks.map(track=>track.readyState);
    window.speakTone=()=>{
      const osc=audio.createOscillator(),gain=audio.createGain();
      gain.gain.value=.08;osc.frequency.value=183;
      osc.connect(gain).connect(target);osc.start();osc.stop(audio.currentTime+.43);
    };
  });
  // Replace only speech-to-text: the transcript is known, the decision comes from the real router.
  let override=null;
  await page.route("**/api/theatre",route=>{
    const body=route.request().postDataBuffer()?.toString("latin1")??"";
    const field=name=>body.match(new RegExp(`name="${name}"\\r\\n\\r\\n([^\\r]*)\\r\\n`))?.[1];
    if(field("action")==="start"){starts++;return override?.start?override.start(route):fixture?route.fulfill({json:{token:"demo-check-"+starts}}):route.continue();}
    if(override?.audio)return override.audio(route);
    if(!fixture)return route.continue();
    assert.ok(!body.includes('name="explain"'),"With grading off, no explanation audio may be uploaded");
    const next=queue.shift();
    assert.ok(next,"Unexpected mic turn");
    const scene=field("scene"),position=field("position");
    // A story explanation returns only which ideas were mentioned, exactly as the server does. Never the words.
    if(field("hear")==="explain"){
      const sale=position?JSON.parse(position):{},stop=routeLocal(next.words,{scope:scene,language:"en"});
      served++;
      if(stop.cue?.action==="stop")return route.fulfill({json:{cue:stop.cue,trace:{source:"fixture",understandingMs:0}}});
      return route.fulfill({json:{heard:next.words.trim().length>0,mentions:explainMentions(scene,next.words,{price:sale.price,paid:sale.paid}),trace:{source:"fixture",understandingMs:0}}});
    }
    const decision=routeLocal(next.words,{scope:scene,language:next.language??field("language")??"en",
      hints:allPacks[scene]?.voiceHints,state:position?JSON.parse(position):undefined});
    served++;
    return route.fulfill({json:{cue:decision.cue??null,decision,trace:{source:"fixture",understandingMs:0}}});
  });
  const button=(name,exact=true)=>page.getByRole("button",{name,exact});
  const wait=ms=>page.waitForTimeout(ms);
  const api={page,errors,external,failedLocal,button,wait,
    get starts(){return starts;},
    setOverride(next){override=next;},
    async say(words,language){
      const before=served;queue.push({words,language});
      await page.evaluate(()=>window.speakTone());
      const until=Date.now()+8000;
      while(served===before){if(Date.now()>until)throw new Error("No mic turn reached the server for: "+words);await wait(50);}
      await wait(1100);
    },
    async tone(){await page.evaluate(()=>window.speakTone());},
    // Story beats are spoken lines with real clip lengths, so they get a generous wait.
    line:(text,timeout=30_000)=>page.getByText(text,{exact:false}).first().waitFor({timeout}),
    mood:(who,mood)=>page.locator(`.cast.${who}.mood-${mood}`).first().waitFor({timeout:15_000}),
    receipt:async()=>(await page.evaluate(()=>Object.entries(localStorage).filter(([key])=>key.endsWith("idea-evidence.v1")).flatMap(([,value])=>JSON.parse(value)))).at(-1)?.receipt,
    mic:async()=>{await button("Turn the mic on").click();await button("Mic on. Tap to turn the mic off.").waitFor();},
    micOn:()=>button("Mic on. Tap to turn the mic off.").isVisible(),
    released:async()=>{await page.waitForFunction(()=>window.micTracks().length>0&&window.micTracks().every(s=>s==="ended"),null,{timeout:5000});},
    tracks:()=>page.evaluate(()=>window.micTracks()),
    open:async()=>{await button("Open the book").click();await page.locator(".feature-ticket:not([disabled])").waitFor();},
    async choose(name){
      const featured=page.locator(".feature-ticket").filter({hasText:name});
      if(await featured.count())await featured.click();
      else{await button("More shows").click();await page.getByRole("dialog",{name:"More shows"}).getByRole("button",{name:new RegExp(name)}).click();}
      await page.getByRole("heading",{name,exact:true}).waitFor();
    },
    stage:()=>page.getByRole("img",{name:/^(Guava Shop|Magic Spoon|Cup comparison|Two empty cups)/}).getAttribute("aria-label"),
    visits:()=>page.evaluate(()=>Object.entries(localStorage).filter(([key])=>key.endsWith("idea-evidence.v1")).flatMap(([,value])=>JSON.parse(value))),
    async layout(){
      const size=await page.evaluate(()=>{const stop=document.querySelector(".stage-bar .stop")?.getBoundingClientRect();
        return {over:document.documentElement.scrollWidth>innerWidth,stop:stop&&{top:stop.top,bottom:stop.bottom,h:innerHeight}};});
      assert.equal(size.over,false,"Horizontal overflow at 390 px");
      if(size.stop)assert.ok(size.stop.top>=0&&size.stop.bottom<=size.stop.h,"Stop must stay on screen");
    },
    close:()=>context.close(),
  };
  return api;
}

async function scenario(name,run){
  if(process.env.DEMO_ONLY&&!new RegExp(process.env.DEMO_ONLY).test(name))return;
  const started=Date.now();
  try{await run();results.push({name,ok:true,ms:Date.now()-started});console.log("PASS",name);}
  catch(error){results.push({name,ok:false,ms:Date.now()-started,error:error.message.split("\n")[0]});console.log("FAIL",name,"\n    "+error.message.split("\n").slice(0,3).join("\n    "));}
}
const clean=p=>{assert.ok(!p.errors.length,"Browser errors: "+p.errors.join(" | "));assert.ok(!p.failedLocal.length,"Local requests failed: "+[...new Set(p.failedLocal)].join(" | "));};

// ---------------------------------------------------------------- (a)
await scenario("(a) Guava Shop by voice: too much and fixed, Teach Mithu out loud, second try, Mithu's slip, finale",async()=>{
  const p=await phone(voice.url,{fixture:true});
  await p.page.goto(voice.url+"/?mode=live");
  assert.equal(await p.page.getByRole("textbox").count(),0,"No typing needed to start");
  await p.open();
  await p.button("More shows").click();
  const shelf=p.page.getByRole("dialog",{name:"More shows"});
  assert.equal(await shelf.locator(".show-card").count(),6,"Six shows");
  assert.equal(await shelf.getByText(/Draft preview/).count(),4,"Four drafts");
  await p.page.keyboard.press("Escape");await shelf.waitFor({state:"hidden"});
  await p.choose("Guava Shop");await p.layout();
  await p.line("How much should I give back?");
  await p.mic();
  await p.say("give her nine");
  await p.page.getByRole("img",{name:/₹9 in Chikki’s hand/}).waitFor();
  await p.line("I lost money from my shop!");await p.mood("mithu","sad");
  assert.equal(await p.page.locator(".m-tears").count()>0,true,"Mithu cries a little");
  assert.equal(await p.page.getByText("Exactly right!").count(),0,"₹9 is not a finished sale");
  await p.line("Can you fix it?");
  await p.say("take back two");
  await p.page.getByRole("img",{name:/₹7 in Chikki’s hand/}).waitFor();
  await p.line("₹20 − ₹13 = ₹7");await p.mood("chikki","happy");
  assert.equal(await p.button("Teach Mithu").count(),0,"Teach Mithu needs no button");
  await p.line("how did you know it was seven?");
  await p.say("twenty minus thirteen is seven");
  await p.line("twenty minus thirteen is seven! I get it!");
  await p.page.getByRole("heading",{name:"Mithu’s second try"}).waitFor({timeout:30_000});
  await p.page.getByRole("img",{name:/Price ₹15, paid ₹20, ₹0/}).waitFor();
  await p.layout();
  await p.line("What change should I give back?");
  await p.say("give five");
  await p.line("₹20 − ₹15 = ₹5");await p.line("You taught me that!");
  await p.page.getByRole("heading",{name:"Mithu tries alone"}).waitFor({timeout:30_000});
  await p.page.getByRole("img",{name:/Price ₹17, paid ₹20, ₹5 in/}).waitFor({timeout:30_000});
  await p.line("is that right?");await p.mood("chikki","upset");
  await p.layout();
  await p.say("take back two");
  await p.line("₹20 − ₹17 = ₹3");await p.line("Thank you, teacher!");
  await p.line("You helped Mithu with 3 customers!");
  await p.button("Back to Show Cards").waitFor({timeout:30_000});
  await p.released();
  const settled=(await p.visits()).length,tracks=(await p.tracks()).length;
  await p.wait(1500);
  assert.equal((await p.visits()).length,settled,"Nothing is recorded after the show ends");
  assert.equal((await p.tracks()).length,tracks,"The mic does not reopen by itself");
  const shop=(await p.visits()).at(-1);
  assert.ok(shop.rows.some(row=>row.idea==="exact-change"&&row.action==="alone"),"Exact change credited after give nine, take back two");
  assert.ok(!shop.rows.some(row=>row.explanation),"No explanation grade without a model");
  const receipt=await p.receipt();
  assert.equal(receipt?.first?.fixed,true,"Give nine then take back two is a correction, not a first-try success");
  assert.equal(receipt?.second?.fixed,undefined,"The second sale was right first time");
  assert.deepEqual([receipt?.third?.price,receipt?.third?.change],[17,3],"Mithu's slip was caught and fixed");
  assert.deepEqual(receipt?.explained,{heard:true,mentions:["price","payment","change","subtract"]},"Only the mentioned ideas are kept");
  assert.ok(!JSON.stringify(await p.page.evaluate(()=>({...localStorage}))).includes("minus thirteen"),"The spoken words are not stored");
  clean(p);await p.close();
});

// ---------------------------------------------------------------- (b)
const holds=[["don't give her five"],["give five, no, two"],["give five instead of two"],["give 2.5"],["give -5"],
  ["can I give her five?"],["give two five rupee coins"],["पाँच मत दो","hi"],["paanch mat do","hi"],["take back one"],["teach Mithu"]];
await scenario("(b) Off-script probes: "+holds.length+" no-move inputs, a two-way choice, Hindi and Kannada moves, “give five bas”",async()=>{
  const p=await phone(voice.url,{fixture:true});
  await p.page.goto(voice.url+"/?mode=live");
  await p.open();
  await p.mic();
  await p.say("Guava Shop");
  await p.page.getByRole("heading",{name:"Guava Shop",exact:true}).waitFor();
  await p.button("Mic on. Tap to turn the mic off.").waitFor();
  const start=await p.stage(),visits=(await p.visits()).length;
  for(const [words,language] of holds){
    await p.say(words,language);
    assert.equal(await p.stage(),start,`“${words}” must not move anything`);
    assert.equal(await p.page.getByText("Exactly right!").count(),0,`“${words}” must not finish the sale`);
    assert.equal((await p.visits()).length,visits,`“${words}” must not record evidence`);
    assert.ok(await p.micOn(),`Mic stays open after “${words}”`);
  }
  await p.say("give two or five");
  const choice=p.page.getByRole("group",{name:"This one, or this one?"});
  await choice.waitFor();
  assert.equal(await choice.getByRole("button").count(),2,"Two choices offered");
  assert.equal(await p.stage(),start,"Offering a choice moves nothing");
  await p.say("paanch rupaye do","hi");
  await p.page.getByRole("img",{name:/₹5 in Chikki’s hand/}).waitFor();
  assert.equal(await choice.count(),0,"A different action clears the stale choice");
  await p.say("ಐದು ರೂಪಾಯಿ ಕೊಡು","kn");
  await p.page.getByRole("img",{name:/₹10 in Chikki’s hand/}).waitFor();
  await p.say("give five bas");
  await p.button("Open the book").waitFor();
  await p.released();
  const shop=(await p.visits()).at(-1);
  assert.ok(!shop.rows.some(row=>row.idea==="exact-change"&&row.action!=="watched"),"No exact-change credit");
  const water=await phone(voice.url,{fixture:true});
  await water.page.goto(voice.url+"/?mode=live");
  await water.open();await water.choose("Magic Spoon");await water.mic();
  const dry=await water.stage();
  await water.say("don't put the cold spoon");
  assert.equal(await water.stage(),dry,"“don't put the cold spoon” must not move the spoon");
  await water.say("put the cold spoon");
  await water.page.getByRole("img",{name:/Cold spoon in its slot with drops/}).waitFor();
  await water.button("Stop / Bas").click();
  await water.released();
  clean(p);clean(water);await p.close();await water.close();
});

// ---------------------------------------------------------------- (c)
await scenario("(c1) Speech-to-text failing (network off at the server, no LLM key): honest retry, touch finishes the sale and Mithu asks to be taught",async()=>{
  const status=await (await fetch(voice.url+"/api/status")).json();
  assert.deepEqual([status.transcription,status.modelRouting,status.grading,status.mock],[true,false,false,false]);
  const p=await phone(voice.url);
  await p.page.goto(voice.url+"/?mode=live");
  await p.open();await p.choose("Guava Shop");await p.mic();
  const start=await p.stage();
  for(let attempt=1;attempt<=2;attempt++){
    const reply=p.page.waitForResponse(r=>r.url().endsWith("/api/theatre")&&r.request().postDataBuffer()?.toString("latin1").includes('name="file"'));
    await p.tone();
    assert.equal((await reply).status(),503,"The server reports that it could not hear");
    await p.wait(900);
    assert.equal(await p.stage(),start,"A failed turn moves nothing");
    assert.ok(await p.micOn(),"The mic stays open so the child can retry");
  }
  await p.page.getByRole("group",{name:"Tap choices"}).waitFor();
  await p.button("Give ₹5").click();await p.button("Give ₹2").click();
  await p.page.getByRole("img",{name:/₹7 in Chikki’s hand/}).waitFor();
  // Tapping the props after two missed turns clears the tap-choices panel, so the story carries on.
  await p.page.getByRole("group",{name:"Tap choices"}).waitFor({state:"detached"});
  await p.line("₹20 − ₹13 = ₹7");await p.line("how did you know it was seven?");
  await p.button("Stop / Bas").click();
  await p.button("Open the book").waitFor();
  await p.released();
  assert.ok((await p.visits()).at(-1).rows.some(row=>row.idea==="exact-change"&&row.action!=="watched"),"Touch play still records exact change");
  clean(p);await p.close();
});

for(const [label,status,name,hint] of [["(c2) Voice busy (429)",429,"Voice busy","Tap a prop or retry"],["(c3) Request lost (network drop)",0,"Voice offline","Tap the props"],["(c4) Scene expired (410)",410,"Mic off","Tap to reconnect"]]){
  await scenario(label+": mic released, nothing moves, touch continues",async()=>{
    const p=await phone(voice.url,{fixture:true});
    p.setOverride({audio:route=>status?route.fulfill({status,json:{error:"demo-check"}}):route.abort("internetdisconnected")});
    await p.page.goto(voice.url+"/?mode=live");
    await p.open();await p.choose("Guava Shop");await p.mic();
    const start=await p.stage(),starts=p.starts;
    await p.tone();
    await p.page.getByText(name,{exact:true}).waitFor();
    await p.page.getByText(hint,{exact:true}).waitFor();
    await p.released();
    assert.equal(await p.stage(),start,"Nothing moved");
    await p.button("Give ₹5").click();
    await p.page.getByRole("img",{name:/₹5 in Chikki’s hand/}).waitFor();
    if(status===410){
      p.setOverride(null);
      await p.mic();
      assert.equal(p.starts,starts+1,"A new scene token is requested only when the child reopens the mic");
    }
    await p.button("Stop / Bas").click();
    await p.released();
    clean(p);await p.close();
  });
}

await scenario("(c5) No keys and network off: Watch plays to Bow Time, touch play works, nothing leaves the laptop",async()=>{
  const status=await (await fetch(keyless.url+"/api/status")).json();
  assert.equal(status.transcription,false);
  const p=await phone(keyless.url);
  const audio=[];
  p.page.on("response",r=>{if(r.url().includes("/theatre/")&&/\.(mp3|m4a|ogg|wav)$/.test(new URL(r.url()).pathname))audio.push(r.status());});
  await p.page.goto(keyless.url+"/?mode=live");
  await p.open();await p.choose("Guava Shop");
  await p.page.locator(".modes-button").click();
  await p.button("Just watch",false).click();
  const labels=new Set();
  const until=Date.now()+180_000;
  while(!(await p.button("Back to Show Cards").isVisible())){
    if(Date.now()>until)throw new Error("Watch did not reach Bow Time in 3 minutes");
    const label=await p.page.getByRole("img",{name:/^Guava Shop\./}).getAttribute("aria-label",{timeout:1000}).catch(()=>null);
    if(label)labels.add(label.match(/₹\d+ in/)?.[0]);
    await p.wait(400);
  }
  assert.ok(labels.size>=3,"Watch moved the coins through several amounts: "+[...labels].join(", "));
  assert.ok(audio.length>0&&audio.every(s=>s===200||s===206),"Bundled audio played from this laptop");
  await p.button("Back to Show Cards").click();
  await p.choose("Guava Shop");
  await p.button("Give ₹5").click();await p.button("Give ₹2").click();
  await p.page.getByRole("img",{name:/₹7 in Chikki’s hand/}).waitFor();
  await p.button("Turn the mic on").click();
  await p.wait(600);
  await p.button("Stop / Bas").click();
  await p.button("Open the book").waitFor();
  if((await p.tracks()).length)await p.released();
  assert.deepEqual(p.external,[],"No request left the laptop");
  clean(p);await p.close();
  results.watch={labels:labels.size,audio:audio.length};
});

// ---------------------------------------------------------------- (d) story arcs
const timings={};
await scenario("(d1) Guava Shop, a confident child by voice from start to Bow Time (timed)",async()=>{
  const p=await phone(voice.url,{fixture:true});
  await p.page.goto(voice.url+"/?mode=live");
  await p.open();await p.choose("Guava Shop");
  const started=Date.now();
  await p.mic();
  await p.say("give seven");
  await p.line("₹20 − ₹13 = ₹7");
  await p.line("how did you know it was seven?");
  await p.say("I kept thirteen for the guava and gave back the rest");
  await p.line("I keep the price, and give back the rest! I get it!");
  await p.page.getByRole("img",{name:/Price ₹15, paid ₹20, ₹0/}).waitFor({timeout:30_000});
  await p.say("give five");
  await p.line("You taught me that!");
  await p.line("is that right?",45_000);
  await p.say("three");
  await p.line("₹20 − ₹17 = ₹3");
  await p.button("Back to Show Cards").waitFor({timeout:40_000});
  timings.shop=Date.now()-started;
  await p.released();
  const receipt=await p.receipt();
  assert.equal(receipt?.first?.fixed,undefined,"Give seven is a first-try success");
  assert.equal(receipt?.third?.change,3,"“Three” corrected Mithu's ₹5 to ₹3");
  assert.deepEqual(receipt?.explained?.mentions,["price","keep"]);
  clean(p);await p.close();
});
await scenario("(d2) Guava Shop: too little, Chikki is upset, the child gives more; a mumbled explanation gets one retry",async()=>{
  const p=await phone(voice.url,{fixture:true});
  await p.page.goto(voice.url+"/?mode=live");
  await p.open();await p.choose("Guava Shop");await p.mic();
  await p.say("give five");
  await p.page.getByRole("img",{name:/₹5 in Chikki’s hand/}).waitFor();
  await p.line("I paid twenty rupees for a thirteen rupee guava!",20_000);await p.mood("chikki","upset");
  assert.equal(await p.page.getByText("Exactly right!").count(),0,"₹5 is not a finished sale");
  await p.say("now two");
  await p.line("₹20 − ₹13 = ₹7");
  await p.line("how did you know it was seven?");
  await p.say("I don't know");
  await p.line("Can you say it again?");
  await p.say("banana");
  await p.line("That's okay! I'll watch you carefully");
  await p.page.getByRole("img",{name:/Price ₹15, paid ₹20, ₹0/}).waitFor({timeout:30_000});
  await p.button("Stop / Bas").click();
  await p.button("Open the book").waitFor();await p.released();
  const receipt=await p.receipt();
  assert.equal(receipt?.first?.fixed,true,"Five then two after Chikki's reminder is a correction");
  assert.deepEqual(receipt?.explained,{heard:true,mentions:[]},"Heard, but no key ideas: recorded as such, never as a grade");
  clean(p);await p.close();
});
await scenario("(d3) Stop during Teach Mithu: the mic is released and nothing more happens",async()=>{
  const p=await phone(voice.url,{fixture:true});
  await p.page.goto(voice.url+"/?mode=live");
  await p.open();await p.choose("Guava Shop");
  await p.button("Give ₹5").click();await p.button("Give ₹2").click();
  await p.line("how did you know it was seven?");
  await p.button("Mic on. Tap to turn the mic off.").waitFor({timeout:15_000});
  assert.ok(await p.page.getByText("Speak now!").count(),"The open mic is shown as listening");
  await p.button("Stop / Bas").click();
  await p.button("Open the book").waitFor();await p.released();
  const visits=(await p.visits()).length,tracks=(await p.tracks()).length;
  await p.wait(9000);
  assert.equal((await p.visits()).length,visits,"Nothing recorded after Stop");
  assert.equal((await p.tracks()).length,tracks,"The mic does not reopen");
  clean(p);await p.close();
});
await scenario("(d4) Magic Spoon by voice: both spoons, Teach Mithu, a right prediction, Mithu's slip caught, Bow Time (timed)",async()=>{
  const p=await phone(voice.url,{fixture:true});
  await p.page.goto(voice.url+"/?mode=live");
  await p.open();await p.choose("Magic Spoon");
  const started=Date.now();
  await p.line("Which spoon shall we try first?");
  await p.mic();
  await p.say("put the cold spoon");
  await p.line("Now try the other spoon");
  await p.say("warm spoon");
  await p.line("Drops only on the cold spoon!");
  await p.line("Why did drops come only on the cold spoon?");
  await p.say("the cold spoon takes water from the air");
  await p.line("the water comes out of the air! I get it!");
  await p.page.getByRole("img",{name:/Two empty cups/}).waitFor({timeout:30_000});
  await p.say("cold cup");
  await p.line("You were right!");
  await p.line("The warm cup will get drops!",40_000);
  await p.say("no the cold cup");
  await p.line("Thank you, teacher!");
  await p.line("You found where the water came from!");
  await p.button("Back to Show Cards").waitFor({timeout:30_000});
  timings.spoon=Date.now()-started;
  await p.released();
  const receipt=await p.receipt();
  assert.deepEqual([receipt?.prediction,receipt?.wet],["cold","cold"],"The round-two prediction is the one recorded");
  assert.deepEqual(receipt?.explained?.mentions,["cold","air","drops"]);
  clean(p);await p.close();
});
await scenario("(d5) Magic Spoon by touch: a wrong prediction is looked at kindly; agreeing with Mithu's slip shows the real result",async()=>{
  const p=await phone(voice.url,{fixture:true});
  await p.page.goto(voice.url+"/?mode=live");
  await p.open();await p.choose("Magic Spoon");
  await p.button("Warm spoon").click();
  await p.line("Now try the other spoon");
  await p.button("Cold spoon").click();
  await p.line("Why did drops come only on the cold spoon?");
  // The child never touched Talk: the mic opens by itself, visibly, once Mithu has asked.
  await p.button("Mic on. Tap to turn the mic off.").waitFor({timeout:20_000});
  await p.say("because it is cold");
  await p.line("The cold makes the drops! I get it!");
  await p.page.getByRole("img",{name:/Two empty cups/}).waitFor({timeout:30_000});
  await p.button("Predict warm cup").click();
  await p.line("Let’s look!");await p.line("Drops on the cold cup!");
  await p.line("The warm cup will get drops!",40_000);
  await p.button("Predict warm cup").click();
  await p.line("It was the cold cup. I'll remember that!");
  await p.button("Back to Show Cards").waitFor({timeout:30_000});
  await p.released();
  const receipt=await p.receipt();
  assert.deepEqual([receipt?.prediction,receipt?.wet],["warm","cold"],"The wrong prediction is recorded honestly");
  clean(p);await p.close();
});
for(const [show,ms] of Object.entries(timings))console.log(`Confident run, ${show==="shop"?"Guava Shop":"Magic Spoon"}: ${(ms/1000).toFixed(0)} s from choosing the show to Bow Time (answers given at once)`);

await browser.close();
await Promise.all([voice.stop(),keyless.stop()]);
rmSync(scratch,{recursive:true,force:true});
const failed=results.filter(r=>!r.ok);
console.log(`\ndemo:check ${results.length-failed.length}/${results.length} passed`+(results.watch?` · Watch showed ${results.watch.labels} coin states and played ${results.watch.audio} bundled clips offline`:""));
for(const r of failed)console.log("  ✗",r.name,"—",r.error);
for(const note of notes)console.log("  Note:",note);
console.log("Speech-to-text was not exercised: transcripts are injected at the HTTP boundary in (a) and (b). Real phones, real children's speech and venue Wi-Fi need direct checks.");
process.exitCode=failed.length?1:0;
