import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react'
import type { EventId } from './catalog'
import { archiveFor } from './archivePhotos'
import lightningPhoto from '../apollo/program/media/apollo-12.jpg'
import filterPhoto from '../apollo/program/media/apollo-13.jpg'
import odysseyPhoto from '../apollo/program/media/odyssey-reentry.jpg'
import recoveryPhoto from '../apollo/program/media/apollo-13-crew-recovered.jpg'
import './archive-reel.css'

type ReelMode = 'milestone' | 'ending'
const bundledPhotos: Record<string, string> = {
  'lightning.jpg': lightningPhoto,
  'lifeboat.jpg': filterPhoto,
  'archive/odyssey.jpg': odysseyPhoto,
  'archive/recovered.jpg': recoveryPhoto,
}

export default function ArchiveReel({id,mode,onClose}: {id:EventId;mode:ReelMode;onClose:()=>void}) {
  const [index,setIndex]=useState(0)
  const heading=useRef<HTMLHeadingElement>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  const photos=mode==='milestone'?archiveFor(id).photos.slice(0,1):archiveFor(id).photos
  const photo=photos[index]
  const last=index===photos.length-1
  useEffect(()=>{
    const node=dialog.current
    node?.showModal()
    heading.current?.focus({preventScroll:true})
    return ()=>node?.close()
  },[])
  return <dialog ref={dialog} className="archive-reel" aria-labelledby="archive-title" onCancel={event=>{event.preventDefault();onClose()}} onKeyDown={event=>{
    if(event.key==='ArrowLeft'&&index>0){event.preventDefault();setIndex(i=>i-1)}
    if(event.key==='ArrowRight'&&!last){event.preventDefault();setIndex(i=>i+1)}
  }}>
    <div className="archive-reel-header">
      <h2 id="archive-title" tabIndex={-1} ref={heading}>From the NASA archive</h2>
      <button onClick={onClose}>{mode==='milestone'?'Resume mission':'Skip archive'}</button>
    </div>
    <figure key={photo.file} className="archive-reel-frame">
      <img src={bundledPhotos[photo.file] ?? `${import.meta.env.BASE_URL}mission/apollo/${photo.file}`} alt={photo.title}/>
      <figcaption>
        <div><strong>{photo.title}</strong><p>{photo.caption}</p></div>
        <a href={photo.source} target="_blank" rel="noreferrer">NASA{photo.id?` · ${photo.id}`:''} <ExternalLink size={12}/></a>
      </figcaption>
    </figure>
    <footer>
      <span aria-live="polite" aria-label={`Photograph ${index+1} of ${photos.length}`}>{index+1} / {photos.length}</span>
      <div>{index>0&&<button onClick={()=>setIndex(i=>i-1)} aria-label="Previous photograph"><ArrowLeft size={17}/></button>}
        <button onClick={()=>last?onClose():setIndex(i=>i+1)}>{last?'Continue':'Next photograph'} <ArrowRight size={17}/></button>
      </div>
    </footer>
  </dialog>
}
