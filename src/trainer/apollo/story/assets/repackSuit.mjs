import {readFile, writeFile} from 'node:fs/promises'
import sharp from 'sharp'

const [source, input, output] = process.argv.slice(2)
if (!source || !input || !output) throw new Error('Usage: node repackSuit.mjs source.glb packed.glb a7l.glb')
const buffer = await readFile(input)
const jsonLength = buffer.readUInt32LE(12)
const gltf = JSON.parse(buffer.subarray(20, 20 + jsonLength))
const binary = buffer.subarray(28 + jsonLength)

const readRange = view => {
  return binary.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength)
}
const imageAt = index => readRange(gltf.bufferViews[gltf.images[index].bufferView])
const baseColor = await sharp(imageAt(1)).removeAlpha().raw().toBuffer({resolveWithObject: true})
const surface = await sharp(imageAt(2)).removeAlpha().raw().toBuffer()
const {data, info: {width, height}} = baseColor
const clamp = (v, min=0, max=1) => Math.max(min, Math.min(max, v))
const whiteHelmet = helmetShellMask(await readFile(source), width, height)
for (let i = 0; i < data.length; i += 3) {
  const r = data[i], g = data[i + 1], b = data[i + 2]
  const metal = clamp((surface[i + 2] - 100) / 100)
  const safetyOrange = clamp((r - g - 24) / 40) * clamp((g - b - 33) / 33)
  const warmerCloth = clamp((Math.min(r, g, b) - 65) / 135)
  const whiteCloth = Math.max(0.18 * warmerCloth, safetyOrange) * (1 - metal)
  const luminance = 0.28 * r + 0.52 * g + 0.20 * b
  const linen = Math.min(229, 102 + 0.66 * luminance)
  data[i] = r + (linen - r) * whiteCloth
  data[i + 1] = g + ((linen - 1) - g) * whiteCloth
  data[i + 2] = b + ((linen - 6) - b) * whiteCloth
  if (metal > 0.05) {
    const neutral = clamp((180 - r) / 150) * .75
    // Leave dark rim screws alone, but give the shaded gold film a warm, lifelike reflection color.
    data[i] += ((248 - data[i]) * .22) * metal * (1 - neutral)
    data[i + 1] += ((201 - data[i + 1]) * .16) * metal * (1 - neutral)
    surface[i + 1] = surface[i + 1] * (1 - metal) + 35 * metal
    const whiteShell = whiteHelmet[i / 3] / 255 * metal
    const shellTone = 181 + .22 * luminance
    data[i] += (shellTone - data[i]) * whiteShell
    data[i + 1] += ((shellTone - 2) - data[i + 1]) * whiteShell
    data[i + 2] += ((shellTone - 7) - data[i + 2]) * whiteShell
    surface[i + 1] += (201 - surface[i + 1]) * whiteShell
    surface[i + 2] *= 1 - whiteShell
  }
}
const images = {
  0: await sharp(imageAt(0)).resize({width:1536}).jpeg({quality:89,chromaSubsampling:'4:4:4'}).toBuffer(),
  1: await sharp(data,{raw:{width,height,channels:3}}).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toBuffer(),
  2: await sharp(surface,{raw:{width,height,channels:3}}).resize({width:1024}).jpeg({quality:88,chromaSubsampling:'4:4:4'}).toBuffer(),
}
// Compact the physical binary and update each image or meshopt payload's byte offset.
const replacement = new Map(gltf.images.map((image, index) => [image.bufferView, images[index]]))
const newData = []
let offset = 0
for (const [index, view] of gltf.bufferViews.entries()) {
  const range = view.extensions?.EXT_meshopt_compression ?? view
  if (range.buffer !== 0) continue
  const data = replacement.get(index) ?? readRange(range)
  const padding = (4 - data.byteLength % 4) % 4
  range.byteOffset = offset
  range.byteLength = data.byteLength
  newData.push(data, Buffer.alloc(padding))
  offset += data.byteLength + padding
}
gltf.buffers[0].byteLength = offset
gltf.materials[0].name = 'A7L reconstruction · beta cloth and gold visor'
gltf.materials[0].normalTexture.scale = 0.82
gltf.asset.copyright = 'Base suit by Grab3D (CC0 1.0). Apollo reconstruction materials and animation by SolarEpoch.'
const json = Buffer.from(JSON.stringify(gltf))
const paddedJson = Buffer.concat([json,Buffer.alloc((4 - json.byteLength % 4) % 4, 32)])
const header = Buffer.alloc(20)
header.write('glTF', 0, 'ascii')
header.writeUInt32LE(2,4)
header.writeUInt32LE(28+paddedJson.byteLength+offset,8)
header.writeUInt32LE(paddedJson.byteLength,12)
header.write('JSON',16,'ascii')
const binHeader = Buffer.alloc(8)
binHeader.writeUInt32LE(offset,0)
binHeader.write('BIN',4,'ascii')
await writeFile(output,Buffer.concat([header,paddedJson,binHeader,...newData]))

