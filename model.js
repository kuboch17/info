import * as T from './vendor/three.module.min.js'

// Cutaway with simplified interiors. Dimensions are illustrative.
const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,20),ball=new T.SphereGeometry(.5,12,8)
const surface=new T.MeshStandardMaterial({roughness:.82})
const cream=0xffeed2, oak=0xb46a3c, dark=0x293639, gold=0xeaa846, white=0xfffbec, green=0x196053, red=0xb73735
let pieces,pins,offsetX=0,offsetZ=0,scale=1
function shape(x,z,w,d,h,y,color,geo=cube,rz=0){
 x=x*scale+offsetX;z=z*scale+offsetZ;w*=scale;d*=scale
 const matrix=new T.Matrix4().compose(new T.Vector3(x,y+h/2,z),new T.Quaternion().setFromEuler(new T.Euler(0,0,rz)),new T.Vector3(w,h,d))
 if(!pieces.has(geo))pieces.set(geo,[])
 pieces.get(geo).push([matrix,color])
}
function batch(draw,index){
 pieces=new Map();pins=[]
 if(index<4)frame(index)
 draw()
 offsetX=offsetZ=0;scale=1
 const group=new T.Group()
 for(const [geo,list] of pieces){
  const mesh=new T.InstancedMesh(geo,surface.clone(),list.length)
  list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))})
  mesh.castShadow=mesh.receiveShadow=true
  group.add(mesh)
 }
 group.userData.pins=pins.map(([x,y,z,label])=>({pos:new T.Vector3(x,y,z),label}))
 return group
}

