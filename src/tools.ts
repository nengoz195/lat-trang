import {get,set,del,createStore,clear} from 'idb-keyval'
import {unzip} from 'fflate'
const db=createStore('lat-books','data')
export const load=(id:string)=>get(id,db)
export const store=(id:string,value:any)=>set(id,value,db)
export const remove=(id:string)=>del(id,db)
export const reset=()=>clear(db)
export async function getImage(src:string){
 let res
 try{res=await fetch(src,{referrerPolicy:"no-referrer",signal:AbortSignal.timeout(16000)})}catch{}
 if(!res?.ok&&src.startsWith("https://"))res=await fetch("/api/image?src="+encodeURIComponent(src))
 if(!res?.ok||!res.headers.get("content-type")?.startsWith("image/"))throw Error("Nguồn không cho đọc dữ liệu ảnh. Hãy thử dùng ZIP/CBZ.")
 return res.blob()
}
export async function archive(file:File){
 if(file.size>200*1024**2)throw Error("Hãy chia tệp thành các phần dưới 200 MB.")
 const bytes=new Uint8Array(await file.arrayBuffer())
 let size=0,count=0,over=false
 return new Promise<{name:string,blobs:Blob[]}[]>((resolve,reject)=>{
  unzip(bytes,{filter:f=>{
   if(/(^|\/)(__MACOSX|\.)/i.test(f.name)||! /\.(jpe?g|webp|avif|png|gif|bmp)$/i.test(f.name))return false
   size+=f.originalSize
   if(++count>2000||size>300*1024**2||f.originalSize>30*1024**2){over=true;return false}
   return true
  }},(err,files)=>{
   if(err||over||!count)return reject(Error(over?"Tệp giải nén quá lớn. Hãy chia nhỏ theo chương.":"Không tìm thấy ảnh hoặc tệp nén bị lỗi, có mật khẩu."))
   const groups=new Map<string,Blob[]>()
   for(const path of Object.keys(files).sort((a,b)=>a.localeCompare(b,'vi',{numeric:true}))){
    const name=path.slice(0,path.lastIndexOf('/')+1).replace(/\/$/,'')||file.name
    const ext=path.split('.').pop()!.toLowerCase()
    if(!groups.has(name))groups.set(name,[])
    groups.get(name)!.push(new Blob([files[path]],{type:'image/'+(ext==='jpg'?'jpeg':ext)}))
   }
   resolve([...groups].map(([name,blobs])=>({name,blobs})))
  })
 })
}
