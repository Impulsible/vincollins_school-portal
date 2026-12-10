/* eslint-disable react-hooks/set-state-in-effect */
// src/components/SimpleTwoStageSplash.tsx
'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  LogIn, Home, ArrowRight, ShieldCheck, Sparkles, Loader2, Star, Cloud, Heart,
} from 'lucide-react'

const SCHOOL_NAME = 'Vincollins Primary'
const PORTAL_LABEL = 'Kids Learning Portal'
const DOT_COLORS = ['#7C5CFC', '#FFC94D', '#4FC3F7', '#FF8FB1']

// ── Shared Playful Backdrop ─────────────────────────────────────────────────
function PlayfulBackdrop() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
      {/* Soft pastel blobs */}
      <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#D9CEFF]/40 blur-3xl" />
      <div className="absolute -bottom-28 -right-20 w-96 h-96 rounded-full bg-[#FFE3A8]/40 blur-3xl" />
      <div className="absolute top-1/3 -right-12 w-64 h-64 rounded-full bg-[#BDE9FF]/30 blur-3xl" />
      <div className="absolute bottom-1/4 -left-10 w-56 h-56 rounded-full bg-[#FFD3E0]/30 blur-3xl" />

      {/* Drifting shapes */}
      <motion.div
        animate={{ y: [0, -14, 0], rotate: [0, 10, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-[15%] left-[12%]"
      >
        <Star className="w-6 h-6 text-[#FFC94D] fill-[#FFC94D]" />
      </motion.div>
      <motion.div
        animate={{ y: [0, 12, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
        className="absolute top-[22%] right-[14%]"
      >
        <Cloud className="w-9 h-9 text-[#BAE6FD] fill-[#BAE6FD]" />
      </motion.div>
      <motion.div
        animate={{ y: [0, -10, 0], rotate: [0, -8, 0] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 1.1 }}
        className="absolute bottom-[20%] left-[16%]"
      >
        <Heart className="w-5 h-5 text-[#FF8FB1] fill-[#FF8FB1]" />
      </motion.div>
      <motion.div
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
        className="absolute bottom-[26%] right-[10%]"
      >
        <Star className="w-4 h-4 text-[#B9A8FF] fill-[#B9A8FF]" />
      </motion.div>
    </div>
  )
}

export function SimpleTwoStageSplash({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [stage, setStage] = useState<'logo' | 'main' | 'hidden'>('logo')
  const [logoReady, setLogoReady] = useState(false)

  // Safely manage hydration boundary
  useEffect(() => {
    setMounted(true)
    if (stage === 'logo') {
      const timer = setTimeout(() => {
        setStage('main')
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [stage])

  const handleLogin = () => {
    setStage('hidden')
    router.push('/portal')
  }

  const handleGoHome = () => {
    setStage('hidden')
    router.push('/')
  }

  if (!mounted) return null
  if (stage === 'hidden') return <>{children}</>

  return (
    <AnimatePresence mode="wait">
      {/* STAGE 1: LOGO REVEAL */}
      {stage === 'logo' && (
        <motion.div
          key="simple-logo-stage"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: 'easeInOut' }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-[#FFF9F0] via-[#FFF4E6] to-[#F3EFFF]"
        >
          <PlayfulBackdrop />

          {/* Soft radial glow */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(124,92,252,0.10)_0%,transparent_65%)] pointer-events-none select-none" />

          <div className="relative flex flex-col items-center max-w-sm px-6 text-center">

            <motion.div
              initial={{ scale: 0, rotate: -14, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: 'spring', damping: 8, stiffness: 160 }}
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
                className="w-28 h-28 rounded-[2rem] p-[3px] bg-gradient-to-br from-[#7C5CFC] via-[#FF8FB1] to-[#FFC94D] shadow-xl shadow-[#7C5CFC]/25"
              >
                <div className="w-full h-full rounded-[1.8rem] bg-white flex items-center justify-center p-4 relative overflow-hidden">
                  {!logoReady && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white rounded-[1.8rem]">
                      <Loader2 className="w-6 h-6 text-[#7C5CFC] animate-spin" />
                    </div>
                  )}
                  <Image
                    src="/favicon.png"
                    alt={`${SCHOOL_NAME} Logo`}
                    width={80}
                    height={80}
                    className="w-full h-full object-contain"
                    onLoad={() => setLogoReady(true)}
                    onError={(e) => {
                      e.currentTarget.src = '/favicon.png'
                      setLogoReady(true)
                    }}
                  />
                </div>
              </motion.div>
            </motion.div>

            <motion.h1
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="mt-6 text-2xl font-black text-[#2E2A5B] tracking-wide"
            >
              {SCHOOL_NAME}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              transition={{ delay: 0.7 }}
              className="text-[10px] font-bold tracking-[0.3em] text-[#7C5CFC] uppercase mt-1"
            >
              {PORTAL_LABEL}
            </motion.p>

            {/* Rainbow loading dots */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="mt-7 flex gap-2.5"
              aria-hidden="true"
            >
              {DOT_COLORS.map((color, i) => (
                <motion.div
                  key={color}
                  animate={{ y: [0, -10, 0], scale: [1, 1.15, 1] }}
                  transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.14, ease: 'easeInOut' }}
                  className="w-3 h-3 rounded-full shadow-sm"
                  style={{ backgroundColor: color }}
                />
              ))}
            </motion.div>

          </div>
        </motion.div>
      )}

      {/* STAGE 2: MAIN ENTRY POINT */}
      {stage === 'main' && (
        <motion.div
          key="simple-main-stage"
          initial={{ opacity: 0, scale: 1.03 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#FFF9F0]"
        >
          {/* Light, airy classroom backdrop */}
          <div className="absolute inset-0">
            <Image
              src="/images/app.jpg"
              alt="Classroom"
              fill
              className="object-cover opacity-40"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#FFF9F0]/80 via-[#FFF9F0]/60 to-[#FFF9F0]/95" />
          </div>

          <PlayfulBackdrop />

          {/* Interactive Navigation Content block */}
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-12 max-w-sm mx-auto w-full">

            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', damping: 10, stiffness: 180 }}
              className="w-20 h-20 rounded-[1.5rem] p-[2.5px] bg-gradient-to-br from-[#7C5CFC] via-[#FF8FB1] to-[#FFC94D] shadow-xl shadow-[#7C5CFC]/25"
            >
              <div className="w-full h-full rounded-[1.35rem] bg-white flex items-center justify-center p-3">
                <Image
                  src="/favicon.png"
                  alt={`${SCHOOL_NAME} badge`}
                  width={64}
                  height={64}
                  className="w-full h-full object-contain"
                />
              </div>
            </motion.div>

            <motion.h2
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="mt-5 text-2xl font-black text-[#2E2A5B] text-center tracking-tight"
            >
              {SCHOOL_NAME}
            </motion.h2>

            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="mt-3 text-[#2E2A5B]/60 text-center text-xs leading-relaxed"
            >
              A joyful learning portal built for young minds — safe, colourful, and easy for little hands to explore.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="mt-8 flex flex-col gap-3 w-full"
            >
              <Button
                onClick={handleLogin}
                className="w-full py-6 font-extrabold text-xs uppercase tracking-widest text-white rounded-2xl shadow-xl shadow-[#7C5CFC]/30 transition-all hover:brightness-110 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 border-0"
                style={{
                  background: 'linear-gradient(135deg, #7C5CFC 0%, #B56BFF 55%, #FF8FB1 100%)',
                }}
              >
                <LogIn className="w-4 h-4" />
                Enter Kids Portal
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>

              <Button
                onClick={handleGoHome}
                variant="outline"
                className="w-full py-6 bg-white/70 hover:bg-white text-[#2E2A5B] border-2 border-[#E5DEFF] hover:border-[#7C5CFC]/40 font-extrabold text-xs uppercase tracking-widest rounded-2xl transition-all shadow-sm"
              >
                <Home className="w-4 h-4 mr-2" />
                Visit School Website
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-8 flex items-center gap-4 text-[#2E2A5B]/50 text-[10px] font-bold uppercase tracking-wider"
            >
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" /> Kid-Safe &amp; Secure
              </span>
              <span className="w-px h-3 bg-[#2E2A5B]/15" aria-hidden="true" />
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FFC94D]" /> Made for Young Minds
              </span>
            </motion.div>

          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}