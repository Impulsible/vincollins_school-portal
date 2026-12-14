/* eslint-disable react-hooks/static-components */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/set-state-in-effect */
// components/admin/AdminBanner.tsx
'use client'

import { useEffect, useMemo, useState, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'
import {
  X, ChevronRight, Info, CheckCircle, AlertCircle, AlertTriangle,
  Shield, Activity, TrendingUp, Zap, Sun, Moon, Sunset, Sunrise,
  Calendar, Clock, Timer, Quote, GraduationCap, RefreshCw,
  BookOpen, Users, Sparkles, RotateCcw, Check
} from 'lucide-react'
import { supabase } from '@/lib/supabase/client'

// ── Types ──────────────────────────────────────────────────────────────────────
type BannerType = 'info' | 'success' | 'warning' | 'error'
type TimePeriod = 'dawn' | 'morning' | 'midday' | 'afternoon' | 'evening' | 'night'

interface BannerMessage {
  id: string
  title: string
  message: string
  type: BannerType
  dismissible: boolean
  action?: { label: string; href: string }
}

interface AdminBannerProps {
  className?: string
  onDismiss?: () => void
  userName?: string
  userId?: string
  termInfo?: { term: string; session: string } | null
}

// ── Session persistence helpers ────────────────────────────────────────────────
const SESSION_PREFIX = 'admin_session_start'
const MAX_SESSION_HOURS = 12

/** Storage key per user (falls back to global if no userId) */
function sessionKey(userId?: string) {
  return userId ? `${SESSION_PREFIX}:${userId}` : SESSION_PREFIX
}

/** Read stored session start (returns null if none) */
function readSessionStart(userId?: string): Date | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(sessionKey(userId))
    if (!raw) return null
    const d = new Date(raw)
    return isNaN(d.getTime()) ? null : d
  } catch {
    return null
  }
}

/** Write session start */
function writeSessionStart(userId: string | undefined, date: Date) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(sessionKey(userId), date.toISOString())
  } catch {}
}

/** Clear session start — call this from your logout handler */
export function resetAdminSession(userId?: string) {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem(sessionKey(userId))
  } catch {}
}

// ── Quote bank ─────────────────────────────────────────────────────────────────
const QUOTE_BANK: Record<TimePeriod, Array<{ text: string; author: string; role: string }>> = {
  dawn: [
    { text: 'The secret of getting ahead is getting started. Each dawn is a new canvas — paint it with purpose.', author: 'Mark Twain', role: 'Author & Philosopher' },
    { text: 'Education is the most powerful weapon which you can use to change the world.', author: 'Nelson Mandela', role: 'Statesman & Educator' },
    { text: 'Rise early. Work hard. Strike oil. The early administrator sets the tone for the whole school.', author: 'J. Paul Getty', role: 'Adapted for Educators' },
  ],
  morning: [
    { text: 'The beautiful thing about learning is that nobody can take it away from you.', author: 'B.B. King', role: 'Musician & Lifelong Learner' },
    { text: 'Teaching is the one profession that creates all other professions.', author: 'Unknown', role: 'Educational Wisdom' },
    { text: 'Children must be taught how to think, not what to think.', author: 'Margaret Mead', role: 'Cultural Anthropologist' },
    { text: 'A good teacher can inspire hope, ignite the imagination, and instil a love of learning.', author: 'Brad Henry', role: 'Governor & Education Advocate' },
    { text: 'Your work today shapes the leaders of tomorrow. Begin with intention.', author: 'Educational Wisdom', role: 'School Leadership' },
  ],
  midday: [
    { text: 'In the middle of every difficulty lies opportunity. Keep going — you are halfway there.', author: 'Albert Einstein', role: 'Theoretical Physicist' },
    { text: 'Excellence is not a destination; it is a continuous journey that never ends.', author: 'Brian Tracy', role: 'Educator & Author' },
    { text: 'Leadership and learning are indispensable to each other.', author: 'John F. Kennedy', role: '35th US President' },
    { text: 'The function of education is to teach one to think intensively and to think critically.', author: 'Martin Luther King Jr.', role: 'Civil Rights Leader' },
  ],
  afternoon: [
    { text: 'It does not matter how slowly you go as long as you do not stop.', author: 'Confucius', role: 'Philosopher & Teacher' },
    { text: 'Tell me and I forget. Teach me and I remember. Involve me and I learn.', author: 'Benjamin Franklin', role: 'Polymath & Statesman' },
    { text: 'The purpose of education is to replace an empty mind with an open one.', author: 'Malcolm Forbes', role: 'Publisher & Educator' },
    { text: 'Strive not to be a success, but rather to be of value to those around you.', author: 'Albert Einstein', role: 'Theoretical Physicist' },
  ],
  evening: [
    { text: 'At the end of every day, ask yourself: what did I do today to help a child believe in themselves?', author: 'Educational Wisdom', role: 'School Leadership' },
    { text: 'Reflect on what went well today. Tomorrow is another opportunity to do even better.', author: 'John Dewey', role: 'Educational Reformer' },
    { text: "The work of education is never done. But every effort planted today blooms in tomorrow's leaders.", author: 'Horace Mann', role: 'Father of Modern Education' },
    { text: 'What we learn with pleasure we never forget.', author: 'Alfred Mercier', role: 'Educator & Poet' },
  ],
  night: [
    { text: "Rest is not idleness. The mind needs stillness to process today's lessons and prepare for tomorrow's challenges.", author: 'John Lubbock', role: 'Naturalist & Politician' },
    { text: 'The stars cannot shine without darkness. Every late hour spent on education lights a path for others.', author: 'Educational Wisdom', role: 'School Leadership' },
    { text: 'Great achievements require patience and perseverance. What you nurture tonight will blossom at dawn.', author: 'Ancient Proverb', role: 'Educational Wisdom' },
    { text: "Tomorrow is a new day with new opportunities to impact lives. Rest well — you've earned it.", author: 'Educational Wisdom', role: 'School Leadership' },
  ],
}

