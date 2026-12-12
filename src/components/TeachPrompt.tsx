import type {IdeaId,Explanation} from "@/lib/explainRubric";
import {speakOnDevice} from "@/lib/localSpeech";
import type {SpokenLanguage} from "@/lib/voice/languages";

export const teachCopy:Record<IdeaId,{en:string;hi:string;kn:string;follow:string}> = {
  "move-coin":{en:"Tell me what a coin was worth and where it went.",hi:"बताओ सिक्का कितने का था और कहाँ गया।",kn:"ನಾಣ್ಯದ ಬೆಲೆ ಎಷ್ಟು ಮತ್ತು ಅದು ಎಲ್ಲಿಗೆ ಹೋಯಿತು ಎಂದು ಹೇಳು.",follow:"What changed when the coin moved?"},
  "exact-change":{en:"How did you know how much change to give?",hi:"तुम्हें कैसे पता चला कि कितने छुट्टे देने हैं?",kn:"ಎಷ್ಟು ಚಿಲ್ಲರೆ ಕೊಡಬೇಕು ಎಂದು ನಿನಗೆ ಹೇಗೆ ಗೊತ್ತಾಯಿತು?",follow:"Can you check your answer with the price and the money you gave back?"},
  "notice-excess":{en:"What if the customer already has too much change?",hi:"अगर खरीदार के हाथ में ज़्यादा छुट्टे हों तो क्या करोगे?",kn:"ಕೊಳ್ಳುವವರ ಕೈಯಲ್ಲಿ ಚಿಲ್ಲರೆ ಹೆಚ್ಚಾದರೆ ಏನು ಮಾಡುತ್ತೀಯ?",follow:"How would you know when to stop taking coins back?"},
  "change-temperature":{en:"What did you change about the spoons, and what stayed the same?",hi:"चम्मचों में क्या बदला और क्या एक जैसा रखा?",kn:"ಚಮಚಗಳಲ್ಲಿ ಏನನ್ನು ಬದಲಾಯಿಸಿದೆ ಮತ್ತು ಏನು ಒಂದೇ ರೀತಿ ಇತ್ತು?",follow:"What about the air around the spoons?"},
  "notice-droplets":{en:"The spoons started dry. Why did drops show up only on the cold spoon?",hi:"दोनों चम्मच सूखे थे। बूँदें सिर्फ़ ठंडे चम्मच पर क्यों आईं?",kn:"ಎರಡೂ ಚಮಚಗಳು ಒಣಗಿದ್ದವು. ತಣ್ಣನೆಯ ಚಮಚದ ಮೇಲೆ ಮಾತ್ರ ಹನಿಗಳು ಏಕೆ ಬಂದವು?",follow:"How did the spoon change from the start to the end?"},
  "fair-comparison":{en:"How did you make the two spoons a fair test?",hi:"दोनों चम्मचों की तुलना ठीक से करने के लिए क्या किया?",kn:"ಎರಡು ಚಮಚಗಳ ಹೋಲಿಕೆ ಸರಿಯಾಗಿರಲು ಏನು ಮಾಡಿದೆ?",follow:"What did you keep the same for both spoons?"},
};
export function TeachPrompt({idea,language,previous,result,onSkip,onClose}:{
  idea:IdeaId;language:SpokenLanguage;previous?:Explanation;result?:Explanation;onSkip:()=>void;onClose:()=>void;
}) {
  const copy=teachCopy[idea];
  const message=result?
    result.label==="said"?"Now I can tell the family how it works. Thank you!":"Thanks for helping me think. We can come back to it another time.":
    previous?"I’m still puzzling it out. "+copy.follow:copy[language];
  return <section className="notebook-picker teach-prompt" aria-label="Teach Mithu">
    <h2>{previous&&!result?"Mithu has one more question":"Teach Mithu"}</h2>
    <p aria-live="polite">{message}</p>
    {language!=="en"&&!previous&&!result&&<p>{copy.en}</p>}
    {!result&&<><button className="bar-button" type="button" onClick={()=>{
      window.dispatchEvent(new Event("mithu-pause-voice"));
      speakOnDevice(message,previous?"en":language);
    }}>Hear Mithu</button><small>Tap the mic when you’re ready to answer.</small></>}
    <button className="link-button" type="button" onClick={result?onClose:onSkip}>{result?"Back to the stage":"Skip this question"}</button>
  </section>;
}
