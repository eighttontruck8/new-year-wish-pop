import {makeFirework} from './fireworks'
export function start(canvas,show,audio,onCapture=(_data,_id)=>{}){
 const ctx=canvas.getContext('2d'),sky=canvas.nextElementSibling
 let seed=crypto.getRandomValues(new Uint32Array(1))[0]
 function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const pick=a=>a[Math.floor(random()*a.length)]
 const stars=Array.from({length:210},()=>[random(),random(),random()])
 let width,height,frame,next=0,after=0,loading=false,closed=false,bursts=[],pool=[],queue=[],last,quietUntil=0,celebrationUntil=0,nextAmbient=0,nextBackground=0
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
 const sharedId=new URL(location.href).searchParams.get('wish')
 if(sharedId){next=Infinity;fetch('/api/wishes?id='+encodeURIComponent(sharedId)).then(async r=>{if(!r.ok)throw Error();const row=await r.json();if(!closed)show.current(row,false)}).catch(()=>{next=0})}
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
 function launch(now,row,mine=false,initial=false,five=false){
 let el,x=.5,y=.49,h=0,w=0
 if(row){
 el=document.createElement('article');el.className=mine?'mine':''
 el.textContent=row.wish
 const name=document.createElement('b');name.textContent='— '+row.nick;el.append(name);sky.append(el)
 let wide=mine||row.wish.length>32
 el.style.width='max-content';el.style.maxWidth=wide?'88%':'44%'
 if(el.offsetHeight>height*.13){wide=true;el.style.maxWidth='88%'}
 while(el.offsetHeight>height*.59&&parseFloat(getComputedStyle(el).fontSize)>11)el.style.fontSize=parseFloat(getComputedStyle(el).fontSize)-1+'px'
 h=el.offsetHeight/height;w=el.offsetWidth/width
 const header=canvas.parentElement.querySelector('header')
 const top=(header.offsetTop+header.offsetHeight+20)/height
 y=Math.max(y,top+h/2)
 if(!mine){
 const slots=[]
 const left=.04+w/2,right=.96-w/2
 const footer=canvas.parentElement.querySelector('footer')
 const bottom=Math.min(.855,(footer.offsetTop-16)/height)
 for(let i=0;i<32;i++)for(let column=0;column<5;column++){
 const u=left+(right-left)*column/4
 const v=top+h/2+random()*(bottom-top-h)
 if(v-h/2<top||v+h/2>bottom)continue
 if(bursts.every(b=>!b.el||Math.abs(u-b.x)>(w+b.w)/2+.02||Math.abs(v-b.y)>(h+b.h)/2+.012))slots.push([u,v])
 }
 if(!slots.length){el.remove();return false}
 ;[x,y]=pick(slots)
 }
 el.style.left=x*100+'%';el.style.top=y*100+'%'
 }else{x=.14+random()*.72;y=.19+random()*.58}
 const {shape,particles,palette}=makeFirework(random,five)
 bursts.push({id:row?.id,x,y,h,w,el,mine,particles,shape,palette,size:mine?.48:.12+random()*.13,t:now+(initial?-150:750+random()*350),duration:mine?7000:4000})
 if(!initial)boom(true)
 return true
 }
 show.current=(row,capture=true,fresh=false)=>{
 add(row);last=row;queue=[];shuffle();queue=queue.filter(w=>w.id!==row.id)
 sky.replaceChildren();bursts=[]
 const now=performance.now();launch(now,row,true,false,fresh)
 const featured=bursts[bursts.length-1];featured.capture=capture
 quietUntil=featured.t+3000;celebrationUntil=quietUntil;nextAmbient=now;next=quietUntil
 }
 function draw(now){
 if(now>=celebrationUntil&&now>=nextBackground){
 // Independent background schedule leaves the wish queue timing untouched.
 if(bursts.filter(b=>!b.el).length<12){
 launch(now,null)
 const background=bursts[bursts.length-1]
 background.size=.075+random()*.1
 if(background.particles.length>120)background.particles=background.particles.filter((_,i)=>i%2===0)
 }
 nextBackground=now+320+random()*360
 }
 if(now<celebrationUntil&&now>=nextAmbient){
 for(let j=0;j<2;j++){
 launch(now,null)
 const background=bursts[bursts.length-1]
 // Surround the featured wish while leaving its centre readable.
 background.x=random()<.5?.08+random()*.24:.68+random()*.24
 background.y=.19+random()*.6
 background.size=.09+random()*.11
 // Keep the flourish dense while limiting particle work on mobile.
 if(background.particles.length>120)background.particles=background.particles.filter((_,i)=>i%2===0)
 }
 nextAmbient=now+230+random()*100
 }
 if(now>=next&&now>=quietUntil){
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
 const d=1-Math.exp(-age*2.5),bend=curl*d*d
 const gravity=(b.shape==='willow'?.095:b.shape==='palm'?.065:.018)*z
 const px=X+R*(ox+dx*d-dy*bend),py=Y+R*(oy+dy*d+dx*bend+Math.min(age,2.5)**2*gravity)
 const tailAge=Math.max(0,age-(mode===1?.5:.12))
 const tail=1-Math.exp(-tailAge*2.5),tailBend=curl*tail*tail
 const tx=X+R*(ox+dx*tail-dy*tailBend),ty=Y+R*(oy+dy*tail+dx*tailBend+Math.min(tailAge,2.5)**2*gravity)
 const twinkle=mode===2?.2+.8*Math.max(0,Math.sin(z*99+age*19)):.78+.22*Math.sin(z*99+s*12)
 ctx.globalAlpha=fade*twinkle
 ctx.strokeStyle='hsl('+color+' 100% '+(60+z*27)+'%)';ctx.lineWidth=1+z
 ctx.beginPath();ctx.moveTo(px,py)
 if(mode===1)ctx.quadraticCurveTo((px+tx)/2+dy*R*curl*.08,(py+ty)/2-dx*R*curl*.08,tx,ty)
 else ctx.lineTo(tx,ty)
 ctx.stroke()
 ctx.fillStyle='#fff';ctx.fillRect(px-.7,py-.7,1.4,1.4)
 }
 return true
 })
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
 const featured=bursts.find(b=>b.capture&&now-b.t>1600)
 if(featured){featured.capture=false;snapshot().then(data=>{if(!closed)onCapture(data,featured.id)})}
 frame=requestAnimationFrame(draw)
 }
 async function snapshot(){
 const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height
 const c=out.getContext('2d'),scale=out.width/width;c.scale(scale,scale)
 const bg=c.createLinearGradient(0,0,0,height);bg.addColorStop(0,'#090d29');bg.addColorStop(1,'#49347b');c.fillStyle=bg;c.fillRect(0,0,width,height);c.drawImage(canvas,0,0,width,height)
 const bounds=canvas.getBoundingClientRect()
 for(const el of [...sky.querySelectorAll('article'),canvas.parentElement.querySelector('.new-year')]){
 if(el.tagName==='ARTICLE'&&Number(el.style.opacity)<.5)continue
 const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
 while(walker.nextNode()){
 const node=walker.currentNode,style=getComputedStyle(node.parentElement)
 c.font=style.font;c.fillStyle=style.color;c.textAlign='left';c.textBaseline='top';c.shadowColor='#060523';c.shadowBlur=4
 for(let i=0;i<node.textContent.length;){
 const char=String.fromCodePoint(node.textContent.codePointAt(i)),range=document.createRange();range.setStart(node,i);range.setEnd(node,i+char.length)
 const r=range.getBoundingClientRect();if(char.trim())c.fillText(char,r.left-bounds.left,r.top-bounds.top);i+=char.length
 }
 }
 }
 const logo=canvas.parentElement.querySelector('.wordmark'),rect=logo.getBoundingClientRect(),vector=logo.cloneNode(true)
 vector.setAttribute('xmlns','http://www.w3.org/2000/svg');vector.setAttribute('width',String(rect.width));vector.setAttribute('height',String(rect.height));vector.style.color=getComputedStyle(logo).color
 vector.style.fill='none';vector.style.stroke='none'
 const image=new Image();image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(vector))
 await image.decode()
 c.shadowBlur=0;c.drawImage(image,rect.left-bounds.left,rect.top-bounds.top,rect.width,rect.height)
 return out.toDataURL('image/png')
 }
 frame=requestAnimationFrame(draw)
 return ()=>{closed=true;observer.disconnect();clearInterval(timer);cancelAnimationFrame(frame);sky.replaceChildren()}
}
