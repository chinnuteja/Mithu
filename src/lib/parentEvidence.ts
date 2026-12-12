import type {EvidenceVisit,ActionEvidence} from "./evidence.ts";
import type {IdeaId} from "./explainRubric.ts";
import type {SpokenLanguage} from "./voice/languages.ts";
import type {Scene} from "./propBox.ts";

type Copy=Record<SpokenLanguage,string>;
export const topicCopy:Record<IdeaId,Copy>={
  "move-coin":{en:"Moving coins",hi:"सिक्के देना या वापस लेना",kn:"ನಾಣ್ಯ ಕೊಡುವುದು ಅಥವಾ ಹಿಂದಕ್ಕೆ ತೆಗೆದುಕೊಳ್ಳುವುದು"},
  "exact-change":{en:"Giving the right change",hi:"सही छुट्टे देना",kn:"ಸರಿಯಾದ ಚಿಲ್ಲರೆ ಕೊಡುವುದು"},
  "notice-excess":{en:"Noticing too much change",hi:"ज़रूरत से ज़्यादा छुट्टे पहचानना",kn:"ಚಿಲ್ಲರೆ ಹೆಚ್ಚಾಗಿದೆ ಎಂದು ಗುರುತಿಸುವುದು"},
  "change-temperature":{en:"Comparing warm and cold spoons",hi:"गर्म और ठंडे चम्मच की तुलना",kn:"ಬಿಸಿ ಮತ್ತು ತಣ್ಣನೆಯ ಚಮಚಗಳನ್ನು ಹೋಲಿಸುವುದು"},
  "notice-droplets":{en:"Noticing where drops appear",hi:"बूँदें कहाँ दिखीं, यह देखना",kn:"ಹನಿಗಳು ಎಲ್ಲಿ ಕಾಣಿಸಿದವು ಎಂದು ಗಮನಿಸುವುದು"},
  "fair-comparison":{en:"Making the spoon test fair",hi:"दोनों चम्मचों की सही तुलना करना",kn:"ಎರಡೂ ಚಮಚಗಳನ್ನು ಒಂದೇ ಪರಿಸ್ಥಿತಿಯಲ್ಲಿ ಪರೀಕ್ಷಿಸುವುದು"},
};
type NoteStatus=ActionEvidence|"said"|"not yet"|"couldn't judge"|"no evidence";
export const statusCopy:Record<NoteStatus,Copy>={
  alone:{en:"Your child did this independently.",hi:"बच्चे ने यह काम खुद किया।",kn:"ಮಗು ಇದನ್ನು ತಾನೇ ಮಾಡಿತು."},
  "with help":{en:"Your child did this with help.",hi:"बच्चे ने यह काम मदद के साथ किया।",kn:"ಮಗು ಇದನ್ನು ಸಹಾಯದೊಂದಿಗೆ ಮಾಡಿತು."},
  watched:{en:"Your child watched this part.",hi:"बच्चे ने यह हिस्सा देखा।",kn:"ಮಗು ಈ ಭಾಗವನ್ನು ನೋಡಿತು."},
  said:{en:"Your child explained the idea in their own words.",hi:"बच्चे ने यह बात अपने शब्दों में समझाई।",kn:"ಮಗು ಈ ವಿಚಾರವನ್ನು ತನ್ನ ಮಾತಿನಲ್ಲಿ ವಿವರಿಸಿತು."},
  "not yet":{en:"The explanation is still taking shape.",hi:"बच्चा अभी इस बात को समझाने की कोशिश कर रहा है।",kn:"ಮಗು ಇನ್ನೂ ಈ ವಿಚಾರವನ್ನು ವಿವರಿಸಲು ಕಲಿಯುತ್ತಿದೆ."},
  "couldn't judge":{en:"Mithu could not tell what the child understood from this answer.",hi:"इस जवाब से मिठू समझ नहीं पाया कि बच्चे ने कितना समझा।",kn:"ಈ ಉತ್ತರದಿಂದ ಮಗುವಿಗೆ ಎಷ್ಟು ಅರ್ಥವಾಯಿತೆಂದು ಮಿಥುವಿಗೆ ತಿಳಿಯಲಿಲ್ಲ."},
  "no evidence":{en:"There is no evidence for an idea in this visit yet.",hi:"इस बार किसी बात का नतीजा दर्ज नहीं हुआ।",kn:"ಈ ಭೇಟಿಯಲ್ಲಿ ಇನ್ನೂ ಯಾವುದೇ ವಿಚಾರದ ಫಲಿತಾಂಶ ದಾಖಲಾಗಿಲ್ಲ."},
};
export const dinnerCopy:Record<Scene,Copy>={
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
      ids:["p5-topic-"+row.idea,...outcomes.map(statusId)]}];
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
