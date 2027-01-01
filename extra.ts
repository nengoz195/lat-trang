import JSON5 from "json5"
const fail=(error:string,status=400)=>Response.json({error},{status})
export async function scanRequest(req:Request){
 const origin=req.headers.get("origin")
 if(origin&&origin!==new URL(req.url).origin)return fail("Nguồn yêu cầu không hợp lệ.",403)
 if(!req.headers.has("x-order")||req.headers.get("content-type")!=="image/jpeg"||Number(req.headers.get("content-length"))>4200000)return fail("Ảnh không hợp lệ.")
 try{return await lens(req)}catch(e){return fail((e as Error).name==="TimeoutError"?"Google Lens không phản hồi trong 30 giây.":"Không kết nối được Google Lens.",502)}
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
export function readLens(html:string,right:boolean,regions:any[]=[]){
 for(const block of html.split(/AF_initDataCallback\s*\(\s*/).slice(1)){
  try{
   const raw=block.split(/\s*\)\s*;?\s*<\/script\s*>/i,1)[0].trim().replace(/\)\s*;?$/,"")
   const array=raw.match(/(?:^|,)\s*["']?data["']?\s*:\s*(\[[\s\S]*\])\s*,\s*["']?sideChannel["']?\s*:/)?.[1]
   let data
   try{data=array?JSON.parse(array):JSON5.parse(raw).data}
   catch{data=array?JSON5.parse(array):null}
   const full=data?.[3]
   const rows:{text:string,x:number,y:number,w:number,h:number}[]=[]
   const segments=full?.[4]?.[0]?.[0]
   const boxes=data?.[2]?.[3]?.[0]?.filter?.((b:any)=>String(b?.[11]).startsWith("text:"))||[]
   if(Array.isArray(segments))segments.forEach((text:any,i:number)=>{
    const box=boxes[i]?.[1]
    if(typeof text==="string"&&text.trim())rows.push({text:text.trim(),x:box?.[0]??0,y:box?.[1]??i,w:box?.[2],h:box?.[3]})
   })
   if(!rows.length)for(const group of full?.[2]?.[0]||[])for(const part of group?.[0]||[]){
    if(!Array.isArray(part?.[0]))continue
    const text=part[0].map((v:any)=>v[0]+(v[3]||"")).join("").trim()
    if(text)rows.push({text,x:part[1]?.[1]+part[1]?.[2]/2,y:part[1]?.[0]+part[1]?.[3]/2,w:part[1]?.[2],h:part[1]?.[3]})
   }
   if(rows.length)return rows.sort((a,b)=>Math.round(a.y*18)-Math.round(b.y*18)||(right?b.x-a.x:a.x-b.x)).map(({x,y,w,h,text})=>{
     if(w>0&&h>0)regions.push({original:text,box:[y-h/2,x-w/2,y+h/2,x+w/2].map(v=>Math.round(v*1000))})
     return text
    }).join("\n")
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
 const headers={"Accept":"text/html,application/json","Accept-Language":"vi,en;q=0.8"}
 let url=new URL("https://lens.google.com/v3/upload?hl=vi&s=4&re=df&ep=subb&stcs="+Date.now())
 let upload=true
 for(let hop=0;hop<5;hop++){
  const r=await fetch(url.href,{method:upload?"POST":"GET",body:upload?form:undefined,headers,redirect:"manual",signal})
  let location=r.headers.get("location")
  if(!location){
   if(r.status===429)return fail("Google Lens giới hạn lượt quét (429). Hãy thử lại sau.",429)
   if(!r.ok)return fail("Google Lens trả lỗi HTTP "+r.status+".",502)
   const html=await r.text()
   if(/^\s*(?:\)\]\}'|\{)/.test(html)){
    try{const j=JSON.parse(html.trim().replace(/^\)\]\}'\s*/,""));location=j.url||j.redirectUrl}catch{}
   }
   if(!location){
    const regions:any[]=[];const result=readLens(html,req.headers.get("x-order")==="right",regions)
    if(result)return Response.json({result,regions},{headers:{"Cache-Control":"no-store"}})
    if(/<title>[^<]*(?:unusual traffic|before you continue|consent)|<form[^>]+(?:captcha|consent\.google)/i.test(html))return fail("Google cần xác minh trên trình duyệt. Hãy dùng Lens trên điện thoại.",502)
    return fail(html.includes("AF_initDataCallback")?"Không trích được chữ từ kết quả Lens. Có thể ảnh ít chữ hoặc Google đã đổi định dạng.":"Google Lens không trả dữ liệu OCR đọc được.",502)
   }
  }
  const next=new URL(location,url)
  if(next.origin!=="https://lens.google.com"||next.username||next.password)return fail("Google chuyển sang trang khác, không có kết quả OCR. Hãy dùng Lens trên điện thoại.",502)
  upload=upload&&(r.status===307||r.status===308)
  url=next
 }
 return fail("Lens chuyển hướng quá nhiều lần.",502)
}
