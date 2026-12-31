"use client"
import {useEffect,useState,useRef} from "react"
import {BookOpen,Link2,History,X,Sun,Moon,Settings2,BookOpenText,ChevronLeft,ChevronRight,RotateCw} from "lucide-react"
const base="https://tuthienbao.com/forum/showthread.php?t=",first=base+"25177"
type Book={title:string,url:string,images:string[]}
type Entry={title:string,url:string,pos:number}
function Scan({src,mode,index}:{src:string,mode:string,index:number}){
 const [w,set]=useState(0),[failed,fail]=useState(false),[retry,bump]=useState(0)
 const half=w>1&&mode!=="full"
 return <article data-i={index} style={{minHeight:w?0:"65vh"}}>
 {failed?<button onClick={()=>{fail(false);bump(retry+1)}}><RotateCw/> Thử lại ảnh {index+1}</button>:
 <><div className={half?"half "+mode:""}><img key={retry} loading="lazy" referrerPolicy="no-referrer" alt={"Ảnh "+(index+1)} src={src} onError={()=>fail(true)} onLoad={e=>{let i=e.currentTarget;set(i.naturalWidth/i.naturalHeight)}}/></div>
 {half&&<div className={"half "+(mode==="left"?"right":"left")}><img src={src} alt="Nửa sau" referrerPolicy="no-referrer"/></div>}</>}
 </article>
}
export default function Home(){
 const [url,setUrl]=useState(""),[book,show]=useState<Book|null>(null),[past,save]=useState<Entry[]>([]),[busy,wait]=useState(false),[error,msg]=useState(""),[pos,go]=useState(0),[light,theme]=useState(false),[mode,change]=useState("left"),[options,toggle]=useState(false),[hide,focus]=useState(false)
 const start=useRef(0)
 useEffect(()=>{try{const v=JSON.parse(localStorage.latTrang||"[]");if(Array.isArray(v))save(v);theme(localStorage.theme==="light");change(localStorage.readMode||"left")}catch{}},[])
 const [notice,notify]=useState("")
 async function clearReader(){
   if(busy || !window.confirm("Xóa link, lịch sử và vị trí đọc trên thiết bị này? Cài đặt đọc sẽ được giữ lại."))return
   wait(true);notify("");msg("");setUrl("");start.current=0;go(0);save([])
   try{
     localStorage.removeItem("latTrang")
     if("caches" in window){
       for(const name of await window.caches.keys()){
         const cache=await window.caches.open(name)
         for(const request of await cache.keys()){
           const u=new URL(request.url)
           if(u.origin===location.origin && (u.pathname==="/api/book" || u.pathname.startsWith("/tap1/")))
             await cache.delete(request)
         }
       }
     }
     notify("Đã xóa dữ liệu đọc trên thiết bị này.")
   }catch{msg("Không thể xóa hết dữ liệu. Hãy kiểm tra quyền lưu trữ của trang.")}
   finally{wait(false)}
 }
 async function open(input:string){
 notify("")
 msg("");wait(true)
 try{
 const u=new URL(input.trim().replace(/^(www\.)?tuthienbao\.com/i,"https://tuthienbao.com")),key=u.searchParams.has("p")?"p":"t",id=u.searchParams.get(key),page=u.searchParams.get("page")||"1"
 if(!/^(www\.)?tuthienbao\.com$/i.test(u.hostname)||!id||!/^\d{1,10}$/.test(id)||!/^\d{1,4}$/.test(page)||!u.pathname.endsWith("/showthread.php"))throw new TypeError()
 const target=(key==="p"?base.replace("?t=","?p="):base)+id+(page==="1"?"":"&page="+page)
 const data=target===first?{title:"Chạm Mặt Thần Tượng · Tập 1",images:Array.from({length:81},(_,i)=>"/tap1/"+String(i+1).padStart(4,"0")+".jpg")}:await fetch("/api/book?"+target.split("?")[1],{cache:"no-store"}).then(r=>r.json()).catch(()=>({error:"Không kết nối được máy chủ. Hãy thử lại."}))
 if(!data.images?.length)throw Error(data.error||"Bài không có ảnh.")
 start.current=Math.min(past.find(x=>x.url===target)?.pos||0,data.images.length-1)
 go(start.current);setUrl("");show({...data,url:target});focus(false);toggle(false)
 }catch(e){msg(e instanceof TypeError?"Dán link bài TuThienBao dạng showthread.php?t=… hoặc showthread.php?p=…":(e as Error).message)}finally{wait(false)}
 }
 function jump(n:number){const el=document.querySelectorAll('article')[n];if(el){el.scrollIntoView();go(n)}}
 useEffect(()=>{
 if(!book){window.scrollTo(0,0);return}
 jump(start.current)
 let pending=false
 const list=Array.from(document.querySelectorAll("article"))
 function scroll(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;let n=0;while(n<list.length-1&&list[n].getBoundingClientRect().bottom<innerHeight*.36)n++;go(n)})}
 window.addEventListener("scroll",scroll)
 return ()=>window.removeEventListener("scroll",scroll)
 },[book])
 useEffect(()=>{if(book)save(old=>{const v=[{title:book.title,url:book.url,pos},...old.filter(x=>x.url!==book.url)].slice(0,10);try{localStorage.latTrang=JSON.stringify(v)}catch{}return v})},[pos,book])
 const lightBtn=<button aria-label="Đổi sáng tối" onClick={()=>{theme(!light);try{localStorage.theme=light?"dark":"light"}catch{}}}>{light?<Moon/>:<Sun/>}</button>
 return <main className={light?"day":""}>
 {!book?<div className="home"><header><b><BookOpen/> Lật Trang</b>{lightBtn}</header>
 <div className="hero"><section><small>TRÌNH ĐỌC TUTHIENBAO</small><h1>Đọc truyện<br/>từng <em>trang đơn.</em></h1>
 <p>Dán link truyện để tự tách trang đôi. Cuộn xuống để đọc ngay trên điện thoại.</p>
 <form onSubmit={e=>{e.preventDefault();open(url)}}><label><Link2/><input aria-label="Link truyện" placeholder="Dán link TuThienBao" autoComplete="off" onFocus={e=>e.target.select()} value={url} disabled={busy} onChange={e=>{notify("");msg("");setUrl(e.target.value)}}/>{url&&<button type="button" aria-label="Xóa link" disabled={busy} onClick={()=>{setUrl("");msg("")}}><X/></button>}</label>
 <button className="cta" disabled={busy||!url.trim()}><BookOpenText/>{busy?"Đang mở…":past.some(x=>x.url===url)?"Đọc tiếp":"Đọc ngay"}</button></form>
 <button type="button" style={{margin:"6px auto 0",fontSize:14}} disabled={busy} onClick={clearReader}><RotateCw size={16}/>Xóa cache và lịch sử</button>
 {notice&&<p role="status">{notice}</p>}
 {error&&<p role="alert">{error}</p>}</section>
 <button className="art" aria-label="Đọc Chạm Mặt Thần Tượng tập 1" disabled={busy} onClick={()=>open(first)}><span className="sheet"/><img src="/tap1/0001.jpg" alt="Chạm Mặt Thần Tượng"/><strong>Tập 1</strong></button></div>
 {!!past.length&&<aside><b><History/> Đọc gần đây</b>{past.map(x=><button disabled={busy} key={x.url} onClick={()=>open(x.url)}>{x.title}<span>Ảnh {x.pos+1}</span></button>)}</aside>}</div>:
 <div className="reader">
 {!hide&&<><header><button aria-label="Quay lại" onClick={()=>show(null)}><ChevronLeft/></button><b>{book.title}</b>{lightBtn}<button aria-label="Cách đọc" onClick={()=>toggle(!options)}><Settings2/></button></header>
 {options&&<nav>{["Trái trước","Phải trước","Nguyên ảnh"].map((v,i)=>{let m=["left","right","full"][i];return <button key={m} className={m===mode?"cta":""} onClick={()=>{change(m);toggle(false);requestAnimationFrame(()=>jump(pos));try{localStorage.readMode=m}catch{}}}>{v}</button>})}</nav>}
 <footer><button disabled={!pos} aria-label="Ảnh trước" onClick={()=>jump(pos-1)}><ChevronLeft/></button><input aria-label="Đến ảnh" type="range" min="0" max={book.images.length-1} value={pos} onChange={e=>jump(+e.target.value)}/>Ảnh {pos+1}/{book.images.length}<button disabled={pos===book.images.length-1} aria-label="Ảnh sau" onClick={()=>jump(pos+1)}><ChevronRight/></button></footer></>}
 <div onClick={e=>{if(!(e.target as Element).closest("button"))focus(!hide)}}>{book.images.map((s,i)=><Scan key={s} src={s} index={i} mode={mode}/>)}</div><button className="cta" onClick={()=>show(null)}>Chọn truyện khác</button></div>}
 </main>
}
