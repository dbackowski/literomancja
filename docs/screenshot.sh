#!/bin/bash
# Regenerates docs/screenshot.png for the README: the start of a boss fight, with a word laid out in the spell field.
# Usage: docs/screenshot.sh        (needs Google Chrome; set CHROME=... if it lives elsewhere)
# A bot plays runs SEED0, SEED1, ... (always the first open map node, best word of at most MAXLEN letters) until it meets
# BOSS holding tiles for one of WORDS. Searching seeds keeps the script working when enemies or balance change.
set -euo pipefail
SEED=${SEED:-readme}
BOSS=${BOSS:-byk}
MAXLEN=${MAXLEN:-6}
WORDS=${WORDS:-zaklęcie książka księga wiersz pióro słowo litera zdanie żaba}   # any of these may end up in the spell field
W=${W:-1100}; H=${H:-680}
CHROME=${CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}

cd "$(dirname "$0")/.."
python3 build.py --web >/dev/null
OUT=${OUT:-docs/screenshot.png}
srv=; tmp=$(mktemp -d); trap '[ -n "$srv" ] && { kill $srv 2>/dev/null; wait $srv 2>/dev/null || true; }; rm -rf "$tmp"' EXIT
cp -R dist/. "$tmp/"; rm -f "$tmp/sw.js"

# saved run (same shape as page.html's localStorage) + hand tile ids of the word to lay out
state=$(SEED=$SEED BOSS=$BOSS MAXLEN=$MAXLEN WORDS=$WORDS node -e '
  const zlib=require("zlib"),fs=require("fs"); require("./core.js"); const LM=globalThis.LM;
  globalThis.dict=new LM.Dict(zlib.gunzipSync(fs.readFileSync("slowa.bin")));
  const max=+process.env.MAXLEN;
  function best(run){ const f=run.fight, ids=f.hand.filter(i=>i!==f.blot&&LM.tileCh(run,i)!=="#"); let b=null;
    dict.each(ids.map(i=>LM.tileCh(run,i)),w=>{ if(w.length>max) return; const s=LM.assign(run,ids,w); if(!s) return;
      const sel=s.map(x=>({id:x.id,ch:x.ch})), c=LM.evaluate(run,sel); if(c.ok&&(!b||c.dmg>b.dmg)) b={dmg:c.dmg,sel}; }); return b; }
  const {SEED,BOSS}=process.env, words=process.env.WORDS.split(" ");
  function play(seed){ const run=LM.newRun(seed,false);   // stops at the first boss (or when the run ends)
    for(let n=0;n<3000&&run.screen!=="end";n++){
      if(run.screen==="fight"){ if(LM.ENEMIES[run.fight.enemy.key].boss) break;
        const b=best(run); if(b) LM.play(run,b.sel); else LM.exchange(run,[]); }
      else if(run.screen==="map"){ const [r,c]=LM.available(run)[0]; LM.enterNode(run,r,c); }
      else if(run.screen==="reward"){ const o=run.offer.find(o=>o.t==="tal")||run.offer[0]; LM.apply(run,o,o.t==="tal"?[]:[run.bag[0].id]); LM.advance(run); }
      else if(run.screen==="event"){ const E=LM.EVENTS[run.event.id], i=E.choices.findIndex(c=>!c.input&&(!c.can||c.can(run,run.event)));
        const r=LM.eventChoose(run,i); if(r&&r.pick) LM.apply(run,r.pick,[run.bag.find(t=>!t.mod&&t.ch!=="#").id]); LM.advance(run); }
      else LM.advance(run);
    }
    return run; }
  for(let k=0;k<500;k++){
    if(LM.bossOf(LM.newRun(SEED+k,false))!==BOSS) continue;
    const run=play(SEED+k); if(run.screen!=="fight") continue;
    const hand=run.fight.hand.filter(i=>i!==run.fight.blot);
    for(const w of words){ const sel=LM.assign(run,hand,w); if(!sel) continue;
      console.error(`seed ${SEED+k}, word ${w}`); console.log(JSON.stringify({run,ids:sel.map(s=>s.id)})); process.exit(); }
  }
  throw new Error("no seed has "+BOSS+" and any of: "+words.join(", "));')

cat > "$tmp/shot.html" <<EOF
<!doctype html><meta charset="utf-8"><body style="margin:0;background:#16131d"><script>
const s=$state; localStorage.setItem('literomancja.run.v3',JSON.stringify(s.run));
localStorage.setItem('literomancja.settings.v1',JSON.stringify({speed:'off',sound:false,vibrate:false}));
const f=document.createElement('iframe'); f.src='index.html'; f.style='width:${W}px;height:${H}px;border:0'; document.body.append(f);
f.onload=()=>{ const d=f.contentDocument, q=x=>d.querySelector(x);
  const go=()=>{ if(!q('#cont')||q('#cont').disabled) return setTimeout(go,200); q('#cont').click();
    setTimeout(()=>s.ids.forEach(id=>q('[data-hand="'+id+'"]').click()),800); };
  go(); };
</script>
EOF

port=8778; (cd "$tmp" && exec python3 -m http.server $port >/dev/null 2>&1) & srv=$!; sleep 1
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=$W,$H --virtual-time-budget=15000 \
  --screenshot="$PWD/$OUT" "http://localhost:$port/shot.html" >/dev/null 2>&1
echo "wrote $OUT ($(($(wc -c < "$OUT")/1024)) KB)"
