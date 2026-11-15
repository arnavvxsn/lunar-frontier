import {readFile, writeFile} from 'node:fs/promises'
import sharp from 'sharp'

const [input, output] = process.argv.slice(2)
const buffer = await readFile(input)
const jsonLength = buffer.readUInt32LE(12)
const gltf = JSON.parse(buffer.subarray(20, 20 + jsonLength))
const binary = buffer.subarray(28 + jsonLength)

const imageAt = index => {
  const view = gltf.bufferViews[gltf.images[index].bufferView]
  return binary.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength)
}
const baseColor = await sharp(imageAt(1)).removeAlpha().raw().toBuffer({resolveWithObject: true})
const surface = await sharp(imageAt(2)).removeAlpha().raw().toBuffer()
const {data, info: {width, height}} = baseColor
const clamp = (v, min=0, max=1) => Math.max(min, Math.min(max, v))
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
  }
}
const images = {
  0: await sharp(imageAt(0)).resize({width:1536}).jpeg({quality:89,chromaSubsampling:'4:4:4'}).toBuffer(),
  1: await sharp(data,{raw:{width,height,channels:3}}).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toBuffer(),
  2: await sharp(surface,{raw:{width,height,channels:3}}).resize({width:1024}).jpeg({quality:88,chromaSubsampling:'4:4:4'}).toBuffer(),
}
const binParts = []
for (let i = 0; i < gltf.bufferViews.length; i++) {
  const view = gltf.bufferViews[i]
  if (view.buffer === 0 && view.extensions?.EXT_meshopt_compression) continue
  if (view.buffer !== 0) continue
  const imageIndex = gltf.images.findIndex(image => image.bufferView === i)
  if (imageIndex < 0) continue
  const image = images[imageIndex]
  if (!image) continue
  view.byteOffset = binary.byteLength + binParts.reduce((total, part) => total + part.byteLength, 0)
  view.byteLength = image.byteLength
  binParts.push(image, Buffer.alloc((4 - image.byteLength % 4) % 4))
}
// Compact the physical binary and update each image or meshopt payload's byte offset.
const ranges = []
for (const view of gltf.bufferViews) {
  if (view.buffer === 0 && !view.extensions?.EXT_meshopt_compression) ranges.push(view)
  if (view.extensions?.EXT_meshopt_compression?.buffer === 0) ranges.push(view.extensions.EXT_meshopt_compression)
}
const oldData = Buffer.concat([binary, ...binParts])
const newData = []
let offset = 0
for (const range of ranges) {
  const at = range.byteOffset ?? 0
  const size = range.byteLength
  newData.push(oldData.subarray(at, at+size), Buffer.alloc((4-size%4)%4))
  range.byteOffset = offset
  offset += Math.ceil(size/4)*4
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
