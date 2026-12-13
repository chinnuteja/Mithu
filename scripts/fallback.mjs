// Run the production build on this laptop for a demo without the deployed link.
// Usage: npm run fallback                       build, then serve http://localhost:3000
//        npm run fallback -- --no-build         reuse the last build
//        npm run fallback -- --port=3001 --db=.data/fallback-classes.sqlite
//
// Speech-only configuration: SARVAM_API_KEY from .env (if set) gives live speech-to-text.
// Model routing, model grading, Studio and mock replies are forced off for this process.
// Without a key, or with the network off, touch play, Watch and bundled audio still work.
// Class data goes to a SQLite file on disk, so it survives a restart.
// localhost counts as a secure origin, so the laptop's own microphone works without HTTPS.
import {prepareBuild,resolveRoot,startServer} from "./standalone.mjs";

const args=new Map(process.argv.slice(2).map(arg=>{const [k,v]=arg.replace(/^--/,"").split("=");return [k,v??"1"];}));
const port=args.get("port")??process.env.PORT??"3000";
const db=resolveRoot(args.get("db")??".data/fallback-classes.sqlite");

prepareBuild({build:!args.has("no-build")});
const server=startServer({port,host:args.get("host")??"127.0.0.1",db});
console.log(`\nMithu fallback: http://localhost:${port}  (class data: ${db})`);
console.log("Speech-to-text uses SARVAM_API_KEY from .env when present. Models, Studio and mock replies are off. Ctrl+C to stop.\n");
for(const signal of ["SIGINT","SIGTERM"])process.on(signal,()=>void server.stop().then(()=>process.exit(0)));
server.child.on("exit",code=>process.exit(code??0));
