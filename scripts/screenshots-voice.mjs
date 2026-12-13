// Deterministic browser coverage for the Phase 4 voice UI. The speech service is
// stubbed here. scripts/eval-voice.mjs exercises the real speech/model providers.
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {createRequire} from "node:module";
import {join} from "node:path";

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||"playwright");
const base=process.argv[2]||"http://localhost:3000";
const out=process.argv[3]||"docs/screens/phase4";
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHANNEL,args:["--autoplay-policy=no-user-gesture-required"]});

try {
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const errors=[],queue=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  await page.addInitScript(()=>{
    const tracks=[];
    window.demoTimings={};
    const watch=new MutationObserver(()=>{
      if(document.querySelector('.mic-button.thinking'))window.demoTimings.thinking??=performance.now();
      if(document.querySelector('.voice-repair[aria-label="Tap choices"]'))window.demoTimings.fallback??=performance.now();
    });
    watch.observe(document,{subtree:true,childList:true,attributes:true});
    let sourceContext,destination;
    window.demoTrackStates=()=>tracks.map(track=>track.readyState);
    navigator.mediaDevices.getUserMedia=async()=>{
      if(sourceContext&&sourceContext.state!=="closed")await sourceContext.close();
      sourceContext=new AudioContext();
      destination=sourceContext.createMediaStreamDestination();
      await sourceContext.resume();
      tracks.push(destination.stream.getAudioTracks()[0]);
      return destination.stream;
    };
    window.demoSpeak=()=>{
      window.demoTimings={};
      const oscillator=sourceContext.createOscillator(),volume=sourceContext.createGain();
      oscillator.frequency.value=183;
      volume.gain.value=.08;
      oscillator.connect(volume).connect(destination);
      oscillator.start();
      oscillator.stop(sourceContext.currentTime+.42);
      return performance.now()+420;
    };
  });
  await page.route("**/api/theatre",async route=>{
    const form=route.request().postDataBuffer().toString("latin1");
    if(form.includes('name="action"\r\n\r\nstart'))return route.fulfill({json:{token:"screenshot-fixture"}});
    const fixture=queue.shift();
    if(!fixture)return route.fulfill({json:{decision:{intent:"unclear",layer:"repair"}}});
    if(fixture.delay)await new Promise(resolve=>setTimeout(resolve,fixture.delay));
    await route.fulfill({json:{decision:fixture.decision,
      trace:{transcript:fixture.words,sttMs:215,understandingMs:48}}});
  });
  const mic=page.getByRole("button",{name:/Mic on. Tap/});
  const micOff=page.getByRole("button",{name:"Turn the mic on"});
  const capture=async(name,locator)=>{
    await locator.waitFor({state:"visible"});
    await locator.scrollIntoViewIfNeeded();
    await page.screenshot({path:join(out,name)});
  };
  const speak=async(words,decision,delay=263)=>{
    await mic.waitFor({state:"visible"});
    queue.push({words,decision,delay});
    return page.evaluate(()=>window.demoSpeak());
  };
  const action=(cue,intent="action")=>({intent,layer:"local",cue});
  const trackStates=()=>page.evaluate(()=>window.demoTrackStates());
  const drawer=page.getByRole("dialog",{name:"For grown-ups"});

  await page.goto(base+"/?mode=live",{waitUntil:"networkidle"});
  await page.getByRole("button",{name:"Open the book"}).click();
  await page.getByRole("button",{name:"Language",exact:true}).click();
  const language=page.getByRole("region",{name:"Spoken language"});
  await capture("01-language-choice.png",language);
  await language.getByRole("button",{name:/English only|^English$/}).click();
  await micOff.click();
  await capture("02-show-cards-listening.png",mic);
  await speak("the shop one",action({action:"show",scene:"stall"},"navigate"));
  await page.getByRole("heading",{name:"Guava Shop",exact:true}).waitFor();
  await mic.waitFor();
  assert.deepEqual(await trackStates(),["ended","live"],"Only the active scene keeps a track");

  const speechEnd=await speak("give two or five",{intent:"unclear",layer:"repair",repair:{choices:[
    {action:"give",amount:2},{action:"give",amount:5},
  ]}},1550);
  const waiting=page.getByText("Chikki is thinking…",{exact:true});
  await waiting.waitFor();
  const timeToThinking=await page.evaluate(end=>Math.round(window.demoTimings.thinking-end),speechEnd);
  assert.ok(timeToThinking<800,"Thinking sign appeared at "+timeToThinking+" ms");
  await capture("03-thinking.png",waiting);
  const repair=page.getByRole("group",{name:"This one, or this one?"});
  await capture("04-two-choice-repair.png",repair);
  await speak("second",action({action:"choose-repair",index:1}));
  await repair.waitFor({state:"hidden"});

  const caption=page.locator(".caption-chit").last();
  await speak("how much change",action({action:"ask",topic:"change"},"question"));
  await page.getByText(/Change due:.*₹7/).first().waitFor();
  await speak("why do we give change",action({action:"ask",topic:"why"},"question"));
  await page.getByText(/The rest goes back to the buyer/).first().waitFor();
  await capture("05-why-answer.png",caption);
  await speak("sing a song",action({action:"chat"},"chat"));
  await page.getByText(/I’m Chikki|I'm Chikki/).first().waitFor();
  await capture("06-off-topic.png",caption);
  await speak("take one",action({action:"take",amount:1}));
  await capture("07-rule-blocked.png",page.locator(".empty-slot"));

  await page.getByRole("button",{name:"Grown-ups"}).click();
  await drawer.getByText("How Mithu heard you",{exact:true}).click();
  await capture("08-grown-ups-journal.png",drawer.getByText("Blocked by the engine",{exact:false}));
  assert.ok((await trackStates()).every(state=>state==="ended"));
  await drawer.getByRole("button",{name:"Close",exact:true}).click();
  await page.getByRole("button",{name:"Grown-ups"}).click();
  await drawer.getByText("How Mithu heard you",{exact:true}).click();
  await drawer.getByText("No voice turns yet.",{exact:true}).waitFor();
  await drawer.getByRole("button",{name:"Close",exact:true}).click();

  await micOff.click();
  const lateEnd=await speak("give one",action({action:"give",amount:1}),5500);
  await page.getByRole("group",{name:"Tap choices",exact:true}).waitFor({timeout:5500});
  const timeToFallback=await page.evaluate(end=>Math.round(window.demoTimings.fallback-end),lateEnd);
  assert.ok(timeToFallback<4300,"Tap fallback appeared at "+timeToFallback+" ms");
  await speak("bow time",action({action:"finish"},"navigate"));
  await page.getByRole("heading",{name:"Bow Time",exact:true}).waitFor();
  await speak("fifty rupee note",action({action:"pin",pin:"fifty"},"navigate"));
  await page.getByRole("heading",{name:"It’s in your Prop Box!"}).waitFor();
  await speak("me",action({action:"role",role:"You"},"navigate"));
  await page.getByText("Next shopkeeper: you!",{exact:true}).waitFor();
  await speak("back",action({action:"back"},"navigate"));
  await page.getByText("Say “Guava Shop” or tap the show.",{exact:true}).waitFor();
  await speak("stop",action({action:"stop"},"navigate"));
  await page.getByRole("button",{name:"Open the book"}).waitFor();
  assert.ok((await trackStates()).every(state=>state==="ended"));
  assert.deepEqual(queue,[]);
  assert.deepEqual(errors,[]);
  console.log("Phase 4 voice flow passed. Eight screenshots captured. Zero browser errors.");
  console.log("Test signal: "+timeToThinking+" ms from speech end to thinking, "+timeToFallback+" ms to tap fallback on timeout.");
} finally {
  await browser.close();
}