export const rise=214
// Rectangles in plan coordinates [left, back, right, front].
// The same opening controls both the stair run and the slab above it.
const well=[-172,-222,-32,-18]
const turn=[112,-118,176,90],cross=[-8,-118,112,-54]
const footprints=[
 [[-470,-239,-194,-18],[-182,-234,-22,-18],[-354,-18,204,112]],
 [[-300,-18,300,242],[-300,-132,-196,-18],[-196,-242,44,-18],[44,-235,300,-18]],
 [[-184,-244,279,-63],[-320,-63,-184,103],[-184,-63,286,94],[-184,94,46,275],[46,94,296,279]],
 [[-278,-232,222,-42],[-280,-42,280,236]]
]
// The last flight emerges on the left. The first four treads fit below the slab.
const upperOpening=[turn[0],turn[1],turn[2],turn[3]-4*(turn[3]-cross[3])/8]
const exits=[
 [well[2]-68,well[3],well[2],well[3]+64],
 [well[2]-68,well[3],well[2],well[3]+64],
 [cross[0]-64,cross[1],cross[0],cross[3]]
]
const holes=[[],[well,exits[0]],[well,exits[1]],[upperOpening,cross,exits[2]]]
function subtract(rect,hole){
 const [x,z,r,b]=rect
 const l=Math.max(x,hole[0]),t=Math.max(z,hole[1]),u=Math.min(r,hole[2]),v=Math.min(b,hole[3])
 if(l>=u||t>=v)return [rect]
 return [[x,z,r,t],[x,v,r,b],[x,t,l,v],[u,t,r,v]].filter(([a,b,c,d])=>a<c&&b<d)
}
function slab([x,z,r,b]){
 const w=r-x,d=b-z
 shape(x+w/2,z+d/2,w,d,12,-18,0x71442b)
 shape(x+w/2,z+d/2,w,d,4,-6,gold)
 const count=Math.ceil(w/23)
 for(let k=0;k<count;k++)shape(x+(k+.5)*w/count,z+d/2,w/count-.45,d,2,-2,k%3?0xd39b63:0xe9b879)
}
function frame(i){
 let parts=footprints[i]
 for(const hole of holes[i])parts=parts.flatMap(rect=>subtract(rect,hole))
 parts.forEach(slab)
 if(i===1||i===2){
  guard(-29,-220,-29,-18)
  if(i===2)guard(-171,-14,-103,-14)
 }
 if(i===3){
  guard(-8,-121,179,-121)
  guard(179,-121,179,upperOpening[3]+3)
  guard(179,upperOpening[3]+3,109,upperOpening[3]+3)
  guard(109,upperOpening[3]+3,109,-51)
  guard(109,-51,-8,-51)
 }
 const tint=[0x394252,0x236452,0x536780,0x934537][i]
 function back(l,r,z,h=196){
  shape((l+r)/2,z+5,r-l,10,h,0,tint)
  shape((l+r)/2,z+5,r-l,12,4,h-4,gold)
 }
 function side(x,z,b,h=196){
  shape(x,(b+z)/2,10,b-z,h,0,cream)
  shape(x,(b+z)/2,12,b-z,4,h-4,gold)
  shape(x,b-4,12,10,h,0,oak)
 }
 if(i===0){
  back(-470,-194,-239);side(-465,-229,-18);side(-199,-229,-18)
  back(-182,-22,-234);back(-22,204,-18,37)
  side(-349,-18,112,38);side(199,-8,112,38)
 }else if(i===1){
  back(-300,-196,-132);side(-295,-122,242)
  side(-191,-232,-132);back(-196,44,-242);back(44,300,-235);side(295,-225,242)
  side(44,-225,-18,92)
  back(44,105,-18,55);back(184,290,-18,55)
 }else if(i===2){
  back(-184,279,-244);side(-179,-234,-63);side(274,-234,-63)
  back(-320,-184,-63);side(-315,-53,103);side(-179,103,275)
  side(281,-63,94);side(291,94,279)
 }else{
  back(-278,222,-232);side(-273,-222,-42);side(217,-222,-42)
  back(222,280,-42);side(275,-32,236);side(-275,-42,236)
 }
}
function rail(x,z,y,X,Z,Y,width=4,color=gold){
 const dx=X-x,dz=Z-z,dy=Y-y
 const a=new T.Vector3(x,y,z),b=new T.Vector3(X,Y,Z)
 const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),b.clone().sub(a).normalize())
 const matrix=new T.Matrix4().compose(a.lerp(b,.5),rotation,new T.Vector3(Math.hypot(dx,dy,dz)+3,width,width))
 pieces.get(cube).push([matrix,color])
}
function flight(x,z,X,Z,width,first,count,edge){
 const dx=(X-x)/count,dz=(Z-z)/count,step=rise/16
 const horizontal=dx!==0
 const rx=horizontal?0:edge*(width/2-3),rz=horizontal?edge*(width/2-3):0
 for(let k=0;k<count;k++){
  const h=(first+k+1)*step,px=x+dx*(k+.5),pz=z+dz*(k+.5)
  const w=horizontal?Math.abs(dx):width,d=horizontal?width:Math.abs(dz)
  shape(px,pz,w,d,step,h-step,0x815338)
  shape(px,pz,w-.45,d-.45,3,h-3,0xf5bd77)
  if(k%2===0||k===count-1)shape(px+rx,pz+rz,3,3,43,h,dark)
 }
 for(const side of [-.8,.8]){
  rail(x+side*rx+dx/2,z+side*rz+dz/2,first*step-2,
       X+side*rx-dx/2,Z+side*rz-dz/2,(first+count-1)*step-2,9,oak)
 }
 rail(x+rx+dx/2,z+rz+dz/2,(first+1)*step+43,X+rx-dx/2,Z+rz-dz/2,(first+count)*step+43)
}
function landing(x,z,w,d,h){
 shape(x,z,w,d,13,h-13,oak)
 shape(x,z,w,d,3,h-3,0xf5bd77)
 for(const a of [-1,1])shape(x+a*(w/2-6),z-d/2+6,7,7,h-13,0,dark)
}
function guard(x,z,X,Z){
 const n=Math.ceil(Math.hypot(X-x,Z-z)/36)
 for(let k=0;k<=n;k++)shape(x+(X-x)*k/n,z+(Z-z)*k/n,3,3,52,0,dark)
 rail(x,z,52,X,Z,52)
}
function stairs(i){
 const [l0,z0,r0,b0]=exits[i]
 shape((l0+r0)/2,(z0+b0)/2,r0-l0,b0-z0,14,rise-18,oak)
 shape((l0+r0)/2,(z0+b0)/2,r0-l0,b0-z0,4,rise-4,0xe9b879)
 if(i<2){
  const [l,back,r,front]=well,mid=(l+r)/2,bend=back+68
  landing(mid,back+34,r-l,68,rise/2)
  flight(l+34,front,l+34,bend,68,0,8,1)
  flight(r-34,bend,r-34,front,68,8,8,-1)
 }else{
  const [l,z,r,b]=turn
  landing((l+r)/2,z+32,r-l,64,rise/2)
  flight((l+r)/2,b,(l+r)/2,z+64,r-l,0,8,1)
  flight(l,z+32,cross[0],z+32,64,8,8,-1)
 }
}
function table(x,z,w,d,c=oak,h=54){
 for(const a of [-1,1])for(const b of [-1,1])shape(x+a*(w/2-9),z+b*(d/2-9),8,8,h,0,dark)
 shape(x,z,w,d,7,h,c)
}
function speaker(x,z){
 shape(x,z,57,51,100,0,0x17232b)
 for(const [y,r] of [[30,41],[77,27]]){
  shape(x,z+26,r,6,r,y-r/2,0x647180,ball)
  shape(x,z+29,r*.68,5,r*.68,y-r*.34,0x202327,ball)
 }
}
function cellar(){
 offsetX=-332;offsetZ=-125;scale=.57
 shape(0,0,435,192,3,0,0x263345)
 for(const x of [-186,186])speaker(x,-36)
 table(0,4,260,93,dark,69)
 for(const x of [-76,76]){
  shape(x,4,72,72,5,76,0x0d1419,round)
  shape(x,4,28,28,3,81,red,round)
 }
 for(let k=0;k<6;k++)shape(-25+k*10,3,5,53,4,76,k%2?white:gold)
 for(let k=0;k<13;k++)shape(-120+k*20,-131,12,6,28+Math.sin(k*4)*18,91,k%2?0xb760ab:0xff5665)
 pins.push([-332,48,-38,'Pivnica · DJ'])
}
function party(){
 offsetZ=111
 shape(-195,0,144,64,78,0,green)
 for(let k=0;k<10;k++)shape(-258+k*14,33,5,4,70,0,oak)
 shape(-195,0,155,72,8,78,cream)
 for(const x of [-230,-166]){
  shape(x,83,10,10,44,0,dark,round)
  shape(x,83,40,40,9,44,red,round)
 }
 for(let k=0;k<5;k++){
  const x=-246+k*24,c=[red,green,gold][k%3]
  shape(x,-14,14,14,27,86,c,round);shape(x,-14,8,8,10,113,c,round)
 }
 offsetZ=134
 table(0,8,135,90,oak)
 for(const s of [-1,1])for(const x of [-41,0,41]){
  shape(x,8+s*67,34,32,31,0,green)
  shape(x,8+s*80,34,6,52,0,green)
  shape(x,8+s*27,26,26,3,61,white,round)
 }
 offsetX=-12;offsetZ=-99
 shape(187,-92,163,14,103,30,dark)
 shape(187,-84,150,4,89,37,0x603c8f)
 for(let k=0;k<11;k++)shape(125+k*12,-80,7,5,19+((k*23)%51),46,k%2?0xff86ac:0x91ead2)
 for(const x of [149,225]){
  shape(x,31,32,32,5,0,dark,round);shape(x,31,5,5,85,5,dark)
  shape(x,31,15,15,21,84,gold,ball)
 }
 pins.push([-193,40,217,'Bar'],[0,40,221,'Stôl'],[177,104,-55,'Karaoke'])
}
function sleep(){pins.push([-56,62,132,'Tu sa spí'])}
function pong(){
 offsetX=-22;offsetZ=142;scale=.72
 table(0,0,340,143,green,61)
 for(const z of [-67,67])shape(0,z,337,4,2,68,cream)
 shape(0,0,4,139,2,68,white)
 for(const sign of [-1,1])for(let i=0;i<3;i++)for(let j=0;j<=i;j++){
  const x=sign*(93+i*25),z=(j-i/2)*29
  shape(x,z,23,23,29,69,red,round);shape(x,z,25,25,3,98,white,round);shape(x,z,20,20,2,101,red,round)
 }
 shape(12,19,13,13,13,69,white,ball)
 pins.push([-22,37,225,'Beer pong'])
}
function roof(){
 const pitch=.48
 shape(0,0,590,490,18,-18,oak)
 for(const s of [-1,1]){
  shape(s*159,0,363,514,15,74,0x263e49,cube,-s*pitch)
  for(let i=0;i<19;i++)shape(s*(8+i*17),0,3,514,6,164-i*17*Math.tan(pitch),0x46606a,cube,-s*pitch)
  for(const z of [-255,255])shape(s*159,z,365,10,17,70,0xc17a40,cube,-s*pitch)
 }
 for(let i=0;i<19;i++)shape(0,0,596-i*31,486,8,8*i,0xa06036)
 shape(0,0,14,516,13,158,0x20343a)
 shape(177,-81,48,44,108,70,0x994937);shape(177,-81,55,53,10,178,cream)
 shape(177,-81,35,33,3,188,dark)
}
export const levels=[cellar,party,sleep,pong,roof].map(batch)

export const connections=[0,1,2].map(i=>batch(()=>stairs(i),5))
