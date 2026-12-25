import { Flame, RotateCcw, Sparkles } from 'lucide-react'

interface BirthdayCakeProps {
  candlesLit: boolean
  onBlowCandles: () => void
  onRelight: () => void
}

const CANDLE_X = [104, 134, 164, 194, 224]

export function BirthdayCake({ candlesLit, onBlowCandles, onRelight }: BirthdayCakeProps) {
  return (
    <div className="cake-card">
      <div className="cake-visual" onClick={candlesLit ? onBlowCandles : onRelight}>
        <svg viewBox="0 0 328 240" className="cake-svg" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="creamTop" x1="164" y1="108" x2="164" y2="146" gradientUnits="userSpaceOnUse">
              <stop stopColor="#fffdf7" />
              <stop offset="1" stopColor="#f2e4c9" />
            </linearGradient>
            <linearGradient id="cakeBody" x1="60" y1="126" x2="268" y2="198" gradientUnits="userSpaceOnUse">
              <stop stopColor="#c44556" />
              <stop offset="0.5" stopColor="#a83243" />
              <stop offset="1" stopColor="#852231" />
            </linearGradient>
            <linearGradient id="goldPlate" x1="34" y1="192" x2="294" y2="218" gradientUnits="userSpaceOnUse">
              <stop stopColor="#ffe9aa" />
              <stop offset="0.5" stopColor="#d9a133" />
              <stop offset="1" stopColor="#b07c1b" />
            </linearGradient>
            <radialGradient id="flameGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff3b0" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#f4c95d" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Plate shadow */}
          <ellipse cx="164" cy="212" rx="134" ry="18" fill="rgba(0,0,0,0.34)" />
          {/* Plate */}
          <ellipse cx="164" cy="202" rx="132" ry="18" fill="url(#goldPlate)" />
          <ellipse cx="164" cy="198" rx="116" ry="12" fill="rgba(255,250,235,0.45)" />

          {/* Cake lower tier */}
          <path
            d="M66 138C66 130 110 124 164 124C218 124 262 130 262 138V192C262 201 218 208 164 208C110 208 66 201 66 192V138Z"
            fill="url(#cakeBody)"
          />
          {/* Gold decorative stripe */}
          <path
            d="M66 168C104 176 224 176 262 168"
            stroke="#f4c95d"
            strokeWidth="3.5"
            strokeDasharray="6 6"
          />

          {/* Cream frosting drips */}
          <path
            d="M66 136C66 126 110 120 164 120C218 120 262 126 262 136C262 146 254 150 248 150C241 150 240 162 231 162C222 162 222 148 210 148C198 148 197 166 186 166C175 166 174 150 164 150C153 150 151 164 140 164C129 164 129 148 117 148C105 148 104 161 95 161C86 161 86 148 77 148C70 148 66 143 66 136Z"
            fill="url(#creamTop)"
          />

          {/* Berries */}
          <circle cx="96" cy="129" r="5" fill="#d9485c" />
          <circle cx="164" cy="133" r="5.5" fill="#d9485c" />
          <circle cx="232" cy="129" r="5" fill="#d9485c" />

          {/* Candles */}
          {CANDLE_X.map((x, idx) => (
            <g key={x}>
              <rect
                x={x - 5}
                y={74}
                width="10"
                height="50"
                rx="4"
                fill={idx % 2 === 0 ? '#fff6e0' : '#f4c95d'}
              />
              <path
                d={`M${x - 5} 88L${x + 5} 82M${x - 5} 102L${x + 5} 96M${x - 5} 116L${x + 5} 110`}
                stroke={idx % 2 === 0 ? '#d9485c' : '#fff8e7'}
                strokeWidth="2"
                opacity="0.7"
              />
              <line x1={x} y1={68} x2={x} y2={74} stroke="#3c2f26" strokeWidth="2" />

              {candlesLit ? (
                <g className={`candle-flame flame-${idx}`}>
                  <circle cx={x} cy={56} r="18" fill="url(#flameGlow)" />
                  <path
                    d={`M${x} 40C${x + 7} 52 ${x + 8} 64 ${x} 68C${x - 8} 64 ${x - 7} 52 ${x} 40Z`}
                    fill="#ffae2b"
                  />
                  <path
                    d={`M${x} 49C${x + 4} 55 ${x + 4} 62 ${x} 65C${x - 4} 62 ${x - 4} 55 ${x} 49Z`}
                    fill="#fff7c2"
                  />
                </g>
              ) : (
                <path
                  className="candle-smoke"
                  d={`M${x} 66C${x - 4} 54 ${x + 5} 44 ${x - 2} 30`}
                  stroke="rgba(255,250,240,0.45)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              )}
            </g>
          ))}
        </svg>
      </div>

      <div className="cake-actions">
        {candlesLit ? (
          <>
            <p className="cake-prompt">
              Ko‘zingizni yumib, eng ezgu niyatingizni o‘ylang va shamlarni puflang:
            </p>
            <button type="button" className="btn-gold" onClick={onBlowCandles}>
              <Flame size={18} />
              Shamni puflash va niyat qilish
            </button>
          </>
        ) : (
          <div className="wish-fulfilled">
            <div className="wish-fulfilled-badge">
              <Sparkles size={18} />
              <span>Barcha niyatlaringiz ijobat bo‘lsin, Onajon!</span>
            </div>
            <p className="cake-prompt">
              Yangi yilingiz va yangi yoshingiz faqat quvonch, sog‘liq va baraka olib kelsin.
            </p>
            <button type="button" className="btn-ghost" onClick={onRelight}>
              <RotateCcw size={16} />
              Shamlarni qayta yoqish
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
