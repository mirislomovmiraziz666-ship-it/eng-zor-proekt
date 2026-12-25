import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  CalendarHeart,
  Coffee,
  Flower2,
  Gift,
  Heart,
  MailOpen,
  Music,
  Send,
  ShieldCheck,
  Smile,
  Snowflake,
  Sparkles,
  Sun,
  VolumeX,
  X,
} from 'lucide-react'
import { SnowCanvas } from './components/SnowCanvas'
import type { CelebrationHandle } from './components/SnowCanvas'
import { NewYearTree } from './components/NewYearTree'
import { BirthdayCake } from './components/BirthdayCake'
import { musicBox } from './utils/musicBox'
import './App.css'

interface GiftItem {
  id: string
  ribbonLabel: string
  title: string
  description: string
  note: string
  colorClass: string
}

interface WishEntry {
  id: string
  name: string
  relation: string
  message: string
  time: string
}

const WISH_CARDS = [
  {
    icon: ShieldCheck,
    title: 'Mustahkam sog‘liq',
    text: 'Alloh sizga tog‘dek mustahkam sog‘liq, bardavom kuch-quvvat va osoyishta umr ato etsin.',
  },
  {
    icon: Sun,
    title: 'Xonadonimiz quyoshi',
    text: 'Siz bor joyda doim fayz, iliqlik va xotirjamlik bor. Yuzingizdan tabassum hech qachon arimasin.',
  },
  {
    icon: Heart,
    title: 'Cheksiz baxt va mehr',
    text: 'Farzandlaringiz va yaqinlaringizning mehri, e’zozi va hurmati sizni hamisha qurshab tursin.',
  },
  {
    icon: Flower2,
    title: 'Chiroyli lahzalar',
    text: 'Yangi yilning har bir kuni sizga yoqimli xabarlar, kichik mo‘jizalar va qalb xotirjamligini olib kelsin.',
  },
  {
    icon: Coffee,
    title: 'Osoyishta dam olish',
    text: 'Tashvishlardan yiroq, choy ustida shirin suhbatlar va qalbingiz istagan chiroyli sayohatlar ko‘p bo‘lsin.',
  },
  {
    icon: Smile,
    title: 'Uzoq va barakali umr',
    text: '100 yoshga to‘lib, nabiralaringizning yutuqlaridan quvonib, doimo baxtli bo‘lib yurishingizni tilaymiz!',
  },
]

const GIFT_BOXES: GiftItem[] = [
  {
    id: 'dinner',
    ribbonLabel: '1-sovg‘a',
    title: 'Shohona bayram dasturxoni',
    description: 'Bugun oshxonaga kirmaysiz! Sevimli taomlaringiz va bayram dasturxoni to‘liq bizning zimmamizda.',
    note: 'Amal qilish muddati: cheksiz ✨',
    colorClass: 'gift-cranberry',
  },
  {
    id: 'rest',
    ribbonLabel: '2-sovg‘a',
    title: 'Dam olish va sayohat kuni',
    description: 'Siz istagan chiroyli maskanga — tog‘ havosiga, sevimli kafega yoki sayrga birga chiqamiz.',
    note: 'Siz xohlagan kunda tayyormiz 🚗',
    colorClass: 'gift-gold',
  },
  {
    id: 'time',
    ribbonLabel: '3-sovg‘a',
    title: 'Cheksiz mehr va suhbat',
    description: 'Telefonlarni chetga qo‘yib, siz bilan uzoq vaqt choy ichib, kulib, chiroyli xotiralarni eslash kuponi.',
    note: 'Har kuni foydalanishingiz mumkin 💛',
    colorClass: 'gift-emerald',
  },
  {
    id: 'wish',
    ribbonLabel: '4-sovg‘a',
    title: 'Orzungizdagi sovg‘a',
    description: 'Yangi yil arafasida ko‘nglingiz tusagan eng chiroyli sovg‘a — sizga eng samimiy niyat bilan!',
    note: 'Doimo eng yaxshisiga loyiqsiz 🎁',
    colorClass: 'gift-pearl',
  },
]

