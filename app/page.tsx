'use client'
import {useEffect,useRef,useState} from 'react'
import {start} from './sky'
export default function Home(){
 const dialog=useRef<HTMLDialogElement>(null)
 const canvas=useRef<HTMLCanvasElement>(null)
 const show=useRef<(row:unknown)=>void>(()=>{})
 const [sound,toggle]=useState(false),[wish,set]=useState(''),[error,warn]=useState(''),[busy,lock]=useState(false)
 const audio=useRef<AudioContext|null>(null)
 useEffect(()=>{
 const stop=start(canvas.current,show,audio)
 if(localStorage.sound==='on')toggle(true)
 return ()=>{stop();audio.current?.close();audio.current=null}
 },[])
 function enable(){if(!audio.current)audio.current=new AudioContext();audio.current.resume()}
 return <main onPointerDown={()=>{if(sound)enable()}}>
 <canvas ref={canvas}/><section id="sky"/>
 <header><small>✦　 HAPPY NEW YEAR 2027　 ✦</small><h1>WishPop!</h1></header>
 <button className="sound" aria-label="불꽃 소리" aria-pressed={sound} onClick={()=>{
 if(sound)audio.current?.suspend();else enable()
 localStorage.sound=sound?'off':'on';toggle(!sound)
 }}><svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d={sound?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 10l5 5m0-5-5 5'}/></svg></button>
 <footer><button className="send" onClick={()=>dialog.current?.showModal()}><span>✧</span> 소원 불꽃 쏘아올리기</button></footer>
 <dialog ref={dialog} onCancel={e=>{if(busy)e.preventDefault()}}>
 <form onSubmit={async e=>{
 e.preventDefault()
 const f=e.currentTarget
 if(busy)return
 lock(true);warn('')
 try{
 const r=await fetch('/api/wishes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(f)))})
 const row=await r.json() as {message:string}
 if(!r.ok){warn(row.message);return}
 dialog.current?.close();f.reset();set('');show.current(row)
 }catch{warn('전송을 확인하지 못했어요. 연결을 확인해 주세요.')}finally{lock(false)}
 }}>
 <button type="button" disabled={busy} className="close" aria-label="닫기" onClick={()=>dialog.current?.close()}>×</button>
 <h2>나의 새해 소원 ✧</h2>
 <label>닉네임<input name="nick" required placeholder="닉네임을 입력해 주세요"/></label>
 <label>소원 내용<textarea required name="wish" rows={4} value={wish} onChange={e=>set(Array.from(e.target.value).slice(0,100).join(''))} placeholder="2027년에 이루고 싶은 소원은 무엇인가요?"/></label>
 <aside>{Array.from(wish).length} / 100</aside>
 <p role="alert">{error}</p><button className="send" disabled={busy}>{busy?'보내는 중…':'불꽃 보내기'}</button>
 </form></dialog></main>
}
