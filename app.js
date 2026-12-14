/* JKM CHESS ASSISTANT — training and post-game analysis only */
(() => {
 const $=id=>document.getElementById(id);
 const glyph={wK:"♔",wQ:"♕",wR:"♖",wB:"♗",wN:"♘",wP:"♙",bK:"♚",bQ:"♛",bR:"♜",bB:"♝",bN:"♞",bP:"♟"};
 const game=new Chess();
 let flipped=false,selected=null,legal=[],history=[],lastMove=null,customBoard=false;
 const files="abcdefgh";
 function toast(s){const t=$("toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2200)}
 function coords(square){return {f:files.indexOf(square[0]),r:8-Number(square[1])}}
 function render(){
  const board=$("board");board.innerHTML="";$("rankLabels").innerHTML="";$("fileLabels").innerHTML="";
  const ranks=flipped?[1,2,3,4,5,6,7,8]:[8,7,6,5,4,3,2,1],fs=flipped?[..."hgfedcba"]:[..."abcdefgh"];
  ranks.forEach(r=>{let s=document.createElement("span");s.textContent=r;$("rankLabels").append(s)});
  fs.forEach(f=>{let s=document.createElement("span");s.textContent=f;$("fileLabels").append(s)});
  ranks.forEach((rank,ri)=>fs.forEach((file,fi)=>{
   const sq=file+rank,cell=document.createElement("div");cell.className="square "+(((ri+fi)%2)?"dark":"light");cell.dataset.square=sq;
   if(lastMove&&lastMove.includes(sq))cell.classList.add("last");if(selected===sq)cell.classList.add("selected");if(legal.includes(sq))cell.classList.add("legal");
   const p=game.get(sq);if(p){const span=document.createElement("span");span.className="piece "+(p.color==="w"?"white":"black");span.textContent=glyph[p.color+p.type.toUpperCase()];cell.append(span)}
   cell.addEventListener("click",()=>clickSquare(sq));board.append(cell);
  }));
  $("turnLabel").textContent=game.turn()==="w"?"GILIRAN PUTIH":"GILIRAN HITAM";
  $("fenShort").textContent=game.history().length?game.history().length+" LANGKAH":"POSISI AWAL";
  renderHistory();
 }
 function clickSquare(sq){
  const editor=$("pieceSelect").value;
  if(editor){if(editor==="erase")game.remove(sq);else game.put({type:editor[1].toLowerCase(),color:editor[0]},sq);customBoard=true;selected=null;legal=[];render();return}
  const p=game.get(sq);
  if(selected&&legal.includes(sq)){
   const m=game.move({from:selected,to:sq,promotion:"q"});if(m){lastMove=[m.from,m.to];selected=null;legal=[];render();return}
  }
  if(p&&p.color===game.turn()){selected=sq;legal=game.moves({square:sq,verbose:true}).map(m=>m.to)}else{selected=null;legal=[]}
  render();
 }
 function renderHistory(){const h=game.history();if(!h.length){$("moveHistory").textContent="Belum ada langkah.";return}let out=[];for(let i=0;i<h.length;i+=2)out.push((i/2+1)+". "+h[i]+(h[i+1]?" "+h[i+1]:""));$("moveHistory").textContent=out.join("   ")}
 function reset(){game.reset();selected=null;legal=[];lastMove=null;customBoard=false;clearAnalysis();render()}
 function clearAnalysis(){$("bestMove").innerHTML='<span class="move-placeholder">Jalankan analisis untuk melihat rekomendasi.</span>';$("lines").innerHTML='<div class="empty-line">Belum ada variasi.</div>';$("evalScore").textContent="—";$("evalLabel").textContent="Belum dianalisis";$("evalBar").style.width="50%"}
 function sanFromUci(uci,fen){try{let g=new Chess(fen);let m=g.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]||"q"});return m?m.san:uci}catch(e){return uci}}
 async function analyze(){
  const fen=game.fen();$("analyzeBtn").disabled=true;$("analyzeBtn").textContent="MENGANALISIS...";$("progress").classList.remove("hidden");$("engineStatus").textContent="ANALISIS BERJALAN";
  try{
   // Lichess Cloud Eval is used as a strong remote analysis source; it may not have every position cached.
   const url="https://lichess.org/api/cloud-eval?fen="+encodeURIComponent(fen)+"&multiPv=3&variant=standard";
   const res=await fetch(url,{headers:{Accept:"application/json"}});
   if(!res.ok)throw new Error(res.status===404?"Posisi belum tersedia di cloud engine.":"Layanan analisis tidak tersedia.");
   const data=await res.json();if(!data.pvs||!data.pvs.length)throw new Error("Tidak ada variasi untuk posisi ini.");
   const pov=data.pvs[0].moves;const score=data.pvs[0].cp!==undefined?data.pvs[0].cp/100:(data.pvs[0].mate>0?99:-99);
   const whiteScore=game.turn()==="w"?score:-score;
   $("evalScore").textContent=data.pvs[0].mate!==undefined?"M"+data.pvs[0].mate:(whiteScore>0?"+":"")+whiteScore.toFixed(2);
   $("evalLabel").textContent=whiteScore>0.3?"Putih lebih unggul":whiteScore<-.3?"Hitam lebih unggul":"Posisi relatif seimbang";
   $("evalBar").style.width=Math.max(3,Math.min(97,50+whiteScore*13))+"%";
   const best=pov.split(" ")[0];const san=sanFromUci(best,fen);
   $("bestMove").innerHTML='<div class="best-result"><div><div class="best-desc">LANGKAH TERATAS • '+(data.depth?"DEPTH "+data.depth:"CLOUD EVAL")+'</div><div class="best-san">'+san+'</div></div><span class="tag">BEST LINE</span></div>';
   $("lines").innerHTML="";
   data.pvs.slice(0,3).forEach((pv,i)=>{const moves=pv.moves.split(" ").slice(0,8);let g=new Chess(fen),sans=[];moves.forEach(u=>{try{const m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||"q"});if(m)sans.push(m.san)}catch(e){}});const el=document.createElement("div");el.className="line";el.innerHTML="<b>"+(i+1)+"</b><span>"+sans.join(" · ")+"</span>";$("lines").append(el)});
   $("engineMode").textContent="CLOUD EVAL • DEPTH "+(data.depth||"—");toast("Analisis selesai. Pelajari variasinya!");
  }catch(err){$("bestMove").innerHTML='<span class="move-placeholder">'+err.message+'</span>';$("lines").innerHTML='<div class="empty-line">Coba posisi lain atau analisis kembali nanti.</div>';$("engineMode").textContent="CLOUD ENGINE • STANDBY";toast(err.message)}
  finally{$("analyzeBtn").disabled=false;$("analyzeBtn").textContent="▶ ANALISIS POSISI";$("progress").classList.add("hidden");$("engineStatus").textContent="ENGINE SIAP"}
 }
 $("undoBtn").onclick=()=>{if(game.undo()){lastMove=null;selected=null;legal=[];render()}};
 $("resetBtn").onclick=reset;
 $("clearBtn").onclick=()=>{game.clear();selected=null;legal=[];lastMove=null;customBoard=true;clearAnalysis();render();toast("Papan dikosongkan")};
 $("flipBtn").onclick=$("themeBtn").onclick=()=>{flipped=!flipped;render()};
 $("analyzeBtn").onclick=analyze;
 $("loadFenBtn").onclick=()=>{try{if(!game.load($("fenInput").value.trim()))throw Error();selected=null;legal=[];lastMove=null;customBoard=true;clearAnalysis();render();toast("FEN berhasil dimuat")}catch(e){toast("FEN tidak valid")}};
 $("fenInput").addEventListener("keydown",e=>{if(e.key==="Enter")$("loadFenBtn").click()});
 $("pieceSelect").onchange=()=>{selected=null;legal=[];render();if($("pieceSelect").value)toast("Pilih kotak untuk menaruh atau menghapus bidak")};
 $("engineStatus").textContent="CLOUD ENGINE READY";
 if(typeof Chess==="undefined"){toast("Gagal memuat chess.js. Periksa koneksi internet.");$("analyzeBtn").disabled=true}
 render();
})();