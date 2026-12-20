import {useEffect, useRef, useState} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'

const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const scope = new URL(import.meta.env.BASE_URL, location.origin).href
async function invoke(db:SupabaseClient, action:string, endpoint?:string) {
  const {data,error} = await db.functions.invoke('mayday-alert',{body:{action,endpoint}})
  if (error || !data) throw Error('push')
  return data
}
export async function disablePush(db:SupabaseClient) {
  if (!supported) return
  const reg = await navigator.serviceWorker.getRegistration(scope)
  if (reg?.scope !== scope) return
  const sub = await reg.pushManager.getSubscription()
  if (!sub) return
  try { await invoke(db,'off',sub.endpoint) }
  finally { await sub.unsubscribe() }
}
export function LiveAlerts({db, refresh}:{db:SupabaseClient,refresh:()=>Promise<boolean>}) {
  const latest = useRef(refresh)
  latest.current = refresh
  const [live,setLive] = useState('연결 중')
  const [active,setActive] = useState(false)
  const [busy,setBusy] = useState(supported)
  const [message,setMessage] = useState(supported ? '' : '이 브라우저에서는 푸시 알림을 지원하지 않습니다.')
  useEffect(()=>{
    let stopped=false, timer=0, connected=false, running=false, queued=false
    function schedule(){
      if(stopped) return
      clearTimeout(timer)
      timer=window.setTimeout(async ()=>{
        if(running){queued=true;return}
        running=true
        const done=await latest.current().catch(()=>false)
        running=false
        if(!done||queued){queued=false;schedule()}
      },650)
    }
    const channel=db.channel('mayday-list-'+crypto.randomUUID())
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'mayday_signal'},schedule)
      .subscribe(status=>{
        if(stopped) return
        connected=status==='SUBSCRIBED'
        setLive(connected?'실시간 연결됨':'연결 대기 · 1분마다 갱신')
        if(connected) schedule()
      })
    const resume=()=>{if(!document.hidden) schedule()}
    const fallback=window.setInterval(()=>{if(!connected) resume()},60000)
    window.addEventListener('online',resume)
    window.addEventListener('focus',resume)
    document.addEventListener('visibilitychange',resume)
    if(supported) void (async()=>{
      const reg=await navigator.serviceWorker.getRegistration(scope)
      const sub=reg?.scope===scope ? await reg.pushManager.getSubscription() : null
      if(sub && Notification.permission==='granted'){
        const result=await invoke(db,'status',sub.endpoint)
        if(!stopped) setActive(result.active)
      }
    })().catch(()=>{if(!stopped)setMessage('알림 등록 상태 확인 실패')})
      .finally(()=>{if(!stopped)setBusy(false)})
    return ()=>{
      stopped=true
      clearTimeout(timer)
      clearInterval(fallback)
      window.removeEventListener('online',resume)
      window.removeEventListener('focus',resume)
      document.removeEventListener('visibilitychange',resume)
      void db.removeChannel(channel)
    }
  },[db])
  async function update(mode:'on'|'off'|'test'){
    setBusy(true)
    setMessage('')
    try{
      if(mode==='off'){
        await disablePush(db)
        setActive(false)
        setMessage('이 기기 알림을 껐습니다.')
        return
      }
      if(Notification.permission!=='granted' && await Notification.requestPermission()!=='granted'){
        setMessage('브라우저 사이트 설정에서 알림을 허용하세요.')
        return
      }
      await navigator.serviceWorker.register(scope+'mayday-sw.js',{scope})
      const reg=await navigator.serviceWorker.ready
      if(reg.scope!==scope) throw Error('scope')
      let sub=await reg.pushManager.getSubscription()
      if(mode==='test'){
        if(!sub){setActive(false);throw Error('subscription')}
        await invoke(db,'test',sub.endpoint)
        setMessage('테스트 발송 요청 완료 · 기기 알림을 확인하세요.')
        return
      }
      if(!sub){
        const {key}=await invoke(db,'key')
        sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
      }
      await invoke(db,'on',sub.endpoint)
      setActive(true)
      setMessage('이 기기에서 신규 의뢰 알림을 받습니다.')
    }catch{
      if(mode==='off') setActive(false)
      setMessage('알림 처리 실패 · 권한과 네트워크를 확인하고 다시 시도하세요.')
    }finally{setBusy(false)}
  }
  return <div className="live-alerts">
    <strong>{live}</strong>
    {supported && <button className="secondary" disabled={busy} onClick={()=>void update(active?'off':'on')}>
      {busy?'확인 중…':active?'이 기기 알림 끄기':'이 기기 알림 켜기'}
    </button>}
    {active && <button className="secondary" disabled={busy} onClick={()=>void update('test')}>알림 테스트</button>}
    <small role="status">{message}</small>
  </div>
}
