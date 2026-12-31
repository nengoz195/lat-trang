export async function GET(req:Request){
 const u=new URL(req.url),id=u.searchParams.get("t")||"",page=u.searchParams.get("page")||"1"
 if(!/^\d{1,10}$/.test(id)||!/^\d{1,4}$/.test(page))return new Response(null,{status:400})
 const url="https://tuthienbao.com/forum/showthread.php?t="+id+(page==="1"?"":"&page="+page)
 try{
 const res=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(15000)})
 if(!res.ok)throw Error()
 const html=await res.text()
 const decode=(s:string)=>s.replace(/&amp;/g,"&").replace(/&#039;/g,"'").replace(/&quot;/g,'"').replace(/&nbsp;/g," ")
 const title=decode(html.match(/<title[^>]*>([^<]+)/i)?.[1]?.split(/ - ๑/)[0].trim()||"Truyện "+id)
 const posts=html.split(/<div[^>]+id=["']post_message_\d+["'][^>]*>/i).slice(1)
 const images=new Set<string>()
 for(const part of posts){
 const post=part.split(/<!--\s*\/\s*message\s*-->/i)[0]
 for(const m of post.matchAll(/<img\b[^>]*>/gi)){
 const src=m[0].match(/\bdata-(?:original|src)=["']([^"']+)/i)?.[1]||m[0].match(/\bsrc\s*=\s*["']([^"']+)/i)?.[1]
 if(!src||/\/(?:smilies|avatars|icons|buttons|misc|statusicon)\/|\.gif(?:$|\?)/i.test(src))continue
 try{const x=new URL(decode(src),url);if(/^https?:$/.test(x.protocol)&&!x.username&&!x.password){x.protocol="https:";images.add(x.href)}}catch{}
 }
 }
 if(!images.size) return Response.json({error:"Không tìm thấy ảnh truyện công khai trong bài này."},{status:422})
 return Response.json({title,images:[...images].slice(0,1000)})
 }catch{return Response.json({error:"Không lấy được bài từ TuThienBao. Hãy thử lại sau."},{status:502})}
}

export default {
  fetch(request: Request) {
    if (new URL(request.url).pathname !== "/api/book") return new Response("Not found",{status:404})
    if (request.method !== "GET") return new Response(null,{status:405})
    return GET(request)
  }
}
