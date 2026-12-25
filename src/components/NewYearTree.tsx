export function NewYearTree({ onCelebrate }: { onCelebrate: () => void }) {
  return (
    <div
      className="tree-scene"
      role="img"
      aria-label="Yorqin Yangi yil archasi va sovg‘alar"
      onClick={onCelebrate}
      title="Salyut otish uchun bosing ✨"
    >
      <div className="tree-aura" />
      <svg viewBox="0 0 360 420" className="tree-svg" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="starGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff4bd" stopOpacity="1" />
            <stop offset="55%" stopColor="#f4c95d" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#f4c95d" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="pineTop" x1="180" y1="68" x2="180" y2="178" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2e7d62" />
            <stop offset="1" stopColor="#124536" />
          </linearGradient>
          <linearGradient id="pineMid" x1="180" y1="126" x2="180" y2="262" gradientUnits="userSpaceOnUse">
            <stop stopColor="#266e56" />
            <stop offset="1" stopColor="#0f3c2f" />
          </linearGradient>
          <linearGradient id="pineBot" x1="180" y1="196" x2="180" y2="342" gradientUnits="userSpaceOnUse">
            <stop stopColor="#1f5e49" />
            <stop offset="1" stopColor="#0b3025" />
          </linearGradient>
          <linearGradient id="goldRibbon" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#ffe8a3" />
            <stop offset="1" stopColor="#d49b2f" />
          </linearGradient>
          <linearGradient id="trunkGrad" x1="160" y1="330" x2="200" y2="375" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6f4328" />
            <stop offset="1" stopColor="#402313" />
          </linearGradient>
        </defs>

        {/* Snow ground */}
        <ellipse cx="180" cy="376" rx="146" ry="22" fill="rgba(255, 250, 240, 0.16)" />
        <ellipse cx="180" cy="375" rx="112" ry="13" fill="rgba(255, 250, 240, 0.24)" />

        {/* Trunk */}
        <rect x="163" y="330" width="34" height="44" rx="5" fill="url(#trunkGrad)" />

        {/* Bottom tier */}
        <path
          d="M180 186L66 336C61 342 66 350 74 348C105 340 132 346 180 346C228 346 255 340 286 348C294 350 299 342 294 336L180 186Z"
          fill="url(#pineBot)"
        />
        {/* Middle tier */}
        <path
          d="M180 120L88 256C83 263 88 271 96 269C124 261 146 266 180 266C214 266 236 261 264 269C272 271 277 263 272 256L180 120Z"
          fill="url(#pineMid)"
        />
        {/* Top tier */}
        <path
          d="M180 62L115 170C110 177 115 184 123 182C142 177 156 180 180 180C204 180 218 177 237 182C245 184 250 177 245 170L180 62Z"
          fill="url(#pineTop)"
        />

        {/* Subtle snow tips */}
        <path d="M180 62L146 119C156 125 168 122 180 122C192 122 204 125 214 119L180 62Z" fill="rgba(255,252,245,0.22)" />
        <path d="M98 256C116 250 132 255 150 255" stroke="rgba(255,252,245,0.34)" strokeWidth="4" strokeLinecap="round" />
        <path d="M214 255C232 255 244 250 262 256" stroke="rgba(255,252,245,0.34)" strokeWidth="4" strokeLinecap="round" />
        <path d="M77 336C101 329 122 335 144 335" stroke="rgba(255,252,245,0.3)" strokeWidth="4" strokeLinecap="round" />
        <path d="M218 335C240 335 260 329 283 336" stroke="rgba(255,252,245,0.3)" strokeWidth="4" strokeLinecap="round" />

        {/* Garland swags */}
        <path
          d="M142 146C166 164 198 164 218 144"
          stroke="url(#goldRibbon)"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeDasharray="1 5"
        />
        <path
          d="M116 218C152 246 212 244 244 216"
          stroke="url(#goldRibbon)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeDasharray="1 6"
        />
        <path
          d="M90 298C144 332 224 328 272 296"
          stroke="url(#goldRibbon)"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeDasharray="1 6"
        />

        {/* Ornaments */}
        <g className="ornaments">
          <circle cx="152" cy="145" r="7.5" fill="#d9485c" />
          <circle cx="150" cy="142.5" r="2.2" fill="#ffd9df" opacity="0.85" />
          <circle cx="204" cy="152" r="6.5" fill="#f4c95d" />
          <circle cx="202" cy="150" r="1.8" fill="#fff7d6" opacity="0.9" />

          <circle cx="136" cy="212" r="8.5" fill="#f4c95d" />
          <circle cx="133.5" cy="209.5" r="2.4" fill="#fff7d6" opacity="0.9" />
          <circle cx="184" cy="202" r="7.5" fill="#d9485c" />
          <circle cx="181.5" cy="199.5" r="2" fill="#ffd9df" opacity="0.85" />
          <circle cx="228" cy="222" r="8.5" fill="#e86f7f" />
          <circle cx="225.5" cy="219.5" r="2.4" fill="#ffe8ec" opacity="0.85" />

          <circle cx="116" cy="296" r="9.5" fill="#d9485c" />
          <circle cx="113" cy="293" r="2.6" fill="#ffd9df" opacity="0.85" />
          <circle cx="164" cy="284" r="8.5" fill="#fff5de" />
          <circle cx="161.5" cy="281.5" r="2.2" fill="#ffffff" />
          <circle cx="212" cy="300" r="10" fill="#f4c95d" />
          <circle cx="209" cy="297" r="2.8" fill="#fff7d6" opacity="0.9" />
          <circle cx="252" cy="288" r="8.5" fill="#d9485c" />
          <circle cx="249.5" cy="285.5" r="2.2" fill="#ffd9df" opacity="0.85" />
        </g>

        {/* Twinkling fairy lights */}
        <g className="fairy-lights">
          <circle cx="172" cy="112" r="4" fill="#fff3be" className="twinkle t1" />
          <circle cx="195" cy="128" r="3.6" fill="#ffe17d" className="twinkle t2" />
          <circle cx="144" cy="172" r="3.8" fill="#ffd1dc" className="twinkle t3" />
          <circle cx="218" cy="186" r="4" fill="#fff3be" className="twinkle t1" />
          <circle cx="158" cy="236" r="4.2" fill="#ffe17d" className="twinkle t2" />
          <circle cx="202" cy="244" r="3.6" fill="#ffd1dc" className="twinkle t4" />
          <circle cx="122" cy="264" r="3.8" fill="#fff3be" className="twinkle t3" />
          <circle cx="242" cy="266" r="3.8" fill="#ffe17d" className="twinkle t1" />
          <circle cx="140" cy="316" r="4.2" fill="#ffe17d" className="twinkle t4" />
          <circle cx="186" cy="322" r="4" fill="#fff3be" className="twinkle t2" />
          <circle cx="234" cy="320" r="4.2" fill="#ffd1dc" className="twinkle t3" />
          <circle cx="96" cy="326" r="3.5" fill="#fff3be" className="twinkle t1" />
          <circle cx="268" cy="324" r="3.5" fill="#ffe17d" className="twinkle t2" />
        </g>

        {/* Topper star */}
        <circle cx="180" cy="48" r="38" fill="url(#starGlow)" className="star-pulse" />
        <path
          d="M180 20L187.4 39.2L208 40.6L192.1 53.8L197.2 73.8L180 62.6L162.8 73.8L167.9 53.8L152 40.6L172.6 39.2L180 20Z"
          fill="url(#goldRibbon)"
          stroke="#fff6d6"
          strokeWidth="1.2"
          className="star-pulse"
        />

        {/* Gifts under tree */}
        <g>
          <rect x="82" y="344" width="44" height="34" rx="5" fill="#b83a4b" />
          <rect x="100" y="344" width="8" height="34" fill="#f4c95d" />
          <rect x="82" y="357" width="44" height="7" fill="#f4c95d" />
          <path d="M104 344C96 336 89 341 96 344M104 344C112 336 119 341 112 344" stroke="#ffe8a3" strokeWidth="2.5" strokeLinecap="round" />

          <rect x="232" y="340" width="52" height="38" rx="5" fill="#e9b949" />
          <rect x="253" y="340" width="9" height="38" fill="#b83a4b" />
          <rect x="232" y="355" width="52" height="8" fill="#b83a4b" />
          <path d="M257.5 340C248 331 240 337 249 340M257.5 340C267 331 275 337 266 340" stroke="#df5b6d" strokeWidth="2.5" strokeLinecap="round" />

          <rect x="132" y="352" width="34" height="28" rx="4" fill="#fdf6e7" />
          <rect x="146" y="352" width="6" height="28" fill="#b83a4b" />
          <rect x="132" y="363" width="34" height="6" fill="#b83a4b" />
        </g>
      </svg>
      <span className="tree-hint">Archaga bosing — bayram salyuti otiladi ✨</span>
    </div>
  )
}
