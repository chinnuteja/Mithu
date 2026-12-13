import {z} from "zod";
import {loadPropBox, savePropBox} from "./propBox.ts";
import {readLanguage, saveLanguage} from "./voice/languages.ts";

export const marks = {leaf:"🍃", boat:"⛵", star:"★", kite:"🪁", flower:"✿", moon:"☾"} as const;
const markSchema = z.enum(["leaf","boat","star","kite","flower","moon"]);
export type Mark = z.infer<typeof markSchema>;
export const notebookSchema = z.strictObject({id:z.uuid(),mark:markSchema,nickname:z.string().max(20),class:z.union([z.literal(3),z.literal(5)]).optional()});
export type Notebook = z.infer<typeof notebookSchema>;
type StorageAccess = Pick<Storage,"getItem"|"setItem"|"removeItem">;
const indexKey = "mithu.notebooks.v1";
const indexSchema = z.strictObject({active:z.uuid().nullable(),notebooks:z.array(notebookSchema)});
export type NotebookIndex = z.infer<typeof indexSchema>;

export function readNotebooks(db:Pick<Storage,"getItem">):NotebookIndex {
  try { return indexSchema.parse(JSON.parse(db.getItem(indexKey) ?? "null")); }
  catch { return {active:null,notebooks:[]}; }
}

export function saveNotebooks(db:Pick<Storage,"setItem">,index:NotebookIndex) {
  try { db.setItem(indexKey,JSON.stringify(index)); } catch { /* Shared browsing can block storage. */ }
}

export function notebookStorage(db:StorageAccess,id:string):StorageAccess {
  const key=(name:string)=>"mithu.notebook."+id+"."+name;
  return {
    getItem:name=>db.getItem(key(name)),
    setItem:(name,value)=>db.setItem(key(name),value),
    removeItem:name=>db.removeItem(key(name)),
  };
}

export function addNotebook(db:StorageAccess,index:NotebookIndex,notebook:Notebook):NotebookIndex {
  notebook=notebookSchema.parse({...notebook,nickname:notebook.nickname.trim()});
  if(index.notebooks.length===0){
    const scope=notebookStorage(db,notebook.id);
    savePropBox(scope,loadPropBox(db));
    const preference=readLanguage(db);
    if(preference.chosen)saveLanguage(scope,preference.language);
  }
  const next={active:notebook.id,notebooks:[...index.notebooks,notebook]};
  saveNotebooks(db,next);
  return next;
}

export function deleteNotebook(db:StorageAccess&Pick<Storage,"key"|"length">,id:string){
  const index=readNotebooks(db);
  const prefix="mithu.notebook."+id+".";
  const keys=Array.from({length:db.length},(_,i)=>db.key(i)).filter((key):key is string=>!!key&&key.startsWith(prefix));
  for(const key of keys)db.removeItem(key);
  const notebooks=index.notebooks.filter(notebook=>notebook.id!==id);
  const active=index.active===id?notebooks.at(-1)?.id??null:index.active;
  saveNotebooks(db,{notebooks,active});
}

export function notebookName(notebook:Notebook) {
  return notebook.nickname || notebook.mark[0].toUpperCase()+notebook.mark.slice(1);
}
