import {makeFirework} from './fireworks'
export function start(canvas,show,audio){
 const ctx=canvas.getContext('2d'),sky=canvas.nextElementSibling
 const glows=new Map()
 function glow(color){
 if(glows.has(color))return glows.get(color)
 const image=document.createElement('canvas');image.width=image.height=32
 const g=image.getContext('2d'),light=g.createRadialGradient(16,16,0,16,16,16)
 light.addColorStop(0,'#fff');light.addColorStop(.12,'hsl('+color+' 100% 85%)');light.addColorStop(.35,'hsla('+color+' 100% 60% / .5)');light.addColorStop(1,'transparent')
 g.fillStyle=light;g.fillRect(0,0,32,32);glows.set(color,image);return image
 }
 let seed=crypto.getRandomValues(new Uint32Array(1))[0]
 function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const pick=a=>a[Math.floor(random()*a.length)]
 const stars=Array.from({length:210},()=>[random(),random(),random()])
 let width,height,frame,next=0,after=0,loading=false,closed=false,bursts=[],pool=[],queue=[],last
 function resize(){
 width=canvas.clientWidth;height=canvas.clientHeight
 const d=Math.min(devicePixelRatio,2)
 canvas.width=width*d;canvas.height=height*d;ctx.scale(d,d)
 }
 resize()
 const observer=new ResizeObserver(resize);observer.observe(canvas)
 function add(row){
 if(pool.some(w=>w.id===row.id))return
 pool.push(row);queue.unshift(row)
 }
 async function poll(){
 if(loading)return
 loading=true
 try{
 const r=await fetch('/api/wishes?after='+after,{cache:'no-store'})
 if(!r.ok||closed)return
 const rows=await r.json()
 for(const row of rows){add(row);after=Math.max(after,row.id)}
 if(!next||pool.length===rows.length)queue=[]
 }catch{}finally{loading=false}
 }
 poll();const timer=setInterval(poll,2500)
 function shuffle(){
 queue=pool.slice()
 for(let i=queue.length-1;i>0;i--){
 const j=Math.floor(random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]]
 }
 if(queue.length>1&&queue[0]===last)queue.push(queue.shift())
 }
 function boom(rise){
 const a=audio.current
 if(!a||a.state!=='running')return
 const src=a.createBufferSource(),buf=a.createBuffer(1,a.sampleRate*.72,a.sampleRate)
 const samples=buf.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.exp(-5*i/samples.length)
 const filter=a.createBiquadFilter()
 filter.type=rise?'bandpass':'lowpass';filter.frequency.value=rise?600:480
 filter.frequency.exponentialRampToValueAtTime(rise?2100:70,a.currentTime+.6)
 src.buffer=buf;src.connect(filter).connect(a.destination);src.start()
 }
 function launch(now,row,mine=false,initial=false){
 let el,x=.5,y=.49,h=0,w=0
 if(row){
 el=document.createElement('article');el.className=mine?'mine':''
 el.textContent=row.wish.replace(/\s+/g,' ').replace(/([.!?。！？])/gu,'$1\u200b')
 const name=document.createElement('b');name.textContent='— '+row.nick;el.append(name);sky.append(el)
 let wide=mine||row.wish.length>32
 el.style.width=wide?'88%':'44%'
 if(el.offsetHeight>height*.13){wide=true;el.style.width='88%'}
 while(el.offsetHeight>height*.59&&parseFloat(getComputedStyle(el).fontSize)>11)el.style.fontSize=parseFloat(getComputedStyle(el).fontSize)-1+'px'
 h=el.offsetHeight/height;w=el.offsetWidth/width
 const header=canvas.parentElement.querySelector('header')
 const top=(header.offsetTop+header.offsetHeight+20)/height
 y=Math.max(y,top+h/2)
 if(!mine){
 const slots=[]
 for(let i=0;i<5;i++)for(const u of wide?[.5]:[.255,.745]){
 const v=top+h/2+i*(.855-top-h)/4
 if(v-h/2<top||v+h/2>.855)continue
 if(bursts.every(b=>!b.el||Math.abs(u-b.x)>(w+b.w)/2||Math.abs(v-b.y)>(h+b.h)/2+.012))slots.push([u,v])
 }
 if(!slots.length){el.remove();return false}
 ;[x,y]=pick(slots)
 }
 el.style.left=x*100+'%';el.style.top=y*100+'%'
 }else{x=.14+random()*.72;y=.19+random()*.58}
 const {shape,particles,palette}=makeFirework(random,mine)
 bursts.push({id:row?.id,x,y,h,w,el,mine,particles,shape,palette,size:mine?.48:.12+random()*.13,t:now+(initial?-150:750+random()*350),duration:mine?7000:4000})
 if(!initial)boom(true)
 return true
 }
 show.current=row=>{
 add(row);last=row;queue=[];shuffle();queue=queue.filter(w=>w.id!==row.id)
 sky.replaceChildren();bursts=[]
 const now=performance.now();launch(now,row,true);next=now+1550
 }
 function draw(now){
 if(now>=next){
 if(!queue.length)shuffle()
 const row=queue.find(w=>!bursts.some(b=>b.el&&b.id===w.id))
 if(row&&launch(now,row)){
 bursts[bursts.length-1].id=row.id;last=row;queue.splice(queue.indexOf(row),1)
 }else launch(now,null,false,!next)
 next=now+580+random()*520
 }
 ctx.clearRect(0,0,width,height)
 ctx.fillStyle='#fff'
 for(const [u,v,s] of stars){
 ctx.globalAlpha=.48+.32*Math.sin(now*.001+s*50)
 ctx.fillRect(u*width,v*height,s*1.8,s*1.8)
 }
 ctx.globalAlpha=1
 ctx.fillStyle='#090b24'
 for(let i=0;i<40;i++){
 const bh=height*(.09+.11*Math.abs(Math.sin(i*75))+.065*Math.abs(i/20-1))
 ctx.fillRect(i*width/40,height-bh,width/40+1,bh)
 ctx.fillStyle='#ebbc9566'
 for(let j=0;j<bh/7;j++)if(Math.sin(i*35+j*89)>.6)ctx.fillRect(i*width/40+3,height-bh+j*7+3,2,3)
 ctx.fillStyle='#090b24'
 }
 ctx.globalCompositeOperation='lighter'
 bursts=bursts.filter(b=>{
 if(b.el){
 const header=canvas.parentElement.querySelector('header')
 const minY=(header.offsetTop+header.offsetHeight+20+b.el.offsetHeight/2)/height
 b.y=Math.max(b.y,minY)
 b.el.style.top=b.y*100+'%'
 }
 const t=now-b.t,X=b.x*width,Y=b.y*height
 if(t>b.duration){b.el?.remove();return false}
 if(t<0){
 for(const branch of b.shape==='fan'?[-1,0,1]:[0]){
 ctx.fillStyle='hsl('+b.palette[branch+1]+' 95% 80%)'
 for(let j=0;j<26;j++){
 const f=Math.min(1,(-t+j*8)/900)
 ctx.globalAlpha=1-j/26;ctx.fillRect(X+branch*width*b.size*.72*(1-f)+Math.sin(j*24+t)*j*.16,Y+Math.abs(branch)*width*b.size*.2+(height-Y)*f**1.55,2,4)
 }
 }
 return true
 }
 if(!b.hit){boom(false);b.hit=true}
 const fade=Math.min(1,(b.duration-t)/1350)
 if(b.el)b.el.style.opacity=String(Math.min(t/330,fade))
 const s=t/1000,R=width*b.size
 if(s<.45){
 const glow=ctx.createRadialGradient(X,Y,0,X,Y,R)
 glow.addColorStop(0,'white');glow.addColorStop(1,'transparent')
 ctx.fillStyle=glow;ctx.globalAlpha=.55*(1-s/.45);ctx.fillRect(X-R,Y-R,2*R,2*R)
 }
 for(const [dx,dy,z,color,ox,oy,delay,curl,mode] of b.particles){
 const age=s-delay
 if(age<0)continue
 const position=a=>{
 const d=1-Math.exp(-a*2.5),bend=curl*d*d
 const fall=Math.min(a,2.5)**2*(b.shape==='willow'?.095:b.shape==='palm'?.065:.018)*z
 return [X+R*(ox+dx*d-dy*bend),Y+R*(oy+dy*d+dx*bend+fall)]
 }
 const [px,py]=position(age)
 const twinkle=mode===2?.2+.8*Math.max(0,Math.sin(z*99+age*19)):.78+.22*Math.sin(z*99+s*12)
 ctx.globalAlpha=fade*twinkle
 const path=()=>{
 ctx.beginPath()
 for(let k=0;k<7;k++){
 const [tx,ty]=position(Math.max(0,age-k*(mode===1?.085:.025)))
 if(k===0)ctx.moveTo(tx,ty);else ctx.lineTo(tx,ty)
 }
 }
 ctx.lineCap='round';ctx.lineJoin='round'
 path();ctx.strokeStyle='hsla('+color+' 100% 60% / .28)';ctx.lineWidth=mode===1?6:3.8;ctx.stroke()
 ctx.strokeStyle='hsl('+color+' 100% 74%)';ctx.lineWidth=mode===1?2.2:1.2;ctx.stroke()
 if(mode===1){ctx.strokeStyle='#fff9';ctx.lineWidth=.7;ctx.stroke()}
 const halo=(mode===2?9:12)+z*7
 ctx.drawImage(glow(color),px-halo/2,py-halo/2,halo,halo)
 ctx.fillStyle='#fff';ctx.fillRect(px-.7,py-.7,1.4,1.4)
 }
 return true
 })
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
 frame=requestAnimationFrame(draw)
 }
 frame=requestAnimationFrame(draw)
 return ()=>{closed=true;observer.disconnect();clearInterval(timer);cancelAnimationFrame(frame);sky.replaceChildren()}
}
