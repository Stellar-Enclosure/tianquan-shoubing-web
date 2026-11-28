import {useEffect, useRef} from 'react'

export function Starfield() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || typeof CanvasRenderingContext2D === 'undefined') return
    const context = canvas.getContext('2d')
    if (!context) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const stars = Array.from({length: 80}, () => ({
      x: Math.random(), y: Math.random(), depth: Math.random(), phase: Math.random() * Math.PI * 2,
    }))
    let width = 0
    let height = 0
    let frame = 0
    const pointer = {x: 0, y: 0}
    const parallax = {x: 0, y: 0}

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height)
      parallax.x += (pointer.x - parallax.x) * .055
      parallax.y += (pointer.y - parallax.y) * .055
      const points = stars.map(({x, y, depth, phase}) => ({
        x: x * width + parallax.x * depth * 32,
        y: y * height + parallax.y * depth * 24 + Math.sin(time / 4200 + phase) * depth * 9,
        depth,
        intensity: .42 + .32 * Math.sin(time / 1300 + phase),
      }))

      context.lineWidth = .65
      for (const [index, point] of points.entries()) {
        for (let next = index + 1; next < points.length; next++) {
          const star = points[next]
          const dx = point.x - star.x
          const dy = point.y - star.y
          const distanceSquared = dx * dx + dy * dy
          if (distanceSquared > 96 ** 2) continue
          context.strokeStyle = 'rgba(147, 162, 249, ' + (.17 * (1 - distanceSquared / 96 ** 2)) + ')'
          context.beginPath()
          context.moveTo(point.x, point.y)
          context.lineTo(star.x, star.y)
          context.stroke()
        }
        context.fillStyle = 'rgba(213, 225, 255, ' + point.intensity + ')'
        context.beginPath()
        context.arc(point.x, point.y, .6 + point.depth * 1.2, 0, 2 * Math.PI)
        context.fill()
      }
    }

    const animate = (time: number) => {
      draw(time)
      frame = window.requestAnimationFrame(animate)
    }
    const syncMotion = () => {
      window.cancelAnimationFrame(frame)
      if (reducedMotion.matches) {
        pointer.x = pointer.y = parallax.x = parallax.y = 0
        draw(0)
      } else {
        frame = window.requestAnimationFrame(animate)
      }
    }
    const resize = () => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      const density = Math.min(window.devicePixelRatio, 1.75)
      canvas.width = Math.round(width * density)
      canvas.height = Math.round(height * density)
      context.setTransform(density, 0, 0, density, 0, 0)
      if (reducedMotion.matches) draw(0)
    }
    const move = (event: PointerEvent) => {
      if (reducedMotion.matches || event.pointerType === 'touch') return
      pointer.x = event.clientX / window.innerWidth - .5
      pointer.y = event.clientY / window.innerHeight - .5
    }

    resize()
    syncMotion()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', move, {passive: true})
    reducedMotion.addEventListener('change', syncMotion)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', move)
      reducedMotion.removeEventListener('change', syncMotion)
    }
  }, [])

  return <canvas className="stellar-starfield" aria-hidden="true" ref={canvasRef} />
}
