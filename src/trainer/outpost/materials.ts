import { CanvasTexture, ClampToEdgeWrapping, EquirectangularReflectionMapping, NoColorSpace, RepeatWrapping, SRGBColorSpace } from 'three'

export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function canvasTexture(size: number, paint: (ctx: CanvasRenderingContext2D) => void, color = true) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) paint(ctx)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = color ? SRGBColorSpace : NoColorSpace
  texture.anisotropy = 12
  texture.wrapS = texture.wrapT = RepeatWrapping
  return texture
}

const lighting = new Map<'day' | 'night', CanvasTexture>()

export function lunarReflection(night: boolean) {
  const key = night ? 'night' : 'day'
  const saved = lighting.get(key)
  if (saved) return saved
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const horizon = ctx.createLinearGradient(0,0,0,256)
    horizon.addColorStop(0, '#060c18')
    horizon.addColorStop(.42, '#0a1424')
    horizon.addColorStop(.495, night ? '#333c47' : '#86939c')
    horizon.addColorStop(.515, night ? '#31353e' : '#777773')
    horizon.addColorStop(1, '#19212a')
    ctx.fillStyle = horizon
    ctx.fillRect(0,0,512,256)
    if (!night) {
      const glow = ctx.createRadialGradient(150,127,4,150,127,70)
      glow.addColorStop(0,'#fff1d9')
      glow.addColorStop(.17,'#dcd8c6a6')
      glow.addColorStop(1,'#d6d9de00')
      ctx.fillStyle = glow
      ctx.fillRect(80,57,140,140)
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.mapping = EquirectangularReflectionMapping
  texture.colorSpace = SRGBColorSpace
  lighting.set(key,texture)
  return texture
}

function grain(ctx: CanvasRenderingContext2D, size: number, seed: number, base: number, strength: number) {
  const image = ctx.createImageData(size, size)
  const next = random(seed)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      const value = base + (next() - .5) * strength
      image.data[i] = image.data[i + 1] = image.data[i + 2] = value
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
}

export type Finish = 'paint' | 'alloy' | 'fabric' | 'foil' | 'rubber'

const finishes = new Map<Finish, { map: CanvasTexture; bumpMap: CanvasTexture; bumpScale: number; roughness: number; metalness: number }>()

export function finishFor(finish: Finish) {
  const saved = finishes.get(finish)
  if (saved) return saved
  const foil = finish === 'foil', fabric = finish === 'fabric', rubber = finish === 'rubber', alloy = finish === 'alloy'
  const detail = canvasTexture(256, ctx => {
    const next = random(200)
    grain(ctx, 256, 41, fabric ? 219 : 237, alloy ? 25 : 12)
    if (foil) {
      for (let i = 0; i < 70; i++) {
        const x = next() * 256, y = next() * 256, reach = 10 + next() * 78
        ctx.strokeStyle = i % 2 ? '#3b2a0e28' : '#fff6c762'
        ctx.lineWidth = .6 + next() * 1.7
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - reach * .22, y + reach * .48); ctx.lineTo(x + reach * .17, y + reach); ctx.stroke()
      }
      for (const x of [3, 85, 170, 253]) {
        ctx.fillStyle = '#26201245'; ctx.fillRect(x, 0, 2, 256)
        ctx.fillStyle = '#fff6cc65'; ctx.fillRect(x + 2, 0, 2, 256)
      }
    } else if (fabric || rubber) {
      for (let i = 0; i < 256; i += 4) {
        ctx.fillStyle = fabric ? '#34475828' : '#3232322f'; ctx.fillRect(i, 0, 1, 256)
        ctx.fillStyle = '#ffffff36'; ctx.fillRect(0, i + 1, 256, 1)
      }
    } else {
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = i % 5 ? '#33405217' : '#574f4247'
        ctx.fillRect(next() * 256, next() * 256, 2 + next() * (alloy ? 38 : 8), .35 + next() * .7)
      }
      if (!alloy) {
        const fade = ctx.createLinearGradient(0, 0, 0, 256)
        fade.addColorStop(0, '#73796f40'); fade.addColorStop(.16, '#ffffff00')
        fade.addColorStop(.84, '#ffffff00'); fade.addColorStop(1, '#66584558')
        ctx.fillStyle = fade; ctx.fillRect(0, 0, 256, 256)
      }
    }
  })
  const material = { map: detail, bumpMap: detail, bumpScale: foil ? .033 : fabric ? .011 : .014,
    roughness: alloy ? .43 : foil ? .49 : fabric || rubber ? .88 : .64, metalness: alloy ? .57 : foil ? .49 : fabric || rubber ? .05 : .21 }
  finishes.set(finish, material)
  return material
}