// ── 12 Nigerian Language Greetings ─────────────────────────────────────────────
interface GreetingItem {
  text: string
  emoji: string
  lang: string
}

function getGreetingsList(hour: number): GreetingItem[] {
  if (hour < 12) return [
    { text: 'Good Morning', emoji: '🌅', lang: 'English' },
    { text: 'Ẹ kaarọ', emoji: '🍎', lang: 'Yoruba' },
    { text: 'Ina kwana', emoji: '🌻', lang: 'Hausa' },
    { text: 'Ụtụtụ ọma', emoji: '🎨', lang: 'Igbo' },
    { text: 'How far this morning', emoji: '☕', lang: 'Pidgin' },
    { text: 'Emesiere', emoji: '🖍️', lang: 'Efik' },
    { text: "Ob'owia", emoji: '🪁', lang: 'Edo' },
    { text: 'Msugh u nder', emoji: '🧸', lang: 'Tiv' },
    { text: 'Awee', emoji: '🌼', lang: 'Urhobo' },
    { text: 'Na kpere', emoji: '🏫', lang: 'Igala' },
    { text: 'Nua', emoji: '☀️', lang: 'Ijaw' },
    { text: 'Ndawunyo', emoji: '🌟', lang: 'Kanuri' },
  ]
  if (hour < 17) return [
    { text: 'Good Afternoon', emoji: '☀️', lang: 'English' },
    { text: 'Ẹ kaasan', emoji: '🍉', lang: 'Yoruba' },
    { text: 'Ina wuni', emoji: '🦋', lang: 'Hausa' },
    { text: 'Ehihie ọma', emoji: '🧩', lang: 'Igbo' },
    { text: 'How far this afternoon', emoji: '😎', lang: 'Pidgin' },
    { text: 'Mesiere', emoji: '📚', lang: 'Efik' },
    { text: "Ob'avan", emoji: '⚽', lang: 'Edo' },
    { text: 'Msugh u pande', emoji: '🌳', lang: 'Tiv' },
    { text: 'Awee', emoji: '✏️', lang: 'Urhobo' },
    { text: 'Na rolu', emoji: '🏕️', lang: 'Igala' },
    { text: 'Nua', emoji: '🎨', lang: 'Ijaw' },
    { text: 'Kiari ndaso', emoji: '🌞', lang: 'Kanuri' },
  ]
  return [
    { text: 'Good Evening', emoji: '🌙', lang: 'English' },
    { text: 'Ẹ kalẹ', emoji: '🦉', lang: 'Yoruba' },
    { text: 'Barka da yamma', emoji: '📖', lang: 'Hausa' },
    { text: 'Mgbede ọma', emoji: '✨', lang: 'Igbo' },
    { text: 'How far this evening', emoji: '🌟', lang: 'Pidgin' },
    { text: 'Esiere', emoji: '🏠', lang: 'Efik' },
    { text: "Ob'ota", emoji: '🌌', lang: 'Edo' },
    { text: 'Msugh u aikeghe', emoji: '⛺', lang: 'Tiv' },
    { text: 'Awee', emoji: '🛋️', lang: 'Urhobo' },
    { text: 'Na rọle', emoji: '🧩', lang: 'Igala' },
    { text: 'Nua', emoji: '🕯️', lang: 'Ijaw' },
    { text: 'Kajiri ndaso', emoji: '🌜', lang: 'Kanuri' },
  ]
}

