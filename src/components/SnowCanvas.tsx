import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react'

export interface CelebrationHandle {
  fireBurst: (originX?: number, originY?: number, intensity?: number) => void
}

interface Snowflake {
  x: number
  y: number
  r: number
  vy: number
  vx: number
  opacity: number
  phase: number
  wobble: number
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  alpha: number
  decay: number
  gravity: number
  rotation: number
  vRot: number
  shape: 'circle' | 'rect' | 'star'
}

const SPARK_COLORS = [
  '#f4c95d',
  '#ffe8a8',
  '#fffaf0',
  '#e05b6d',
  '#d9485c',
  '#52b788',
  '#ffd166',
]

export const SnowCanvas = forwardRef<CelebrationHandle, { snowEnabled: boolean }>(
  function SnowCanvas({ snowEnabled }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const sparksRef = useRef<Spark[]>([])
    const snowEnabledRef = useRef(snowEnabled)

    useEffect(() => {
      snowEnabledRef.current = snowEnabled
    }, [snowEnabled])

    useImperativeHandle(ref, () => ({
      fireBurst(originX?: number, originY?: number, intensity = 1) {
        const w = window.innerWidth
        const h = window.innerHeight
        const bursts = intensity > 1.2 ? 3 : 1

        for (let b = 0; b < bursts; b++) {
          const cx =
            originX !== undefined
              ? originX
              : bursts === 1
                ? w * (0.28 + Math.random() * 0.44)
                : w * (0.2 + b * 0.3 + Math.random() * 0.1)
          const cy =
            originY !== undefined
              ? originY
              : bursts === 1
                ? h * (0.22 + Math.random() * 0.24)
                : h * (0.2 + Math.random() * 0.28)

          const count = Math.round(52 * intensity)
          for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.28
            const speed = (2.1 + Math.random() * 5.8) * Math.min(intensity, 1.35)
            const shapeRoll = Math.random()
            sparksRef.current.push({
              x: cx,
              y: cy,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - 1.5,
              size: 2.5 + Math.random() * 4.5,
              color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
              alpha: 1,
              decay: 0.008 + Math.random() * 0.011,
              gravity: 0.065 + Math.random() * 0.04,
              rotation: Math.random() * Math.PI * 2,
              vRot: (Math.random() - 0.5) * 0.22,
              shape: shapeRoll < 0.45 ? 'circle' : shapeRoll < 0.8 ? 'rect' : 'star',
            })
          }
        }
      },
    }))

    useEffect(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      let width = window.innerWidth
      let height = window.innerHeight
      let dpr = Math.min(window.devicePixelRatio || 1, 2)

      const resize = () => {
        width = window.innerWidth
        height = window.innerHeight
        dpr = Math.min(window.devicePixelRatio || 1, 2)
        canvas.width = Math.floor(width * dpr)
        canvas.height = Math.floor(height * dpr)
        canvas.style.width = `${width}px`
        canvas.style.height = `${height}px`
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }

      resize()
      window.addEventListener('resize', resize)

      const flakeCount = Math.min(110, Math.max(48, Math.floor(width / 15)))
      const flakes: Snowflake[] = Array.from({ length: flakeCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.1 + Math.random() * 3.1,
        vy: 0.4 + Math.random() * 1.15,
        vx: (Math.random() - 0.5) * 0.35,
        opacity: 0.22 + Math.random() * 0.58,
        phase: Math.random() * Math.PI * 2,
        wobble: 0.25 + Math.random() * 0.65,
      }))

      let frame = 0
      let animId = 0

      const drawStar = (x: number, y: number, r: number, rot: number) => {
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(rot)
        ctx.beginPath()
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2
          ctx.lineTo(Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.4)
          ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.42, Math.sin(a + Math.PI / 4) * r * 0.42)
        }
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      }

      const tick = () => {
        frame += 1
        ctx.clearRect(0, 0, width, height)

        if (snowEnabledRef.current) {
          for (const f of flakes) {
            f.y += f.vy
            f.x += f.vx + Math.sin(frame * 0.012 + f.phase) * f.wobble * 0.45

            if (f.y > height + 10) {
              f.y = -10
              f.x = Math.random() * width
            }
            if (f.x > width + 10) f.x = -10
            if (f.x < -10) f.x = width + 10

            ctx.beginPath()
            ctx.fillStyle = `rgba(255, 251, 240, ${f.opacity})`
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
            ctx.fill()
          }
        }

        const nextSparks: Spark[] = []
        for (const s of sparksRef.current) {
          s.vx *= 0.985
          s.vy += s.gravity
          s.x += s.vx
          s.y += s.vy
          s.rotation += s.vRot
          s.alpha -= s.decay

          if (s.alpha <= 0.01) continue

          ctx.globalAlpha = Math.max(0, s.alpha)
          ctx.fillStyle = s.color

          if (s.shape === 'circle') {
            ctx.beginPath()
            ctx.arc(s.x, s.y, s.size * 0.6, 0, Math.PI * 2)
            ctx.fill()
          } else if (s.shape === 'rect') {
            ctx.save()
            ctx.translate(s.x, s.y)
            ctx.rotate(s.rotation)
            ctx.fillRect(-s.size * 0.7, -s.size * 0.32, s.size * 1.4, s.size * 0.64)
            ctx.restore()
          } else {
            drawStar(s.x, s.y, s.size * 0.95, s.rotation)
          }

          nextSparks.push(s)
        }
        ctx.globalAlpha = 1
        sparksRef.current = nextSparks

        animId = window.requestAnimationFrame(tick)
      }

      animId = window.requestAnimationFrame(tick)

      return () => {
        window.cancelAnimationFrame(animId)
        window.removeEventListener('resize', resize)
      }
    }, [])

    return <canvas ref={canvasRef} className="snow-canvas" aria-hidden="true" />
  },
)
