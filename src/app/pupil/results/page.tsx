/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react/no-unescaped-entities */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-hooks/preserve-manual-memoization */
// app/pupil/results/page.tsx
'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { useUser } from '@/contexts/UserContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'
import {
  Loader2, Award, Search, TrendingUp,
  Target, Trophy, GraduationCap, BarChart3, Filter,
  ArrowUpDown, RefreshCw, Activity,
  Sparkles, ChevronDown, Calendar, BookOpen,
  ArrowLeft,
} from 'lucide-react'

// ─── Constants (score structure — universal school standard) ─
const CA_MAX = 40
const EXAM_MAX = 60
const TOTAL_MAX = CA_MAX + EXAM_MAX

// ─── Types ───────────────────────────────────────────
interface SubjectScore {
  subject: string
  ca_score: number
  exam_score: number
  total_score: number
  remark: string
  term: string
  academic_year: string
  class: string
  teacher_name: string
}

interface SubjectPerformance {
  subject: string
  totalScore: number
  caScore: number
  examScore: number
  remark: string
  term: string
  academic_year: string
}

// ─── Helper Functions ─────────────────────────────────
const getInitials = (name: string) => {
  if (!name) return 'S'
  const p = name.trim().split(/\s+/)
  return p.length === 1 ? p[0][0].toUpperCase() : (p[0][0] + p[p.length - 1][0]).toUpperCase()
}

const getRemarkColor = (remark: string): string => {
  const colors: Record<string, string> = {
    'Excellent': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200',
    'Very Good': 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border-blue-200',
    'Good': 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300 border-cyan-200',
    'Satisfactory': 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200',
    'Average': 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300 border-orange-200',
    'Fair': 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 border-rose-200',
    'Not graded': 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200',
    'No Score': 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200',
  }
  return colors[remark] || 'bg-slate-100 text-slate-700'
}

const getProgressColor = (score: number): string => {
  if (score >= 80) return 'bg-emerald-500'
  if (score >= 70) return 'bg-blue-500'
  if (score >= 60) return 'bg-cyan-500'
  if (score >= 50) return 'bg-amber-500'
  if (score >= 40) return 'bg-orange-500'
  return 'bg-rose-500'
}

// ─── Term & Session ──────────────────────────────────
const TERMS = [
  { value: 'First', label: 'First Term' },
  { value: 'Second', label: 'Second Term' },
  { value: 'Third', label: 'Third Term' }
]

const getTermLabel = (value: string) => {
  const found = TERMS.find(t => t.value === value)
  return found ? found.label : value
}

const getAvailableSessions = (currentSession: string): string[] => {
  if (!currentSession) return []
  const year = parseInt(currentSession.split('/')[0])
  if (isNaN(year)) return [currentSession]
  return [`${year - 1}/${year}`, `${year}/${year + 1}`, `${year + 1}/${year + 2}`]
}

// ─── Fetch current term ──────────────────────────────
async function fetchCurrentTermAndSession(): Promise<{ term: string | null; session: string | null }> {
  try {
    const { data: settings, error } = await supabase
      .from('school_settings')
      .select('current_term, current_session')
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (error) {
      console.error('Error fetching term settings:', error)
      return { term: null, session: null }
    }

    if (settings) {
      return {
        term: settings.current_term || null,
        session: settings.current_session || null
      }
    }

    return { term: null, session: null }
  } catch (error) {
    console.error('Error fetching current term:', error)
    return { term: null, session: null }
  }
}

