const fail=(error:string,status=400)=>Response.json({error},{status})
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

