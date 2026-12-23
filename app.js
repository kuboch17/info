import key from './key.js'
import {paint,spin} from './wheel.js'
const $=s=>document.querySelector(s), panel=$('#panel'), note=$('#note'), modal=$('dialog')
const topic='silvester26/'+key.x, db=localStorage
const secret=new URLSearchParams(location.hash.slice(1)).get('admin')
if(secret)history.replaceState(null,'',location.pathname)
const algo={name:'ECDSA',namedCurve:'P-256'},signing={name:'ECDSA',hash:'SHA-256'}
const pub=await crypto.subtle.importKey('jwk',key,algo,false,['verify'])
let priv,host=false,online=false,last=0,mode='História',waiting,timeout
const encode=data=>new TextEncoder().encode(JSON.stringify(data))
const uid=db.uid ||= crypto.randomUUID()
const valid=(s,n)=>typeof s==='string'&&s.length<=n&&s.trim()===s&&/^[\p{L}\p{M}0-9 .’'()-]+$/u.test(s)&&/[\p{L}0-9]/u.test(s)
const icon='<svg><use href="#arrow"/></svg>'
let state={players:[],order:[],result:null},name=db.name||''
function shuffle(a){
 for(let i=a.length-1;i>0;i--){
 const j=Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*(i+1))
 ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
if(secret||db.admin){
 try{
 priv=await crypto.subtle.importKey('jwk',{...key,d:secret||db.admin},algo,false,['sign'])
 if(!await crypto.subtle.verify(signing,pub,await crypto.subtle.sign(signing,priv,encode(uid)),encode(uid)))throw Error()
 db.admin=secret||db.admin
 host=true
 }catch{note.textContent='Neplatný odkaz správcu.'}
}
if(host){
 await new Promise(resolve=>navigator.locks.request(topic,{ifAvailable:true},async lock=>{
 host=!!lock
 resolve()
 if(lock)await new Promise(()=>{})
 }))
 if(host&&db.table) state=JSON.parse(db.table)
}
if(!host&&db.snapshot){
 try{
 const {data,sig}=JSON.parse(db.snapshot)
 if(await crypto.subtle.verify(signing,pub,new Uint8Array(sig),encode(data)))state=data.state
 }catch{}
}
const client=mqtt.connect('wss://broker.emqx.io:8084/mqtt',{reconnectPeriod:2500,connectTimeout:9000,queueQoSZero:false})
const send=(path,payload)=>{if(client.connected)client.publish(topic+path,JSON.stringify(payload))}
async function announce(){
 const data={state,time:Date.now()}
 const sig=Array.from(new Uint8Array(await crypto.subtle.sign(signing,priv,encode(data))))
 send('/table',{data,sig})
}
function save(){
 db.table=JSON.stringify(state)
 render()
 announce()
}
function add(p){
 const a=state.players
 if(state.result||a.length>=32||!p||!valid(p.name,16)||!valid(p.costume,24)||typeof p.id!=='string'||!/^[-a-f0-9]{36}$/.test(p.id))return
 if(a.some(x=>x.id===p.id||same(x.name,p.name)||same(x.costume,p.costume)))return
 a.push({id:p.id,name:p.name,costume:p.costume})
 state.order=shuffle(a.map((_,i)=>i))
 save()
}
function same(a,b){return a.localeCompare(b,'sk',{sensitivity:'base'})===0}
client.on('connect',()=>{
 client.subscribe(topic+(host?'/request':'/table'),err=>{
 if(err)return
 if(host){online=true;announce()}else send('/request',{})
 status()
 })
})
client.on('close',()=>{online=false;status()})
client.on('error',()=>{online=false;status()})
client.on('message',async (path,bytes)=>{
 if(bytes.length>16000)return
 try{
 const msg=JSON.parse(bytes.toString())
 if(host){
 if(msg.name)add(msg)
 if(Date.now()-last>400){last=Date.now();announce()}
 return
 }
 const {data,sig}=msg
 if(!await crypto.subtle.verify(signing,pub,new Uint8Array(sig),encode(data)))return
 if(data.time<=last||Math.abs(Date.now()-data.time)>120000)return
 last=data.time
 online=true
 if(JSON.stringify(data.state)!==JSON.stringify(state)){
 state=data.state
 db.snapshot=JSON.stringify(msg)
 render()
 }
 status()
 }catch{}
})
setInterval(()=>{
 if(host)announce()
 else if(Date.now()-last>15000){online=false;send('/request',{});status()}
},5000)
function status(){
 if(state.result)return
 if(!online)note.textContent=host?'Pripájam stôl…':'Čakám na správcu…'
 else if(/^(Čakám|Pripájam)/.test(note.textContent))note.textContent=''
 const btn=$('#draw')
 if(btn)btn.disabled=!online||state.players.length<2
 if(waiting&&online)submit(waiting)
}
function submit(p){
 const a=state.players
 if(a.some(x=>x.id===uid)||state.result){waiting=null;return}
 const error=a.length>=32?'Stôl je plný.':a.some(x=>same(x.name,p.name))?'Toto meno je obsadené.':a.some(x=>same(x.costume,p.costume))?'Tento kostým už pri stole je.':''
 if(error){waiting=null;note.textContent=error;return}
 if(host){add(p);return}
 waiting=p
 if(online){send('/request',p);note.textContent='Ukladám…'}
 else statusOffline()
 clearTimeout(timeout)
 timeout=setTimeout(()=>{if(waiting)submit(waiting)},3500)
}
function statusOffline(){note.textContent='Čakám na správcu…'}
function form(){
 const second=!!name
 panel.innerHTML=`<form><label for="entry">${second?'Tvoj kostým':'Tvoje meno'}</label><input id="entry" autocomplete="off" maxlength="${second?24:16}" placeholder="${second?'Napr. Čarodejnica':'Zadaj meno'}" required><button class="primary">${second?'Prisadnúť si':'Pokračovať'}${icon}</button></form>${second?'<button class="back"></button>':''}`
 if(second){
 $('.back').textContent='‹  '+name
 $('.back').onclick=()=>{waiting=null;name=db.name='';note.textContent='';form();render()}
 }
 const input=$('#entry')
 input.oninput=()=>{waiting=null;note.textContent=''}
 $('form').onsubmit=e=>{
 e.preventDefault()
 const s=input.value.normalize('NFC').trim().replace(/\s+/g,' ')
 if(!valid(s,second?24:16)){note.textContent='Použi písmená, čísla alebo medzery.';return}
 note.textContent=''
 if(!second){name=db.name=s;form();render();$('#entry').focus()}
 else submit({name,costume:s,id:uid})
 }
}
function draw(){
 if(!host||state.result||!online||state.players.length<2)return
 if(!confirm('Uzavrieť stôl a vylosovať kostýmy pre '+state.players.length+' hráčov?'))return
 const indexes=state.players.map((_,i)=>i)
 let result
 do{result=shuffle([...indexes])}while(result.some((x,i)=>x===i))
 state.result=result
 state.start=Date.now()
 modal.close()
 save()
}
function render(){
 const {players:a,order,result,start}=state
 const me=a.findIndex(p=>p.id===uid)
 $('#count span').textContent=a.length
 $('#table').classList.toggle('busy',!!a.length)
 $('#table').classList.toggle('full',a.length>14)
 $('#seats').innerHTML=a.map((p,i)=>{
 const angle=(i+.5)*Math.PI*2/a.length,r=a.length>14&&i%2?49:44
 return `<div class="seat" style="left:${50+r*Math.sin(angle)}%;top:${50-r*Math.cos(angle)}%">${p.name}</div>`
 }).join('')
 paint(order.map(i=>a[i].costume))
 if(modal.open)show(mode)
 if(result){
 waiting=null;note.textContent=''
 const t=Math.max(0,Date.now()-start)
 if(t<6200){modal.close();panel.innerHTML='<strong>Losujem…</strong>';spin(t);setTimeout(render,6250-t);return}
 panel.innerHTML=(me>=0?'Tvoj kostým<strong>'+a[result[me]].costume+'</strong>':'')+'<button class="primary" id="results">Výsledky'+icon+'</button>'
 $('#results').onclick=()=>show('Výsledky')
 return
 }
 if(me>=0){
 waiting=null;note.textContent=''
 panel.innerHTML=a[me].name+'<strong>'+a[me].costume+'</strong>'+(host?'':'Čakáme na losovanie')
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
 if(state.result&&Date.now()-state.start>=6200){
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
setTimeout(()=>{if(!online&&!state.result)status()},4000)
