/* eslint-disable react-hooks/set-state-in-effect */
'use client'

import React, { useEffect, useState, useMemo, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import {
  LogIn,
  Home,
  ArrowRight,
  Sparkles,
  ShieldCheck,
} from 'lucide-react'

// ─── Constants ────────────────────────────────────────────────────────────────
const SCHOOL_NAME = 'Vincollins Schools'
const PORTAL_LABEL = 'School Portal'
const TAGLINE = 'Geared Towards Excellence'
const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? '2.4.0'
const SESSION_KEY = 'vinc-school-splash-seen'

type SplashStage = 'intro' | 'choice' | 'exit' | 'done'
type ExitTarget = 'home' | 'portal'

export interface AppLaunchSplashProps {
  children: React.ReactNode
  onLogin?: () => void
  onGoHome?: () => void
}

// ─── Curated Floating Emoji Orbs for Stage 1 (Intro / Floating Stage) ─────────
const STAGE_ONE_EMOJIS = [
  {
    emoji: '🎓',
    label: 'Excellence',
    pos: 'top-[8%] left-[6%] sm:left-[11%]',
    size: 'w-12 h-12 text-2xl',
    anim: 'floatOrbA 4.6s ease-in-out infinite',
    delay: '0.1s',
    glow: 'rgba(201, 168, 76, 0.35)',
  },
  {
    emoji: '🚀',
    label: 'Future Ready',
    pos: 'top-[8%] right-[6%] sm:right-[11%]',
    size: 'w-12 h-12 text-2xl',
    anim: 'floatOrbB 5.2s ease-in-out infinite',
    delay: '0.18s',
    glow: 'rgba(201, 168, 76, 0.35)',
  },
  {
    emoji: '📚',
    label: 'Knowledge',
    pos: 'top-[36%] left-[4%] sm:left-[8%]',
    size: 'w-11 h-11 text-xl',
    anim: 'floatOrbC 4.9s ease-in-out infinite',
    delay: '0.24s',
    glow: 'rgba(56, 189, 248, 0.3)',
  },
  {
    emoji: '🎨',
    label: 'Creativity',
    pos: 'top-[34%] right-[4%] sm:right-[8%]',
    size: 'w-11 h-11 text-xl',
    anim: 'floatOrbA 5.5s ease-in-out infinite',
    delay: '0.28s',
    glow: 'rgba(244, 114, 182, 0.3)',
  },
  {
    emoji: '🎒',
    label: 'School Life',
    pos: 'bottom-[22%] left-[6%] sm:left-[11%]',
    size: 'w-11 h-11 text-xl',
    anim: 'floatOrbB 4.4s ease-in-out infinite',
    delay: '0.34s',
    glow: 'rgba(178, 34, 52, 0.35)',
  },
  {
    emoji: '🏆',
    label: 'Champions',
    pos: 'bottom-[20%] right-[6%] sm:right-[11%]',
    size: 'w-11 h-11 text-xl',
    anim: 'floatOrbC 5.1s ease-in-out infinite',
    delay: '0.38s',
    glow: 'rgba(201, 168, 76, 0.4)',
  },
  {
    emoji: '✏️',
    label: 'Early Learning',
    pos: 'bottom-[9%] left-[13%] sm:left-[18%]',
    size: 'w-9 h-9 text-lg',
    anim: 'floatOrbA 4.8s ease-in-out infinite',
    delay: '0.42s',
    glow: 'rgba(56, 189, 248, 0.25)',
  },
  {
    emoji: '🌟',
    label: 'Bright Minds',
    pos: 'bottom-[9%] right-[13%] sm:right-[18%]',
    size: 'w-9 h-9 text-lg',
    anim: 'floatOrbB 4.3s ease-in-out infinite',
    delay: '0.46s',
    glow: 'rgba(201, 168, 76, 0.35)',
  },
]

// ─── Curated Floating Emoji Orbs for Stage 2 (Choice Stage) ───────────────────
const STAGE_TWO_EMOJIS = [
  {
    emoji: '🎓',
    label: 'Excellence',
    pos: 'top-[7%] left-[7%] sm:left-[12%]',
    size: 'w-12 h-12 text-2xl',
    anim: 'floatOrbA 4.6s ease-in-out infinite',
    delay: '0.05s',
    glow: 'rgba(201, 168, 76, 0.35)',
  },
  {
    emoji: '📚',
    label: 'Knowledge',
    pos: 'top-[8%] right-[7%] sm:right-[12%]',
    size: 'w-12 h-12 text-2xl',
    anim: 'floatOrbB 5.2s ease-in-out infinite',
    delay: '0.15s',
    glow: 'rgba(56, 189, 248, 0.3)',
  },
  {
    emoji: '🎨',
    label: 'Creativity',
    pos: 'top-[28%] left-[4%] sm:left-[8%]',
    size: 'w-10 h-10 text-xl',
    anim: 'floatOrbC 4.9s ease-in-out infinite',
    delay: '0.25s',
    glow: 'rgba(244, 114, 182, 0.3)',
  },
  {
    emoji: '🚀',
    label: 'Future Ready',
    pos: 'top-[27%] right-[4%] sm:right-[8%]',
    size: 'w-10 h-10 text-xl',
    anim: 'floatOrbA 5.5s ease-in-out infinite',
    delay: '0.2s',
    glow: 'rgba(201, 168, 76, 0.35)',
  },
  {
    emoji: '🎒',
    label: 'School Life',
    pos: 'bottom-[24%] left-[5%] sm:left-[10%]',
    size: 'w-11 h-11 text-xl',
    anim: 'floatOrbB 4.4s ease-in-out infinite',
    delay: '0.3s',
    glow: 'rgba(178, 34, 52, 0.35)',
  },
  {
    emoji: '🏆',
    label: 'Champions',
    pos: 'bottom-[23%] right-[5%] sm:right-[10%]',
    size: 'w-11 h-11 text-xl',
    anim: 'floatOrbC 5.1s ease-in-out infinite',
    delay: '0.35s',
    glow: 'rgba(201, 168, 76, 0.4)',
  },
  {
    emoji: '✏️',
    label: 'Early Learning',
    pos: 'bottom-[10%] left-[14%] sm:left-[18%]',
    size: 'w-9 h-9 text-lg',
    anim: 'floatOrbA 4.8s ease-in-out infinite',
    delay: '0.4s',
    glow: 'rgba(56, 189, 248, 0.25)',
  },
  {
    emoji: '🌟',
    label: 'Bright Minds',
    pos: 'bottom-[10%] right-[14%] sm:right-[18%]',
    size: 'w-9 h-9 text-lg',
    anim: 'floatOrbB 4.3s ease-in-out infinite',
    delay: '0.45s',
    glow: 'rgba(201, 168, 76, 0.35)',
  },
]

export function AppLaunchSplash({
  children,
  onLogin,
  onGoHome,
}: AppLaunchSplashProps) {
  const router = useRouter()

  const [isAppLaunch, setIsAppLaunch] = useState(false)
  const [stage, setStage] = useState<SplashStage>('intro')
  const [exitTarget, setExitTarget] = useState<ExitTarget | null>(null)
  const [imgSrc, setImgSrc] = useState('/images/logo.png')

  // Helper to unlock the pre-paint curtain when splash is finished
  const releasePrePaintCurtain = useCallback(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.removeAttribute('data-vinc-splash')
    }
  }, [])

  // Check if this is an installed app launch or ?launch=app test
  useEffect(() => {
    if (typeof window === 'undefined') return

    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      document.referrer.includes('android-app://')

    // Read directly from window.location.search to prevent Next.js SSR/prerender bailout
    const urlParams = new URLSearchParams(window.location.search)
    const isLaunchParam = urlParams.get('launch') === 'app'
    const hasPresetCurtain =
      document.documentElement.getAttribute('data-vinc-splash') === 'active'
    const hasSeenThisSession = window.sessionStorage.getItem(SESSION_KEY) === '1'

    const shouldRunSplash =
      isLaunchParam || hasPresetCurtain || (isStandalone && !hasSeenThisSession)

    if (shouldRunSplash) {
      document.documentElement.setAttribute('data-vinc-splash', 'active')
      setIsAppLaunch(true)
      window.sessionStorage.setItem(SESSION_KEY, '1')

      // Clean ?launch=app param from browser address bar
      if (isLaunchParam) {
        const url = new URL(window.location.href)
        url.searchParams.delete('launch')
        window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''))
      }
    } else {
      releasePrePaintCurtain()
    }
  }, [releasePrePaintCurtain])

  // Transition: Stage 1 (Intro) -> Stage 2 (Choice) in 3.4 seconds
  useEffect(() => {
    if (!isAppLaunch || stage !== 'intro') return

    const timer = setTimeout(() => {
      setStage('choice')
    }, 3400)

    return () => clearTimeout(timer)
  }, [isAppLaunch, stage])

  const handleChoice = useCallback((target: ExitTarget) => {
    setExitTarget(target)
    setStage('exit')
  }, [])

  // Execute clean navigation upon choice exit without flashing home hero image
  useEffect(() => {
    if (stage !== 'exit') return

    if (exitTarget === 'portal') {
      if (onLogin) onLogin()
      else router.push('/portal')
    } else {
      if (onGoHome) onGoHome()
      else router.replace('/')
    }

    const timer = setTimeout(() => {
      setStage('done')
      releasePrePaintCurtain()
    }, 420)

    return () => clearTimeout(timer)
  }, [stage, exitTarget, onLogin, onGoHome, router, releasePrePaintCurtain])

  // Safety cleanup on unmount
  useEffect(() => {
    return () => releasePrePaintCurtain()
  }, [releasePrePaintCurtain])

  const schoolLetters = useMemo(() => Array.from(SCHOOL_NAME), [])

  return (
    <>
      {/* ── SYNCHRONOUS PRE-PAINT GUARD: Blocks Hero Image Flash on Frame 0 ── */}
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){try{var u=new URLSearchParams(window.location.search);var s=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;var seen=sessionStorage.getItem('${SESSION_KEY}')==='1';if(u.get('launch')==='app'||(s&&!seen)){document.documentElement.setAttribute('data-vinc-splash','active');}}catch(e){}})();`,
        }}
      />
      <style
        dangerouslySetInnerHTML={{
          __html: `
            html[data-vinc-splash="active"],
            html[data-vinc-splash="active"] body {
              background-color: #061338 !important;
              overflow: hidden !important;
            }
            html[data-vinc-splash="active"] #vinc-site-wrapper {
              opacity: 0 !important;
              visibility: hidden !important;
              pointer-events: none !important;
            }
          `,
        }}
      />

      {/* ── INSTALLED APP USERS: Render Royal Splash Experience ───────────── */}
      {isAppLaunch && stage !== 'done' && (
        <div className="fixed inset-0 z-[99999] flex flex-col justify-between overflow-hidden select-none font-body splash-royal-canvas">
          {/* ── Scoped Hardware Keyframe Animations ── */}
          <style jsx>{`
            .splash-royal-canvas {
              background-color: #061338;
              background-image: 
                radial-gradient(ellipse at 50% 10%, rgba(20, 58, 160, 0.85) 0%, transparent 60%),
                radial-gradient(circle at 15% 85%, rgba(178, 34, 52, 0.45) 0%, transparent 50%),
                radial-gradient(circle at 85% 80%, rgba(201, 168, 76, 0.4) 0%, transparent 45%),
                radial-gradient(rgba(201, 168, 76, 0.15) 1px, transparent 1px);
              background-size: 100% 100%, 100% 100%, 100% 100%, 32px 32px;
            }

            @keyframes logoSpring {
              0% {
                opacity: 0;
                transform: scale(0.2) rotate(-16deg);
              }
              65% {
                opacity: 1;
                transform: scale(1.06) rotate(3deg);
              }
              85% {
                transform: scale(0.97) rotate(-1deg);
              }
              100% {
                opacity: 1;
                transform: scale(1) rotate(0deg);
              }
            }

            @keyframes goldHalo {
              0%, 100% { transform: scale(1); opacity: 0.45; }
              50% { transform: scale(1.2); opacity: 0.85; }
            }

            @keyframes orbitRotate {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }

            @keyframes orbitRotateReverse {
              from { transform: rotate(360deg); }
              to { transform: rotate(0deg); }
            }

            /* ── Drop-Down Physics for Letters ── */
            @keyframes letterDrop {
              0% {
                opacity: 0;
                transform: translateY(-42px) scale(1.22);
              }
              62% {
                opacity: 1;
                transform: translateY(5px) scale(0.96);
              }
              82% {
                transform: translateY(-2px) scale(1.02);
              }
              100% {
                opacity: 1;
                transform: translateY(0) scale(1);
              }
            }

            @keyframes welcomeDrop {
              0% {
                opacity: 0;
                transform: translateY(-22px) scale(0.92);
              }
              70% {
                opacity: 1;
                transform: translateY(3px) scale(1.02);
              }
              100% {
                opacity: 1;
                transform: translateY(0) scale(1);
              }
            }

            @keyframes gentleFloat {
              0%, 100% { transform: translateY(0px) rotate(0deg); }
              50% { transform: translateY(-9px) rotate(5deg); }
            }

            /* ── 3D Floating Emoji Orb Physics ── */
            @keyframes orbPopIn {
              0% {
                opacity: 0;
                transform: scale(0.3) translateY(16px);
              }
              70% {
                opacity: 1;
                transform: scale(1.08) translateY(-2px);
              }
              100% {
                opacity: 1;
                transform: scale(1) translateY(0);
              }
            }

            @keyframes floatOrbA {
              0%, 100% { transform: translate3d(0, 0px, 0) rotate(-3deg); }
              50% { transform: translate3d(4px, -12px, 0) rotate(5deg); }
            }

            @keyframes floatOrbB {
              0%, 100% { transform: translate3d(0, 0px, 0) rotate(4deg); }
              50% { transform: translate3d(-5px, -10px, 0) rotate(-4deg); }
            }

            @keyframes floatOrbC {
              0%, 100% { transform: translate3d(0, 0px, 0) scale(1); }
              50% { transform: translate3d(3px, -11px, 0) scale(1.06); }
            }

            @keyframes dotWave {
              0%, 100% { transform: translateY(0); opacity: 0.4; }
              50% { transform: translateY(-10px); opacity: 1; }
            }

            @keyframes cardFadeIn {
              from {
                opacity: 0;
                transform: translateY(24px) scale(0.95);
              }
              to {
                opacity: 1;
                transform: translateY(0) scale(1);
              }
            }

            .animate-logo-spring {
              animation: logoSpring 0.85s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
            }

            .animate-halo {
              animation: goldHalo 4s ease-in-out infinite;
            }

            .animate-orbit {
              animation: orbitRotate 18s linear infinite;
            }

            .animate-orbit-reverse {
              animation: orbitRotateReverse 24s linear infinite;
            }

            .animate-float {
              animation: gentleFloat 4.5s ease-in-out infinite;
            }

            .animate-card-in {
              animation: cardFadeIn 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards;
            }
          `}</style>

          {/* ── STAGE 1 FLOATING 3D GLASS EMOJI ORBS ── */}
          {stage === 'intro' && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
              {STAGE_ONE_EMOJIS.map((item, idx) => (
                <div
                  key={idx}
                  className={`absolute ${item.pos} opacity-0`}
                  style={{
                    animation: `orbPopIn 0.55s cubic-bezier(0.175, 0.885, 0.32, 1.275) ${item.delay} forwards`,
                  }}
                >
                  <div
                    className={`${item.size} rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center select-none`}
                    style={{
                      animation: item.anim,
                      boxShadow: `0 10px 28px -4px ${item.glow}, inset 0 1px 1px rgba(255, 255, 255, 0.35)`,
                    }}
                    title={item.label}
                  >
                    <span className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]">{item.emoji}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── STAGE 2 FLOATING 3D GLASS EMOJI ORBS ── */}
          {stage === 'choice' && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
              {STAGE_TWO_EMOJIS.map((item, idx) => (
                <div
                  key={idx}
                  className={`absolute ${item.pos} opacity-0`}
                  style={{
                    animation: `orbPopIn 0.55s cubic-bezier(0.175, 0.885, 0.32, 1.275) ${item.delay} forwards`,
                  }}
                >
                  <div
                    className={`${item.size} rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center select-none`}
                    style={{
                      animation: item.anim,
                      boxShadow: `0 10px 28px -4px ${item.glow}, inset 0 1px 1px rgba(255, 255, 255, 0.35)`,
                    }}
                    title={item.label}
                  >
                    <span className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]">{item.emoji}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── STAGE 1: INTRO ANIMATION (3.4s) ─────────────────────────────── */}
          {stage === 'intro' && (
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
              {/* Luminous Core Glow */}
              <div className="absolute w-72 h-72 rounded-full bg-gradient-to-tr from-[#C9A84C]/35 via-sky-500/20 to-transparent blur-3xl animate-halo pointer-events-none" />

              {/* Logo with Dual Golden Orbit Rings */}
              <div className="relative flex items-center justify-center mb-8">
                <div className="absolute w-48 h-48 rounded-full border border-dashed border-[#C9A84C]/50 animate-orbit pointer-events-none">
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[#C9A84C] shadow-[0_0_12px_#C9A84C]" />
                </div>

                <div className="absolute w-40 h-40 rounded-full border border-sky-400/30 animate-orbit-reverse pointer-events-none">
                  <div className="absolute bottom-0 right-1/2 translate-x-1/2 translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#B22234] shadow-[0_0_10px_#B22234]" />
                </div>

                {/* Logo Badge Container */}
                <div
                  className="relative z-10 p-[3px] rounded-[26px] shadow-[0_16px_40px_rgba(0,0,0,0.6)] animate-logo-spring"
                  style={{
                    background: 'linear-gradient(135deg, #C9A84C 0%, #FFFFFF 50%, #B22234 100%)',
                  }}
                >
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-[23px] bg-white p-3 flex items-center justify-center shadow-inner overflow-hidden">
                    <Image
                      src={imgSrc}
                      alt={SCHOOL_NAME}
                      width={112}
                      height={112}
                      priority
                      className="w-full h-full object-contain"
                      onError={() => setImgSrc('/favicon.png')}
                    />
                  </div>
                </div>
              </div>

              {/* Script "Welcome to" with Smooth Downward Drop */}
              <p
                className="font-script text-2xl sm:text-3xl font-bold text-[#E5C058] mb-1 -rotate-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] opacity-0"
                style={{
                  animation: 'welcomeDrop 0.55s cubic-bezier(0.2, 0.8, 0.25, 1) 0.35s forwards',
                }}
              >
                Welcome to
              </p>

              {/* School Name: Letters Drop Down One-by-One with Bounce */}
              <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight flex flex-wrap justify-center mb-3 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
                {schoolLetters.map((char, i) => (
                  <span
                    key={i}
                    className="inline-block opacity-0"
                    style={{
                      animation: `letterDrop 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) ${0.65 + i * 0.04}s forwards`,
                    }}
                  >
                    {char === ' ' ? '\u00A0' : char}
                  </span>
                ))}
              </h1>

              {/* Subtitle Badge & Tagline */}
              <div
                className="flex flex-col items-center gap-2 opacity-0"
                style={{ animation: 'letterDrop 0.5s ease-out 1.55s forwards' }}
              >
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#0A2472]/80 border border-[#C9A84C]/50 text-[#F5E6B3] text-xs font-bold shadow-lg backdrop-blur-md">
                  <Sparkles className="w-3.5 h-3.5 text-[#C9A84C]" />
                  {PORTAL_LABEL}
                </span>
                <p className="text-[11px] uppercase tracking-[0.28em] font-bold text-sky-200/70">
                  {TAGLINE}
                </p>
              </div>

              {/* Animated Loading Dots */}
              <div
                className="flex items-center gap-2 mt-7 opacity-0"
                style={{ animation: 'letterDrop 0.45s ease-out 1.8s forwards' }}
              >
                {['#C9A84C', '#FFFFFF', '#B22234', '#4FC3F7'].map((color, i) => (
                  <span
                    key={i}
                    className="w-2.5 h-2.5 rounded-full shadow-[0_0_8px_currentColor]"
                    style={{
                      backgroundColor: color,
                      color,
                      animation: `dotWave 0.9s ease-in-out infinite ${i * 0.15}s`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ── STAGE 2: CHOICE STAGE (PORTAL VS WEBSITE) ────────────────────── */}
          {stage === 'choice' && (
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 max-w-md mx-auto w-full text-center animate-card-in">
              {/* Ambient Gold Backlight behind Card */}
              <div className="absolute w-72 h-72 rounded-full bg-[#C9A84C]/20 blur-3xl pointer-events-none -z-10" />

              {/* Sapphire & Gold Card */}
              <div className="w-full bg-[#081844]/90 backdrop-blur-2xl rounded-[30px] p-6 sm:p-8 border border-[#C9A84C]/45 shadow-[0_25px_60px_rgba(0,0,0,0.75)] flex flex-col items-center">
                {/* Small Emblem */}
                <div
                  className="w-16 h-16 p-[2px] rounded-2xl shadow-lg mb-3"
                  style={{
                    background: 'linear-gradient(135deg, #C9A84C, #FFFFFF, #B22234)',
                  }}
                >
                  <div className="w-full h-full rounded-[14px] bg-white p-2 flex items-center justify-center">
                    <Image
                      src={imgSrc}
                      alt={SCHOOL_NAME}
                      width={56}
                      height={56}
                      className="w-full h-full object-contain"
                      onError={() => setImgSrc('/favicon.png')}
                    />
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#C9A84C]/40 text-[#F5E6B3] text-xs font-bold mb-2">
                  ✨ {PORTAL_LABEL}
                </span>

                <h2 className="text-xl sm:text-2xl font-black text-white mb-2 tracking-tight">
                  {SCHOOL_NAME}
                </h2>

                <p className="text-xs sm:text-sm text-sky-100/80 mb-6 leading-relaxed max-w-xs">
                  Welcome back! Launch your official learning dashboard or browse the public school website.
                </p>

                {/* Action Buttons */}
                <div className="w-full flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => handleChoice('portal')}
                    className="w-full py-4 px-5 rounded-full font-black text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] cursor-pointer"
                    style={{
                      background: 'linear-gradient(135deg, #F3D978 0%, #C9A84C 50%, #A68226 100%)',
                      color: '#05133D',
                      boxShadow: '0 8px 24px rgba(201, 168, 76, 0.45)',
                    }}
                  >
                    <LogIn className="w-4 h-4 text-[#05133D]" />
                    <span>Go to School Portal</span>
                    <ArrowRight className="w-4 h-4 text-[#05133D]/80" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleChoice('home')}
                    className="w-full py-3.5 px-5 rounded-full bg-white/10 border border-white/25 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2.5 hover:bg-white/15 active:scale-[0.98] transition-all shadow-sm cursor-pointer"
                  >
                    <Home className="w-4 h-4 text-sky-300" />
                    <span>Visit School Website</span>
                  </button>
                </div>

                {/* Trust Badges */}
                <div className="flex items-center justify-center gap-3.5 mt-6 pt-5 border-t border-white/10 w-full text-[11px] font-semibold text-sky-200/80">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Kid-Safe & Secure
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#C9A84C]" /> Holistic Education
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Stage 3 Exit Fade Overlay */}
          {stage === 'exit' && (
            <div className="fixed inset-0 bg-[#061338] transition-opacity duration-400 opacity-100 z-50 pointer-events-none" />
          )}

          {/* Footer Version Notice */}
          <footer className="relative z-10 py-4 text-center text-[11px] text-sky-200/50 font-semibold tracking-wide">
            © {new Date().getFullYear()} {SCHOOL_NAME} • v{APP_VERSION}
          </footer>
        </div>
      )}

      {/* ── UNDERLYING WEBSITE / PORTAL CONTENT ───────────────────────────── */}
      <div id="vinc-site-wrapper" className="flex-1 flex flex-col min-h-screen">
        {children}
      </div>
    </>
  )
}

export default AppLaunchSplash