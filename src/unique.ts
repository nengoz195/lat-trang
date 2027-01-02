// Keep the first working address intact, including its access parameters.
export function sourceKey(src:string){
 if(!/^https?:/i.test(src))return src
 try{
  const u=new URL(src)
  u.hash=""
  if(u.hostname==="drive.google.com"){
   const id=u.pathname.match(/\/(?:folders|file\/(?:u\/\d+\/)?d)\/([\w-]+)/)?.[1]||u.searchParams.get("id")
   if(id)return "drive:"+id
  }
  if(/^(?:\d+\.bp\.blogspot\.com|blogger\.googleusercontent\.com)$/.test(u.hostname)){
   return "blogger:"+u.pathname.replace(/\/(?:s\d+|w\d+(?:-h\d+)?)(?:-[\w-]+)?\/(?=[^/]+$)/,"/")
  }
  for(const k of [...u.searchParams.keys()])if(/^utm_|^(fbclid|gclid)$/i.test(k))u.searchParams.delete(k)
  u.searchParams.sort()
  return u.href
 }catch{return src}
}
export function unique<T>(items:T[],url:(item:T)=>string){
 const seen=new Set<string>()
 return items.filter(item=>{
  const key=sourceKey(url(item))
  if(seen.has(key))return false
  seen.add(key)
  return true
 })
}
