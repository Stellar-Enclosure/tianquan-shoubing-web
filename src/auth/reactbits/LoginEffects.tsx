import {useState, type PropsWithChildren, type PointerEvent} from 'react'

export function Aurora() {
  return <div className="stellar-aurora" aria-hidden="true"><i /><i /><i /></div>
}

export function SpotlightCard({children}: PropsWithChildren) {
  function move(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === 'touch') return
    const card = event.currentTarget
    const bounds = card.getBoundingClientRect()
    card.style.setProperty('--spot-x', (event.clientX - bounds.left) + 'px')
    card.style.setProperty('--spot-y', (event.clientY - bounds.top) + 'px')
  }

  return (
    <section className="stellar-spotlight-card" onPointerMove={move}>
      <div className="stellar-border-beam" aria-hidden="true" />
      {children}
    </section>
  )
}

export function ClickSpark({children}: PropsWithChildren) {
  const [spark, setSpark] = useState(0)

  return (
    <div className="stellar-click-spark" onClick={() => setSpark((current) => current + 1)}>
      {children}
      {spark > 0 && (
        <div key={spark} className="stellar-spark-rays" aria-hidden="true">
          {Array.from({length: 8}, (_, index) => <i key={index} style={{rotate: (index * 45) + 'deg'}} />)}
        </div>
      )}
    </div>
  )
}

export function StellarMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 44 44" fill="none" className="stellar-mark">
      <circle cx="22" cy="22" r="18" stroke="currentColor" strokeOpacity=".32" />
      <ellipse cx="22" cy="22" rx="21" ry="9" transform="rotate(-34 22 22)" stroke="currentColor" strokeOpacity=".65" />
      <path d="M22 8c1.9 9.5 4.5 12.1 14 14-9.5 1.9-12.1 4.5-14 14-1.9-9.5-4.5-12.1-14-14 9.5-1.9 12.1-4.5 14-14Z" fill="currentColor" />
      <circle cx="36" cy="10" r="2.5" fill="#a4ffff" />
    </svg>
  )
}

export function OrbitalAtlas() {
  return (
    <div className="stellar-atlas" aria-hidden="true">
      <div className="stellar-atlas-grid" />
      <div className="stellar-planet" />
      <svg viewBox="0 0 390 255" fill="none">
        <g className="stellar-orbit-guide">
          <circle cx="191" cy="128" r="94" strokeDasharray="1 5" />
          <circle cx="191" cy="128" r="114" strokeDasharray="24 5 2 5" />
          <path d="M191 6v244M23 128h336M68 76v-8h8m235 113v8h-8M107 22h15m140 213h15" />
        </g>
        <g className="stellar-orbit-ring">
          <ellipse cx="191" cy="128" rx="155" ry="49" transform="rotate(-28 191 128)" />
          <ellipse cx="191" cy="128" rx="137" ry="42" transform="rotate(26 191 128)" />
          <ellipse cx="191" cy="128" rx="109" ry="32" transform="rotate(-55 191 128)" />
        </g>
        <g className="stellar-orbit-light">
          <path d="M191 100c3.9 18.8 9.2 24.1 28 28-18.8 3.9-24.1 9.2-28 28-3.9-18.8-9.2-24.1-28-28 18.8-3.9 24.1-9.2 28-28Z" />
          <circle cx="309" cy="76" r="4" />
          <circle cx="108" cy="171" r="3" />
          <circle cx="76" cy="91" r="2" />
          <circle cx="269" cy="176" r="2" />
        </g>
      </svg>
    </div>
  )
}
