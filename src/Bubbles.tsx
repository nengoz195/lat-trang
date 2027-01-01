import {useEffect,useRef,useState} from "react"
import {prepareImage} from "./tools"

export type Bubble={box:number[],text:string,original:string,scale?:number}
export type Layer={items:Bubble[],image:string}
const bound=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))
export function normalize(box:any){
 if(!Array.isArray(box)||box.length!==4||!box.every(Number.isFinite))return null
 const [t,l,b,r]=box.map(n=>bound(Math.round(n),0,1000))
 if(b-t<3||r-l<3||(b-t)*(r-l)>700000)return null
 return [t,l,b,r]
}
function paint(canvas:HTMLCanvasElement,items:Bubble[],original:HTMLCanvasElement){
 const w=canvas.width=original.width,h=canvas.height=original.height
 const ctx=canvas.getContext("2d")!,base=original.getContext("2d")!
 ctx.textAlign="center";ctx.textBaseline="middle"
 for(const item of items){
  if(!item.text.trim())continue
  const [t,l,b,r]=item.box
  const pad=Math.max(3,Math.round(Math.min(w,h)*.004))
  const x=Math.max(0,Math.floor(l*w/1000)-pad),y=Math.max(0,Math.floor(t*h/1000)-pad)
  const width=Math.min(w-x,Math.ceil(r*w/1000)+pad-x),height=Math.min(h-y,Math.ceil(b*h/1000)+pad-y)
  const pixels=base.getImageData(x,y,width,height).data
  const bins=new Map<number,number[]>()
  let peak=[0,255,255,255]
  for(let i=0;i<pixels.length;i+=4*Math.max(1,Math.floor(width*height/6000))){
   const [red,green,blue]=[pixels[i],pixels[i+1],pixels[i+2]]
   const k=(red>>4)*256+(green>>4)*16+(blue>>4)
   const bucket=bins.get(k)||[0,0,0,0]
   bucket[0]++;bucket[1]+=red;bucket[2]+=green;bucket[3]+=blue;bins.set(k,bucket)
   if(bucket[0]>peak[0])peak=bucket
  }
  const [R,G,B]=peak.slice(1).map(v=>Math.round(v/peak[0]))
  ctx.save()
  ctx.beginPath();ctx.roundRect(x,y,width,height,Math.min(pad*2,height*.12,width*.12));ctx.clip()
  ctx.fillStyle="rgb("+[R,G,B].join(",")+")";ctx.fillRect(x,y,width,height)
  ctx.fillStyle=R*.3+G*.59+B*.11>146?"#18171b":"#fff"
  const font=(n:number)=>ctx.font="bold "+n+"px Arial, sans-serif"
  function wrap(size:number){
   font(size)
   const lines:string[]=[]
   for(const para of item.text.trim().split("\n")){
    let line=""
    for(const word of para.trim().split(/\s+/)){
     const next=line?line+" "+word:word
     if(line&&ctx.measureText(next).width>width*.94){lines.push(line);line=""}
     line=line?line+" "+word:word
    }
    if(line)lines.push(line)
   }
   return lines
  }
  let size=Math.max(1,Math.floor(Math.min(height*.85,w*.055)*(item.scale||1)))
  let lines=wrap(size)
  while(size>1&&(lines.length*size*1.17>height*.97||lines.some(a=>ctx.measureText(a).width>width*.95))){
   lines=wrap(--size)
  }
  lines.forEach((line,i)=>ctx.fillText(line,x+width/2,y+height/2+(i-(lines.length-1)/2)*size*1.17,width*.95))
  ctx.restore()
 }
}
export async function compose(src:string,items:Bubble[]):Promise<Layer>{
 const {canvas}=await prepareImage(src)
 const layer=document.createElement("canvas")
 paint(layer,items,canvas)
 const blob=await new Promise<Blob>((ok,no)=>layer.toBlob(b=>b?ok(b):no(Error("Không tạo được lớp chữ.")),"image/png"))
 return {items,image:URL.createObjectURL(blob)}
}
export function Editor({src,items,apply,close}:{src:string,items:Bubble[],apply:(l:Layer)=>void,close:()=>void}){
 const [all,update]=useState(items),[i,select]=useState(0),[err,error]=useState("")
 const [base,setBase]=useState<HTMLCanvasElement|null>(null)
 const layer=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{prepareImage(src).then(x=>setBase(x.canvas)).catch(e=>error(e.message))},[src])
 useEffect(()=>{if(base&&layer.current)paint(layer.current,all,base)},[base,all])
 const cur=all[i]
 const edit=(fields:Partial<Bubble>)=>update(all.map((item,j)=>j===i?{...item,...fields}:item))
 const [t,l,b,r]=cur.box
 const wide=r-l,high=b-t
 return <div className="shade"><div className="panel edits" role="dialog" aria-label="Sửa bóng thoại">
 <div className="row"><button onClick={close}>Hủy</button><strong>Thoại {i+1}/{all.length}</strong>
 <button className="cta" disabled={!base} onClick={async()=>{try{apply(await compose(src,all))}catch(e){error((e as Error).message)}}}>Áp dụng</button></div>
 <div className="sample"><img src={src} alt="Ảnh gốc" referrerPolicy="no-referrer"/><canvas ref={layer}/>
 {all.map(({box:[top,left,bottom,right]},j)=><button key={j} aria-label={"Chọn thoại "+(j+1)} onClick={()=>select(j)} style={{top:top/10+"%",left:left/10+"%",width:(right-left)/10+"%",height:(bottom-top)/10+"%",borderColor:j===i?"#ad61ff":"#7777"}}/>)}</div>
 <div className="row"><button disabled={!i} onClick={()=>select(i-1)}>‹ Trước</button><button onClick={()=>{update([...all,{text:"",original:"",box:[400,350,550,650]}]);select(all.length)}}>+ Thêm vùng</button><button disabled={i===all.length-1} onClick={()=>select(i+1)}>Sau ›</button></div>
 <p>{cur.original}</p><textarea aria-label="Sửa lời dịch" value={cur.text} onChange={e=>edit({text:e.target.value})}/>
 {[["Ngang",l,0,1000-wide,(v:number)=>[t,v,b,v+wide]],["Dọc",t,0,1000-high,(v:number)=>[v,l,v+high,r]],["Rộng",wide,3,1000-l,(v:number)=>[t,l,b,l+v]],["Cao",high,3,1000-t,(v:number)=>[t,l,t+v,r]]].map(([label,value,min,max,get]:any)=><label key={label}>{label}<input type="range" min={min} max={max} value={value} onChange={e=>edit({box:get(+e.target.value)})}/></label>)}
 <button onClick={()=>edit({text:""})}>Giữ chữ gốc ở vùng này</button><div role="alert">{err}</div>
 </div></div>
}
