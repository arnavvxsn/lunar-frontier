import { useEffect, useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Object3D } from 'three'
import type { Group, InstancedMesh } from 'three'
import { doors, blocksWalking, craterDepthAt, terrainHeight } from './helmet'
import { stations } from './views'
import type { Station } from './views'
import type { Impact } from '../impact/physics'
import { boulders } from '../rover/drive'
import type { RoverRuntime } from '../rover/RoverWorld'

type Point = [number,number]
const waypoints: Point[] = [[-7.8,8.3],[-7.8,3.3],[-6.9,2.5],[-5.2,1.55],[-3.3,2.7],[0,2.55],[3.7,2.5],[5.5,2],[8.9,3.6],[9.8,5.3],[13.8,6.7],[20,5.4],[23,8.3],[22.6,-5.5],[24,-11],[-10.7,8.2],[-14.7,10.1],[-19.7,15.3],[-21,16.6],[18.3,4.5],[20.8,7.4],[23.5,-5],[23.4,12.6],[26.4,4.4],[26.6,-8.3],[-15.2,14.7],[-20.1,18.1],[-23.8,16.7],[-21.4,21.1],[-3,13.4],[8.9,13.8],[-12.3,5.4]]
const routeRocks = boulders.filter(rock => rock.size >= .35)
const reachable = (a: Point, b: Point, driving: boolean) => {
  const length = Math.hypot(a[0] - b[0], a[1] - b[1])
  const steps = Math.ceil(length * 2)
  for (let i = 0; i < steps; i++) {
    const t = (i + .5) / steps
    const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t
    if (blocksWalking(x,z)) return false
    if (driving && routeRocks.some(rock => Math.hypot(x-rock.x,z-rock.z) < rock.size + .91)) return false
  }
  return true
}

function routeBetween(start: Point, goal: Point, driving: boolean) {
  const nodes = [start, ...waypoints, goal]
  const cost = nodes.map(()=>Infinity)
  const prev = nodes.map(()=>-1)
  const queue = new Set(nodes.map((_,i)=>i))
  cost[0]=0
  while (queue.size) {
    const i=[...queue].sort((a,b)=>cost[a]-cost[b])[0]
    if (!Number.isFinite(cost[i]) || i===nodes.length-1) break
    queue.delete(i)
    for (const j of queue) {
      const distance=Math.hypot(nodes[j][0]-nodes[i][0],nodes[j][1]-nodes[i][1])
      const next=cost[i]+distance
      if (next<cost[j] && reachable(nodes[i],nodes[j],driving)) {cost[j]=next;prev[j]=i}
    }
  }
  if (prev[nodes.length-1]===-1) return [start,goal]
  const path=[goal]
  for (let i=prev[nodes.length-1]; i>=0; i=prev[i]) path.unshift(nodes[i])
  return path
}

export function Guidance({ station, rover, impacts }: { station: Station; rover: MutableRefObject<RoverRuntime>; impacts: readonly Impact[] }) {
  const field = station === 'drill' || station === 'ice' || station === 'samples'
  const mesh = useRef<InstancedMesh>(null)
  const beacon = useRef<Group>(null)
  const transform = useMemo(()=>new Object3D(),[])
  const elapsed = useRef(1)
  const last = useRef('')
  useEffect(()=>{last.current='';elapsed.current=1},[station,impacts])
  useFrame(({camera},delta)=>{
    elapsed.current+=delta
    const markers=mesh.current
    if (!markers || elapsed.current<.23) return
    elapsed.current=0
    const rig=rover.current
    const [x,,z]=stations[station].position
    const fieldReady=rig.arrivalSites.has(station) || rig.driving || rig.remote
    const approach: Partial<Record<Station,Point>> = { drill: [20,5.4], ice: [23.5,-7.7], samples: [-20.1,18.1] }
    const goal: Point = field && !fieldReady ? [rig.rig.x+1.39,rig.rig.z-1.4]
      : rig.driving && approach[station] ? approach[station]!
      : station in doors ? [...doors[station as keyof typeof doors]] : [x,z+(station==='oxygen'?1.58:field?1.7:0)]
    if (beacon.current) {
      const [targetX,targetZ] = field && !fieldReady ? [rig.rig.x,rig.rig.z] : [x,z]
      beacon.current.position.set(targetX, terrainHeight(targetX,targetZ) + (fieldReady && station === 'drill' ? 3.35 : 2.74), targetZ)
      beacon.current.visible = Math.hypot(camera.position.x - targetX, camera.position.z - targetZ) > 3
    }
    const start: Point = [camera.position.x,camera.position.z]
    const key=[...start,...goal].map(n=>Math.round(n*2)).join('/')
    if(key===last.current)return
    last.current=key
    const path=routeBetween(start,goal,rig.driving)
    let index=0
    for(let i=0;i<path.length-1;i++){
      const a=path[i], b=path[i+1], d=Math.hypot(b[0]-a[0],b[1]-a[1])
      for(let k=i===0?.85:.37;k<d&&index<72;k+=.94){
        const x=a[0]+(b[0]-a[0])*k/d,z=a[1]+(b[1]-a[1])*k/d
        transform.position.set(x,terrainHeight(x,z)-craterDepthAt(x,z,impacts)+.085,z)
        transform.rotation.set(0, Math.atan2(b[0]-a[0], b[1]-a[1]),0)
        transform.updateMatrix()
        markers.setMatrixAt(index++,transform.matrix)
      }
    }
    markers.count=index
    markers.instanceMatrix.needsUpdate=true
  })
  return <>
    <group ref={beacon} visible={false}><Html center zIndexRange={[4, 3]} style={{ pointerEvents: 'none' }}><i className="field-waypoint" aria-hidden="true"/></Html></group>
    <instancedMesh ref={mesh} args={[undefined,undefined,72]} count={0} frustumCulled={false}>
    <cylinderGeometry args={[.105,.135,.067,5]} />
    <meshBasicMaterial color="#ffd78c" toneMapped={false} />
    </instancedMesh>
  </>
}
