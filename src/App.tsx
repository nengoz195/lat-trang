"use client"
import {useEffect,useState,useRef} from "react"
import {Editor,type Layer} from "./Bubbles"
import AI,{KeyInput,clearKey} from "./AI"
import {load,store,remove,reset,archive,getImage} from "./tools"
type Chapter={name:string,url:string}
if("serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js").catch(()=>{})
import {BookOpen,Link2,History,X,Sun,Moon,Settings2,BookOpenText,ChevronLeft,ChevronRight,RotateCw} from "lucide-react"
const base="https://tuthienbao.com/forum/showthread.php?t="
type Book={offline?:boolean,cover?:string,preview?:string,title:string,url:string,images:string[]}
type Entry={title:string,url:string,pos:number,cover?:string,total?:number,offline?:boolean}
function Scan({src,mode,index,ink}:{ink?:string,src:string,mode:string,index:number}){
 const [w,set]=useState(0),[failed,fail]=useState(false),[retry,bump]=useState(0)
 const half=w>1&&mode!=="full"
 return <article data-i={index} style={{minHeight:w?0:"65vh"}}>
 {failed?<button onClick={()=>{fail(false);bump(retry+1)}}><RotateCw/> Thử lại ảnh {index+1}</button>:
 <><div className={"pageLayer "+(half?"half "+mode:"")}><img key={retry} loading="lazy" referrerPolicy="no-referrer" alt={"Ảnh "+(index+1)} src={src} onError={()=>fail(true)} onLoad={e=>{let i=e.currentTarget;set(i.naturalWidth/i.naturalHeight)}}/>{ink&&<img className="ink" alt="" src={ink}/>}</div>
 {half&&<div className={"pageLayer half "+(mode==="left"?"right":"left")}><img src={src} alt="Nửa sau" referrerPolicy="no-referrer"/>{ink&&<img className="ink" alt="" src={ink}/>}</div>}</>}
 </article>
}
export default function Home(){
 const [url,setUrl]=useState(""),[book,show]=useState<Book|null>(null),[past,save]=useState<Entry[]>([]),[busy,wait]=useState(false),[error,msg]=useState(""),[pos,go]=useState(0),[light,theme]=useState(false),[mode,change]=useState("left"),[options,toggle]=useState(false),[hide,focus]=useState(false)
 const [chapters,listChapters]=useState<{url:string,name:string}[]>([])
 const start=useRef(0)
 const [keys,setKeys]=useState(false)
 const [ai,setAI]=useState<number|null>(null),[status,report]=useState(""),[downloading,down]=useState(false)
 const [layers,renderLayers]=useState<Record<number,Layer>>({})
 const [original,seeOriginal]=useState(false)
 const [editing,edit]=useState<number|null>(null)
 const live=useRef(new Map<number,string>())
 useEffect(()=>{
   renderLayers({});edit(null);seeOriginal(false)
   return ()=>{live.current.forEach(url=>URL.revokeObjectURL(url));live.current.clear()}
 },[book])
 useEffect(()=>{
   if(ai===null&&editing===null)return
   const old=document.body.style.overflow
   document.body.style.overflow="hidden"
   return ()=>{document.body.style.overflow=old}
 },[ai,editing])
 function applyLayer(num:number,layer:Layer){
  const last=live.current.get(num)
  if(last)URL.revokeObjectURL(last)
  live.current.set(num,layer.image)
  renderLayers(old=>({...old,[num]:layer}));setAI(null);seeOriginal(false);edit(null);focus(false)
  
 }
 const [auto,setAuto]=useState(true)
 const end=useRef<HTMLDivElement>(null)
 const index=chapters.findIndex(c=>c.url===book?.url)
 const next=index>=0?chapters[index+1]:undefined
 const previous=index>0?chapters[index-1]:undefined
 const locked=busy||downloading
 useEffect(()=>{
   if(!book)return
   const urls=book.images.filter(s=>s.startsWith("blob:"))
   return ()=>urls.forEach(s=>URL.revokeObjectURL(s))
 },[book])
 useEffect(()=>{
  if(!book||book.preview)return
  const ahead=book.images.slice(pos+1,pos+4).map(src=>{const img=new Image();img.referrerPolicy="no-referrer";img.src=src;return img})
  return ()=>{ahead.length=0}
 },[pos,book])
 useEffect(()=>{
   if(!auto||!next||!end.current||locked||ai!==null||editing!==null||status||book?.preview)return
   let touched=false
   const check=()=>{
    if(touched||document.querySelector("article button")||!end.current||window.scrollY<10||end.current.getBoundingClientRect().top>innerHeight-35)return
    touched=true;open(next.url,chapters,true)
   }
   window.addEventListener('scroll',check)
   return ()=>window.removeEventListener('scroll',check)
 },[book,next,auto,locked,ai,editing,status])
 function leave(){setAI(null);report("");show(null)}
 async function importZip(file:File){
  msg("");wait(true);notify("Đang mở tệp…")
  const list:Chapter[]=[]
  try{
   const groups=await archive(file)
   const uid=crypto.randomUUID()
   for(const [i,g] of groups.entries()){
     const url="local:"+uid+"/"+i
     list.push({url,name:g.name})
     await store(url,{title:g.name,blobs:g.blobs})
   }
   listChapters(list)
   await open(list[0].url,list)
  }catch(e){for(const c of list)await remove(c.url);msg((e as Error).message);notify("")}finally{wait(false)}
 }
 async function download(){
  if(!book)return
  down(true)
  try{
   const blobs:Blob[]=[]
   let size=0
   for(const [i,src] of book.images.entries()){
    report("Đang lưu "+(i+1)+"/"+book.images.length)
    const b=await getImage(src)
    size+=b.size
    if(size>300*1024**2)throw Error("Chương vượt 300 MB.")
    blobs.push(b)
   }
   await store(book.url,{title:book.title,blobs})
   save(old=>old.map(e=>e.url===book.url?{...e,offline:true}:e))
   report("Đã lưu chương trên thiết bị.")
  }catch(e){report((e as Error).message)}finally{down(false);setTimeout(()=>report(""),4500)}
 }
 async function walk(data:any,parent:string){
  const result:Chapter[]=[],seen=new Set<string>()
  async function visit(node:any,prefix:string,url:string){
   if(seen.has(url))return
   if(seen.size>=250)throw Error("Quá 250 thư mục. Hãy chọn một tập nhỏ hơn.")
   seen.add(url)
   if(node.images?.length)result.push({url,name:prefix||node.title})
   for(const c of node.links||[]){
    const name=prefix?prefix+" / "+c.name:c.name
    if(c.url.includes("/file/")){result.push({name,url:c.url});continue}
    notify("Đang quét · "+name)
    const u=new URL(c.url)
    const res=await fetch("/api/drive?id="+u.pathname.split("/").pop()+"&resourcekey="+(u.searchParams.get("resourcekey")||""),{cache:"no-store"})
    const sub=await res.json()
    if(sub.error){result.push({url:c.url,name:name+" (thử lại)"});continue}
    await visit(sub,name,c.url)
   }
  }
  await visit(data,"",parent)
  return result
 }
 useEffect(()=>{try{const v=JSON.parse(localStorage.latTrang||"[]");if(Array.isArray(v))save(v);theme(localStorage.theme==="light");change(localStorage.readMode||"left")}catch{}},[])
 const [notice,notify]=useState("")
 async function clearReader(){
   if(busy || !window.confirm("Xóa toàn bộ thư viện, ZIP, chương ngoại tuyến và vị trí đọc trên thiết bị này? Cài đặt đọc sẽ được giữ lại."))return
   clearKey();wait(true);notify("");msg("");setUrl("");start.current=0;go(0);save([]);listChapters([])
   try{
     localStorage.removeItem("latTrang");await reset()
     if("caches" in window){
       for(const name of await window.caches.keys()){
         const cache=await window.caches.open(name)
         for(const request of await cache.keys()){
           const u=new URL(request.url)
           if(u.origin===location.origin && (u.pathname==="/api/drive" || u.pathname==="/api/book" || u.pathname.startsWith("/tap1/")))
             await cache.delete(request)
         }
       }
     }
     notify("Đã xóa dữ liệu đọc trên thiết bị này.")
   }catch{msg("Không thể xóa hết dữ liệu. Hãy kiểm tra quyền lưu trữ của trang.")}
   finally{wait(false)}
 }
 async function open(input:string,queue?:Chapter[],advance=false){
 notify("")
 msg("");wait(true)
 try{
 let target:string,data
 report("")
 let sequence=queue||await load("queue:"+input)||[]
 const local=await load(input)
 if(local){
   target=input
   data={title:local.title,images:local.blobs.map((b:Blob)=>URL.createObjectURL(b)),offline:true}
 }else{
 const link=new URL(input.trim().replace(/^drive\.google\.com\//i,"https://drive.google.com/").replace(/^(www\.)?tuthienbao\.com/i,"https://tuthienbao.com"))
 if(link.hostname==="drive.google.com"){
   const folder=link.pathname.match(/\/folders\/([\w-]+)/)?.[1]
   const file=link.pathname.match(/\/file\/(?:u\/\d+\/)?d\/([\w-]+)/)?.[1]
   const id=folder||file||link.searchParams.get("id")||""
   const rk=link.searchParams.get("resourcekey")||""
   if(!/^[\w-]{8,160}$/.test(id)||(rk&&!/^[\w-]{8,160}$/.test(rk)))throw Error("Hãy sao chép đường liên kết chia sẻ của thư mục hoặc tệp Drive.")
   const suffix=rk?"?resourcekey="+rk:""
   if(file||(!folder&&link.pathname!=="/folderview")){
     const root="https://drive.google.com/file/d/"+id
     target=root+"/view"+suffix
     data={preview:root+"/preview"+suffix,title:chapters.find(c=>c.url===target)?.name||past.find(c=>c.url===target)?.title||"Tệp Drive · "+id.slice(-6),images:[]}
   }else{
     target="https://drive.google.com/drive/folders/"+id+suffix
     data=await fetch("/api/drive?id="+id+(rk?"&resourcekey="+rk:""),{cache:"no-store"}).then(r=>r.json()).catch(()=>{throw Error("Không kết nối được Worker của Lật Trang.")})
     if(data.error)throw Error(data.error)
     if(data.links?.length){
       sequence=await walk(data,target)
       listChapters(sequence)
       if(!data.images.length){if(book)leave();setUrl(target);notify(data.title+" · Chọn chương bên dưới");return}
     }
   }
 }else{
 const u=new URL(input.trim().replace(/^(www\.)?tuthienbao\.com/i,"https://tuthienbao.com")),key=u.searchParams.has("p")?"p":"t",id=u.searchParams.get(key),page=u.searchParams.get("page")||"1"
 if(!/^(www\.)?tuthienbao\.com$/i.test(u.hostname)||!id||!/^\d{1,10}$/.test(id)||!/^\d{1,4}$/.test(page)||!u.pathname.endsWith("/showthread.php"))throw new TypeError()
 target=(key==="p"?base.replace("?t=","?p="):base)+id+(page==="1"?"":"&page="+page)
 data=await fetch("/api/book?"+target.split("?")[1],{cache:"no-store"}).then(r=>r.json()).catch(()=>({error:"Không kết nối được máy chủ. Hãy thử lại."}))
 }
 }
 if(!data.preview&&!data.images?.length)throw Error(data.error||"Bài không có ảnh.")
 if(!sequence.length&&chapters.some(c=>c.url===target))sequence=chapters
 if(sequence.length){listChapters(sequence);await store("queue:"+target,sequence)}
 else listChapters([])
 const label=sequence.find((c:Chapter)=>c.url===target)?.name
 if(label)data.title=label
 start.current=data.preview||advance?0:Math.min(past.find(x=>x.url===target)?.pos||0,data.images.length-1)
 if(data.offline){
  const image=await createImageBitmap(local.blobs[0]).catch(()=>null)
  if(image){const cv=document.createElement("canvas");cv.width=120;cv.height=168;cv.getContext("2d")!.drawImage(image,0,0,120,168);data.cover=cv.toDataURL("image/jpeg",.6);image.close()}
 }else data.cover=data.images[0]
 go(start.current);setUrl("");show({...data,url:target});focus(false);toggle(false)
 }catch(e){const reason=e instanceof TypeError?"Không mở được nguồn. Kiểm tra link hoặc kết nối mạng.":(e as Error).message
 if(book){report(reason);setAuto(false)}else msg(reason)}finally{wait(false)}
 }
 function jump(n:number){const el=document.querySelectorAll('article')[n];if(el){el.scrollIntoView();go(n)}}
 useEffect(()=>{
 if(!book||book.preview){window.scrollTo(0,0);return}
 jump(start.current)
 let pending=false
 const list=Array.from(document.querySelectorAll("article"))
 function scroll(){if(pending)return;pending=true;requestAnimationFrame(()=>{if(!document.contains(list[0]))return;pending=false;let n=0;while(n<list.length-1&&list[n].getBoundingClientRect().bottom<innerHeight*.36)n++;go(n)})}
 window.addEventListener("scroll",scroll)
 return ()=>{pending=true;window.removeEventListener("scroll",scroll)}
 },[book])
 useEffect(()=>{if(book)save(old=>[{title:book.title,url:book.url,pos,cover:book.cover,total:book.images.length,offline:book.offline||old.find(e=>e.url===book.url)?.offline},...old.filter(e=>e.url!==book.url)])},[pos,book])
 useEffect(()=>{if(past.length)try{localStorage.latTrang=JSON.stringify(past)}catch{msg("Bộ nhớ lịch sử đã đầy.")}},[past])
 const lightBtn=<button aria-label="Đổi sáng tối" onClick={()=>{theme(!light);try{localStorage.theme=light?"dark":"light"}catch{}}}>{light?<Moon/>:<Sun/>}</button>
 return <main className={light?"day":""}>
 {!book?<div className="home"><header><b><BookOpen/> Lật Trang</b><div className="row"><button className="ai" onClick={()=>setKeys(true)}>API key</button>{lightBtn}</div></header>
 {keys&&<div className="shade"><div className="panel" role="dialog" aria-label="Cài đặt Gemini"><KeyInput/><button className="cta" style={{marginTop:16,width:"100%"}} onClick={()=>setKeys(false)}>Xong</button></div></div>}
 <div className="hero"><section><small>TUTHIENBAO · DRIVE · ZIP / CBZ</small><h1>Đọc truyện<br/>từng <em>trang đơn.</em></h1>
 <p>Dán link TuThienBao hoặc Google Drive. Với Drive, chọn thư mục ảnh, thư mục chương hoặc tệp PDF được chia sẻ bằng liên kết.</p>
 <form onSubmit={e=>{e.preventDefault();open(url)}}><label><Link2/><input aria-label="Link truyện" placeholder="Dán link Drive hoặc TuThienBao" autoComplete="off" onFocus={e=>e.target.select()} value={url} disabled={busy} onChange={e=>{notify("");msg("");listChapters([]);setUrl(e.target.value)}}/>{url&&<button type="button" aria-label="Xóa link" disabled={busy} onClick={()=>{setUrl("");msg("")}}><X/></button>}</label>
 <button className="cta" disabled={busy||!url.trim()}><BookOpenText/>{busy?"Đang mở…":past.some(x=>x.url===url)?"Đọc tiếp":"Đọc ngay"}</button></form>
 <label className="file">Mở ZIP / CBZ<input type="file" disabled={busy} accept=".zip,.cbz" onChange={e=>{let f=e.target.files?.[0];if(f)importZip(f);e.target.value=""}}/></label> <button type="button" style={{margin:"6px auto 0",fontSize:14}} disabled={busy} onClick={clearReader}><RotateCw size={16}/>Xóa cache và lịch sử</button>
 {notice&&<p role="status">{notice}</p>}
 {error&&<p role="alert">{error}</p>}</section>
 </div>
 {!!chapters.length&&<aside><b><BookOpen/> Chọn chương ({chapters.length})</b>{chapters.map(c=><button key={c.url} disabled={busy} onClick={()=>open(c.url,chapters)}>{c.name}<ChevronRight/></button>)}<button onClick={()=>listChapters([])}>Đóng danh sách</button></aside>}
 {!!past.length&&<aside><b><History/> Thư viện của bạn</b><div className="shelf">{past.map(x=><button disabled={busy} key={x.url} onClick={()=>open(x.url)}>
 {x.cover&&!x.cover.startsWith("/tap1/")?<img src={x.cover} loading="lazy" referrerPolicy="no-referrer" alt=""/>:<BookOpen/>}
 <strong>{x.title}</strong><span>{x.offline?"Đã lưu · ":""}{x.total?"Ảnh "+(x.pos+1)+"/"+x.total:"Mở lại"}</span>
 {!!x.total&&<progress max={x.total} value={x.pos+1}/>}</button>)}</div></aside>}</div>:
 book.preview?<div className="reader"><header><button aria-label="Quay lại" onClick={()=>show(null)}><ChevronLeft/></button><b>{book.title}</b><a style={{color:"inherit",whiteSpace:"nowrap"}} href={book.url} target="_blank" rel="noreferrer">Mở Drive</a></header><iframe title="Xem tệp Drive" style={{position:"fixed",inset:"56px 0 0",width:"100%",height:"calc(100dvh - 56px)",border:0}} src={book.preview} allowFullScreen/></div>:
 <div className="reader">
 {ai!==null&&<AI apply={(layer,manual)=>{applyLayer(ai,layer);if(manual)edit(ai)}} src={book.images[ai]} n={ai+1} mode={mode} close={()=>setAI(null)}/>}
 {editing!==null&&layers[editing]&&<Editor src={book.images[editing]} items={layers[editing].items} apply={l=>applyLayer(editing,l)} close={()=>edit(null)}/>}
 {!hide&&layers[pos]&&<div className="bubbleTools"><button onClick={()=>seeOriginal(!original)}>{original?"Bản dịch":"Ảnh gốc"}</button><button onClick={()=>edit(pos)}>Sửa thoại</button></div>}
 {(status||busy)&&<div className="toast" onClick={()=>!locked&&report("")}>{status||"Đang mở chương…"}</div>}
 {!hide&&<><header><button aria-label="Quay lại" disabled={locked} onClick={leave}><ChevronLeft/></button><b>{book.title}</b><button className="ai" disabled={locked} onClick={()=>setAI(pos)}>Dịch AI</button>{lightBtn}<button aria-label="Cách đọc" onClick={()=>toggle(!options)}><Settings2/></button></header>
 {options&&<nav>{["Trái trước","Phải trước","Nguyên ảnh"].map((v,i)=>{let m=["left","right","full"][i];return <button key={m} className={m===mode?"cta":""} onClick={()=>{change(m);toggle(false);requestAnimationFrame(()=>jump(pos));try{localStorage.readMode=m}catch{}}}>{v}</button>})}<button disabled={locked||past.find(x=>x.url===book.url)?.offline} onClick={download}>{past.find(x=>x.url===book.url)?.offline?"Đã lưu":"Lưu ngoại tuyến"}</button>
 <button onClick={()=>setAuto(!auto)}>Tự chuyển · {auto?"Bật":"Tắt"}</button></nav>}
 <footer><button disabled={!pos} aria-label="Ảnh trước" onClick={()=>jump(pos-1)}><ChevronLeft/></button><input aria-label="Đến ảnh" type="range" min="0" max={book.images.length-1} value={pos} onChange={e=>jump(+e.target.value)}/>Ảnh {pos+1}/{book.images.length}<button disabled={pos===book.images.length-1} aria-label="Ảnh sau" onClick={()=>jump(pos+1)}><ChevronRight/></button></footer></>}
 <div onClick={e=>{if(!(e.target as Element).closest("button"))focus(!hide)}}>{book.images.map((s,i)=><Scan ink={original?undefined:layers[i]?.image} key={book.url+s} src={s} index={i} mode={layers[i]?.items.some(v=>v.box[1]<500&&v.box[3]>500&&v.text.trim())?"full":mode}/>)}</div><div ref={end} className="row">
 {previous&&<button disabled={locked} onClick={()=>open(previous.url,chapters,true)}>Chương trước</button>}
 {next&&<button className="cta" disabled={locked} onClick={()=>open(next.url,chapters,true)}>Chương sau</button>}</div>
 <button disabled={locked} onClick={leave}>Chọn truyện khác</button></div>}
 </main>
}