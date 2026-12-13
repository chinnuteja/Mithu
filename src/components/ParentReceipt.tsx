import type {LocalEvidenceVisit} from "@/lib/evidence";
import {parentNote,statusCopy,topicCopy} from "@/lib/parentEvidence";
import type {SpokenLanguage} from "@/lib/voice/languages";
import {mentionSummary} from "@/lib/storyFlow";

const words={
  en:{latest:"Latest visit",first:"First deal",second:"Mithu’s second try",third:"Caught Mithu’s mistake",fixed:"Fixed a mistake",told:"Told Mithu how",paid:"Paid",price:"Price",change:"Change",actions:"What they did",
    explanation:"Spoken explanation",unassessed:"No explanation assessment was recorded.",alone:"Independent",help:"With help",watched:"Watched",
    predicted:"Prediction",observed:"What they saw",warm:"Warm cup",cold:"Cold cup"},
  hi:{latest:"पिछली बार",first:"पहला सौदा",second:"मिठू की दूसरी कोशिश",third:"मिठू की गलती पकड़ी",fixed:"गलती सुधारी",told:"मिठू को समझाया",paid:"दिए",price:"दाम",change:"छुट्टे",actions:"बच्चे ने क्या किया",
    explanation:"बोलकर समझाना",unassessed:"बोलकर दिए गए जवाब की जाँच दर्ज नहीं हुई।",alone:"खुद किया",help:"मदद के साथ",watched:"देखा",
    predicted:"अनुमान",observed:"क्या दिखा",warm:"गरम कप",cold:"ठंडा कप"},
  kn:{latest:"ಕೊನೆಯ ಭೇಟಿ",first:"ಮೊದಲ ವ್ಯವಹಾರ",second:"ಮಿಥುವಿನ ಎರಡನೇ ಪ್ರಯತ್ನ",third:"ಮಿಥುವಿನ ತಪ್ಪು ಹಿಡಿಯಿತು",fixed:"ತಪ್ಪು ಸರಿಪಡಿಸಿತು",told:"ಮಿಥುವಿಗೆ ವಿವರಿಸಿತು",paid:"ಕೊಟ್ಟ ಹಣ",price:"ಬೆಲೆ",change:"ಚಿಲ್ಲರೆ",actions:"ಮಗು ಏನು ಮಾಡಿತು",
    explanation:"ಮಾತಿನ ವಿವರಣೆ",unassessed:"ವಿವರಣೆಯ ಪರಿಶೀಲನೆ ದಾಖಲಾಗಿಲ್ಲ.",alone:"ತಾನೇ ಮಾಡಿತು",help:"ಸಹಾಯದಿಂದ",watched:"ನೋಡಿತು",
    predicted:"ಊಹೆ",observed:"ಕಂಡಿದ್ದು",warm:"ಬೆಚ್ಚಗಿನ ಕಪ್",cold:"ತಣ್ಣನೆಯ ಕಪ್"},
} as const;

export function ParentReceipt({visit,language,playedTitle,watched}:{visit:LocalEvidenceVisit;language:SpokenLanguage;playedTitle:string;watched:boolean}){
  const w=words[language],date=new Date(visit.date).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
  const {receipt}=visit,actions=visit.rows.filter(row=>row.action),spoken=visit.rows.filter(row=>row.explanation);
  const transactions=receipt?.kind==="shop"?([{label:w.first,tx:receipt.first},{label:w.second,tx:receipt.second},{label:w.third,tx:receipt.third}]):[];
  const brief=parentNote(visit,language,watched);
  return <div className="visit-receipt">
    <header className="receipt-title"><p>{w.latest} <span>·</span> <time dateTime={visit.date}>{date}</time></p><h2>{playedTitle}</h2></header>
    {transactions.map(({label,tx})=>tx&&<section className="receipt-transaction" key={label} aria-label={label}>
      <header><h3>{label}</h3><span>{tx.fixed?w.fixed:tx.action==="alone"?w.alone:w.help}</span></header>
      <dl>
        <div><dt>{w.paid}</dt><dd>₹{tx.paid}</dd></div><div><dt>{w.price}</dt><dd>₹{tx.price}</dd></div><div><dt>{w.change}</dt><dd>₹{tx.change}</dd></div>
      </dl>
    </section>)}
    {receipt?.kind==="cups"&&<section className="receipt-transaction" aria-label={w.second}>
      <header><h3>{w.second}</h3></header>
      <dl className="receipt-cups"><div><dt>{w.predicted}</dt><dd>{w[receipt.prediction]}</dd></div><div><dt>{w.observed}</dt><dd>{w[receipt.wet]}</dd></div></dl>
    </section>}
    <section className="receipt-evidence"><h3>{w.actions}</h3>
      {actions.length?<ul>{actions.map(row=><li key={row.idea}><span>{topicCopy[row.idea][language]}</span>
        <strong title={statusCopy[row.action!][language]}>{row.action==="alone"?w.alone:row.action==="with help"?w.help:w.watched}</strong></li>)}</ul>:
        <p>{spoken.length?statusCopy["no evidence"][language]:brief.items[0]?.text}</p>}
    </section>
    {receipt?.explained&&<section className="receipt-transaction" aria-label={w.told}><header><h3>{w.told}</h3></header><p>{mentionSummary(receipt.explained.heard,receipt.explained.mentions)}</p></section>}
    <section className="receipt-evidence receipt-explanation"><h3>{w.explanation}</h3>
      {spoken.length?<ul>{spoken.map(row=><li key={row.idea}><span>{topicCopy[row.idea][language]}</span><strong>{statusCopy[row.explanation!][language]}</strong></li>)}</ul>:<p>{w.unassessed}</p>}
    </section>
  </div>;
}
