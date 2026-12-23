const circle=(r,f,s='none',w=1)=>`<circle r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${i*360/n})">${fn(i)}</g>`).join('')
const gradient=(id,colors,radial=false)=>{
 const tag=radial?'radialGradient':'linearGradient'
 return `<${tag} id="${id}" ${radial?'':'x2="95%" y2="55%"'}>${colors.split(' ').map((color,i,a)=>`<stop offset="${i/(a.length-1)}" stop-color="#${color}"/>`).join('')}</${tag}>`
}
const gold='url(#gold)',dark='#291208',wood='url(#wood)',brass='url(#brass)'
const defs=gradient('gold','75411b d49b49 fff2b0 c48938 8c501b f5cb77 fff0ac a36326')+
 gradient('brass','fff9cd eabd64 995619 613411 f4cb70 fff3af a4621b',true)+
 gradient('wood','210e09 783417 34150d 9b4521 37150b 692b15 230d07')+
 gradient('track','160f09 5e331c b47635 361909 120a05',true)+
 gradient('cone','211109 391a0c 6c3419 361409 8c4522 2b1209',true)+
 '<radialGradient id="pearl" cx="30%" cy="24%" r="80%"><stop stop-color="white"/><stop offset=".55" stop-color="#fff5d5"/><stop offset="1" stop-color="#9d8053"/></radialGradient>'
const rim=circle(320,dark)+circle(317,wood,gold,5)+circle(311,'none','#edaa58',1.5)+
 repeat(180,()=>'<path d="M0 -306v6" stroke="#fdd27b" stroke-width="1.6"/>')+
 circle(295,dark,gold,5)+circle(286,wood,gold,2)+circle(278,'#241410',gold,6)+
 circle(267,'none','#a77540',2)+repeat(8,()=>'<path d="M-14 -259l14 -4 14 4-14 4z" fill="url(#gold)"/>')+circle(249,dark,gold,3)
function sector(r,d){
 const a=d*Math.PI/360,x=r*Math.sin(a),y=-r*Math.cos(a)
 return `M0 0L${-x} ${y}A${r} ${r} 0 0 1 ${x} ${y}Z`
}

const hub=circle(72,wood,gold,3)+circle(64,brass,dark,3)+circle(54,wood,gold,2)+circle(44,brass)+
 repeat(4,()=>'<rect x="-7" y="-89" width="14" height="74" rx="6" fill="url(#gold)" stroke="#482505"/><g transform="translate(0 -82)"><circle cy="3" r="15" fill="#13070288"/>'+circle(14,brass,dark)+'</g>')+circle(30,brass,dark,2)+circle(19,'url(#pearl)',gold,4)
export const seatAngle=(i,n)=>n===1?0:(i+.5)*360/n
const measure=document.createElement('canvas').getContext('2d')
measure.font='bold 36px Georgia'
function slice(label,i,n){
 const angle=seatAngle(i,n)
 const color=n%2&&i===n-1?'#096046':i%2?'#151d1d':'#a51e24'
 if(n===1){
  const size=Math.min(40,36*350/measure.measureText(label).width)
  return circle(246,color)+'<text y="-133" font-size="'+size+'">'+label+'</text>'
 }
 const field=`<path d="${sector(246,360/n)}" fill="${color}" stroke="#dcad5b" stroke-width="2"/>`
 const size=Math.min(36,390/n,36*159/measure.measureText(label).width)
 const flip=angle<=180
 return `<g transform="rotate(${angle})">${field}<text transform="translate(0 -232) rotate(${flip?-90:90})" text-anchor="${flip?'end':'start'}" dominant-baseline="central" font-size="${size}">${label}</text></g>`
}
const empty=repeat(32,i=>`<path d="${sector(246,360/32)}" fill="${i%2?'#151d1d':'#a51e24'}" stroke="#dcad5b" stroke-width="2"/>`)+circle(175,'url(#cone)',gold,5)+
 repeat(12,()=>'<path d="M0 -155l5 18-5 18-5-18z" fill="url(#gold)"/>')+circle(109,'none',gold,3)
export function paint(costumes){
 const n=costumes.length
 const inner=n?costumes.map((label,i)=>slice(label,i,n)).join('')+circle(61,wood,gold,3):empty
 document.querySelector('#wheel').innerHTML=`<svg viewBox="-325 -325 650 650" role="img" aria-label="Ruleta" fill="#fff5d8" text-anchor="middle" font-family="Georgia" font-weight="bold"><defs>${defs}</defs>${rim}<g id="disc">${inner}<g transform="scale(${n?.6:1})">${hub}</g></g><g id="ball"><g transform="rotate(42) translate(0 -260)"><circle r="14" cy="5" fill="#0009"/>${circle(13,'url(#pearl)')}</g></g></svg>`
}
export function spin(elapsed){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 for(const [id,degrees] of [['disc',1800],['ball',-2730]]){
 document.getElementById(id).animate([{transform:'rotate(0)'},{transform:'rotate('+degrees+'deg)'}],{duration:6200,delay:-elapsed,easing:'cubic-bezier(.15,.55,.18,1)',fill:'forwards'})
 }
}

