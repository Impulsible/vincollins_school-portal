/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'

import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles, Rocket, Clock, Timer, CheckCircle2, RefreshCw,
  GraduationCap, TrendingUp, Quote, BookOpen, Star, PartyPopper,
  FileText, Pencil, Heart, Zap, Trophy, Target,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '@/components/ui/tooltip'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase/client'

// ── Types ────────────────────────────────────────────────────────────────────
export interface AcademicStats {
  termProgress: string
  completedSubjects: number
  totalSubjects: number
  averagePercentage: number
  marksObtained: number
  totalMarks: number
  totalObtainable: number
  highestScore: number
  lowestScore: number
  pendingTheoryCount: number
}

export interface PupilBannerProps {
  fullName: string
  firstName?: string
  className?: string
  class?: string
  classArm?: string
  currentTerm?: string
  currentSession?: string
  pupilId?: string
  photoUrl?: string
  onTabChange?: (tab: string) => void
  onRefresh?: () => void
  academicStats?: Partial<AcademicStats>
}

interface BgShape {
  shape: 'circle' | 'star'
  w: number
  h: number
  color: string
  delay: number
  top?: string
  left?: string
  right?: string
  bottom?: string
}

// ── Constants ────────────────────────────────────────────────────────────────
const MARKS_PER_SUBJECT = 100
const QUOTE_ROTATION_MS = 15000
const LANGUAGE_ROTATION_MS = 4500
const MAX_SESSION_HOURS = 12

const TITLE_PREFIXES = ['dr.', 'dr', 'prof.', 'prof', 'mr.', 'mr', 'mrs.', 'mrs', 'ms.', 'ms', 'master', 'master.']

const CONFETTI_COLORS = [
  'bg-pink-400', 'bg-yellow-400', 'bg-cyan-400',
  'bg-violet-400', 'bg-emerald-400', 'bg-orange-400',
]

// ── Grading & Remark Standards (Directly matching Results Page) ─────────────
const REMARK_TIERS = [
  { min: 80, remark: 'Excellent', emoji: '🏆', gradient: 'from-emerald-500 via-teal-600 to-emerald-700' },
  { min: 70, remark: 'Very Good', emoji: '🌟', gradient: 'from-blue-500 via-blue-600 to-cyan-700' },
  { min: 60, remark: 'Good', emoji: '⭐', gradient: 'from-cyan-500 via-teal-600 to-blue-700' },
  { min: 50, remark: 'Satisfactory', emoji: '📚', gradient: 'from-amber-500 via-amber-600 to-yellow-700' },
  { min: 40, remark: 'Average', emoji: '📖', gradient: 'from-orange-500 via-orange-600 to-amber-700' },
  { min: 0, remark: 'Fair', emoji: '💪', gradient: 'from-rose-500 via-rose-600 to-red-700' },
]

const getRemarkData = (avg: number) =>
  REMARK_TIERS.find(t => avg >= t.min) ?? REMARK_TIERS[REMARK_TIERS.length - 1]

const getEmptyStats = (): AcademicStats => ({
  termProgress: '0/0',
  completedSubjects: 0,
  totalSubjects: 0,
  averagePercentage: 0,
  marksObtained: 0,
  totalMarks: 0,
  totalObtainable: 0,
  highestScore: 0,
  lowestScore: 0,
  pendingTheoryCount: 0,
})

const QUOTES = {
  morning: [
    { text: "Every morning is a new chance to shine, {name}! 🌟", author: "School Motto" },
    { text: "Today is a great day to learn something amazing, {name}!", author: "Your Teacher" },
    { text: "You are smart, kind, and capable, {name}. Believe it!", author: "Vincollins" },
    { text: "Rise and shine, {name}! The world is waiting for your brilliance!", author: "Vincollins" },
  ],
  afternoon: [
    { text: "You're doing amazing, {name}! Keep going strong!", author: "Your Teacher" },
    { text: "Hard work + fun = success! You've got this, {name}!", author: "School Motto" },
    { text: "You're a star, {name}! Never forget how bright you shine!", author: "Vincollins" },
    { text: "Stay curious, {name}! The world is full of wonders to discover!", author: "Your Teacher" },
  ],
  evening: [
    { text: "You did great today, {name}! Rest and dream big!", author: "Your Teacher" },
    { text: "Sleep well, {name}. Tomorrow brings new adventures!", author: "School Motto" },
    { text: "The best part of learning is that it never ends, {name}. Good night!", author: "Your Teacher" },
    { text: "Sleep tight, {name}! Tomorrow you'll wake up even stronger!", author: "Your Teacher" },
  ],
}

// ── Helpers ──────────────────────────────────────────────────────────────────
const extractFirstName = (fullName: string, explicitFirstName?: string): string => {
  if (explicitFirstName && explicitFirstName.trim()) {
    return explicitFirstName.trim()
  }
  if (!fullName) return 'Student'

  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 0) return 'Student'

  if (TITLE_PREFIXES.includes(parts[0].toLowerCase()) && parts.length > 1) {
    return parts[1]
  }

  return parts[0]
}

const getQuoteSet = (hour: number) => {
  if (hour >= 17) return QUOTES.evening
  if (hour >= 12) return QUOTES.afternoon
  return QUOTES.morning
}

const getPersonalizedQuote = (hour: number, firstName: string) => {
  const quoteSet = getQuoteSet(hour)
  const now = new Date()
  const seed = now.getDate() + now.getHours() + now.getMinutes()
  const quote = quoteSet[seed % quoteSet.length]
  return {
    text: quote.text.replace(/\{name\}/g, firstName),
    author: quote.author,
  }
}

