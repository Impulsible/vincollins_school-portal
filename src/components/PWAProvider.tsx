/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/set-state-in-effect */
'use client'

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
} from 'react'
import Image from 'next/image'
import {
  Download,
  Share,
  PlusSquare,
  CheckCircle2,
  X,
  Sparkles,
  Zap,
  WifiOff,
  ShieldCheck,
  Star,
  RefreshCw,
} from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt(): Promise<void>
}

interface PWAContextType {
  isInstalled: boolean
  isOnline: boolean
  canInstall: boolean
  isIOS: boolean
  promptInstall: () => Promise<void>
  reload: () => void
}

const PWAContext = createContext<PWAContextType>({
  isInstalled: false,
  isOnline: true,
  canInstall: false,
  isIOS: false,
  promptInstall: async () => {},
  reload: () => {},
})

export const usePWA = () => useContext(PWAContext)

const DISMISS_KEY = 'vinc-pwa-dismissed'
const DISMISS_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

export function PWAProvider({ children }: { children: React.ReactNode }) {
  const [isInstalled, setIsInstalled] = useState(false)
  const [isOnline, setIsOnline] = useState(true)
  const [canInstall, setCanInstall] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetMode, setSheetMode] = useState<'android' | 'ios'>('android')
  const [showUpdate, setShowUpdate] = useState(false)
  const [isReloading, setIsReloading] = useState(false)

  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null)
  const autoShownRef = useRef(false)
  const swRegRef = useRef<ServiceWorkerRegistration | null>(null)

  // ── Auto-clean stale Service Workers during development ───────────────────
  useEffect(() => {
    if (typeof window === 'undefined') return

    if (process.env.NODE_ENV !== 'production') {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then((registrations) => {
          for (const reg of registrations) {
            reg.unregister()
          }
        })
      }
      if ('caches' in window) {
        caches.keys().then((names) => {
          for (const name of names) caches.delete(name)
        })
      }
      return
    }

    // In production, register official service worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then((reg) => {
          swRegRef.current = reg
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing
            if (!newWorker) return
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                setShowUpdate(true)
              }
            })
          })
        })
        .catch(() => {})
    }
  }, [])

  // Detect standalone & iOS device
  useEffect(() => {
    if (typeof window === 'undefined') return

    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      document.referrer.includes('android-app://')
    setIsInstalled(standalone)

    const ua = window.navigator.userAgent
    const isApple =
      /iPad|iPhone|iPod/.test(ua) ||
      (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)
    setIsIOS(isApple)

    setIsOnline(navigator.onLine)
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // Catch native Android install prompt
  useEffect(() => {
    if (typeof window === 'undefined') return

    const handlePrompt = (e: Event) => {
      e.preventDefault()
      deferredPromptRef.current = e as BeforeInstallPromptEvent
      setCanInstall(true)

      // Only prompt if not dismissed recently
      const dismissed = localStorage.getItem(DISMISS_KEY)
      const now = Date.now()
      if (dismissed && now - parseInt(dismissed, 10) < DISMISS_MS) return

      if (!autoShownRef.current) {
        autoShownRef.current = true
        setTimeout(() => {
          setSheetMode('android')
          setSheetOpen(true)
        }, 12000)
      }
    }

    const handleAppInstalled = () => {
      setIsInstalled(true)
      setCanInstall(false)
      setSheetOpen(false)
      deferredPromptRef.current = null
    }

    window.addEventListener('beforeinstallprompt', handlePrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const promptInstall = useCallback(async () => {
    if (isInstalled) return

    if (isIOS) {
      setSheetMode('ios')
      setSheetOpen(true)
      return
    }

    if (deferredPromptRef.current) {
      const promptEvent = deferredPromptRef.current
      await promptEvent.prompt()
      const choice = await promptEvent.userChoice
      if (choice.outcome === 'accepted') {
        setIsInstalled(true)
        setCanInstall(false)
      }
      deferredPromptRef.current = null
      setSheetOpen(false)
    } else {
      setSheetMode('android')
      setSheetOpen(true)
    }
  }, [isInstalled, isIOS])

  const dismissSheet = useCallback(() => {
    setSheetOpen(false)
    try {
      localStorage.setItem(DISMISS_KEY, Date.now().toString())
    } catch {}
  }, [])

  // ── Reload action with haptic feedback & spin animation ──
  const reload = useCallback(() => {
    setIsReloading(true)
    if (typeof window !== 'undefined') {
      if ('navigator' in window && navigator.vibrate) {
        try {
          navigator.vibrate(25)
        } catch {}
      }
      setTimeout(() => {
        window.location.reload()
      }, 250)
    }
  }, [])

  return (
    <PWAContext.Provider
      value={{
        isInstalled,
        isOnline,
        canInstall,
        isIOS,
        promptInstall,
        reload,
      }}
    >
      {children}

      {/* ── FLOATING RELOAD BUTTON (Only in Installed/Standalone App Environment) ── */}
      {isInstalled && (
        <aside
          aria-label="App Controls"
          className="fixed bottom-6 right-4 sm:bottom-8 sm:right-6 z-[99990] flex items-center pointer-events-auto select-none"
          style={{
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          }}
        >
          <button
            type="button"
            onClick={reload}
            disabled={isReloading}
            title="Reload App"
            aria-label="Reload App"
            className="group relative flex items-center gap-2 pl-3 pr-3.5 py-2.5 rounded-full bg-[#081844]/90 hover:bg-[#0A2472] text-[#C9A84C] border border-[#C9A84C]/45 backdrop-blur-xl shadow-[0_10px_28px_rgba(0,0,0,0.5),0_0_16px_rgba(201,168,76,0.2)] active:scale-95 transition-all duration-200 cursor-pointer"
          >
            {/* Pulsing ambient halo */}
            <span className="absolute inset-0 rounded-full bg-[#C9A84C]/15 blur-sm -z-10 group-hover:bg-[#C9A84C]/25 transition-colors" />

            <RefreshCw
              className={`w-4 h-4 text-[#C9A84C] transition-transform ${
                isReloading ? 'animate-spin' : 'group-hover:rotate-180 duration-500'
              }`}
            />
            <span className="text-xs font-bold text-white tracking-wide">
              {isReloading ? 'Reloading...' : 'Reload'}
            </span>
          </button>
        </aside>
      )}

      {/* ── Offline Banner ── */}
      {!isOnline && (
        <div className="fixed top-0 inset-x-0 z-[999999] bg-[#B22234] text-white text-xs font-semibold py-2 px-4 flex items-center justify-center gap-2 shadow-md">
          <WifiOff className="w-4 h-4" />
          <span>You are offline. Showing cached portal information.</span>
        </div>
      )}

      {/* ── App Update Available Banner ── */}
      {showUpdate && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-96 z-[999999] bg-[#0A2472] text-white p-4 rounded-2xl shadow-2xl border border-[#C9A84C]/50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <RefreshCw className="w-5 h-5 text-[#C9A84C] animate-spin" />
            <div>
              <p className="text-xs font-bold text-white">Update Ready</p>
              <p className="text-[11px] text-sky-200">A new version is available.</p>
            </div>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="px-3 py-1.5 rounded-full bg-[#C9A84C] text-[#0A2472] text-xs font-bold hover:bg-[#dfbd5b]"
          >
            Update
          </button>
        </div>
      )}

      {/* ── Install Modal Sheet ── */}
      {sheetOpen && !isInstalled && (
        <div className="fixed inset-0 z-[999998] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full sm:max-w-md bg-[#081844] text-white border border-[#C9A84C]/40 rounded-t-[32px] sm:rounded-[32px] p-6 shadow-2xl relative overflow-hidden">
            {/* Ambient Glow */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-[#C9A84C]/15 rounded-full blur-3xl pointer-events-none" />

            {/* Close Button */}
            <button
              onClick={dismissSheet}
              className="absolute top-4 right-4 p-2 text-sky-200/60 hover:text-white rounded-full bg-white/5"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header info */}
            <div className="flex items-center gap-3.5 mb-5">
              <div className="w-14 h-14 rounded-2xl bg-white p-2 shadow-md flex items-center justify-center shrink-0">
                <Image
                  src="/images/logo.png"
                  alt="Vincollins"
                  width={48}
                  height={48}
                  className="object-contain"
                />
              </div>
              <div>
                <h3 className="font-bold text-base text-white">Vincollins Schools</h3>
                <p className="text-xs text-[#C9A84C] font-semibold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> Official School App
                </p>
                <div className="flex items-center gap-1 text-[11px] text-sky-200/70 mt-0.5">
                  <Star className="w-3 h-3 fill-[#C9A84C] text-[#C9A84C]" />
                  <span>5.0 • Safe & Fast Learning</span>
                </div>
              </div>
            </div>

            {/* Features */}
            <div className="grid grid-cols-3 gap-2 py-3 px-3 rounded-2xl bg-white/5 border border-white/10 mb-5 text-center">
              <div className="flex flex-col items-center">
                <Zap className="w-4 h-4 text-sky-400 mb-1" />
                <span className="text-[10px] text-sky-100 font-medium">Instant Launch</span>
              </div>
              <div className="flex flex-col items-center">
                <WifiOff className="w-4 h-4 text-[#C9A84C] mb-1" />
                <span className="text-[10px] text-sky-100 font-medium">Offline Access</span>
              </div>
              <div className="flex flex-col items-center">
                <ShieldCheck className="w-4 h-4 text-emerald-400 mb-1" />
                <span className="text-[10px] text-sky-100 font-medium">Kid-Protected</span>
              </div>
            </div>

            {/* Instructions: iOS vs Android */}
            {sheetMode === 'ios' ? (
              <div className="space-y-2.5 mb-5 text-xs text-sky-100/90 bg-white/5 p-4 rounded-2xl border border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#C9A84C] text-[#0A2472] font-black flex items-center justify-center text-[10px]">
                    1
                  </span>
                  <span>
                    Tap the <strong>Share</strong> button <Share className="w-3.5 h-3.5 inline mx-1 text-sky-300" /> at Safari&apos;s bottom bar
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#C9A84C] text-[#0A2472] font-black flex items-center justify-center text-[10px]">
                    2
                  </span>
                  <span>
                    Scroll and tap <strong>Add to Home Screen</strong> <PlusSquare className="w-3.5 h-3.5 inline mx-1 text-sky-300" />
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#C9A84C] text-[#0A2472] font-black flex items-center justify-center text-[10px]">
                    3
                  </span>
                  <span>
                    Tap <strong>Add</strong> at top right to install!
                  </span>
                </div>
              </div>
            ) : (
              <button
                onClick={promptInstall}
                className="w-full py-3.5 px-4 rounded-full font-bold text-sm bg-gradient-to-r from-[#F3D978] via-[#C9A84C] to-[#A68226] text-[#081844] shadow-lg flex items-center justify-center gap-2 active:scale-98 transition-all mb-3"
              >
                <Download className="w-4 h-4 text-[#081844]" />
                <span>Install School App</span>
              </button>
            )}

            <button
              onClick={dismissSheet}
              className="w-full py-2.5 text-center text-xs text-sky-200/70 hover:text-white font-medium"
            >
              Continue on website
            </button>
          </div>
        </div>
      )}
    </PWAContext.Provider>
  )
}

export default PWAProvider