// ═══════════════════════════════════════════════════════
// STAT TILE
// ═══════════════════════════════════════════════════════
function StatTile({
  label, value, icon: Icon, tone, subtitle, delay = 0, className
}: {
  label: string
  value: string | number
  icon: any
  tone: 'blue' | 'emerald' | 'red' | 'amber' | 'purple' | 'slate'
  subtitle?: string
  delay?: number
  className?: string
}) {
  const tones = {
    blue: { iconBg: 'bg-blue-50', iconColor: 'text-blue-600', valueColor: 'text-slate-900', accent: 'bg-blue-500' },
    emerald: { iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600', valueColor: 'text-emerald-700', accent: 'bg-emerald-500' },
    red: { iconBg: 'bg-red-50', iconColor: 'text-red-600', valueColor: 'text-red-700', accent: 'bg-red-500' },
    amber: { iconBg: 'bg-amber-50', iconColor: 'text-amber-600', valueColor: 'text-amber-700', accent: 'bg-amber-500' },
    purple: { iconBg: 'bg-purple-50', iconColor: 'text-purple-600', valueColor: 'text-purple-700', accent: 'bg-purple-500' },
    slate: { iconBg: 'bg-slate-50', iconColor: 'text-slate-500', valueColor: 'text-slate-700', accent: 'bg-slate-400' },
  }
  const t = tones[tone]

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.25 }}
      className={cn('h-full', className)}
    >
      <div className="relative bg-white rounded-xl border border-slate-200/80 shadow-sm p-3 sm:p-3.5 flex flex-col justify-between h-full group hover:border-slate-300 transition-colors">
        <div className={cn('absolute top-0 left-0 right-0 h-0.5 rounded-t-xl', t.accent)} />
        
        <div className="flex items-center justify-between gap-1.5 mb-2">
          <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider truncate">
            {label}
          </p>
          <div className={cn('h-6 w-6 sm:h-7 sm:w-7 rounded-lg flex items-center justify-center shrink-0', t.iconBg)}>
            <Icon className={cn('w-3.5 h-3.5', t.iconColor)} />
          </div>
        </div>

        <div>
          <p className={cn('text-base sm:text-xl lg:text-2xl font-black leading-tight tracking-tight', t.valueColor)}>
            {value}
          </p>
          {subtitle && (
            <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
    </motion.div>
  )
}

// ═══════════════════════════════════════════════════════
// SUBJECT TILE (Performance Card)
// ═══════════════════════════════════════════════════════
function SubjectTile({
  perf, index, onClick,
}: {
  perf: SubjectPerformance
  index: number
  onClick?: () => void
}) {
  const remarkColor = getRemarkColor(perf.remark)
  const progressColor = getProgressColor(perf.totalScore)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 + index * 0.03, duration: 0.25 }}
      onClick={onClick}
      className="group cursor-pointer h-full"
    >
      <div className="relative bg-white rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-200 overflow-hidden h-full flex flex-col p-3">
        <div className={cn('absolute top-0 left-0 right-0 h-1', progressColor)} />

        <div className="flex items-start justify-between gap-2 mb-2 pt-1">
          <div className="min-w-0 flex-1">
            <p className="font-bold text-xs sm:text-sm text-slate-900 leading-snug line-clamp-2 break-words">
              {perf.subject}
            </p>
            <span className={cn('inline-block text-[9px] font-bold px-1.5 py-0.5 rounded mt-1', remarkColor)}>
              {perf.remark}
            </span>
          </div>

          <div className="shrink-0 flex flex-col items-center">
            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg flex items-center justify-center bg-slate-50 border border-slate-200/80 shadow-inner">
              <span className="text-sm sm:text-base font-black text-slate-800">
                {perf.totalScore}
              </span>
            </div>
            <span className="text-[8px] font-bold text-slate-400 uppercase mt-0.5">/{TOTAL_MAX}</span>
          </div>
        </div>

        {/* Mini Score Progress */}
        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden mb-2.5 mt-auto">
          <div
            className={cn('h-full rounded-full transition-all duration-500', progressColor)}
            style={{ width: `${Math.min((perf.totalScore / TOTAL_MAX) * 100, 100)}%` }}
          />
        </div>

        {/* CA & Exam breakdown pills */}
        <div className="grid grid-cols-2 gap-1.5">
          <div className="flex items-center justify-between bg-emerald-50/70 border border-emerald-100 rounded-md px-1.5 py-0.5">
            <span className="text-[9px] font-bold text-emerald-700">CA</span>
            <span className="text-[10px] font-extrabold text-emerald-800">{perf.caScore}</span>
          </div>
          <div className="flex items-center justify-between bg-blue-50/70 border border-blue-100 rounded-md px-1.5 py-0.5">
            <span className="text-[9px] font-bold text-blue-700">Exam</span>
            <span className="text-[10px] font-extrabold text-blue-800">{perf.examScore}</span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

