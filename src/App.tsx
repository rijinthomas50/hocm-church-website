import { NavLink, Route, BrowserRouter, Routes } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import type { PropsWithChildren } from 'react'
import './App.css'

type IconProps = { className?: string }

function CrossIcon({ className = 'preview-icon' }: IconProps) { return <svg className={className} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M8 7h8M5 11h14" /></svg> }
function ClockIcon({ className = 'preview-icon' }: IconProps) { return <svg className={className} viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg> }
function ImageIcon({ className = 'preview-icon' }: IconProps) { return <svg className={className} viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.5" /><path d="M4 17l5-4 3 2 4-5 5 7" /></svg> }

const backgroundVideoUrl = new URL('../bg_videos/shooting_stars_bg.mp4', import.meta.url).href

function BackgroundVideo() {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    video.playbackRate = 0.8
  }, [])

  return <div className="preview-background" aria-hidden="true">
    <video ref={videoRef} className="preview-background__video" autoPlay muted loop playsInline preload="metadata" tabIndex={-1}>
      <source src={backgroundVideoUrl} type="video/mp4" />
    </video>
  </div>
}

function Layout({ children }: PropsWithChildren) {
  const nav = [['/', 'Home'], ['/about', 'About'], ['/worship', 'Worship'], ['/ministries', 'Ministries'], ['/media', 'Media'], ['/visit', 'Visit']] as const
  return <div className="preview-root">
    <header className="preview-header">
      <NavLink className="preview-header__brand" to="/" aria-label="Church home">
        <span className="preview-header__logo"><CrossIcon /></span>
        <span className="preview-brandline">Mar Barsouma Hermon Orthodox Syrian Church<small>Makkulam, Pathanapuram</small></span>
      </NavLink>
      <div className="preview-header__actions"><span className="preview-language">EN · മലയാളം</span><NavLink className="preview-btn preview-btn--secondary" to="/visit">Contact</NavLink></div>
    </header>
    <nav className="preview-nav" aria-label="Main navigation">
      {nav.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `preview-nav__link${isActive ? ' preview-nav__link--active' : ''}`}>{label}</NavLink>)}
    </nav>
    <main className="preview-main">{children}</main>
    <footer className="preview-footer"><span>© 2026 Mar Barsouma Hermon Orthodox Syrian Church</span><span><NavLink to="/visit">Makkulam, Pathanapuram</NavLink> · English · മലയാളം</span></footer>
  </div>
}

function Home() {
  return <Layout>
    <section className="preview-hero"><div className="preview-hero__eyebrow">Good Day · Everyone is welcome</div><h1 className="preview-hero__title">Come and share in worship, fellowship, and grace.</h1><p className="preview-hero__subtitle">Mar Barsouma Hermon Orthodox Syrian Church welcomes you to our heavenly home.</p><div className="preview-hero__actions"><NavLink className="preview-btn preview-btn--on-primary" to="/visit">Plan your visit</NavLink><NavLink className="preview-btn preview-btn--ghost" to="/worship">View service times</NavLink></div></section>
    <section className="preview-kpi-row"><article className="preview-kpi"><div className="preview-kpi__label">Holy Qurbana</div><div className="preview-kpi__value">8:00 AM</div><div className="preview-card__meta"><ClockIcon /> Main Church</div></article><article className="preview-kpi"><div className="preview-kpi__label">Next gathering</div><div className="preview-kpi__value">29 Dec</div><div className="preview-card__meta">Parish Day Celebration</div></article></section>
    <section><div className="preview-section-heading"><h2>What’s happening</h2><NavLink className="preview-header__action" to="/ministries">View parish calendar</NavLink></div><div className="preview-grid"><article className="preview-card"><span className="preview-badge preview-badge--success"><span className="preview-badge__dot" />Youth</span><h3 className="preview-card__title">Youth Fellowship</h3><p className="preview-card__body">Sunday at 5:00 PM · Community Hall</p><p className="preview-card__meta">Malayalam</p></article><article className="preview-card"><span className="preview-badge"><span className="preview-badge__dot" />Formation</span><h3 className="preview-card__title">Sunday School</h3><p className="preview-card__body">Sunday at 9:30 AM · Parish Hall</p><p className="preview-card__meta">Children</p></article><article className="preview-card"><span className="preview-badge preview-badge--warning"><span className="preview-badge__dot" />Celebration</span><h3 className="preview-card__title">Parish Day Celebration</h3><p className="preview-card__body">29 December · Church Grounds</p><p className="preview-card__meta">Malayalam and English</p></article></div></section>
  </Layout>
}

