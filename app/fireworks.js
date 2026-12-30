// Each palette is ordered from inner to outer ring.
export const palettes = [
 [45,8,210],[330,270,190],[190,210,280],[42,48,32],
 [145,180,48],[8,25,45],[280,310,345],[210,185,45],
 [355,210,45],[165,325,48],[265,45,200],[25,330,280],
 [48,190,330],[120,55,200],[310,190,260],[5,280,185]
]
export function makeFirework(random,mine=false){
 const palette=palettes[Math.floor(random()*palettes.length)]
 const shapes=['sphere','ring','heart','willow','star','rings2','rings3','fan','comet','palm','crackle','cascade','peony','comet','cascade','palm']
 const shape=mine?'rings5':shapes[Math.floor(random()*shapes.length)]
 const rings=shape==='rings5'?5:shape==='rings3'?3:shape==='rings2'?2:1
 const count=mine?500:shape==='fan'?180:rings>1?72*rings:shape==='cascade'?210:shape==='crackle'?160:110
 const arms=Array.from({length:13},()=>({angle:random()*Math.PI*2,length:.5+random()*.6,curl:(random()-.5)*.8}))
 const particles=Array.from({length:count},(_,i)=>{
 const layer=i%rings,arm=arms[i%arms.length],angle=shape==='comet'||shape==='palm'?arm.angle+(random()-.5)*.045:random()*Math.PI*2
 const radius=rings>1?(layer+1)/rings:shape==='ring'?1:Math.sqrt(random())
 let dx=Math.cos(angle)*radius,dy=Math.sin(angle)*radius
 if(shape==='heart'){dx=Math.sin(angle)**3;dy=-(13*Math.cos(angle)-5*Math.cos(2*angle)-2*Math.cos(3*angle)-Math.cos(4*angle))/16}
 if(shape==='star'){
 const edge=Math.floor(random()*10),u=random()
 const a=-Math.PI/2+edge*Math.PI/5,b=a+Math.PI/5
 const ra=edge%2?.44:1,rb=edge%2?1:.44
 dx=Math.cos(a)*ra*(1-u)+Math.cos(b)*rb*u
 dy=Math.sin(a)*ra*(1-u)+Math.sin(b)*rb*u
 }
 const branch=shape==='fan'?i%3-1:0
 if(shape==='fan'){dx*=.47;dy*=.47}
 let ox=branch*.72,oy=Math.abs(branch)*.2,delay=rings>1?layer*.065:Math.abs(branch)*.09,curl=0,mode=0
 if(shape==='comet'||shape==='palm'){
 const reach=arm.length*(.8+random()*.2)
 dx=Math.cos(angle)*reach;dy=Math.sin(angle)*reach
 curl=arm.curl;mode=1
 if(shape==='palm'){dy=-Math.abs(dy)*.85;curl*=.5}
 }
 if(shape==='cascade'&&i>44){
 const group=i%5,a=group*Math.PI*2/5-.5
 ox=Math.cos(a)*.55;oy=Math.sin(a)*.55
 dx*=.37;dy*=.37;delay=.24+group*.17;mode=2
 }
 if(shape==='crackle'){delay=random()*.85;mode=2}
 if(shape==='peony'){const r=.35+random()*.75;dx*=r;dy*=r;curl=(random()-.5)*.35;mode=1}
 const color=palette[(rings>1?layer:Math.floor(random()*palette.length))%palette.length]
 return [dx,dy,random(),color,ox,oy,delay,curl,mode]
 })
 return {shape,particles,palette}
}
