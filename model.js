import * as T from './vendor/three.module.min.js'

// Generic open-front stage. Each level uses the same dimensions.
const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,20),ball=new T.SphereGeometry(.5,12,8)
const surface=new T.MeshStandardMaterial({roughness:.82})
const cream=0xffeed2, oak=0xb46a3c, dark=0x293639, gold=0xeaa846, white=0xfffbec, green=0x196053, red=0xb73735
let pieces,pins
function shape(x,z,w,d,h,y,color,geo=cube,rz=0){
 const matrix=new T.Matrix4().compose(new T.Vector3(x,y+h/2,z),new T.Quaternion().setFromEuler(new T.Euler(0,0,rz)),new T.Vector3(w,h,d))
 if(!pieces.has(geo))pieces.set(geo,[])
 pieces.get(geo).push([matrix,color])
}
function batch(draw,index){
 pieces=new Map();pins=[]
 if(index<4)frame(index)
 draw()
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
function frame(i){
 const tint=[0x394252,0x236452,0x536780,0x934537][i]
 shape(0,0,600,300,10,-18,0x693e2a)
 shape(0,0,600,300,5,-8,0xf2bd76)
 for(let k=0;k<24;k++)shape(k*25-287.5,0,24.5,299,3,-3,k%3?0xd39b63:0xe9b879)
 shape(0,-144,600,12,196,0,tint)
 shape(0,-134,580,8,14,0,oak)
 for(const x of [-293,293]){
  shape(x,0,14,300,196,0,cream)
  shape(x,143,16,16,196,0,oak)
  shape(x,0,17,300,4,196,gold)
 }
 shape(0,-133,580,8,8,180,gold)
 if(i===2)return
 for(let k=0;k<15;k++){
  const x=k*38-266,y=178-24*Math.sin(k*Math.PI/14)
  shape(x,-125,39,4,3,y,dark,cube,-.14*Math.cos(k*Math.PI/14))
  shape(x,-125,10,10,13,y-12,k%3?0xffde80:0xff9a55,ball)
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
 shape(0,0,435,192,3,0,0x263345)
 for(const x of [-186,186])speaker(x,-36)
 table(0,4,260,93,dark,69)
 for(const x of [-76,76]){
  shape(x,4,72,72,5,76,0x0d1419,round)
  shape(x,4,28,28,3,81,red,round)
 }
 for(let k=0;k<6;k++)shape(-25+k*10,3,5,53,4,76,k%2?white:gold)
 for(let k=0;k<13;k++)shape(-120+k*20,-131,12,6,28+Math.sin(k*4)*18,91,k%2?0xb760ab:0xff5665)
 pins.push([0,44,124,'Pivnica · DJ'])
}
function party(){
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
 table(0,8,135,90,oak)
 for(const s of [-1,1])for(const x of [-41,0,41]){
  shape(x,8+s*67,34,32,31,0,green)
  shape(x,8+s*80,34,6,52,0,green)
  shape(x,8+s*27,26,26,3,61,white,round)
 }
 shape(187,-92,163,14,103,30,dark)
 shape(187,-84,150,4,89,37,0x603c8f)
 for(let k=0;k<11;k++)shape(125+k*12,-80,7,5,19+((k*23)%51),46,k%2?0xff86ac:0x91ead2)
 for(const x of [149,225]){
  shape(x,31,32,32,5,0,dark,round);shape(x,31,5,5,85,5,dark)
  shape(x,31,15,15,21,84,gold,ball)
 }
 pins.push([-193,30,132,'Bar'],[0,30,132,'Stôl'],[192,30,132,'Karaoke'])
}
function sleep(){pins.push([0,78,0,'Tu sa spí'])}
function pong(){
 table(0,0,340,143,green,61)
 for(const z of [-67,67])shape(0,z,337,4,2,68,cream)
 shape(0,0,4,139,2,68,white)
 for(const sign of [-1,1])for(let i=0;i<3;i++)for(let j=0;j<=i;j++){
  const x=sign*(93+i*25),z=(j-i/2)*29
  shape(x,z,23,23,29,69,red,round);shape(x,z,25,25,3,98,white,round);shape(x,z,20,20,2,101,red,round)
 }
 shape(12,19,13,13,13,69,white,ball)
 pins.push([0,36,126,'Beer pong'])
}
function roof(){
 const pitch=.48
 shape(0,0,606,304,18,-18,oak)
 for(const s of [-1,1]){
  shape(s*159,0,363,345,15,74,0x263e49,cube,-s*pitch)
  for(let i=0;i<19;i++)shape(s*(8+i*17),0,3,345,6,164-i*17*Math.tan(pitch),0x46606a,cube,-s*pitch)
  for(const z of [-170,170])shape(s*159,z,365,10,17,70,0xc17a40,cube,-s*pitch)
 }
 for(let i=0;i<19;i++)shape(0,0,596-i*31,298,8,8*i,0xa06036)
 shape(0,0,14,348,13,158,0x20343a)
 shape(177,-81,48,44,108,70,0x994937);shape(177,-81,55,53,10,178,cream)
 shape(177,-81,35,33,3,188,dark)
}
export const levels=[cellar,party,sleep,pong,roof].map(batch)