const screens = new Map<string, CanvasTexture>()

export function screenMap(label: string, value: string, tint: string, mode: 'telemetry' | 'scope' | 'grid' = 'telemetry') {
  const key = [label, value, tint, mode].join('/')
  const saved = screens.get(key)
  if (saved) return saved
  const texture = canvasTexture(512, ctx => {
    ctx.scale(2, 2)
    const wash = ctx.createLinearGradient(0, 0, 0, 256)
    wash.addColorStop(0, '#182c36'); wash.addColorStop(1, '#061419'); ctx.fillStyle = wash; ctx.fillRect(0, 0, 256, 256)
    ctx.strokeStyle = '#3e6572'; ctx.lineWidth = 2; ctx.strokeRect(8, 11, 240, 232)
    ctx.fillStyle = tint; ctx.font = 'bold 17px monospace'; ctx.fillText(label, 18, 37, 218)
    ctx.fillStyle = '#d5ebef'; ctx.font = 'bold 28px monospace'; ctx.fillText(value, 18, 77, 217)
    ctx.strokeStyle = '#43636c'; ctx.strokeRect(20, 101, 215, 112)
    for (let i = 1; i < 7; i++) { ctx.fillRect(20 + i * 30, 102, 1, 110); ctx.fillRect(20, 101 + i * 16, 215, 1) }
    ctx.strokeStyle = tint; ctx.fillStyle = tint; ctx.lineWidth = 2.5
    if (mode === 'scope') {
      for (const radius of [20, 38, 52]) { ctx.beginPath(); ctx.arc(127, 157, radius, 0, Math.PI * 2); ctx.stroke() }
      ctx.beginPath(); ctx.moveTo(127, 157); ctx.lineTo(166, 124); ctx.stroke()
      for (const [x, y] of [[98, 146], [140, 124], [163, 165]]) ctx.fillRect(x, y, 5, 5)
    } else if (mode === 'grid') {
      for (const [i, height] of [20, 38, 55, 44, 69, 71, 63, 91, 78, 83].entries()) ctx.fillRect(29 + i * 20, 205 - height, 9, height)
    } else {
      ctx.beginPath()
      for (const [i, y] of [171, 164, 170, 147, 145, 158, 140, 138, 151, 122, 130, 127].entries()) {
        if (i === 0) ctx.moveTo(22, y)
        else ctx.lineTo(22 + i * 19, y)
      }
      ctx.stroke()
    }
    ctx.font = '12px monospace'; ctx.fillText('SHACKLETON SYSTEMS  •  01', 20, 231)
  })
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping
  screens.set(key, texture)
  return texture
}

export function solarMap() {
  return canvasTexture(512, ctx => {
    const next = random(660)
    ctx.fillStyle = '#29303b'; ctx.fillRect(0, 0, 512, 512)
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        const x = 6 + col * 72, y = 7 + row * 125
        const fill = ctx.createLinearGradient(x, y, x + 70, y + 122)
        fill.addColorStop(0, `hsl(223 43% ${20 + next() * 12}%)`); fill.addColorStop(1, '#0a2141')
        ctx.fillStyle = fill; ctx.fillRect(x, y, 69, 121)
        ctx.strokeStyle = '#809ffa6a'; ctx.strokeRect(x + .5, y + .5, 68, 120)
        for (let line = 6; line < 120; line += 8) { ctx.fillStyle = '#a9bde230'; ctx.fillRect(x + 2, y + line, 65, 1) }
        ctx.fillStyle = '#d1cee898'; ctx.fillRect(x + 20, y, 1.7, 121); ctx.fillRect(x + 47, y, 1.7, 121)
      }
    }
  })
}

export function regolithMaps() {
  const diffuse = canvasTexture(512, ctx => {
    const next = random(58)
    grain(ctx, 512, 27, 204, 35)
    for (let i = 0; i < 7200; i++) {
      ctx.fillStyle = i % 2 ? '#34302e34' : '#f9efda57'
      const radius = .35 + next() ** 3 * 4
      ctx.fillRect(next() * 512, next() * 512, radius * 1.4, radius)
    }
  })
  const relief = canvasTexture(512, ctx => {
    const next = random(57)
    grain(ctx, 512, 27, 120, 38)
    for (let i = 0; i < 1050; i++) {
      ctx.fillStyle = i % 2 ? '#e4e3e34d' : '#45454559'
      ctx.beginPath(); ctx.ellipse(next() * 512, next() * 512, .6 + next() * 2.7, .5 + next() * 2, next() * 3.2, 0, 7); ctx.fill()
    }
  }, false)
  for (const texture of [diffuse, relief]) texture.repeat.set(49, 49)
  return { diffuse, relief }
}
