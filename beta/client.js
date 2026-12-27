const cities=__CITIES__;
const $=id=>document.getElementById(id);
const app=$("app");
let state=null,picks=[],solo=false,busy=false,timer;
let id=new URLSearchParams(location.hash.slice(1)).get("round");
if(id)history.replaceState(null,"","/");
let player;
function identity(){
  if(player)return player;
  player=localStorage.getItem("gather-player")||crypto.randomUUID();
  localStorage.setItem("gather-player",player);
  return player;
}
const photo=i=>'<img draggable="false" src="/photo'+i+'.webp" alt="">';
const btn=(label,act,cls="")=>'<button class="'+cls+'" data-do="'+act+'">'+label+'</button>';
const invite=()=>location.origin+"/#round="+id;
function home(){
  let stored;try{stored=localStorage.getItem("gather-recent")}catch{}
  app.innerHTML='<section><small>THE DESTINATION GAME</small><h1>One crew.<span>Where to?</span></h1><p>Swipe through five places, then see where your friends agree. Everyone picks independently.</p><label>Players including you<select id="seats">'+[2,3,4,5,6,7,8].map(n=>'<option '+(n===3?'selected':'')+'>'+n+'</option>').join("")+'</select></label>'+btn("Start group round","create","primary")+btn("Try solo","solo")+
   (stored?btn("Resume last round","resume"):"")+'<p class="note">Invite friends with one link. They can play from any phone.</p></section><div class="cover">'+photo(4)+'</div>';
}
function shareBox(){
 return '<div class="invite"><h2>Bring your friends</h2><p>Send this to your group only. Anyone with the link can take a seat.</p><input id="invite" readonly aria-label="Round invitation"><div class="controls">'+btn("Copy link","copy")+(navigator.share?btn("Share","share"):"")+'</div><div role="status" id="copied"></div></div>';
}
function draw(){
  clearTimeout(timer);
  const game=state, i=picks.length,done=game.done,show=game.matches;
  const intro='<section class="playing"><h1 class="compact">'+(show?"The reveal":solo?"Solo practice":"Your group")+'</h1><p class="guestline">'+(solo?"Find your favorites.":game.count+' of '+game.seats+' players finished')+'</p>'+
    (!done?'<p>Swipe right to like, left to skip.</p>':'')+
    (game.host&&!show?shareBox():"")+
    (game.host?btn("End round","close","extra"):"")+
    (!solo&&!game.host?'<p class="note extra">Use the same browser to return. One entry per browser profile.</p>':"")+
    (solo||show?'<a class="extra" href="/">Back to Gather</a>':"")+'</section>';
  let panel;
  if(show){
    panel='<div class="review" aria-live="polite"><h2>'+(solo?"Your shortlist":game.likes===game.seats?"Everyone agrees!":show.length?"Best matches":"No shared favorites")+'</h2>'+
     (show.length?show.map(n=>'<div class="result">'+photo(n)+'<div><b>'+cities[n].name+'</b>'+(solo?"":game.likes+' of '+game.seats+' liked this')+'<p>'+cities[n].idea+'</p></div></div>').join(""):'<p>'+(solo?"You skipped all five.":"No place got two likes. Compare travel styles and try again.")+'</p>')+
     (solo?"":'<p class="note">Only the most popular places with at least two likes appear. Ties share first place.</p>')+
     btn("Play again","again","primary")+'</div>';
  }else if(done){
    panel='<div class="review"><h2>Picks locked in</h2><p>Waiting for everyone else. Your matches will appear here automatically.</p>'+btn("Refresh results","read")+'</div>';
    timer=setTimeout(()=>{if(document.hidden)draw();else request("read")},12000);
  }else{
    const card=cities[i];
    panel='<div class="deck"><div class="row"><span aria-live="polite">'+(card?'Card '+(i+1)+' of 5':'Your five picks')+'</span>'+(i?btn("Undo","undo"):"")+'</div><progress value="'+i+'" max="5" aria-label="Cards decided"></progress>'+
     (card?'<div class="stack"><div class="card" id="card">'+photo(i)+'<strong hidden id="signal"></strong><div aria-live="polite"><small>'+card.country+'</small><h2>'+card.name+'</h2><p>'+card.idea+'</p></div></div></div><div class="controls">'+btn("✕  Skip","skip")+btn("♥  Like","like","primary")+'</div>':
      '<div class="review"><h2>Check your picks</h2>'+picks.map((v,j)=>'<div class="row">'+cities[j].name+btn(v?"Liked ♥":"Skipped","flip"+j)+'</div>').join("")+btn("Lock in picks","vote","primary")+'</div>')+'</div>';
  }
  app.innerHTML=intro+panel;
  if($("invite"))$("invite").value=invite();
  const card=$("card");
  if(card){
    let x=null;
    card.onpointerdown=e=>{if(e.isPrimary&&e.button===0){x=e.clientX;card.setPointerCapture(e.pointerId)}};
    card.onpointermove=e=>{
      if(x===null||!e.isPrimary)return;
      const d=Math.max(-100,Math.min(100,e.clientX-x));
      card.style.transform="translateX("+d+"px) rotate("+d/12+"deg)";
      $("signal").hidden=Math.abs(d)<25;$("signal").textContent=d>0?"LIKE":"SKIP";
    };
    card.onpointercancel=()=>{x=null;card.style.transform="";$("signal").hidden=true};
    card.onpointerup=e=>{
      if(x===null||!e.isPrimary)return;
      const d=e.clientX-x;card.onpointercancel();
      if(Math.abs(d)>60)decide(d>0);
    };
  }
}
function decide(v){if(!busy&&state&&!state.done&&picks.length<5){picks.push(v);draw()}}
async function request(action){
  if(busy)return;
  busy=true;$("alert").textContent="";
  try{
    const response=await fetch("/game",{method:"POST",headers:{"Content-Type":"application/json","X-Trip-Match":"1"},
      body:JSON.stringify({action,id,player:identity(),seats:Number($("seats")?.value),picks:action==="vote"?picks:undefined}),signal:AbortSignal.timeout(12000)});
    if([404,410].includes(response.status)){
      if(localStorage.getItem("gather-recent")===id)localStorage.removeItem("gather-recent");
      $("alert").textContent="That round is full, closed or expired.";home();return;
    }
    if(!response.ok)throw Error();
    const data=await response.json();
    if(data.closed){localStorage.removeItem("gather-recent");location.replace("/");return}
    state=data;id=data.id;
    localStorage.setItem("gather-recent",id);
    if(state.done)picks=[];
    draw();
  }catch{
    $("alert").textContent="Couldn’t reach this round. Check your connection and allow browser storage, then retry.";
    if(!state&&id)app.innerHTML='<section>'+btn("Retry","read")+'<a href="/">Back to Gather</a></section>';
  }finally{busy=false}
}
app.onclick=async e=>{
  const action=e.target.dataset.do;
  if(!action||busy)return;
  if(action==="like"||action==="skip")return decide(action==="like");
  if(action==="solo"){solo=true;state={done:false};picks=[];draw();return}
  if(action==="resume"){id=localStorage.getItem("gather-recent");return request("read")}
  if(action==="undo"){picks.pop();draw();return}
  if(action.startsWith("flip")){const i=+action.slice(4);picks[i]=!picks[i];draw();return}
  if(action==="vote"&&solo){state={done:true,matches:picks.flatMap((v,i)=>v?[i]:[])};draw();return}
  if(action==="again"){location.replace("/");return}
  if(action==="copy"||action==="share"){
    try{
      if(action==="copy"){await navigator.clipboard.writeText(invite());$("copied").textContent="Link copied."}
      else await navigator.share({title:"Gather · Trip Match",text:"Where should we go? Pick your favorites.",url:invite()});
    }catch{if($("invite")){$("invite").select();$("copied").textContent="Copy the selected link to share."}}
    return;
  }
  if(action==="close"&&!confirm("Delete everyone’s picks and disable this invitation?"))return;
  if(action==="create"){picks=[];solo=false;id=null}
  request(action);
};
document.onkeydown=e=>{if($("card")&&["ArrowLeft","ArrowRight"].includes(e.key)&&e.target.tagName!=="INPUT"&&!e.repeat)decide(e.key==="ArrowRight")};
window.addEventListener("hashchange",()=>{if(location.hash.startsWith("#round="))location.reload()});
if(id){app.textContent="Opening your round…";request("read")}else home();
