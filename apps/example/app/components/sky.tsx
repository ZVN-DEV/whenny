export function Sun() {
  return (
    <svg className="sun" viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path fill="#ffb632" d="M100 4 115 32 142 13 143 45 175 40 162 70 194 80 169 100 194 121 162 130 175 160 143 155 142 187 115 168 100 196 85 168 58 187 57 155 25 160 38 130 6 121 31 100 6 80 38 70 25 40 57 45 58 13 85 32Z" />
      <circle cx="100" cy="100" r="66" fill="var(--sun)" />
      <path d="M50 83q6-24 31-32m9-3 4-1" stroke="#fff092" strokeWidth="5" />
      <g transform="rotate(-10 100 100)">
        <g stroke="none" fill="currentColor">
          <ellipse cx="100" cy="97" rx="5.5" ry="12" />
          <ellipse cx="135" cy="94" rx="5.5" ry="12" />
          <ellipse cx="79" cy="112" rx="11" ry="6.5" fill="#ff8e53" />
          <ellipse cx="148" cy="107" rx="8" ry="5" fill="#ff8e53" />
        </g>
        <path d="M99 119q19 24 37-3m-40 6 6-5m31-3 6 4" strokeWidth="3.5" />
      </g>
    </svg>
  )
}

function Cloud({ side }: { side: 'left' | 'right' }) {
  return (
    <svg className={'cloud cloud-' + side} viewBox="0 0 400 170" aria-hidden="true" fill="var(--paper)" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
      <path d="M-8 25C50-18 129 3 144 71c26-61 129-39 133 21 34-20 70 2 74 29 40-8 63 27 21 27H-8" />
      <path d="M-8 126c57 0 93-5 120-36-7 27 102 44 141 11 3 30 88 35 142 31 2 7-5 14-24 14H-8Z" stroke="none" fill="#e2f2f6" />
      <path d="M144 71q-6 11-6 23m139-2q-7 4-11 9M121 161h154m17 0h30" fill="none" />
    </svg>
  )
}

export function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      <Sun />
      <Cloud side="left" />
      <Cloud side="right" />
      <svg className="birds" viewBox="0 0 170 100" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 26q17-6 30 12 4-21 24-24M91 61q18 1 22 16 9-17 26-15M120 13q8-3 15 6 4-12 17-13" />
      </svg>
    </div>
  )
}