const LANGUAGE_ROTATION_MS = 4500

// ── Banner config ──────────────────────────────────────────────────────────────
const BANNER_CFG: Record<BannerType, {
  bg: string; border: string; text: string; icon: string
  pill: string; action: string; Icon: React.ElementType
  bar: string
}> = {
  info:    { bg: 'bg-blue-50/90',    border: 'border-blue-200/80',    text: 'text-blue-900',    icon: 'text-blue-600',    pill: 'bg-blue-100 text-blue-700',    action: 'bg-blue-100 hover:bg-blue-200 text-blue-800',    Icon: Info,          bar: 'bg-blue-500'    },
  success: { bg: 'bg-emerald-50/90', border: 'border-emerald-200/80', text: 'text-emerald-900', icon: 'text-emerald-600', pill: 'bg-emerald-100 text-emerald-700', action: 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800', Icon: CheckCircle,   bar: 'bg-emerald-500' },
  warning: { bg: 'bg-amber-50/90',   border: 'border-amber-200/80',   text: 'text-amber-900',   icon: 'text-amber-600',   pill: 'bg-amber-100 text-amber-700',   action: 'bg-amber-100 hover:bg-amber-200 text-amber-800',   Icon: AlertTriangle, bar: 'bg-amber-500'   },
  error:   { bg: 'bg-red-50/90',     border: 'border-red-200/80',     text: 'text-red-900',     icon: 'text-red-600',     pill: 'bg-red-100 text-red-700',     action: 'bg-red-100 hover:bg-red-200 text-red-800',     Icon: AlertCircle,   bar: 'bg-red-500'     },
}

// ── Helpers ────────────────────────────────────────────────────────────────────
function getTimePeriod(h: number): TimePeriod {
  if (h >= 4  && h < 6)  return 'dawn'
  if (h >= 6  && h < 12) return 'morning'
  if (h >= 12 && h < 14) return 'midday'
  if (h >= 14 && h < 17) return 'afternoon'
  if (h >= 17 && h < 21) return 'evening'
  return 'night'
}

function getDayOfYear() {
  const n = new Date()
  return Math.floor((n.getTime() - new Date(n.getFullYear(), 0, 0).getTime()) / 86_400_000)
}

function getGreetingIcon(h: number) {
  if (h >= 5 && h < 12) return Sunrise
  if (h >= 12 && h < 17) return Sun
  if (h >= 17 && h < 21) return Sunset
  return Moon
}

function fmt12(date: Date, withSec = false) {
  let h = date.getHours()
  const m = String(date.getMinutes()).padStart(2, '0')
  const s = String(date.getSeconds()).padStart(2, '0')
  const period = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  return {
    time: withSec
      ? `${String(h).padStart(2,'0')}:${m}:${s}`
      : `${String(h).padStart(2,'0')}:${m}`,
    period,
  }
}

function formatTerm(term: string): string {
  if (!term) return 'Current Term'
  const c = term.toLowerCase().trim()
  if (c.includes('third')  || c.includes('3rd') || c === '3') return 'Third Term'
  if (c.includes('second') || c.includes('2nd') || c === '2') return 'Second Term'
  if (c.includes('first')  || c.includes('1st') || c === '1') return 'First Term'
  return term.split(/[_\s-]+/).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ')
}

// ── Micro-components ───────────────────────────────────────────────────────────
function LivePulse() {
  return (
    <span className="relative flex h-2 w-2">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
    </span>
  )
}

// ── Clock Tile ─────────────────────────────────────────────────────────────────
function ClockTile({
  icon: Icon,
  label,
  children,
  accent = false,
  onReset,
}: {
  icon: React.ElementType
  label: string
  children: React.ReactNode
  accent?: boolean
  onReset?: () => void
}) {
  return (
    <div className={cn(
      'relative flex flex-col justify-between rounded-lg sm:rounded-xl border p-2 sm:p-2.5 backdrop-blur-md transition-all duration-200 group min-w-0',
      accent
        ? 'border-amber-300/30 bg-gradient-to-br from-amber-400/15 via-amber-300/8 to-transparent shadow-xs'
        : 'border-white/10 bg-white/[0.05] hover:bg-white/[0.08]',
    )}>
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
          <Icon className={cn('h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0', accent ? 'text-amber-300' : 'text-blue-300/80')} />
          <span className={cn('text-[8px] sm:text-[9.5px] font-black uppercase tracking-widest truncate', accent ? 'text-amber-200/90' : 'text-blue-200/70')}>
            {label}
          </span>
        </div>
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            title="Reset session timer"
            className="opacity-70 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-white/10 text-white/50 hover:text-white"
          >
            <RotateCcw className="w-2.5 h-2.5" />
          </button>
        )}
      </div>
      <div className="text-white font-bold tabular-nums leading-tight mt-1 truncate">
        {children}
      </div>
    </div>
  )
}

