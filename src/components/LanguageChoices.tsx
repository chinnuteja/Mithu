import {languageNames,spokenLanguages,type SpokenLanguage} from "@/lib/voice/languages";

export function LanguageChoices({language,choose,first=false}:{
  language:SpokenLanguage; choose:(language:SpokenLanguage)=>void; first?:boolean;
}) {
  return <section className="language-slip" aria-label="Spoken language">
    <h3>{first?"How should Chikki speak?":"Spoken language"}</h3>
    <div className="language-choices">
      {spokenLanguages.map(lang=><button type="button" key={lang} aria-pressed={language===lang} onClick={()=>choose(lang)}>
        <span aria-hidden="true" className="language-bubble">{({en:"A",hi:"अ",kn:"ಅ"})[lang]}</span>
        <span>{languageNames[lang]}</span>
      </button>)}
    </div>
  </section>;
}
