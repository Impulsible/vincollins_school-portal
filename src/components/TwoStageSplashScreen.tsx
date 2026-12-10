/* eslint-disable react-hooks/set-state-in-effect */
// src/components/TwoStageSplashScreen.tsx
'use client'

import {
  useState,
  useEffect,
  useRef,
  type ReactNode,
  type SyntheticEvent,
} from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
import { useRouter, usePathname } from 'next/navigation'
import {
  ArrowRight,
  ShieldCheck,
  LogIn,
  Home,
  Check,
  BookOpen,
  Star,
  Puzzle,
  Cloud,
  Heart,
  Sun,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

const SPLASH_BG  = '#FFF9F0' // warm cream — light & friendly
const SCHOOL_NAME = 'Vincollins Primary'
const TAGLINE    = 'Little Learners, Big Dreams'
const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? '2.4.0'
const RAINBOW    = ['#7C5CFC', '#FFC94D', '#4FC3F7', '#FF8FB1']

type Stage = 'intro' | 'bridge' | 'card' | 'exit' | 'done'
type ExitTarget = 'home' | 'portal'

interface TwoStageSplashProps {
  children: ReactNode
  onLogin?: () => void
  onGoHome?: () => void
}

function lockSplashBackground() {
  if (typeof window === 'undefined') return
  document.documentElement.style.backgroundColor = SPLASH_BG
  document.body.style.backgroundColor = SPLASH_BG
}

function unlockSplashBackground() {
  if (typeof window === 'undefined') return
  document.documentElement.style.backgroundColor = ''
  document.body.style.backgroundColor = ''
}

function isFreshAppLaunch(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return new URLSearchParams(window.location.search).get('launch') === 'app'
  } catch {
    return false
  }
}

function clearLaunchParam() {
  if (typeof window === 'undefined') return
  try {
    const url = new URL(window.location.href)
    url.searchParams.delete('launch')
    window.history.replaceState({}, '', url.pathname + (url.search || ''))
  } catch {}
}

function isPWA(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    )
  } catch {
    return false
  }
}

