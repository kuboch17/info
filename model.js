import * as T from './vendor/three.module.min.js'

// Cutaway with simplified interiors. Dimensions are illustrative.
const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,20),ball=new T.SphereGeometry(.5,12,8)
const surface=new T.MeshStandardMaterial({roughness:.82})
const cream=0xffeed2, oak=0xb46a3c, dark=0x293639, gold=0xeaa846, white=0xfffbec, green=0x196053, red=0xb73735
const roomScale=1.12
const cutWall=cube.clone()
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
 group.scale.set(roomScale,1,roomScale)
 for(const [geo,list] of pieces){
  const mesh=new T.InstancedMesh(geo,surface.clone(),list.length)
  list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))})
  mesh.userData.cutWall=geo===cutWall
  mesh.castShadow=mesh.receiveShadow=true
  group.add(mesh)
 }
 group.userData.pins=pins.map(([x,y,z,label])=>({pos:new T.Vector3(x*roomScale,y,z*roomScale),label}))
 return group
}

export const rise=190
const width=940,depth=580,wallH=rise-16
const well=[-205,-270,5,-12]
const cx=119,cz=-53,R=98
const concrete=0xa8a7a4, limestone=0xe0ded8

function slab(x,z,r,b){
 if(r<=x||b<=z)return
 const w=r-x,d=b-z
 shape((x+r)/2,(z+b)/2,w,d,12,-16,0x684433)
 shape((x+r)/2,(z+b)/2,w,d,2,-4,0xe6b16c)
 const n=Math.ceil(w/27)
 for(let k=0;k<n;k++)shape(x+(k+.5)*w/n,(z+b)/2,w/n-.4,d,2,-2,[0xd6a272,0xdcae7e,0xd5a06e,0xe5b786][k%4])
}
function extrude(path,height){
 const geo=new T.ExtrudeGeometry(path,{depth:height,bevelEnabled:false,curveSegments:40})
 return geo.rotateX(-Math.PI/2)
}
function floorPlate(i){
 const l=-width/2,r=width/2,b=depth/2
 if(!i){
  // The DJ room projects to the left of the house. The passage connects
  // its front edge to the separate stair bay, aligned with the upper floors.
  slab(-666,-324,-266,-12)
  slab(-217,-286,17,-12)
  slab(-498,-12,278,166)
  return
 }
 const [x,z,u,v]=i===3?[cx-R,cz-R,cx+R,cz+R]:well
 slab(l,-b,r,z);slab(l,v,r,b)
 slab(l,z,x,v);slab(u,z,r,v)
 if(i!==3)return
 const ring=new T.Shape()
 ring.moveTo(-R,-R);ring.lineTo(R,-R);ring.lineTo(R,R);ring.lineTo(-R,R);ring.closePath()
 const opening=new T.Path()
 opening.absarc(0,0,R-1,0,Math.PI*2,true)
 ring.holes.push(opening)
 shape(cx,cz,1,1,1,-16.5,0xd8a874,extrude(ring,16))
}
// Cutaway partitions. Leave the openings clear all the way to the floor.
function partition(vertical,at,start,end,paint=cream){
 const length=end-start,mid=(start+end)/2
 if(length<=0)return
 const geo=vertical||paint!==cream?cube:cutWall
 function strip(thickness,h,y,color){
  shape(vertical?at:mid,vertical?mid:at,vertical?thickness:length,vertical?length:thickness,h,y,color,geo)
 }
 strip(12,wallH-11,7,paint)
 strip(13,4,wallH-4,white)
 strip(13,7,0,0x966345)
}
const across=(z,l,r,color)=>partition(false,z,l,r,color)
const along=(x,z,b)=>partition(true,x,z,b)
function cellarWalls(){
 const blue=0x33394c
 across(-318,-666,-266,blue)
 along(-660,-312,-12)
 along(-272,-312,-12)
 across(-18,-666,-444)
 across(-18,-352,-266)
 across(-280,-217,17,blue)
 across(-6,-266,-217,blue)
 across(-6,17,278,blue)
 along(-492,-12,166)
 along(272,0,166)
 across(160,-498,278)
}
function rooms(i){
 if(i===1){
  // Small back-left room and karaoke; bar and dining share one open space.
  across(-12,-454,-371)
  across(-12,-290,-217)
  across(-12,17,98)
  across(-12,197,454)
 }
 if(i===2){
  // Side room, open hall, two front rooms and a connected L-shaped room.
  across(-112,-454,-376)
  across(-112,-296,-211)
  along(-211,-274,-12)
  along(-211,65,110)
  across(110,-454,-148)
  across(110,-61,34)
  along(34,110,290)
  across(110,34,146)
  across(110,235,454)
  across(-165,17,232)
  along(232,-165,25)
  along(232,99,110)
  along(12,-274,-12)
 }
 if(i===3){
  // Loft room and rear room. Keep the circular landing open toward the table.
  along(-80,-274,-51)
  across(-51,-454,-236)
  across(-51,-149,-80)
  across(-165,-80,302)
  across(-165,390,454)
  across(-51,-80,9)
 }
}
function frame(i){
 floorPlate(i)
 if(i===0){cellarWalls();return}
 rooms(i)
 const tint=[0x33394c,0x226052,0x50687a,0x874533][i]
 shape(0,-282,width,16,wallH,0,tint)
 shape(0,-272,width-32,5,9,0,oak)
 shape(0,-271,width-32,6,6,wallH-12,0xffd48a)
 for(const s of [-1,1]){
  shape(s*462,8,16,depth-16,wallH,0,cream)
  shape(s*462,284,17,13,wallH,0,0xb36a40)
  shape(s*453,4,4,554,10,0,oak)
 }
 if(i===2){
  // The head of the enclosed staircase stays open toward the front.
  shape(-155,-6,100,12,wallH,0,limestone)
 }
 if(i===3){
  for(let k=0;k<=24;k++){
   const a=.5+k*(2*Math.PI-1)/24
   const x=cx+(R+5)*Math.sin(a),z=cz+(R+5)*Math.cos(a)
   if(k%2===0)shape(x,z,4,4,57,0,dark,round)
   if(k>0){
    const p=a-(2*Math.PI-1)/24
    rail(cx+(R+5)*Math.sin(p),cz+(R+5)*Math.cos(p),57,x,z,57)
   }
  }
 }
}
function rail(x,z,y,X,Z,Y,w=4,color=gold){
 const a=new T.Vector3(x,y,z),b=new T.Vector3(X,Y,Z)
 const axis=b.clone().sub(a)
 const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),axis.clone().normalize())
 const matrix=new T.Matrix4().compose(a.lerp(b,.5),rotation,new T.Vector3(axis.length()+1,w,w))
 if(!pieces.has(cube))pieces.set(cube,[])
 pieces.get(cube).push([matrix,color])
}
function masonry(i){
 const [l,back,r,front]=well
 const mid=(l+r)/2,landing=back+94,run=(front-landing)/8,step=rise/16
 // A solid plinth at basement level. Above it, the reinforced concrete
 // flights span masonry walls, leaving clearance over the stairs below.
 for(const x of [l-6,r+6])shape(x,(back+front)/2,12,front-back,wallH,0,limestone)
 shape(mid,(front+landing)/2,12,front-landing,rise,0,concrete)
 const base=i===0?0:rise/2-22
 shape(mid,back+47,r-l,94,rise/2-base-3,base,concrete)
 shape(mid,back+47,r-l,94,3,rise/2-3,limestone)
 for(let k=0;k<8;k++){
  for(const right of [false,true]){
   const h=(right?16-k:k+1)*step
   const x=mid+(right?1:-1)*55.5,z=front-run*(k+.5)
   const bottom=i===0?0:h-32
   // Each tread has one visible upper face. Its cap replaces the top of
   // the riser instead of occupying the same plane.
   shape(x,z,99,run,h-bottom-3,bottom,concrete)
   const edge=right?-1:1
   shape(x,z-edge,99,run-2,3,h-3,limestone)
   shape(x,z+edge*(run/2-1),99,2,3,h-3,0x948e83)
  }
 }
 rail(l+4,front-7,54,l+4,landing+6,137,4,oak)
 rail(r-4,landing+6,149,r-4,front-7,232,4,oak)
}
function spiral(){
 const n=17,angle=2*Math.PI/n,rad=R-6
 shape(cx,cz,14,14,rise+51,6,dark,round)
 shape(cx,cz,24,24,6,0,gold,round)
 shape(cx,cz,17,17,8,rise+57,gold,round)
 for(let k=0;k<n;k++){
  const a=k*angle,b=a+angle,h=(k+1)*rise/n
  const path=new T.Shape()
  path.moveTo(0,0)
  path.absarc(0,0,rad,a-Math.PI/2,b-Math.PI/2,false)
  path.lineTo(0,0)
  path.closePath()
  shape(cx,cz,1,1,1,h-5.5,k%2?0xd09050:0xe9b978,extrude(path,5))
  const x=cx+(rad-3)*Math.sin(a),z=cz+(rad-3)*Math.cos(a)
  shape(x,z,3.8,3.8,54,h,dark,round)
  rail(x,z,h+54,cx+(rad-3)*Math.sin(b),cz+(rad-3)*Math.cos(b),h+54+(k===n-1?0:rise/n),4.5,oak)
 }
 shape(cx,cz+rad-3,12,12,54,rise,dark,round)
 // Exit from the last radial tread onto the attic floor.
 shape(cx-16,cz+rad,32,18,5,rise-4,0xe9b978)
}
function stairs(i){if(i===2)spiral();else masonry(i)}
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
 offsetX=-464;offsetZ=-171;scale=.82/roomScale
 shape(0,0,435,192,3,0,0x263345)
 for(const x of [-186,186])speaker(x,-36)
 table(0,4,260,93,dark,69)
 for(const x of [-76,76]){
  shape(x,4,72,72,5,76,0x0d1419,round)
  shape(x,4,28,28,3,81,red,round)
 }
 for(let k=0;k<6;k++)shape(-25+k*10,3,5,53,4,76,k%2?white:gold)
 for(let k=0;k<13;k++)shape(-120+k*20,-131,12,6,28+Math.sin(k*4)*18,91,k%2?0xb760ab:0xff5665)
 pins.push([-441,39,62,'Pivnica · DJ'])
}
function kitchen(){
 // Counter along the left wall, with a work aisle behind the bar.
 shape(-424,126,54,252,62,0,green)
 for(const z of [33,95,157,219]){
  shape(-396,z,3,59,53,5,0x307260)
  shape(-393,z,3,19,3,48,gold)
 }
 shape(-423,126,60,256,5,62,cream)
 shape(-423,48,42,61,2,67,0x91a6a4)
 shape(-423,48,34,52,1,69,0x456268)
 shape(-443,48,5,5,21,69,gold,round)
 shape(-435,48,18,5,4,88,gold)
 shape(-427,48,4,5,8,82,gold)
 shape(-423,150,46,68,2,67,dark)
 for(const x of [-434,-412])for(const z of [135,165]){
  shape(x,z,18,18,1,69,0x9ca6a6,round)
  shape(x,z,14,14,1,70,0x182628,round)
 }
 shape(-422,220,36,43,3,67,oak)
 shape(-422,220,24,24,12,70,white,round)
 for(const [x,z,c] of [[-427,216,red],[-416,218,gold],[-423,225,0x91aa43]])shape(x,z,11,11,11,79,c,ball)
}
function party(){
 kitchen()
 offsetX=-64;offsetZ=110;scale=1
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
 offsetX=42;offsetZ=143;scale=1.2/roomScale
 table(0,8,135,90,oak)
 for(const s of [-1,1])for(const x of [-41,0,41]){
  shape(x,8+s*67,34,32,31,0,green)
  shape(x,8+s*80,34,6,52,0,green)
  shape(x,8+s*27,26,26,3,61,white,round)
 }
 offsetX=244-187*1.22/roomScale;offsetZ=-116;scale=1.22/roomScale
 shape(187,-92,163,14,103,30,dark)
 shape(187,-84,150,4,89,37,0x603c8f)
 for(let k=0;k<11;k++)shape(125+k*12,-80,7,5,19+((k*23)%51),46,k%2?0xff86ac:0x91ead2)
 for(const x of [149,225]){
  shape(x,31,32,32,5,0,dark,round);shape(x,31,5,5,85,5,dark)
  shape(x,31,15,15,21,84,gold,ball)
 }
 pins.push([-319,30,252,'Kuchyňa · Bar'],[42,30,255,'Stôl'],[276,75,-53,'Karaoke · Just Dance Room'])
}
function sleep(){pins.push([-84,81,58,'Tu sa spí'])}
function pong(){
 offsetX=-176;offsetZ=143;scale=1.05/roomScale
 table(0,0,340,143,green,61)
 for(const z of [-67,67])shape(0,z,337,4,2,68,cream)
 shape(0,0,4,139,2,68,white)
 for(const sign of [-1,1])for(let i=0;i<3;i++)for(let j=0;j<=i;j++){
  const x=sign*(93+i*25),z=(j-i/2)*29
  shape(x,z,23,23,29,69,red,round);shape(x,z,25,25,3,98,white,round);shape(x,z,20,20,2,101,red,round)
 }
 shape(12,19,13,13,13,69,white,ball)
 pins.push([-126,30,257,'Beer pong'])
}
function roof(){
 const span=503,height=170,d=622
 const slope=Math.atan2(height,span),length=Math.hypot(span,height)
 shape(0,0,width,depth,16,-16,oak)
 const gable=new T.Shape()
 gable.moveTo(-470,0);gable.lineTo(470,0);gable.lineTo(0,159);gable.closePath()
 const front=new T.ExtrudeGeometry(gable,{depth,bevelEnabled:false})
 shape(0,-depth/2,1,1,1,-.5,0xa85f39,front)
 for(const sign of [-1,1]){
  shape(sign*span/2,0,length,d,16,71,0x233d47,cube,-sign*slope)
  for(let k=1;k<=25;k++)shape(sign*k*19.7,0,3,d,5,171-k*19.7*Math.tan(slope),0x46606a,cube,-sign*slope)
  for(const z of [-d/2,d/2])shape(sign*span/2,z,length,9,16,68,0xe2a262,cube,-sign*slope)
 }
 shape(0,0,18,d+12,12,166,0x1d343e)
 shape(289,-134,65,58,116,55,0x98482f)
 shape(289,-134,76,69,11,171,cream)
 shape(289,-134,51,44,3,182,dark)
}
export const levels=[cellar,party,sleep,pong,roof].map(batch)

export const connections=[0,1,2].map(i=>batch(()=>stairs(i),5))
