/** Short, on-device command detector. Keeps spectral features for one utterance only. */
export type Keyword = "stop"|"open";
export type Template = {word:Keyword; frames:number[][]};
const N=320, rate=16000;
const bands=[250,380,520,680,870,1100,1380,1700,2100,2550,3100,3750,4500,5400,6500];
const coefficients=bands.map(f=>2*Math.cos(2*Math.PI*f/rate));
const windowing=Array.from({length:N},(_,i)=>0.54-0.46*Math.cos(2*Math.PI*i/(N-1)));
function spectrum(samples:Float32Array){
  const log=coefficients.map(c=>{let a=0,b=0;for(let i=0;i<N;i++){const v=samples[i]*windowing[i]+c*a-b;b=a;a=v;}return Math.log(1e-7+a*a+b*b-c*a*b);});
  const avg=log.reduce((a,b)=>a+b)/log.length;
  const norm=Math.sqrt(log.reduce((a,b)=>a+(b-avg)**2,0))||1;
  return log.map(v=>Math.round((v-avg)/norm*1000)/1000);
}
function distance(a:number[][],b:number[][]){
  if(a.length<b.length*.48||a.length>b.length*1.9)return 1;
  let prev=new Float32Array(b.length+1).fill(Infinity);prev[0]=0;
  for(const frame of a){
    const next=new Float32Array(b.length+1).fill(Infinity);
    for(let j=1;j<=b.length;j++){
      const dot=frame.reduce((sum,x,k)=>sum+x*b[j-1][k],0);
      next[j]=1-dot+Math.min(prev[j]+.035,next[j-1]+.035,prev[j-1]);
    }prev=next;
  }
  return prev[b.length]/Math.max(a.length,b.length);
}
export function matchKeyword(frames:number[][],templates:Template[],allowed:Keyword[]):Keyword|undefined{
  if(frames.length<5||frames.length>75)return;
  let best=0.17,word:Keyword|undefined;
  for(const t of templates){if(!allowed.includes(t.word))continue;const d=distance(frames,t.frames);if(d<best){best=d;word=t.word;}}
  return word;
}
export class KeywordEar{
  private samples=new Float32Array(N);private pos=0;private frames:number[][]=[];private quiet=0;private noise=.001;
  push(chunk:Float32Array,onWord:(frames:number[][])=>void){
    for(const sample of chunk){
      this.samples[this.pos++]=sample;
      if(this.pos!==N)continue;this.pos=0;
      const energy=Math.sqrt(this.samples.reduce((sum,v)=>sum+v*v,0)/N);
      if(energy>Math.max(.003,this.noise*2.6)){
        this.quiet=0;if(this.frames.length<78)this.frames.push(spectrum(this.samples));
      }else if(this.frames.length){
        if(++this.quiet===4){if(this.frames.length<76)onWord(this.frames);this.frames=[];this.quiet=0;}
        else if(this.frames.length<78)this.frames.push(spectrum(this.samples));
      }else this.noise=.96*this.noise+.04*Math.min(energy,.015);
    }
  }
}