const formatDuration = (start: Date | null, current: Date | null): string => {
  if (!start || !current) return '00:00:00'
  const secs = Math.max(0, Math.floor((current.getTime() - start.getTime()) / 1000))
  const h = String(Math.floor(secs / 3600)).padStart(2, '0')
  const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0')
  const s = String(secs % 60).padStart(2, '0')
  return `${h}:${m}:${s}`
}

// ── Background Shapes ────────────────────────────────────────────────────────
const BG_SHAPES: BgShape[] = [
  { shape: 'circle', w: 280, h: 280, top: '-80px', left: '-80px', color: 'bg-emerald-500/5', delay: 0 },
  { shape: 'circle', w: 200, h: 200, top: '60%', left: '-60px', color: 'bg-violet-500/5', delay: 0.5 },
  { shape: 'circle', w: 250, h: 250, top: '-60px', right: '10%', color: 'bg-amber-500/5', delay: 1 },
  { shape: 'circle', w: 150, h: 150, bottom: '-30px', right: '5%', color: 'bg-cyan-500/5', delay: 1.5 },
  { shape: 'star', w: 30, h: 30, top: '15%', left: '8%', color: 'text-yellow-300/20', delay: 0.2 },
  { shape: 'star', w: 25, h: 25, top: '75%', left: '20%', color: 'text-pink-300/20', delay: 0.8 },
  { shape: 'star', w: 28, h: 28, top: '35%', right: '15%', color: 'text-cyan-300/20', delay: 1.2 },
  { shape: 'star', w: 20, h: 20, bottom: '25%', left: '50%', color: 'text-white/15', delay: 0.6 },
  { shape: 'star', w: 22, h: 22, top: '55%', right: '25%', color: 'text-violet-300/20', delay: 0.9 },
  { shape: 'star', w: 18, h: 18, bottom: '15%', right: '40%', color: 'text-amber-300/20', delay: 1.4 },
]

