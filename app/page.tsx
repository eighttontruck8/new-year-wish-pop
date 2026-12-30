'use client'
import {useEffect,useRef,useState} from 'react'
import {start} from './sky'
export default function Home(){
 const dialog=useRef<HTMLDialogElement>(null)
 const canvas=useRef<HTMLCanvasElement>(null)
 const sharing=useRef<HTMLDialogElement>(null)
 const [latest,remember]=useState<{id:number,nick:string,wish:string}|null>(null),[preview,picture]=useState(''),[notice,tell]=useState('')
 const show=useRef<(row:unknown,capture?:boolean,fresh?:boolean)=>void>(()=>{})
 const [sound,toggle]=useState(false),[wish,set]=useState(''),[error,warn]=useState(''),[busy,lock]=useState(false)
 const audio=useRef<AudioContext|null>(null)
 useEffect(()=>{
 try{const saved=JSON.parse(localStorage.getItem('wishpop.latest')||'null');if(saved?.id)remember(saved);picture(localStorage.getItem('wishpop.image.v2')||'')}catch{}
 const stop=start(canvas.current,show,audio,(data:string,id:number)=>{picture(data);try{localStorage.setItem('wishpop.image.v2',data)}catch{};tell('')})
 if(localStorage.sound==='on')toggle(true)
 return ()=>{stop();audio.current?.close();audio.current=null}
 },[])
 function enable(){if(!audio.current)audio.current=new AudioContext();audio.current.resume()}
 return <main onPointerDown={()=>{if(sound)enable()}}>
 <canvas ref={canvas}/><section id="sky"/>
 <header>
 <div className="new-year"><span>하고싶은 일 다 이루어지는 2027년 되세요~</span></div>
 <h1 aria-label="WishPop!"><svg className="wordmark" viewBox="0 0 280 78" role="img" aria-label="WishPop!">
 <g fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
 <path d="M12 24 22 61 36 32 46 61 59 24 M70 40v21 M92 40c-19-6-21 11-7 12 17 1 11 17-7 9 M107 23v38m0-13c0-14 22-14 22 0v13 M146 61V24h13c24 0 24 27 0 27h-13 M191 39c-18 0-18 24 0 24s18-24 0-24 M216 40v34m0-24c0-15 23-15 23 1s-23 16-23 0 M258 29l-3 19"/>
 </g><g fill="currentColor" stroke="none"><circle cx="70" cy="29" r="3.3"/><circle cx="253" cy="61" r="3.5"/></g>
 <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="m253 12-1-6m10 9 4-4m-24 5-4-3m27 12 6 1"/></g>
 </svg></h1>
 </header>
 <button className="sound share-trigger" aria-label="소원 공유하기" onClick={()=>{tell('');if(latest&&!preview)show.current(latest);sharing.current?.showModal()}}><svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="2.5"/><circle cx="17" cy="5" r="2.5"/><circle cx="17" cy="19" r="2.5"/><path d="m8 10.6 6.8-4.2M8 13.4l6.8 4.2"/></svg></button>
 <button className="sound" aria-label="불꽃 소리" aria-pressed={sound} onClick={()=>{
 if(sound)audio.current?.suspend();else enable()
 localStorage.sound=sound?'off':'on';toggle(!sound)
 }}><svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d={sound?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 10l5 5m0-5-5 5'}/></svg></button>
 <footer><button className="send" onClick={()=>dialog.current?.showModal()}>소원 불꽃 쏘아올리기</button></footer>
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
 const saved=row as unknown as {id:number,nick:string,wish:string}
 remember(saved);picture('');try{localStorage.setItem('wishpop.latest',JSON.stringify(saved));localStorage.removeItem('wishpop.image.v2')}catch{}
 dialog.current?.close();f.reset();set('');show.current(row,true,true)
 }catch{warn('전송을 확인하지 못했어요. 연결을 확인해 주세요.')}finally{lock(false)}
 }}>
 <button type="button" disabled={busy} className="close" aria-label="닫기" onClick={()=>dialog.current?.close()}>×</button>
 <h2>나의 새해 소원</h2>
 <label>닉네임<input name="nick" required placeholder="닉네임을 입력해 주세요"/></label>
 <label>소원 내용<textarea required name="wish" rows={4} value={wish} onChange={e=>set(Array.from(e.target.value).slice(0,100).join(''))} placeholder="2027년에 이루고 싶은 소원은 무엇인가요?"/></label>
 <aside>{Array.from(wish).length} / 100</aside>
 <p role="alert">{error}</p><button className="send" disabled={busy}>{busy?'보내는 중…':'불꽃 보내기'}</button>
 </form></dialog>
 <dialog ref={sharing} className="share-dialog">
 <button className="close" aria-label="닫기" onClick={()=>sharing.current?.close()}>×</button>
 <h2>소원 공유하기</h2>
 {latest?<>
 {preview?<img className="share-preview" src={preview} alt={latest.nick+'님의 소원 불꽃 — '+latest.wish}/>:<div className="share-empty">소원 불꽃을 담고 있어요…</div>}
 <div className="share-actions"><button className="send" disabled={!preview} onClick={()=>{const a=document.createElement('a');a.href=preview;a.download='WishPop-'+latest.id+'.png';a.click()}}>이미지 저장</button>
 <button className="send" onClick={async()=>{
 const url=new URL(location.href);url.search='';url.hash='';url.searchParams.set('wish',String(latest.id))
 try{if(navigator.share){await navigator.share({title:'WishPop!',text:latest.nick+'님의 새해 소원',url:url.href})}else{await navigator.clipboard.writeText(url.href);tell('링크를 복사했어요.')}}catch(e){if((e as Error).name!=='AbortError')tell('링크를 복사하지 못했어요. 다시 시도해 주세요.')}
 }}>링크 공유</button></div>
 </>:<div className="share-empty">소원을 먼저 쏘아올려 주세요.<br/>마지막으로 작성한 소원을 공유할 수 있어요.</div>}
 <p role="status" className="share-notice">{notice}</p>
 </dialog></main>
}
