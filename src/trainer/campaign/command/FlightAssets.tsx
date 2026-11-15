import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { Mesh, MeshStandardMaterial } from 'three'
import type { Group } from 'three'
import { finishFor } from '../../outpost/materials'
import lunarModule from './assets/lunar-module.glb?url'
import saturnV from './assets/saturn-v.glb?url'

function illuminated(source: Group, foil = false) {
  const object = source.clone(true)
  const materials = new Map<MeshStandardMaterial,MeshStandardMaterial>()
  object.traverse(part=>{
    if(!(part instanceof Mesh))return
    part.castShadow=true
    part.receiveShadow=true
    if(foil && !Array.isArray(part.material) && part.material instanceof MeshStandardMaterial && part.material.name==='blinn1SG.002'){
      const original=part.material
      if(!materials.has(original)){
        const wrapped=original.clone()
        Object.assign(wrapped,finishFor('foil'),{metalness:.58,roughness:.44,bumpScale:.015})
        wrapped.color.set('#db9d39')
        materials.set(original,wrapped)
      }
      part.material=materials.get(original)!
    }
  })
  return object
}

export function SaturnExterior() {
  const {scene}=useGLTF(saturnV,false,false)
  const model=useMemo(()=>illuminated(scene),[scene])
  return <primitive object={model} position={[.081,-99.10,-6.002]} scale={[8.113,8.547,8.113]}/>
}

export function LunarExterior() {
  const {scene}=useGLTF(lunarModule,false,false)
  const model=useMemo(()=>illuminated(scene,true),[scene])
  return <primitive object={model} position={[0,-4.243,0]} scale={[1.47,1.395,1.47]} rotation={[0,Math.PI,0]}/>
}