const DEFAULT_WISHES: WishEntry[] = [
  {
    id: 'w1',
    name: 'Farzandingiz',
    relation: 'Cheksiz mehr bilan',
    message:
      'Onajonim, siz mening hayotimdagi eng katta boyligim va suyanchig‘imsiz. Tug‘ilgan kuningiz va kirib kelayotgan Yangi yil muborak bo‘lsin!',
    time: 'Bugun',
  },
  {
    id: 'w2',
    name: 'Oilangiz',
    relation: 'Barcha yaqinlaringizdan',
    message:
      'Uyingizdan doim quvonch, kulgu va baraka arimasin. Yangi 2027-yil sizga eng go‘zal sovg‘alarini olib kelsin!',
    time: 'Bugun',
  },
  {
    id: 'w3',
    name: 'Yurakdan tilak',
    relation: 'Duo va ehtirom',
    message:
      'Boshimiz omon bo‘lsin, siz doim sog‘-salomat bo‘lib, bizning baxtli kunlarimizga guvoh bo‘lib yuring!',
    time: 'Bugun',
  },
]

const STORAGE_KEY = 'onajon_bayram_tilaklari_2026'

function getNewYearCountdown() {
  const now = new Date()
  const targetYear = now.getFullYear() + 1
  const target = new Date(targetYear, 0, 1, 0, 0, 0).getTime()
  const diff = Math.max(0, target - now.getTime())

  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24)
  const minutes = Math.floor((diff / (1000 * 60)) % 60)
  const seconds = Math.floor((diff / 1000) % 60)

  return { targetYear, days, hours, minutes, seconds }
}

function pad2(value: number) {
  return String(value).padStart(2, '0')
}

