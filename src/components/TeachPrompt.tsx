import type {IdeaId,Explanation} from "@/lib/explainRubric";
import {questions,followUps,thanks} from "@/lib/lessonPrompts";
import type {SpokenLanguage} from "@/lib/voice/languages";

export function TeachPrompt({idea,language,previous,result,onHear,onSkip,onClose}:{
  idea:IdeaId;language:SpokenLanguage;previous?:Explanation;result?:Explanation;onHear:()=>void;onSkip:()=>void;onClose:()=>void;
}) {
  const copy=result?(result.label==="said"?thanks.clear:thanks.thinking):previous?followUps[idea]:questions[idea];
  const message=copy[language];
  return <section className="notebook-picker teach-prompt" aria-label="Teach Mithu">
    <h2>{previous&&!result?"Mithu has one more question":"Teach Mithu"}</h2>
    <p aria-live="polite">{message}</p>
    {language!=="en"&&<p>{copy.en}</p>}
    {!result&&<><button className="bar-button" type="button" onClick={()=>{
      window.dispatchEvent(new Event("mithu-pause-voice"));
      onHear();
    }}>Hear Mithu</button><small>Tap the mic when you’re ready to answer.</small></>}
    <button className="link-button" type="button" onClick={result?onClose:onSkip}>{result?"Back to the stage":"Skip this question"}</button>
  </section>;
}
