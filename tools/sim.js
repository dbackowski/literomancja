// Symulacja balansu: boty rozgrywają wyprawy. Użycie:
//   node tools/sim.js . <casual|human|solver> <liczba wypraw> [ścieżka] [poziom 0–5]
// casual i human układają tylko słowa oznaczone w słowniku jako popularne (casual do 6 liter, human do 7), solver – dowolne.
const zlib=require('zlib'),fs=require('fs');require(require('path').resolve(process.argv[2],'core.js'));const LM=globalThis.LM;
globalThis.dict=new LM.Dict(zlib.gunzipSync(fs.readFileSync(process.argv[2]+'/slowa.bin')));
const mode=process.argv[3]||'human', N=+process.argv[4]||40;
// Boty casual i human przeszukują tylko słowa, które wolno im ułożyć (ok. 10 razy szybciej niż cały słownik).
const maxLen=mode==='casual'?6:7, words=mode==='solver'?dict:Object.create(dict);
if(mode!=='solver'){const keep=[],out=new Uint8Array(10);for(let k=0;k<dict.n;k++)if(dict.pop[k]&&dict.decode(dict.codes[k],out)<=maxLen)keep.push(k);
 Object.assign(words,{n:keep.length,codes:Float64Array.from(keep,k=>dict.codes[k]),pop:Uint8Array.from(keep,()=>1),masks:null});}
function bestMove(run){const f=run.fight;const ids=f.hand.filter(i=>i!==f.blot&&LM.tileCh(run,i)!=='#');const all=[];
 words.each(ids.map(i=>LM.tileCh(run,i)),w=>{const sel=LM.assign(run,ids,w);if(!sel)return;
  const fix=sel.map(s=>({id:s.id,ch:s.ch}));const c=LM.evaluate(run,fix);if(c.ok)all.push({dmg:c.dmg,sel:fix,w});});all.sort((a,b)=>b.dmg-a.dmg);return mode==='casual'?all[Math.min(all.length-1,4)]:all[0];}
const max=run=>LM.talMax?LM.talMax(run):6;   // LM.talMax: porównanie ze starszą wersją core.js
let res={},turns=[],dmgs=[],deaths={};
for(let k=0;k<N;k++){const run=LM.newRun("s"+k,false,process.argv[5],+process.argv[6]||0),los={rng:LM.hashStr("droga"+k)};let steps=0,ft=0;
 while(run.screen!=='end'&&steps++<2000){
  if(run.screen==='fight'){if(run.fight.turn===0&&run.scrolls.length&&run.fight.enemy.hp>40){LM.useScroll(run,0);if(run.screen!=='fight')continue;}let b=bestMove(run);ft++;
   if((!b||b.dmg<8)&&run.fight.exch>0){LM.exchange(run,[]);continue;}
   if(!b){LM.exchange(run,[]);continue;}  // bez wymian: Przeczekaj
   const it=LM.intent(run),inc=it.t==='atk'?it.v*it.n:0,en=run.fight.enemy,pat=LM.ENEMIES[en.key].pat.filter(p=>p[0]==='atk'),avgAtk=pat.reduce((a,p)=>a+p[1]*(p[2]||1),0)/pat.length*(en.atkS||1)+en.rage;
   const guard=b.dmg<en.hp+en.armor&&inc>0&&(inc>avgAtk*1.2||inc>=run.hp*0.4);  // Osłona przed silniejszym niż zwykle atakiem albo gdy grozi śmierć
   dmgs.push(b.dmg);LM.play(run,b.sel,guard);if(run.screen!=='fight'){turns.push([run.chapter,ft]);ft=0;}}
  else if(run.screen==='reward'){const o=run.offer.find(o=>o.t==='tal'&&run.talismans.length<max(run))||run.offer.find(o=>o.t!=='tal')||run.offer[0];
   LM.apply(run,o,o.t==='mod'?[run.bag[0].id]:o.t==='remove'?[run.bag.find(t=>'hgbjł'.includes(t.ch))?.id||run.bag[0].id]:[]);LM.advance(run);}
  else if(run.screen==='map'){const av=LM.available(run);const [r,c]=av[Math.floor(LM.rnd(los)*av.length)];LM.enterNode(run,r,c);ft=0;}
  else if(run.screen==='event'){const E=LM.EVENTS[run.event.id];const ok=E.choices.map((c,i)=>i).filter(i=>!E.choices[i].input&&(!E.choices[i].can||E.choices[i].can(run,run.event)));const i=ok[0];const res=LM.eventChoose(run,i);
    if(res&&res.pick){const o=res.pick;LM.apply(run,o,o.t==='remove'?run.bag.filter(t=>'#hgbj'.includes(t.ch)).concat(run.bag).slice(0,o.n).map(t=>t.id):[run.bag.find(t=>!t.mod&&t.ch!=='#').id]);}LM.advance(run);}
  else if(run.screen==='shop'){const buy=(it,ids)=>{if(it&&run.ink>=it.price&&LM.apply(run,it,ids))run.ink-=it.price;},item=t=>run.shop.find(i=>i.t===t);
   const tals=()=>{for(const it of run.shop)if(it.t==='tal'&&run.talismans.length<max(run))buy(it,[]);};
   tals();if(run.talismans.length>=max(run)){buy(item('slot'),[]);tals();}if(item('bind'))buy(item('bind'),[LM.canBind(run)[0]]);if(run.hp<run.hpMax*0.6)buy(item('heal'),[]);LM.advance(run);}
 }
 if(!run.result)throw new Error(`wyprawa ${k} utknęła na ekranie ${run.screen}`);
 const key=run.result.win?'WIN':('ch'+run.chapter+(run.row>=6?'boss':''));res[key]=(res[key]||0)+1;if(!run.result.win)deaths[run.result.enemy]=(deaths[run.result.enemy]||0)+1;}
console.log(mode,JSON.stringify(res));
console.log('porażki',Object.entries(deaths).sort((a,b)=>b[1]-a[1]).map(([e,n])=>e+' '+n).join(', '));
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
console.log('avg dmg/word',avg(dmgs).toFixed(1));
for(let c=0;c<3;c++){const t=turns.filter(x=>x[0]===c).map(x=>x[1]);console.log('ch',c,'avg turns/fight',avg(t).toFixed(1));}
