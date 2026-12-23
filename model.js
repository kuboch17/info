import * as T from './vendor/three.module.min.js'

// X and Z follow the supplied sketches. Y is height above the slab.
const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,20),ball=new T.SphereGeometry(.5,12,8)
const surface=new T.MeshStandardMaterial({roughness:.82})
const cream=0xffeed2, oak=0xb46a3c, dark=0x293639, gold=0xeaa846, white=0xfffbec, green=0x196053, red=0xb73735
let pieces,pins
function shape(x,z,w,d,h,y,color,geo=cube,rz=0){
 const matrix=new T.Matrix4().compose(new T.Vector3(x,y+h/2,z),new T.Quaternion().setFromEuler(new T.Euler(0,0,rz)),new T.Vector3(w,h,d))
 if(!pieces.has(geo))pieces.set(geo,[])
 pieces.get(geo).push([matrix,color])
}
function batch(draw,cx,cz,scale){
 pieces=new Map();pins=[]
 draw()
 const group=new T.Group()
 for(const [geo,list] of pieces){
  const mesh=new T.InstancedMesh(geo,surface,list.length)
  list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))})
  mesh.position.set(-cx*scale,0,-cz*scale)
  mesh.scale.set(scale,1,scale)
  mesh.castShadow=mesh.receiveShadow=true
  group.add(mesh)
 }
 group.userData.pins=pins.map(([x,z,label])=>({pos:new T.Vector3((x-cx)*scale,56,(z-cz)*scale),label}))
 return group
}
function label(x,z,s){pins.push([x,z,s])}
function slab(x,z,r,b,c=0xdfac74){
 const w=r-x,d=b-z
 shape(x+w/2,z+d/2,w,d,16,-20,0x714833)
 shape(x+w/2,z+d/2,w,d,4,-4,c)
 if(c===0xdfac74)for(let i=x+16;i<r;i+=16)shape(i,z+d/2,.7,d,.3,0,0xbd8657)
}
function wall(x,z,w,d){
 shape(x+w/2,z+d/2,w+9,d+9,43,0,cream)
 shape(x+w/2,z+d/2,w+10,d+10,3,43,white)
 shape(x+w/2,z+d/2,w+11,d+11,5,0,0x987052)
}
function H(x,r,z,...gaps){for(const [a,b] of gaps){wall(x,z,a-x,0);x=b}wall(x,z,r-x,0)}
function V(x,z,b,...gaps){for(const [a,e] of gaps){wall(x,z,0,a-z);z=e}wall(x,z,0,b-z)}
function steps(x,z,w,d,side=false,reverse=false){
 for(let i=0;i<10;i++){
  const t=(i+.5)/10,h=(reverse?i+1:10-i)*5
  const X=x+w*(side?t:.5),Z=z+d*(side?.5:t)
  shape(X,Z,side?w/10:w,side?d:d/10,h,0,0x815338)
  shape(X,Z,side?w/10-1:w,side?d:d/10-1,2,h,0xe3aa6c)
 }
}
function plant(x,z){
 shape(x,z,24,24,24,0,0xc96a41,round)
 for(let i=0;i<6;i++)shape(x+10*Math.sin(i*5),z+10*Math.cos(i*5),17,17,28+i*3,13,i%2?0x4c8742:0x226948,ball)
}
function table(x,z,w,d,c=oak,h=35){
 for(const a of [-1,1])for(const b of [-1,1])shape(x+a*(w/2-7),z+b*(d/2-7),6,6,h,0,dark)
 shape(x,z,w,d,5,h,c)
}
function sofa(x,z,w,c=green){
 shape(x,z,w,52,18,0,c)
 shape(x,z-22,w,12,36,0,c)
 for(let i=0;i<3;i++)shape(x+(i-1)*(w-20)/3,z+6,(w-20)/3-2,37,8,18,c)
 for(const i of [-1,1]){
  shape(x+i*(w/2-5),z,10,52,27,0,c)
  shape(x+i*(w/2-21),z-6,20,10,17,25,i===1?cream:gold)
 }
}
function bed(x,z,c){
 shape(x,z,94,134,14,0,oak)
 shape(x,z-64,98,8,39,0,oak)
 shape(x,z,92,128,10,14,white)
 shape(x,z+19,94,93,6,24,c)
 shape(x,z+46,95,17,2,30,cream)
 for(const i of [-23,23])shape(x+i,z-45,38,22,6,24,cream)
 table(x+70,z-45,30,32,oak,24)
 shape(x+70,z-45,14,14,18,29,gold,round)
}
function wc(x,z){
 shape(x,z,26,34,21,0,white,round)
 shape(x,z,17,23,2,21,0xaac6bf,round)
 shape(x,z-18,27,10,38,0,white)
 shape(x,z+63,36,24,32,0,green)
 shape(x,z+63,38,26,5,32,white)
 shape(x,z+63,23,16,1,37,0xadcfc9,round)
}
function speaker(x,z){
 shape(x,z,30,24,57,0,0x191f27)
 for(const y of [16,40])shape(x,z+12,21,4,21,y-10,0x55606a,ball)
}
function basement(){
 slab(42,65,377,328,0x8c9793);slab(421,132,612,328,0xc0ad8e);slab(183,328,830,476,0xb7b9aa)
 H(42,377,65);V(42,65,328);V(377,65,328);H(42,183,328)
 H(421,612,132);for(const x of [421,514,612])V(x,132,328)
 H(183,830,328,[270,338],[436,498],[536,597]);V(183,328,476);V(830,328,476);H(183,830,476)
 steps(428,143,78,174);steps(522,143,82,174,false,true)
 shape(206,184,212,134,2,0,0x344047)
 table(205,145,145,53,dark,42)
 for(const x of [164,246]){
  shape(x,145,38,38,4,47,0x0d191b,round)
  shape(x,145,14,14,2,51,red,round)
 }
 for(let i=0;i<5;i++)shape(193+i*6,145,3,29,3,47,i%2?white:gold)
 speaker(89,135);speaker(322,135)
 for(let i=0;i<9;i++)shape(125+i*20,77,13,6,40,4,i%2?0xf04750:0xb54da3)
 sofa(677,372,155,0x476367);plant(792,438)
 label(207,252,'Boiler Room · DJ');label(519,246,'Schody')
}
function first(){
 slab(145,260,769,535);slab(145,147,248,260,0xb9d0c8);slab(248,36,498,260,0xd4bf98);slab(498,43,769,260,0xad8065)
 H(145,248,147);V(145,147,535);H(145,769,535);V(769,43,535);H(498,769,43);H(248,498,36)
 for(const x of [248,375,498])V(x,36,260)
 H(145,769,260,[190,234],[275,347],[402,472],[537,596])
 steps(260,50,103,198,false,true);steps(387,50,100,198)
 wc(170,183)
 shape(633,150,182,134,2,0,0x694465)
 shape(638,65,132,9,65,6,dark);shape(638,71,120,2,53,12,0x9560bf)
 for(let i=0;i<8;i++)shape(588+i*14,73,6,2,9+(i*19)%37,18,i%2?0xff94ad:0xaaece0)
 speaker(540,74);speaker(731,74)
 for(const x of [576,686]){shape(x,158,17,17,3,2,dark,round);shape(x,158,3,3,46,5,dark);shape(x,158,9,9,10,51,gold,ball)}
 shape(177,403,41,210,39,0,green);shape(177,403,44,213,4,39,white)
 shape(178,360,29,48,2,43,0x79979b);shape(178,452,32,59,2,43,dark)
 shape(258,483,125,37,43,0,green);shape(258,483,131,41,6,43,oak)
 for(const x of [221,258,295])shape(x,521,22,22,27,0,0x943935,round)
 table(430,405,119,76)
 for(const i of [-1,1])for(const x of [387,430,473]){
  shape(x,405+i*57,30,29,23,0,green);shape(x,405+i*70,30,5,38,0,green)
  shape(x,405+i*24,20,20,2,40,white,round)
 }
 shape(636,415,187,172,2,0,0xc8804d);sofa(641,329,176);table(642,416,88,44,cream,20)
 shape(646,512,151,23,23,0,oak);shape(646,513,128,7,53,23,dark)
 plant(737,476);plant(529,304)
 label(193,233,'WC');label(374,157,'Schody');label(635,212,'Karaoke · Just Dance')
 label(243,417,'Bar');label(429,337,'Stôl');label(646,448,'Obývačka')
}
function second(){
 slab(74,220,203,390,0xb9d0c8);slab(203,220,429,578);slab(211,36,395,220,0xd4bf98)
 slab(395,36,662,220);slab(429,380,679,582);slab(429,220,669,380)
 H(211,662,36);V(211,36,220);V(295,36,220);V(395,36,281);V(662,36,220);V(669,220,380)
 H(74,395,220,[225,280],[316,370]);H(395,522,220,[406,440])
 V(74,220,390);H(74,203,390);V(203,220,578,[275,333]);V(397,281,393,[318,370])
 H(395,451,281);V(451,220,331);H(451,517,331);V(517,220,380,[332,374])
 H(203,429,393,[324,377]);H(429,679,380,[453,506]);V(429,380,582);V(679,380,582)
 H(203,429,578);H(429,679,582)
 wc(111,266);steps(218,46,69,160);steps(303,46,82,160,false,true);steps(458,231,51,94)
 bed(477,122,0x769ea3);sofa(593,263,116,0x446a72);plant(628,77)
 bed(276,483,0xd3924c);bed(536,480,0x589180);plant(642,541);plant(237,256)
 label(133,340,'WC');label(304,142,'Schody');label(475,304,'Na 3.');label(573,158,'Izba')
 label(313,541,'Izba');label(563,542,'Izba')
}
function third(){
 slab(126,47,639,237);slab(124,237,696,522)
 H(126,639,47);V(126,47,237);V(359,47,237);H(124,518,237,[275,335])
 H(359,639,174,[549,604]);V(518,174,237);V(639,47,237);H(639,696,237)
 V(696,237,522);V(124,237,522);H(124,696,522)
 steps(367,182,142,47,true);bed(202,141,0xbc7375)
 sofa(467,87,147);plant(594,116);plant(170,472)
 table(406,422,180,76,green,37)
 for(const z of [386,458])shape(406,z,179,3,1,42,white)
 shape(406,422,2,74,1,42,white)
 for(const sign of [-1,1])for(let i=0;i<3;i++)for(let j=0;j<=i;j++){
  const x=406+sign*(50+i*13),z=422+(j-i/2)*15
  shape(x,z,12,12,14,43,red,round);shape(x,z,13,13,2,57,white,round);shape(x,z,10,10,1,59,red,round)
 }
 shape(410,432,7,7,7,43,white,ball)
 label(236,156,'Izba');label(438,229,'Schody');label(406,349,'Beer pong')
}
function roof(){
 const pitch=.48
 for(const sign of [-1,1]){
  shape(sign*153,0,348,536,15,74,0x263e49,cube,-sign*pitch)
  for(let i=0;i<18;i++)shape(sign*(8+i*17),0,3,537,6,164-i*17*Math.tan(pitch),0x46606a,cube,-sign*pitch)
  for(const z of [-266,266])shape(sign*153,z,348,9,14,65,oak,cube,-sign*pitch)
 }
 shape(0,0,14,544,13,158,0x20343a)
 shape(172,-139,46,44,113,70,0xa6593d);shape(172,-139,55,53,9,183,cream)
 shape(172,-139,35,33,3,192,dark)
}
export const levels=[batch(basement,436,270,.84),batch(first,457,285,1),batch(second,376,309,.96),batch(third,410,285,1),batch(roof,0,0,1)]
