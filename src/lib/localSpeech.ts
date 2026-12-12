import type {SpokenLanguage} from "./voice/languages.ts";

/** Only use voices rendered on this device. Audio for new cues is optional. */
export function speakOnDevice(text:string,language:SpokenLanguage) {
  if(typeof speechSynthesis==="undefined")return false;
  const locale={en:"en-IN",hi:"hi-IN",kn:"kn-IN"}[language];
  const voices=speechSynthesis.getVoices().filter(voice=>voice.localService);
  const voice=voices.find(v=>v.lang===locale)??voices.find(v=>v.lang.startsWith(language));
  if(!voice)return false;
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang=locale;
  utterance.voice=voice;
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
  return true;
}
