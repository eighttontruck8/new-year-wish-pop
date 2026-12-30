import {getDb} from '../../../db'
import {wishes} from '../../../db/schema'
import {gt} from 'drizzle-orm'
export async function GET(req:Request){
 const after=Number(new URL(req.url).searchParams.get('after'))||0
 return Response.json(await getDb().select().from(wishes).where(gt(wishes.id,after)),{headers:{'Cache-Control':'no-store'}})
}
export async function POST(req:Request){
 const data=await req.json().catch(()=>null) as {nick?:unknown,wish?:unknown}|null
 const nick=typeof data?.nick==='string'?data.nick.trim():''
 const wish=typeof data?.wish==='string'?data.wish.trim():''
 const fail=(message:string)=>Response.json({message},{status:400})
 if(!nick||!wish||Array.from(wish).length>100)return fail('닉네임과 100자 이내의 소원을 입력해 주세요.')
 for(const value of [nick,wish]){
 if(/씨발|시발놈|씨빨|ㅅㅂ|병신|개새끼|씹새|좆|지랄|꺼져|fuck|shit/i.test(value.normalize('NFKC').replace(/[^가-힣a-z]/gi,''))||value.includes('ㅅㅂ'))return fail('욕설을 빼고 다시 적어 주세요.')
 }
 return Response.json((await getDb().insert(wishes).values({nick,wish}).returning())[0])
}
