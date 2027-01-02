type Item={md5Checksum?:string,id:string,name:string,mimeType:string,resourceKey?:string}
const folderType="application/vnd.google-apps.folder"
const valid=(s:string)=>/^[\w-]{8,160}$/.test(s)
const error=(message:string)=>Response.json({error:message},{status:422})
const clean=(s:string)=>s.replace(/<[^>]*>/g,"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim()
const imageName=/\.(jpe?g|png|webp|avif|gif|bmp)$/i
function parsePublic(html:string){
 const items:Item[]=[]
 for(const m of html.matchAll(/<a\b[^>]*?href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
   let url:URL
   try{url=new URL(clean(m[1]),"https://drive.google.com")}catch{continue}
   if(url.hostname!=="drive.google.com")continue
   const folder=url.pathname.includes("/folders/")
   const id=url.pathname.match(/\/(?:folders|file\/d)\/([\w-]+)/)?.[1]||url.searchParams.get("id")
   if(!id)continue
   const name=clean(m[2].match(/class="[^"]*flip-entry-title[^"]*"[^>]*>([^<]+)/)?.[1]||m[2])
   if(!name)continue
   items.push({id,name,mimeType:folder?folderType:imageName.test(name)?"image/unknown":"",resourceKey:url.searchParams.get("resourcekey")||""})
 }
 return items
}
export async function drive(request:Request,key?:string){
 const query=new URL(request.url).searchParams
 const id=query.get("id")||"",rk=query.get("resourcekey")||""
 if(!valid(id)||(rk&&!valid(rk)))return error("Link thư mục Drive chưa đúng.")
 const signal=AbortSignal.timeout(25000)
 const headers:Record<string,string>={}
 if(key)headers["X-Goog-Api-Key"]=key
 if(rk)headers["X-Goog-Drive-Resource-Keys"]=id+"/"+rk
 const api="https://www.googleapis.com/drive/v3/files"
 const extra=rk?"&resourcekey="+rk:""
 let title="Google Drive · "+id.slice(-6)
 let entries:Item[]=[]
 try{
   if(key){
     const meta=await fetch(api+"/"+id+"?fields=name",{headers,signal,redirect:"error"})
     if(meta.ok)title=(await meta.json() as {name:string}).name||title
     let token=""
     for(let page=0;page<25;page++){
       const params=new URLSearchParams({q:"'"+id+"' in parents and trashed = false",fields:"nextPageToken,files(id,name,mimeType,resourceKey,md5Checksum)",pageSize:"100",supportsAllDrives:"true",includeItemsFromAllDrives:"true"})
       if(token)params.set("pageToken",token)
       const res=await fetch(api+"?"+params,{headers,signal,redirect:"error"})
       if(!res.ok)return error("Drive không trả về danh sách. Kiểm tra quyền xem, API key và hạn mức Google Drive API.")
       const data=await res.json() as {files:Item[],nextPageToken?:string}
       entries.push(...data.files)
       token=data.nextPageToken||""
       if(!token)break
     }
     if(token)return error("Thư mục quá lớn. Hãy chia thành các thư mục chương nhỏ hơn.")
   }else{
     const res=await fetch("https://drive.google.com/embeddedfolderview?id="+id+extra,{signal,redirect:"manual"})
     if(!res.ok)return error("Không mở được thư mục. Kiểm tra quyền xem bằng liên kết hoặc cấu hình DRIVE_API_KEY.")
     const html=await res.text()
     entries=parsePublic(html)
     title=clean(html.match(/<title>([^<]*)<\/title>/i)?.[1]||"").replace(/ - Google Drive$/,"")||title
     if(!entries.length)return error("Không thấy tệp công khai. Kiểm tra quyền xem hoặc thêm DRIVE_API_KEY vào Worker.")
   }
   const images:string[]=[],links:{name:string,url:string}[]=[]
   const seen=new Set<string>(), content=new Set<string>()
   const sort=new Intl.Collator("vi",{numeric:true,sensitivity:"base"})
   for(const f of entries.sort((a,b)=>sort.compare(a.name,b.name))){
     if(!valid(f.id)||seen.has(f.id))continue
     seen.add(f.id)
     const resource=f.resourceKey&&valid(f.resourceKey)?"resourcekey="+f.resourceKey:""
     const folder=f.mimeType===folderType
     if(folder||f.mimeType==="application/pdf"||/\.pdf$/i.test(f.name)){
       links.push({name:f.name,url:"https://drive.google.com/"+(folder?"drive/folders/"+f.id:"file/d/"+f.id+"/view")+(resource?"?"+resource:"")})
     }else if(/^image\/(jpeg|png|webp|gif|avif|bmp|unknown)$/i.test(f.mimeType)){
       if(f.md5Checksum){
         if(content.has(f.md5Checksum))continue
         content.add(f.md5Checksum)
       }
       images.push("https://drive.google.com/thumbnail?id="+f.id+"&sz=w3000"+(resource?"&"+resource:""))
     }
   }
   if(!images.length&&!links.length)return error("Thư mục không có ảnh, PDF hoặc thư mục chương có thể đọc.")
   return Response.json({title,images,links},{headers:{"Cache-Control":"private, no-store"}})
 }catch{return error("Không kết nối được Google Drive. Hãy thử lại hoặc mở thư mục nhỏ hơn.")}
}
