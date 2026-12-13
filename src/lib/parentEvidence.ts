import type {EvidenceVisit,ActionEvidence} from "./evidence.ts";
import type {IdeaId} from "./explainRubric.ts";
import type {SpokenLanguage} from "./voice/languages.ts";
import type {ShowId as Scene} from "../packs/ids.ts";
import {chapterPacks} from "../packs/library.ts";

type Copy=Record<SpokenLanguage,string>;
export const topicCopy:Record<IdeaId,Copy>={
  "move-coin":{en:"Moving coins",hi:"सिक्के देना या वापस लेना",kn:"ನಾಣ್ಯ ಕೊಡುವುದು ಅಥವಾ ಹಿಂದಕ್ಕೆ ತೆಗೆದುಕೊಳ್ಳುವುದು"},
  "exact-change":{en:"Giving the right change",hi:"सही छुट्टे देना",kn:"ಸರಿಯಾದ ಚಿಲ್ಲರೆ ಕೊಡುವುದು"},
  "notice-excess":{en:"Noticing too much change",hi:"ज़रूरत से ज़्यादा छुट्टे पहचानना",kn:"ಚಿಲ್ಲರೆ ಹೆಚ್ಚಾಗಿದೆ ಎಂದು ಗುರುತಿಸುವುದು"},
  "change-temperature":{en:"Comparing warm and cold spoons",hi:"गर्म और ठंडे चम्मच की तुलना",kn:"ಬಿಸಿ ಮತ್ತು ತಣ್ಣನೆಯ ಚಮಚಗಳನ್ನು ಹೋಲಿಸುವುದು"},
  "notice-droplets":{en:"Noticing where drops appear",hi:"बूँदें कहाँ दिखीं, यह देखना",kn:"ಹನಿಗಳು ಎಲ್ಲಿ ಕಾಣಿಸಿದವು ಎಂದು ಗಮನಿಸುವುದು"},
  "fair-comparison":{en:"Making the spoon test fair",hi:"दोनों चम्मचों की सही तुलना करना",kn:"ಎರಡೂ ಚಮಚಗಳನ್ನು ಒಂದೇ ಪರಿಸ್ಥಿತಿಯಲ್ಲಿ ಪರೀಕ್ಷಿಸುವುದು"},
  "match-speaker":{en:"Matching a line to its speaker",hi:"बात सही पात्र से कहलवाना",kn:"ಸಾಲನ್ನು ಸರಿಯಾದ ಪಾತ್ರಕ್ಕೆ ಜೋಡಿಸುವುದು"},
  "sequence-talk":{en:"Greeting and replying in order",hi:"पहले नमस्ते और फिर जवाब",kn:"ಮೊದಲು ವಂದನೆ ಬಳಿಕ ಉತ್ತರ"},
  "choose-consequence":{en:"Choosing what happens next",hi:"आगे क्या होगा चुनना",kn:"ಮುಂದೇನು ಆಗುತ್ತದೆ ಎಂದು ಆರಿಸುವುದು"},
  "apply-rule":{en:"Recognising the kind of waste",hi:"कचरे का प्रकार पहचानना",kn:"ಕಸದ ಬಗೆಯನ್ನು ಗುರುತಿಸುವುದು"},
  "separate-at-source":{en:"Separating waste as it is thrown away",hi:"कचरा फेंकते समय उसे अलग करना",kn:"ಕಸ ಹಾಕುವಾಗಲೇ ಬೇರ್ಪಡಿಸುವುದು"},
  "reduce-reuse":{en:"Finding another use for an object",hi:"किसी चीज़ को फिर इस्तेमाल करना",kn:"ವಸ್ತುವನ್ನು ಮತ್ತೆ ಬಳಸುವುದು"},
  "direct-route":{en:"Giving a compass direction",hi:"दिशा बताना",kn:"ದಿಕ್ಕನ್ನು ಹೇಳುವುದು"},
  "count-distance":{en:"Counting squares to measure distance",hi:"दूरी के लिए खाने गिनना",kn:"ದೂರ ಅಳೆಯಲು ಚೌಕಗಳನ್ನು ಎಣಿಸುವುದು"},
  "reach-place":{en:"Following a route to the destination",hi:"रास्ते से मंज़िल तक पहुँचना",kn:"ದಾರಿಯಲ್ಲಿ ಗಮ್ಯಸ್ಥಾನ ತಲುಪುವುದು"},
  "hear-case":{en:"Listening to both accounts",hi:"दोनों की बात सुनना",kn:"ಇಬ್ಬರ ಮಾತನ್ನೂ ಕೇಳುವುದು"},
  "choose-fairly":{en:"Considering both people in a decision",hi:"फैसले में दोनों का ध्यान रखना",kn:"ತೀರ್ಮಾನದಲ್ಲಿ ಇಬ್ಬರ ಅಗತ್ಯವನ್ನು ನೋಡುವುದು"},
  "support-verdict":{en:"Giving a reason for a fair decision",hi:"निष्पक्ष फैसले का कारण देना",kn:"ನ್ಯಾಯವಾದ ನಿರ್ಧಾರಕ್ಕೆ ಕಾರಣ ನೀಡುವುದು"},
};
type NoteStatus=ActionEvidence|"said"|"not yet"|"couldn't judge"|"no evidence";
export const statusCopy:Record<NoteStatus,Copy>={
  alone:{en:"Your child did this independently.",hi:"बच्चे ने यह काम खुद किया।",kn:"ಮಗು ಇದನ್ನು ತಾನೇ ಮಾಡಿತು."},
  "with help":{en:"Your child did this with help.",hi:"बच्चे ने यह काम मदद के साथ किया।",kn:"ಮಗು ಇದನ್ನು ಸಹಾಯದೊಂದಿಗೆ ಮಾಡಿತು."},
  watched:{en:"Your child watched this part.",hi:"बच्चे ने यह हिस्सा देखा।",kn:"ಮಗು ಈ ಭಾಗವನ್ನು ನೋಡಿತು."},
  said:{en:"Mithu heard both key ideas in the explanation.",hi:"मिठू को जवाब में दोनों मुख्य बातें सुनाई दीं।",kn:"ವಿವರಣೆಯಲ್ಲಿ ಎರಡೂ ಮುಖ್ಯ ವಿಚಾರಗಳನ್ನು ಮಿಥು ಕೇಳಿತು."},
  "not yet":{en:"Mithu heard an explanation but some ideas still need a check.",hi:"बच्चा अभी इस बात को समझाने की कोशिश कर रहा है।",kn:"ಮಗು ಇನ್ನೂ ಈ ವಿಚಾರವನ್ನು ವಿವರಿಸಲು ಕಲಿಯುತ್ತಿದೆ."},
  "couldn't judge":{en:"Mithu couldn’t assess this explanation.",hi:"इस जवाब से मिठू समझ नहीं पाया कि बच्चे ने कितना समझा।",kn:"ಈ ಉತ್ತರದಿಂದ ಮಗುವಿಗೆ ಎಷ್ಟು ಅರ್ಥವಾಯಿತೆಂದು ಮಿಥುವಿಗೆ ತಿಳಿಯಲಿಲ್ಲ."},
  "no evidence":{en:"There is no evidence for an idea in this visit yet.",hi:"इस बार किसी बात का नतीजा दर्ज नहीं हुआ।",kn:"ಈ ಭೇಟಿಯಲ್ಲಿ ಇನ್ನೂ ಯಾವುದೇ ವಿಚಾರದ ಫಲಿತಾಂಶ ದಾಖಲಾಗಿಲ್ಲ."},
};
export const dinnerCopy:Record<Scene,Copy>={
  ...Object.fromEntries(Object.entries(chapterPacks).map(([id,pack])=>[id,pack.interactive!.dinner])) as Record<keyof typeof chapterPacks,Copy>,
  stall:{en:"At dinner, ask: if a snack costs eight rupees and you hand over ten, what comes back, and why?",
    hi:"खाने के समय पूछें: अगर नाश्ता आठ रुपये का है और दस रुपये दिए, तो कितने रुपये वापस मिलेंगे और क्यों?",
    kn:"ಊಟದ ಹೊತ್ತಿನಲ್ಲಿ ಕೇಳಿ: ತಿಂಡಿಯ ಬೆಲೆ ಎಂಟು ರೂಪಾಯಿ, ಹತ್ತು ಕೊಟ್ಟರೆ ಎಷ್ಟು ಚಿಲ್ಲರೆ ಬರುತ್ತದೆ? ಏಕೆ?"},
  water:{en:"At dinner, ask: what would you keep the same when comparing a warm spoon and a cold spoon?",
    hi:"खाने के समय पूछें: गर्म और ठंडे चम्मच की तुलना करते समय क्या एक जैसा रखोगे?",
    kn:"ಊಟದ ಹೊತ್ತಿನಲ್ಲಿ ಕೇಳಿ: ಬಿಸಿ ಮತ್ತು ತಣ್ಣನೆಯ ಚಮಚಗಳನ್ನು ಹೋಲಿಸುವಾಗ ಏನನ್ನು ಒಂದೇ ರೀತಿ ಇಡುತ್ತೀಯ?"},
};
const statusId=(status:NoteStatus)=>"p5-note-"+status.replaceAll(" ","-").replaceAll("'","");
export function parentNote(visit:EvidenceVisit,language:SpokenLanguage,watched=false) {
  const items=visit.rows.flatMap(row=>{
    const outcomes=[row.action,row.explanation].filter((value):value is Exclude<NoteStatus,"no evidence">=>Boolean(value));
    return [{title:topicCopy[row.idea][language],text:outcomes.map(status=>statusCopy[status][language]).join(" "),
      ids:["p5-topic-"+row.idea,...outcomes.map(status=>status==="said"?null:statusId(status))]}];
  });
  if(!items.length){
    const status=watched?"watched":"no evidence";
    items.push({title:"",text:statusCopy[status][language],ids:[statusId(status)]});
  }
  return {items,dinner:dinnerCopy[visit.scene][language],ids:[...items.flatMap(item=>item.ids),"p5-dinner-"+visit.scene]};
}

export const voiceNoteCopy={
  ...Object.fromEntries(Object.entries(topicCopy).map(([key,copy])=>["p5-topic-"+key,copy])),
  ...Object.fromEntries(Object.entries(statusCopy).map(([key,copy])=>[statusId(key as NoteStatus),copy])),
  ...Object.fromEntries(Object.entries(dinnerCopy).map(([key,copy])=>["p5-dinner-"+key,copy])),
};