/** Map rear helmet vertices to the texture atlas, keeping gold film on the face shield. */
function helmetShellMask(glb, width, height) {
  const length = glb.readUInt32LE(12)
  const model = JSON.parse(glb.subarray(20, 20 + length))
  const data = glb.subarray(28 + length)
  const primitive = model.meshes[0].primitives[0]
  const attribute = (index, itemBytes) => {
    const accessor = model.accessors[index]
    const view = model.bufferViews[accessor.bufferView]
    const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
    const stride = view.byteStride ?? itemBytes
    return item => start + item * stride
  }
  const position = attribute(primitive.attributes.POSITION, 12)
  const uv = attribute(primitive.attributes.TEXCOORD_0, 8)
  const index = attribute(primitive.indices, 4)
  const mask = new Uint8Array(width * height)
  const count = model.accessors[primitive.indices].count
  for (let i = 0; i < count; i += 3) {
    const ids = [0, 1, 2].map(offset => data.readUInt32LE(index(i + offset)))
    const ys = ids.map(id => data.readFloatLE(position(id) + 4))
    if (ys.some(y => y < 1.52)) continue
    const zs = ids.map(id => data.readFloatLE(position(id) + 8))
    const px = ids.map(id => data.readFloatLE(uv(id)) * width)
    const py = ids.map(id => data.readFloatLE(uv(id) + 4) * height)
    const denominator = (py[1] - py[2]) * (px[0] - px[2]) + (px[2] - px[1]) * (py[0] - py[2])
    if (Math.abs(denominator) < 1e-6) continue
    const y0 = Math.max(0, Math.floor(Math.min(...py))), y1 = Math.min(height - 1, Math.ceil(Math.max(...py)))
    const x0 = Math.max(0, Math.floor(Math.min(...px))), x1 = Math.min(width - 1, Math.ceil(Math.max(...px)))
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const a = ((py[1] - py[2]) * (x + .5 - px[2]) + (px[2] - px[1]) * (y + .5 - py[2])) / denominator
        const b = ((py[2] - py[0]) * (x + .5 - px[2]) + (px[0] - px[2]) * (y + .5 - py[2])) / denominator
        const c = 1 - a - b
        if (a < -.04 || b < -.04 || c < -.04) continue
        const surfaceY = a * ys[0] + b * ys[1] + c * ys[2]
        const surfaceZ = a * zs[0] + b * zs[1] + c * zs[2]
        const shell = clamp((.124 + (surfaceY - 1.67) * .42 - surfaceZ) / .047)
        mask[y * width + x] = Math.max(mask[y * width + x], Math.round(shell * 255))
      }
    }
  }
  const padded = mask.slice()
  for (let y = 2; y < height - 2; y++) {
    for (let x = 2; x < width - 2; x++) {
      const i = y * width + x
      padded[i] = Math.max(mask[i], mask[i - 2], mask[i + 2], mask[i - 2 * width], mask[i + 2 * width])
    }
  }
  return padded
}
