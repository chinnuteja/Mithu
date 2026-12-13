import class3 from "../../content/syllabus/ncert/class-3.json" with {type:"json"};
import class5 from "../../content/syllabus/ncert/class-5.json" with {type:"json"};
import {packSchema,type ChapterPack} from "./schema.ts";

export const studioRecipes=["story","sorter","journey","judge"] as const;
type StudioRecipe=typeof studioRecipes[number];
export const chapters=[class3,class5].flatMap(group=>group.books.flatMap(book=>book.chapters.map(chapter=>({
  key:book.code+"-"+chapter.number,class:group.class,book:book.title,subject:book.subject,
  number:chapter.number,title:chapter.title,link:chapter.officialLink,ideas:chapter.ideas,
  misconceptions:chapter.misconceptions,
}))));
export const waveChapters=[
  {title:"Talking Toys",recipe:"story",id:"talking-toys"},
  {title:"Taking Charge of Waste",recipe:"sorter",id:"taking-charge-of-waste"},
  {title:"Maps and Locations",recipe:"journey",id:"maps-and-locations"},
  {title:"The Decision of the Panchayat",recipe:"judge",id:"decision-of-the-panchayat"},
] as const;

export function compatibleStudioRecipe(chapterKey:string){
  const chapter=chapters.find(item=>item.key===chapterKey);
  return waveChapters.find(wave=>wave.title===chapter?.title)?.recipe;
}

export function ensureStudioAlignment(pack:ChapterPack){
  const source=chapters.find(chapter=>chapter.class===pack.class&&chapter.book===pack.book&&
    chapter.number===pack.chapter.number&&chapter.title===pack.chapter.title);
  if(!source||compatibleStudioRecipe(source.key)!==pack.recipe.id)
    throw new Error("Choose a chapter and its supported recipe. Mechanical checks cannot establish curriculum alignment.");
}

const direction=(direction:string,steps:number)=>({action:"walk",direction,steps});
const say=(line:string,speaker:string)=>({action:"say",line,speaker});
const choose=(choice:string)=>({action:"choose",choice});
const place=(item:string,group:string)=>({action:"place",item,group});
const hear={action:"hear"};
const decide=(option:string)=>({action:"decide",option});
const reason=(reason:string)=>({action:"reason",reason});

type Move={action:string;[key:string]:unknown};
const control=(label:string,move:Move,en:string[],hi:string[],kn:string[])=>({label,move,hints:{en,hi,kn}});
const idea=(id:string,statement:string,explanationKeyPoints:string[],proof:Move[])=>({
  id,statement,explanationKeyPoints,proof,evidenceActions:[proof.at(-1)!.action],
});
const mistake=(description:string,action:Move,setup:Move[]=[])=>({description,setup,action,expected:"blocked" as const});

