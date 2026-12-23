import { paint, spin, seatAngle } from './wheel.js?v=5'

const endpoint='https://udduchhkepnpqkktpvmd.supabase.co/rest/v1/rpc/roulette'
const apikey='sb_publishable_8A93y0E7hiDPm4NtLO6PKw_pVW4Il5a'
const $=s=>document.querySelector(s), panel=$('#panel'), note=$('#note'), modal=$('dialog')
const db=localStorage
const secret=new URLSearchParams(location.hash.slice(1)).get('admin')
if(secret)history.replaceState(null,'',location.pathname)

async function hash(value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
}
const id=db.uid ||= crypto.randomUUID()
const uid=await hash(id)
const token=secret||db.admin?await hash('silvester26:'+(secret||db.admin)):db.rouletteToken
const icon='<svg><use href="#arrow"/></svg>'
const valid=(s,n)=>typeof s==='string'&&s.length<=n&&s.trim()===s&&/^[\p{L}\p{M}0-9 .’'()-]+$/u.test(s)&&/[\p{L}0-9]/u.test(s)
let state={players:[],order:[],result:null},name='',editing=false
let host=false,online=false,mode='História',busy=false,timer,offset=0
const now=()=>Date.now()+offset

async function sync(action='read',extra={}){
 if(state.result)return
 if(busy&&action==='read')return
 if(action!=='read')busy=true
 clearTimeout(timer)
 const controller=new AbortController()
 const abort=setTimeout(()=>controller.abort(),10000)
 const started=Date.now()
 try{
  const response=await fetch(endpoint,{
   method:'POST',headers:{apikey,'Content-Type':'application/json'},
   body:JSON.stringify({request:{action,token,round:state.round,...extra}}),signal:controller.signal
  })
  if(!response.ok)throw Error()
  const data=await response.json()
  if(state.result||data.state.revision<state.revision)return
  if(!data.state.round)throw Error()
  if(action==='edit'&&!data.error)editing=false
  offset=data.now-(started+Date.now())/2
  online=true
  if(data.admin){
   db.rouletteToken=token
   if(db.admin)db.removeItem('admin')
  }
  const changed=host!==data.admin||JSON.stringify(data.state)!==JSON.stringify(state)
  host=data.admin
  state=data.state
  if(changed||(action==='edit'&&!data.error))render()
  if(action!=='read'||note.dataset.network)note.textContent=state.result?'':data.error||''
  delete note.dataset.network
  if(secret&&!host)note.textContent='Neplatný odkaz správcu.'
 }catch{
  online=false
  note.dataset.network='1'
  note.textContent=action==='read'?'Obnovujem spojenie…':'Skontroluj pripojenie a skús znova.'
 }finally{
  clearTimeout(abort)
  if(action!=='read')busy=false
  if($('#cancel'))$('#cancel').disabled=busy
  if($('#draw'))$('#draw').disabled=busy||!online||state.players.length<2
  if($('form button'))$('form button').disabled=busy
  clearTimeout(timer)
  if(!state.result&&!document.hidden)timer=setTimeout(sync,online?2000:4500)
 }
}
function submit(p){
 if(busy)return
 if(!state.round){note.textContent="Pripájam stôl…";sync();return}
 $('form button').disabled=true
 note.textContent='Ukladám…'
 if($('#cancel'))$('#cancel').disabled=true
 sync(editing?'edit':'join',{...p,id})
}
function draw(){
 if(!host||busy||state.result||!online||state.players.length<2)return
 if(!confirm('Uzavrieť stôl a vylosovať kostýmy pre '+state.players.length+' hráčov?'))return
 $('#draw').disabled=true
 sync('draw',{count:state.players.length})
}
function form(){
 const second=!!name
 panel.innerHTML=`<form><label for="entry">${second?'Tvoj kostým':'Tvoje meno'}</label><input id="entry" autocomplete="off" maxlength="${second?24:16}" placeholder="${second?'Napr. Čarodejnica':'Zadaj meno'}" required><button class="primary">${editing?'Uložiť zmenu':second?'Prisadnúť si':'Pokračovať'}${icon}</button></form>${second?'<button class="back"></button>':''}`
 if(editing){
  const cancel=panel.querySelector('.back')
  cancel.id='cancel'
  cancel.textContent='Zrušiť'
  cancel.onclick=()=>{editing=false;render()}
 }else if(second){
 $('.back').textContent='‹  '+name
 $('.back').onclick=()=>{name='';note.textContent='';form();render()}
 }
 const input=$('#entry')
 input.oninput=()=>{note.textContent=''}
 $('form').onsubmit=e=>{
 e.preventDefault()
 const s=input.value.normalize('NFC').trim().replace(/\s+/g,' ')
 if(!valid(s,second?24:16)){note.textContent='Použi písmená, čísla alebo medzery.';return}
 note.textContent=''
 if(!second){name=s;form();render();$('#entry').focus()}
 else submit({name,costume:s,id})
 }
}
const shuffleMs=4300, totalMs=shuffleMs+6200
function position(angle,r){
 const rad=angle*Math.PI/180
 return {left:'clamp(8.5%, '+(50+r*Math.sin(rad))+'%, 91.5%)',top:(50-r*Math.cos(rad))+'%'}
}
function arrange(players,seats,labels,elapsed,playing){
 const container=$('#seats')
 container.replaceChildren()
 const n=players.length
 seats.forEach((player,slot)=>{
  const chair=document.createElement('div')
  chair.className='seat'
  const angle=seatAngle(slot,n),radius=n===1?52:n>14&&slot%2?50:47
  Object.assign(chair.style,position(angle,radius))
  const caption=document.createElement('span')
  caption.textContent=players[player].name
  chair.append(caption)
  if(!playing){
   const costume=document.createElement('small')
   costume.textContent=labels[slot]
   chair.append(costume)
  }
  container.append(chair)
  if(playing&&elapsed<shuffleMs&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const origin=seatAngle(player,n)
   const travel=360+(angle-origin+360)%360
   const frames=Array.from({length:73},(_,j)=>position(origin+travel*j/72,radius))
   chair.animate(frames,{duration:shuffleMs,delay:-elapsed,easing:'cubic-bezier(.36,0,.2,1)'})
  }
 })
}
function render(){
 const {players:a,result,start,order}=state
 const me=a.findIndex(p=>p.id===uid)
 $('#count span').textContent=a.length
 $('#table').classList.toggle('busy',!!a.length)
 $('#table').classList.toggle('solo',a.length===1)
 $('#table').classList.toggle('full',a.length>14)
 const t=result?Math.max(0,now()-start):0
 const playing=result&&t<totalMs
 const seats=result?order:a.map((_,i)=>i)
 const labels=seats.map((player,i)=>a[result&&!playing?result[player]:i].costume)
 arrange(a,seats,labels,t,playing)
 paint(labels)
 if(modal.open)show(mode)
 if(result){
  editing=false
  note.textContent=''
  if(playing){
   modal.close()
   const shuffle=t<shuffleMs
   panel.innerHTML=shuffle?'<strong>Miešam miesta…</strong>':'<strong>Losujem…</strong>'
   if(!shuffle)spin(t-shuffleMs)
   setTimeout(render,(shuffle?shuffleMs:totalMs)-t+15)
   return
  }
  panel.innerHTML=(me>=0?'Tvoj kostým<strong>'+a[result[me]].costume+'</strong>':'')+'<button class="primary" id="results">Výsledky'+icon+'</button>'
  $('#results').onclick=()=>show('Výsledky')
  return
 }
 if(me>=0){
  if(editing)return
  note.textContent=''
  panel.innerHTML=a[me].name+'<strong>'+a[me].costume+'</strong><button id="edit">Zmeniť kostým</button>'
  $('#edit').onclick=()=>{
   editing=true
   name=a[me].name
   form()
   const input=$('#entry')
   input.value=a[me].costume
   input.focus()
   input.select()
  }
 }else if(!$('form'))form()
 if(host&&!$('#draw')){
  panel.insertAdjacentHTML('beforeend','<button id="draw" class="primary">Roztočiť ruletu</button>')
  $('#draw').onclick=draw
 }
 if(host)$('#draw').disabled=!online||a.length<2
}
function show(title){
 mode=title
 const a=state.players
 $('h2').textContent=title
 const list=$('#list')
 if(title==='Správca'){
 list.textContent=host?(online?'Stôl je otvorený.':'Pripájam stôl…'):'Správca sa prihlasuje súkromným odkazom.'
 }else{
 list.innerHTML=a.map((p,i)=>`<div class="row"><span>${p.name}</span>${icon}<span>${a[title==='Výsledky'?state.result[i]:i].costume}</span></div>`).join('')||'Stôl je zatiaľ prázdny.'
 if(state.result&&now()-state.start>=totalMs){
 const other=title==='Výsledky'?'História':'Výsledky'
 list.insertAdjacentHTML('beforeend','<button class="back">'+other+'</button>')
 list.querySelector('button').onclick=()=>show(other)
 }
 }
 modal.showModal()
}
$('#admin').onclick=()=>show('Správca')
$('#count').onclick=$('#log').onclick=()=>show('História')
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()}
render()
sync()
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
