export function wrapWish(text,limit=10){
 return text.replace(/\r\n?/g,'\n').split('\n').map(line=>{
 const chars=Array.from(line.replace(/[^\S\n]+/g,' ').trim()),lines=[]
 while(chars.length>limit){
 let end=0
 for(let i=5;i<=limit;i++){
 if(chars[i]===' ')end=i
 if(/[.!?。！？]/u.test(chars[i-1]))end=i
 }
 if(!end)end=limit
 lines.push(chars.splice(0,end).join('').trim())
 while(chars[0]===' ')chars.shift()
 }
 lines.push(chars.join(''));return lines.join('\n')
 }).join('\n')
}
