import {describe,expect,it} from "vitest";
import {explainMentions,mentionSummary,shopReaction,shopReply,shortLine,teachLine,waterReply} from "./storyFlow";

const sale={price:13,paid:20};

describe("explainMentions",()=>{
  it("hears this sale's numbers in words or digits",()=>{
    expect(explainMentions("stall","twenty minus thirteen is seven",sale)).toEqual(["price","payment","change","subtract"]);
    expect(explainMentions("stall","20 - 13 = 7",sale)).toEqual(["price","payment","change"]);
    expect(explainMentions("stall","bees mein se terah",sale)).toEqual(["price","payment"]);
    expect(explainMentions("stall","ಇಪ್ಪತ್ತು ಹದಿಮೂರು",sale)).toEqual(["price","payment"]);
  });
  it("hears methods without numbers",()=>{
    expect(explainMentions("stall","I counted up from the price",sale)).toEqual(["price","count-up"]);
    expect(explainMentions("stall","you keep the price and give the rest",sale)).toEqual(["price","keep"]);
  });
  it("ignores numbers that are not this sale's",()=>{
    expect(explainMentions("stall","I gave five and two",sale)).toEqual([]);
    expect(explainMentions("stall","",sale)).toEqual([]);
  });
  it("hears the spoon ideas",()=>{
    expect(explainMentions("water","the cold spoon takes water from the air")).toEqual(["cold","air","drops"]);
    expect(explainMentions("water","bhaap thandi hoke paani banti hai")).toEqual(["vapour","drops"]);
    expect(explainMentions("water","I don't know")).toEqual([]);
  });
});

describe("Mithu's reply follows what was said",()=>{
  it("names the default sale's numbers only for the default sale",()=>{
    expect(shopReply(["price","payment","change","subtract"],sale)).toBe("flow-got-both-13");
    expect(shopReply(["price","payment"],{price:8,paid:10})).toBe("flow-got-both");
    expect(shopReply(["change"],sale)).toBe("flow-got-change-7");
    expect(shopReply(["subtract"],sale)).toBe("flow-got-minus");
    expect(shopReply(["count-up"],sale)).toBe("flow-got-countup");
    expect(shopReply(["keep"],sale)).toBe("flow-got-keep");
  });
  it("asks again when nothing useful was heard",()=>{
    expect(shopReply([],sale)).toBeUndefined();
    expect(shopReply(["price"],sale)).toBeUndefined();
    expect(waterReply([])).toBeUndefined();
  });
  it("orders the spoon replies from fullest idea down",()=>{
    expect(waterReply(["cold","air"])).toBe("flow-got-air-cold");
    expect(waterReply(["vapour"])).toBe("flow-got-air");
    expect(waterReply(["cold","drops"])).toBe("flow-got-cold");
    expect(waterReply(["drops"])).toBe("flow-got-drops");
  });
  it("asks about seven only when seven is the change",()=>{
    expect(teachLine("stall",sale)).toBe("flow-teach-shop-7");
    expect(teachLine("stall",{price:15,paid:20})).toBe("flow-teach-shop");
    expect(teachLine("water")).toBe("flow-teach-spoon");
  });
});

describe("wrong answers",()=>{
  it("classifies the hand",()=>{
    expect(shopReaction(0,7)).toBe("none");
    expect(shopReaction(5,7)).toBe("short");
    expect(shopReaction(9,7)).toBe("over");
    expect(shopReaction(7,7)).toBe("exact");
  });
  it("names the sale only when that recording exists",()=>{
    expect(shortLine(sale)).toBe("flow-short-13");
    expect(shortLine({price:17,paid:20})).toBe("flow-short-17");
    expect(shortLine({price:13,paid:50})).toBe("flow-short");
  });
});

describe("mentionSummary is a description, never a grade",()=>{
  it("reads plainly",()=>{
    expect(mentionSummary(true,["price","payment"])).toBe("Explained aloud — mentioned the price and what was paid");
    expect(mentionSummary(true,[])).toBe("Explained aloud — no key words heard");
    expect(mentionSummary(false,[])).toBe("Not heard");
    expect(mentionSummary(true,["cold","air","drops"])).not.toMatch(/correct|right|grade/i);
  });
});