export function App() {
  const celebrationRef = useRef<CelebrationHandle | null>(null)
  const [snowEnabled, setSnowEnabled] = useState(true)
  const [musicPlaying, setMusicPlaying] = useState(false)
  const [letterOpen, setLetterOpen] = useState(false)
  const [openedGifts, setOpenedGifts] = useState<string[]>([])
  const [candlesLit, setCandlesLit] = useState(true)
  const [countdown, setCountdown] = useState(() => getNewYearCountdown())

  const [wishes, setWishes] = useState<WishEntry[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved) as WishEntry[]
        if (Array.isArray(parsed) && parsed.length > 0) return parsed
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_WISHES
  })

  const [wishName, setWishName] = useState('')
  const [wishText, setWishText] = useState('')
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev))
    }, 3400)
  }

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getNewYearCountdown())
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    // Gentle welcoming sparkle burst shortly after load
    const timer = window.setTimeout(() => {
      celebrationRef.current?.fireBurst(window.innerWidth * 0.65, window.innerHeight * 0.28, 0.9)
    }, 700)
    return () => {
      window.clearTimeout(timer)
      musicBox.stop()
    }
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes))
    } catch {
      // Ignore storage errors
    }
  }, [wishes])

  const handleFireworks = () => {
    celebrationRef.current?.fireBurst(undefined, undefined, 1.4)
    showToast('Tug‘ilgan kuningiz muborak, aziz Onajon! ✨')
  }

  const toggleMusic = () => {
    if (musicPlaying) {
      musicBox.stop()
      setMusicPlaying(false)
    } else {
      musicBox.start(() => setMusicPlaying(false))
      setMusicPlaying(true)
      showToast('Bayram kuyi yangramoqda ♪')
    }
  }

  const openLetter = () => {
    setLetterOpen(true)
    celebrationRef.current?.fireBurst(window.innerWidth * 0.5, window.innerHeight * 0.35, 1.05)
  }

  const toggleGift = (id: string) => {
    setOpenedGifts((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id)
      celebrationRef.current?.fireBurst(undefined, undefined, 1.1)
      showToast('Sovg‘a ochildi! 🎁')
      return [...prev, id]
    })
  }

  const handleBlowCandles = () => {
    setCandlesLit(false)
    celebrationRef.current?.fireBurst(window.innerWidth * 0.5, window.innerHeight * 0.45, 1.55)
    showToast('Niyatingiz albatta ijobat bo‘lsin, Onajon! ✨')
  }

  const handleAddWish = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const cleanName = wishName.trim()
    const cleanText = wishText.trim()
    if (!cleanName || !cleanText) return

    const newWish: WishEntry = {
      id: `wish-${Date.now()}`,
      name: cleanName,
      relation: 'Samimiy tabrik',
      message: cleanText,
      time: 'Hozirgina',
    }

    setWishes((prev) => [newWish, ...prev])
    setWishName('')
    setWishText('')
    celebrationRef.current?.fireBurst(undefined, undefined, 1.0)
    showToast('Tilagingiz saqlandi! Rahmat 💛')
  }

  return (
    <div className="page-shell">
      <SnowCanvas ref={celebrationRef} snowEnabled={snowEnabled} />

      {/* Decorative top fairy lights */}
      <div className="garland-bar" aria-hidden="true">
        {Array.from({ length: 18 }).map((_, i) => (
          <span
            key={i}
            className={`garland-bulb bulb-${i % 4}`}
            style={{ animationDelay: `${(i % 5) * 0.35}s` }}
          />
        ))}
      </div>

      {/* Header */}
      <header className="site-header">
        <a href="#top" className="brand-mark">
          <span className="brand-icon">
            <Sparkles size={16} />
          </span>
          <span>
            <strong>25-dekabr</strong>
            <small>Onajonim uchun</small>
          </span>
        </a>

        <nav className="site-nav" aria-label="Asosiy bo‘limlar">
          <a href="#maktub">Maktub</a>
          <a href="#tilaklar">Tilaklar</a>
          <a href="#sovgalar">Sovg‘alar</a>
          <a href="#niyat">Niyat</a>
        </nav>

        <div className="header-controls">
          <button
            type="button"
            className={`icon-pill ${musicPlaying ? 'is-active' : ''}`}
            onClick={toggleMusic}
            title={musicPlaying ? 'Kuyini o‘chirish' : 'Bayram kuyini yoqish'}
            aria-label={musicPlaying ? 'Kuyini o‘chirish' : 'Bayram kuyini yoqish'}
          >
            {musicPlaying ? <Music size={16} /> : <VolumeX size={16} />}
            <span className="pill-label">{musicPlaying ? 'Kuy' : 'Musiqa'}</span>
          </button>

          <button
            type="button"
            className={`icon-pill ${snowEnabled ? 'is-active' : ''}`}
            onClick={() => setSnowEnabled((v) => !v)}
            title={snowEnabled ? 'Qorni to‘xtatish' : 'Qorni yoqish'}
            aria-label={snowEnabled ? 'Qorni to‘xtatish' : 'Qorni yoqish'}
          >
            <Snowflake size={16} />
            <span className="pill-label">Qor</span>
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="hero-section">
          <div className="hero-content">
            <div className="hero-badge">
              <CalendarHeart size={15} />
              <span>Yangi yil ostonasidagi eng go‘zal bayram · 25-dekabr</span>
            </div>

            <h1 className="hero-title">
              Tug‘ilgan kuningiz muborak,
              <span> aziz Onajon!</span>
            </h1>

            <p className="hero-subtitle">
              Qishning eng sehrli kunlarida, Yangi yil chiroqlari yonayotgan palla —
              siz dunyoga kelgan eng qutlug‘ kun. Hayotimizni mehringiz, tabassumingiz va
              duolaringiz bilan yoritib turganingiz uchun sizga ming bor rahmat!
            </p>

            <div className="hero-actions">
              <button type="button" className="btn-gold" onClick={openLetter}>
                <MailOpen size={18} />
                Tabrik maktubini ochish
              </button>
              <button type="button" className="btn-ghost" onClick={handleFireworks}>
                <Sparkles size={18} />
                Salyut otish
              </button>
            </div>

            {/* Countdown to New Year */}
            <div className="countdown-panel">
              <span className="countdown-title">
                {countdown.targetYear}-yil kirib kelishiga qolgan vaqt
              </span>
              <div className="countdown-grid">
                <div className="countdown-cell">
                  <strong>{pad2(countdown.days)}</strong>
                  <span>Kun</span>
                </div>
                <div className="countdown-cell">
                  <strong>{pad2(countdown.hours)}</strong>
                  <span>Soat</span>
                </div>
                <div className="countdown-cell">
                  <strong>{pad2(countdown.minutes)}</strong>
                  <span>Daqiqa</span>
                </div>
                <div className="countdown-cell">
                  <strong>{pad2(countdown.seconds)}</strong>
                  <span>Soniya</span>
                </div>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <NewYearTree onCelebrate={handleFireworks} />
          </div>
        </section>

        {/* Interactive Letter Section */}
        <section id="maktub" className="section-block">
          <div className="envelope-showcase">
            <div className="section-heading">
              <span className="eyebrow">Shaxsiy tabrik</span>
              <h2>Yuragimdan chiqqan samimiy so‘zlar</h2>
            </div>

            <div className="letter-preview-card">
              <div className="letter-ornament top" aria-hidden="true">
                ❄ ✦ ❄
              </div>
              <p className="letter-salutation">Mehribonim, jannatim — Onajon!</p>
              <p className="letter-excerpt">
                “Sizning har bir tabassumingiz — uyimizning nuri, har bir duoingiz — bizning
                eng katta qalqonimiz. Bugungi tug‘ilgan kuningiz ham, kirib kelayotgan Yangi
                yil ham sizga faqat sog‘liq, tinchlik va quvonch olib kelsin...”
              </p>
              <button type="button" className="wax-seal-btn" onClick={openLetter}>
                <Heart size={17} />
                To‘liq maktubni o‘qish
              </button>
              <div className="letter-ornament bottom" aria-hidden="true">
                25 · 12 · 2026
              </div>
            </div>
          </div>
        </section>

        {/* Wishes Grid */}
        <section id="tilaklar" className="section-block">
          <div className="section-heading centered">
            <span className="eyebrow">Yangi yil va tug‘ilgan kun tilaklari</span>
            <h2>Sizga eng ezgu niyatlarimiz</h2>
            <p>
              Har bir so‘z — sizga bo‘lgan cheksiz hurmat va muhabbatimizning kichik bir
              ifodasi.
            </p>
          </div>

          <div className="wishes-grid">
            {WISH_CARDS.map((card) => {
              const Icon = card.icon
              return (
                <article key={card.title} className="wish-card">
                  <div className="wish-icon">
                    <Icon size={22} />
                  </div>
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                </article>
              )
            })}
          </div>
        </section>

        {/* Interactive Gift Boxes */}
        <section id="sovgalar" className="section-block">
          <div className="section-heading centered">
            <span className="eyebrow">Bayram syurprizlari</span>
            <h2>Archa ostidagi sovg‘alarni oching</h2>
            <p>Har bir qutiga bosing — siz uchun tayyorlangan kichik va’dalar ochiladi.</p>
          </div>

          <div className="gifts-grid">
            {GIFT_BOXES.map((gift) => {
              const isOpen = openedGifts.includes(gift.id)
              return (
                <button
                  key={gift.id}
                  type="button"
                  className={`gift-card ${gift.colorClass} ${isOpen ? 'is-open' : ''}`}
                  onClick={() => toggleGift(gift.id)}
                >
                  {!isOpen ? (
                    <div className="gift-closed">
                      <span className="gift-ribbon-v" aria-hidden="true" />
                      <span className="gift-ribbon-h" aria-hidden="true" />
                      <div className="gift-badge-icon">
                        <Gift size={26} />
                      </div>
                      <span className="gift-label">{gift.ribbonLabel}</span>
                      <strong className="gift-tap">Ochish uchun bosing</strong>
                    </div>
                  ) : (
                    <div className="gift-opened">
                      <span className="gift-open-tag">{gift.ribbonLabel} ochildi</span>
                      <h3>{gift.title}</h3>
                      <p>{gift.description}</p>
                      <small>{gift.note}</small>
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </section>

        {/* Birthday Cake & Wishes Wall */}
        <section id="niyat" className="section-block split-celebration">
          <div className="cake-column">
            <div className="section-heading">
              <span className="eyebrow">Sehrli lahza</span>
              <h2>Niyat qiling, Onajon!</h2>
              <p>Bayram tortidagi shamlarni puflang — Yangi yilda barcha orzularingiz amalga oshsin.</p>
            </div>
            <BirthdayCake
              candlesLit={candlesLit}
              onBlowCandles={handleBlowCandles}
              onRelight={() => setCandlesLit(true)}
            />
          </div>

          <div className="wall-column">
            <div className="section-heading">
              <span className="eyebrow">Tabriklar devori</span>
              <h2>Yaqinlaringiz tilaklari</h2>
              <p>Bu yerga oila a’zolaringiz o‘z samimiy tabriklarini qoldirishlari mumkin.</p>
            </div>

            <form className="wish-form" onSubmit={handleAddWish}>
              <input
                type="text"
                placeholder="Ismingiz (masalan: o‘g‘lingiz, qizingiz)"
                value={wishName}
                onChange={(e) => setWishName(e.target.value)}
                maxLength={40}
                required
              />
              <textarea
                placeholder="Onajonga samimiy tilagingizni yozing..."
                value={wishText}
                onChange={(e) => setWishText(e.target.value)}
                rows={3}
                maxLength={240}
                required
              />
              <button type="submit" className="btn-gold submit-wish-btn">
                <Send size={16} />
                Tilak qoldirish
              </button>
            </form>

            <div className="wish-wall-list">
              {wishes.map((item) => (
                <article key={item.id} className="wall-item">
                  <div className="wall-item-head">
                    <div>
                      <strong>{item.name}</strong>
                      <span>{item.relation}</span>
                    </div>
                    <time>{item.time}</time>
                  </div>
                  <p>{item.message}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="footer-inner">
          <p className="footer-script">Cheksiz mehr va hurmat bilan — sizning farzandlaringiz</p>
          <p className="footer-sub">
            Tug‘ilgan kuningiz va kirib kelayotgan Yangi 2027-yilingiz muborak bo‘lsin, aziz Onajon!
          </p>
          <button type="button" className="btn-ghost" onClick={handleFireworks}>
            <Sparkles size={16} />
            Yana salyut otish
          </button>
        </div>
      </footer>

      {/* Modal Letter */}
      {letterOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="letter-modal-title"
          onClick={() => setLetterOpen(false)}
        >
          <div className="letter-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setLetterOpen(false)}
              aria-label="Yopish"
            >
              <X size={20} />
            </button>

            <div className="letter-modal-tag">🎄 25-dekabr · Tug‘ilgan kun maktubi</div>
            <h2 id="letter-modal-title">Aziz va mehribon Onajon!</h2>

            <div className="letter-body">
              <p>
                Bugun sizning tug‘ilgan kuningiz — biz uchun yilning eng yorug‘ va eng
                quvonchli bayrami. Tashqarida qish hukm surayotgan bo‘lsa ham, sizning
                mehringiz va kulguniz bilan uyimiz doim bahordek iliq va fayzli.
              </p>
              <p>
                Bizni voyaga yetkazish uchun chekkan barcha mashaqqatlaringiz, bedor
                tunlaringiz, mehrli so‘zlaringiz va cheksiz sabringiz uchun boshimizni egib
                ta’zim qilamiz.
              </p>
              <p>
                Kirib kelayotgan Yangi yil sizga avvalo mustahkam sog‘liq, ko‘ngil
                xotirjamligi, uzoq umr va bitmas-tuganmas baxt olib kelsin. Har doim
                yuzingizda tabassum porlasin, barcha ezgu niyatlaringiz ro‘yobga chiqsin.
              </p>
              <p className="letter-sign">
                Sizni juda-juda yaxshi ko‘ramiz, Onajon!
                <br />
                <strong>— Farzandlaringiz</strong>
              </p>
            </div>

            <div className="letter-modal-footer">
              <button
                type="button"
                className="btn-gold"
                onClick={() => {
                  celebrationRef.current?.fireBurst(undefined, undefined, 1.4)
                  setLetterOpen(false)
                }}
              >
                <Heart size={17} />
                Rahmat, bayramga qaytish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="toast-pill" role="status">
          <Sparkles size={15} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}

export default App
