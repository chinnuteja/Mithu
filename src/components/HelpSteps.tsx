import type {Scene} from "@/lib/propBox";

export type HelpStep="offer"|"show"|"together"|"alone";
export function HelpSteps({step,scene,advance,dismiss}:{step:HelpStep;scene:Scene;advance:()=>void;dismiss:()=>void}) {
  const shop=scene==="stall";
  const copy={
    offer:"Want to try a smaller scene with Chikki?",
    show:shop?"The guava costs ₹8. Chikki takes ₹8 out of ₹10 and puts ₹2 in the customer’s hand.":"Chikki puts a warm spoon and a cold spoon in the same air. After the same wait, look for drops on the cold spoon.",
    together:shop?"The customer paid ₹10 for an ₹8 guava. Hand them a ₹2 coin.":"The warm spoon is ready. Put out the cold spoon so we can compare them.",
    alone:shop?"A new customer is here. Give the change all by yourself.":"Both spoons are offstage. Can you set up the comparison yourself?",
  };
  return <section className="notebook-picker help-steps" aria-label="Help me steps">
    <h2>{{offer:"Try with Chikki",show:"I show",together:"We do",alone:"You do"}[step]}</h2>
    <p>{copy[step]}</p>
    {(step==="offer"||step==="show")&&<button className="bar-button" type="button" onClick={advance}>{step==="offer"?"Help me":"Let’s do one together"}</button>}
    <button className="link-button" type="button" onClick={dismiss}>{step==="offer"?"Keep directing":"Close help"}</button>
  </section>;
}