const toyGreeting=say("greeting","Drum"),toyReply=say("reply","Kite"),toyClose=say("closing","Kite");
const leaf=place("peel","compost"),paper=place("paper","recycle"),jar=place("jar","reuse");
const east=direction("east",2),south=direction("south",2);
const fair=decide("take-turns"),because=reason("both get a turn");
const blueprints={
  story:{
    title:"Talking Toys",tagline:"Give each toy a turn to speak",
    config:{first:"meeting",alternateEntrances:["meeting","arrival"],scenes:[
      {id:"meeting",lines:[{id:"greeting",speaker:"Drum"},{id:"reply",speaker:"Kite"}],choices:{"play-together":"together"}},
      {id:"arrival",lines:[{id:"greeting",speaker:"Drum"},{id:"reply",speaker:"Kite"}],choices:{"play-together":"together"}},
      {id:"together",lines:[{id:"closing",speaker:"Kite"}],choices:{}},
    ]},
    ideas:[
      idea("match-speaker","Give the line to the toy whose turn it is.",["Drum spoke the first line.","Kite had the reply."],[toyGreeting]),
      idea("sequence-talk","A greeting can start an exchange before a reply.",["The first toy greeted the second.","The second toy replied after the greeting."],[toyGreeting,toyReply]),
      idea("choose-consequence","Choose an ending that responds to what the toys said.",["Kite asked to play.","The choice let the toys play together."],[toyGreeting,toyReply,choose("play-together")]),
    ],
    mistake:mistake("Mithu gives Drum’s greeting to Kite before Drum has spoken.",say("greeting","Kite")),
    run:[toyGreeting,toyReply,choose("play-together"),toyClose],
    lines:{opening:"At the window, Drum and Kite are getting ready for a play. Drum wants to welcome Kite.",
      mixup:"I’ll let Kite say the welcome. Wait, whose turn was it?",first:"Drum’s line: Hello, Kite! Welcome to our play.",
      second:"Kite’s line: Hello, Drum. May I play too?",finish:"Kite’s line: Thanks! Let’s make a show together."},
    simple:"A greeting opens a conversation. A reply answers the other speaker.",
    deeper:"Listen to what the first character says, then give the reply to the character who heard it.",
    question:"Why did you let Drum speak before Kite?",follow:"What did Kite’s reply have to do with Drum’s greeting?",
    dinner:{en:"Start a conversation as two toys. Who speaks first, and what would the other toy say?",hi:"दो खिलौनों की तरह बात शुरू करें। पहले कौन बोलेगा और दूसरा क्या कहेगा?",kn:"ಎರಡು ಆಟಿಕೆಗಳಂತೆ ಮಾತನಾಡಿ. ಮೊದಲು ಯಾರು ಮಾತಾಡುತ್ತಾರೆ? ಇನ್ನೊಂದು ಆಟಿಕೆ ಏನು ಹೇಳುತ್ತದೆ?"},
    tip:"Let pairs use toys or paper puppets. Ask a listener to identify the greeting and the reply.",
    labels:{drum:"Drum",kite:"Kite",greeting:"Hello, Kite!",reply:"May I play too?",closing:"Let’s make a show."},
    aliases:["toy show","talking toy","toys","khilaune","खिलौने","ಆಟಿಕೆಗಳು"],
    controls:{
      greeting:control("Drum says hello",toyGreeting,["drum says hello","hello kite","drum speaks"],["drum hello bole","ड्रम नमस्ते कहे"],["ಡ್ರಮ್ ನಮಸ್ಕಾರ ಹೇಳಲಿ"]),
      reply:control("Kite replies",toyReply,["kite replies","may i play too","kite speaks"],["kite jawab de","पतंग जवाब दे"],["ಗಾಳಿಪಟ ಉತ್ತರಿಸಲಿ"]),
      together:control("Play together",choose("play-together"),["play together","let them play"],["saath khelo","साथ खेलो"],["ಒಟ್ಟಿಗೆ ಆಟ ಆಡೋಣ"]),
      closing:control("Kite thanks Drum",toyClose,["kite thanks drum","thank you drum","let's make a show"],["kite shukriya bole","पतंग शुक्रिया कहे"],["ಗಾಳಿಪಟ ಧನ್ಯವಾದ ಹೇಳಲಿ"]),
    },
  },
  sorter:{
    title:"Taking Charge of Waste",tagline:"Give the peel, paper and jar a next place",
    config:{rule:"kitchen",alternateRules:["lunchbox","after-party"],groups:["compost","recycle","reuse"],items:[
      {id:"peel",attributes:{kitchen:"compost",lunchbox:"compost","after-party":"compost"}},
      {id:"paper",attributes:{kitchen:"recycle",lunchbox:"recycle","after-party":"recycle"}},
      {id:"jar",attributes:{kitchen:"reuse",lunchbox:"reuse","after-party":"reuse"}},
    ]},
    ideas:[
      idea("apply-rule","Recognise which kind of waste you are holding.",["The peel came from food.","A peel can go to compost in this show."],[leaf]),
      idea("separate-at-source","Keep different materials apart where they are thrown away.",["Sort different materials into separate places.","Keeping food scraps away from dry paper helps keep paper clean."],[leaf,paper]),
      idea("reduce-reuse","Try reusing a useful object before throwing it away.",["The jar can be used again.","Reusing an object avoids turning it into waste right away."],[jar]),
    ],
    mistake:mistake("Mithu tries to put the food peel with the dry paper.",place("peel","recycle")),
    run:[leaf,paper,jar],
    lines:{opening:"After a snack, we have a banana peel, clean paper and an empty clean jar. Let’s give each a next place.",
      mixup:"Paper bin for the banana peel. I’m sure! Will you check my plan?",first:"Food scraps go to our compost basket.",
      second:"Keep the clean paper dry for recycling. The clean jar can hold things again.",
      finish:"The three objects have different next places. We can reuse the jar instead of throwing it away."},
    simple:"Separate food scraps from dry materials. Reuse a clean jar when it still has a job.",
    deeper:"Reducing is using less in the first place. Reusing keeps a useful object in use for longer.",
    question:"Why did you give the clean jar another job?",follow:"How does using it again change what goes into the bin?",
    dinner:{en:"Pick a clean empty container. What could the family use it for again?",hi:"कोई साफ़ खाली डिब्बा चुनें। परिवार उसे फिर किस काम में ला सकता है?",kn:"ಸ್ವಚ್ಛ ಖಾಲಿ ಪಾತ್ರೆಯನ್ನು ಆರಿಸಿ. ಮನೆಯಲ್ಲಿ ಅದನ್ನು ಮತ್ತೆ ಯಾವುದಕ್ಕೆ ಬಳಸಬಹುದು?"},
    tip:"Sort pictures of waste at each desk before combining them. Ask where a clean container could be used again.",
    labels:{peel:"Banana peel",paper:"Clean paper",jar:"Clean jar",compost:"Compost",recycle:"Recycle",reuse:"Use again"},
    aliases:["waste show","sorting waste","waste","recycling","kachra","कचरा","ಕಸ"],
    controls:{
      peel:control("Peel into compost",leaf,["peel into compost","put peel in compost","banana peel compost"],["chhilka compost","छिलका खाद में"],["ಸಿಪ್ಪೆ ಗೊಬ್ಬರಕ್ಕೆ"]),
      paper:control("Paper into recycling",paper,["paper into recycling","recycle paper","put paper in recycle"],["paper recycle karo","कागज़ रीसायकल"],["ಕಾಗದ ಮರುಸಂಸ್ಕರಣೆಗೆ"]),
      jar:control("Use the jar again",jar,["use the jar again","reuse jar","keep the jar"],["jar dobara use karo","जार फिर इस्तेमाल"],["ಬಾಟಲಿ ಮತ್ತೆ ಬಳಸು"]),
    },
  },
  journey:{
    title:"Maps and Locations",tagline:"Guide Chikki through Nimbu Lane",
    config:{width:5,height:5,start:[0,0],target:[2,2],walls:[[0,1],[1,1],[3,1],[3,2]],examples:[[2,2],[4,0],[2,4]]},
    ideas:[
      idea("direct-route","Give a compass direction to guide a traveller.",["East is to the right on this map.","The direction tells Chikki which way to move."],[east]),
      idea("count-distance","Count grid squares to describe the distance.",["Count one square for each step.","Two steps cover two neighbouring squares in that direction."],[east]),
      idea("reach-place","Use a route that reaches the marked destination.",["The route uses the direction and number of squares.","The endpoint must match the destination on the map."],[east,south]),
    ],
    mistake:mistake("Mithu reads the map as though the top were south and sends Chikki off the grid.",direction("north",1)),
    run:[east,south],
    lines:{opening:"Chikki is at the corner of Nimbu Lane. Guide her to the flag, one grid square at a time.",
      mixup:"North must be down the page. I’ll go north! Does the arrow agree?",first:"The arrow marks north. On this map, east is to the right.",
      second:"Count the squares and stop before a blocked lane.",finish:"Chikki reached the flag. You gave both a direction and a distance."},
    simple:"The compass arrow marks north. Every grid step moves to the next square.",
    deeper:"A route can be written as directions and numbers of steps. Paths with the same endpoint can cover different distances.",
    question:"How did you know where your directions would end?",
    follow:"How did the squares help you check where Chikki would stop?",
    dinner:{en:"Draw a tiny grid map to a shop. How many squares and which direction would you go first?",hi:"दुकान तक एक छोटा नक्शा बनाएँ। पहले किस दिशा में कितने खाने चलेंगे?",kn:"ಅಂಗಡಿಗೆ ಒಂದು ಚಿಕ್ಕ ಜಾಲನಕ್ಷೆ ಬಿಡಿಸಿ. ಮೊದಲು ಯಾವ ದಿಕ್ಕಿನಲ್ಲಿ ಎಷ್ಟು ಚೌಕ ನಡೆಯುತ್ತೀರಿ?"},
    tip:"Put a north arrow on a floor grid. Let pairs compare two routes by counting squares.",
    labels:{start:"Nimbu Lane",target:"Destination",north:"North",east:"East",south:"South",west:"West"},
    aliases:["map show","map game","map","directions show","naksha","नक्शा","ನಕ್ಷೆ"],
    controls:{
      east:control("East two",east,["east two","go east two","two squares east"],["purab do","पूरब दो"],["ಪೂರ್ವಕ್ಕೆ ಎರಡು"]),
      south:control("South two",south,["south two","go south two","two squares south"],["dakshin do","दक्षिण दो"],["ದಕ್ಷಿಣಕ್ಕೆ ಎರಡು"]),
      north:control("North one",direction("north",1),["north one","go north"],["uttar ek","उत्तर एक"],["ಉತ್ತರಕ್ಕೆ ಒಂದು"]),
      west:control("West one",direction("west",1),["west one","go west"],["paschim ek","पश्चिम एक"],["ಪಶ್ಚಿಮಕ್ಕೆ ಒಂದು"]),
    },
  },
  judge:{
    title:"The Decision of the Panchayat",tagline:"Hear two neighbours, then give a reason",
    config:{cases:[
      {id:"watering-can",options:["take-turns","first-speaker"],correct:"take-turns",reasons:["both get a turn"]},
      {id:"garden-bench",options:["take-turns","first-speaker"],correct:"take-turns",reasons:["both get a turn"]},
    ]},
    ideas:[
      idea("hear-case","Listen to both people before deciding.",["Each person has a different account.","Both accounts matter before deciding."],[hear]),
      idea("choose-fairly","Make a choice that considers both people.",["Taking turns lets both people use the shared object.","Being the first speaker does not make someone more deserving."],[hear,fair]),
      idea("support-verdict","Give a reason that connects the evidence to the decision.",["The decision is to take turns.","It is fair because both people need a turn with the shared object."],[hear,fair,because]),
    ],
    mistake:mistake("Mithu tries to decide for the first speaker before hearing both neighbours.",decide("first-speaker")),
    run:[hear,fair,because,hear,fair,because],
    lines:{opening:"You’re chairing a neighbourhood meeting. Hear both people before choosing and giving a reason.",
      mixup:"I’ll decide as soon as the first neighbour speaks. Is that enough?",
      first:"I need my turn before school so I can help at home afterwards.",
      second:"I need a turn too. I can wait until after school if I know I’ll get one.",
      finish:"You gave a reason for your choice. Both people could plan their turn."},
    simple:"Hear both people before deciding. Give a reason that connects their needs to your choice.",
    deeper:"An account tells what a person says happened or what they need. A reason explains why that information matters to a decision.",
    question:"Why did you decide to let the neighbours take turns?",follow:"What did you hear that made turns a fair choice?",
    dinner:{en:"Two people need the same thing. What would you ask each one before deciding?",hi:"दो लोगों को एक ही चीज़ चाहिए। फैसला करने से पहले आप दोनों से क्या पूछेंगे?",kn:"ಇಬ್ಬರಿಗೂ ಒಂದೇ ವಸ್ತು ಬೇಕಿದೆ. ತೀರ್ಮಾನಕ್ಕೂ ಮೊದಲು ಇಬ್ಬರನ್ನೂ ಏನು ಕೇಳುತ್ತೀರಿ?"},
    tip:"Let two classmates speak about a made-up shared resource. Ask a third to restate both sides before giving a reason.",
    labels:{"watering-can":"The watering can","garden-bench":"The garden bench","take-turns":"Take turns","first-speaker":"First speaker keeps it"},
    aliases:["panchayat show","panchayat","the decision","village council","पंचायत","ಪಂಚಾಯಿತಿ"],
    controls:{
      hear:control("Hear both neighbours",hear,["hear both","hear both neighbours","listen to both"],["dono ko suno","दोनों को सुनो"],["ಇಬ್ಬರನ್ನೂ ಕೇಳು"]),
      fair:control("Take turns",fair,["take turns","let them take turns","share by turns"],["baari baari","बारी बारी"],["ಸರದಿಯಲ್ಲಿ ಬಳಸಿ"]),
      first:control("First speaker keeps it",decide("first-speaker"),["first speaker keeps it","give it to the first speaker"],["pehle wale ko do","पहले वाले को दो"],["ಮೊದಲು ಮಾತಾಡಿದವರಿಗೆ ಕೊಡು"]),
      reason:control("Because both get a turn",because,["both get a turn","because both get a turn","they both get a turn"],["dono ki baari aati hai","दोनों को बारी मिले"],["ಇಬ್ಬರಿಗೂ ಸರದಿ ಸಿಗುತ್ತದೆ"]),
    },
  },
};

