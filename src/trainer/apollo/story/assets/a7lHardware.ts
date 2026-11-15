import {
  CanvasTexture, CatmullRomCurve3, CircleGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial,
  PlaneGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { BufferGeometry, Object3D } from 'three'

type Wearer = 'armstrong' | 'aldrin'
type Point = readonly [number, number, number]

function textilePatch(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (context) draw(context)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

function flagPatch() {
  return textilePatch(190, 100, ctx => {
    ctx.fillStyle = '#e7e1d2'
    ctx.fillRect(0, 0, 190, 100)
    ctx.fillStyle = '#9f3e35'
    for (let row = 0; row < 13; row += 2) ctx.fillRect(0, row * 100 / 13, 190, 100 / 13)
    ctx.fillStyle = '#293748'
    ctx.fillRect(0, 0, 76, 700 / 13)
    ctx.fillStyle = '#e7e1d2'
    for (let row = 0; row < 9; row++) {
      const stars = row % 2 ? 5 : 6
      for (let i = 0; i < stars; i++) {
        const x = (i + .5 + ((row % 2) / 2)) * 76 / 6, y = (row + .5) * (700 / 13) / 9
        ctx.fillRect(x - 1.1, y - 1.1, 2.2, 2.2)
      }
    }
  })
}

function namePatch(wearer: Wearer) {
  return textilePatch(192, 48, ctx => {
    ctx.fillStyle = '#c8c5b5'
    ctx.fillRect(0, 0, 192, 48)
    ctx.strokeStyle = '#a19d8a'
    ctx.setLineDash([4, 2])
    ctx.strokeRect(2, 2, 188, 44)
    ctx.fillStyle = '#202625'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 26px monospace'
    ctx.fillText(wearer === 'aldrin' ? 'E. ALDRIN' : 'N. ARMSTRONG', 96, 25)
  })
}

function attach(root: Object3D, node: string, child: Object3D) {
  root.add(child)
  root.getObjectByName(node)!.attach(child)
}

function connector(x: number, y: number, z: number) {
  return new CylinderGeometry(.024, .027, .024, 12).rotateX(Math.PI / 2).translate(x, y, z)
}

function tracedTube(points: Point[], radius: number) {
  return new TubeGeometry(new CatmullRomCurve3(points.map(point => new Vector3(...point))), 22, radius, 7, false)
}

/** Small rig-bound additions based on the visible Apollo 11 A7L suit equipment. */
export function fitA7LHardware(model: Object3D, wearer: Wearer) {
  model.updateMatrixWorld(true)
  const geometry = new Set<BufferGeometry>()
  const materials = new Set<MeshStandardMaterial>()

  function piece(shape: BufferGeometry, surface: ConstructorParameters<typeof MeshStandardMaterial>[0]) {
    const material = new MeshStandardMaterial(surface)
    const mesh = new Mesh(shape, material)
    geometry.add(shape)
    materials.add(material)
    return mesh
  }

  function combine(shapes: BufferGeometry[]) {
    const combined = mergeGeometries(shapes)
    for (const shape of shapes) shape.dispose()
    return combined
  }

  const waist = new Group()
  const left = -.070, right = .057, y = 1.108
  waist.add(piece(combine([connector(left, y, .108), connector(right, y, .109)]), {color: '#848982', metalness: .60, roughness: .42}))
  waist.add(piece(new CircleGeometry(.021, 16).translate(left, y, .121), {color: '#ab4935', metalness: .34, roughness: .48}))
  waist.add(piece(new CircleGeometry(.021, 16).translate(right, y, .122), {color: '#3b667c', metalness: .40, roughness: .44}))
  waist.add(piece(combine([
    new TorusGeometry(.021, .0024, 7, 20).translate(left, y, .122),
    new TorusGeometry(.021, .0024, 7, 20).translate(right, y, .123),
    tracedTube([[left, y, .124], [-.12, 1.138, .163], [-.181, 1.154, .117], [-.216, 1.224, -.009], [-.204, 1.289, -.128]], .010),
    tracedTube([[right, y, .124], [.114, 1.101, .167], [.176, 1.123, .122], [.209, 1.178, .023], [.178, 1.226, -.139]], .011),
  ]), {color: '#ada38b', metalness: .05, roughness: .69}))
  attach(model, 'Spine02', waist)

  const name = namePatch(wearer)
  const badge = piece(new PlaneGeometry(.110, .026), {map: name, roughness: .87})
  badge.position.set(-.020, 1.393, .175)
  badge.rotation.set(-.062, -.045, -.022)
  attach(model, 'Spine', badge)

  const flag = flagPatch()
  const shoulder = piece(new PlaneGeometry(.086, .048), {map: flag, roughness: .92, polygonOffset: true, polygonOffsetFactor: -2})
  shoulder.position.set(.283, 1.454, .051)
  shoulder.rotation.set(-.13, .90, -.19)
  attach(model, 'LeftArm', shoulder)

  return () => {
    flag.dispose()
    name.dispose()
    for (const item of geometry) item.dispose()
    for (const item of materials) item.dispose()
  }
}