// ── Alert strip ────────────────────────────────────────────────────────────────
function BannerStrip({ banner, onDismiss }: { banner: BannerMessage; onDismiss: (id: string) => void }) {
  const cfg = BANNER_CFG[banner.type]
  const Icon = cfg.Icon
  return (
    <motion.div
      layout
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.25, ease: 'easeInOut' }}
      className={cn('overflow-hidden rounded-xl border backdrop-blur-md shadow-xs w-full max-w-full', cfg.bg, cfg.border)}
    >
      <div className="flex">
        <div className={cn('w-1 shrink-0 rounded-l-xl', cfg.bar)} />
        <div className="flex items-start gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2.5 sm:py-3 flex-1 min-w-0">
          <Icon className={cn('w-4 h-4 shrink-0 mt-0.5', cfg.icon)} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <span className={cn('text-[8px] sm:text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full', cfg.pill)}>
                {banner.type}
              </span>
              <p className={cn('text-xs sm:text-[13px] font-bold', cfg.text)}>{banner.title}</p>
            </div>
            <p className={cn('text-[11px] sm:text-xs mt-0.5 leading-relaxed opacity-85', cfg.text)}>
              {banner.message}
            </p>
            {banner.action && (
              <button
                onClick={() => (window.location.href = banner.action!.href)}
                className={cn(
                  'inline-flex items-center gap-1 mt-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shadow-2xs',
                  cfg.action,
                )}
              >
                {banner.action.label}
                <ChevronRight className="w-3 h-3" />
              </button>
            )}
          </div>
          {banner.dismissible && (
            <button
              onClick={() => onDismiss(banner.id)}
              className={cn(
                'shrink-0 w-6 h-6 rounded-lg flex items-center justify-center opacity-60 hover:opacity-100',
                'hover:bg-black/10 transition-all duration-150', cfg.text,
              )}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  )
}

