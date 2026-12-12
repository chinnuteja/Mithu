export const spokenLanguages = ["en","hi","kn"] as const;
export type SpokenLanguage = typeof spokenLanguages[number];
export const languageNames = { en:"English", hi:"Hindi + English", kn:"Kannada + English" } as const;
const key = "mithu.spoken-language.v1";

export function isSpokenLanguage(value: unknown): value is SpokenLanguage {
  return value === "en" || value === "hi" || value === "kn";
}

export function readLanguage(storage: Pick<Storage,"getItem">): {language:SpokenLanguage; chosen:boolean} {
  try {
    const value=storage.getItem(key);
    if(isSpokenLanguage(value)) return {language:value,chosen:true};
  } catch { /* Storage may be unavailable in private mode. */ }
  return {language:"en",chosen:false};
}

export function saveLanguage(storage:Pick<Storage,"setItem">,language:SpokenLanguage) {
  try {storage.setItem(key,language);} catch { /* Keep the selection in memory. */ }
}
