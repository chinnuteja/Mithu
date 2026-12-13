import {expect,it,vi} from "vitest";
import {createVoiceJournal,type VoiceTrace} from "./journal";

it("keeps a bounded in-memory window and clears the last observed outcome with it",()=>{
  const journal=createVoiceJournal(),update=vi.fn();
  const off=journal.subscribe(update);
  for(let i=0;i<12;i++){
    const row:VoiceTrace={intent:"action",layer:"local",source:"sarvam",action:"give ₹5",change:String(i),timing:{totalMs:750}};
    journal.add(row);
  }
  expect(journal.get()).toHaveLength(10);
  expect(journal.get()[0].change).toBe("2");
  journal.observe({outcome:"busy"});
  expect(journal.status()).toEqual({outcome:"busy"});
  journal.clear();
  expect(journal.get()).toEqual([]);
  expect(journal.status()).toBeUndefined();
  expect(update).toHaveBeenCalledTimes(14);
  off();
});
