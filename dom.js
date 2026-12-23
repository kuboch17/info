import * as T from './vendor/three.module.min.js'
import {levels,rise,connections} from './model.js?v=13'

const $=s=>document.querySelector(s)
const viewer=$('#viewer'),labels=$('#labels'),notice=$('#notice')
const camera=new T.OrthographicCamera(-1,1,1,-1,1,8000)
const scene=new T.Scene()
let renderer
try{
 renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
}catch(error){
 notice.textContent='Na 3D pohľad je potrebný prehliadač s WebGL 2.'
 throw error
}
viewer.prepend(renderer.domElement)
renderer.setPixelRatio(Math.min(2,window.devicePixelRatio))
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const sun=new T.DirectionalLight(0xffedd7,2.1)
sun.position.set(-450,1050,430)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-820,right:820,top:820,bottom:-820,near:50,far:2400})
sun.shadow.mapSize.set(1024,1024)
sun.shadow.normalBias=1.1
sun.shadow.bias=-.0003
scene.add(sun.target,sun,new T.HemisphereLight(0xfff9ea,0xdeddee,1.66),...levels,...connections)
const objects=[...levels,...connections]
const bounds=objects.map(group=>new T.Box3().setFromObject(group))
let floor=4,yaw,pitch,zoom,panX,panY,frame,anchors=[]
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
function schedule(){
 if(!frame)frame=requestAnimationFrame(render)
}
function reset(){
 yaw=floor===4?-.115:floor===1?.18:-.21
 pitch=floor===4?.115:1.04
 zoom=1;panX=panY=0
 schedule()
}
function select(i){
 floor=i
 labels.replaceChildren()
 anchors=[]
 const overview=i===4
 levels.forEach((g,j)=>{
  g.visible=overview||j<=i
  g.position.y=rise*j
  const muted=!overview&&j<i
  for(const mesh of g.children){
   const material=mesh.material
   const cut=mesh.userData.cutWall&&!muted
   material.transparent=muted||cut
   material.opacity=muted?Math.max(.12,.32-(i-j)*.06):cut?(overview?.23:.58):1
   material.depthWrite=!cut
   mesh.renderOrder=cut?20+j:j
   mesh.castShadow=mesh.receiveShadow=!muted&&!cut
   material.needsUpdate=true
  }
  if(!g.visible||muted||j===4)return
  g.userData.pins.forEach(({label,pos})=>{
   pos=pos.clone().add(g.position)
   const el=document.createElement(overview?'button':'span')
   el.className=label.length>20?'pin long-label':'pin'
   el.textContent=label.replace('Just Dance Room','Just\u00a0Dance\u00a0Room')
   if(overview){
    el.setAttribute('aria-label',label)
    el.onclick=()=>select(j)
   }
   labels.append(el)
   anchors.push({el,pos})
  })
 })
 connections.forEach((g,j)=>{
  g.position.y=rise*j
  g.visible=overview||j<=i
  for(const mesh of g.children){
   const muted=!overview&&j<i-1
   mesh.renderOrder=j
   mesh.material.transparent=muted
   mesh.material.opacity=muted?.2:1
   mesh.castShadow=!muted
   mesh.material.needsUpdate=true
  }
 })
 for(const b of document.querySelectorAll('[data-floor]'))b.setAttribute('aria-pressed',+b.dataset.floor===i)
 $('#names').disabled=i===2
 labels.hidden=i!==2&&$('#names').getAttribute('aria-pressed')==='false'
 $('#plan').disabled=overview
 sun.target.position.y=i*rise
 sun.position.y=1050+i*rise
 sun.castShadow=!overview
 renderer.shadowMap.needsUpdate=true
 reset()
}
function render(){
 frame=0
 const w=viewer.clientWidth,h=viewer.clientHeight
 if(!w||!h)return
 if(renderer.domElement.clientWidth!==w||renderer.domElement.clientHeight!==h||renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false)
 const center=new T.Vector3(0,floor===4?500:rise*floor/2,0)
 camera.position.setFromSphericalCoords(4100,Math.PI/2-pitch,yaw).add(center)
 camera.lookAt(center)
 camera.updateMatrixWorld()
 const box=new T.Box3()
 objects.forEach((g,j)=>{
  if(g.visible&&(floor===4||floor===0||j!==0))box.union(bounds[j].clone().translate(g.position).applyMatrix4(camera.matrixWorldInverse))
 })
 const size=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3())
 const units=Math.max(size.x/((floor===4?.985:.97)*w),size.y/(.95*h))/zoom
 const x=mid.x-panX*w*units,y=mid.y+panY*h*units
 camera.left=x-w*units/2;camera.right=x+w*units/2
 camera.top=y+h*units/2;camera.bottom=y-h*units/2
 camera.updateProjectionMatrix()
 renderer.render(scene,camera)
 const used=[]
 for(const {el,pos} of anchors){
  const v=pos.clone().project(camera)
  let px=(v.x+1)*w/2,py=(1-v.y)*h/2

  const half=el.offsetWidth/2
  if(floor===4&&el.classList.contains("long-label")){px+=Math.cos(yaw)*46;py+=6}
  if(px>=0&&px<=w)px=clamp(px,half+3,w-half-3)
  for(const prev of used){
   if(Math.abs(prev.x-px)<prev.half+half+3&&Math.abs(prev.y-py)<27)py=prev.y+27
  }
  used.push({x:px,y:py,half})
  el.style.left=px+'px';el.style.top=py+'px'
 }
 $('#minus').disabled=zoom<=.7
 $('#plus').disabled=zoom>=3.5
 $('#plan').setAttribute('aria-pressed',pitch>1.56)
 notice.textContent=''
}
function magnify(f){
 zoom=clamp(zoom*f,.7,3.5)
 if(zoom<=1)panX=panY=0
 schedule()
}
const points=new Map()
let tap=null
const ray=new T.Raycaster()
function pick(e){
 const rect=viewer.getBoundingClientRect()
 ray.setFromCamera(new T.Vector2((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height),camera)
 const [hit]=ray.intersectObjects(objects,true)
 if(hit){
  const group=hit.object.parent
  select(connections.includes(group)?connections.indexOf(group)+1:Math.min(3,levels.indexOf(group)))
 }
}
function pair(){
 const [a,b]=[...points.values()]
 return {d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}
}
viewer.onpointerdown=e=>{
 if(e.target.closest('button'))return
 tap=points.size===0&&floor===4?{x:e.clientX,y:e.clientY}:null
 viewer.setPointerCapture(e.pointerId)
 points.set(e.pointerId,{x:e.clientX,y:e.clientY})
}
viewer.onpointermove=e=>{
 const a=points.get(e.pointerId)
 if(!a)return
 if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>7)tap=null
 const before=points.size===2?pair():null
 const dx=e.clientX-a.x,dy=e.clientY-a.y
 a.x=e.clientX;a.y=e.clientY
 if(before){
  const after=pair()
  magnify(after.d/Math.max(1,before.d))
  panX=clamp(panX+(after.x-before.x)/viewer.clientWidth,-.76,.76)
  panY=clamp(panY+(after.y-before.y)/viewer.clientHeight,-.76,.76)
 }else{
  yaw-=dx*.009
  pitch=clamp(pitch+dy*.006,.07,floor===4?.38:Math.PI/2-.001)
 }
 schedule()
}
viewer.onlostpointercapture=viewer.onpointercancel=e=>{points.delete(e.pointerId);tap=null}
viewer.onpointerup=e=>{
 if(tap&&points.has(e.pointerId))pick(e)
 tap=null;points.delete(e.pointerId)
}
$('#names').onclick=()=>{
 labels.hidden=!labels.hidden
 $('#names').setAttribute('aria-pressed',!labels.hidden)
 schedule()
}
viewer.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0015))},{passive:false})
$('#plus').onclick=()=>magnify(1.25)
$('#minus').onclick=()=>magnify(.8)
$('#reset').onclick=reset
$('#plan').onclick=()=>{
 if(pitch>1.56)return reset()
 reset();pitch=Math.PI/2-.001;yaw=0
}
document.querySelectorAll('[data-floor]').forEach(b=>b.onclick=()=>select(+b.dataset.floor))
new ResizeObserver(schedule).observe(viewer)
select(1)
