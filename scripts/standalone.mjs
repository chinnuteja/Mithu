// Shared by `npm run fallback` and `npm run demo:check`: build the standalone production
// server (as the Dockerfile does) and start it with an explicit, speech-only configuration.
import {spawn,spawnSync} from "node:child_process";
import {cpSync,existsSync,mkdirSync} from "node:fs";
import {dirname,join,resolve} from "node:path";

export const root=resolve(import.meta.dirname,"..");
const standalone=join(root,".next","standalone");

export function prepareBuild({build=true}={}){
  if(Number(process.versions.node.split(".")[0])<24)throw new Error("Node 24 or newer is required (found "+process.version+").");
  if(build){
    const built=spawnSync(process.execPath,[join(root,"node_modules","next","dist","bin","next"),"build"],{cwd:root,stdio:"inherit"});
    if(built.status!==0)throw new Error("next build failed");
  }
  if(!existsSync(join(standalone,"server.js")))throw new Error("No standalone build found. Run without --no-build.");
  // The standalone server serves these folders only when they sit next to it.
  cpSync(join(root,"public"),join(standalone,"public"),{recursive:true});
  cpSync(join(root,".next","static"),join(standalone,".next","static"),{recursive:true});
}

/** Model features, Studio and mock replies are always off. Values in `env` win over .env. */
export function serverEnv({port,host="127.0.0.1",db,env={}}){
  mkdirSync(dirname(db),{recursive:true});
  return {
    ...process.env,
    NODE_ENV:"production",NEXT_TELEMETRY_DISABLED:"1",PORT:String(port),HOSTNAME:host,
    MITHU_CLASS_DB:db,STUDIO_ENABLED:"0",MOCK_LIVE:"0",
    MITHU_ENABLE_MODEL_ROUTING:"0",MITHU_ENABLE_MODEL_GRADING:"0",
    // A laptop demo can open many scenes in a day. Override with MAX_SESSIONS_PER_DAY in the shell.
    MAX_SESSIONS_PER_DAY:process.env.MAX_SESSIONS_PER_DAY??"240",
    ...env,
  };
}

export function startServer(options,stdio="inherit"){
  const child=spawn(process.execPath,[join(standalone,"server.js")],{cwd:standalone,env:serverEnv(options),stdio});
  const url=`http://localhost:${options.port}`;
  async function ready(timeoutMs=60_000){
    const until=Date.now()+timeoutMs;
    while(Date.now()<until){
      if(child.exitCode!==null)throw new Error("Server exited with code "+child.exitCode);
      try{if((await fetch(url+"/api/health")).ok)return;}catch{}
      await new Promise(r=>setTimeout(r,300));
    }
    throw new Error("Server did not become healthy at "+url);
  }
  function stop(){return new Promise(r=>{if(child.exitCode!==null)return r();child.once("exit",()=>r());child.kill();});}
  return {child,url,ready,stop};
}

export const resolveRoot=path=>resolve(root,path);
