import type {LegacyIdeaId as IdeaId,Explanation} from "@/lib/explainRubric";
import {questions,followUps,thanks} from "@/lib/lessonPrompts";
import type {SpokenLanguage} from "@/lib/voice/languages";

const unableToCheck={en:"Mithu couldn’t check that explanation. You can keep playing.",
  hi:"मिठू इस जवाब को जाँच नहीं पाया। तुम खेलते रह सकते हो।",
  kn:"ಮಿಥುವಿಗೆ ಈ ವಿವರಣೆಯನ್ನು ಪರಿಶೀಲಿಸಲು ಆಗಲಿಲ್ಲ. ಆಟ ಮುಂದುವರಿಸಬಹುದು."};

export function TeachPrompt({idea,language,previous,result,checking,grading,onHear,onSkip,onClose,onTry}:{
  idea:IdeaId;language:SpokenLanguage;previous?:Explanation;result?:Explanation;checking:boolean;grading:boolean;onHear:()=>void;onSkip:()=>void;onClose:()=>void;onTry:()=>void;
}) {
  const copy=result?(result.label==="said"?thanks.clear:result.label==="couldn't judge"?unableToCheck:thanks.thinking):previous?followUps[idea]:questions[idea];
  const message=copy[language];
  return <section className="dialogue-card teach-prompt" aria-label="Teach Mithu">
    <h2>{previous&&!result?"Mithu has one more question":"Teach Mithu"}</h2>
    <p aria-live="polite">{message}</p>
    {language!=="en"&&<p>{copy.en}</p>}
    {!result&&checking&&<small role="status">Mithu is checking your idea. You can keep playing.</small>}
    {!result&&!checking&&<><button className="bar-button" type="button" onClick={()=>{
      window.dispatchEvent(new Event("mithu-pause-voice"));
      onHear();
    }}>Hear Mithu</button><small>{grading?"Tap the mic when you’re ready to answer.":"Tell someone how you checked. Mithu can’t check your answer right now."}</small></>}
    <div className="teach-actions">
      {(result||!grading)&&<button className="action-ticket" type="button" onClick={onTry}>Let Mithu try <span aria-hidden="true">→</span></button>}
      <button className="link-button" type="button" onClick={result?onClose:onSkip}>{result?"Back to the stage":checking?"Keep playing":"Skip this question"}</button>
    </div>
  </section>;
}
