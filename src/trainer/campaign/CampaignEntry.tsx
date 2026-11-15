import { lazy, Suspense } from 'react'
import type { CampaignResume } from './Campaign'
import type { Chapter, ChapterId } from './types'

const command = () => import('./command')
const surface = () => import('./surface')
const antares = () => import('./antares')

function prepare(load: () => Promise<Chapter>) {
  return lazy(async()=>{
  const [{default: Campaign},chapter]=await Promise.all([import('./Campaign'),load()])
  return { default: ({onBack,resume}:{onBack:()=>void;resume?:CampaignResume})=><Campaign chapter={chapter} onBack={onBack} resume={resume}/> }
  })
}

const entries = {
  lightning: prepare(() => command().then(archive=>archive.lightning)),
  lifeboat: prepare(() => command().then(archive=>archive.lifeboat)),
  abort: prepare(() => antares().then(archive=>archive.abort)),
  cone: prepare(() => surface().then(archive=>archive.cone)),
  rover: prepare(() => surface().then(archive=>archive.rover)),
  slope: prepare(() => surface().then(archive=>archive.slope)),
  orion: prepare(() => command().then(archive=>archive.orion)),
}

export default function CampaignEntry({id,onBack,resume}:{id:ChapterId;onBack:()=>void;resume?:CampaignResume}) {
  const Entry=entries[id]
  return <Suspense fallback={<main className="campaign" style={{background:'#111925',color:'#e9f2f4',position:'fixed',inset:0,display:'grid',placeItems:'center'}}><p role="status">Loading mission…</p></main>}><Entry onBack={onBack} resume={resume}/></Suspense>
}
