// No customer fields, message payloads or client-supplied push destinations outside browser providers.
const base = Deno.env.get('SUPABASE_URL')!
const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const cors = {'Access-Control-Allow-Origin':'https://maydaycom.github.io',
 'Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info',
 'Access-Control-Allow-Methods':'POST,OPTIONS'}
const reply = (data:unknown,status=200)=>Response.json(data,{status,headers:{...cors,'Cache-Control':'no-store'}})
async function rest(path:string,method='GET',body?:unknown){
 const res=await fetch(base+'/rest/v1/mayday_'+path,{method,headers:{
  apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json',
  Prefer:'resolution=ignore-duplicates,return=minimal'
 },body:JSON.stringify(body)})
 if(!res.ok) throw Error('storage')
 if(method==='GET') return res.json()
 await res.body?.cancel()
}
const encode=(bytes:ArrayBuffer)=>btoa(String.fromCharCode(...new Uint8Array(bytes)))
 .replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const part=(obj:unknown)=>encode(new TextEncoder().encode(JSON.stringify(obj)).buffer)
const alg={name:'ECDSA',namedCurve:'P-256'}
async function config(){
 const [c]=await rest('push_config?id=eq.1')
 if(c.signing) return c
 const pair=await crypto.subtle.generateKey(alg,true,['sign','verify']) as CryptoKeyPair
 await rest('push_config?id=eq.1&signing=is.null','PATCH',{
  signing:await crypto.subtle.exportKey('jwk',pair.privateKey),
  public_key:encode(await crypto.subtle.exportKey('raw',pair.publicKey))
 })
 return (await rest('push_config?id=eq.1'))[0]
}
function valid(endpoint:string){
 try{
  const u=new URL(endpoint)
  return endpoint.length>=40 && endpoint.length<=1800 && u.protocol==='https:' &&
   !u.port && !u.username && !u.password && !u.hash &&
   /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com|([a-z0-9-]+\.)*push\.apple\.com)$/.test(u.hostname)
 }catch{return false}
}
const device=(e:string)=>'devices?endpoint=eq.'+encodeURIComponent(e)
async function send(endpoint:string,c:{signing:JsonWebKey,public_key:string}){
 if(!valid(endpoint)) return false
 const key=await crypto.subtle.importKey('jwk',c.signing,alg,false,['sign'])
 const token=part({typ:'JWT',alg:'ES256'})+'.'+part({aud:new URL(endpoint).origin,
  exp:Math.floor(Date.now()/1000)+3600,sub:'mailto:maydaycom030@gmail.com'})
 const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,new TextEncoder().encode(token))
 const response=await fetch(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(7000),
  headers:{TTL:'86400',Urgency:'high',Authorization:'vapid t='+token+'.'+encode(signature)+', k='+c.public_key},body:new Uint8Array()})
 await response.body?.cancel()
 if([404,410].includes(response.status)) await rest(device(endpoint),'DELETE')
 if(!response.ok) console.warn('Push provider status',response.status)
 return response.ok
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS') return new Response(null,{headers:cors})
 if(req.method!=='POST') return reply({},405)
 try{
  const {action,endpoint}=await req.json()
  if(action==='new'){
   const hook=req.headers.get('x-mayday-hook')
   if(!hook || hook.length!==72) return reply({},403)
   const [cfg]=await rest('push_config?id=eq.1')
   if(hook!==cfg.hook) return reply({},403)
   const devices=await rest('devices?select=endpoint')
   const results=await Promise.allSettled(devices.map((d:{endpoint:string})=>send(d.endpoint,cfg)))
   const ok=results.filter(r=>r.status==='fulfilled'&&r.value).length
   return reply({ok,total:devices.length},ok===devices.length?200:502)
  }
  const auth=req.headers.get('authorization')
  if(!auth?.startsWith('Bearer ')) return reply({},401)
  const user=await fetch(base+'/auth/v1/user',{headers:{apikey:service,Authorization:auth}})
  if(!user.ok || (await user.json()).email!=='maydaycom030@gmail.com') return reply({},403)
  if(action==='key') return reply({key:(await config()).public_key})
  if(typeof endpoint!=='string'||!valid(endpoint)) return reply({},400)
  if(action==='status') return reply({active:(await rest(device(endpoint)+'&select=registered_at')).length>0})
  if(action==='on') await rest('devices','POST',{endpoint})
  else if(action==='off') await rest(device(endpoint),'DELETE')
  else if(action==='test'){
   if(!(await rest(device(endpoint))).length) return reply({},404)
   if(!await send(endpoint,await config())) return reply({},502)
  }else return reply({},400)
  return reply({ok:true})
 }catch{return reply({error:'notification unavailable'},500)}
})