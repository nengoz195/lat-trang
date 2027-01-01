import JSON5 from "json5"
const fail=(error:string,status=400)=>Response.json({error},{status})
export async function scanRequest(req:Request){
 const origin=req.headers.get("origin")
 if(origin&&origin!==new URL(req.url).origin)return fail("Nguồn yêu cầu không hợp lệ.",403)
 if(!req.headers.has("x-order")||req.headers.get("content-type")!=="image/jpeg"||Number(req.headers.get("content-length"))>4200000)return fail("Ảnh không hợp lệ.")
 try{return await lens(req)}catch{return fail("Không kết nối được Google Lens.",502)}
}
export async function pageImage(req:Request){
 try{
  let u=new URL(new URL(req.url).searchParams.get("src")||"")
  if(!(u.hostname==="drive.google.com"&&u.pathname==="/thumbnail"||/^\d+\.bp\.blogspot\.com$/.test(u.hostname)))return fail("Nguồn ảnh không hỗ trợ.")
  for(let i=0;i<4;i++){
   if(u.protocol!=="https:"||u.port||u.username||u.password||!(u.hostname==="drive.google.com"&&u.pathname==="/thumbnail"||/^\d+\.bp\.blogspot\.com$/.test(u.hostname)||/^lh\d+\.googleusercontent\.com$/.test(u.hostname)))break
   const r=await fetch(u.href,{redirect:"manual",signal:AbortSignal.timeout(18000)})
   if(r.status>=300&&r.status<400&&r.headers.has("location")){u=new URL(r.headers.get("location")!,u);continue}
   const type=r.headers.get("content-type")?.split(";")[0]||""
   if(r.ok&&/^image\/(jpeg|png|webp|avif|gif|bmp)$/.test(type))return new Response(r.body,{headers:{"Content-Type":type,"X-Content-Type-Options":"nosniff","Cache-Control":"private, max-age=300"}})
   break
  }
 }catch{}
 return fail("Không lấy được ảnh.",502)
}

// Public Lens web output is not a stable API. Never evaluate remote scripts.
export function readLens(html:string,right:boolean){
 for(const m of html.matchAll(/AF_initDataCallback\s*\((\{[\s\S]*?\})\s*\)\s*;/g)){
  try{
   const data=JSON5.parse(m[1]).data
   const full=data?.[3]
   const rows:{text:string,x:number,y:number}[]=[]
   const segments=full?.[4]?.[0]?.[0]
   const boxes=data?.[2]?.[3]?.[0]?.filter?.((b:any)=>String(b?.[11]).startsWith("text:"))||[]
   if(Array.isArray(segments))segments.forEach((text:any,i:number)=>{
    const box=boxes[i]?.[1]
    if(typeof text==="string"&&text.trim())rows.push({text:text.trim(),x:box?.[0]??0,y:box?.[1]??i})
   })
   if(!rows.length)for(const group of full?.[2]?.[0]||[])for(const part of group[0]){
    const text=part[0].map((v:any)=>v[0]+(v[3]||"")).join("").trim()
    if(text)rows.push({text,x:part[1]?.[1]||0,y:part[1]?.[0]??rows.length})
   }
   if(rows.length)return rows.sort((a,b)=>Math.round(a.y*18)-Math.round(b.y*18)||(right?b.x-a.x:a.x-b.x)).map(r=>r.text).join("\n")
  }catch{}
 }
 return ""
}
async function lens(req:Request){
 const image=await req.blob()
 if(image.type!=="image/jpeg"||image.size>4200000)return fail("Hãy dùng ảnh JPEG dưới 4 MB.")
 const form=new FormData()
 form.append("encoded_image",image,"page.jpg")
 const w=Number(req.headers.get("x-width")),h=Number(req.headers.get("x-height"))
 form.append("original_width",String(w));form.append("original_height",String(h))
 form.append("processed_image_dimensions",w+","+h)
 const signal=AbortSignal.timeout(30000)
 let r=await fetch("https://lens.google.com/v3/upload?hl=vi&s=4&re=df&ep=subb&stcs="+Date.now(),{method:"POST",body:form,redirect:"manual",signal})
 for(let i=0;i<3&&r.headers.has("location");i++){
  const next=new URL(r.headers.get("location")!,"https://lens.google.com")
  if(next.origin!=="https://lens.google.com"||next.username||next.password)break
  r=await fetch(next.href,{signal,redirect:"manual"})
 }
 const result=r.ok?readLens(await r.text(),req.headers.get("x-order")==="right"):""
 return result?Response.json({result},{headers:{"Cache-Control":"no-store"}}):fail("Lens không trả chữ. Hãy dùng Lens trên điện thoại rồi dán chữ vào ô OCR.",502)
}
