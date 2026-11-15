import { useCallback, useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

export function useMouseLock(
  ref:RefObject<HTMLElement|null>,
  enabled:boolean,
  onMove:(x:number,y:number)=>void,
) {
  const [locked,setLocked]=useState(false)
  const [error,setError]=useState(false)
  const unlockedAt=useRef(-Infinity)
  const recentlyUnlocked=useCallback(()=>performance.now()-unlockedAt.current<250,[])
  const supported=typeof Element!=='undefined'&&typeof Element.prototype.requestPointerLock==='function'

  const unlock=useCallback(()=>{
    if(ref.current && document.pointerLockElement===ref.current)document.exitPointerLock()
  },[ref])

  const toggle=useCallback(()=>{
    const node=ref.current
    if(!node||!enabled||!supported)return
    if(document.pointerLockElement===node){unlock();return}
    setError(false)
    try {
      const pending=node.requestPointerLock()
      void Promise.resolve(pending).catch(()=>setError(true))
    } catch {
      setError(true)
    }
  },[ref,enabled,supported,unlock])

  useEffect(()=>{
    let hadLock=false
    const change=()=>{
      const ownsLock=!!ref.current&&document.pointerLockElement===ref.current
      // The browser can release the pointer before delivering the Escape key.
      if(hadLock&&!ownsLock)unlockedAt.current=performance.now()
      hadLock=ownsLock
      setLocked(ownsLock)
    }
    const failed=()=>setError(true)
    document.addEventListener('pointerlockchange',change)
    document.addEventListener('pointerlockerror',failed)
    return ()=>{
      document.removeEventListener('pointerlockchange',change)
      document.removeEventListener('pointerlockerror',failed)
    }
  },[ref])

  useEffect(()=>{
    const node=ref.current
    if(!enabled||!node){
      unlock()
      // A pending request can resolve after the view has been disabled.
      document.addEventListener('pointerlockchange',unlock)
      return ()=>document.removeEventListener('pointerlockchange',unlock)
    }
    const motion=(event:MouseEvent)=>{
      if(document.pointerLockElement===node)onMove(event.movementX,event.movementY)
    }
    const blur=()=>{
      if(document.pointerLockElement===node)document.exitPointerLock()
    }
    document.addEventListener('mousemove',motion)
    window.addEventListener('blur',blur)
    return ()=>{
      blur()
      document.removeEventListener('mousemove',motion)
      window.removeEventListener('blur',blur)
    }
  },[enabled,onMove,ref,unlock])

  return {locked:enabled&&locked,error:enabled&&error,supported,toggle,unlock,recentlyUnlocked}
}
