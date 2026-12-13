import {expect,it} from "vitest";
import {addNotebook,notebookStorage,readNotebooks} from "./profiles.ts";
import {loadPropBox,savePropBox} from "./propBox.ts";

it("migrates the old box once and isolates the next child's props and progress",()=>{
  const entries=new Map<string,string>();
  const db={getItem:(key:string)=>entries.get(key)??null,setItem:(key:string,value:string)=>{entries.set(key,value);},removeItem:(key:string)=>{entries.delete(key);}};
  savePropBox(db,{pins:["spoon"],role:"You"});
  const first=addNotebook(db,readNotebooks(db),{id:"5565605c-0830-4ea0-837e-4e27ee497241",mark:"boat",nickname:""});
  const next=addNotebook(db,first,{id:"663a1e12-8611-494f-a5a9-794a39fe5af3",mark:"leaf",nickname:"Lulu"});
  expect(readNotebooks(db).active).toBe(next.active);
  expect(loadPropBox(notebookStorage(db,next.notebooks[0].id))).toEqual({pins:["spoon"],role:"You"});
  expect(loadPropBox(notebookStorage(db,next.notebooks[1].id))).toEqual({pins:[]});
});

it("deletes only the selected profile's private keys and picks a surviving notebook",async()=>{
  const {addNotebook,deleteNotebook,notebookStorage,readNotebooks}=await import("./profiles");
  const map=new Map<string,string>();
  const storage={
    get length(){return map.size;},
    key:(n:number)=>[...map.keys()][n]??null,
    getItem:(key:string)=>map.get(key)??null,
    setItem:(key:string,value:string)=>{map.set(key,value);},
    removeItem:(key:string)=>{map.delete(key);},
  };
  const a={id:"3565605c-0830-4ea0-837e-4e27ee497241",mark:"leaf" as const,nickname:"A"};
  const b={id:"3565605c-0830-4ea0-837e-4e27ee497242",mark:"boat" as const,nickname:"B"};
  const index=addNotebook(storage,{active:null,notebooks:[]},a);
  addNotebook(storage,index,b);
  notebookStorage(storage,a.id).setItem("private","keep");
  notebookStorage(storage,b.id).setItem("private","remove");
  deleteNotebook(storage,b.id);
  expect(readNotebooks(storage)).toEqual({active:a.id,notebooks:[a]});
  expect(notebookStorage(storage,a.id).getItem("private")).toBe("keep");
  expect(notebookStorage(storage,b.id).getItem("private")).toBeNull();
});
