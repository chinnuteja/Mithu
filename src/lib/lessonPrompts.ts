import type {LegacyIdeaId as IdeaId} from "./explainRubric.ts";
import type {SpokenLanguage} from "./voice/languages.ts";

type Copy=Record<SpokenLanguage,string>;
const text=(en:string,hi:string,kn:string):Copy=>({en,hi,kn});
export const questions:Record<IdeaId,Copy>={
  "move-coin":text("Tell me what a coin was worth and where it went.","बताओ सिक्का कितने का था और कहाँ गया।","ನಾಣ್ಯದ ಬೆಲೆ ಎಷ್ಟು ಮತ್ತು ಅದು ಎಲ್ಲಿಗೆ ಹೋಯಿತು ಎಂದು ಹೇಳು."),
  "exact-change":text("How did you know how much change to give?","तुम्हें कैसे पता चला कि कितने छुट्टे देने हैं?","ಎಷ್ಟು ಚಿಲ್ಲರೆ ಕೊಡಬೇಕು ಎಂದು ನಿನಗೆ ಹೇಗೆ ಗೊತ್ತಾಯಿತು?"),
  "notice-excess":text("What if the customer already has too much change?","अगर खरीदार के हाथ में ज़्यादा छुट्टे हों तो क्या करोगे?","ಕೊಳ್ಳುವವರ ಕೈಯಲ್ಲಿ ಚಿಲ್ಲರೆ ಹೆಚ್ಚಾದರೆ ಏನು ಮಾಡುತ್ತೀಯ?"),
  "change-temperature":text("What did you change about the spoons, and what stayed the same?","चम्मचों में क्या बदला और क्या एक जैसा रखा?","ಚಮಚಗಳಲ್ಲಿ ಏನನ್ನು ಬದಲಾಯಿಸಿದೆ ಮತ್ತು ಏನು ಒಂದೇ ರೀತಿ ಇತ್ತು?"),
  "notice-droplets":text("The spoons started dry. Why did drops show up only on the cold spoon?","दोनों चम्मच सूखे थे। बूँदें सिर्फ़ ठंडे चम्मच पर क्यों आईं?","ಎರಡೂ ಚಮಚಗಳು ಒಣಗಿದ್ದವು. ತಣ್ಣನೆಯ ಚಮಚದ ಮೇಲೆ ಮಾತ್ರ ಹನಿಗಳು ಏಕೆ ಬಂದವು?"),
  "fair-comparison":text("How did you make the two spoons a fair test?","दोनों चम्मचों की तुलना ठीक से करने के लिए क्या किया?","ಎರಡು ಚಮಚಗಳ ಹೋಲಿಕೆ ಸರಿಯಾಗಿರಲು ಏನು ಮಾಡಿದೆ?"),
};
export const followUps:Record<IdeaId,Copy>={
  "move-coin":text("What changed when the coin moved?","सिक्का देने पर किसके पास कितने पैसे बदले?","ನಾಣ್ಯ ಸರಿದಾಗ ಏನು ಬದಲಾಯಿತು?"),
  "exact-change":text("Can you check your answer with the price and the money you gave back?","दाम और लौटाए पैसे से अपना जवाब जाँच सकते हो?","ಬೆಲೆ ಮತ್ತು ಹಿಂತಿರುಗಿಸಿದ ಹಣದಿಂದ ಉತ್ತರವನ್ನು ಪರಿಶೀಲಿಸಬಹುದೇ?"),
  "notice-excess":text("How would you know when to stop taking coins back?","सिक्के वापस लेना कब रोकना है, कैसे पता चलेगा?","ನಾಣ್ಯಗಳನ್ನು ಹಿಂದಕ್ಕೆ ತೆಗೆದುಕೊಳ್ಳುವುದನ್ನು ಯಾವಾಗ ನಿಲ್ಲಿಸುತ್ತೀಯ?"),
  "change-temperature":text("What about the air around the spoons?","दोनों चम्मचों के आसपास की हवा कैसी थी?","ಎರಡೂ ಚಮಚಗಳ ಸುತ್ತಲಿನ ಗಾಳಿ ಹೇಗಿತ್ತು?"),
  "notice-droplets":text("How did the spoon change from the start to the end?","शुरुआत से अंत तक चम्मच में क्या बदला?","ಮೊದಲಿನಿಂದ ಕೊನೆಯವರೆಗೆ ಚಮಚ ಹೇಗೆ ಬದಲಾಯಿತು?"),
  "fair-comparison":text("What did you keep the same for both spoons?","दोनों चम्मचों के लिए क्या एक जैसा रखा?","ಎರಡೂ ಚಮಚಗಳಿಗೆ ಏನನ್ನು ಒಂದೇ ರೀತಿ ಇಟ್ಟೆ?"),
};
export const thanks={
  clear:text("Now I can tell the family how it works. Thank you!","अब मैं घर पर भी बता सकता हूँ। शुक्रिया!","ಈಗ ಮನೆಯವರಿಗೆ ಹೇಗೆ ಆಗುತ್ತದೆ ಎಂದು ಹೇಳಬಲ್ಲೆ. ಧನ್ಯವಾದ!"),
  thinking:text("Thanks for helping me think. We can come back to it another time.","सोचने में मदद के लिए शुक्रिया। इसे फिर कभी देखेंगे।","ಯೋಚಿಸಲು ಸಹಾಯ ಮಾಡಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ. ಇದನ್ನು ಇನ್ನೊಮ್ಮೆ ನೋಡೋಣ."),
};
export const helpCopy={
  "stall-show":text("The guava costs eight. I keep eight from ten and put two in the customer’s hand.","अमरूद आठ का है। दस में से आठ रखकर ग्राहक को दो देती हूँ।","ಸೀಬೆ ಹಣ್ಣಿನ ಬೆಲೆ ಎಂಟು. ಹತ್ತರಲ್ಲಿ ಎಂಟು ಇಟ್ಟುಕೊಂಡು ಎರಡು ಚಿಲ್ಲರೆ ಕೊಡುತ್ತೇನೆ."),
  "stall-together":text("The customer paid ten for an eight-rupee guava. Hand them a two-rupee coin.","ग्राहक ने आठ के अमरूद के लिए दस दिए। उन्हें दो का सिक्का दो।","ಎಂಟು ರೂಪಾಯಿಯ ಸೀಬೆ ಹಣ್ಣಿಗೆ ಹತ್ತು ಕೊಟ್ಟಿದ್ದಾರೆ. ಎರಡು ರೂಪಾಯಿ ನಾಣ್ಯ ಕೊಡು."),
  "stall-alone":text("A new customer is here. Give the change all by yourself.","नए ग्राहक आए हैं। अब तुम खुद छुट्टे दो।","ಹೊಸ ಗ್ರಾಹಕರು ಬಂದಿದ್ದಾರೆ. ಈಗ ನೀನೇ ಚಿಲ್ಲರೆ ಕೊಡು."),
  "water-show":text("I put both spoons in the same air. After the same wait, look for drops on the cold one.","दोनों चम्मच एक ही हवा में हैं। उतनी ही देर रुककर ठंडे चम्मच की बूँदें देखो।","ಎರಡೂ ಚಮಚಗಳು ಒಂದೇ ಗಾಳಿಯಲ್ಲಿವೆ. ಒಂದೇ ಸಮಯ ಕಾದು ತಣ್ಣನೆಯ ಚಮಚದ ಹನಿಗಳನ್ನು ನೋಡು."),
  "water-together":text("The warm spoon is ready. Put out the cold spoon so we can compare them.","गर्म चम्मच तैयार है। तुलना के लिए ठंडा चम्मच रखो।","ಬಿಸಿ ಚಮಚ ಸಿದ್ಧವಾಗಿದೆ. ಹೋಲಿಸಲು ತಣ್ಣನೆಯ ಚಮಚವನ್ನು ಇಡು."),
  "water-alone":text("Both spoons are offstage. Can you set up the comparison yourself?","दोनों चम्मच हटा दिए हैं। अब तुम खुद तुलना करके दिखाओ।","ಎರಡೂ ಚಮಚಗಳನ್ನು ತೆಗೆದಿದ್ದೇನೆ. ಈಗ ನೀನೇ ಹೋಲಿಕೆ ಮಾಡಿ ತೋರಿಸುವೆಯಾ?"),
};
export const lessonAudio=[
  ...Object.entries(questions).map(([id,copy])=>({id:"p5-question-"+id,copy,speaker:"mithu"})),
  ...Object.entries(followUps).map(([id,copy])=>({id:"p5-follow-"+id,copy,speaker:"mithu"})),
  ...Object.entries(thanks).map(([id,copy])=>({id:"p5-thanks-"+id,copy,speaker:"mithu"})),
  ...Object.entries(helpCopy).map(([id,copy])=>({id:"p5-help-"+id,copy,speaker:"chikki"})),
];
