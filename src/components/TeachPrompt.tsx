import type {LegacyIdeaId as IdeaId,Explanation} from "@/lib/explainRubric";
import {questions,followUps,thanks} from "@/lib/lessonPrompts";
import type {SpokenLanguage} from "@/lib/voice/languages";

export function TeachPrompt({idea,language,previous,result,checking,grading,onHear,onSkip,onClose}:{
  idea:IdeaId;language:SpokenLanguage;previous?:Explanation;result?:Explanation;checking:boolean;grading:boolean;onHear:()=>void;onSkip:()=>void;onClose:()=>void;
}) {
  const copy=result?(result.label==="said"?thanks.clear:thanks.thinking):previous?followUps[idea]:questions[idea];
  const message=copy[language];
  return <section className="notebook-picker teach-prompt" aria-label="Teach Mithu">
    <h2>{previous&&!result?"Mithu has one more question":"Teach Mithu"}</h2>
    <p aria-live="polite">{message}</p>
    {language!=="en"&&<p>{copy.en}</p>}
    {!result&&checking&&<small role="status">Mithu is checking your idea. You can keep playing.</small>}
    {!result&&!checking&&<><button className="bar-button" type="button" onClick={()=>{
      window.dispatchEvent(new Event("mithu-pause-voice"));
      onHear();
    }}>Hear Mithu</button><small>{grading?"Tap the mic when you’re ready to answer.":"Tell someone how you checked. Mithu can’t check your answer right now."}</small></>}
    <button className="link-button" type="button" onClick={result?onClose:onSkip}>{result?"Back to the stage":checking?"Keep playing":"Skip this question"}</button>
  </section>;
}
