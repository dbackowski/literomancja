#!/bin/bash
# Regenerates docs/screenshot.png for the README: a fight a few rooms into a run, with a word laid out in the spell field.
# Usage: docs/screenshot.sh        (needs Google Chrome; set CHROME=... if it lives elsewhere)
# A bot plays SEED from the start (always the first open map node, best word of at most MAXLEN letters)
# until FIGHTS fights are won, then stops at the start of the next one. Change SEED/FIGHTS if the shot looks dull.
set -euo pipefail
SEED=${SEED:-readme}
FIGHTS=${FIGHTS:-3}
MAXLEN=${MAXLEN:-6}
WORD=${WORD-remis}           # word laid out in the spell field (must fit the final hand; empty = the bot's best)
W=${W:-1100}; H=${H:-640}
CHROME=${CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}

cd "$(dirname "$0")/.."
python3 build.py --web >/dev/null
OUT=${OUT:-docs/screenshot.png}
srv=; tmp=$(mktemp -d); trap '[ -n "$srv" ] && { kill $srv 2>/dev/null; wait $srv 2>/dev/null || true; }; rm -rf "$tmp"' EXIT
cp -R dist/. "$tmp/"; rm -f "$tmp/sw.js"

# saved run (same shape as page.html's localStorage) + hand tile ids of the word to lay out
state=$(SEED=$SEED FIGHTS=$FIGHTS MAXLEN=$MAXLEN WORD=$WORD node -e '
  const zlib=require("zlib"),fs=require("fs"); require("./core.js"); const LM=globalThis.LM;
  globalThis.dict=new LM.Dict(zlib.gunzipSync(fs.readFileSync("slowa.bin")));
  const max=+process.env.MAXLEN;
  function best(run){ const f=run.fight, ids=f.hand.filter(i=>i!==f.blot&&LM.tileCh(run,i)!=="#"); let b=null;
    dict.each(ids.map(i=>LM.tileCh(run,i)),w=>{ if(w.length>max) return; const s=LM.assign(run,ids,w); if(!s) return;
      const sel=s.map(x=>({id:x.id,ch:x.ch})), c=LM.evaluate(run,sel); if(c.ok&&(!b||c.dmg>b.dmg)) b={dmg:c.dmg,sel}; }); return b; }
  const run=LM.newRun(process.env.SEED,false); let won=0;
  for(let n=0;n<3000&&run.screen!=="end";n++){
    if(run.screen==="fight"){ if(won>=+process.env.FIGHTS&&run.fight.turn===0) break;
      const b=best(run); if(b) LM.play(run,b.sel); else LM.exchange(run,[]); if(run.screen!=="fight") won++; }
    else if(run.screen==="map"){ const [r,c]=LM.available(run)[0]; LM.enterNode(run,r,c); }
    else if(run.screen==="reward"){ const o=run.offer.find(o=>o.t==="tal")||run.offer[0]; LM.apply(run,o,o.t==="tal"?[]:[run.bag[0].id]); LM.advance(run); }
    else if(run.screen==="event"){ const E=LM.EVENTS[run.event.id], i=E.choices.findIndex(c=>!c.input&&(!c.can||c.can(run,run.event)));
      const r=LM.eventChoose(run,i); if(r&&r.pick) LM.apply(run,r.pick,[run.bag.find(t=>!t.mod&&t.ch!=="#").id]); LM.advance(run); }
    else LM.advance(run);
  }
  if(run.screen!=="fight") throw new Error("bot did not reach a fight (screen: "+run.screen+")");
  const f=run.fight, w=process.env.WORD, hand=f.hand.filter(i=>i!==f.blot);
  const sel=w ? LM.assign(run,hand,w) : (best(run)||{}).sel;
  if(!sel) throw new Error(w ? `"${w}" does not fit the hand: ${hand.map(i=>LM.tileCh(run,i)).join("")}` : "no word in hand");
  console.log(JSON.stringify({run,ids:sel.map(s=>s.id)}));')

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
