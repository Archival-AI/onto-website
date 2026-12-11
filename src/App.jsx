// App.jsx — shell, menu, page swap, tweaks
import React, { useState, useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { NAV } from './data'
import { ROUTES, NOT_FOUND, routeIdForPath } from './routes'
import { useTweaks, TweaksPanel, TweakSection, TweakRadio } from './tweaks-panel'
import { Home, Portfolio, Blog, Manifesto, About, Contact, BEL, NotFound } from './pages'
import ontoLogo from '../assets/onto-logo.png'
import iconOutline from '../assets/Icon-Outline-Black.png'
import { installSoundUnlock, playWhoosh, playTick, soundEnabled, setSoundEnabled, onSoundChange } from './sound'

/* Small speaker toggle for the menu sounds (choice is remembered) */
function SoundToggle({ tabIndex }) {
  const [on, setOn] = useState(soundEnabled)
  useEffect(() => onSoundChange(setOn), [])
  return (
    <button
      type="button"
      className="sound-toggle"
      aria-pressed={on}
      aria-label="Menu sounds"
      title={on ? 'Sound on' : 'Sound off'}
      tabIndex={tabIndex}
      onClick={() => setSoundEnabled(!on)}
    >
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none" />
        {on
          ? <><path d="M15.5 9a4 4 0 0 1 0 6" /><path d="M18 6.5a7.5 7.5 0 0 1 0 11" /></>
          : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
      </svg>
    </button>
  )
}

/* Menu entry as a real link (new tab, copy link, back/forward all work) */
function NavTo({ item, active, onNavigate, ...rest }) {
  if (item.external) return <a href={item.external} target="_blank" rel="noopener noreferrer" {...rest} />
  return (
    <Link
      to={ROUTES[item.id].path}
      aria-current={active ? 'page' : undefined}
      onClick={(e) => {
        // Leave modified clicks (open in new tab/window) to the browser
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        onNavigate()
      }}
      {...rest}
    />
  )
}

const TWEAK_DEFAULTS = {
  typeScale: 'default',
  logoTreatment: 'inline',
  trigger: 'hover',
  showProducts: true,
}

export default function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS)
  const { pathname } = useLocation()
  const active = routeIdForPath(pathname) || 'notfound'
  const [prev, setPrev] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const toggleRef = useRef(null)
  const panelRef = useRef(null)
  const stageRef = useRef(null)

  const collapsed = active !== 'home' && !menuOpen

  // Menu sounds: unlock audio on the first gesture; whoosh whenever a menu opens or closes
  useEffect(() => installSoundUnlock(), [])
  const menuWasOpen = useRef({ desk: menuOpen, mobile: mobileOpen })
  useEffect(() => {
    const was = menuWasOpen.current
    if (menuOpen !== was.desk) playWhoosh(menuOpen)
    else if (mobileOpen !== was.mobile) playWhoosh(mobileOpen)
    menuWasOpen.current = { desk: menuOpen, mobile: mobileOpen }
  }, [menuOpen, mobileOpen])

  // Mobile overlay menu: lock scroll, make page inert, trap focus, Esc to close,
  // and hand focus back to the menu button when it closes.
  useEffect(() => {
    if (!mobileOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const stage = stageRef.current
    if (stage) stage.setAttribute('inert', '')
    const panel = panelRef.current
    const items = () => Array.from(panel.querySelectorAll('button, a[href]'))
    const first = items()[0]
    if (first) first.focus()

    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); setMobileOpen(false); return }
      if (e.key !== 'Tab') return
      const trap = [toggleRef.current, ...items()].filter(Boolean)
      const i = trap.indexOf(document.activeElement)
      e.preventDefault()
      if (e.shiftKey) trap[(i <= 0 ? trap.length : i) - 1].focus()
      else trap[(i + 1) % trap.length].focus()
    }
    const mq = window.matchMedia('(min-width: 768px)')
    const onMq = () => { if (mq.matches) setMobileOpen(false) }
    document.addEventListener('keydown', onKey)
    mq.addEventListener('change', onMq)
    return () => {
      document.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onMq)
      document.body.style.overflow = prevOverflow
      if (stage) stage.removeAttribute('inert')
      if (toggleRef.current) toggleRef.current.focus()
    }
  }, [mobileOpen])

  // Page swap: whenever the URL's page changes (link, back/forward), cross-fade from the old one
  const lastActive = useRef(active)
  useEffect(() => {
    if (lastActive.current === active) return
    setPrev(lastActive.current)
    lastActive.current = active
    setMenuOpen(false)
    setMobileOpen(false)
    const timer = setTimeout(() => setPrev(null), 600)
    return () => clearTimeout(timer)
  }, [active])

  // Per-page <title> and description (the build also bakes these into each page's HTML)
  useEffect(() => {
    const meta = ROUTES[active] || NOT_FOUND
    document.title = meta.title
    const desc = document.querySelector('meta[name="description"]')
    if (desc) desc.setAttribute('content', meta.description)
  }, [active])

  const closeMenus = () => { setMenuOpen(false); setMobileOpen(false) }

  const renderPage = (id) => {
    switch (id) {
      case 'home':      return <Home tweaks={t} />
      case 'bel':       return <BEL />
      case 'portfolio': return <Portfolio />
      case 'blog':      return <Blog />
      case 'manifesto': return <Manifesto />
      case 'about':     return <About />
      case 'contact':   return <Contact />
      case 'notfound':  return <NotFound />
      default:          return null
    }
  }

  return (
    <div className={`app ${collapsed ? 'collapsed' : ''}`}>
      {/* Mobile menu button (< 768px) — fixed top-left; morphs into an X */}
      <button
        ref={toggleRef}
        type="button"
        className={`mobile-toggle ${mobileOpen ? 'is-open' : ''}`}
        aria-expanded={mobileOpen}
        aria-controls="mobile-menu"
        aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        onClick={() => setMobileOpen(o => !o)}
      >
        <span className="mt-icon" aria-hidden="true">
          {mobileOpen
            ? <span className="mt-x">✕</span>
            : <img src={iconOutline} alt="" />}
        </span>
        <span className="mt-lbl" aria-hidden="true">{mobileOpen ? 'Close' : 'Menu'}</span>
      </button>

      {/* Mobile overlay — sits ON TOP of the content, never pushes it */}
      <div className={`mobile-overlay ${mobileOpen ? 'is-open' : ''}`}>
        <div className="mobile-backdrop" onClick={() => setMobileOpen(false)} aria-hidden="true" />
        <nav id="mobile-menu" ref={panelRef} className="mobile-panel" aria-label="Main" aria-hidden={!mobileOpen}>
          <ol>
            {NAV.map(n => (
              <li key={n.id}>
                <NavTo
                  item={n}
                  active={active === n.id}
                  onNavigate={closeMenus}
                  className={`mobile-link ${active === n.id ? 'active' : ''}`}
                  tabIndex={mobileOpen ? 0 : -1}
                >
                  {n.id === 'home'
                    ? <img src={ontoLogo} alt="onto — Home" />
                    : <span>{n.label.toUpperCase()}</span>}
                </NavTo>
              </li>
            ))}
          </ol>
          <div className="mobile-foot">
            <div className="mobile-foot-row">
              <a href="https://www.linkedin.com/company/onto-fi/" target="_blank" rel="noreferrer" aria-label="LinkedIn" tabIndex={mobileOpen ? 0 : -1}>
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                  <path d="M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.22 8h4.56v14H.22V8zm7.34 0h4.37v1.92h.06c.61-1.15 2.1-2.36 4.32-2.36 4.62 0 5.47 3.04 5.47 7v7.44h-4.56v-6.6c0-1.57-.03-3.6-2.2-3.6-2.2 0-2.54 1.72-2.54 3.49V22H7.56V8z"/>
                </svg>
              </a>
              <SoundToggle tabIndex={mobileOpen ? 0 : -1} />
            </div>
            <div className="copy">© 2026 Dasein AI Oy</div>
          </div>
        </nav>
      </div>
      <nav
        className="menu"
        onMouseEnter={() => active !== 'home' && setMenuOpen(true)}
        onMouseLeave={() => active !== 'home' && setMenuOpen(false)}
      >
        {/* Collapsed strip — shown on inner pages when menu is closed */}
        <div className="collapsed-stack" role="button" aria-label="Open menu">
          <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:8}}>
            <img src={iconOutline} alt="menu icon" style={{width:50,height:'auto',display:'block',marginBottom:4}} />
            <span className="lbl">Menu</span>
          </div>
        </div>

        {/* Full nav list */}
        <ol>
          {NAV.map(n => {
            const isLogo = n.id === 'home'
            return (
              <li key={n.id}>
                <NavTo
                  item={n}
                  active={active === n.id}
                  onNavigate={closeMenus}
                  className={`nav-item ${isLogo ? 'nav-logo' : ''} ${active === n.id ? 'active' : ''}`}
                  onMouseEnter={playTick}
                  title={n.label}
                >
                  {isLogo
                    ? <img src={ontoLogo} alt="onto" />
                    : <span className="name">{n.label.toUpperCase()}</span>}
                </NavTo>
              </li>
            )
          })}
        </ol>

        <div className="foot">
          <div className="socials">
            <a href="https://www.linkedin.com/company/onto-fi/" target="_blank" rel="noreferrer" aria-label="LinkedIn">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.22 8h4.56v14H.22V8zm7.34 0h4.37v1.92h.06c.61-1.15 2.1-2.36 4.32-2.36 4.62 0 5.47 3.04 5.47 7v7.44h-4.56v-6.6c0-1.57-.03-3.6-2.2-3.6-2.2 0-2.54 1.72-2.54 3.49V22H7.56V8z"/>
              </svg>
            </a>
            {/* 
            <a href="https://github.com/Archival-AI" target="_blank" rel="noreferrer" aria-label="GitHub">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-2.07c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.27-1.69-1.27-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.76 2.69 1.25 3.34.96.1-.74.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.18-3.1-.12-.3-.51-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 015.79 0c2.21-1.49 3.18-1.18 3.18-1.18.62 1.59.23 2.75.11 3.05.74.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.41-5.25 5.69.41.35.78 1.05.78 2.13v3.16c0 .31.21.66.79.55C20.21 21.39 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5z"/>
              </svg>
            </a>*/}
            <SoundToggle />
          </div>
          <div className="copy">© 2026 Dasein AI Oy</div>
        </div>
      </nav>

      <main className="stage" ref={stageRef}>
        {prev && prev !== active && (
          <div className="page-slot out" key={`prev-${prev}`}>
            {renderPage(prev)}
          </div>
        )}
        <div className="page-slot in" key={`cur-${active}`}>
          {renderPage(active)}
        </div>
      </main>

      <TweaksPanel title="Tweaks">
        <TweakSection label="Home — typography" />
        <TweakRadio label="Type scale" value={t.typeScale}
          options={['quiet', 'default', 'monumental']}
          onChange={v => setTweak('typeScale', v)} />
        <TweakSection label="Home — logo treatment" />
        <TweakRadio label="Layout" value={t.logoTreatment}
          options={['inline', 'stacked', 'mark']}
          onChange={v => setTweak('logoTreatment', v)} />
        <TweakSection label="Word morph" />
        <TweakRadio label="Trigger" value={t.trigger}
          options={['hover', 'auto', 'click']}
          onChange={v => setTweak('trigger', v)} />
      </TweaksPanel>
    </div>
  )
}
