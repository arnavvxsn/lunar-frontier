import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, Check, Film, Headphones, VolumeX } from 'lucide-react'
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent, ReactNode } from 'react'
import { archiveRecord, eventTime, weatherArchive } from '../weather/archive'
import type { WeatherId } from '../weather/archive'
import { useMissionAudio } from '../outpost/sound'
import { historyChapters } from './chapters'
import { eventMissions } from './playbook'
import { done, initialRun, markWindow, operate, setting, solved } from './flightModel'
import type { Input } from './flightModel'
import type { Travel } from './ArchiveWorld'
import type { Observation } from '../TitleScreen'
import './history.css'

const EventScene = lazy(() => import('./EventScene'))
const keys = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'])

class WorldBoundary extends Component<{ children: ReactNode; onUnavailable: () => void },{ failed: boolean }> {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(){this.props.onUnavailable()}
  render(){return this.state.failed?null:this.props.children}
}

export default function HistoryChapter({ id, observation, onBack }: { id: WeatherId; observation?: Observation; onBack: () => void }) {
  const chapter=historyChapters[id]
  const mission=eventMissions[id]
  const archive=weatherArchive[id]
  const [phase,setPhase]=useState<Travel>('opening')
  const [stage,setStage]=useState(0)
  const [run,setRun]=useState(initialRun)
  const [near,setNear]=useState<string|null>(null)
  const [onMark,setMark]=useState(false)
  const [held,setHeld]=useState(false)
  const [audio,setAudio]=useState(false)
  const [offline,setOffline]=useState(false)
  const [ready,setReady]=useState(false)
  const [reduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const finishedReport=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{ if(phase==='complete')finishedReport.current?.focus({preventScroll:true}) },[phase])
  const play=useMissionAudio(audio)
  const input=useRef<Input>({keys:new Set(),look:[0,0]})
  const signal=useRef(0)
  const signalFront=useRef<number|undefined>(undefined)
  const drag=useRef<{id:number;x:number;y:number}|null>(null)
  const holding=useRef<number|null>(null)
  const field=phase==='field'
  const objective=mission.stages[stage]
  const complete=solved(run,objective)
  const nearby=objective.controls.find(item=>item.id===near)
  const briefing=phase==='opening'?chapter.shots[0]:phase==='middle'?chapter.shots[1]:chapter.shots[2]
  const record=observation?.record??archiveRecord(id)

  const cancelHold=useCallback(()=>{
    if(holding.current!==null)window.clearTimeout(holding.current)
    holding.current=null
    setHeld(false)
  },[])

  const finish=useCallback(()=>{
    input.current.keys.clear()
    input.current.look=[0,0]
    cancelHold()
    if(phase==='ending') { setPhase('complete'); return }
    setNear(null)
    setMark(false)
    if(phase==='middle') setStage(1)
    setPhase('field')
    play('radio',.55)
  },[phase,cancelHold,play])

  useEffect(()=>{
    if(field || phase==='complete' || !ready || offline) return
    const timer=window.setTimeout(finish,reduced?6500:phase==='opening'?7200:6200)
    return ()=>window.clearTimeout(timer)
  },[field,phase,finish,reduced,offline,ready])

  useEffect(()=>{
    if(!field || !complete) return
    const timer=window.setTimeout(()=>{
      input.current.keys.clear()
      setPhase(stage===0?'middle':'ending')
      setNear(null)
      play('accept',.72)
    },id==='apollo' && stage===0?1650:950)
    return ()=>window.clearTimeout(timer)
  },[complete,field,id,play,stage])

  const interact=useCallback(()=>{
    if(!nearby || complete || !field || holding.current!==null) return
    const apply=()=>{
      const onMark=markWindow(signal.current)||offline
      const front=signalFront.current
      setRun(current=>operate(current,objective,nearby,onMark,front))
      play(nearby.action==='switch'?'switch':'scan',.66)
    }
    if(nearby.action!=='hold'){apply();return}
    setHeld(true)
    holding.current=window.setTimeout(()=>{
      holding.current=null
      setHeld(false)
      apply()
    },720)
  },[nearby,complete,field,objective,play,offline])

  const reportNear=useCallback((next:string|null)=>{cancelHold();setNear(next)},[cancelHold])
  const sceneReady=useCallback(()=>setReady(true),[])
  const fail=useCallback(()=>setOffline(true),[])

  useEffect(()=>{
    const state=input.current
    function down(event:KeyboardEvent) {
      if(!field || event.altKey || event.metaKey || event.ctrlKey) return
      if(keys.has(event.code)){event.preventDefault();state.keys.add(event.code)}
      if(event.code==='KeyE'&&!event.repeat){event.preventDefault();interact()}
    }
    function up(event:KeyboardEvent){state.keys.delete(event.code);if(event.code==='KeyE')cancelHold()}
    function blur(){state.keys.clear();cancelHold()}
    window.addEventListener('keydown',down)
    window.addEventListener('keyup',up)
    window.addEventListener('blur',blur)
    return ()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur)}
  },[field,interact,cancelHold])
  useEffect(()=>()=>{if(holding.current!==null)window.clearTimeout(holding.current)},[])

  const readMovement = useCallback(()=>{
    const state=input.current
    const held=(a:string,b:string)=>Number(state.keys.has(a)||state.keys.has(b))
    const look=state.look
    state.look=[0,0]
    return { forward:held('KeyW','ArrowUp')-held('KeyS','ArrowDown'), strafe:held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'), look }
  },[])
  const reportSignal = useCallback((value:number,front?:number)=>{
    signal.current=value
    signalFront.current=front
  },[])

  const gesture = (event: PointerEvent<HTMLDivElement>) => {
    if(!field || event.button!==0) return
    drag.current={id:event.pointerId,x:event.clientX,y:event.clientY}
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const sourceLinks=<div className="event-sources">
    <a href={chapter.source.url} target="_blank" rel="noreferrer">{chapter.source.title} ↗</a>
    {chapter.secondary&&<a href={chapter.secondary.url} target="_blank" rel="noreferrer">{chapter.secondary.title} ↗</a>}
    {record&&<a href={record.url} target="_blank" rel="noreferrer">{eventTime(record.time)} · {record.instrument} ↗</a>}
  </div>

  return <main className="event-player" aria-label={archive.title} data-event={id} data-phase={phase} style={{'--event-accent':chapter.color} as CSSProperties}>
    <div className="event-canvas" aria-label="3D mission environment" onPointerDown={gesture} onPointerMove={event=>{
      if(drag.current?.id!==event.pointerId)return
      input.current.look[0]+=event.clientX-drag.current.x;input.current.look[1]+=event.clientY-drag.current.y
      drag.current={id:event.pointerId,x:event.clientX,y:event.clientY}
    }} onLostPointerCapture={()=>{drag.current=null}}>
      <WorldBoundary onUnavailable={fail}>
        <Suspense fallback={<span className="event-loading">Loading 3D mission…</span>}>
          <EventScene id={id} accent={chapter.color} phase={phase} chapterStage={stage} objective={objective} run={run}
            reduced={reduced} readMovement={readMovement} reportSignal={reportSignal} signal={signal} onNear={reportNear} onMark={setMark} onReady={sceneReady}/>
        </Suspense>
      </WorldBoundary>
    </div>
    <header className="event-header">
      <button onClick={onBack}><ArrowLeft size={16}/> Events</button>
      <span>{archive.title}</span>
      <button aria-label="Mission sound" aria-pressed={audio} onClick={()=>{if(!audio)play('radio',.5,true);setAudio(!audio)}}>{audio?<Headphones size={17}/>:<VolumeX size={17}/>}</button>
    </header>
    {offline && <p className="event-offline" role="status">3D is unavailable on this device. You can operate the fixtures below.</p>}
    {!field && phase!=='complete' && <section className="event-caption">
      <p><Film size={15}/> {briefing.location}</p>
      <h1>{briefing.title}</h1>
      <span>{briefing.caption}</span>
      <button className="event-primary" hidden={!ready && !offline} onClick={finish}>{phase==='ending'?'Finish chapter':'Take control'} <ArrowRight size={17}/></button>
    </section>}
    {field && <>
      <section className="event-objective" aria-label="Current objective">
        <p>{mission.place} · {stage+1} / 2</p>
        <strong>{complete?objective.clear:objective.text}</strong>
        <span>{objective.controls.filter(item=>done(run,item)).length} of {objective.controls.length} ready</span>
        {run.warning&&<span role="status">{run.warning}</span>}
      </section>
      <span className="event-reticle" aria-hidden="true"/>
      {!nearby && !offline && <div className="event-hint">Walk to the highlighted equipment</div>}
      {offline && <div className="event-fallback">{objective.controls.map(item=><button key={item.id} aria-pressed={done(run,item)} onClick={event=>{event.stopPropagation();setRun(current=>operate(current,objective,item,true))}}>{item.label} {setting(run,item)}</button>)}</div>}
      {!complete && nearby && !offline && <button className="event-use" data-active={held} onPointerDown={event=>{
        if(event.button!==0)return
        event.currentTarget.setPointerCapture(event.pointerId)
        interact()
      }} onLostPointerCapture={cancelHold} onPointerUp={cancelHold} onClick={event=>{if(event.detail===0 && nearby.action!=='hold')interact()}}
        onKeyDown={event=>{if(!event.repeat && nearby.action==='hold'&&(event.key===' '||event.key==='Enter')){event.preventDefault();interact()}}}
        onKeyUp={event=>{if(event.key===' '||event.key==='Enter')cancelHold()}}>
        <span>{nearby.action==='hold'?'Hold ':nearby.action==='turn'?'Turn ':''}<kbd>E</kbd> · {nearby.label}</span>
        {nearby.action==='turn' && <small>{done(run,nearby)?nearby.above:nearby.below} · {setting(run,nearby)} / {nearby.target}</small>}
        {nearby.action==='press' && <small className={onMark?'on-mark':''}>{onMark?'On the mark · log now':'Watch the moving light'} · {setting(run,nearby)} / 3</small>}
        {held&&<i aria-hidden="true"/>}
      </button>}
      <div className="event-movement" aria-label="Movement controls">
        <span className="event-key-help">WASD / arrows to move · drag to look · E to operate</span>
        {(['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'] as const).map((code,index)=>{
          const Icon=[ArrowLeft,ArrowUp,ArrowDown,ArrowRight][index]
          return <button key={code} aria-label={['Move left','Move forward','Move back','Move right'][index]} onPointerDown={event=>{
            event.currentTarget.setPointerCapture(event.pointerId);input.current.keys.add(code)
          }} onLostPointerCapture={()=>input.current.keys.delete(code)}><Icon size={21}/></button>
        })}
      </div>
    </>}
    {phase==='complete'&&<section className="event-report">
      <p><Check size={18}/> Chapter complete</p>
      <h1 ref={finishedReport} tabIndex={-1}>{archive.title}</h1>
      <span>{chapter.shots[2].caption}</span>
      <details><summary><BookOpen size={16}/> Historical record</summary>
        <ol className="event-log">{chapter.shots.map(shot=><li key={shot.title}>
          <strong>{shot.title}</strong><span>{shot.caption}</span>
        </li>)}</ol>
        {sourceLinks}
      </details>
      <button className="event-primary" onClick={onBack}>Back to Past Events <ArrowRight size={17}/></button>
    </section>}
  </main>
}