// ═══════════════════════════════════════════════════════
// RESULT ROW
// ═══════════════════════════════════════════════════════
function ResultRow({ score, index }: { score: SubjectScore; index: number }) {
  const remarkColor = getRemarkColor(score.remark)
  const progressColor = getProgressColor(score.total_score)

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.025, duration: 0.2 }}
    >
      <div className="relative bg-white rounded-xl border border-slate-200/80 shadow-sm p-3.5 sm:p-4 hover:border-slate-300 transition-all duration-200 overflow-hidden">
        <div className={cn('w-1 absolute inset-y-0 left-0', progressColor)} />

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 min-w-0 pl-1.5">
          
          {/* Subject & Details */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-sm sm:text-base text-slate-900 leading-snug break-words">
                {score.subject}
              </h3>
              <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded whitespace-nowrap', remarkColor)}>
                {score.remark}
              </span>
            </div>

            <p className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5 flex-wrap mt-1">
              <span className="flex items-center gap-1">
                <BookOpen className="h-3 w-3 text-slate-400 shrink-0" />
                {score.class}
              </span>
              <span className="text-slate-300">•</span>
              <span className="truncate">Teacher: {score.teacher_name}</span>
            </p>
          </div>

          {/* Scores Breakdown */}
          <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
            <div className="text-center px-2 py-1 bg-slate-50 rounded-lg sm:bg-transparent sm:p-0 min-w-[54px]">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">CA /{CA_MAX}</p>
              <p className="text-sm sm:text-base font-black text-emerald-600">{score.ca_score}</p>
            </div>

            <div className="text-center px-2 py-1 bg-slate-50 rounded-lg sm:bg-transparent sm:p-0 min-w-[54px]">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Exam /{EXAM_MAX}</p>
              <p className="text-sm sm:text-base font-black text-blue-600">{score.exam_score}</p>
            </div>

            <div className="text-center px-2.5 py-1 bg-emerald-50 sm:bg-slate-900 rounded-lg min-w-[64px]">
              <p className="text-[9px] font-bold text-emerald-700 sm:text-slate-300 uppercase tracking-wider">Total</p>
              <p className="text-sm sm:text-base font-black text-emerald-900 sm:text-white leading-tight">
                {score.total_score}
              </p>
            </div>
          </div>
        </div>

        {/* Linear Progress Bar */}
        <div className="relative w-full bg-slate-100 rounded-full h-1 mt-3 overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all duration-500', progressColor)}
            style={{ width: `${Math.min((score.total_score / TOTAL_MAX) * 100, 100)}%` }}
          />
        </div>
      </div>
    </motion.div>
  )
}