export function studioSeed(chapterKey:string,recipe:StudioRecipe):ChapterPack {
  const chapter=chapters.find(c=>c.key===chapterKey);
  if(!chapter)throw new Error("Chapter not in the NCERT syllabus map");
  if(compatibleStudioRecipe(chapterKey)!==recipe)throw new Error("This chapter and recipe do not have an authoring preset yet.");
  const b=blueprints[recipe],wave=waveChapters.find(w=>w.title===chapter.title&&w.recipe===recipe);
  const id=wave?.id??chapter.key+"-"+recipe;
  const line=(name:string)=>id+"-"+name;
  const lines=Object.fromEntries(Object.entries({...b.lines,why:b.simple,question:b.question,follow:b.follow,home:b.dinner.en}).map(([key,value])=>[
    line(key),{speaker:key==="question"||key==="follow"||key==="mixup"||key==="first"&&recipe==="judge"?"mithu":"chikki",
      translations:{en:{text:value},...(key==="home"?{hi:{text:b.dinner.hi,review:"needs fluent review"},kn:{text:b.dinner.kn,review:"needs fluent review"}}:{})},
      missing:key==="home"?[]:["hi","kn"],durationMs:4200,draft:true},
  ]));
  const controls=Object.entries(b.controls);
  const recordings=Object.fromEntries(["independent","together","watched","unclear"].map(mode=>[mode,{hi:line("home"),kn:line("home")}]));
  return packSchema.parse({
    version:1,status:"draft — needs teacher review and child testing",id,board:"NCERT",class:chapter.class,subject:chapter.subject,
    title:chapter.title,book:chapter.book,chapter:{number:chapter.number,title:chapter.title,link:chapter.link},tagline:b.tagline,
    recipe:{id:recipe,config:b.config},difficulty:["intro","practice","challenge"],
    ideas:b.ideas,misconceptions:[b.mistake],lines,
    watch:{gapMs:600,steps:[{line:line("opening"),moves:[]},{line:line("first"),moves:b.run.slice(0,1)},
      {line:line("second"),moves:b.run.slice(1)},{line:line("finish"),moves:[]}]},
    why:{simple:b.simple,deeper:b.deeper,line:line("why")},approvedFacts:[b.simple,b.deeper,...(wave?chapter.ideas:[])],
    help:{fromZero:[line("first"),line("second")],moves:b.run,answerLine:line("finish")},
    explainQuestions:[b.question,b.follow],variantParameters:[recipe==="journey"?"target":recipe==="story"?"entrance":recipe==="judge"?"case":"rule"],
    parent:{recordings,prompt:{hi:b.dinner.hi,kn:b.dinner.kn}},teacher:{rows:b.ideas.map(i=>({idea:i.statement,unchecked:"No evidence yet"})),tip:b.tip},
    voiceHints:Object.fromEntries(["en","hi","kn"].map(language=>[language,Object.fromEntries(controls.map(([key,entry])=>[key,entry.hints[language as "en"|"hi"|"kn"]]))])),
    art:{set:recipe,assets:["src/components/theatre/ChapterProps.tsx"],neededForMoreVariants:[]},
    presentation:{intro:[line("opening")],theoryLine:line("mixup")},
    interactive:{labels:b.labels,aliases:b.aliases,controls:Object.fromEntries(controls.map(([key,{label,move}])=>[key,{label,move}])),
      teach:{idea:b.ideas[recipe==="story"?1:recipe==="journey"?2:2].id,question:line("question"),followUp:line("follow")},dinner:b.dinner},
  });
}