// ── Main Banner ────────────────────────────────────────────────────────────────
export function AdminBanner({ className, onDismiss, userName, userId, termInfo }: AdminBannerProps) {
  const [now,          setNow]          = useState<Date>(() => new Date())
  const [sessionStart, setSessionStart] = useState<Date | null>(null)
  const [quoteIndex,   setQuoteIndex]   = useState(0)
  const [banners,      setBanners]      = useState<BannerMessage[]>([])
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set())
  const [greetingIndex, setGreetingIndex] = useState(0)
  const initialised = useRef(false)

  const firstName = (userName?.split(' ')[0] || 'Admin')

  // Persistent session clock
  useEffect(() => {
    const existing = readSessionStart(userId)
    const nowDate = new Date()

    if (existing) {
      const diffHours = (nowDate.getTime() - existing.getTime()) / (1000 * 60 * 60)
      if (diffHours > MAX_SESSION_HOURS) {
        writeSessionStart(userId, nowDate)
        setSessionStart(nowDate)
      } else {
        setSessionStart(existing)
      }
    } else {
      writeSessionStart(userId, nowDate)
      setSessionStart(nowDate)
    }

    const tick = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(tick)
  }, [userId])

  useEffect(() => {
    if (!userId) return
    const existing = readSessionStart(userId)
    if (!existing) {
      const fresh = new Date()
      writeSessionStart(userId, fresh)
      setSessionStart(fresh)
    } else {
      setSessionStart(existing)
    }
  }, [userId])

  const handleResetSession = useCallback(() => {
    const fresh = new Date()
    writeSessionStart(userId, fresh)
    setSessionStart(fresh)
  }, [userId])

  useEffect(() => {
    if (initialised.current) return
    initialised.current = true
    const saved = localStorage.getItem('dismissed_banners')
    const savedSet = new Set<string>()
    if (saved) { try { JSON.parse(saved).forEach((id: string) => savedSet.add(id)) } catch {} }
    setDismissedIds(savedSet)

    const load = async () => {
      try {
        const { data } = await supabase.from('school_settings').select('current_term,current_session').single()
        const term    = data?.current_term    || 'First'
        const session = data?.current_session || '2024/2025'
        const all: BannerMessage[] = [
          { id: 'term-notice', title: `${formatTerm(term)} · ${session}`, message: `Welcome to ${formatTerm(term)} of the ${session} academic session. Ensure all broad sheets & score records are up to date.`, type: 'info', dismissible: true },
          { id: 'reports-due', title: 'Terminal Assessment In Progress', message: 'Report cards are due for evaluation. Review broad sheets before publishing to student portals.', type: 'warning', dismissible: true, action: { label: 'Open Broad Sheet', href: '/admin/broad-sheet' } },
        ]
        setBanners(all.filter(b => !savedSet.has(b.id)))
      } catch {}
    }
    load()
  }, [])

  const hour = now.getHours()
  const period = useMemo(() => getTimePeriod(hour), [hour])
  const GreetIcon = useMemo(() => getGreetingIcon(hour), [hour])
  const greetingsList = useMemo(() => getGreetingsList(hour), [hour])

  useEffect(() => {
    const timer = setInterval(() => {
      setGreetingIndex((prev) => (prev + 1) % greetingsList.length)
    }, LANGUAGE_ROTATION_MS)
    return () => clearInterval(timer)
  }, [greetingsList.length])

  const cycleLanguage = () => {
    setGreetingIndex((prev) => (prev + 1) % greetingsList.length)
  }

  const currentGreeting = greetingsList[greetingIndex] ?? greetingsList[0]
  const greeting = useMemo(() => hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : hour < 21 ? 'Good evening' : 'Good night', [hour])
  const quote = useMemo(() => { const p = QUOTE_BANK[period]; return p[(getDayOfYear() + quoteIndex) % p.length] }, [period, quoteIndex])
  const timeFull = useMemo(() => fmt12(now, true),  [now])
  const timeShort = useMemo(() => fmt12(now, false), [now])
  const dateLong = useMemo(() => now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }), [now])
  const dateShort = useMemo(() => now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }), [now])
  
  const onlineFull = useMemo(() => {
    if (!sessionStart) return '00:00:00'
    const t = Math.max(0, Math.floor((now.getTime() - sessionStart.getTime()) / 1000))
    return [Math.floor(t/3600), Math.floor((t%3600)/60), t%60].map(n => String(n).padStart(2,'0')).join(':')
  }, [now, sessionStart])

  const onlineShort = useMemo(() => {
    if (!sessionStart) return '0m'
    const t = Math.max(0, Math.floor((now.getTime() - sessionStart.getTime()) / 1000))
    const h = Math.floor(t/3600), m = Math.floor((t%3600)/60)
    return h > 0 ? `${h}h ${m}m` : `${m}m`
  }, [now, sessionStart])

  const academicInfo = useMemo(() => termInfo?.term
    ? { term: formatTerm(termInfo.term), session: termInfo.session }
    : { term: 'Current Term', session: '2026/2027' }, [termInfo])

  const handleDismiss = useCallback((id: string) => {
    setDismissedIds(prev => {
      const next = new Set(prev); next.add(id)
      localStorage.setItem('dismissed_banners', JSON.stringify([...next]))
      return next
    })
    setBanners(prev => {
      const next = prev.filter(b => b.id !== id)
      if (!next.length) onDismiss?.()
      return next
    })
  }, [onDismiss])

  return (
    <div className={cn('w-full max-w-full min-w-0 space-y-2.5 box-border', className)}>
      {/* ═══ EXECUTIVE HERO BANNER ═══ */}
      <div
        className="relative w-full max-w-full overflow-hidden rounded-xl sm:rounded-2xl shadow-md sm:shadow-xl border border-white/10"
        style={{
          background: 'linear-gradient(135deg, #030a1c 0%, #081942 40%, #0d2864 75%, #153e8a 100%)',
          isolation: 'isolate',
        }}
      >
        {/* Ambient mesh glows */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-blue-500/15 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full bg-indigo-600/15 blur-3xl" />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        </div>

        <div className="relative z-10 w-full">
          
          {/* TOP BAR */}
          <div className="flex items-center justify-between px-3.5 sm:px-6 pt-3 sm:pt-4 pb-2 border-b border-white/10">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-6 w-6 sm:h-7 sm:w-7 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <Shield className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-300" />
              </div>
              <div className="min-w-0">
                <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.15em] text-blue-200/80 leading-none truncate">
                  Admin Portal
                </p>
                <div className="flex items-center gap-1 mt-0.5">
                  <GraduationCap className="h-2.5 w-2.5 text-blue-300/60 shrink-0" />
                  <p className="text-[9px] sm:text-[10px] text-blue-300/75 font-semibold truncate">
                    {academicInfo.term}{academicInfo.session ? ` · ${academicInfo.session}` : ''}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/10">
                <BookOpen className="h-3 w-3 text-blue-300" />
                <span className="text-[10px] font-semibold text-blue-100">{academicInfo.term}</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 sm:py-1 rounded-full bg-emerald-400/15 border border-emerald-400/30">
                <LivePulse />
                <span className="text-[9px] sm:text-[10px] font-black text-emerald-300 uppercase tracking-wider">Live</span>
              </div>
            </div>
          </div>

          {/* MAIN HERO CONTENT */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-3.5 sm:gap-6 p-3.5 sm:p-6">
            
            {/* LEFT: GREETING & STATUS BADGES */}
            <div className="flex flex-col justify-between gap-3 min-w-0">
              
              <div className="space-y-1 sm:space-y-1.5 min-w-0">
                <div className="flex items-center gap-1.5">
                  <div className="h-5 w-5 sm:h-6 sm:w-6 rounded-md bg-amber-400/15 border border-amber-300/20 flex items-center justify-center shrink-0">
                    <GreetIcon className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-300" />
                  </div>
                  <span className="text-[11px] sm:text-xs text-blue-100/80 font-medium capitalize">{greeting}</span>
                </div>

                {/* Rotating Nigerian-Language Greeting (Tap to cycle) */}
                <div
                  className="flex flex-col justify-center cursor-pointer select-none rounded-lg hover:bg-white/5 transition-colors w-full p-1 -ml-1 focus:outline-none focus:ring-1 focus:ring-amber-400/40 touch-manipulation"
                  onClick={cycleLanguage}
                  onKeyDown={(e) => e.key === 'Enter' && cycleLanguage()}
                  role="button"
                  tabIndex={0}
                  aria-label="Switch greeting language"
                  title="Tap to switch language"
                >
                  <AnimatePresence mode="popLayout">
                    <motion.div
                      key={currentGreeting.text}
                      initial={{ opacity: 0, y: 18, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -18, scale: 0.95 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                      className="flex flex-col gap-1 min-w-0"
                    >
                      <h1 className="text-xl xs:text-2xl sm:text-3xl md:text-4xl font-black text-white leading-tight drop-shadow-md flex flex-wrap items-center gap-x-2">
                        <span className="text-xl xs:text-2xl sm:text-3xl">{currentGreeting.emoji}</span>
                        <span>{currentGreeting.text},</span>
                        <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-200 bg-clip-text text-transparent">
                          {firstName}!
                        </span>
                      </h1>

                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-bold tracking-wider uppercase bg-white/10 text-amber-200 border border-white/15 px-2 py-0.5 rounded-full backdrop-blur-sm">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                          {currentGreeting.lang}
                        </span>
                        <span className="text-[9px] sm:text-[10px] text-white/40 font-medium">Tap to change</span>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              {/* Status Chips */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-1">
                {[
                  { icon: Activity,   label: 'All systems operational', color: 'text-emerald-300', bg: 'bg-emerald-400/10 border-emerald-400/20' },
                  { icon: TrendingUp, label: 'Real-time sync active',   color: 'text-blue-300',    bg: 'bg-blue-400/10 border-blue-400/20' },
                  { icon: Zap,        label: 'Optimal performance',     color: 'text-amber-300',   bg: 'bg-amber-400/10 border-amber-400/20' },
                ].map(({ icon: Icon, label, color, bg }) => (
                  <div key={label} className={cn('flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full border text-[9px] sm:text-[10px] font-semibold', bg, color)}>
                    <Icon className={cn('h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0', color)} />
                    <span className="text-white/80">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT: METRIC CLOCK TILES */}
            <div className="grid grid-cols-3 lg:grid-cols-1 gap-1.5 sm:gap-2 lg:w-48 shrink-0">
              <ClockTile icon={Calendar} label="Date">
                <span className="text-[11px] sm:text-xs block truncate">{dateShort}</span>
              </ClockTile>

              <ClockTile icon={Clock} label="Time">
                <span className="flex items-baseline gap-1">
                  <span className="font-mono text-[11px] sm:text-sm tracking-tight">{timeShort.time}</span>
                  <span className="text-[8.5px] sm:text-[10px] font-black text-amber-300">{timeShort.period}</span>
                </span>
              </ClockTile>

              <ClockTile icon={Timer} label="Online" accent onReset={handleResetSession}>
                <span className="font-mono text-[11px] sm:text-xs block truncate">{onlineShort}</span>
              </ClockTile>
            </div>
          </div>

          {/* QUOTE FOOTER RIBBON */}
          <div className="border-t border-white/10 bg-white/[0.03] backdrop-blur-md px-3.5 sm:px-6 py-2.5 sm:py-3">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${period}-${quoteIndex}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
                className="flex items-start gap-2.5 sm:gap-3"
              >
                <div className="h-6 w-6 rounded-md bg-amber-400/15 border border-amber-300/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Quote className="h-3 w-3 text-amber-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] sm:text-[12.5px] text-blue-50/90 italic leading-snug">
                    &ldquo;{quote.text}&rdquo;
                  </p>
                  <div className="flex items-center justify-between mt-1.5 flex-wrap gap-2">
                    <div className="flex items-center gap-1.5 truncate">
                      <p className="text-[9.5px] sm:text-[10px] font-bold text-amber-200/80 truncate">— {quote.author}</p>
                      <span className="text-white/30 text-[9px]">&bull;</span>
                      <p className="text-[8.5px] sm:text-[9px] text-blue-300/60 font-medium truncate">{quote.role}</p>
                    </div>
                    <button
                      onClick={() => setQuoteIndex(i => i + 1)}
                      className="flex items-center gap-1 px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-semibold border border-white/10 hover:border-white/25 text-white/50 hover:text-white hover:bg-white/10 transition-colors shrink-0 touch-manipulation"
                    >
                      <RefreshCw className="w-2.5 h-2.5" />
                      <span>New quote</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Bottom accent glow bar */}
        <div className="h-0.5 bg-gradient-to-r from-amber-500 via-amber-300 to-yellow-200" />
      </div>

      {/* Alert strips */}
      <AnimatePresence initial={false}>
        {banners.map(banner => (
          <BannerStrip key={banner.id} banner={banner} onDismiss={handleDismiss} />
        ))}
      </AnimatePresence>
    </div>
  )
}