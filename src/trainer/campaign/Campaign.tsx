import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, AudioLines, Check, ChevronUp, CirclePause, CirclePlay, RadioTower, VolumeOff } from 'lucide-react'
import { useMissionAudio } from '../outpost/sound'
import { useMouseLock } from '../outpost/useMouseLock'
import type { GraphicsQuality } from '../apollo/story/progress'
import CampaignScene from './CampaignScene'
import type { FieldFix } from './CampaignScene'
import { available, beginStage, consumeBudget, contactKey, finishedStage, needsCheck, operateContact, usableAt } from './run'
import type { Contact, FieldRefs, Input, Values } from './run'
import type { Chapter, Fixture, Rig, WorldProps } from './types'
import ArchiveReel from './ArchiveReel'
import { archiveFor } from './archivePhotos'
import EquipmentPanel from './equipment/EquipmentPanel'
import { exerciseFor } from './equipment/exercises'
import type { Position } from '../outpost/views'
import './campaign.css'

const movement = ['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'] as const
const moves = new Set<string>([...movement,'KeyA','KeyW','KeyS','KeyD','ShiftLeft'])
const directionNames = ['Move left','Move forward','Move back','Move right']
const arrows = [ArrowLeft,ArrowUp,ArrowDown,ArrowRight]

export type CampaignResume = {
  stage: number
  report: boolean
  onCheckpoint: (stage: number, report: boolean) => void
  reportTitle?: string
  quality?: GraphicsQuality
  initialPlay?: boolean
  deferEndingPhotos?: boolean
  completeLabel?: string
  onComplete?: () => void
}