function About() {
  return <Layout><section className="preview-hero"><div className="preview-hero__eyebrow">Our community</div><h1 className="preview-hero__title">Faith shaped by worship, service, and fellowship.</h1><p className="preview-hero__subtitle">A welcoming Orthodox parish in Makkulam, Pathanapuram, Kerala.</p></section><section className="preview-two-column"><div className="preview-media-placeholder preview-media-placeholder--tall"><div className="preview-media-placeholder__label"><ImageIcon className="preview-icon preview-icon--lg" />Parish community photograph</div></div><div className="preview-card"><span className="preview-badge">Our mission</span><h2>Worship · Fellowship · Service</h2><p className="preview-card__body">We nurture Christ-centred life through Orthodox liturgy, formation, pastoral care, and service across every generation.</p><div className="preview-list"><div className="preview-list__row"><strong><CrossIcon />Vicar</strong><span>Rev. Fr. [Name]</span></div><div className="preview-list__row"><strong><CrossIcon />Assistant Vicar</strong><span>Rev. Fr. [Name]</span></div><div className="preview-list__row"><strong><CrossIcon />Parish Secretary</strong><span>[Name]</span></div><div className="preview-list__row"><strong><CrossIcon />Community Leader</strong><span>[Name]</span></div></div></div></section><section className="preview-grid"><article className="preview-card"><h3 className="preview-card__title">Our worship</h3><p className="preview-card__body">Christ-centred liturgy in English and Malayalam.</p></article><article className="preview-card"><h3 className="preview-card__title">Our fellowship</h3><p className="preview-card__body">A welcoming community across ages and families.</p></article><article className="preview-card"><h3 className="preview-card__title">Our service</h3><p className="preview-card__body">Practical care and formation rooted in faith.</p></article></section></Layout>
}

function Worship() {
  return <Layout><section className="preview-hero"><div className="preview-hero__eyebrow">Worship & sacraments</div><h1 className="preview-hero__title">Weekly service schedule</h1><p className="preview-hero__subtitle">Join our English and Malayalam worship gatherings.</p></section><div className="preview-tabs" aria-label="Worship sections"><span className="preview-tabs__tab preview-tabs__tab--active">Regular services</span><NavLink className="preview-tabs__tab" to="/ministries">Feast calendar</NavLink><NavLink className="preview-tabs__tab" to="/visit">First visit</NavLink></div><div className="preview-table-wrap"><table className="preview-table"><thead><tr><th>Service</th><th>Time</th><th>Language</th><th>Location</th></tr></thead><tbody><tr><td>Saturday Evening Prayer</td><td>6:00 PM</td><td>Malayalam</td><td>Main Church</td></tr><tr><td>Sunday Holy Qurbana</td><td>10:30 AM</td><td>Malayalam</td><td>Main Church</td></tr><tr><td>Wednesday Evening Prayer</td><td>6:30 PM</td><td>English</td><td>Chapel</td></tr></tbody></table></div><section className="preview-grid"><article className="preview-card"><ClockIcon className="preview-icon preview-icon--lg" /><h3 className="preview-card__title">Arrive a little early</h3><p className="preview-card__body">Arrive 15 minutes before the service.</p></article><article className="preview-card"><svg className="preview-icon preview-icon--lg" viewBox="0 0 24 24"><path d="M4 20V8l8-5 8 5v12M9 20v-7h6v7M3 20h18" /></svg><h3 className="preview-card__title">Main entrance</h3><p className="preview-card__body">Use the welcome entrance in Makkulam.</p></article><article className="preview-card"><CrossIcon className="preview-icon preview-icon--lg" /><h3 className="preview-card__title">Liturgical guidance</h3><p className="preview-card__body">An usher will help you find your place.</p></article></section><div className="preview-error" role="alert"><div className="preview-error__icon"><svg className="preview-icon preview-icon--lg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></svg></div><div className="preview-error__copy"><strong>Feast calendar could not be loaded</strong><span>Regular service times above remain available.</span></div><NavLink className="preview-btn preview-btn--secondary" to="/worship">Retry</NavLink></div></Layout>
}