const BgShapes = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none">
    {BG_SHAPES.map((s, i) => {
      const positionStyle = { top: s.top, left: s.left, right: s.right, bottom: s.bottom }
      return s.shape === 'circle' ? (
        <motion.div
          key={i}
          className={cn('absolute rounded-full', s.color)}
          style={{ width: s.w, height: s.h, ...positionStyle }}
          animate={{ scale: [1, 1.1, 1], opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 8 + i * 1.5, delay: s.delay, repeat: Infinity, ease: 'easeInOut' }}
        />
      ) : (
        <motion.div
          key={i}
          className={cn('absolute', s.color)}
          style={positionStyle}
          animate={{ rotate: [0, 25, -25, 0], scale: [1, 1.3, 1], y: [0, -10, 0] }}
          transition={{ duration: 5 + i * 0.8, delay: s.delay, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Star size={s.w} fill="currentColor" />
        </motion.div>
      )
    })}
  </div>
)

// ── Confetti ─────────────────────────────────────────────────────────────────
const ConfettiPiece = ({ delay, color, x, rot, duration }: {
  delay: number; color: string; x: number; rot: number; duration: number;
}) => (
  <motion.div
    initial={{ x: `${x}%`, y: -20, rotate: rot, opacity: 1, scale: 0 }}
    animate={{ y: '110vh', rotate: rot + 720, opacity: 0, scale: 1 }}
    transition={{ duration, delay, ease: 'easeOut' }}
    className={cn('absolute w-2.5 h-2.5 rounded-sm', color)}
  />
)

// ── Meta Badge ───────────────────────────────────────────────────────────────
const MetaBadge = ({
  icon: Icon, children, tone = 'default', className: cls,
}: {
  icon?: React.ComponentType<{ className?: string }>
  children: React.ReactNode
  tone?: 'default' | 'cyan' | 'violet' | 'emerald' | 'yellow' | 'orange'
  className?: string
}) => {
  const tones = {
    default: 'bg-white/10 text-white/90 border-white/10',
    cyan: 'bg-cyan-400/15 text-cyan-200 border-cyan-400/20',
    violet: 'bg-violet-400/15 text-violet-200 border-violet-400/20',
    emerald: 'bg-emerald-400/20 text-emerald-200 border-emerald-400/30',
    yellow: 'bg-yellow-400/20 text-yellow-200 border-yellow-400/30',
    orange: 'bg-orange-400/20 text-orange-200 border-orange-400/30',
  }
  return (
    <span className={cn(
      'inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full border backdrop-blur-sm',
      tones[tone], cls
    )}>
      {Icon && <Icon className="h-3 w-3" />}
      {children}
    </span>
  )
}

// ── Class Badge ──────────────────────────────────────────────────────────────
const ClassBadge = ({
  icon: Icon, children, tone = 'default',
}: {
  icon: React.ComponentType<{ className?: string }>
  children: React.ReactNode
  tone?: 'default' | 'emerald' | 'orange'
}) => {
  const tones = {
    default: 'bg-white/10 text-white border-white/15 hover:bg-white/20',
    emerald: 'bg-emerald-400/20 text-emerald-200 border-emerald-400/30',
    orange: 'bg-orange-400/20 text-orange-200 border-orange-400/30',
  }
  return (
    <Badge className={cn(
      'border backdrop-blur-sm px-2.5 py-0.5 rounded-lg font-semibold text-[10px] gap-1',
      tones[tone]
    )}>
      <Icon className="h-3 w-3" />
      {children}
    </Badge>
  )
}

// ── Stat Card ────────────────────────────────────────────────────────────────
const StatCard = ({
  gradient, icon, value, label, sub, pulse, delay = 0,
}: {
  gradient: string
  icon: React.ReactNode
  value: React.ReactNode
  label: string
  sub?: string
  pulse?: boolean
  delay?: number
}) => (
  <motion.div
    initial={{ opacity: 0, y: 20, scale: 0.9 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    transition={{ delay, type: 'spring', stiffness: 180, damping: 18 }}
    whileHover={{ y: -4, scale: 1.02 }}
    className="relative overflow-hidden rounded-2xl shadow-xl cursor-default group"
  >
    <div className={cn('absolute inset-0 bg-gradient-to-br', gradient)} />
    <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent" />
    <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-white/10 blur-xl group-hover:bg-white/20 transition-colors duration-500" />
    <div className="absolute -bottom-10 -left-6 w-28 h-28 rounded-full bg-white/5 blur-xl" />

    <div className="relative z-10 p-4 flex flex-col items-center text-center min-h-[130px] justify-between">
      <div className="flex items-center justify-center gap-2 mb-2">
        <div className="p-2 rounded-xl bg-white/20 backdrop-blur-md shadow-lg ring-1 ring-white/20">
          {icon}
        </div>
        {pulse && (
          <motion.div
            animate={{ scale: [1, 1.4, 1], opacity: [1, 0.4, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="w-2 h-2 rounded-full bg-white shadow-lg shadow-white/50"
          />
        )}
      </div>

      <p className="text-2xl md:text-3xl font-black text-white drop-shadow-md leading-none tracking-tight">
        {value}
      </p>

      <div className="mt-2 space-y-0.5">
        <p className="text-[10px] font-bold text-white/90 uppercase tracking-widest">{label}</p>
        {sub && <p className="text-[9px] text-white/70 font-medium truncate max-w-[140px] mx-auto">{sub}</p>}
      </div>
    </div>

    <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-white/40 to-transparent" />
  </motion.div>
)

// ── Term Progress Bar ────────────────────────────────────────────────────────
const TermProgressBar = ({ value, isComplete }: { value: number; isComplete: boolean }) => {
  const pct = Math.min(Math.round(value), 100)
  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold text-white/70 uppercase tracking-wide flex items-center gap-1">
          <Target className="h-3 w-3" />
          Term Completion
        </span>
        <span className="text-[10px] font-bold text-white">
          {isComplete ? '🎉 100% Complete!' : `${pct}%`}
        </span>
      </div>

      <div className="relative h-2 bg-white/10 rounded-full overflow-hidden border border-white/10">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 1.8, delay: 0.6, type: 'spring', stiffness: 60 }}
          className={cn(
            'h-full rounded-full relative overflow-hidden',
            isComplete
              ? 'bg-gradient-to-r from-yellow-400 via-amber-400 to-orange-400'
              : 'bg-gradient-to-r from-emerald-400 via-emerald-500 to-cyan-400'
          )}
        >
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
            animate={{ x: ['-100%', '200%'] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear', repeatDelay: 1 }}
          />
        </motion.div>
        {pct > 15 && (
          <div className="absolute inset-0 flex items-center pl-2">
            <span className="text-[8px] font-bold text-white drop-shadow-sm">{pct}%</span>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Animated Ring ────────────────────────────────────────────────────────────
const AnimatedRing = ({ isTermComplete }: { isTermComplete: boolean }) => {
  const colors = isTermComplete
    ? 'from-yellow-400 via-amber-400 to-orange-400'
    : 'from-emerald-400 via-teal-400 to-cyan-400'

  const ringLayers = [
    { inset: 'inset-0', opacity: 'opacity-70', duration: 12, direction: 360 },
    { inset: 'inset-1', opacity: 'opacity-50', duration: 8, direction: -360 },
  ]

  return (
    <div className="absolute -inset-2.5">
      {ringLayers.map((l, i) => (
        <motion.div
          key={i}
          animate={{ rotate: l.direction }}
          transition={{ duration: l.duration, repeat: Infinity, ease: 'linear' }}
          className={cn('absolute rounded-full bg-gradient-to-r', l.inset, l.opacity, colors)}
          style={{ borderRadius: '50%' }}
        />
      ))}
      <motion.div
        animate={{ scale: [1, 1.05, 1], opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        className={cn('absolute inset-2 rounded-full bg-gradient-to-r opacity-40', colors)}
        style={{ borderRadius: '50%' }}
      />
      {[0, 72, 144, 216, 288].map((deg, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 rounded-full bg-white/60 shadow-lg"
          animate={{ rotate: 360 }}
          transition={{ duration: 6 + i * 0.5, repeat: Infinity, ease: 'linear' }}
          style={{
            left: '50%',
            top: '50%',
            transform: `rotate(${deg}deg) translateX(45px)`,
          }}
        />
      ))}
    </div>
  )
}

// ── Encouragement Banner ────────────────────────────────────────────────────
const EncouragementBanner = ({
  variant, firstName, completed, totalSubjects,
}: {
  variant: 'complete' | 'almost' | 'keepgoing'
  firstName: string
  completed: number
  totalSubjects: number
}) => {
  const configs = {
    complete: {
      bg: 'from-yellow-500/20 via-amber-500/20 to-orange-500/20 border-yellow-400/30',
      textColor: 'text-yellow-100',
      leftIcon: (
        <motion.div animate={{ rotate: [0, 15, -15, 0], scale: [1, 1.2, 1] }} transition={{ duration: 1, repeat: Infinity }}>
          <PartyPopper className="h-4 w-4 text-yellow-300 shrink-0" />
        </motion.div>
      ),
      rightIcon: (
        <motion.div animate={{ scale: [1, 1.3, 1], opacity: [1, 0.6, 1] }} transition={{ duration: 1.5, repeat: Infinity }}>
          <Sparkles className="h-3.5 w-3.5 text-yellow-300 shrink-0" />
        </motion.div>
      ),
      message: (
        <>🎉 <span className="text-yellow-300">{firstName}</span> completed all <span className="text-yellow-300 font-extrabold">{completed}/{totalSubjects}</span> subjects! 🌟</>
      ),
    },
    almost: {
      bg: 'from-emerald-500/20 to-cyan-500/20 border-emerald-400/30',
      textColor: 'text-emerald-100',
      leftIcon: <Zap className="h-4 w-4 text-emerald-300 shrink-0 animate-pulse" />,
      rightIcon: <Sparkles className="h-3.5 w-3.5 text-emerald-300 shrink-0 ml-auto animate-pulse" />,
      message: (<>⚡ {completed}/{totalSubjects} subjects graded - Almost there, <span className="text-emerald-200">{firstName}</span>!</>),
    },
    keepgoing: {
      bg: 'from-blue-500/20 to-violet-500/20 border-blue-400/30',
      textColor: 'text-blue-100',
      leftIcon: <Heart className="h-4 w-4 text-blue-300 shrink-0 animate-pulse" />,
      rightIcon: <Rocket className="h-3.5 w-3.5 text-blue-300 shrink-0 ml-auto animate-bounce" />,
      message: (<>💪 {completed}/{totalSubjects} subjects graded - Keep going, <span className="text-blue-200">{firstName}</span>!</>),
    },
  }
  const cfg = configs[variant]
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ delay: variant === 'complete' ? 0.5 : 1, type: 'spring' }}
      className={cn('mt-2 flex items-center gap-2 backdrop-blur-sm rounded-xl p-2 border bg-gradient-to-r', cfg.bg)}
    >
      {cfg.leftIcon}
      <p className={cn('text-xs font-bold flex-1', cfg.textColor)}>{cfg.message}</p>
      {cfg.rightIcon}
    </motion.div>
  )
}

// ═══════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════
export function PupilBanner({
  fullName,
  firstName: propFirstName,
  className: wrapperClassName,
  class: pupilClassProp,
  classArm: pupilClassArmProp,
  currentTerm: propTerm,
  currentSession: propSession,
  pupilId: propPupilId,
  photoUrl,
  onRefresh,
  academicStats: propsAcademicStats,
}: PupilBannerProps) {
  const [mounted, setMounted] = useState(false)
  const [currentTime, setCurrentTime] = useState<Date | null>(null)
  const [sessionStart, setSessionStart] = useState<Date | null>(null)
  const [avatarError, setAvatarError] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [showCelebration, setShowCelebration] = useState(false)
  const [showTermComplete, setShowTermComplete] = useState(false)
  const [quoteKey, setQuoteKey] = useState(0)
  const [greetingIndex, setGreetingIndex] = useState(0)

  // Internal profile & settings state fallback
  const [detectedClass, setDetectedClass] = useState<string>(pupilClassProp || '')
  const [detectedClassArm, setDetectedClassArm] = useState<string>(pupilClassArmProp || '')
  const [activeTerm, setActiveTerm] = useState<string>(propTerm || '')
  const [activeSession, setActiveSession] = useState<string>(propSession || '')
  const [activePupilId, setActivePupilId] = useState<string>(propPupilId || '')

  const prevAvg = useRef(0)
  const hasShownTermCompleteToast = useRef(false)

  // ─── First Name Calculation ──────────────────────────────────────────
  const firstName = useMemo(
    () => extractFirstName(fullName || 'Student', propFirstName),
    [fullName, propFirstName]
  )

  // ─── Academic Stats State ────────────────────────────────────────────
  const [academicStats, setAcademicStats] = useState<AcademicStats>(() => getEmptyStats())
  const [loading, setLoading] = useState(true)

  // ─── Clock Mount ───────────────────────────────────────────────────────
  useEffect(() => {
    setMounted(true)
    setCurrentTime(new Date())
    const t = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  // ─── Resolve Pupil ID, Term, and Session from Auth / School Settings ───
  useEffect(() => {
    const resolveContext = async () => {
      // 1. Resolve student ID if not passed
      let currentId = propPupilId || activePupilId
      if (!currentId) {
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user?.id) {
          currentId = session.user.id
          setActivePupilId(currentId)
        }
      }

      // 2. Resolve Class if missing
      if (currentId && (!detectedClass || !detectedClassArm)) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('class, class_name, class_arm')
          .eq('id', currentId)
          .maybeSingle()

        if (profile) {
          if (profile.class || profile.class_name) {
            setDetectedClass(profile.class || profile.class_name)
          }
          if (profile.class_arm) {
            setDetectedClassArm(profile.class_arm)
          }
        }
      }

      // 3. Resolve current term and session from school settings if missing
      if (!propTerm || !propSession) {
        const { data: settings } = await supabase
          .from('school_settings')
          .select('current_term, current_session')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        if (settings) {
          if (!propTerm && settings.current_term) setActiveTerm(settings.current_term)
          if (!propSession && settings.current_session) setActiveSession(settings.current_session)
        }
      } else {
        setActiveTerm(propTerm)
        setActiveSession(propSession)
      }
    }

    void resolveContext()
  }, [propPupilId, propTerm, propSession])

  // ─── Session Timer ─────────────────────────────────────────────────────
  useEffect(() => {
    const targetId = propPupilId || activePupilId
    if (!mounted || !targetId) return

    const storageKey = `pupil_session_${targetId}`
    const stored = localStorage.getItem(storageKey)
    const now = new Date()

    if (stored) {
      const storedTime = new Date(stored)
      const diffHours = (now.getTime() - storedTime.getTime()) / (1000 * 60 * 60)

      if (diffHours > MAX_SESSION_HOURS) {
        localStorage.setItem(storageKey, now.toISOString())
        setSessionStart(now)
      } else {
        setSessionStart(storedTime)
      }
    } else {
      localStorage.setItem(storageKey, now.toISOString())
      setSessionStart(now)
    }
  }, [mounted, propPupilId, activePupilId])

  // ─── Fetch Stats: Exact Mirror of Results Page ─────────────────────────
  const fetchStats = useCallback(async () => {
    const targetId = propPupilId || activePupilId
    const targetTerm = propTerm || activeTerm
    const targetSession = propSession || activeSession

    if (!targetId || !targetTerm || !targetSession) {
      setLoading(false)
      return
    }

    try {
      // 1. Fetch scores directly from primary_scores exactly like Results Page
      const { data: scoresData, error: scoresError } = await supabase
        .from('primary_scores')
        .select('*')
        .eq('student_id', targetId)
        .eq('term', targetTerm)
        .eq('academic_year', targetSession)

      let rawRows = scoresData || []

      // 2. Fallback: If primary_scores is empty, check report_cards
      if ((scoresError || rawRows.length === 0)) {
        const { data: rc } = await supabase
          .from('report_cards')
          .select('subjects, total_subjects, average_score, overall_average, total_marks, total_score')
          .eq('student_id', targetId)
          .eq('term', targetTerm)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        if (rc) {
          const rcSubjects = Array.isArray(rc.subjects) ? rc.subjects : []
          if (rcSubjects.length > 0) {
            rawRows = rcSubjects.map((s: any) => ({
              subject: s.subject || s.subject_name || s.name || '',
              ca_score: s.ca ?? s.ca_score ?? 0,
              exam_score: s.exam ?? s.exam_score ?? 0,
              total_score: s.total ?? s.total_score ?? s.score ?? 0,
            }))
          } else {
            const avg = Number(rc.overall_average ?? rc.average_score ?? 0)
            const marks = Number(rc.total_marks ?? rc.total_score ?? 0)
            const totalSubjs = Number(rc.total_subjects ?? (marks > 0 && avg > 0 ? Math.round(marks / avg) : 0))

            setAcademicStats({
              termProgress: `${totalSubjs}/${totalSubjs}`,
              completedSubjects: totalSubjs,
              totalSubjects: totalSubjs,
              averagePercentage: avg,
              marksObtained: marks,
              totalMarks: marks,
              totalObtainable: totalSubjs * MARKS_PER_SUBJECT,
              highestScore: 0,
              lowestScore: 0,
              pendingTheoryCount: 0,
            })
            setLoading(false)
            return
          }
        }
      }

      if (!rawRows || rawRows.length === 0) {
        setAcademicStats(getEmptyStats())
        setLoading(false)
        return
      }

      // 3. Map scores and prevent duplicate rows for the same subject throwing off totals
      const subjectMap: Record<string, {
        subject: string
        ca_score: number
        exam_score: number
        total_score: number
        isDone: boolean
        isPending: boolean
      }> = {}

      rawRows.forEach((s: any) => {
        const rawSubject = (s.subject || '').trim()
        if (!rawSubject) return

        const key = rawSubject.toLowerCase()
        const ca = Number(s.ca_score) || 0
        const exam = Number(s.exam_score) || 0
        const total = s.total_score != null && !isNaN(Number(s.total_score)) && Number(s.total_score) > 0
          ? Number(s.total_score)
          : (ca + exam)

        const isDone = total > 0 || exam > 0 || ca > 0
        const isPending = ca > 0 && exam === 0

        // If duplicate entry exists, take the one with higher or valid score
        if (!subjectMap[key] || total > subjectMap[key].total_score) {
          subjectMap[key] = {
            subject: rawSubject,
            ca_score: ca,
            exam_score: exam,
            total_score: total,
            isDone,
            isPending,
          }
        }
      })

      const uniqueScores = Object.values(subjectMap)
      const totalSubjects = uniqueScores.length

      // Exact formulas matching Results Page
      const totalMarks = uniqueScores.reduce((sum, s) => sum + s.total_score, 0)
      const totalObtainable = totalSubjects * MARKS_PER_SUBJECT
      const averageScore = totalSubjects > 0
        ? Math.round((totalMarks / totalSubjects) * 100) / 100
        : 0

      const completedSubjects = uniqueScores.filter(s => s.isDone).length
      const pendingTheoryCount = uniqueScores.filter(s => s.isPending).length
      const highestScore = totalSubjects > 0 ? Math.max(...uniqueScores.map(s => s.total_score)) : 0
      const lowestScore = totalSubjects > 0 ? Math.min(...uniqueScores.map(s => s.total_score)) : 0

      setAcademicStats({
        termProgress: `${completedSubjects}/${totalSubjects}`,
        completedSubjects,
        totalSubjects,
        averagePercentage: averageScore,
        marksObtained: totalMarks,
        totalMarks,
        totalObtainable,
        highestScore,
        lowestScore,
        pendingTheoryCount,
      })
    } catch (err) {
      console.error('Error fetching pupil banner academic stats:', err)
      setAcademicStats(getEmptyStats())
    } finally {
      setLoading(false)
    }
  }, [propPupilId, activePupilId, propTerm, activeTerm, propSession, activeSession])

  useEffect(() => {
    void fetchStats()
  }, [fetchStats])

  // ─── Quote Rotation ────────────────────────────────────────────────────
  useEffect(() => {
    const interval = setInterval(() => setQuoteKey(p => p + 1), QUOTE_ROTATION_MS)
    return () => clearInterval(interval)
  }, [])

  // ─── Greetings Rotation (12 Nigerian Languages) ────────────────────────
  const currentHour = currentTime?.getHours() ?? 9

  const greetingsList = useMemo(() => {
    if (currentHour < 12) return [
      { text: 'Good Morning', emoji: '🌅', lang: 'English', sub: 'Ready to be amazing today?' },
      { text: 'Ẹ kaarọ', emoji: '🍎', lang: 'Yoruba', sub: 'Ready to be amazing today?' },
      { text: 'Ina kwana', emoji: '🌻', lang: 'Hausa', sub: 'Ready to be amazing today?' },
      { text: 'Ụtụtụ ọma', emoji: '🎨', lang: 'Igbo', sub: 'Ready to be amazing today?' },
      { text: 'How far this morning', emoji: '☕', lang: 'Pidgin', sub: 'Ready to be amazing today?' },
      { text: 'Emesiere', emoji: '🖍️', lang: 'Efik', sub: 'Ready to be amazing today?' },
      { text: "Ob'owia", emoji: '🪁', lang: 'Edo', sub: 'Ready to be amazing today?' },
      { text: 'Msugh u nder', emoji: '🧸', lang: 'Tiv', sub: 'Ready to be amazing today?' },
      { text: 'Awee', emoji: '🌼', lang: 'Urhobo', sub: 'Ready to be amazing today?' },
      { text: 'Na kpere', emoji: '🏫', lang: 'Igala', sub: 'Ready to be amazing today?' },
      { text: 'Nua', emoji: '☀️', lang: 'Ijaw', sub: 'Ready to be amazing today?' },
      { text: 'Ndawunyo', emoji: '🌟', lang: 'Kanuri', sub: 'Ready to be amazing today?' },
    ]
    if (currentHour < 17) return [
      { text: 'Good Afternoon', emoji: '☀️', lang: 'English', sub: "You're doing so well!" },
      { text: 'Ẹ kaasan', emoji: '🍉', lang: 'Yoruba', sub: "You're doing so well!" },
      { text: 'Ina wuni', emoji: '🦋', lang: 'Hausa', sub: "You're doing so well!" },
      { text: 'Ehihie ọma', emoji: '🧩', lang: 'Igbo', sub: "You're doing so well!" },
      { text: 'How far this afternoon', emoji: '😎', lang: 'Pidgin', sub: "You're doing so well!" },
      { text: 'Mesiere', emoji: '📚', lang: 'Efik', sub: "You're doing so well!" },
      { text: "Ob'avan", emoji: '⚽', lang: 'Edo', sub: "You're doing so well!" },
      { text: 'Msugh u pande', emoji: '🌳', lang: 'Tiv', sub: "You're doing so well!" },
      { text: 'Awee', emoji: '✏️', lang: 'Urhobo', sub: "You're doing so well!" },
      { text: 'Na rolu', emoji: '🏕️', lang: 'Igala', sub: "You're doing so well!" },
      { text: 'Nua', emoji: '🎨', lang: 'Ijaw', sub: "You're doing so well!" },
      { text: 'Kiari ndaso', emoji: '🌞', lang: 'Kanuri', sub: "You're doing so well!" },
    ]
    return [
      { text: 'Good Evening', emoji: '🌙', lang: 'English', sub: 'Time to review your day!' },
      { text: 'Ẹ kalẹ', emoji: '🦉', lang: 'Yoruba', sub: 'Time to review your day!' },
      { text: 'Barka da yamma', emoji: '📖', lang: 'Hausa', sub: 'Time to review your day!' },
      { text: 'Mgbede ọma', emoji: '✨', lang: 'Igbo', sub: 'Time to review your day!' },
      { text: 'How far this evening', emoji: '🌟', lang: 'Pidgin', sub: 'Time to review your day!' },
      { text: 'Esiere', emoji: '🏠', lang: 'Efik', sub: 'Time to review your day!' },
      { text: "Ob'ota", emoji: '🌌', lang: 'Edo', sub: 'Time to review your day!' },
      { text: 'Msugh u aikeghe', emoji: '⛺', lang: 'Tiv', sub: 'Time to review your day!' },
      { text: 'Awee', emoji: '🛋️', lang: 'Urhobo', sub: 'Time to review your day!' },
      { text: 'Na rọle', emoji: '🧩', lang: 'Igala', sub: 'Time to review your day!' },
      { text: 'Nua', emoji: '🕯️', lang: 'Ijaw', sub: 'Time to review your day!' },
      { text: 'Kajiri ndaso', emoji: '🌜', lang: 'Kanuri', sub: 'Time to review your day!' },
    ]
  }, [currentHour])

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

  // ─── Progress & Completion Metrics ─────────────────────────────────────
  const {
    completedSubjects: completed,
    totalSubjects,
    averagePercentage: avg,
    marksObtained,
    totalObtainable,
    pendingTheoryCount,
  } = academicStats

  // Term is complete when all registered subjects have been graded
  const isComplete = totalSubjects > 0 && completed === totalSubjects

  const termProgress = totalSubjects > 0
    ? isComplete
      ? 100
      : Math.min(Math.round((completed / totalSubjects) * 100), 99)
    : 0

  // ─── Grade Celebrations ────────────────────────────────────────────────
  useEffect(() => {
    const cur = academicStats.averagePercentage
    if (cur > 0 && prevAvg.current > 0 && cur > prevAvg.current) {
      const { remark, emoji } = getRemarkData(cur)
      setShowCelebration(true)
      toast.success(`${emoji} You're doing ${remark.toLowerCase()}! Amazing!`, { duration: 5000, position: 'top-center' })
      const t = setTimeout(() => setShowCelebration(false), 3500)
      prevAvg.current = cur
      return () => clearTimeout(t)
    }
    prevAvg.current = cur
  }, [academicStats.averagePercentage])

  // ─── Term Completion Celebration ───────────────────────────────────────
  useEffect(() => {
    if (isComplete && completed > 0 && !hasShownTermCompleteToast.current) {
      hasShownTermCompleteToast.current = true
      setShowTermComplete(true)
      toast.success(
        `🎉 All ${completed} subjects complete! Outstanding performance!`,
        { duration: 8000, position: 'top-center' }
      )
    }
  }, [isComplete, completed])

  // ─── Manual Refresh ────────────────────────────────────────────────────
  const handleRefresh = () => {
    if (refreshing) return
    setRefreshing(true)
    toast.loading('🔄 Syncing results…', { duration: 1000 })
    if (onRefresh) {
      onRefresh()
    }
    void fetchStats()
    setTimeout(() => {
      setRefreshing(false)
      toast.success('✅ Updated from primary scores!', { duration: 2000 })
    }, 1100)
  }

  // ─── Confetti ──────────────────────────────────────────────────────────
  const confettiItems = useMemo(() => (
    Array.from({ length: 50 }).map((_, i) => ({
      id: i,
      delay: i * 0.04,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      x: (i * 137.5) % 100,
      rot: (i * 73.7) % 360,
      duration: 2 + (i * 31.3) % 3,
    }))
  ), [])

  // ─── Display Properties ────────────────────────────────────────────────
  const quote = useMemo(
    () => getPersonalizedQuote(currentHour, firstName),
    [firstName, quoteKey, currentHour]
  )

  const formattedDate = currentTime?.toLocaleDateString('en-NG', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  }) ?? ''
  const formattedTime = currentTime?.toLocaleTimeString([], {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }) ?? ''
  const onlineDuration = useMemo(
    () => formatDuration(sessionStart, currentTime),
    [currentTime, sessionStart]
  )

  const showRemark = avg > 0 && totalSubjects > 0
  const remarkData = getRemarkData(avg)
  const avatarLetter = firstName.charAt(0).toUpperCase()
  const displayClass = pupilClassProp || detectedClass || ''
  const displayArm = pupilClassArmProp || detectedClassArm || ''

  const almostThreshold = Math.max(1, Math.round(totalSubjects * 0.7))
  const encouragement: 'complete' | 'almost' | 'keepgoing' | null = isComplete
    ? 'complete'
    : completed >= almostThreshold && totalSubjects > 0
      ? 'almost'
      : completed > 0
        ? 'keepgoing'
        : null

  // ─── Initial Skeleton ──────────────────────────────────────────────────
  if (!mounted) {
    return (
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-6 md:p-8 shadow-2xl mb-8">
        <div className="h-72 animate-pulse rounded-2xl bg-white/5" />
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, type: 'spring', stiffness: 100 }}
      className={cn(
        'relative overflow-hidden rounded-3xl shadow-2xl mb-8',
        'bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800',
        wrapperClassName
      )}
      suppressHydrationWarning
    >
      {/* Confetti Celebration */}
      <AnimatePresence>
        {(showCelebration || showTermComplete) && (
          <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden">
            {confettiItems.map(item => <ConfettiPiece key={item.id} {...item} />)}
          </div>
        )}
      </AnimatePresence>

      {/* Decorative Glow Backgrounds */}
      <BgShapes />
      <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-amber-500/5 blur-3xl pointer-events-none" />

      {/* Refresh Button */}
      <motion.button
        whileHover={{ scale: 1.15, rotate: 90 }}
        whileTap={{ scale: 0.88 }}
        onClick={handleRefresh}
        disabled={refreshing}
        className="absolute top-3 right-3 z-30 p-2 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/10 transition-all disabled:opacity-40 text-white shadow-lg"
        title="Sync academic scores"
      >
        <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} />
      </motion.button>

      <div className="relative z-10 p-5 md:p-6">
        {/* Top Meta Badges */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="flex flex-wrap items-center gap-1.5 mb-3 pr-10"
        >
          <MetaBadge>
            {formattedDate}
          </MetaBadge>

          <MetaBadge icon={Clock} tone="cyan" className="font-mono">
            {formattedTime}
          </MetaBadge>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium bg-white/10 backdrop-blur-sm px-2.5 py-1 rounded-full text-blue-200 border border-white/10 cursor-help">
                  <Timer className="h-3 w-3" />
                  Session: {onlineDuration}
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>⏱️ Active student session time</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {activeTerm && activeSession && (
            <MetaBadge tone="violet">
              📚 {activeTerm} Term · {activeSession}
            </MetaBadge>
          )}

          {isComplete && (
            <motion.span animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 1.2, repeat: Infinity }}>
              <MetaBadge tone="yellow">
                🏆 {completed}/{totalSubjects} Complete!
              </MetaBadge>
            </motion.span>
          )}
        </motion.div>

        {/* Hero Row */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-4">
          <motion.div
            initial={{ scale: 0, rotate: -200 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.3, type: 'spring', stiffness: 120 }}
            className="relative shrink-0 self-center sm:self-auto"
          >
            <AnimatedRing isTermComplete={isComplete} />

            <Avatar className="relative h-20 w-20 md:h-24 md:w-24 ring-0 shadow-2xl border-2 border-white/20">
              {photoUrl && !avatarError && (
                <AvatarImage src={photoUrl} alt={firstName} onError={() => setAvatarError(true)} className="object-cover" />
              )}
              <AvatarFallback className="bg-gradient-to-br from-slate-700 to-slate-800 text-white text-3xl md:text-4xl font-extrabold">
                {avatarLetter}
              </AvatarFallback>
            </Avatar>
          </motion.div>

          <div className="flex-1 min-w-0">
            {/* Language Greeting */}
            <div
              className="min-h-[56px] sm:min-h-[64px] flex flex-col justify-center cursor-pointer select-none rounded-lg hover:bg-white/5 transition-colors w-fit p-1 -ml-1 mb-1 focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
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
                  initial={{ opacity: 0, y: 28, rotateX: -50, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -28, rotateX: 50, scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 18, mass: 0.8 }}
                  className="flex flex-col gap-1"
                  style={{ transformOrigin: 'center center' }}
                >
                  <h1 className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-white leading-tight drop-shadow-md flex flex-wrap items-center gap-x-2">
                    <span className="text-2xl md:text-3xl lg:text-4xl">{currentGreeting.emoji}</span>
                    <span>{currentGreeting.text},</span>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-amber-300 to-violet-300">
                      {firstName}!
                    </span>
                  </h1>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs font-medium tracking-wide uppercase bg-white/10 text-emerald-200/90 border border-white/10 px-2 py-0.5 rounded-full backdrop-blur-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {currentGreeting.lang}
                    </span>
                    <span className="text-[10px] text-white/40 hidden sm:inline">tap to change</span>
                    <span className="text-xs md:text-sm text-white/60 font-medium">{currentGreeting.sub}</span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Quote Rotator */}
            <div className="min-h-[64px] flex items-center mb-2">
              <AnimatePresence mode="popLayout">
                {quote.text && (
                  <motion.div
                    key={quoteKey}
                    initial={{ opacity: 0, y: 15, rotateX: -45, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -15, rotateX: 45, scale: 0.95 }}
                    transition={{ duration: 0.6, type: 'spring', stiffness: 220, damping: 20 }}
                    className="flex items-start gap-2 bg-white/10 backdrop-blur-sm rounded-xl p-2.5 border border-white/10 max-w-lg w-full"
                    style={{ transformOrigin: 'center center' }}
                  >
                    <Quote className="h-3 w-3 text-amber-400/60 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-white/80 text-[10px] sm:text-xs italic leading-relaxed line-clamp-2">
                        &ldquo;{quote.text}&rdquo;
                      </p>
                      <p className="text-[8px] text-white/40 mt-0.5 font-medium">— {quote.author}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Class & Subject Badges */}
            <motion.div
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.55 }}
              className="flex flex-wrap gap-1.5"
            >
              {displayClass && <ClassBadge icon={GraduationCap}>{displayClass}</ClassBadge>}
              {displayArm && <ClassBadge icon={Pencil}>{displayArm}</ClassBadge>}
              <ClassBadge icon={BookOpen}>{totalSubjects} Subjects</ClassBadge>
              <ClassBadge icon={Target} tone="emerald">{termProgress}% Graded</ClassBadge>
              {pendingTheoryCount > 0 && (
                <ClassBadge icon={FileText} tone="orange">{pendingTheoryCount} Pending Exam</ClassBadge>
              )}
            </motion.div>
          </div>
        </div>

        {/* Stat Cards Grid (Synchronized with Results Page) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
          {/* 1. Subjects Done */}
          <StatCard
            delay={0.6}
            gradient={isComplete ? 'from-yellow-500 via-amber-500 to-orange-600' : 'from-emerald-500 via-emerald-600 to-teal-700'}
            icon={<CheckCircle2 className="h-4 w-4 text-white" />}
            value={
              <span className="flex items-baseline justify-center gap-0.5">
                {completed}
                <span className="text-base font-bold opacity-60">/{totalSubjects}</span>
              </span>
            }
            label="Subjects Done"
            sub={
              totalSubjects === 0
                ? 'No subjects yet'
                : isComplete
                  ? '✅ All Graded!'
                  : `${termProgress}% graded`
            }
            pulse={isComplete}
          />

          {/* 2. Marks Obtained (Total Marks) */}
          <StatCard
            delay={0.68}
            gradient="from-amber-500 via-amber-600 to-orange-700"
            icon={<FileText className="h-4 w-4 text-white" />}
            value={marksObtained > 0 ? marksObtained.toLocaleString() : (totalSubjects > 0 ? '0' : '—')}
            label="Marks Obtained"
            sub={
              totalSubjects > 0
                ? `of ${totalObtainable} obtainable`
                : 'No marks yet'
            }
          />

          {/* 3. Average Score (Exact average % from results) */}
          <StatCard
            delay={0.76}
            gradient="from-cyan-500 via-cyan-600 to-blue-700"
            icon={<TrendingUp className="h-4 w-4 text-white" />}
            value={avg > 0 ? `${avg.toFixed(2)}%` : (totalSubjects > 0 ? '0.00%' : '—')}
            label="Average Score"
            sub={avg > 0 ? `${remarkData.remark} overall` : 'Overall score'}
          />

          {/* 4. Official Academic Remark */}
          <StatCard
            delay={0.84}
            gradient={showRemark ? remarkData.gradient : 'from-slate-500 via-slate-600 to-slate-700'}
            icon={<Trophy className="h-4 w-4 text-white" />}
            value={<span className="text-3xl md:text-4xl">{showRemark ? remarkData.emoji : '—'}</span>}
            label="Remark"
            sub={showRemark ? remarkData.remark : 'Awaiting scores'}
            pulse={showRemark && avg >= 80}
          />
        </div>

        {/* Term Progress Bar */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="bg-white/5 backdrop-blur-sm rounded-xl px-3 py-1.5 border border-white/5"
        >
          <TermProgressBar value={termProgress} isComplete={isComplete} />
        </motion.div>

        {/* Encouragement Banner */}
        <AnimatePresence mode="wait">
          {encouragement && (
            <EncouragementBanner
              key={encouragement}
              variant={encouragement}
              firstName={firstName}
              completed={completed}
              totalSubjects={totalSubjects}
            />
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

export default PupilBanner