// ═══════════════════════════════════════════════════════
// MAIN PAGE COMPONENT
// ═══════════════════════════════════════════════════════
export default function PupilResultsPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useUser()

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const [searchQuery, setSearchQuery] = useState('')
  const [subjectFilter, setSubjectFilter] = useState<string>('all')
  const [sortOrder, setSortOrder] = useState<'highest' | 'lowest' | 'a-z' | 'z-a'>('highest')

  const [scores, setScores] = useState<SubjectScore[]>([])
  const [filteredScores, setFilteredScores] = useState<SubjectScore[]>([])
  const [subjectPerformance, setSubjectPerformance] = useState<SubjectPerformance[]>([])
  const [availableSubjects, setAvailableSubjects] = useState<string[]>([])
  const [showAllSubjects, setShowAllSubjects] = useState(false)

  const [currentTerm, setCurrentTerm] = useState<string | null>(null)
  const [currentSession, setCurrentSession] = useState<string | null>(null)
  const [isLoadingTerm, setIsLoadingTerm] = useState(true)
  const [selectedTerm, setSelectedTerm] = useState<string>('')
  const [selectedSession, setSelectedSession] = useState<string>('')
  const [availableSessions, setAvailableSessions] = useState<string[]>([])

  const [stats, setStats] = useState({
    totalSubjects: 0,
    totalMarks: 0,
    totalObtainable: 0,
    averageScore: 0,
    highestScore: 0,
    lowestScore: 0,
  })

  // ─── Fetch current term ──────────────────────────────
  useEffect(() => {
    const loadTerm = async () => {
      const { term, session } = await fetchCurrentTermAndSession()
      setCurrentTerm(term)
      setCurrentSession(session)
      if (term) setSelectedTerm(term)
      if (session) {
        setSelectedSession(session)
        setAvailableSessions(getAvailableSessions(session))
      }
      setIsLoadingTerm(false)
    }
    loadTerm()
  }, [])

  // ─── Load Results ────────────────────────────────────
  const loadResults = useCallback(async (showToast = false) => {
    if (!user?.id) return
    if (!selectedTerm || !selectedSession) return

    if (showToast) setRefreshing(true)
    else setLoading(true)

    try {
      const { data: scoresData, error } = await supabase
        .from('primary_scores')
        .select('*')
        .eq('student_id', user.id)
        .eq('term', selectedTerm)
        .eq('academic_year', selectedSession)

      if (error) {
        console.error('Error fetching scores:', error)
        setScores([])
        setFilteredScores([])
        setSubjectPerformance([])
        setAvailableSubjects([])
        setStats({ totalSubjects: 0, totalMarks: 0, totalObtainable: 0, averageScore: 0, highestScore: 0, lowestScore: 0 })
        setLoading(false)
        setRefreshing(false)
        return
      }

      if (!scoresData || scoresData.length === 0) {
        setScores([])
        setFilteredScores([])
        setSubjectPerformance([])
        setAvailableSubjects([])
        setStats({ totalSubjects: 0, totalMarks: 0, totalObtainable: 0, averageScore: 0, highestScore: 0, lowestScore: 0 })
        setLoading(false)
        setRefreshing(false)
        return
      }

      const mappedScores: SubjectScore[] = scoresData.map((s: any) => ({
        subject: s.subject,
        ca_score: s.ca_score || 0,
        exam_score: s.exam_score || 0,
        total_score: s.total_score || 0,
        remark: s.remark || 'Not graded',
        term: s.term,
        academic_year: s.academic_year,
        class: s.class,
        teacher_name: s.teacher_name || 'Unknown',
      }))

      const totalSubjects = mappedScores.length
      const totalMarks = mappedScores.reduce((sum, s) => sum + s.total_score, 0)
      const totalObtainable = totalSubjects * TOTAL_MAX
      const averageScore = totalSubjects > 0 ? Math.round((totalMarks / totalSubjects) * 100) / 100 : 0
      const highestScore = totalSubjects > 0 ? Math.max(...mappedScores.map(s => s.total_score)) : 0
      const lowestScore = totalSubjects > 0 ? Math.min(...mappedScores.map(s => s.total_score)) : 0

      // Subject performance mapping
      const subjectMap: Record<string, SubjectScore> = {}
      mappedScores.forEach(s => {
        if (!subjectMap[s.subject] || s.total_score > subjectMap[s.subject].total_score) {
          subjectMap[s.subject] = s
        }
      })

      const performance: SubjectPerformance[] = Object.values(subjectMap).map((s) => ({
        subject: s.subject,
        totalScore: s.total_score,
        caScore: s.ca_score,
        examScore: s.exam_score,
        remark: s.remark,
        term: selectedTerm,
        academic_year: selectedSession,
      })).sort((a, b) => b.totalScore - a.totalScore)

      setScores(mappedScores)
      setFilteredScores(mappedScores)
      setAvailableSubjects([...new Set(mappedScores.map(s => s.subject))].sort())
      setSubjectPerformance(performance)
      setStats({
        totalSubjects,
        totalMarks,
        totalObtainable,
        averageScore,
        highestScore,
        lowestScore,
      })

      if (showToast) toast.success('Results refreshed!')
    } catch (error) {
      console.error('Error loading results:', error)
      toast.error('Failed to load results')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [user?.id, selectedTerm, selectedSession])

  useEffect(() => {
    if (!authLoading && user && selectedTerm && selectedSession && !isLoadingTerm) {
      loadResults()
    }
  }, [authLoading, user, selectedTerm, selectedSession, isLoadingTerm, loadResults])

  useEffect(() => {
    let f = [...scores]
    if (subjectFilter !== 'all') f = f.filter((s) => s.subject === subjectFilter)
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      f = f.filter((s) => s.subject.toLowerCase().includes(q))
    }
    switch (sortOrder) {
      case 'highest': f.sort((a, b) => b.total_score - a.total_score); break
      case 'lowest': f.sort((a, b) => a.total_score - b.total_score); break
      case 'a-z': f.sort((a, b) => a.subject.localeCompare(b.subject)); break
      case 'z-a': f.sort((a, b) => b.subject.localeCompare(a.subject)); break
    }
    setFilteredScores(f)
  }, [scores, subjectFilter, searchQuery, sortOrder])

  if (authLoading || loading || isLoadingTerm) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="text-center space-y-3">
          <div className="relative w-fit mx-auto">
            <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-600/20">
              <Loader2 className="h-6 w-6 sm:h-7 sm:w-7 text-white animate-spin" />
            </div>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">Loading your results</p>
            <p className="text-xs text-slate-500 mt-0.5">Please wait a moment...</p>
          </div>
        </div>
      </div>
    )
  }

  // ─── If no term/session settings found ────────────
  if (!selectedTerm || !selectedSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8 max-w-md text-center">
          <div className="h-12 w-12 rounded-2xl bg-amber-50 flex items-center justify-center mx-auto mb-3.5">
            <Calendar className="h-6 w-6 text-amber-600" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1.5">
            Academic Session Not Set
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mb-4">
            The active term and session parameters are currently unavailable.
          </p>
          <Button variant="outline" size="sm" onClick={() => router.push('/pupil')} className="text-xs h-9">
            <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
            Back to Dashboard
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50/70 w-full max-w-full overflow-x-hidden pb-28 sm:pb-16">
      <div className="w-full max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 sm:pt-6 space-y-4 sm:space-y-6">

        {/* ─── Top Header & Controls ────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white sm:bg-transparent p-3.5 sm:p-0 rounded-2xl sm:rounded-none border sm:border-0 border-slate-200/80 shadow-sm sm:shadow-none">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold font-display text-[#0A2472] tracking-tight">
              My Academic Results
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 truncate">
              {getTermLabel(selectedTerm)} • Session {selectedSession}
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
            {/* Term Dropdown */}
            <Select value={selectedTerm} onValueChange={setSelectedTerm}>
              <SelectTrigger className="h-8 sm:h-9 text-xs border-slate-200 bg-white rounded-lg flex-1 sm:w-[125px] font-semibold">
                <Calendar className="h-3.5 w-3.5 text-slate-400 mr-1 shrink-0" />
                <SelectValue placeholder="Term" />
              </SelectTrigger>
              <SelectContent>
                {TERMS.map(term => (
                  <SelectItem key={term.value} value={term.value} className="text-xs">
                    {term.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Session Dropdown */}
            <Select value={selectedSession} onValueChange={setSelectedSession}>
              <SelectTrigger className="h-8 sm:h-9 text-xs border-slate-200 bg-white rounded-lg flex-1 sm:w-[115px] font-semibold">
                <SelectValue placeholder="Session" />
              </SelectTrigger>
              <SelectContent>
                {availableSessions.map(session => (
                  <SelectItem key={session} value={session} className="text-xs">
                    {session}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Refresh Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadResults(true)}
              className="h-8 sm:h-9 text-xs gap-1 border-slate-200 bg-white hover:bg-slate-50 rounded-lg font-semibold px-2.5 shrink-0"
              title="Refresh scores"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} />
              <span className="hidden md:inline">Refresh</span>
            </Button>
          </div>
        </div>

        {/* ─── Hero Banner ─────────────────────────────────────────────────── */}
        <div className="relative rounded-2xl overflow-hidden shadow-md bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-4 sm:p-6 lg:p-7">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
          
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
            
            {/* Student Info */}
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white text-lg sm:text-xl font-bold ring-2 ring-emerald-400/40 shadow-md shrink-0">
                {user?.full_name ? getInitials(user.full_name) : 'P'}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-emerald-300 mb-0.5">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate">
                    {getTermLabel(selectedTerm)} Performance
                  </span>
                </div>
                <h2 className="text-lg sm:text-2xl font-bold font-display text-white truncate">
                  {user?.first_name || user?.full_name || 'Pupil'}'s Summary
                </h2>
                <div className="flex items-center gap-2 mt-1 text-xs text-slate-300">
                  {user?.class && (
                    <span className="flex items-center gap-1">
                      <GraduationCap className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      {user.class}
                    </span>
                  )}
                  <span>•</span>
                  <span>{stats.totalSubjects} Registered Subjects</span>
                </div>
              </div>
            </div>

            {/* Average & Total Score Pill */}
            {stats.totalSubjects > 0 && (
              <div className="flex items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-white/10 shrink-0">
                <div className="bg-white/10 backdrop-blur-md rounded-xl px-4 py-2 text-center border border-white/10 flex-1 md:flex-none">
                  <p className="text-[9px] font-bold uppercase text-slate-300 tracking-wider">Average</p>
                  <p className="text-xl sm:text-2xl font-black text-emerald-400">
                    {stats.averageScore.toFixed(1)}%
                  </p>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-xl px-4 py-2 text-center border border-white/10 flex-1 md:flex-none">
                  <p className="text-[9px] font-bold uppercase text-slate-300 tracking-wider">Total Marks</p>
                  <p className="text-xl sm:text-2xl font-black text-amber-300">
                    {stats.totalMarks}<span className="text-xs text-slate-400 font-normal">/{stats.totalObtainable}</span>
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ─── Stats Grid (2-cols mobile, 5-cols desktop) ────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
          <StatTile label="Subjects" value={stats.totalSubjects} icon={BookOpen} tone="blue" delay={0.03} />
          <StatTile label="Total Score" value={stats.totalMarks} icon={Target} tone="amber" delay={0.06} subtitle={`of ${stats.totalObtainable}`} />
          <StatTile label="Average" value={`${stats.averageScore.toFixed(1)}%`} icon={TrendingUp} tone="emerald" delay={0.09} subtitle="Overall mark" />
          <StatTile label="Highest" value={stats.highestScore} icon={Trophy} tone="purple" delay={0.12} subtitle="Best subject" />
          <StatTile 
            label="Lowest" 
            value={stats.lowestScore} 
            icon={Activity} 
            tone="slate" 
            delay={0.15} 
            subtitle="Focus area" 
            className="col-span-2 sm:col-span-1"
          />
        </div>

        {/* ─── Subject Performance Grid ────────────────────────────────────── */}
        {subjectPerformance.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5 text-[#0A2472] shrink-0" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900 font-display truncate">
                  Subject Performance
                </h2>
                <span className="text-xs text-slate-400 font-medium shrink-0">({subjectPerformance.length})</span>
              </div>
              
              {subjectPerformance.length > 8 && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setShowAllSubjects(!showAllSubjects)} 
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 gap-1 h-8 px-2 sm:px-3 shrink-0"
                >
                  {showAllSubjects ? (
                    <>Show Less <ChevronDown className="h-3.5 w-3.5 rotate-180" /></>
                  ) : (
                    <>+{subjectPerformance.length - 8} More <ChevronDown className="h-3.5 w-3.5" /></>
                  )}
                </Button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
              {(showAllSubjects ? subjectPerformance : subjectPerformance.slice(0, 8)).map((perf, i) => (
                <SubjectTile
                  key={perf.subject}
                  perf={perf}
                  index={i}
                  onClick={() => {
                    setSubjectFilter(perf.subject)
                    setShowAllSubjects(false)
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* ─── Search & Filters (Mobile Wrap-Friendly) ──────────────────────── */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search subjects..." 
              value={searchQuery} 
              onChange={(e) => setSearchQuery(e.target.value)} 
              className="pl-9 h-10 text-base sm:text-sm bg-white border-slate-200 rounded-xl font-medium w-full shadow-sm" 
            />
          </div>

          {/* Filter Dropdowns Container */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Select value={subjectFilter} onValueChange={setSubjectFilter}>
              <SelectTrigger className="flex-1 sm:w-[140px] h-10 text-xs sm:text-sm bg-white border-slate-200 rounded-xl font-medium shrink-0 shadow-sm">
                <Filter className="h-3.5 w-3.5 text-slate-400 mr-1.5 shrink-0" />
                <SelectValue placeholder="All Subjects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Subjects</SelectItem>
                {availableSubjects.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={sortOrder} onValueChange={(v: any) => setSortOrder(v)}>
              <SelectTrigger className="flex-1 sm:w-[120px] h-10 text-xs sm:text-sm bg-white border-slate-200 rounded-xl font-medium shrink-0 shadow-sm">
                <ArrowUpDown className="h-3.5 w-3.5 text-slate-400 mr-1.5 shrink-0" />
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="highest">Highest</SelectItem>
                <SelectItem value="lowest">Lowest</SelectItem>
                <SelectItem value="a-z">A-Z</SelectItem>
                <SelectItem value="z-a">Z-A</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* ─── Results List ────────────────────────────────────────────────── */}
        <AnimatePresence mode="wait">
          {filteredScores.length === 0 ? (
            <motion.div 
              key="empty" 
              initial={{ opacity: 0, scale: 0.98 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.98 }}
            >
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm py-12 text-center px-4">
                <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto mb-3 text-slate-400">
                  <Award className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-1">
                  {scores.length === 0 ? 'No Published Results Yet' : 'No Matching Subjects'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-xs mx-auto">
                  {scores.length === 0
                    ? 'Scores for this academic period will appear here once officially published.'
                    : 'Try clearing your search query or subject filters.'}
                </p>
                {scores.length > 0 && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-4 text-xs h-8 rounded-lg font-semibold" 
                    onClick={() => { setSearchQuery(''); setSubjectFilter('all') }}
                  >
                    Reset Filters
                  </Button>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <p className="text-xs text-slate-500 font-medium">
                  Showing <span className="font-bold text-slate-900">{filteredScores.length}</span> record{filteredScores.length !== 1 ? 's' : ''}
                </p>
              </div>
              {filteredScores.map((score, i) => (
                <ResultRow key={`${score.subject}-${i}`} score={score} index={i} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ─── Footer ──────────────────────────────────────────────────────── */}
        <div className="text-center text-xs text-slate-400 pt-6 border-t border-slate-200/60">
          <p className="font-medium text-slate-500">Vincollins Schools • Academic Portal</p>
          <p className="mt-1">&copy; {new Date().getFullYear()} Vincollins Schools. All rights reserved.</p>
        </div>

      </div>
    </div>
  )
}