function Ministries() {
  const cards = [
    ['Choir', 'Friday 7:00 PM · Adults', 'success', 'music'], ['Youth Fellowship', 'Sunday 5:00 PM · Ages 13–25 · Malayalam', 'warning', 'people'], ['Sunday School', 'Sunday 9:30 AM · Children', 'neutral', 'church'], ['Parish Day Celebration', '29 December · Church Grounds · All ages', 'success', 'calendar'],
  ] as const
  return <Layout><div className="preview-section-heading"><div><div className="preview-hero__eyebrow">Serve · gather · grow</div><h1>Ministries &amp; events</h1></div><NavLink className="preview-header__action" to="/visit">Contact the parish office</NavLink></div><div className="preview-tabs" aria-label="Activity sections"><span className="preview-tabs__tab preview-tabs__tab--active">Upcoming</span><span className="preview-tabs__tab">Ministries</span><span className="preview-tabs__tab">Community leaders</span></div><section className="preview-grid">{cards.map(([title, body, status]) => <article className="preview-card" key={title}><div className="preview-card__media"><CrossIcon className="preview-icon preview-icon--lg" /></div><span className={`preview-badge${status === 'success' ? ' preview-badge--success' : status === 'warning' ? ' preview-badge--warning' : ''}`}>{title === 'Choir' ? 'Active' : title === 'Youth Fellowship' ? 'Upcoming' : title === 'Sunday School' ? 'Active' : 'Confirmed'}</span><h3 className="preview-card__title">{title}</h3><p className="preview-card__body">{body}</p></article>)}</section><section className="preview-empty"><div className="preview-empty__icon"><svg className="preview-icon preview-icon--lg" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18M8 14h3M14 14h3" /></svg></div><strong>No more events this month</strong><span>Check back for new parish announcements.</span><NavLink className="preview-btn preview-btn--secondary" to="/media">Browse parish media</NavLink></section></Layout>
}

function Media() {
  return <Layout><section className="preview-hero"><div className="preview-hero__eyebrow">Latest message</div><h1 className="preview-hero__title">Walking in Grace</h1><p className="preview-hero__subtitle">Parish Vicar · 20 December 2026 · English</p><div className="preview-hero__actions"><NavLink className="preview-btn preview-btn--on-primary" to="/media">▶ Play message</NavLink><NavLink className="preview-btn preview-btn--ghost" to="/media">Read transcript</NavLink></div></section><div className="preview-section-heading"><h2>Parish archive</h2><p>Priestly messages and homilies</p></div><section className="preview-card-grid"><article className="preview-card"><div className="preview-skeleton-row"><div className="preview-media-placeholder"><span>▶</span></div><div className="preview-skeleton-stack"><div className="preview-skeleton preview-skeleton--title" /><div className="preview-skeleton preview-skeleton--text" /><div className="preview-skeleton preview-skeleton--text-short" /></div></div><h3 className="preview-card__title">Loading Malayalam message</h3><p className="preview-card__meta">Media archive · 13 December 2026</p></article><article className="preview-card"><div className="preview-card__media"><span>▶</span></div><span className="preview-badge preview-badge--neutral">Malayalam</span><h3 className="preview-card__title">പ്രകാശത്തിൻ്റെയും പ്രത്യാശയുടെയും ദൂതൻ</h3><p className="preview-card__meta">Parish Vicar · 13 December 2026</p></article><article className="preview-card"><div className="preview-card__media"><span>▶</span></div><span className="preview-badge">English</span><h3 className="preview-card__title">Advent Hope</h3><p className="preview-card__meta">Assistant Vicar · 6 December 2026</p></article></section></Layout>
}

