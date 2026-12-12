import type {SpokenLanguage} from "./languages";

/** Local recognition is optional and never downloads a pack or uses the browser's cloud recognizer. */
type ResultEvent = Event & {resultIndex:number;results:ArrayLike<{isFinal:boolean;0?:{transcript:string}}>};
interface Recognizer extends EventTarget {
  lang:string;
  processLocally:boolean;
  continuous:boolean;
  interimResults:boolean;
  start(track?:MediaStreamTrack):void;
  abort():void;
}
type Constructor = {new():Recognizer; available?: (options:{langs:string[];processLocally:boolean})=>Promise<string>};
export async function deviceSpeech(language:SpokenLanguage,track:MediaStreamTrack|undefined,
  active:()=>boolean,heard:(text:string)=>void):Promise<(()=>void)|undefined>{
  const browser=window as Window & {SpeechRecognition?:Constructor;webkitSpeechRecognition?:Constructor};
  const Speech=browser.SpeechRecognition??browser.webkitSpeechRecognition;
  const lang=language+"-IN";
  if(!Speech?.available||!track||await Speech.available({langs:[lang],processLocally:true})!=="available"||!active())return;
  const recognition=new Speech();
  recognition.lang=lang;
  recognition.processLocally=true;
  recognition.continuous=true;
  recognition.interimResults=false;
  function restart(){if(active())try{recognition.start(track);}catch{/* Keep tap and keyword fallback. */}}
  function result(event:Event){
    const {resultIndex,results}=event as ResultEvent;
    for(let i=resultIndex;i<results.length;i++){
      const row=results[i];
      if(row?.isFinal&&row[0]?.transcript)heard(row[0].transcript);
    }
  }
  recognition.addEventListener("result",result);
  recognition.addEventListener("end",restart);
  recognition.start(track);
  return ()=>{recognition.removeEventListener("end",restart);recognition.removeEventListener("result",result);recognition.abort();};
}
