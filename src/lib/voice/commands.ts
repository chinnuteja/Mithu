import type {Pin} from "../propBox";
import type {ShowId as Scene} from "../../packs/ids.ts";
import {chapterNamed} from "./chapterVoice.ts";
import type {Cue} from "../theatreIntent";
import type {SpokenLanguage} from "./languages";

export type VoiceScope=Scene|"cards"|"bow";
export type Navigation=
  | {action:"show";scene:Scene}
  | {action:"pin";pin:Pin}
  | {action:"role";role:"You"|"Chikki"}
  | {action:"language";language:SpokenLanguage}
  | {action:"back"};
export type VoiceCue=Cue|Navigation;

export function normaliseVoice(text:string) {
  return text.normalize("NFKC").toLowerCase().replace(/[’‘]/g,"'").replace(/[^\p{L}\p{M}\p{N}'₹\s]/gu," ").replace(/\s+/g," ").trim();
}
export function hasSpokenStop(text:string){
  return /(?:^|[^\p{L}\p{M}])(?:stop|bas|bus|ruko|ruk jao|बस|બસ|रुको|बंद करो|ನಿಲ್ಲಿಸು|ನಿಲ್ಲಿಸಿ|ಸಾಕು|nilisu|nillisi|saaku)(?=$|[^\p{L}\p{M}])/iu.test(text);
}
export function navigationCue(text:string,scope:VoiceScope):VoiceCue|undefined {
  const t=normaliseVoice(text);
  if(hasSpokenStop(t))return {action:"stop"};
  if(/^(go )?back\b|show cards|wapas chalo|वापस चलो|ಹಿಂದೆ ಹೋಗು|ಹಿಂದೆ$/u.test(t))return {action:"back"};
  if(scope==="cards"){
    if(/^(english|angrezi|अंग्रेज़ी|अंग्रेजी|ಇಂಗ್ಲಿಷ್)( please)?$/u.test(t))return {action:"language",language:"en"};
    if(/^(hindi|hinglish|हिंदी|हिन्दी|ಹಿಂದಿ)( please)?$/u.test(t))return {action:"language",language:"hi"};
    if(/^(kannada|ಕನ್ನಡ|कन्नड़)( please)?$/u.test(t))return {action:"language",language:"kn"};
  }
  if(scope==="bow"){
    if(/^(me|my turn|i will|i'll do it|main|mai|मैं|मुझे|ನಾನು|nanu)$/u.test(t))return {action:"role",role:"You"};
    if(/^(chikki|chikki runs it|चिक्की|ಚಿಕ್ಕಿ)$/u.test(t))return {action:"role",role:"Chikki"};
    if(/moustache|mustache|mooch|मूँछ|मूंछ|ಮೀಸೆ/u.test(t))return {action:"pin",pin:"moustache"};
    if(/50|fifty|pachaas|पचास|ಐವತ್ತು/u.test(t))return {action:"pin",pin:"fifty"};
    if(/spoon|chamm?ach|चम्मच|ಚಮಚ|chamacha/u.test(t))return {action:"pin",pin:"spoon"};
    if(/again|repeat|dobara|फिर से|ಮತ್ತೆ/u.test(t))return {action:"again"};
  }
  if(scope==="cards"||scope==="bow"){
    const scene=chapterNamed(t);if(scene)return {action:"show",scene};
  }
  if((scope==="cards"||scope==="bow") && /guava|shop|store|stall|amrood|dukaan|अमरूद|दुकान|ಸೀಬೆ|ಅಂಗಡಿ|angadi/u.test(t))return {action:"show",scene:"stall"};
  if((scope==="cards"||scope==="bow") && /magic spoon|spoon|water|pa+ni|chamm?ach|पानी|चम्मच|ಚಮಚ|ನೀರು|chamacha/u.test(t))return {action:"show",scene:"water"};
  if(scope==="cards"||scope==="bow")return;
  if(/^(i'll do it|i will do it|let me try|my turn|main karunga|main karungi|(?:main|मैं) करूँगा|(?:main|मैं) करूँगी|(?:main|मैं) करूंगी|ನಾನು ಮಾಡುತ್ತೇನೆ)( please)?$/u.test(t))return {action:"direct"};
  if(/free play|khud khelu|खेलना है|ಆಟ ಆಡೋಣ|ಮುಕ್ತ ಆಟ/u.test(t))return {action:"play"};
  if(/just watch|let me watch|watch mode|sirf dekh|सिर्फ देख|ನೋಡುತ್ತೇನೆ|ನೋಡೋಣ/u.test(t))return {action:"watch"};
  if(/help me|madad|मदद|ಸಹಾಯ|ಗೊತ್ತಿಲ್ಲ/u.test(t))return {action:"help"};
  if(/^(finish|bow time|end the show|parda girao|पर्दा गिराओ|ಮುಗಿಸು|ಮುಗಿಸಿ)$/u.test(t))return {action:"finish"};
}