function Visit() {
  return <Layout><section className="preview-hero"><div className="preview-hero__eyebrow">Welcome</div><h1 className="preview-hero__title">Planning your first visit</h1><p className="preview-hero__subtitle">Join us 15 minutes before a service for a relaxed welcome.</p></section><section className="preview-two-column"><div className="preview-map"><div className="preview-media-placeholder__label"><svg className="preview-icon preview-icon--lg" viewBox="0 0 24 24"><path d="M12 21s7-7 7-12a7 7 0 10-14 0c0 5 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>Map · Makkulam, Pathanapuram</div></div><div className="preview-card"><span className="preview-badge">Visit details</span><h2>Mar Barsouma Hermon Orthodox Syrian Church</h2><address className="preview-address">Makkulam, Pathanapuram, Kerala, India</address><div className="preview-list"><div className="preview-list__row"><strong><ClockIcon />Service arrival</strong><span>15 minutes before service</span></div><div className="preview-list__row"><strong>Accessibility</strong><span>Step-free entrance and seating to confirm</span></div><div className="preview-list__row"><strong>Office hours</strong><span>To be confirmed</span></div><div className="preview-list__row"><strong>Contact</strong><span>Phone and email to be confirmed</span></div></div></div></section><section className="preview-form"><div className="preview-section-heading"><div><span className="preview-badge">Parish office</span><h2>Contact us</h2></div><span className="preview-card__meta">English · മലയാളം</span></div><div className="preview-form__field"><label className="preview-form__label" htmlFor="name">Name</label><input className="preview-form__input" id="name" defaultValue="Your name" /></div><div className="preview-form__field"><label className="preview-form__label" htmlFor="email">Email</label><input className="preview-form__input" id="email" defaultValue="name@example.com" /></div><div className="preview-form__field"><label className="preview-form__label" htmlFor="message">Message</label><textarea className="preview-form__textarea" id="message" defaultValue="How can we help?" /></div><div className="preview-form__actions"><NavLink className="preview-btn preview-btn--secondary" to="/worship">View service times</NavLink><NavLink className="preview-btn preview-btn--primary" to="/visit">Send message</NavLink></div></section></Layout>
}

function App() {
  const [showIntro, setShowIntro] = useState(true)

  useEffect(() => {
    const timeout = window.setTimeout(() => setShowIntro(false), 3300)
    return () => window.clearTimeout(timeout)
  }, [])

  return <BrowserRouter>
    <BackgroundVideo />
    <div className={`preview-site${showIntro ? ' preview-site--intro' : ''}`} inert={showIntro}>
      <Routes><Route path="/" element={<Home />} /><Route path="/about" element={<About />} /><Route path="/worship" element={<Worship />} /><Route path="/ministries" element={<Ministries />} /><Route path="/media" element={<Media />} /><Route path="/visit" element={<Visit />} /><Route path="*" element={<Home />} /></Routes>
    </div>
    {showIntro && <div className="preview-intro" role="status" aria-live="polite">
      <div className="preview-intro__copy">
        <h1 className="preview-intro__title">Mar Barsouma Hermon Orthodox Syrian Church</h1>
        <p className="preview-intro__location">Makkulam, Pathanapuram</p>
      </div>
    </div>}
  </BrowserRouter>
}
export default App
