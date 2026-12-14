/* JKM CHESS ASSISTANT — Stockfish UCI Web Worker. Training/review use. */
(()=> {
 const $=id=>document.getElementById(id), files="abcdefgh";
 if(typeof Chess==="undefined"){alert("chess.js gagal dimuat. Periksa koneksi internet.");return}
 const game=new Chess(),glyph={wK:"♔",wQ:"♕",wR:"♖",wB:"♗",wN:"♘",wP:"♙",bK:"♚",bQ:"♛",bR:"♜",bB:"♝",bN:"♞",bP:"♟"};
 let worker=null,ready=false,busy=false,flipped=false,selected=null,legal=[],lastMove=null,drag=null,lastEval=null,analysisToken=0,latestLines=[];
 let workerUrl=localStorage.getItem("jkmStockfishUrl")||$("workerUrl").value;
 const say=s=>{const t=$("toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2300)};
 function status(s,on=false){$("engineState").textContent=s;$("headerStatus").textContent=s.toUpperCase();$("engineLed").classList.toggle("on",on);$("headerLed").classList.toggle("on",on);$("bubbleStatus").textContent=s.toUpperCase()}
 function render(){
  const ranks=flipped?[1,2,3,4,5,6,7,8]:[8,7,6,5,4,3,2,1],fs=flipped?[..."hgfedcba"]:[..."abcdefgh"];
  $("board").innerHTML="";$("ranks").innerHTML="";$("files").innerHTML="";
  ranks.forEach(x=>{let n=document.createElement("span");n.textContent=x;$("ranks").append(n)});
  fs.forEach(x=>{let n=document.createElement("span");n.textContent=x;$("files").append(n)});
  ranks.forEach((r,ri)=>fs.forEach((f,fi)=>{let sq=f+r,el=document.createElement("div");el.className="sq "+((ri+fi)%2?"dark":"light");if(selected===sq)el.classList.add("selected");if(legal.includes(sq))el.classList.add("legal");if(lastMove&&lastMove.includes(sq))el.classList.add("last");let p=game.get(sq);if(p){let span=document.createElement("span");span.className="piece "+p.color;span.textContent=glyph[p.color+p.type.toUpperCase()];el.append(span)}el.addEventListener("click",()=>squareClick(sq));$("board").append(el)}));
  $("turnText").textContent=game.turn()==="w"?"WHITE TO MOVE":"BLACK TO MOVE";$("moveCount").textContent=game.history().length?game.history().length+" PLIES":"START POSITION";history();
 }
 function squareClick(sq){
  const edit=$("editor").value;
  if(edit){if(edit==="erase")game.remove(sq);else game.put({color:edit[0],type:edit[1].toLowerCase()},sq);selected=null;legal=[];lastMove=null;render();invalidate();return}
  if(selected&&legal.includes(sq)){let m=game.move({from:selected,to:sq,promotion:"q"});if(m){lastMove=[m.from,m.to];selected=null;legal=[];render();invalidate();return}}
  let p=game.get(sq);if(p&&p.color===game.turn()){selected=sq;legal=game.moves({square:sq,verbose:true}).map(m=>m.to)}else{selected=null;legal=[]}render();
 }
 function history(){let h=game.history(),arr=[];for(let i=0;i<h.length;i+=2)arr.push((i/2+1)+". "+h[i]+(h[i+1]?" "+h[i+1]:""));$("historyText").textContent=arr.length?arr.join("   "):"Belum ada langkah."}
 function invalidate(){analysisToken++;if(busy&&worker){worker.postMessage("stop");busy=false;controls(false)}$("best").innerHTML='<span class="subtle">Posisi berubah. Jalankan analisis ulang.</span>';$("lines").innerHTML='<div class="subtle">Belum dianalisis untuk posisi ini.</div>';$("threat").textContent="Analisis ulang posisi untuk memperbarui catatan.";lastEval=null}
 function controls(v){$("progress").classList.toggle("hidden",!v);$("stop").disabled=!v;$("analyze").disabled=v;$("reanalyze").disabled=v}
 function startEngine(){
  if(ready)return Promise.resolve(true);
  if(worker){worker.terminate();worker=null}
  status("Memuat Stockfish WASM…",false);
  return new Promise(resolve=>{
   try{
    // A Blob bootstrap keeps the app itself same-origin while importing the pinned engine script.
    // locateFile points Emscripten at the matching .wasm beside the engine JS.
    const bootstrap = `self.Module = self.Module || {}; self.Module.locateFile = (path) => new URL(path, ${JSON.stringify(workerUrl)}).href; importScripts(${JSON.stringify(workerUrl)});`;
    const blobUrl = URL.createObjectURL(new Blob([bootstrap], {type:"text/javascript"}));
    worker=new Worker(blobUrl);
    worker.addEventListener("error",()=>URL.revokeObjectURL(blobUrl),{once:true});
    let done=false,timer=setTimeout(()=>{if(!done){status("Engine gagal dimuat",false);say("Stockfish gagal dimuat. Periksa URL/CDN.");resolve(false)}},18000);
    worker.onmessage=e=>{
     const line=typeof e.data==="string"?e.data:"";
     if(line==="uciok")worker.postMessage("isready");
     if(line==="readyok"&&!ready){ready=true;done=true;clearTimeout(timer);status("Stockfish siap",true);$("startEngine").textContent="✓ ENGINE AKTIF";say("Stockfish berhasil aktif.");resolve(true)}
     if(line.startsWith("info ")&&busy)parseInfo(line);
     if(line.startsWith("bestmove")&&busy){busy=false;controls(false);status("Analisis selesai",true);$("depthNote").textContent="Analisis selesai • "+new Date().toLocaleTimeString("id-ID");}
    };
    worker.onerror=()=>{clearTimeout(timer);ready=false;status("Engine error",false);say("Worker tidak dapat dijalankan. Coba URL Stockfish WASM lain.");resolve(false)};
    worker.postMessage("uci");
   }catch(err){status("Engine gagal",false);say(err.message);resolve(false)}
  })
 }
 function parseInfo(line){
  const depth=+(line.match(/\bdepth (\d+)/)||[])[1]||0;
  const multipv=+(line.match(/\bmultipv (\d+)/)||[])[1]||1;
  const cpMatch=line.match(/\bscore cp (-?\d+)/),mateMatch=line.match(/\bscore mate (-?\d+)/);
  const pov=cpMatch?+cpMatch[1]/100:mateMatch?Math.sign(+mateMatch[1])*99:null;
  const bound=line.includes("lowerbound")?" ≥":line.includes("upperbound")?" ≤":"";
  const pv=(line.match(/\bpv (.+)$/)||[])[1]||"";
  if(!pv)return;
  latestLines[multipv-1]={depth,score:pov,mate:mateMatch?+mateMatch[1]:null,bound,pv};
  if(multipv===1&&pov!==null){let white=game.turn()==="w"?pov:-pov;lastEval=white;renderEval(white,mateMatch?+mateMatch[1]:null,bound);$("depthNote").textContent="Depth "+depth+" • MultiPV "+$("multipv").value+" • "+(line.match(/\bnodes (\d+)/)||[])[1]+" nodes"}
  renderLines();
 }
 function evalText(v){return v>1?"Putih unggul":v< -1?"Hitam unggul":"Posisi seimbang"}
 function renderEval(white,mate,bound){
  $("eval").textContent=mate!==null?"M"+mate:(white>0?"+":"")+white.toFixed(2)+bound;
  $("evalText").textContent=evalText(white);
  $("evalFill").style.width=Math.max(3,Math.min(97,50+white*13))+"%";
  // Heuristic display only; this is not a calibrated probability model.
  const prob=Math.round(100/(1+Math.exp(-0.75*white)));
  $("winProb").textContent=prob+"% putih (estimasi)";
  $("miniInfo").textContent=evalText(white)+" • evaluasi mesin";
 }
 function uciToSan(uci,fen){try{let g=new Chess(fen),m=g.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]||"q"});return m?m.san:uci}catch(e){return uci}}
 function renderLines(){
  let fen=game.fen(),valid=latestLines.filter(Boolean).slice(0,+$("multipv").value);if(!valid.length)return;
  $("lines").innerHTML="";
  valid.forEach((item,i)=>{let g=new Chess(fen),sans=[];item.pv.split(" ").slice(0,12).forEach(u=>{try{let m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||"q"});if(m)sans.push(m.san)}catch(e){}});let el=document.createElement("div");el.className="line";let score=item.mate!==null?"M"+item.mate:(item.score>0?"+":"")+item.score.toFixed(2);el.innerHTML="<b>"+(i+1)+".</b><span><strong>"+score+"</strong> &nbsp; "+sans.join(" · ")+"</span>";$("lines").append(el)});
  let first=valid[0],uci=first.pv.split(" ")[0],san=uciToSan(uci,fen);
  $("best").innerHTML='<div class="best-move"><div><div class="best-meta">TOP ENGINE MOVE • '+(first.depth||"—")+' DEPTH</div><div class="best-san">'+san+' <small style="font-size:10px;color:#91a4bd">'+uci.slice(0,2)+' → '+uci.slice(2,4)+'</small></div></div><span class="best-tag">BEST LINE</span></div>';
  $("miniBest").textContent=san;
  let g=new Chess(fen);try{g.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]||"q"})}catch(e){}
  const checks=g.isCheck()?"Langkah teratas memberi skak. ":"";
  const threats=game.inCheck()?"Posisi saat ini: raja sedang dalam skak. ":game.moves().length===0?"Posisi terminal: tidak ada langkah legal. ":"";
  $("threat").textContent=threats+checks+"Periksa variasi kandidat dan respons lawan pada principal variation. Klasifikasi blunder memerlukan perbandingan evaluasi sebelum dan sesudah langkah.";
 }
 async function analyze(){
  if(!await startEngine())return;
  if(busy){worker.postMessage("stop");busy=false}
  latestLines=[];analysisToken++;const fen=game.fen(),token=analysisToken;
  $("best").innerHTML='<span class="subtle">Stockfish sedang menghitung…</span>';$("lines").innerHTML="";$("threat").textContent="Menganalisis ancaman dan variasi…";controls(true);status("Menganalisis posisi",true);
  worker.postMessage("stop");worker.postMessage("ucinewgame");worker.postMessage("setoption name Threads value 2");worker.postMessage("setoption name Hash value 128");worker.postMessage("setoption name MultiPV value "+$("multipv").value);worker.postMessage("position fen "+fen);worker.postMessage("go depth "+$("depth").value);
  busy=true;
 }
 $("startEngine").onclick=startEngine;$("analyze").onclick=analyze;$("reanalyze").onclick=analyze;$("miniAnalyze").onclick=analyze;
 $("stop").onclick=()=>{if(worker&&busy){worker.postMessage("stop");busy=false;controls(false);status("Analisis dihentikan",true);say("Analisis dihentikan.")}};
 $("undo").onclick=()=>{if(game.undo()){lastMove=null;selected=null;legal=[];render();invalidate()}};
 $("reset").onclick=()=>{game.reset();lastMove=null;selected=null;legal=[];render();invalidate()};
 $("flip").onclick=()=>{flipped=!flipped;render()};
 $("loadFen").onclick=()=>{try{if(!game.load($("fen").value.trim()))throw Error();lastMove=null;selected=null;legal=[];render();invalidate();say("FEN dimuat")}catch(e){say("FEN tidak valid atau posisi ilegal")}};
 $("loadPgn").onclick=()=>{try{game.reset();if(!game.load_pgn($("pgn").value.trim()))throw Error();lastMove=null;selected=null;legal=[];render();invalidate();say("PGN dimuat")}catch(e){say("PGN tidak valid")}};
 $("editor").onchange=()=>{selected=null;legal=[];render();if($("editor").value)say("Pilih kotak untuk mengubah posisi")};
 $("settingsOpen").onclick=()=>$("settings").classList.remove("hidden");$("settingsClose").onclick=()=>$("settings").classList.add("hidden");
 $("saveSettings").onclick=()=>{workerUrl=$("workerUrl").value.trim();localStorage.setItem("jkmStockfishUrl",workerUrl);if(worker){worker.terminate();worker=null;ready=false;status("Engine perlu dimuat ulang",false)}$("settings").classList.add("hidden");say("URL disimpan")};
 $("bubble").onclick=()=>$("assistant").classList.toggle("hidden");$("assistantClose").onclick=()=>$("assistant").classList.add("hidden");
 // Drag-to-reposition bubble within viewport; it is an in-page widget, not an Android system overlay.
 $("bubble").addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,ox:e.clientX-$("bubble").getBoundingClientRect().left,oy:e.clientY-$("bubble").getBoundingClientRect().top,moved:false};$("bubble").setPointerCapture(e.pointerId)});
 $("bubble").addEventListener("pointermove",e=>{if(!drag)return;if(Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y)>7)drag.moved=true;if(drag.moved){let b=$("bubble");b.style.left=Math.max(5,Math.min(innerWidth-b.offsetWidth-5,e.clientX-drag.ox))+"px";b.style.top=Math.max(75,Math.min(innerHeight-b.offsetHeight-5,e.clientY-drag.oy))+"px";b.style.right="auto";b.style.bottom="auto"}});
 $("bubble").addEventListener("pointerup",()=>{if(drag&&drag.moved){$("assistant").classList.add("hidden")}drag=null});
 if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
 render();status("Engine belum dimuat",false);
})();