export function TwoStageSplashScreen({
  children,
  onLogin,
  onGoHome,
}: TwoStageSplashProps) {
  const router = useRouter()
  const pathname = usePathname()

  const [show, setShow] = useState<boolean | null>(null)
  const [stage, setStage] = useState<Stage>('intro')
  const [spinDone, setSpinDone] = useState(false)
  const [progress, setProgress] = useState(0)
  const [routeReady, setRouteReady] = useState(false)
  const [year, setYear] = useState<number>(2026)
  const [logoLoaded, setLogoLoaded] = useState(false)

  const exitTargetRef = useRef<ExitTarget | null>(null)
  const isNavigating = useRef(false)
  const isMounted = useRef(true)
  const isDecided = useRef(false)

  useEffect(() => {
    setYear(new Date().getFullYear())
    isMounted.current = true
    return () => {
      isMounted.current = false
    }
  }, [])

  useEffect(() => {
    if (isDecided.current) return
    isDecided.current = true

    const isStandalone = isPWA()
    const freshLaunch = isFreshAppLaunch()

    if (!isStandalone || !freshLaunch) {
      setShow(false)
      return
    }

    clearLaunchParam()
    lockSplashBackground()
    setShow(true)
  }, [])

  useEffect(() => {
    if (!show || stage !== 'intro') return
    const spinTimer = setTimeout(() => {
      if (isMounted.current) setSpinDone(true)
    }, 1600)

    const stageTimer = setTimeout(() => {
      if (isMounted.current) setStage('bridge')
    }, 2800)

    return () => {
      clearTimeout(spinTimer)
      clearTimeout(stageTimer)
    }
  }, [show, stage])

  useEffect(() => {
    if (!show || stage !== 'bridge') return
    const bridgeTimer = setTimeout(() => {
      if (isMounted.current) setStage('card')
    }, 400)
    return () => clearTimeout(bridgeTimer)
  }, [show, stage])

  useEffect(() => {
    if (!show || stage !== 'card') return
    let currentProgress = 0
    const interval = setInterval(() => {
      if (!isMounted.current) {
        clearInterval(interval)
        return
      }
      currentProgress += Math.random() * 15 + 5
      if (currentProgress >= 100) {
        currentProgress = 100
        clearInterval(interval)
      }
      setProgress(Math.min(currentProgress, 100))
    }, 100)
    return () => clearInterval(interval)
  }, [show, stage])

  useEffect(() => {
    if (stage !== 'done' || isNavigating.current) return

    const target = exitTargetRef.current
    if (!target) return
    isNavigating.current = true

    if (target === 'portal') {
      if (onLogin) onLogin()
      else router.push('/portal')
    } else {
      if (pathname === '/') {
        unlockSplashBackground()
        setRouteReady(true)
      } else if (onGoHome) {
        onGoHome()
      } else {
        router.replace('/')
      }
    }
  }, [stage, pathname, onLogin, onGoHome, router])

  useEffect(() => {
    if (stage !== 'done') return
    const target = exitTargetRef.current
    if (!target) return

    if (target === 'home' && pathname === '/') {
      unlockSplashBackground()
      setRouteReady(true)
    } else if (target === 'portal' && pathname?.startsWith('/portal')) {
      unlockSplashBackground()
      setRouteReady(true)
    }
  }, [stage, pathname])

  const startExit = (target: ExitTarget) => {
    if (!isMounted.current || stage === 'exit' || stage === 'done') return
    exitTargetRef.current = target
    setRouteReady(false)
    isNavigating.current = false
    setStage('exit')

    setTimeout(() => {
      if (isMounted.current) setStage('done')
    }, 450)
  }

  const onImageError = (e: SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.src = '/favicon.png'
  }

  const onBgError = (e: SyntheticEvent<HTMLImageElement>) => {
    const parent = e.currentTarget.parentElement
    if (parent) parent.style.background = SPLASH_BG
    e.currentTarget.style.display = 'none'
  }

  if (show === null) return null
  if (!show) return <>{children}</>

  if (stage === 'done') {
    if (!routeReady) {
      return (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[9999]"
          style={{ backgroundColor: SPLASH_BG }}
        />
      )
    }
    return <>{children}</>
  }

  return (
    <AnimatePresence mode="wait">
      {/* ── STAGE 1: LOGO IGNITION ── */}
      {stage === 'intro' && (
        <motion.div
          key="intro-stage"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02, filter: 'blur(6px)' }}
          transition={{ duration: 0.5, ease: 'easeInOut' }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden font-sans select-none"
          style={{ backgroundColor: SPLASH_BG }}
        >
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
            {/* Pastel glow core */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1.1, opacity: 1 }}
              transition={{ duration: 1.6, ease: 'easeOut' }}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] rounded-full blur-[120px] bg-gradient-to-tr from-[#D9CEFF]/60 via-[#FFE3A8]/50 to-[#FFD3E0]/60"
            />
            {/* Polka-dot pattern */}
            <div
              className="absolute inset-0"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(124, 92, 252, 0.08) 1.5px, transparent 1.5px)',
                backgroundSize: '26px 26px',
              }}
            />
            {/* Floating shapes */}
            <motion.div
              animate={{ y: [0, -14, 0], rotate: [0, 10, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute top-[16%] left-[10%]"
            >
              <Star className="w-7 h-7 text-[#FFC94D] fill-[#FFC94D]" />
            </motion.div>
            <motion.div
              animate={{ y: [0, 12, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
              className="absolute top-[24%] right-[9%]"
            >
              <Cloud className="w-10 h-10 text-[#BAE6FD] fill-[#BAE6FD]" />
            </motion.div>
            <motion.div
              animate={{ y: [0, -10, 0], rotate: [0, -8, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }}
              className="absolute bottom-[18%] left-[14%]"
            >
              <Heart className="w-5 h-5 text-[#FF8FB1] fill-[#FF8FB1]" />
            </motion.div>
            <motion.div
              animate={{ y: [0, 10, 0], rotate: [0, 6, 0] }}
              transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
              className="absolute bottom-[24%] right-[12%]"
            >
              <Sun className="w-6 h-6 text-[#F5B93F]" />
            </motion.div>
          </div>

          <div className="relative z-10 flex flex-col items-center px-4 max-w-sm">
            <div className="relative w-56 h-56 flex items-center justify-center">
              {/* Playful dashed orbits */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full border-2 border-dashed border-[#7C5CFC]/25"
              >
                <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[#FFC94D] shadow-[0_0_10px_rgba(255,201,77,0.9)]" />
              </motion.div>

              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 11, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-5 rounded-full border-2 border-dashed border-[#4FC3F7]/25"
              >
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#FF8FB1] shadow-[0_0_10px_rgba(255,143,177,0.9)]" />
              </motion.div>

              {/* Bouncy logo */}
              <motion.div
                initial={{ scale: 0, rotate: -14, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: 'spring', damping: 8, stiffness: 160 }}
                className="relative z-10"
              >
                <div className="w-24 h-24 rounded-[1.8rem] p-[3px] bg-gradient-to-br from-[#7C5CFC] via-[#FF8FB1] to-[#FFC94D] shadow-xl shadow-[#7C5CFC]/30">
                  <div className="w-full h-full rounded-[1.65rem] bg-white flex items-center justify-center p-4">
                    <Image
                      src="/favicon.png"
                      alt={`${SCHOOL_NAME} Logo`}
                      width={80}
                      height={80}
                      className="w-full h-full object-contain"
                      priority
                      onError={onImageError}
                    />
                  </div>
                </div>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={spinDone ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="text-center mt-4"
            >
              <span className="text-[#7C5CFC] text-[10px] font-extrabold uppercase tracking-[0.35em] block mb-1">
                Welcome to
              </span>
              <h1 className="text-3xl font-black text-[#2E2A5B] tracking-tight">
                {SCHOOL_NAME}
              </h1>
              <p className="text-[#2E2A5B]/50 text-[11px] font-bold tracking-[0.2em] uppercase mt-2">
                &ldquo;{TAGLINE}&rdquo;
              </p>
            </motion.div>

            {/* Rainbow bounce bars */}
            <div className="mt-8 flex items-end gap-1.5 h-6" aria-hidden="true">
              {RAINBOW.map((color, i) => (
                <motion.span
                  key={color}
                  animate={{ scaleY: [0.35, 1, 0.35], opacity: [0.5, 1, 0.5] }}
                  transition={{
                    duration: 0.9,
                    repeat: Infinity,
                    delay: i * 0.15,
                    ease: 'easeInOut',
                  }}
                  className="w-1.5 h-6 rounded-full origin-bottom"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <p className="absolute bottom-6 text-[#2E2A5B]/25 text-[9px] tracking-widest font-mono">
            KIDS PORTAL v{APP_VERSION} &bull; {year}
          </p>
        </motion.div>
      )}

      {/* ── STAGE 2: BRIDGE ── */}
      {stage === 'bridge' && (
        <motion.div
          key="bridge-stage"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[9999]"
          style={{ backgroundColor: SPLASH_BG }}
        />
      )}

      {/* ── STAGE 3: CLASSROOM BACKGROUND + ADVENTURE CARD ── */}
      {stage === 'card' && (
        <motion.div
          key="card-stage"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: 'easeInOut' }}
          className="fixed inset-0 z-[9999] flex flex-col justify-between items-center p-4 sm:p-6 overflow-y-auto font-sans"
          style={{ backgroundColor: SPLASH_BG }}
        >
          {/* ── LIGHT, AIRY CLASSROOM BACKGROUND ── */}
          <div className="absolute inset-0 overflow-hidden">
            <motion.div
              initial={{ scale: 1.08, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              <Image
                src="/images/app.jpg"
                alt={`${SCHOOL_NAME} classroom`}
                fill
                className="object-cover object-center"
                priority
                sizes="100vw"
                onError={onBgError}
              />
            </motion.div>

            {/* Warm cream wash — keeps photo visible but soft & friendly */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#FFF9F0]/75 via-[#FFF9F0]/55 to-[#FFF9F0]/90" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#FFF3D6]/40 via-transparent to-[#E9E2FF]/30" />

            {/* Floating shapes over photo */}
            <motion.div
              animate={{ y: [0, -12, 0], rotate: [0, 8, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute top-[13%] left-[8%]"
              aria-hidden="true"
            >
              <Star className="w-6 h-6 text-[#FFC94D] fill-[#FFC94D] drop-shadow-sm" />
            </motion.div>
            <motion.div
              animate={{ y: [0, 10, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 0.7 }}
              className="absolute top-[18%] right-[9%]"
              aria-hidden="true"
            >
              <Cloud className="w-9 h-9 text-[#BAE6FD] fill-[#BAE6FD] drop-shadow-sm" />
            </motion.div>
            <motion.div
              animate={{ y: [0, -9, 0], rotate: [0, -6, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 1.1 }}
              className="absolute bottom-[16%] right-[12%]"
              aria-hidden="true"
            >
              <Heart className="w-5 h-5 text-[#FF8FB1] fill-[#FF8FB1] drop-shadow-sm" />
            </motion.div>
          </div>

          {/* Top bar */}
          <div className="relative z-10 w-full max-w-sm flex items-center justify-between pt-2">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-xl bg-white/80 border-2 border-[#EFE9FF] shadow-md">
                <Image
                  src="/favicon.png"
                  alt="Logo"
                  width={20}
                  height={20}
                  className="w-5 h-5 object-contain"
                  onError={onImageError}
                />
              </div>
              <span className="text-[#2E2A5B] font-black tracking-widest text-[11px] uppercase">
                {SCHOOL_NAME}
              </span>
            </div>

            <button
              onClick={() => startExit('home')}
              className="text-[10px] text-[#2E2A5B]/70 hover:text-[#2E2A5B] uppercase font-bold tracking-wider px-3.5 py-1.5 rounded-full bg-white/80 border-2 border-[#EFE9FF] hover:border-[#7C5CFC]/40 transition-all shadow-md"
            >
              Skip
            </button>
          </div>

          {/* Adventure card */}
          <div className="relative z-10 w-full max-w-sm my-auto py-4">
            <div className="relative rounded-[2rem] p-[2px] bg-gradient-to-br from-[#7C5CFC] via-[#FF8FB1] to-[#FFC94D] shadow-[0_25px_60px_rgba(124,92,252,0.28)] overflow-hidden">
              <div className="bg-white/90 backdrop-blur-2xl rounded-[calc(2rem-2px)] p-6 flex flex-col items-center text-center relative overflow-hidden">

                {/* Soft sunshine sweep */}
                <motion.div
                  animate={{ y: ['-100%', '320%'] }}
                  transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
                  className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-transparent via-[#FFC94D]/15 to-transparent pointer-events-none"
                />

                {/* Status row */}
                <div className="w-full flex items-center justify-between pb-4 border-b border-[#F0EBFF]">
                  <div className="flex items-center gap-1.5 text-[10px] text-[#0E9F6E] bg-[#DEF7EC] px-2.5 py-1 rounded-full border border-[#A7E9CD] font-bold uppercase tracking-wider">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Kid-Safe &amp; Verified
                  </div>
                  <span className="text-[10px] font-mono text-[#2E2A5B]/40 tracking-wider">
                    READY
                  </span>
                </div>

                {/* ── CENTER: SCHOOL LOGO ── */}
                <div className="my-5 relative">
                  <motion.div
                    animate={{ rotate: [0, -2, 2, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                    className="relative w-24 h-24 rounded-[1.6rem] bg-gradient-to-br from-[#7C5CFC] via-[#FF8FB1] to-[#FFC94D] p-[2.5px] shadow-lg shadow-[#7C5CFC]/25"
                  >
                    <div className="w-full h-full rounded-[1.45rem] bg-white flex items-center justify-center overflow-hidden relative">
                      {!logoLoaded && (
                        <div className="absolute inset-0 bg-[#F5F2FF] animate-pulse" />
                      )}
                      <Image
                        src="/favicon.png"
                        alt={`${SCHOOL_NAME} Logo`}
                        width={88}
                        height={88}
                        className="w-[88%] h-[88%] object-contain"
                        priority
                        onLoad={() => setLogoLoaded(true)}
                        onError={(e) => {
                          onImageError(e)
                          setLogoLoaded(true)
                        }}
                      />
                    </div>
                  </motion.div>

                  {/* Sunshine verified badge */}
                  <div className="absolute -bottom-1 -right-1 p-1 bg-[#FFC94D] rounded-full border-[3px] border-white shadow-md">
                    <Check className="w-3.5 h-3.5 text-white stroke-[3px]" />
                  </div>
                </div>

                <h2 className="text-xl font-black text-[#2E2A5B] tracking-tight">
                  Your Learning Adventure Awaits!
                </h2>
                <p className="text-[#2E2A5B]/60 text-xs mt-1.5 max-w-[270px] leading-relaxed">
                  Sign in to see your stars, fun quizzes, story time and class activities.
                </p>

                {/* Actions */}
                <div className="mt-6 w-full space-y-2.5">
                  <Button
                    onClick={() => startExit('portal')}
                    className="w-full py-6 rounded-2xl text-white font-extrabold text-xs uppercase tracking-widest shadow-xl shadow-[#7C5CFC]/30 transition-all hover:brightness-110 hover:scale-[1.01] active:scale-[0.98] border-0"
                    style={{
                      background: 'linear-gradient(135deg, #7C5CFC 0%, #B56BFF 55%, #FF8FB1 100%)',
                    }}
                  >
                    <LogIn className="w-4 h-4 mr-2" /> Open Kids Portal
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>

                  <Button
                    onClick={() => startExit('home')}
                    variant="outline"
                    className="w-full py-6 rounded-2xl bg-white/70 hover:bg-white text-[#2E2A5B] border-2 border-[#E5DEFF] hover:border-[#7C5CFC]/40 text-xs font-bold uppercase tracking-wider transition-all"
                  >
                    <Home className="w-4 h-4 mr-2" /> School Website
                  </Button>
                </div>

                {/* Feature pills */}
                <div className="mt-6 grid grid-cols-3 gap-2 w-full pt-4 border-t border-[#F0EBFF]">
                  <div className="flex flex-col items-center text-center p-2 rounded-2xl bg-[#F3EFFF] border border-[#E5DEFF]">
                    <Puzzle className="w-3.5 h-3.5 text-[#7C5CFC] mb-1" />
                    <span className="text-[#2E2A5B] font-bold text-[9px] uppercase">Fun Quizzes</span>
                  </div>
                  <div className="flex flex-col items-center text-center p-2 rounded-2xl bg-[#FFF6E3] border border-[#FFE8B3]">
                    <Star className="w-3.5 h-3.5 text-[#F0A500] fill-[#FFC94D] mb-1" />
                    <span className="text-[#2E2A5B] font-bold text-[9px] uppercase">My Stars</span>
                  </div>
                  <div className="flex flex-col items-center text-center p-2 rounded-2xl bg-[#EAF7FF] border border-[#C9EBFF]">
                    <BookOpen className="w-3.5 h-3.5 text-[#2FA8E0] mb-1" />
                    <span className="text-[#2E2A5B] font-bold text-[9px] uppercase">Story Time</span>
                  </div>
                </div>

                <div className="mt-4 w-full flex items-center justify-between text-[9px] text-[#2E2A5B]/45 font-semibold">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-[#7C5CFC]/60" /> SAFE LOGIN
                  </span>
                  <span>SESSION {year}</span>
                </div>
              </div>
            </div>

            {/* Progress */}
            <div className="mt-4 px-2">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[#2E2A5B]/60 text-[9px] font-bold tracking-widest uppercase">
                  Getting your classroom ready&hellip;
                </span>
                <span className="text-[#7C5CFC] text-[10px] font-bold font-mono">
                  {Math.round(progress)}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full overflow-hidden bg-white/70 border border-[#EFE9FF] shadow-inner">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[#7C5CFC] via-[#FF8FB1] to-[#FFC94D]"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>

          <div className="relative z-10 text-center pb-2">
            <p className="text-[#2E2A5B]/50 text-[9px] tracking-[0.25em] uppercase font-medium">
              &copy; {year} {SCHOOL_NAME} &bull; All Rights Reserved
            </p>
          </div>
        </motion.div>
      )}

      {/* ── STAGE 4: EXIT ── */}
      {stage === 'exit' && (
        <motion.div
          key="exit-stage"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: 'easeInOut' }}
          className="fixed inset-0 z-[9999]"
          style={{ backgroundColor: SPLASH_BG }}
        />
      )}
    </AnimatePresence>
  )
}