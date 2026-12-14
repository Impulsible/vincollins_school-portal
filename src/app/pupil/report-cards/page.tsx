/* eslint-disable @next/next/no-img-element */
/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { useReactToPrint } from 'react-to-print'
import {
  Loader2, Printer, Download, ArrowLeft, TrendingUp, TrendingDown,
  School, Mail, Phone, User, LayoutDashboard, FileX, Lock,
  ClipboardCheck, MapPin, Calendar, Award, Star, FileText, CheckCircle2,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// ─── AFFECTIVE DOMAIN ──────────────────────────────────────────────────────
const AFFECTIVE_DOMAIN = [
  { id: 'honesty', name: 'Honesty' },
  { id: 'neatness', name: 'Neatness' },
  { id: 'obedience', name: 'Obedience' },
  { id: 'orderliness', name: 'Orderliness' },
  { id: 'diligence', name: 'Diligence' },
  { id: 'punctuality', name: 'Punctuality' },
  { id: 'leadership', name: 'Leadership' },
  { id: 'politeness', name: 'Politeness' },
]

// ─── PSYCHOMOTOR SKILLS ────────────────────────────────────────────────────
const PSYCHOMOTOR_SKILLS = [
  { id: 'handwriting', name: 'Handwriting' },
  { id: 'verbal_fluency', name: 'Verbal Fluency' },
  { id: 'sports', name: 'Sports & Athletics' },
  { id: 'handling_tools', name: 'Handling Tools' },
  { id: 'club_activities', name: 'Club & Society' },
  { id: 'art_craft', name: 'Art & Craft' },
  { id: 'singing', name: 'Singing' },
  { id: 'dancing', name: 'Dancing' },
]

// ─── Subject Order ──────────────────────────────────────────────────────────
const SUBJECT_ORDER: Record<string, number> = {
  'English': 1, 'Mathematics': 2, 'Basic Science': 3, 'Social Studies': 4,
  'Phonics': 5, 'Yoruba': 6, 'Civic Education': 7, 'Creative Arts': 8,
  'Agriculture': 9, 'Computer Education': 10, 'Christian Religious Studies': 11,
  'French': 12, 'Quantitative Reasoning': 13, 'Verbal Reasoning': 14,
  'Music': 15, 'Handwriting': 16, 'Literature': 17, 'Vocational Aptitude': 18,
  'History': 19, 'Security Education': 20, 'Home Economics': 21,
  'Physical and Health Education': 22, 'Rhymes': 23, 'Social Norms': 24,
  'Sensorial': 25, 'Fine Art': 26, 'Practical Life': 27,
}

const MAX_SCORE_PER_SUBJECT = 100

// ─── Types ──────────────────────────────────────────────────────────────────
interface SubjectScore {
  subject: string
  subject_display: string
  ca: number
  exam: number
  total: number
  remark: string
}

interface SchoolSettings {
  name: string
  address: string
  phone: string
  email: string
  logo_url?: string
  motto?: string
  next_term_resume?: string | null
}

interface TermOption {
  value: string
  label: string
}

const DEFAULT_SCHOOL: SchoolSettings = {
  name: 'VINCOLLINS SCHOOLS',
  address: '7/9 Lawani Street, off Ishaga Rd, Surulere, Lagos',
  phone: '+234 907 082 9999',
  email: 'vincollinsschools@gmail.com',
  motto: 'Geared Towards Excellence',
}

// ─── Evaluated Comments Fallbacks ──────────────────────────────────────────
const getEvaluatedComments = (name: string, avg: number, gender?: string) => {
  const isFemale = gender?.toLowerCase() === 'female' || gender?.toLowerCase() === 'f'
  const pronoun = isFemale ? 'She' : 'He'
  const possessive = isFemale ? 'Her' : 'His'
  const objective = isFemale ? 'her' : 'him'
  const fmt = avg.toFixed(1)

  if (avg >= 90) {
    return {
      teacher: `${name} has exhibited an extraordinary standard of academic excellence (${fmt}%). ${pronoun} consistently demonstrates exceptional critical thinking and subject mastery.`,
      principal: `An extraordinary and distinguished academic achievement (${fmt}%). ${name} exemplifies diligence, discipline, and exemplary character.`,
    }
  }
  if (avg >= 85) {
    return {
      teacher: `${name} produced an excellent academic record with a commendable ${fmt}% average. ${pronoun} exhibits remarkable diligence and intellectual curiosity.`,
      principal: `An excellent result reflecting sustained dedication and high intellectual rigor (${fmt}%). Keep aiming for the summit!`,
    }
  }
  if (avg >= 80) {
    return {
      teacher: `${name} demonstrated a very good academic standard this term, securing ${fmt}%. ${pronoun} is hardworking, attentive, and dependable.`,
      principal: `A very impressive performance (${fmt}%). ${name} shows high academic promise and admirable focus.`,
    }
  }
  if (avg >= 75) {
    return {
      teacher: `${name} performed well this term with an average of ${fmt}%. ${pronoun} displays a positive attitude toward learning and is making steady strides.`,
      principal: `A good and steady academic outing (${fmt}%). With a little more push in core subjects, ${name} will cross into top distinction.`,
    }
  }
  if (avg >= 70) {
    return {
      teacher: `${name} achieved an above-average standing (${fmt}%). ${possessive} effort is praiseworthy, and consistent revision will elevate ${objective} higher.`,
      principal: `A commendable performance (${fmt}%). ${name} is progressing positively and is encouraged to maintain this momentum.`,
    }
  }
  if (avg >= 65) {
    return {
      teacher: `${name} attained a satisfactory result with an average of ${fmt}%. Greater concentration and active classroom engagement will yield higher marks.`,
      principal: `A satisfactory outcome (${fmt}%). ${name} has the capacity to perform significantly better with increased dedication.`,
    }
  }
  if (avg >= 60) {
    return {
      teacher: `${name} maintained a fair academic standing of ${fmt}%. ${pronoun} has the capacity to perform better with structured daily revision.`,
      principal: `An acceptable performance (${fmt}%), but there is ample room for growth. A disciplined home study schedule is advised.`,
    }
  }
  if (avg >= 55) {
    return {
      teacher: `${name} recorded an average of ${fmt}%. ${pronoun} must minimize distractions and adopt a more disciplined approach to studies.`,
      principal: `Below expected academic standard (${fmt}%). We recommend structured remedial guidance and closer supervision at home.`,
    }
  }
  if (avg >= 50) {
    return {
      teacher: `${name} achieved a borderline pass (${fmt}%). Focused remedial guidance and intense practice in core subjects are needed.`,
      principal: `Marginal academic standing (${fmt}%). Urgent academic intervention and dedicated supervision are necessary for ${name}.`,
    }
  }
  if (avg >= 45) {
    return {
      teacher: `${name}'s academic output is weak this term (${fmt}%). Immediate remedial intervention and structured home supervision are essential.`,
      principal: `Unsatisfactory result (${fmt}%). Immediate corrective measures, regular revision, and extra tuition are strongly advised.`,
    }
  }
  return {
    teacher: `A very concerning result (${fmt}%). ${name} requires intensive remedial support across all foundational subjects.`,
    principal: `Critical academic standing (${fmt}%). Intensive foundational rebuilding and daily supervised study are critical.`,
  }
}

// ─── Normalization & Display Maps ──────────────────────────────────────────
const normalizeSubjectName = (name: string): string => {
  const map: Record<string, string> = {
    'English': 'English', 'Eng': 'English',
    'Math': 'Mathematics', 'Maths': 'Mathematics', 'Mathematics': 'Mathematics',
    'Agric': 'Agriculture', 'Agriculture': 'Agriculture',
    'CRK': 'Christian Religious Studies', 'CRS': 'Christian Religious Studies', 'Christian Religious Studies': 'Christian Religious Studies',
    'Civic': 'Civic Education', 'Civic Education': 'Civic Education',
    'CCA': 'Creative Arts', 'Art': 'Creative Arts', 'Creative Arts': 'Creative Arts',
    'Yor': 'Yoruba', 'Yoruba': 'Yoruba', 'French': 'French',
    'Security': 'Security Education', 'Sec Ed': 'Security Education', 'Security Education': 'Security Education',
    'PHE': 'Physical and Health Education', 'Physical and Health Education': 'Physical and Health Education',
    'H. Econ': 'Home Economics', 'Home Econ': 'Home Economics', 'Home Economics': 'Home Economics',
    'Vocational': 'Vocational Aptitude', 'Vocational Aptitude': 'Vocational Aptitude',
    'Quant': 'Quantitative Reasoning', 'Quantitative Reasoning': 'Quantitative Reasoning',
    'Verbal': 'Verbal Reasoning', 'Verbal Reasoning': 'Verbal Reasoning',
    'Rhyme': 'Rhymes', 'Rhymes': 'Rhymes',
    'Social Norm': 'Social Norms', 'Social Norms': 'Social Norms', 'SN': 'Social Norms',
    'Sensory': 'Sensorial', 'Sensorial': 'Sensorial',
    'Fine Arts': 'Fine Art', 'Fine Art': 'Fine Art', 'FA': 'Fine Art',
    'PL': 'Practical Life', 'Practical Life': 'Practical Life',
  }
  return map[name] || name
}

const SUBJECT_DISPLAY_NAMES: Record<string, string> = {
  'Christian Religious Studies': 'CRS',
  'Physical and Health Education': 'PHE',
  'Computer Education': 'Computer Education',
  'Quantitative Reasoning': 'Quantitative Reasoning',
  'Verbal Reasoning': 'Verbal Reasoning',
  'Creative Arts': 'Creative Arts',
  'Home Economics': 'Home Economics',
  'Security Education': 'Security Education',
  'Vocational Aptitude': 'Vocational Aptitude',
  'Basic Science': 'Basic Science',
  'Social Studies': 'Social Studies',
  'Civic Education': 'Civic Education',
  'Social Norms': 'Social Norms',
  'Practical Life': 'Practical Life',
}

export type SchoolLevel = 'Primary' | 'Nursery' | 'Kindergarten' | 'Playgroup'

const getSchoolLevel = (className?: string): SchoolLevel => {
  if (!className) return 'Primary'
  const lower = className.toLowerCase().trim()
  if (lower.includes('kindergarten') || /\bkg\b/.test(lower)) return 'Kindergarten'
  if (lower.includes('primary') || (lower.includes('p') && /\d/.test(lower)) ||
      ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'].some(p => lower.includes(p)) ||
      lower.includes('basic')) {
    return 'Primary'
  }
  if (lower.includes('nursery') || lower.includes('n1') || lower.includes('n2') ||
      lower.includes('n3') || lower.includes('creche') || lower.includes('toddler')) {
    return 'Nursery'
  }
  if (lower.includes('playgroup') || lower.includes('play group') ||
      lower.includes('pre-school') || lower.includes('preschool')) {
    return 'Playgroup'
  }
  return 'Primary'
}

const getFullSchoolName = (school: SchoolSettings, className?: string): string => {
  const level = getSchoolLevel(className)
  const baseName = school.name.replace(/\s*SCHOOLS?\s*$/i, '').trim()
  return `${baseName} ${level}`
}

const buildReportSubjectRows = (scores: SubjectScore[]): SubjectScore[] => {
  const hasScore = (s: SubjectScore) =>
    (Number(s.ca) || 0) > 0 ||
    (Number(s.exam) || 0) > 0 ||
    (Number(s.total) || 0) > 0

  const byName = new Map<string, SubjectScore>()
  for (const s of scores) {
    if (!s?.subject || !hasScore(s)) continue
    const name = normalizeSubjectName(s.subject)
    const existing = byName.get(name)
    if (!existing || (Number(s.total) || 0) > (Number(existing.total) || 0)) {
      byName.set(name, { ...s, subject: name })
    }
  }

  return Array.from(byName.values())
    .sort((a, b) => {
      const oa = SUBJECT_ORDER[a.subject] ?? 999
      const ob = SUBJECT_ORDER[b.subject] ?? 999
      if (oa !== ob) return oa - ob
      return a.subject.localeCompare(b.subject)
    })
    .map(s => ({
      ...s,
      subject_display: SUBJECT_DISPLAY_NAMES[s.subject] ?? s.subject_display ?? s.subject,
    }))
}

const getRemark = (score: number): string => {
  if (score >= 80) return 'Excellent'
  if (score >= 70) return 'Very Good'
  if (score >= 60) return 'Good'
  if (score >= 50) return 'Satisfactory'
  if (score >= 45) return 'Average'
  if (score > 0) return 'Fair'
  return 'Not graded'
}

const getRemarkPillColor = (remark: string): string => {
  const colors: Record<string, string> = {
    'Excellent': 'bg-emerald-600 text-white',
    'Very Good': 'bg-blue-600 text-white',
    'Good': 'bg-cyan-600 text-white',
    'Satisfactory': 'bg-amber-600 text-white',
    'Average': 'bg-orange-600 text-white',
    'Fair': 'bg-rose-600 text-white',
    'Not graded': 'bg-slate-400 text-white',
  }
  return colors[remark] || 'bg-slate-500 text-white'
}

const generateRatings = (averageScore: number) => {
  const baseRating = (avg: number): number => {
    if (avg >= 80) return 5
    if (avg >= 70) return 4
    if (avg >= 60) return 3
    if (avg >= 50) return 2
    return 1
  }
  const base = baseRating(averageScore)
  return {
    affective: AFFECTIVE_DOMAIN.map((item, index) => ({
      ...item,
      rating: Math.min(5, Math.max(1, base + (index % 2 === 0 ? 1 : 0) - 1)),
    })),
    psychomotor: PSYCHOMOTOR_SKILLS.map((item, index) => ({
      ...item,
      rating: Math.min(5, Math.max(1, base + (index % 3 === 0 ? 1 : 0) - 1)),
    })),
  }
}

function StarRating({ rating, max = 5 }: { rating: number; max?: number }) {
  return (
    <div className="flex items-center gap-[1.5px] shrink-0">
      {Array.from({ length: max }, (_, i) => (
        <Star
          key={i}
          className={cn(
            'h-2.5 w-2.5 print:h-[7.5px] print:w-[7.5px]',
            i < rating ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'
          )}
        />
      ))}
    </div>
  )
}

const formatPersonName = (p: any): string => {
  if (!p) return ''
  const prefix = p.title ? `${p.title.trim()} ` : ''
  if (p.full_name && p.full_name.trim()) return `${prefix}${p.full_name.trim()}`
  if (p.display_name && p.display_name.trim()) return `${prefix}${p.display_name.trim()}`
  if (p.first_name || p.last_name) {
    return `${prefix}${[p.first_name, p.last_name].filter(Boolean).join(' ')}`.trim()
  }
  if (p.name && p.name.trim()) return `${prefix}${p.name.trim()}`
  return ''
}

const resolveClassTeacherName = async (
  rawClassName: string,
  matchedCard: any,
  studentProfile: any,
  rawScores: any[]
): Promise<string> => {
  const directCardTeacher =
    matchedCard?.class_teacher_name ||
    matchedCard?.teacher_name ||
    matchedCard?.class_teacher ||
    matchedCard?.educator_name ||
    matchedCard?.teacher
  if (directCardTeacher && typeof directCardTeacher === 'string' && directCardTeacher.trim() && directCardTeacher.trim().toLowerCase() !== 'class teacher') {
    return directCardTeacher.trim()
  }
  const directProfileTeacher =
    studentProfile?.class_teacher_name ||
    studentProfile?.teacher_name ||
    studentProfile?.class_teacher
  if (directProfileTeacher && typeof directProfileTeacher === 'string' && directProfileTeacher.trim() && directProfileTeacher.trim().toLowerCase() !== 'class teacher') {
    return directProfileTeacher.trim()
  }
  if (Array.isArray(rawScores) && rawScores.length > 0) {
    for (const sc of rawScores) {
      if (sc?.teacher_name && typeof sc.teacher_name === 'string' && sc.teacher_name.trim()) {
        return sc.teacher_name.trim()
      }
    }
  }

  const cls = (rawClassName || matchedCard?.class || matchedCard?.class_name || studentProfile?.class || '').trim()
  const getAliases = (name: string): string[] => {
    if (!name) return []
    const lower = name.toLowerCase().trim()
    const aliases = new Set<string>([name.trim(), lower])
    if (lower.includes('kindergarten') || lower.includes('kg')) {
      aliases.add('Kindergarten'); aliases.add('Kindergarten 1'); aliases.add('Kindergarten 2')
      aliases.add('KG'); aliases.add('KG 1'); aliases.add('KG 2'); aliases.add('KG1'); aliases.add('KG2')
    }
    if (lower.includes('nursery') || lower.includes('n')) {
      aliases.add('Nursery'); aliases.add('Nursery 1'); aliases.add('Nursery 2'); aliases.add('Nursery 3')
      aliases.add('N1'); aliases.add('N2'); aliases.add('N3')
    }
    if (lower.includes('playgroup') || lower.includes('play group') || lower.includes('creche')) {
      aliases.add('Playgroup'); aliases.add('Play Group'); aliases.add('Creche'); aliases.add('Pre-School')
    }
    if (lower.includes('primary') || lower.includes('basic') || lower.includes('p') || lower.includes('grade')) {
      const match = lower.match(/\d+/)
      if (match) {
        const num = match[0]
        aliases.add(`Primary ${num}`); aliases.add(`Basic ${num}`); aliases.add(`Grade ${num}`)
        aliases.add(`P${num}`); aliases.add(`P ${num}`); aliases.add(`Class ${num}`)
      }
    }
    return Array.from(aliases)
  }

  const classAliases = getAliases(cls)

  try {
    const { data: tcRows } = await supabase.from('teacher_classes').select('*')
    if (tcRows && tcRows.length > 0) {
      const matchedTc = tcRows.find((tc: any) => {
        const tcCls = (tc.class_name || tc.class || '').toLowerCase().trim()
        return classAliases.some(a => a.toLowerCase() === tcCls || tcCls.includes(a.toLowerCase()) || a.toLowerCase().includes(tcCls))
      })
      if (matchedTc?.teacher_id) {
        const { data: tProfile } = await supabase
          .from('profiles')
          .select('full_name, display_name, name, first_name, last_name, title')
          .eq('id', matchedTc.teacher_id)
          .maybeSingle()
        if (tProfile) {
          const formatted = formatPersonName(tProfile)
          if (formatted) return formatted
        }
      }
      if (matchedTc?.teacher_name) {
        return matchedTc.teacher_name
      }
    }
  } catch (err) {
    console.warn('teacher_classes lookup error:', err)
  }

  return 'Class Educator'
}

// ─── Main Page ──────────────────────────────────────────────────────────────
export default function PupilReportCardPage() {
  const router = useRouter()
  const printRef = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(true)
  const [school, setSchool] = useState<SchoolSettings>(DEFAULT_SCHOOL)
  const [availableTerms, setAvailableTerms] = useState<TermOption[]>([
    { value: 'First', label: 'First' },
    { value: 'Second', label: 'Second' },
    { value: 'Third', label: 'Third' },
  ])
  const [availableYears, setAvailableYears] = useState<string[]>(['2026/2027'])
  const [selectedTerm, setSelectedTerm] = useState('First')
  const [selectedYear, setSelectedYear] = useState('2026/2027')
  const [student, setStudent] = useState<any>(null)
  const [reportCard, setReportCard] = useState<any>(null)
  const [subjects, setSubjects] = useState<SubjectScore[]>([])
  const [hasReport, setHasReport] = useState(false)
  const [reportNotPublished, setReportNotPublished] = useState(false)
  const [totalScore, setTotalScore] = useState(0)
  const [averageScore, setAverageScore] = useState(0)
  const [overallRemark, setOverallRemark] = useState('')
  const [teacherComment, setTeacherComment] = useState('')
  const [principalComment, setPrincipalComment] = useState('')
  const [classTeacher, setClassTeacher] = useState('Class Educator')
  const [resumptionDate, setResumptionDate] = useState<string | null>(null)

  const triggerReactPrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Report_${student?.display_name || student?.full_name || 'Pupil'}_${selectedTerm}_${selectedYear}`,
    pageStyle: `
      @page {
        size: A4 portrait;
        margin: 4mm;
      }
      @media print {
        html,
        body {
          width: 210mm !important;
          height: 297mm !important;
          margin: 0 !important;
          padding: 0 !important;
          background: white !important;
          overflow: hidden !important;
        }
        * {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .no-print {
          display: none !important;
        }
        .print-card {
          width: 100% !important;
          max-width: none !important;
          margin: 0 !important;
          padding: 0 !important;
          transform: none !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
      }
    `,
  })

  const handlePrintOrDownload = () => {
    if (triggerReactPrint) {
      triggerReactPrint()
    } else {
      window.print()
    }
  }

  const loadSchoolSettings = useCallback(async () => {
    try {
      const { data } = await supabase.from('school_settings').select('*').maybeSingle()
      if (data) {
        setSchool({
          name: data.school_name || DEFAULT_SCHOOL.name,
          address: data.school_address || DEFAULT_SCHOOL.address,
          phone: data.school_phone || DEFAULT_SCHOOL.phone,
          email: data.school_email || DEFAULT_SCHOOL.email,
          logo_url: data.logo_path,
          motto: data.school_motto || DEFAULT_SCHOOL.motto,
          next_term_resume: data.next_term_resume || data.next_term_resumption_date || null,
        })
      }
    } catch (error) {
      console.error('Error loading school settings:', error)
    }
  }, [])

  const loadTerms = useCallback(async () => {
    try {
      const { data: termsData, error: termsError } = await supabase.from('terms').select('*')
      if (!termsError && termsData && termsData.length > 0) {
        const normalized = termsData.map((t: any) => {
          const termCode = (t.term_code || t.term || t.code || t.name || t.term_name || '').toString().trim()
          const termName = (t.term_name || t.name || t.label || t.term || t.term_code || termCode).toString().trim()
          const sessionYear = (t.session_year || t.academic_year || t.session || t.year || '').toString().trim()
          return { termCode, termName, sessionYear }
        }).filter((t: any) => t.termCode)

        const termMap = new Map<string, string>()
        normalized.forEach((t: any) => {
          const value = t.termCode.replace(/\s*term\s*/i, '').trim() || t.termCode
          const label = t.termName.replace(/\s*term\s*/i, '').trim() || value
          if (value && !termMap.has(value)) {
            termMap.set(value, label)
          }
        })

        if (termMap.size > 0) {
          const order = ['First', 'Second', 'Third', '1st', '2nd', '3rd']
          const terms: TermOption[] = Array.from(termMap.entries())
            .map(([value, label]) => ({ value, label }))
            .sort((a, b) => {
              const ai = order.findIndex(o => o.toLowerCase() === a.value.toLowerCase())
              const bi = order.findIndex(o => o.toLowerCase() === b.value.toLowerCase())
              if (ai === -1 && bi === -1) return a.label.localeCompare(b.label)
              if (ai === -1) return 1
              if (bi === -1) return -1
              return ai - bi
            })
          setAvailableTerms(terms)
        }

        const years = [
          ...new Set(normalized.map((t: any) => t.sessionYear).filter(Boolean)),
        ].sort((a, b) => b.localeCompare(a))
        if (years.length > 0) setAvailableYears(years)
      }

      const { data: settings } = await supabase.from('school_settings').select('*').maybeSingle()
      if (settings) {
        const currentTerm = (settings.current_term || settings.term || settings.active_term || '')
          .toString().replace(/\s*term\s*/i, '').trim()
        const currentSession = (
          settings.current_session ||
          settings.current_academic_year ||
          settings.session_year ||
          settings.academic_year || ''
        ).toString().trim()
        if (currentTerm) setSelectedTerm(currentTerm)
        if (currentSession) setSelectedYear(currentSession)
      }
    } catch (error) {
      console.error('Error loading terms:', error)
    }
  }, [])

  const fetchResumptionDate = useCallback(async (currentTerm?: string, currentSession?: string) => {
    try {
      const { data: sysSetting } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'next_term_date')
        .maybeSingle()
      if (sysSetting?.value) return sysSetting.value

      if (currentSession) {
        const termCodeLower = (currentTerm || 'first').toLowerCase()
        const nextTermMap: Record<string, string[]> = {
          first: ['second', '2nd', 'Second', 'second_term'],
          second: ['third', '3rd', 'Third', 'third_term'],
          third: ['first', '1st', 'First', 'first_term'],
        }
        const targetNextCodes = nextTermMap[termCodeLower] || ['second', 'Second']
        try {
          const { data: nextTermRow } = await supabase
            .from('terms')
            .select('*')
            .eq('session_year', currentSession)
            .in('term_code', targetNextCodes)
            .maybeSingle()
          if (nextTermRow?.start_date) return nextTermRow.start_date
        } catch (innerErr) {
          console.warn('Next term lookup failed:', innerErr)
        }
      }

      const { data: schoolSet } = await supabase
        .from('school_settings')
        .select('next_term_resume, next_term_resumption_date, next_term_start')
        .maybeSingle()
      if (schoolSet) {
        return schoolSet.next_term_resume || schoolSet.next_term_resumption_date || schoolSet.next_term_start || null
      }
    } catch (err) {
      console.warn('Error fetching next term resumption date:', err)
    }
    return null
  }, [])

  const loadScores = useCallback(async () => {
    setLoading(true)
    setHasReport(false)
    setReportNotPublished(false)
    setSubjects([])
    setTotalScore(0)
    setAverageScore(0)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/portal'); return }

      const { data: sd, error: sdError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (sdError || !sd) {
        toast.error('Profile not found')
        setLoading(false)
        return
      }
      setStudent(sd)

      const { data: reportCardsList } = await supabase
        .from('report_cards')
        .select('*')
        .eq('student_id', user.id)

      const cleanTerm = selectedTerm.toLowerCase().replace(/term/i, '').trim()
      const cleanYear = selectedYear.trim()
      const matchedCard = (reportCardsList || []).find((rc: any) => {
        const rcTerm = (rc.term || rc.term_name || rc.term_code || '').toLowerCase().replace(/term/i, '').trim()
        const rcYear = (rc.academic_year || rc.session_year || rc.session || '').trim()
        return rcTerm === cleanTerm && rcYear === cleanYear
      })

      if (!matchedCard) {
        setHasReport(false)
        setLoading(false)
        return
      }

      if (matchedCard.status !== 'published') {
        setHasReport(false)
        setReportNotPublished(true)
        setLoading(false)
        return
      }

      setReportCard(matchedCard)

      const { data: scores } = await supabase
        .from('primary_scores')
        .select('*')
        .eq('student_id', user.id)
        .eq('term', selectedTerm)
        .eq('academic_year', selectedYear)

      let rawScores = scores || []
      if (rawScores.length === 0 && (matchedCard.subjects || matchedCard.subjects_data)) {
        rawScores = matchedCard.subjects || matchedCard.subjects_data || []
      }

      const studentClass = matchedCard.class || matchedCard.class_name || sd.class || ''
      const teacherName = await resolveClassTeacherName(studentClass, matchedCard, sd, rawScores)
      setClassTeacher(teacherName)

      const dynamicResume = await fetchResumptionDate(selectedTerm, selectedYear)
      if (dynamicResume) setResumptionDate(dynamicResume)

      if (rawScores.length === 0) {
        setHasReport(false)
        setLoading(false)
        return
      }

      const processed: SubjectScore[] = rawScores.map((s: any) => {
        const ca = Number(s.ca_score ?? s.ca ?? 0)
        const exam = Number(s.exam_score ?? s.exam ?? 0)
        const total = Number(s.total ?? (ca + exam))
        const remark = s.remark || getRemark(total)
        const rawName = s.subject || s.name || 'Subject'
        const canonicalName = normalizeSubjectName(rawName)
        return {
          subject: canonicalName,
          subject_display: canonicalName,
          ca,
          exam,
          total,
          remark,
        }
      })

      const sortedSubjects = buildReportSubjectRows(processed)
      setSubjects(sortedSubjects)
      setHasReport(true)

      const total = sortedSubjects.reduce((sum, s) => sum + s.total, 0)
      const avg = sortedSubjects.length > 0 ? total / sortedSubjects.length : 0
      setTotalScore(total)
      setAverageScore(avg)
      setOverallRemark(getRemark(avg))

      const dbT = matchedCard.teacher_comment || matchedCard.teacher_comments || matchedCard.teacher_remark || ''
      const dbP = matchedCard.principal_comment || matchedCard.principal_comments || matchedCard.principal_remark || matchedCard.headmaster_comment || ''
      const studentName = sd.display_name || sd.full_name || 'Student'
      const evaluated = getEvaluatedComments(studentName, avg, sd.gender)
      setTeacherComment(dbT.trim() ? dbT.trim() : evaluated.teacher)
      setPrincipalComment(dbP.trim() ? dbP.trim() : evaluated.principal)
    } catch (e) {
      console.error('Error loading report card:', e)
      toast.error('Failed to load report card')
    } finally {
      setLoading(false)
    }
  }, [selectedTerm, selectedYear, router, fetchResumptionDate])

  useEffect(() => {
    const init = async () => {
      await Promise.all([loadSchoolSettings(), loadTerms()])
    }
    init()
  }, [loadSchoolSettings, loadTerms])

  useEffect(() => {
    if (selectedTerm && selectedYear) loadScores()
  }, [selectedTerm, selectedYear, loadScores])

  const ratings = generateRatings(averageScore)

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] p-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-xs sm:text-sm text-gray-500">Loading continuous assessment report…</p>
        </div>
      </div>
    )
  }

  if (!student) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-[60vh] p-4 text-center">
        <p className="text-red-600 font-medium text-sm">Student profile not found.</p>
        <Button onClick={() => router.back()} size="sm">Go Back</Button>
      </div>
    )
  }

  const fullName = student.display_name || student.full_name || 'Student'
  const fmtAvg = averageScore.toFixed(1)
  const termLabel = availableTerms.find(t => t.value === selectedTerm)?.label || selectedTerm
  const academicYear = selectedYear
  const totalMarksObtained = totalScore
  const totalMarksObtainable = subjects.length * MAX_SCORE_PER_SUBJECT
  const bestSubject = subjects.length > 0 ? subjects.reduce((a, b) => a.total > b.total ? a : b) : null
  const worstSubject = subjects.length > 0 ? subjects.reduce((a, b) => a.total < b.total ? a : b) : null

  const getResumeDateString = () => {
    const rawDate = resumptionDate || school.next_term_resume
    if (rawDate) {
      try {
        const d = new Date(rawDate)
        if (!isNaN(d.getTime())) {
          return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
        }
      } catch {}
      return rawDate
    }
    const nextTermDate = new Date()
    nextTermDate.setDate(nextTermDate.getDate() + 84)
    return nextTermDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  }

  const nextTermFormatted = getResumeDateString()
  const fullSchoolName = getFullSchoolName(school, student?.class || reportCard?.class)

  return (
    <div className="w-full max-w-5xl mx-auto px-2.5 sm:px-4 md:px-6 py-3 sm:py-6 pb-24 sm:pb-8 space-y-3 sm:space-y-4 print:p-0 print:max-w-none print:space-y-0 bg-slate-100 print:bg-white min-h-screen overflow-x-hidden">
      {/* ─── Mobile-First Controls Bar ─── */}
      <div className="no-print bg-white rounded-2xl border border-gray-200 shadow-sm p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-lg font-bold text-gray-800 flex items-center gap-1.5 truncate">
              <FileText className="h-4 w-4 sm:h-5 sm:w-5 text-blue-700 shrink-0" />
              <span className="truncate">Continuous Assessment Report</span>
            </h1>
            <p className="text-[10px] sm:text-xs text-gray-500 mt-0.5 truncate">
              Official institutional academic performance sheet
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/pupil')}
              className="h-8 text-xs px-2.5 gap-1 rounded-xl"
            >
              <LayoutDashboard className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Dashboard</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.back()}
              className="h-8 text-xs px-2 sm:px-2.5 gap-1 rounded-xl"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Back</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-2.5 pt-1 border-t border-slate-100">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <div className="space-y-1">
              <label className="text-[10px] sm:text-xs font-semibold text-gray-500 block">Term</label>
              <Select value={selectedTerm} onValueChange={setSelectedTerm}>
                <SelectTrigger className="h-9 text-xs sm:text-sm w-full sm:w-36 bg-white rounded-xl">
                  <SelectValue placeholder="Select term" />
                </SelectTrigger>
                <SelectContent>
                  {availableTerms.map(t => (
                    <SelectItem key={t.value} value={t.value} className="text-xs sm:text-sm">
                      {t.label} Term
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] sm:text-xs font-semibold text-gray-500 block">Session</label>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="h-9 text-xs sm:text-sm w-full sm:w-36 bg-white rounded-xl">
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  {availableYears.map(y => (
                    <SelectItem key={y} value={y} className="text-xs sm:text-sm">{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {hasReport && (
            <div className="flex items-center gap-2 pt-1 sm:pt-0">
              <Button
                onClick={handlePrintOrDownload}
                className="flex-1 sm:flex-initial h-9 bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm px-3.5 gap-1.5 shadow-sm rounded-xl font-medium"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                <span>Download PDF</span>
              </Button>
              <Button
                variant="outline"
                onClick={handlePrintOrDownload}
                className="h-9 border-blue-700 text-blue-700 hover:bg-blue-50 text-xs sm:text-sm px-3 gap-1.5 shadow-sm rounded-xl"
              >
                <Printer className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">Print</span>
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* ─── Empty / Unreleased States ─── */}
      {!hasReport && reportNotPublished && (
        <div className="bg-white rounded-2xl border border-amber-200 shadow-sm py-12 sm:py-16 px-4 sm:px-6 text-center">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-3">
            <Lock className="h-7 w-7 text-amber-500" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-gray-800 mb-1.5">
            Assessment Report Not Yet Released
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 leading-relaxed max-w-sm mx-auto">
            Your continuous assessment sheet for {termLabel} Term, {selectedYear} has been drafted but is currently undergoing final institutional verification.
          </p>
        </div>
      )}

      {!hasReport && !reportNotPublished && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm py-12 sm:py-16 px-4 sm:px-6 text-center">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-3">
            <FileX className="h-7 w-7 text-gray-400" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-gray-800 mb-1.5">
            No Assessment Record Found
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 leading-relaxed max-w-sm mx-auto">
            No published academic results were found for {fullName} for {termLabel} Term, {selectedYear}.
          </p>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/*  CONTINUOUS ASSESSMENT REPORT SHEET (RESPONSIVE & PRINT A4)     */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {hasReport && (
        <div className="w-full max-w-full overflow-x-auto rounded-2xl shadow-xl print:shadow-none print:overflow-visible">
          <div ref={printRef} className="print-card font-sans bg-white min-w-[320px] sm:min-w-[620px] lg:min-w-0 relative text-slate-800">
            {/* Executive Frame Borders */}
            <div className="absolute inset-0 border-[3px] border-blue-900 pointer-events-none z-20" />
            <div className="absolute inset-[3px] sm:inset-[4px] border-[1.5px] border-amber-600/70 pointer-events-none z-20" />
            <div className="absolute inset-[5px] sm:inset-[7px] border-[0.5px] border-blue-900/40 pointer-events-none z-20" />
            
            {/* Corner Ornaments */}
            <div className="absolute top-[8px] left-[8px] w-3 h-3 sm:w-4 sm:h-4 border-t-2 border-l-2 border-amber-600 rounded-tl pointer-events-none z-20" />
            <div className="absolute top-[8px] right-[8px] w-3 h-3 sm:w-4 sm:h-4 border-t-2 border-r-2 border-amber-600 rounded-tr pointer-events-none z-20" />
            <div className="absolute bottom-[8px] left-[8px] w-3 h-3 sm:w-4 sm:h-4 border-b-2 border-l-2 border-amber-600 rounded-bl pointer-events-none z-20" />
            <div className="absolute bottom-[8px] right-[8px] w-3 h-3 sm:w-4 sm:h-4 border-b-2 border-r-2 border-amber-600 rounded-br pointer-events-none z-20" />

            {/* Watermark Logo */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden z-[1]" aria-hidden="true">
              {school.logo_url ? (
                <img
                  src={school.logo_url}
                  alt=""
                  className="w-[280px] h-[280px] sm:w-[360px] sm:h-[360px] print:w-[320px] print:h-[320px] object-contain select-none opacity-5 grayscale-[30%]"
                  draggable={false}
                />
              ) : (
                <School className="w-[280px] h-[280px] text-blue-950 opacity-5" />
              )}
            </div>

            {/* Certificate Content Wrapper */}
            <div className="relative p-3 sm:p-5 print:p-3 z-[2] space-y-2.5">
              {/* Header Grid */}
              <div className="flex items-center gap-2.5 sm:gap-4 pb-2 border-b border-blue-900/20">
                <div className="shrink-0 w-11 h-11 sm:w-16 sm:h-16 print:w-13 print:h-13 border border-blue-900 rounded-md flex items-center justify-center bg-white p-1 shadow-xs">
                  {school.logo_url ? (
                    <img src={school.logo_url} alt="School crest" className="w-full h-full object-contain" />
                  ) : (
                    <School className="h-6 w-6 sm:h-7 sm:w-7 text-blue-900" />
                  )}
                </div>

                <div className="flex-1 text-center min-w-0 px-1">
                  <h1 className="text-xs sm:text-xl print:text-[17px] font-black text-blue-950 tracking-wider leading-tight uppercase truncate">
                    {fullSchoolName}
                  </h1>
                  <div className="flex items-center justify-center gap-1 mt-0.5 text-[8px] sm:text-[9.5px] print:text-[8px] text-slate-600 truncate">
                    <MapPin className="h-2.5 w-2.5 shrink-0 text-blue-700" />
                    <span className="truncate">{school.address}</span>
                  </div>
                  <div className="flex items-center justify-center gap-2 sm:gap-4 mt-0.5 text-[7.5px] sm:text-[8.5px] print:text-[8px] text-slate-600 flex-wrap">
                    <span className="flex items-center gap-0.5">
                      <Mail className="h-2 w-2 text-blue-700" />
                      {school.email}
                    </span>
                    <span className="flex items-center gap-0.5">
                      <Phone className="h-2 w-2 text-blue-700" />
                      {school.phone}
                    </span>
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 bg-amber-50 border border-amber-200/80 rounded-full px-2 py-0.2">
                    <Award className="h-2 w-2 text-amber-700 shrink-0" />
                    <p className="text-[7.5px] sm:text-[8.5px] print:text-[8px] italic text-amber-800 font-semibold tracking-wide">
                      &ldquo;{school.motto}&rdquo;
                    </p>
                  </div>
                </div>

                <div
                  className={cn(
                    "shrink-0 overflow-hidden bg-slate-50 shadow-xs border border-blue-900 rounded-sm",
                    "w-[42px] h-[52px] sm:w-[62px] sm:h-[78px] print:w-[58px] print:h-[72px]"
                  )}
                >
                  {student?.photo_url ? (
                    <img
                      src={student.photo_url}
                      alt="Student passport"
                      className="w-full h-full object-cover object-top"
                      draggable={false}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-slate-100 to-slate-200">
                      <User className="h-5 w-5 sm:h-7 sm:w-7 text-slate-400" />
                    </div>
                  )}
                </div>
              </div>

              {/* Title Banner */}
              <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-blue-950 text-white text-center py-1.5 px-3 rounded shadow-xs">
                <h2 className="text-[10px] sm:text-sm print:text-[12.5px] font-black uppercase tracking-[0.14em] leading-tight">
                  CONTINUOUS ASSESSMENT REPORT SHEET
                </h2>
                <div className="flex items-center justify-center gap-2 sm:gap-3 mt-0.5 text-[8px] sm:text-[9px] print:text-[8.5px] text-blue-200 font-medium">
                  <span>SESSION: {academicYear}</span>
                  <span className="text-blue-400">&bull;</span>
                  <span>{termLabel.toUpperCase()} TERM</span>
                </div>
              </div>

              {/* Student Metadata Card */}
              <div className="bg-slate-50 border border-blue-900/30 rounded p-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 gap-x-4 gap-y-1.5 text-[8.5px] sm:text-[9.5px] print:text-[8.5px]">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-bold text-blue-950 uppercase text-[8px] tracking-wide shrink-0">Pupil Name:</span>
                    <span className="font-black text-slate-900 border-b border-dotted border-slate-400 flex-1 truncate pb-0.5">{fullName}</span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-bold text-blue-950 uppercase text-[8px] tracking-wide shrink-0">Admission No:</span>
                    <span className="font-bold text-slate-900 border-b border-dotted border-slate-400 flex-1 pb-0.5">{student.admission_number || student.vin_id || '—'}</span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-bold text-blue-950 uppercase text-[8px] tracking-wide shrink-0">Class:</span>
                    <span className="font-bold text-slate-900 border-b border-dotted border-slate-400 flex-1 pb-0.5">{reportCard?.class || student.class || '—'}</span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-bold text-blue-950 uppercase text-[8px] tracking-wide shrink-0">Term / Session:</span>
                    <span className="font-semibold text-slate-900 border-b border-dotted border-slate-400 flex-1 pb-0.5">{termLabel} Term ({academicYear})</span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-bold text-blue-950 uppercase text-[8px] tracking-wide shrink-0">Class Educator:</span>
                    <span className="font-bold text-slate-900 border-b border-dotted border-slate-400 flex-1 truncate pb-0.5">{classTeacher}</span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-bold text-blue-950 uppercase text-[8px] tracking-wide shrink-0">Next Term Resumes:</span>
                    <span className="font-bold text-blue-900 border-b border-dotted border-slate-400 flex-1 pb-0.5">{nextTermFormatted}</span>
                  </div>
                </div>
              </div>

              {/* KPI Performance Ribbon */}
              <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-1.5 sm:gap-2">
                <div className="border border-blue-900/30 bg-blue-50/60 rounded p-1.5 text-center">
                  <span className="block text-[7.5px] sm:text-[8px] font-bold text-blue-950 uppercase tracking-wider">Total Marks</span>
                  <div className="flex items-baseline justify-center gap-1 mt-0.5">
                    <span className="text-[11px] sm:text-[12px] print:text-[11px] font-black text-blue-950 tabular-nums">{totalMarksObtained}</span>
                    <span className="text-[8.5px] text-slate-500">/ {totalMarksObtainable}</span>
                  </div>
                </div>
                <div className="border border-blue-900/30 bg-blue-50/60 rounded p-1.5 text-center">
                  <span className="block text-[7.5px] sm:text-[8px] font-bold text-blue-950 uppercase tracking-wider">Term Average</span>
                  <div className="mt-0.5">
                    <span className="text-[12px] sm:text-[13px] print:text-[12px] font-black text-blue-900 tabular-nums">{fmtAvg}%</span>
                  </div>
                </div>
                <div className="border border-blue-900/30 bg-blue-50/60 rounded p-1.5 text-center">
                  <span className="block text-[7.5px] sm:text-[8px] font-bold text-blue-950 uppercase tracking-wider">Performance</span>
                  <div className="flex items-center justify-center gap-1 mt-0.5">
                    <span className={cn('px-2 py-0.5 rounded-full text-[7.5px] sm:text-[8.5px] font-bold truncate', getRemarkPillColor(overallRemark))}>
                      {overallRemark}
                    </span>
                  </div>
                </div>
                <div className="border border-blue-900/30 bg-blue-50/60 rounded p-1.5 text-center">
                  <span className="block text-[7.5px] sm:text-[8px] font-bold text-blue-950 uppercase tracking-wider">Resumption</span>
                  <div className="flex items-center justify-center gap-1 mt-0.5 text-blue-950">
                    <Calendar className="h-2.5 w-2.5 shrink-0 text-blue-700" />
                    <span className="text-[8.5px] sm:text-[9.5px] print:text-[9px] font-black leading-tight truncate">{nextTermFormatted}</span>
                  </div>
                </div>
              </div>

              {/* Core Assessment Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px] print:grid-cols-[1fr_205px] gap-2 items-stretch">
                {/* Academic Scores Column */}
                <div className="flex flex-col gap-2 min-w-0">
                  <div className="border border-blue-950 rounded overflow-hidden bg-white">
                    <div className="overflow-x-auto">
                      <table className="w-full text-[8.5px] sm:text-[9px] print:text-[8.5px]">
                        <thead>
                          <tr className="bg-blue-950 text-white">
                            <th className="px-2 py-1 text-left font-black uppercase tracking-wide text-[8px] sm:text-[8.5px]">Subject</th>
                            <th className="px-1 py-1 text-center font-black uppercase text-[8px] sm:text-[8.5px] w-9 sm:w-10">CA (40)</th>
                            <th className="px-1 py-1 text-center font-black uppercase text-[8px] sm:text-[8.5px] w-10 sm:w-12">Exam (60)</th>
                            <th className="px-1 py-1 text-center font-black uppercase text-[8px] sm:text-[8.5px] w-10 sm:w-12">Total</th>
                            <th className="px-2 py-1 text-center font-black uppercase text-[8px] sm:text-[8.5px] w-20 sm:w-24">Remark</th>
                          </tr>
                        </thead>
                        <tbody>
                          {subjects.map((s, idx) => (
                            <tr key={idx} className={cn(
                              'border-b border-blue-100 last:border-0',
                              idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'
                            )}>
                              <td className="px-2 py-[2.5px] font-bold text-slate-800 border-r border-blue-100 truncate max-w-[130px] sm:max-w-none">
                                {s.subject_display || s.subject}
                              </td>
                              <td className="px-1 py-[2.5px] text-center font-semibold text-slate-700 tabular-nums border-r border-blue-100">
                                {s.ca}
                              </td>
                              <td className="px-1 py-[2.5px] text-center font-semibold text-slate-700 tabular-nums border-r border-blue-100">
                                {s.exam}
                              </td>
                              <td className="px-1 py-[2.5px] text-center font-black tabular-nums border-r border-blue-100">
                                <span className={cn(
                                  'inline-block w-7 sm:w-8 py-[0.5px] rounded text-center font-bold text-[8px] sm:text-[8.5px]',
                                  s.total >= 70 ? 'bg-emerald-50 text-emerald-800' :
                                  s.total >= 50 ? 'bg-blue-50 text-blue-800' : 'bg-rose-50 text-rose-800'
                                )}>
                                  {s.total}
                                </span>
                              </td>
                              <td className="px-1.5 sm:px-2 py-[2.5px] text-center">
                                <span className={cn('inline-block px-1.5 sm:px-2 py-[0.5px] rounded-full text-[7px] sm:text-[7.5px] font-bold', getRemarkPillColor(s.remark))}>
                                  {s.remark}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="bg-blue-50 border-t border-blue-900 text-blue-950 font-black">
                            <td className="px-2 py-1 uppercase text-[8px] sm:text-[8.5px] tracking-wide border-r border-blue-200">Totals</td>
                            <td colSpan={2} className="px-1 py-1 text-center text-[7.5px] sm:text-[8px] uppercase tracking-wider text-slate-600 border-r border-blue-200">
                              Avg: {fmtAvg}%
                            </td>
                            <td className="px-1 py-1 text-center text-[9px] sm:text-[10px] tabular-nums border-r border-blue-200">{totalScore}</td>
                            <td className="px-2 py-1 text-center text-[8px] sm:text-[8.5px] font-black text-blue-900 uppercase">{overallRemark}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>

                  {/* Highlights Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-1.5 text-[8px] sm:text-[8.5px] print:text-[8px]">
                    <div className="border border-emerald-300 bg-emerald-50/70 rounded px-2 py-1 flex items-center justify-between">
                      <span className="font-bold text-emerald-900 flex items-center gap-1 shrink-0">
                        <TrendingUp className="h-3 w-3 text-emerald-700" /> Strongest:
                      </span>
                      <span className="font-black text-emerald-800 truncate ml-1">
                        {bestSubject ? `${bestSubject.subject_display} (${bestSubject.total}%)` : '—'}
                      </span>
                    </div>
                    <div className="border border-amber-300 bg-amber-50/70 rounded px-2 py-1 flex items-center justify-between">
                      <span className="font-bold text-amber-900 flex items-center gap-1 shrink-0">
                        <TrendingDown className="h-3 w-3 text-amber-700" /> Focus Area:
                      </span>
                      <span className="font-black text-amber-800 truncate ml-1">
                        {worstSubject ? `${worstSubject.subject_display} (${worstSubject.total}%)` : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Behavioral & Scale Column */}
                <div className="flex flex-col gap-1.5">
                  <div className="border border-blue-950 rounded overflow-hidden bg-white">
                    <div className="bg-blue-950 text-white px-2 py-0.8 text-[7.5px] sm:text-[8px] font-black uppercase tracking-wider text-center">
                      Affective Domain
                    </div>
                    <div className="p-1 space-y-[1.5px] text-[7.5px] sm:text-[8px] print:text-[7.5px]">
                      {ratings.affective.map((item) => (
                        <div key={item.id} className="flex justify-between items-center py-[1px] px-1 border-b border-slate-100 last:border-0">
                          <span className="font-semibold text-slate-700 truncate pr-1">{item.name}</span>
                          <StarRating rating={item.rating} />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border border-blue-950 rounded overflow-hidden bg-white">
                    <div className="bg-blue-950 text-white px-2 py-0.8 text-[7.5px] sm:text-[8px] font-black uppercase tracking-wider text-center">
                      Psychomotor Skills
                    </div>
                    <div className="p-1 space-y-[1.5px] text-[7.5px] sm:text-[8px] print:text-[7.5px]">
                      {ratings.psychomotor.map((item) => (
                        <div key={item.id} className="flex justify-between items-center py-[1px] px-1 border-b border-slate-100 last:border-0">
                          <span className="font-semibold text-slate-700 truncate pr-1">{item.name}</span>
                          <StarRating rating={item.rating} />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border border-blue-900/30 rounded overflow-hidden bg-white">
                    <div className="bg-blue-50 text-blue-950 px-1.5 py-0.5 text-[7px] sm:text-[7.5px] font-black uppercase tracking-wider text-center border-b border-blue-100">
                      Standard Grading &amp; Trait Key
                    </div>
                    <div className="p-1.5 space-y-1 text-[7px] sm:text-[7.5px] print:text-[7px]">
                      <div className="grid grid-cols-2 gap-x-1 gap-y-[1px] border-b border-slate-100 pb-1">
                        {[
                          { val: '5', label: 'Excellent' },
                          { val: '4', label: 'V. Good' },
                          { val: '3', label: 'Good' },
                          { val: '2', label: 'Fair' },
                          { val: '1', label: 'Poor' },
                        ].map((k) => (
                          <div key={k.val} className="flex items-center gap-0.5">
                            <span className="font-bold text-blue-950">{k.val}:</span>
                            <span className="text-slate-600">{k.label}</span>
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-x-1 gap-y-[1px]">
                        {[
                          { g: 'Excellent', r: '80-100%' },
                          { g: 'V. Good', r: '70-79%' },
                          { g: 'Good', r: '60-69%' },
                          { g: 'Satisfactory', r: '50-59%' },
                          { g: 'Average', r: '45-49%' },
                          { g: 'Fair', r: '0-44%' },
                        ].map((sc) => (
                          <div key={sc.g} className="flex items-center justify-between">
                            <span className="font-black text-slate-800">{sc.g}</span>
                            <span className="text-slate-500 tabular-nums">{sc.r}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Remarks & Signatures Section */}
              <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-2 mt-2">
                <div className="border border-blue-950 rounded overflow-hidden bg-white flex flex-col min-h-[70px] sm:min-h-[78px] print:min-h-[72px]">
                  <div className="bg-blue-950 text-white px-2 py-0.8 text-[7.5px] sm:text-[8px] font-black uppercase tracking-wider flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <FileText className="h-2.5 w-2.5" /> Class Teacher&apos;s Appraisal
                    </span>
                    <span className="text-[7px] text-blue-200">Official Remark</span>
                  </div>
                  <div className="p-1.5 flex-1 text-[8px] sm:text-[8.5px] print:text-[8px] italic text-slate-700 leading-snug">
                    &ldquo;{teacherComment}&rdquo;
                  </div>
                  <div className="px-2 py-1 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[7.5px] text-slate-600">
                    <span className="font-bold text-blue-950 truncate max-w-[120px] sm:max-w-none">Teacher: {classTeacher}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <span>Sign:</span>
                      <span className="border-b border-dotted border-slate-400 w-12 sm:w-16 inline-block" />
                    </div>
                  </div>
                </div>

                <div className="border border-blue-950 rounded overflow-hidden bg-white flex flex-col min-h-[70px] sm:min-h-[78px] print:min-h-[72px]">
                  <div className="bg-blue-950 text-white px-2 py-0.8 text-[7.5px] sm:text-[8px] font-black uppercase tracking-wider flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <ClipboardCheck className="h-2.5 w-2.5" /> Head Teacher&apos;s Decision
                    </span>
                    <span className="text-[7px] text-blue-200">Official Endorsement</span>
                  </div>
                  <div className="p-1.5 flex-1 text-[8px] sm:text-[8.5px] print:text-[8px] italic text-slate-700 leading-snug">
                    &ldquo;{principalComment}&rdquo;
                  </div>
                  <div className="px-2 py-1 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[7.5px] text-slate-600">
                    <span className="font-bold text-blue-950">Stamp &amp; Signature</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <span>Certified:</span>
                      <span className="border-b border-dotted border-slate-400 w-14 sm:w-20 inline-block" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Document Certificate Footer */}
              <div className="pt-1 border-t border-slate-200 flex flex-wrap items-center justify-between gap-1 text-[7px] sm:text-[7.5px] print:text-[7px] text-slate-400">
                <span className="italic flex items-center gap-1">
                  <CheckCircle2 className="h-2.5 w-2.5 text-emerald-600 shrink-0" />
                  Official Continuous Assessment Record
                </span>
                <span className="font-bold text-blue-950/70 tracking-wider uppercase">{fullSchoolName}</span>
                <span className="italic">{school.motto}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Screen Footer ── */}
      <div className="no-print text-center text-xs text-slate-400 pt-3 border-t border-slate-200/50">
        <p>{school.name} &bull; Continuous Assessment Portal</p>
        <p className="mt-0.5">&copy; {new Date().getFullYear()} {school.name}. All rights reserved.</p>
      </div>
    </div>
  )
}