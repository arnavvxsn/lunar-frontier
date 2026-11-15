import { CanvasTexture, SRGBColorSpace } from 'three'
import { random } from '../../outpost/materials'

function drawLayers(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx) paint(ctx)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

let tape: CanvasTexture | undefined
export function mylarTape() {
  tape ??= drawLayers(1024, 512, ctx => {
    const next = random(107)
    ctx.fillStyle = '#d5d7d5'
    ctx.fillRect(0, 0, 1024, 512)
    for (let row = 0; row < 32; row++) {
      const y = row * 16
      const tone = Math.floor(190 + next() * 49)
      ctx.fillStyle = `rgb(${tone} ${tone + 1} ${tone - 3})`
      ctx.fillRect(0, y, 1024, 16)
      ctx.fillStyle = '#585d6195'
      ctx.fillRect(0, y + 14, 1024, 1)
      ctx.fillStyle = '#f8f6e4b0'
      ctx.fillRect(0, y + 15, 1024, 1)
      const seam = next() * 110
      for (let index = 0; index <= 9; index++) {
        const x = (seam + index * 113) % 1024
        ctx.fillStyle = '#7278798a'
        ctx.fillRect(x, y + 1, 1.5, 13)
        ctx.fillStyle = '#fff9e88c'
        ctx.fillRect(x + 1.5, y + 1, 1, 13)
      }
    }
    for (let i = 0; i < 950; i++) {
      ctx.strokeStyle = i % 2 ? '#807c7338' : '#fcfbef48'
      const x = next() * 1024, y = next() * 512
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + 2 + next() * 12, y + next() * 1.7)
      ctx.stroke()
    }
  })
  return tape
}

let droplets: CanvasTexture | undefined
export function condensationMap() {
  droplets ??= drawLayers(1024, 768, ctx => {
    const next = random(1304)
    for (let i = 0; i < 92; i++) {
      const x = next() * 1024, y = next() * 768
      const extent = 16 + next() * 50
      const cloud = ctx.createRadialGradient(x, y, 0, x, y, extent)
      cloud.addColorStop(0, 'rgba(184,211,221,.34)')
      cloud.addColorStop(1, 'rgba(176,192,200,0)')
      ctx.fillStyle = cloud
      ctx.fillRect(x - extent, y - extent, extent * 2, extent * 2)
    }
    for (let i = 0; i < 4200; i++) {
      const x = next() * 1024, y = next() * 768
      const radius = .24 + next() ** 4 * 1.62
      ctx.fillStyle = i % 4 ? 'rgba(177,202,210,.36)' : 'rgba(50,67,75,.82)'
      ctx.beginPath()
      ctx.ellipse(x, y, radius, radius * 1.52, 0, 0, Math.PI * 2)
      ctx.fill()
      if (radius > .75) {
        ctx.fillStyle = 'rgba(211,224,227,.82)'
        ctx.fillRect(x - radius * .38, y - radius * .58, radius * .76, .46)
      }
    }
  })
  return droplets
}