export default function Campaign({ chapter, onBack, resume }: { chapter: Chapter; onBack: () => void; resume?: CampaignResume }) {
  const [phase,setPhase]=useState<WorldProps['phase']>(resume?.report ? 'report' : resume?.initialPlay ? 'play' : 'film')
  const [index,setIndex]=useState(resume?.stage ?? 0)
  const [reel,setReel]=useState<'milestone'|'ending'|null>(null)
  const [previousValues]=useState<Values>(()=>Object.fromEntries(chapter.stages.slice(0,index).flatMap(stage=>(
    stage.fixtures.filter(fixture=>!fixture.wrong).map(fixture=>[fixture.id,fixture.goal??1])
  ))))
  const [run,setRun]=useState(()=>beginStage(chapter.stages[index],previousValues))
  const [fixture,setFixture]=useState<Fixture|null>(null)
  const [ready,setReady]=useState(false)
  const [unavailable,setUnavailable]=useState(false)
  const [audio,setAudio]=useState(false)
  const [paused,setPaused]=useState(false)
  const [fix,setFix]=useState<FieldFix>(()=>({x:0,z:0,speed:0,yaw:0}))
  const [reduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [touch]=useState(()=>matchMedia('(pointer: coarse)').matches)
  const stageRef=useRef<HTMLDivElement>(null)
  const drag=useRef<{ id:number; x:number; y:number }>(null)
  const pressed=useRef<string|null>(null)
  const backup=useRef<Values>(previousValues)
  const lastSound=useRef(0)
  const input=useRef<Input>({buttons:new Set(),lookX:0,lookY:0})
  const rig=useRef<Rig>({x:0,z:0,yaw:0,speed:0,pitch:0,roll:0})
  const elapsed=useRef(0)
  const people=useRef<Record<string,Position>>({})
  const field=useMemo<FieldRefs>(()=>({input,rig,elapsed,people}),[])
  const sound=useMissionAudio(audio)
  const stage=chapter.stages[index]
  const player=stage.player??chapter.player
  const crewCheck=needsCheck(stage,index,run)
  const success=finishedStage(stage,index,run)
  const running=phase==='play'&&!run.failure&&!success&&!paused&&!unavailable
  const active=running&&!fixture
  const moveLocked=useCallback((x:number,y:number)=>{
    input.current.lookX+=x
    input.current.lookY+=y
  },[])
  const {locked,error:mouseLockError,supported:mouseLockSupported,toggle:toggleMouse,unlock:unlockMouse,recentlyUnlocked}=useMouseLock(stageRef,active&&!touch,moveLocked)

  const exercise=fixture?exerciseFor(fixture.id):undefined
  const shot=phase==='ending'?chapter.ending:stage.shot
  const drive=stage.venue==='drive'
  const prompt=fix.contact
  const heading=useRef<HTMLHeadingElement>(null)
  const onCheckpoint=resume?.onCheckpoint

  const clearControls=useCallback(()=>{
    input.current.buttons.clear()
    input.current.lookX=0
    input.current.lookY=0
    pressed.current=null
  },[])

  const stepFilm=useCallback(()=>{
    clearControls()
    if(phase==='ending'&&!resume?.deferEndingPhotos)setReel('ending')
    setPhase(phase==='ending'?'report':'play')
    if(phase!=='ending')sound('radio',.48)
  },[phase,clearControls,sound,resume?.deferEndingPhotos])

  useLayoutEffect(()=>{
    if(!reel&&(phase==='report'||phase==='fail'))heading.current?.focus({preventScroll:true})
  },[phase,reel])
  useEffect(()=>{
    if(!ready||unavailable||reel || phase!=='film' && phase!=='ending')return
    const timer=window.setTimeout(stepFilm,(shot.seconds??5.2)*1000+1050)
    return ()=>window.clearTimeout(timer)
  },[phase,ready,shot,stepFilm,unavailable,reel])

  useEffect(()=>{
    if (phase!=='play' || !run.failure) return
    const timer=window.setTimeout(()=>{
      clearControls()
      setFixture(null)
      sound('impact',.26)
      setPhase('fail')
    },275)
    return ()=>window.clearTimeout(timer)
  },[phase,run.failure,clearControls,sound])

  useEffect(()=>{
    if(phase!=='play'||!success)return
    const timer=window.setTimeout(()=>{
      clearControls()
      sound('accept',.55)
      if(index+1 === chapter.stages.length) {
        onCheckpoint?.(index,true)
        setPhase('ending')
        return
      }
      if(archiveFor(chapter.id).checkpoint===index)setReel('milestone')
      backup.current=run.values
      setFix({x:0,z:0,speed:0,yaw:0})
      setRun(beginStage(chapter.stages[index+1],run.values))
      onCheckpoint?.(index+1,false)
      setIndex(index+1)
      setPhase('film')
    },1500)
    return ()=>window.clearTimeout(timer)
  },[chapter,index,phase,run.values,success,clearControls,sound,onCheckpoint])

  useEffect(()=>{
    if(!audio||phase!=='play'||!run.line||!window.speechSynthesis)return
    const voice=new SpeechSynthesisUtterance(run.line.line)
    voice.rate=.96
    voice.pitch=run.line.name.includes('Houston')?.91:1
    voice.volume=.65
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(voice)
    return ()=>window.speechSynthesis.cancel()
  },[audio,phase,run.line])

  const apply=useCallback((contact:Contact, solved=false)=>{
    setRun(current=>current.failure?current:operateContact(stage,index,current,player,contact,solved))
    sound(solved?'accept':'name' in contact?'radio':contact.kind==='zone'?'door':'switch',.61)
  },[stage,index,player,sound])

  const operate=useCallback((contact:Contact)=>{
    if(!active)return
    if(!usableAt(stage,contact,field)){
      setRun(current=>({...current,line:{name:'Guidance',line:drive?'Drive closer and stop before using this station.':'Move closer to reach this.'}}))
      return
    }
    if(drive&&Math.abs(rig.current.speed)>.76){
      setRun(current=>({...current,line:{name:'Guidance',line:'Let the rover come to a stop first.'}}))
      return
    }
    if(!('name' in contact)&&exerciseFor(contact.id)){
      unlockMouse()
      clearControls()
      setFixture(contact)
      sound('scan',.6)
      return
    }
    apply(contact)
  },[active,apply,clearControls,drive,field,unlockMouse,sound,stage])

  const dismiss=useCallback(()=>{
    clearControls()
    setFixture(null)
  },[clearControls])
  const solve=useCallback(()=>{
    if(fixture&&usableAt(stage,fixture,field))apply(fixture,true)
    dismiss()
  },[apply,dismiss,field,fixture,stage])
  const action=useCallback((good:boolean)=>sound(good?'scan':'switch',good?.53:.36),[sound])

  const onFix=useCallback((fix:FieldFix)=>{
    setFix(fix)
    if(!active)return
    const arrived=stage.fixtures.find(item=>item.arrival && usableAt(stage,item,field))
    if(arrived)setRun(current=>available(arrived,index,stage,current)?operateContact(stage,index,current,player,arrived):current)
  },[active,field,index,player,stage])

  useEffect(()=>{
    function down(event:KeyboardEvent){
      if(phase!=='play'||fixture||event.altKey||event.metaKey||event.ctrlKey)return
      if(event.code==='KeyL'&&!event.repeat&&active){event.preventDefault();toggleMouse();return}
      if(event.code==='Escape'&&(locked||recentlyUnlocked())){unlockMouse();return}
      if(event.code==='Escape'&&!event.repeat&&!success&&!run.failure){
        clearControls()
        setPaused(value=>!value)
        return
      }
      if(!active)return
      if(moves.has(event.code)){event.preventDefault();input.current.buttons.add(event.code)}
      if(event.code==='KeyE'&&!event.repeat&&prompt){event.preventDefault();operate(prompt)}
    }
    function up(event:KeyboardEvent){
      input.current.buttons.delete(event.code)
    }
    function blur(){clearControls()}
    window.addEventListener('keydown',down)
    window.addEventListener('keyup',up)
    window.addEventListener('blur',blur)
    return ()=>{
      window.removeEventListener('keydown',down)
      window.removeEventListener('keyup',up)
      window.removeEventListener('blur',blur)
    }
  },[phase,success,run.failure,active,operate,prompt,clearControls,fixture,toggleMouse,locked,unlockMouse,recentlyUnlocked])

  const onTime=useCallback((dt:number,velocity:number)=>{
    if(!running)return
    if(stage.budget&&!crewCheck){
      const exertion=1+Math.max(0,velocity-(drive?2:3.3))*(drive?.21:.23)
      const cost=dt*stage.budget.drain*exertion*(reduced?.7:1)*(fixture?.24:1)
      if(cost)setRun(current=>consumeBudget(current,stage,cost))
    }
    if(audio&&velocity>.65&&performance.now()-lastSound.current>(drive?1390:470)){
      lastSound.current=performance.now()
      sound(drive?'motor':'boots',.5)
    }
  },[running,audio,crewCheck,drive,reduced,sound,stage,fixture])

  function beginDrag(event:PointerEvent<HTMLDivElement>){
    if(!active||locked||event.button!==0||(event.target instanceof HTMLElement && event.target.closest('button')))return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current={id:event.pointerId,x:event.clientX,y:event.clientY}
  }

  function restart(){
    clearControls()
    setPaused(false)
    setRun(beginStage(stage,backup.current))
    setPhase('film')
  }

  const checkTarget=stage.crew.find(member=>!run.checked.includes(member.id))
  const nextFixture=stage.fixtures.filter(item=>!item.wrong && available(item,index,stage,run)).sort((a,b)=>
    Math.hypot(a.at[0]-fix.x,a.at[2]-fix.z)-Math.hypot(b.at[0]-fix.x,b.at[2]-fix.z))[0]
  const target=crewCheck?checkTarget:nextFixture
  const distance = target ? Math.hypot(target.at[0]-fix.x,target.at[2]-fix.z) : 0
  const angle=target?Math.atan2(-(target.at[0]-fix.x),-(target.at[2]-fix.z))-fix.yaw:0
  const toGo = stage.budget ? 100*run.budget/stage.budget.amount : 0
  const label=prompt&&('name' in prompt?`Talk to ${prompt.name}`:prompt.label)
  const opensEquipment=prompt&&!('name' in prompt)&&!!exerciseFor(prompt.id)
  const showPrompt=!!(active&&prompt&&available(prompt,index,stage,run)&&(!drive||Math.abs(fix.speed)<.77))

  return <main className="campaign" aria-label={chapter.title} data-chapter={chapter.id} data-stage={index+1} data-phase={phase} style={{'--mission-accent':chapter.color} as CSSProperties}>
    <div ref={stageRef} className="campaign-canvas" onPointerDown={beginDrag} onPointerMove={event=>{
      if(drag.current?.id!==event.pointerId)return
      input.current.lookX+=event.clientX-drag.current.x
      input.current.lookY+=event.clientY-drag.current.y
      drag.current={id:event.pointerId,x:event.clientX,y:event.clientY}
    }} onLostPointerCapture={()=>{drag.current=null}}>
      <CampaignScene chapter={chapter} stage={stage} index={index} phase={phase} run={run} reduced={reduced} quality={resume?.quality}
        field={field} fixture={fixture} synced={!paused&&!unavailable} onReady={()=>setReady(true)} onFailed={()=>setUnavailable(true)} onFix={onFix}
        onUse={operate} onTime={onTime}/>
    </div>
    {phase==='play'&&<div className="campaign-handoff" aria-hidden="true"/>}
    {fixture&&exercise&&running&&<EquipmentPanel key={fixture.id} exercise={exercise} title={fixture.label} onClose={dismiss} onSolved={solve} onAction={action}/>}

    <header className="campaign-header">
      <button className="campaign-chip" onClick={onBack}><ArrowLeft size={17}/> {resume?'Timeline':'Events'}</button>
      <span><strong>{chapter.mission}</strong><small>{chapter.date} · {chapter.place}</small></span>
      <button className="campaign-chip" aria-label="Radio sound and narration" aria-pressed={audio} onClick={()=>{if(!audio)sound('radio',.55,true);setAudio(!audio)}}>
        {audio?<AudioLines size={19}/>:<VolumeOff size={19}/>}
      </button>
    </header>

    {!ready&&!unavailable&&<div className="campaign-loading" role="status">Loading {chapter.mission}…</div>}
    {unavailable&&<section className="campaign-report"><h1>3D could not start</h1><p>This chapter uses your browser’s 3D graphics. You can return to the campaign and retry.</p><button className="campaign-primary" onClick={onBack}>{resume?'Back to timeline':'Back to Past Events'} <ArrowRight size={17}/></button></section>}
    {!reel&&ready&&!unavailable&&(phase==='film'||phase==='ending')&&<section className="campaign-caption" key={`${index}-${phase}`}>
      <div>
        <p>{phase==='ending'?'Mission outcome':index===0?player:stage.title}</p>
        <h1>{shot.title}</h1>
        <span>{shot.caption}</span>
      </div>
      <button className="campaign-primary" onClick={stepFilm}>{phase==='ending'?'See mission report':'Take control'} <ArrowRight size={18}/></button>
    </section>}

    {!unavailable&&phase==='play'&&<>
      <section className="campaign-objective" aria-label="Current objective">
        <small>{player} · {index+1} of {chapter.stages.length}</small>
        <h1>{success?'Objective complete':crewCheck?'Check in with the crew':stage.title}</h1>
        <p>{success?'Stand by for the next scene.':crewCheck?`Speak to ${checkTarget?.name}.`:stage.goal}</p>
        {target&&!success&&<div className="campaign-bearing"><ChevronUp size={17} style={{transform:`rotate(${angle}rad)`}}/>
          <span>{'name' in target?target.name:target.label}{!stage.fixed&&` · ${Math.round(distance)} m`}</span></div>}
      </section>
      {(stage.budget||drive)&&<section className="campaign-instruments" aria-label="Vehicle instruments">
        {stage.budget&&<div><small>{stage.budget.label}</small><strong>{Math.ceil(run.budget)}</strong><meter aria-label={stage.budget.label} value={toGo} max={100} low={25} optimum={100}/></div>}
        {drive&&<div><small>Rover speed</small><strong>{Math.round(Math.abs(fix.speed)*3.6)} <small>km/h</small></strong></div>}
      </section>}
      {!paused&&!fixture&&<span className="campaign-reticle" aria-hidden="true"/>}
      {run.line&&<aside className="campaign-radio" aria-label="Reenactment dialogue" role="status">
        <RadioTower size={19} aria-hidden="true"/><div><strong>{run.line.name}</strong><p>{run.line.line}</p></div>
      </aside>}
      {showPrompt&&prompt&&<button key={contactKey(prompt)} type="button" className="campaign-interact" data-contact={contactKey(prompt)} onPointerDown={event=>{
        if(event.button===0)pressed.current=contactKey(prompt)
      }}
        onClick={event=>{
          if(event.detail===0||pressed.current===contactKey(prompt))operate(prompt)
          pressed.current=null
        }}>
        {touch?'':<kbd>E</kbd>} {label} {opensEquipment&&<ArrowRight size={16} aria-hidden="true"/>}
      </button>}
      {active&&!touch&&mouseLockSupported&&<div className="campaign-lock">
        <button className="campaign-chip" onClick={toggleMouse} aria-pressed={locked}>{locked?'Mouse locked · L to release':'Lock mouse · L'}</button>
        {mouseLockError&&!locked&&<small role="status">Mouse lock unavailable. Drag to look.</small>}
      </div>}
      <div className="campaign-controls">
        <span>{stage.fixed?'Drag or use arrows to look · E to use':drive?'WASD / arrows to steer · E to use when stopped':'WASD / arrows to move · drag to look · E to use'}</span>
        {!stage.fixed&&<div aria-label="Movement controls">
          {movement.map((key,i)=>{const Icon=arrows[i];return <button aria-label={directionNames[i]} key={key} onPointerDown={event=>{
            event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);input.current.buttons.add(key)
          }} onLostPointerCapture={()=>input.current.buttons.delete(key)}><Icon size={20}/></button>})}
        </div>}
      </div>
      {!success&&!run.failure&&<button className="campaign-chip campaign-pause" aria-label={paused?'Resume':'Pause'} onClick={()=>{clearControls();setPaused(!paused)}}>{paused?<CirclePlay size={19}/>:<CirclePause size={19}/>}</button>}
      {paused&&<div className="campaign-paused"><h2>Paused</h2><button className="campaign-primary" onClick={()=>setPaused(false)}>Resume <CirclePlay size={18}/></button></div>}
    </>}

    {!reel&&!unavailable&&(phase==='report'||phase==='fail')&&<section className="campaign-report">
      <small>{chapter.mission}</small>
      <h1 ref={heading} tabIndex={-1}>{phase==='fail'?'Simulation ended':resume?.reportTitle ?? (resume?'Earth orbit checkout complete':'Chapter complete')}</h1>
      <p>{phase==='fail'?run.failure:chapter.account}</p>
      <details><summary>Historical record</summary><p>{chapter.scale} Dialogue is written for the reenactment.</p>
        <ul className="campaign-roster">{chapter.roster.map(member=><li key={member.name}><strong>{member.name}</strong> <span>{member.role}</span></li>)}</ul>
        {chapter.source.map(link=><a key={link.url} href={link.url} target="_blank" rel="noreferrer">{link.label} ↗</a>)}
      </details>
      <div className="campaign-report-actions">{phase==='report'&&!resume?.deferEndingPhotos&&<button className="campaign-chip" onClick={()=>setReel('ending')}>Replay photographs</button>}<button className="campaign-primary" onClick={phase==='fail'?restart:resume?.onComplete ?? onBack}>
        {phase==='fail'?'Retry this part':resume?.completeLabel ?? (resume?'Back to timeline':'Back to Past Events')} {phase==='fail'||resume?.onComplete?<ArrowRight size={17}/>:<Check size={17}/>}
      </button></div>
    </section>}
    {reel&&<ArchiveReel id={chapter.id} mode={reel} onClose={()=>setReel(null)}/>}
  </main>
}
