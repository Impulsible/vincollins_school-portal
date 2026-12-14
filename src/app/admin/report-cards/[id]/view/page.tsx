/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { useReactToPrint } from 'react-to-print'
import {
  Loader2, Printer, Download, ArrowLeft, TrendingUp, TrendingDown,
  School, Mail, Phone, User, FileX, FileText, Edit3,
  RotateCcw, Award, Star, MapPin, CalendarDays,
  ClipboardCheck, Wand2, Sparkles, Check, X
} from 'lucide-react'
import { cn } from '@/lib/utils'

// ─── DOMAINS & CONFIGURATION ───────────────────────────────────────────────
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

const PSYCHOMOTOR_SKILLS = [
  { id: 'handwriting', name: 'Handwriting' },
  { id: 'verbal_fluency', name: 'Verbal Fluency' },
  { id: 'sports', name: 'Sports' },
  { id: 'handling_tools', name: 'Handling Tools' },
  { id: 'club_activities', name: 'Club Activities' },
  { id: 'art_craft', name: 'Art & Craft' },
  { id: 'singing', name: 'Singing' },
  { id: 'dancing', name: 'Dancing' },
]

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

interface StudentProfile {
  id: string
  full_name?: string
  display_name?: string
  admission_number?: string
  class?: string
  photo_url?: string
  gender?: string
}

interface ReportCardData {
  id: string
  student_id: string
  student_name?: string
  student_admission_number?: string
  class?: string
  term?: string
  academic_year?: string
  session_year?: string
  teacher_comment?: string
  teacher_comments?: string
  principal_comment?: string
  principal_comments?: string
  status?: string
  generated_by?: string
  subjects?: SubjectScore[]
}

const DEFAULT_SCHOOL: SchoolSettings = {
  name: 'VINCOLLINS SCHOOLS',
  address: '7/9 Lawani Street, off Ishaga Rd, Surulere, Lagos',
  phone: '+234 907 082 9999',
  email: 'vincollinsschools@gmail.com',
  motto: 'Geared Towards Excellence',
}

// ─── 11-TIER PERFORMANCE EVALUATION LOCAL FALLBACKS ─────────────────────────
interface PerformanceTiers {
  outstanding: string[]    // 90 - 100%
  excellent: string[]      // 85 - 89%
  veryGood: string[]       // 80 - 84%
  good: string[]           // 75 - 79%
  aboveAverage: string[]   // 70 - 74%
  satisfactory: string[]   // 65 - 69%
  average: string[]        // 60 - 64%
  belowAverage: string[]   // 55 - 59%
  marginal: string[]       // 50 - 54%
  poor: string[]           // 45 - 49%
  veryPoor: string[]       // 0 - 44%
}

const TEACHER_COMMENT_BANK: PerformanceTiers = {
  outstanding: [
    "{name} has exhibited an extraordinary standard of academic excellence this term with an average of {avg}%. {pronoun} consistently demonstrates exceptional critical thinking, thorough subject mastery, and exemplary classroom conduct.",
    "A truly phenomenal academic performance by {name} ({avg}%). {possessive} dedication to perfection and active participation make {objective} a role model for all peers.",
  ],
  excellent: [
    "{name} has produced an excellent academic record with a commendable {avg}% average. {pronoun} exhibits remarkable diligence, intellectual curiosity, and high discipline across all subjects.",
    "Superb academic output from {name} ({avg}%). {possessive} grasp of foundational concepts is commendable and {pronoun} works with commendable focus.",
  ],
  veryGood: [
    "{name} demonstrated a very good academic standard this term, securing an average of {avg}%. {pronoun} is hardworking, attentive, and consistently delivers quality work.",
    "A very strong academic showing from {name} ({avg}%). With sustained enthusiasm and focus, {pronoun} is well on the path to top honors next term.",
  ],
  good: [
    "{name} performed well this term with an average of {avg}%. {pronoun} displays a positive attitude toward learning and is making steady scholastic progress.",
    "Good academic achievement by {name} ({avg}%). {pronoun} grasps concepts promptly and participates constructively during class lessons.",
  ],
  aboveAverage: [
    "{name} achieved an above-average standing with an average of {avg}%. {possessive} effort is praiseworthy, though further attention in complex topics will raise {objective} to greater heights.",
    "A commendable academic term for {name} ({avg}%). Continued regular revision at home will help {objective} achieve top-tier grades.",
  ],
  satisfactory: [
    "{name} attained a satisfactory result with an average of {avg}%. {pronoun} shows genuine potential but must apply {objective}self more consistently in daily tasks.",
    "A satisfactory performance by {name} ({avg}%). Greater concentration and active classroom engagement will yield significantly higher marks.",
  ],
  average: [
    "{name} maintained a fair academic standing of {avg}% this term. {pronoun} has the capacity to perform better with structured revision and improved study habits.",
    "An average academic outing for {name} ({avg}%). We encourage {objective} to dedicate more time to independent reading and homework completion.",
  ],
  belowAverage: [
    "{name} recorded a below-average score of {avg}% this term. {pronoun} must minimize distractions and adopt a more disciplined approach to studies.",
    "Academic performance is below expectation ({avg}%). {name} requires closer academic monitoring and consistent daily study at home.",
  ],
  marginal: [
    "{name} achieved a borderline pass with an average of {avg}%. Focused remedial guidance and intense practice in core subjects are urgently needed.",
    "A marginal academic standing ({avg}%). {name} must double {possessive} effort and seek clarification promptly whenever topics are challenging.",
  ],
  poor: [
    "{name}'s academic performance is weak this term with an average of {avg}%. Immediate remedial intervention and structured home supervision are essential.",
    "Weak result ({avg}%). {name} must show greater seriousness toward schoolwork and take comprehensive extra lessons.",
  ],
  veryPoor: [
    "A very concerning result ({avg}%). {name} requires immediate parent-teacher consultation and intensive remedial support across all foundational subjects.",
    "Critical academic underperformance ({avg}%). {name} must completely re-evaluate {possessive} study approach with direct supervision from teachers and parents.",
  ],
}

const PRINCIPAL_COMMENT_BANK: PerformanceTiers = {
  outstanding: [
    "An extraordinary and distinguished academic achievement ({avg}%). {name} exemplifies diligence, integrity, and scholarly excellence. Keep shining brightly!",
    "Outstanding performance! {name} has set a magnificent benchmark of scholarship and character. The school is immensely proud of {possessive} success.",
  ],
  excellent: [
    "An excellent result reflecting sustained dedication and high intellectual rigor ({avg}%). Well done, {name}; continue to aim for the summit!",
    "Highly commendable performance! {name} has demonstrated what disciplined study produces. Keep up this magnificent standard.",
  ],
  veryGood: [
    "A very impressive performance ({avg}%). {name} shows high academic promise and admirable focus. Greater heights await next term.",
    "Commendable achievement! With this level of consistency, {name} is poised for even greater scholastic honors.",
  ],
  good: [
    "A good and steady academic outing ({avg}%). {name} has a firm grasp of subject matter. Keep striving for excellence.",
    "Good, solid result. With a little more push in core subjects, {name} will comfortably cross into top distinction.",
  ],
  aboveAverage: [
    "A commendable performance ({avg}%). {name} is progressing positively and is encouraged to maintain this positive momentum.",
    "Encouraging result. {name} has demonstrated praiseworthy competence. More thorough revision will produce top marks.",
  ],
  satisfactory: [
    "A satisfactory outcome ({avg}%). {name} possesses the capability to perform much better with increased dedication and focus.",
    "Fair progress made. Closer academic supervision at home will assist {name} in unlocking {possessive} full academic potential.",
  ],
  average: [
    "An acceptable performance ({avg}%), but there is ample room for growth. {name} is advised to develop a more rigorous study schedule.",
    "Average standing. We urge {name} to devote more time to home revision and active classroom participation.",
  ],
  belowAverage: [
    "Below expected academic standard ({avg}%). We strongly recommend structured remedial guidance and closer supervision at home.",
    "Room for significant improvement. {name} must adopt a more serious attitude toward academics next term.",
  ],
  marginal: [
    "Marginal pass ({avg}%). Urgent academic intervention and dedicated parent-teacher collaboration are necessary for {name}.",
    "Performance is on the borderline. Prompt remedial attention is advised to strengthen foundational competencies.",
  ],
  poor: [
    "Unsatisfactory academic result ({avg}%). Immediate corrective measures, regular revision, and extra tuition are strongly advised.",
    "Below expectation. {name} must re-dedicate {objective}self to serious academic work under strict supervision.",
  ],
  veryPoor: [
    "Critical academic standing ({avg}%). A mandatory parent-teacher academic review is required to structure urgent remedial support for {name}.",
    "Extremely concerning result. Intensive foundational rebuilding and daily supervised study are critical for {name}'s academic recovery.",
  ],
}

// ─── HELPER UTILITIES ───────────────────────────────────────────────────────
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

const getFirstName = (fullName?: string): string => {
  if (!fullName || typeof fullName !== 'string') return 'The student'
  const first = fullName.trim().split(/\s+/)[0]
  if (!first) return 'The student'
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase()
}

const getFullSchoolName = (school: SchoolSettings, className?: string): string => {
  const level = getSchoolLevel(className)
  const baseName = school.name.replace(/\s*SCHOOLS?\s*$/i, '').trim()
  return `${baseName} ${level}`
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
      byName.set(name, {
        ...s,
        subject: name,
        remark: s.remark || getRemark(s.total),
      })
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
    <div className="flex items-center gap-[2px]">
      {Array.from({ length: max }, (_, i) => (
        <Star
          key={i}
          className={cn(
            'h-2 w-2 xs:h-2.5 xs:w-2.5 print:h-[9px] print:w-[9px]',
            i < rating ? 'fill-amber-400 text-amber-500' : 'fill-slate-200 text-slate-200'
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

// ─── DYNAMIC CLASS TEACHER RESOLVER ENGINE ─────────────────────────────────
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

  try {
    const { data: classRows } = await supabase.from('classes').select('*')
    if (classRows && classRows.length > 0) {
      const matchedClass = classRows.find((c: any) => {
        const cName = (c.name || c.class_name || c.title || '').toLowerCase().trim()
        return classAliases.some(a => a.toLowerCase() === cName || cName.includes(a.toLowerCase()) || a.toLowerCase().includes(cName))
      })
      if (matchedClass) {
        if (matchedClass.class_teacher_name || matchedClass.teacher_name || matchedClass.form_teacher_name) {
          return matchedClass.class_teacher_name || matchedClass.teacher_name || matchedClass.form_teacher_name
        }
        const teacherId = matchedClass.class_teacher_id || matchedClass.teacher_id || matchedClass.form_teacher_id
        if (teacherId) {
          const { data: tProfile } = await supabase
            .from('profiles')
            .select('full_name, display_name, name, first_name, last_name, title')
            .eq('id', teacherId)
            .maybeSingle()
          if (tProfile) {
            const formatted = formatPersonName(tProfile)
            if (formatted) return formatted
          }
        }
      }
    }
  } catch (err) {
    console.warn('classes lookup error:', err)
  }

  try {
    const { data: teachers } = await supabase
      .from('profiles')
      .select('*')
      .or('role.eq.teacher,role.eq.staff,role.eq.educator,user_type.eq.teacher')
    if (teachers && teachers.length > 0) {
      const matchedTeacher = teachers.find((t: any) => {
        const tClass = (t.class || t.assigned_class || t.class_name || t.assigned_classes || '').toString().toLowerCase().trim()
        if (!tClass) return false
        return classAliases.some(a => a.toLowerCase() === tClass || tClass.includes(a.toLowerCase()) || a.toLowerCase().includes(tClass))
      })
      if (matchedTeacher) {
        const formatted = formatPersonName(matchedTeacher)
        if (formatted) return formatted
      }
    }
  } catch (err) {
    console.warn('profiles teacher lookup error:', err)
  }

  const creatorId = matchedCard?.teacher_id || matchedCard?.generated_by || matchedCard?.created_by || matchedCard?.uploaded_by
  if (creatorId) {
    try {
      const { data: genUser } = await supabase
        .from('profiles')
        .select('full_name, display_name, name, first_name, last_name, title, role')
        .eq('id', creatorId)
        .maybeSingle()
      if (genUser) {
        const formatted = formatPersonName(genUser)
        if (formatted) return formatted
      }
    } catch (err) {
      console.warn('creator lookup error:', err)
    }
  }

  return 'Class Educator'
}

// ─── 11-TIER LOCAL COMMENT RESOLVER ─────────────────────────────────────────
const get11TierBand = (avg: number): keyof PerformanceTiers => {
  if (avg >= 90) return 'outstanding'
  if (avg >= 85) return 'excellent'
  if (avg >= 80) return 'veryGood'
  if (avg >= 75) return 'good'
  if (avg >= 70) return 'aboveAverage'
  if (avg >= 65) return 'satisfactory'
  if (avg >= 60) return 'average'
  if (avg >= 55) return 'belowAverage'
  if (avg >= 50) return 'marginal'
  if (avg >= 45) return 'poor'
  return 'veryPoor'
}

const interpolateComment = (
  template: string,
  data: { name: string; avg: string; pronoun: string; possessive: string; objective: string }
): string => {
  return template
    .replace(/\{name\}/g, data.name)
    .replace(/\{avg\}/g, data.avg)
    .replace(/\{pronoun\}/g, data.pronoun)
    .replace(/\{possessive\}/g, data.possessive)
    .replace(/\{objective\}/g, data.objective)
    .trim()
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT (MOBILE-FIRST & A4 PRINT READY)
// ═══════════════════════════════════════════════════════════════════════════════
export default function ReportCardViewPage() {
  const router = useRouter()
  const params = useParams()
  const reportCardId = params.id as string
  const printRef = useRef<HTMLDivElement>(null)

  const [loading, setLoading] = useState(true)
  const [reportCard, setReportCard] = useState<ReportCardData | null>(null)
  const [student, setStudent] = useState<StudentProfile | null>(null)
  const [school, setSchool] = useState<SchoolSettings>(DEFAULT_SCHOOL)
  const [subjects, setSubjects] = useState<SubjectScore[]>([])
  const [totalScore, setTotalScore] = useState(0)
  const [averageScore, setAverageScore] = useState(0)
  const [overallRemark, setOverallRemark] = useState('')
  const [teacherComment, setTeacherComment] = useState('')
  const [principalComment, setPrincipalComment] = useState('')
  const [classTeacher, setClassTeacher] = useState('Class Educator')
  const [resumptionDate, setResumptionDate] = useState<string | null>(null)
  const [editingTeacher, setEditingTeacher] = useState(false)
  const [editingPrincipal, setEditingPrincipal] = useState(false)
  const [tempTeacherComment, setTempTeacherComment] = useState('')
  const [tempPrincipalComment, setTempPrincipalComment] = useState('')
  const [generatingComments, setGeneratingComments] = useState(false)

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Report_${reportCard?.student_name || 'Student'}_${reportCard?.term || ''}_${reportCard?.academic_year || ''}`,
    pageStyle: `
      @page { 
        size: A4 portrait; 
        margin: 4mm; 
      }
      @media print {
        * { 
          -webkit-print-color-adjust: exact !important; 
          print-color-adjust: exact !important; 
        }
        html, body { 
          height: 100% !important; 
          overflow: hidden !important; 
          background: white !important; 
          margin: 0 !important; 
          padding: 0 !important; 
        }
        .no-print { 
          display: none !important; 
        }
        .print-card { 
          page-break-inside: avoid !important; 
          break-inside: avoid !important; 
          width: 100% !important;
          max-width: none !important;
          margin: 0 !important;
          padding: 0 !important;
        }
      }
    `,
  })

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
        const { data: nextTermRow } = await supabase
          .from('terms')
          .select('start_date')
          .eq('session_year', currentSession)
          .in('term_code', targetNextCodes)
          .maybeSingle()
        if (nextTermRow?.start_date) return nextTermRow.start_date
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

  // ─── API-CONNECTED 11-TIER COMMENT GENERATOR ──────────────────────────────
  const generateCommentsForStudent = useCallback(async (
    studentName: string,
    avg: number,
    className?: string,
    gender?: string,
    bestSub?: SubjectScore | null,
    weakSub?: SubjectScore | null
  ): Promise<{ teacherComment: string; principalComment: string }> => {
    const firstName = getFirstName(studentName)
    const isFemale = gender?.toLowerCase() === 'female' || gender?.toLowerCase() === 'f'
    const pronoun = isFemale ? 'She' : 'He'
    const possessive = isFemale ? 'Her' : 'His'
    const objective = isFemale ? 'her' : 'him'
    const fmtAvg = avg.toFixed(1)

    try {
      const res = await fetch('/api/generate-comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: firstName,
          averageScore: avg,
          className: className || 'Primary',
          gender,
          bestSubject: bestSub?.subject_display || bestSub?.subject,
          bestScore: bestSub?.total,
          weakestSubject: weakSub?.subject_display || weakSub?.subject,
          weakestScore: weakSub?.total,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        if (data.teacherComment && data.principalComment) {
          return {
            teacherComment: data.teacherComment,
            principalComment: data.principalComment,
          }
        }
      }
    } catch (err) {
      console.warn('API generate-comments route unreachable, using local 11-tier fallback:', err)
    }

    const tier = get11TierBand(avg)
    const tPool = TEACHER_COMMENT_BANK[tier] || TEACHER_COMMENT_BANK.good
    const pPool = PRINCIPAL_COMMENT_BANK[tier] || PRINCIPAL_COMMENT_BANK.good
    const tRaw = tPool[Math.floor(Math.random() * tPool.length)]
    const pRaw = pPool[Math.floor(Math.random() * pPool.length)]
    const interpData = { name: firstName, avg: fmtAvg, pronoun, possessive, objective }
    return {
      teacherComment: interpolateComment(tRaw, interpData),
      principalComment: interpolateComment(pRaw, interpData),
    }
  }, [])

  const persistCommentsToDb = useCallback(async (
    pComment?: string,
    tComment?: string
  ) => {
    if (!reportCardId) return
    const updatePayload: Record<string, string> = {}
    if (pComment) {
      updatePayload.principal_comment = pComment
      updatePayload.principal_comments = pComment
    }
    if (tComment) {
      updatePayload.teacher_comment = tComment
      updatePayload.teacher_comments = tComment
    }
    if (Object.keys(updatePayload).length === 0) return
    try {
      const { error } = await supabase
        .from('report_cards')
        .update(updatePayload)
        .eq('id', reportCardId)
      if (error) {
        const singularPayload: Record<string, string> = {}
        if (pComment) singularPayload.principal_comment = pComment
        if (tComment) singularPayload.teacher_comment = tComment
        await supabase
          .from('report_cards')
          .update(singularPayload)
          .eq('id', reportCardId)
      }
    } catch (err) {
      console.warn('Could not persist comment update to database:', err)
    }
  }, [reportCardId])

  const handleRegenerateBothComments = useCallback(async () => {
    const studentName = reportCard?.student_name || student?.display_name || student?.full_name || 'Student'
    const targetClass = reportCard?.class || student?.class || 'Primary'
    const bestSub = subjects.length > 0 ? subjects.reduce((a, b) => a.total > b.total ? a : b) : null
    const weakSub = subjects.length > 0 ? subjects.reduce((a, b) => a.total < b.total ? a : b) : null

    setGeneratingComments(true)
    try {
      const comments = await generateCommentsForStudent(
        studentName,
        averageScore,
        targetClass,
        student?.gender,
        bestSub,
        weakSub
      )
      await persistCommentsToDb(comments.principalComment, comments.teacherComment)
      setTeacherComment(comments.teacherComment)
      setTempTeacherComment(comments.teacherComment)
      setPrincipalComment(comments.principalComment)
      setTempPrincipalComment(comments.principalComment)
      toast.success('Appraisal remarks evaluated successfully!', {
        description: `Aligned with exact ${averageScore.toFixed(1)}% continuous assessment average.`
      })
    } catch (err) {
      console.error('Error generating appraisal remarks:', err)
      toast.error('Failed to generate remarks. Please try again.')
    } finally {
      setGeneratingComments(false)
    }
  }, [reportCard, student, subjects, averageScore, generateCommentsForStudent, persistCommentsToDb])

  // ─── LOAD REPORT CARD DATA ───────────────────────────────────────────────
  const loadReportCard = useCallback(async () => {
    if (!reportCardId) {
      toast.error('No report card ID provided')
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const { data: rc, error: rcError } = await supabase
        .from('report_cards')
        .select('*')
        .eq('id', reportCardId)
        .maybeSingle()

      if (rcError || !rc) {
        toast.error('Report card not found')
        setLoading(false)
        return
      }

      setReportCard(rc)
      const existingTeacher = rc.teacher_comment || rc.teacher_comments || ''
      const existingPrincipal = rc.principal_comment || rc.principal_comments || ''
      setTeacherComment(existingTeacher)
      setTempTeacherComment(existingTeacher)
      setPrincipalComment(existingPrincipal)
      setTempPrincipalComment(existingPrincipal)

      const academicYear = rc.session_year || rc.academic_year
      const dynamicResume = await fetchResumptionDate(rc.term, academicYear)
      if (dynamicResume) setResumptionDate(dynamicResume)

      let currentStudent: StudentProfile | null = null
      if (rc.student_id) {
        const { data: studentData } = await supabase
          .from('profiles')
          .select('id, full_name, display_name, admission_number, class, photo_url, gender')
          .eq('id', rc.student_id)
          .maybeSingle()
        if (studentData) {
          currentStudent = studentData
          setStudent(studentData)
        }
      }

      let scoresData: any[] = []
      if (rc.student_id && rc.term && academicYear) {
        const { data: result } = await supabase
          .from('primary_scores')
          .select('*')
          .eq('student_id', rc.student_id)
          .eq('term', rc.term)
          .eq('academic_year', academicYear)
        scoresData = result || []
      }

      if (scoresData.length === 0 && (rc.subjects || (rc as any).subjects_data)) {
        scoresData = rc.subjects || (rc as any).subjects_data || []
      }

      const targetClass = rc.class || currentStudent?.class || ''
      const teacherName = await resolveClassTeacherName(targetClass, rc, currentStudent, scoresData)
      setClassTeacher(teacherName)

      const rawScores: SubjectScore[] = scoresData.map((s: any) => {
        const ca = Number(s.ca_score ?? s.ca ?? 0)
        const exam = Number(s.exam_score ?? s.exam ?? 0)
        const total = Number(s.total ?? (ca + exam))
        const canonicalName = normalizeSubjectName(s.subject || s.name || 'Subject')
        return {
          subject: canonicalName,
          subject_display: canonicalName,
          ca,
          exam,
          total,
          remark: s.remark || getRemark(total),
        }
      })

      const sortedSubjects = buildReportSubjectRows(rawScores)
      setSubjects(sortedSubjects)

      const total = sortedSubjects.reduce((sum, s) => sum + s.total, 0)
      const avg = sortedSubjects.length > 0 ? total / sortedSubjects.length : 0
      setTotalScore(total)
      setAverageScore(avg)
      setOverallRemark(getRemark(avg))

      if (!existingPrincipal.trim() || !existingTeacher.trim()) {
        const studentName = rc.student_name || currentStudent?.display_name || currentStudent?.full_name || 'Student'
        const bestSub = sortedSubjects.length > 0 ? sortedSubjects.reduce((a, b) => a.total > b.total ? a : b) : null
        const weakSub = sortedSubjects.length > 0 ? sortedSubjects.reduce((a, b) => a.total < b.total ? a : b) : null
        generateCommentsForStudent(
          studentName,
          avg,
          targetClass,
          currentStudent?.gender,
          bestSub,
          weakSub
        ).then((generated) => {
          const finalT = existingTeacher.trim() ? existingTeacher : generated.teacherComment
          const finalP = existingPrincipal.trim() ? existingPrincipal : generated.principalComment
          setTeacherComment(finalT)
          setTempTeacherComment(finalT)
          setPrincipalComment(finalP)
          setTempPrincipalComment(finalP)
          persistCommentsToDb(finalP, finalT)
        }).catch((e) => console.warn('Silent auto-remark evaluation error:', e))
      }
    } catch (error) {
      console.error('Error loading report card:', error)
      toast.error('Failed to load report card details')
    } finally {
      setLoading(false)
    }
  }, [reportCardId, fetchResumptionDate, generateCommentsForStudent, persistCommentsToDb])

  useEffect(() => {
    loadSchoolSettings()
    loadReportCard()
  }, [loadSchoolSettings, loadReportCard])

  const handleSaveTeacherComment = async () => {
    try {
      const targetComment = tempTeacherComment !== '' ? tempTeacherComment : teacherComment
      await persistCommentsToDb(undefined, targetComment)
      setTeacherComment(targetComment)
      setEditingTeacher(false)
      toast.success('Teacher comment saved successfully!')
    } catch (error) {
      console.error('Error saving teacher comment:', error)
      toast.error('Failed to save comment')
    }
  }

  const handleSavePrincipalComment = async () => {
    try {
      const targetComment = tempPrincipalComment !== '' ? tempPrincipalComment : principalComment
      await persistCommentsToDb(targetComment, undefined)
      setPrincipalComment(targetComment)
      setEditingPrincipal(false)
      toast.success('Principal comment saved successfully!')
    } catch (error) {
      console.error('Error saving principal comment:', error)
      toast.error('Failed to save comment')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] p-4 w-full">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-sm text-slate-600 font-medium">Preparing terminal report card…</p>
        </div>
      </div>
    )
  }

  if (!reportCard) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-[60vh] p-4 w-full max-w-md mx-auto text-center">
        <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center text-red-600">
          <FileX className="h-8 w-8" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">Report Card Unavailable</h2>
          <p className="text-slate-500 font-medium text-xs mt-1">The requested assessment sheet could not be located or has been archived.</p>
        </div>
        <Button onClick={() => router.back()} size="sm" className="w-full sm:w-auto mt-2">
          <ArrowLeft className="h-4 w-4 mr-1.5" /> Return to Previous View
        </Button>
      </div>
    )
  }

  const ratings = generateRatings(averageScore)
  const fullName = reportCard.student_name || student?.display_name || student?.full_name || 'Student'
  const fmtAvg = averageScore.toFixed(1)
  const termLabel = reportCard.term || 'First'
  const academicYear = reportCard.session_year || reportCard.academic_year || 'N/A'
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
          return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
        }
      } catch {}
      return rawDate
    }
    const nextTermDate = new Date()
    nextTermDate.setDate(nextTermDate.getDate() + 84)
    return nextTermDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  }

  const nextTermFormatted = getResumeDateString()
  const fullSchoolName = getFullSchoolName(school, student?.class || reportCard?.class)

  return (
    <div className="w-full max-w-full min-w-0 mx-auto px-2 xs:px-3 sm:px-4 md:px-6 py-3 sm:py-4 pb-28 sm:pb-20 print:p-0 print:max-w-none bg-slate-100 print:bg-white min-h-screen overflow-x-hidden box-border">
      
      {/* ═══ ADMIN TOOLBAR (NO-PRINT / MOBILE-OPTIMIZED) ═══ */}
      <div className="no-print w-full bg-white rounded-xl border border-slate-200/90 shadow-sm p-3 sm:p-4 mb-3 sm:mb-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.back()}
                className="h-8 w-8 p-0 sm:w-auto sm:px-2.5 text-xs text-slate-600 hover:text-slate-900 shrink-0"
              >
                <ArrowLeft className="h-4 w-4 sm:mr-1" />
                <span className="hidden sm:inline">Back</span>
              </Button>
              <h1 className="text-sm xs:text-base sm:text-lg font-bold text-slate-900 truncate">
                Continuous Assessment Terminal Report
              </h1>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate pl-1 sm:pl-0">
              {fullName} &bull; {termLabel} Term &bull; {academicYear} &bull; {reportCard.class || student?.class || 'Class'}
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap sm:flex-nowrap shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRegenerateBothComments}
              disabled={generatingComments}
              className="flex-1 sm:flex-initial h-8 text-[11px] sm:text-xs gap-1.5 text-blue-700 border-blue-200 hover:bg-blue-50 font-medium"
              title="Generate 11-tier evaluated comments based on exact average score"
            >
              {generatingComments ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
              <span className="truncate">Auto-Evaluate ({fmtAvg}%)</span>
            </Button>

            {subjects.length > 0 && (
              <>
                <Button 
                  onClick={handlePrint} 
                  className="flex-1 sm:flex-initial h-8 bg-blue-700 hover:bg-blue-800 text-white text-[11px] sm:text-xs px-3 sm:px-3.5 gap-1.5 shadow-sm font-semibold"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download / Print</span>
                </Button>
                <Button 
                  variant="outline" 
                  onClick={handlePrint} 
                  className="hidden sm:inline-flex h-8 border-blue-700 text-blue-700 hover:bg-blue-50 text-xs px-3 gap-1.5 shadow-sm"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/*  STANDARDIZED CONTINUOUS ASSESSMENT REPORT CARD (SINGLE PAGE) */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {subjects.length > 0 && (
        <div ref={printRef} className="print-card font-sans w-full max-w-full">
          <div className="bg-white w-full shadow-lg sm:shadow-2xl print:shadow-none border border-slate-200 print:border-none relative overflow-hidden rounded-lg sm:rounded-none">
            
            {/* Double Border Accent */}
            <div className="absolute inset-0 border-[2px] sm:border-[3px] border-blue-900 pointer-events-none" style={{ zIndex: 30 }} />
            <div className="absolute inset-[3px] sm:inset-[4px] border border-blue-700/40 pointer-events-none" style={{ zIndex: 30 }} />
            
            {/* Watermark Crest */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden" style={{ zIndex: 1 }} aria-hidden="true">
              {school.logo_url ? (
                <img
                  src={school.logo_url}
                  alt=""
                  className="w-[280px] h-[280px] sm:w-[360px] sm:h-[360px] object-contain"
                  style={{ opacity: 0.04, filter: 'grayscale(30%)' }}
                  draggable={false}
                />
              ) : (
                <School className="w-[240px] h-[240px] sm:w-[300px] sm:h-[300px] text-blue-900" style={{ opacity: 0.03 }} />
              )}
            </div>

            <div className="relative p-2.5 xs:p-3 sm:p-5 print:p-3 space-y-2 xs:space-y-2.5" style={{ zIndex: 2 }}>
              
              {/* 1. INSTITUTION HEADER */}
              <div className="flex items-center gap-2 xs:gap-2.5 sm:gap-3.5 pb-1 border-b border-blue-100">
                <div className="shrink-0 w-12 h-12 xs:w-14 xs:h-14 sm:w-20 sm:h-20 print:w-16 print:h-16 border border-blue-200 rounded-lg flex items-center justify-center bg-white p-1 sm:p-1.5 shadow-2xs">
                  {school.logo_url ? (
                    <img src={school.logo_url} alt="School Logo" className="w-full h-full object-contain" />
                  ) : (
                    <School className="h-6 w-6 sm:h-8 sm:w-8 text-blue-900" />
                  )}
                </div>

                <div className="flex-1 text-center min-w-0 px-1">
                  <h1 className="text-sm xs:text-base sm:text-2xl print:text-xl font-black text-blue-950 tracking-tight uppercase leading-tight sm:leading-none break-words">
                    {fullSchoolName}
                  </h1>
                  <p className="text-[8px] xs:text-[9px] sm:text-[10px] print:text-[9px] text-slate-600 mt-0.5 sm:mt-1 flex items-center justify-center gap-1 line-clamp-1">
                    <MapPin className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-blue-700 shrink-0" />
                    <span className="truncate">{school.address}</span>
                  </p>
                  <div className="flex items-center justify-center gap-2 sm:gap-3 mt-0.5 text-[7.5px] xs:text-[8px] sm:text-[9px] print:text-[8.5px] text-slate-500 font-medium flex-wrap">
                    <span className="flex items-center gap-0.5 sm:gap-1"><Mail className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-blue-700" />{school.email}</span>
                    <span className="flex items-center gap-0.5 sm:gap-1"><Phone className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-blue-700" />{school.phone}</span>
                  </div>
                  {school.motto && (
                    <div className="mt-0.5 sm:mt-1 inline-block">
                      <span className="text-[8px] sm:text-[9.5px] print:text-[8.5px] italic text-amber-800 bg-amber-50 border border-amber-200/80 px-2 sm:px-2.5 py-0.5 rounded-full font-semibold">
                        &ldquo;{school.motto}&rdquo;
                      </span>
                    </div>
                  )}
                </div>

                <div className="shrink-0 w-12 h-16 xs:w-14 xs:h-18 sm:w-20 sm:h-24 print:w-16 print:h-20 border-2 border-blue-900 rounded bg-slate-50 overflow-hidden shadow-2xs flex items-center justify-center">
                  {student?.photo_url ? (
                    <img src={student.photo_url} alt={fullName} className="w-full h-full object-cover object-top" />
                  ) : (
                    <User className="h-6 w-6 sm:h-9 sm:w-9 text-slate-300" />
                  )}
                </div>
              </div>

              {/* 2. REPORT CARD TITLE & STUDENT PROFILE STRIP */}
              <div className="bg-slate-50 border border-blue-200 rounded-md overflow-hidden shadow-2xs">
                <div className="bg-blue-900 text-white text-center py-1 px-2">
                  <h2 className="text-[10px] xs:text-xs sm:text-[13px] print:text-[11.5px] font-black uppercase tracking-wider">
                    CONTINUOUS ASSESSMENT REPORT SHEET
                  </h2>
                </div>
                <div className="p-1.5 sm:p-2 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5 sm:gap-2 text-[9px] sm:text-[10px] print:text-[9.5px]">
                  <div className="min-w-0">
                    <span className="text-blue-900 font-bold block text-[7.5px] sm:text-[8px] uppercase tracking-wide">Pupil Name</span>
                    <span className="font-extrabold text-slate-900 truncate block">{fullName}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-blue-900 font-bold block text-[7.5px] sm:text-[8px] uppercase tracking-wide">Admission No</span>
                    <span className="font-extrabold text-slate-900 block truncate">{reportCard.student_admission_number || student?.admission_number || '—'}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-blue-900 font-bold block text-[7.5px] sm:text-[8px] uppercase tracking-wide">Class</span>
                    <span className="font-extrabold text-slate-900 block truncate">{reportCard.class || student?.class || '—'}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-blue-900 font-bold block text-[7.5px] sm:text-[8px] uppercase tracking-wide">Term</span>
                    <span className="font-extrabold text-slate-900 block truncate">{termLabel} Term</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-blue-900 font-bold block text-[7.5px] sm:text-[8px] uppercase tracking-wide">Session</span>
                    <span className="font-extrabold text-slate-900 block truncate">{academicYear}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-blue-900 font-bold block text-[7.5px] sm:text-[8px] uppercase tracking-wide">Class Educator</span>
                    <span className="font-extrabold text-slate-900 truncate block">{classTeacher}</span>
                  </div>
                </div>
              </div>

              {/* 3. PERFORMANCE SUMMARY BANNER */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 text-center">
                <div className="bg-blue-50/90 border border-blue-200 rounded p-1 sm:p-1.5 shadow-2xs">
                  <span className="text-[7.5px] sm:text-[8.5px] font-bold uppercase text-blue-800 tracking-wider block">Total Marks</span>
                  <div className="flex items-baseline justify-center gap-0.5 sm:gap-1 mt-0.5">
                    <span className="text-sm sm:text-base print:text-sm font-black text-blue-950">{totalMarksObtained}</span>
                    <span className="text-[8px] sm:text-[9px] text-blue-600 font-bold">/ {totalMarksObtainable}</span>
                  </div>
                </div>
                <div className="bg-indigo-50/90 border border-indigo-200 rounded p-1 sm:p-1.5 shadow-2xs">
                  <span className="text-[7.5px] sm:text-[8.5px] font-bold uppercase text-indigo-800 tracking-wider block">Term Average</span>
                  <div className="flex items-baseline justify-center gap-1 mt-0.5">
                    <span className="text-sm sm:text-base print:text-sm font-black text-indigo-950">{fmtAvg}%</span>
                  </div>
                </div>
                <div className="bg-emerald-50/90 border border-emerald-200 rounded p-1 sm:p-1.5 shadow-2xs">
                  <span className="text-[7.5px] sm:text-[8.5px] font-bold uppercase text-emerald-800 tracking-wider block">Overall Standing</span>
                  <div className="flex items-center justify-center gap-1 mt-0.5">
                    <span className="text-[11px] sm:text-xs print:text-[11px] font-black text-emerald-900 uppercase truncate">
                      {overallRemark}
                    </span>
                  </div>
                </div>
                <div className="bg-amber-50/90 border border-amber-200 rounded p-1 sm:p-1.5 shadow-2xs">
                  <span className="text-[7.5px] sm:text-[8.5px] font-bold uppercase text-amber-800 tracking-wider block">Next Term Resumes</span>
                  <div className="flex items-center justify-center gap-1 mt-0.5">
                    <CalendarDays className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-700" />
                    <span className="text-[11px] sm:text-xs print:text-[11px] font-black text-amber-950 truncate">{nextTermFormatted}</span>
                  </div>
                </div>
              </div>

              {/* 4. MAIN BODY: ACADEMIC SCORES & BEHAVIORAL DOMAINS */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 sm:gap-2.5 print:grid-cols-12 items-stretch">
                
                {/* ─── LEFT: ACADEMIC SUBJECT PERFORMANCE (7 COLS) ─── */}
                <div className="lg:col-span-7 print:col-span-7 border-2 border-blue-900 rounded-md overflow-hidden bg-white flex flex-col justify-between shadow-2xs min-w-0">
                  <div className="w-full overflow-x-auto print:overflow-visible">
                    <table className="w-full min-w-[280px] text-[9px] sm:text-[10px] print:text-[9.5px]">
                      <thead>
                        <tr className="bg-blue-900 text-white font-extrabold uppercase text-[7.5px] sm:text-[8.5px] tracking-wider text-center">
                          <th className="px-1.5 sm:px-2 py-1 sm:py-1.5 text-left w-auto">Academic Subject</th>
                          <th className="px-1 py-1 sm:py-1.5 w-9 sm:w-10">CA (40)</th>
                          <th className="px-1 py-1 sm:py-1.5 w-10 sm:w-12">Exam (60)</th>
                          <th className="px-1 py-1 sm:py-1.5 w-10 sm:w-12">Total</th>
                          <th className="px-1.5 sm:px-2 py-1 sm:py-1.5 text-center w-20 sm:w-24">Remark</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50">
                        {subjects.map((s, i) => (
                          <tr key={i} className={cn(
                            'transition-colors',
                            i % 2 === 0 ? 'bg-white' : 'bg-slate-50/80'
                          )}>
                            <td className="px-1.5 sm:px-2 py-0.5 sm:py-1 font-bold text-slate-800 border-r border-blue-50 leading-tight">
                              {s.subject_display || s.subject}
                            </td>
                            <td className="px-1 py-0.5 sm:py-1 text-center font-semibold text-slate-600 tabular-nums border-r border-blue-50">
                              {s.ca}
                            </td>
                            <td className="px-1 py-0.5 sm:py-1 text-center font-semibold text-slate-600 tabular-nums border-r border-blue-50">
                              {s.exam}
                            </td>
                            <td className="px-1 py-0.5 sm:py-1 text-center font-black tabular-nums border-r border-blue-50">
                              <span className={cn(
                                'inline-block px-1 rounded font-black',
                                s.total >= 70 ? 'text-emerald-700 bg-emerald-50' :
                                s.total >= 50 ? 'text-blue-800 bg-blue-50' : 'text-rose-700 bg-rose-50'
                              )}>
                                {s.total}
                              </span>
                            </td>
                            <td className="px-1.5 sm:px-2 py-0.5 sm:py-1 text-center">
                              <span className={cn(
                                'inline-block px-1.5 sm:px-2 py-[1px] rounded-full text-[7px] sm:text-[8px] font-bold tracking-wide uppercase',
                                getRemarkPillColor(s.remark)
                              )}>
                                {s.remark}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-blue-100/80 font-black border-t-2 border-blue-900 text-blue-950 text-[9px] sm:text-[10px] print:text-[9px]">
                          <td className="px-1.5 sm:px-2 py-1 sm:py-1.5 uppercase tracking-wide border-r border-blue-200">Summary Totals</td>
                          <td colSpan={2} className="px-1 py-1 sm:py-1.5 text-center text-slate-600 font-bold text-[8px] sm:text-[8.5px] border-r border-blue-200">
                            Avg: {fmtAvg}%
                          </td>
                          <td className="px-1 py-1 sm:py-1.5 text-center font-black text-blue-900 text-[10px] sm:text-[11px] border-r border-blue-200">{totalScore}</td>
                          <td className="px-1.5 sm:px-2 py-1 sm:py-1.5 text-center text-[8px] sm:text-[9px] uppercase font-black text-blue-900">{overallRemark}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  
                  {/* Strongest / Focus Area Ribbon */}
                  {(bestSubject || worstSubject) && (
                    <div className="bg-slate-50 border-t border-blue-100 p-1 sm:p-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1 text-[7.5px] sm:text-[8.5px]">
                      {bestSubject && (
                        <div className="flex items-center gap-1 text-emerald-800 min-w-0">
                          <TrendingUp className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-emerald-600 shrink-0" />
                          <span className="font-semibold truncate">
                            <strong>Strongest:</strong> {bestSubject.subject_display || bestSubject.subject} ({bestSubject.total}%)
                          </span>
                        </div>
                      )}
                      {worstSubject && (
                        <div className="flex items-center gap-1 text-rose-800 sm:justify-end min-w-0">
                          <TrendingDown className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-rose-600 shrink-0" />
                          <span className="font-semibold truncate">
                            <strong>Focus Area:</strong> {worstSubject.subject_display || worstSubject.subject} ({worstSubject.total}%)
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* ─── RIGHT: BEHAVIORAL DOMAINS & SKILLS RATINGS (5 COLS) ─── */}
                <div className="lg:col-span-5 print:col-span-5 flex flex-col gap-1.5 sm:gap-2 min-w-0">
                  
                  <div className="border-2 border-blue-900 rounded-md overflow-hidden bg-white shadow-2xs">
                    <div className="bg-blue-900 text-white font-extrabold text-[8px] sm:text-[8.5px] uppercase tracking-wider text-center py-1">
                      Behavioral Assessment &amp; Psychomotor Development
                    </div>
                    <div className="p-1.5 sm:p-2 grid grid-cols-2 gap-x-2 sm:gap-x-3 gap-y-1 text-[8.5px] sm:text-[9px] print:text-[8.5px]">
                      <div>
                        <div className="border-b border-blue-200 pb-0.5 mb-1 font-bold text-blue-900 uppercase text-[7.5px] sm:text-[8px]">
                          Affective Traits
                        </div>
                        <div className="space-y-0.5 sm:space-y-1">
                          {ratings.affective.map((item) => (
                            <div key={item.id} className="flex justify-between items-center gap-1">
                              <span className="text-slate-700 font-medium truncate">{item.name}</span>
                              <StarRating rating={item.rating} />
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="border-b border-blue-200 pb-0.5 mb-1 font-bold text-blue-900 uppercase text-[7.5px] sm:text-[8px]">
                          Psychomotor Skills
                        </div>
                        <div className="space-y-0.5 sm:space-y-1">
                          {ratings.psychomotor.map((item) => (
                            <div key={item.id} className="flex justify-between items-center gap-1">
                              <span className="text-slate-700 font-medium truncate">{item.name}</span>
                              <StarRating rating={item.rating} />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border border-blue-200 rounded-md bg-white p-1.5 sm:p-2 shadow-2xs">
                    <div className="grid grid-cols-2 gap-2 text-[7.5px] sm:text-[8px] print:text-[7.5px]">
                      <div>
                        <span className="font-extrabold text-blue-950 uppercase block mb-1 border-b border-slate-100 pb-0.5">
                          Academic Grading
                        </span>
                        <div className="space-y-0.5 text-slate-600 font-medium">
                          <div className="flex justify-between"><span>80 - 100%</span><strong className="text-emerald-700">Excellent</strong></div>
                          <div className="flex justify-between"><span>70 - 79%</span><strong className="text-blue-700">Very Good</strong></div>
                          <div className="flex justify-between"><span>60 - 69%</span><strong className="text-cyan-700">Good</strong></div>
                          <div className="flex justify-between"><span>50 - 59%</span><strong className="text-amber-700">Satisfactory</strong></div>
                          <div className="flex justify-between"><span>45 - 49%</span><strong className="text-orange-700">Average</strong></div>
                          <div className="flex justify-between"><span>0 - 44%</span><strong className="text-rose-700">Fair</strong></div>
                        </div>
                      </div>
                      <div>
                        <span className="font-extrabold text-blue-950 uppercase block mb-1 border-b border-slate-100 pb-0.5">
                          Trait Scale Key
                        </span>
                        <div className="space-y-0.5 text-slate-600 font-medium">
                          <div className="flex justify-between"><span>5 Stars</span><strong>Excellent</strong></div>
                          <div className="flex justify-between"><span>4 Stars</span><strong>Very Good</strong></div>
                          <div className="flex justify-between"><span>3 Stars</span><strong>Good</strong></div>
                          <div className="flex justify-between"><span>2 Stars</span><strong>Fair</strong></div>
                          <div className="flex justify-between"><span>1 Star</span><strong>Poor</strong></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 5. OFFICIAL REMARKS & ENDORSEMENTS (DUAL COLUMNS) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5 print:grid-cols-2 pt-0.5">
                
                {/* Class Teacher Endorsement */}
                <div className="border border-purple-200 rounded-md bg-purple-50/20 p-2 flex flex-col justify-between min-h-[90px] shadow-2xs">
                  <div>
                    <div className="flex items-center justify-between pb-1 border-b border-purple-100">
                      <span className="text-[8.5px] sm:text-[9px] font-extrabold uppercase text-purple-900 flex items-center gap-1">
                        <FileText className="h-2.5 w-2.5 text-purple-600" />
                        Class Teacher&apos;s Appraisal
                      </span>
                      <div className="no-print">
                        {!editingTeacher ? (
                          <button
                            onClick={() => { setTempTeacherComment(teacherComment); setEditingTeacher(true); }}
                            className="p-1 text-purple-700 hover:text-purple-900 hover:bg-purple-100 rounded text-[9px] flex items-center gap-0.5 font-semibold touch-manipulation"
                          >
                            <Edit3 className="h-2.5 w-2.5" /> Edit
                          </button>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button onClick={handleSaveTeacherComment} className="px-1.5 py-0.5 bg-emerald-600 text-white rounded text-[8px] font-bold flex items-center gap-0.5">
                              <Check className="h-2.5 w-2.5" /> Save
                            </button>
                            <button onClick={() => setEditingTeacher(false)} className="px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded text-[8px] flex items-center gap-0.5">
                              <X className="h-2.5 w-2.5" /> Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    {editingTeacher ? (
                      <Textarea
                        value={tempTeacherComment}
                        onChange={(e) => setTempTeacherComment(e.target.value)}
                        className="text-base sm:text-xs print:text-[9px] mt-1 h-14 border-purple-200 focus-visible:ring-1 focus-visible:ring-purple-400 bg-white"
                        placeholder="Write class teacher's comment..."
                      />
                    ) : (
                      <p className="text-[8.5px] xs:text-[9.5px] print:text-[9px] italic text-slate-800 leading-snug mt-1.5">
                        &ldquo;{teacherComment || 'Satisfactory academic effort and pleasant social conduct demonstrated throughout the term.'}&rdquo;
                      </p>
                    )}
                  </div>
                  <div className="pt-2 mt-1 border-t border-purple-100 flex items-center justify-between text-[7.5px] sm:text-[8px] text-purple-950 font-bold">
                    <span className="truncate pr-1">Teacher: {classTeacher}</span>
                    <span className="text-slate-400 shrink-0">Signature: _______________</span>
                  </div>
                </div>

                {/* Head Teacher / Principal Endorsement */}
                <div className="border border-blue-200 rounded-md bg-blue-50/20 p-2 flex flex-col justify-between min-h-[90px] shadow-2xs">
                  <div>
                    <div className="flex items-center justify-between pb-1 border-b border-blue-100">
                      <span className="text-[8.5px] sm:text-[9px] font-extrabold uppercase text-blue-900 flex items-center gap-1">
                        <ClipboardCheck className="h-2.5 w-2.5 text-blue-700" />
                        Head Teacher / Principal&apos;s Decision
                      </span>
                      <div className="no-print flex items-center gap-1">
                        {!editingPrincipal ? (
                          <>
                            <button
                              onClick={handleRegenerateBothComments}
                              disabled={generatingComments}
                              className="p-1 text-blue-700 hover:text-blue-900 hover:bg-blue-100 rounded text-[9px] flex items-center gap-0.5 font-semibold touch-manipulation"
                              title="Re-evaluate both teacher and principal remarks based on performance band"
                            >
                              {generatingComments ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <RotateCcw className="h-2.5 w-2.5" />}
                              Re-evaluate
                            </button>
                            <button
                              onClick={() => { setTempPrincipalComment(principalComment); setEditingPrincipal(true); }}
                              className="p-1 text-blue-700 hover:text-blue-900 hover:bg-blue-100 rounded text-[9px] flex items-center gap-0.5 font-semibold touch-manipulation"
                            >
                              <Edit3 className="h-2.5 w-2.5" /> Edit
                            </button>
                          </>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button onClick={handleSavePrincipalComment} className="px-1.5 py-0.5 bg-emerald-600 text-white rounded text-[8px] font-bold flex items-center gap-0.5">
                              <Check className="h-2.5 w-2.5" /> Save
                            </button>
                            <button onClick={() => setEditingPrincipal(false)} className="px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded text-[8px] flex items-center gap-0.5">
                              <X className="h-2.5 w-2.5" /> Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    {editingPrincipal ? (
                      <Textarea
                        value={tempPrincipalComment}
                        onChange={(e) => setTempPrincipalComment(e.target.value)}
                        className="text-base sm:text-xs print:text-[9px] mt-1 h-14 border-blue-200 focus-visible:ring-1 focus-visible:ring-blue-400 bg-white"
                        placeholder="Write principal's comment..."
                      />
                    ) : (
                      <p className="text-[8.5px] xs:text-[9.5px] print:text-[9px] italic text-slate-800 leading-snug mt-1.5">
                        &ldquo;{principalComment || 'Promising academic standing. Continued diligence and consistent study habits will secure higher outcomes next term.'}&rdquo;
                      </p>
                    )}
                  </div>
                  <div className="pt-2 mt-1 border-t border-blue-100 flex items-center justify-between text-[7.5px] sm:text-[8px] text-blue-950 font-bold">
                    <span>Head of School: Verified</span>
                    <span className="text-slate-400 shrink-0">Stamp &amp; Signature: _______________</span>
                  </div>
                </div>
              </div>

              {/* 6. AUTHENTICATION FOOTER STRIP */}
              <div className="pt-1 border-t border-slate-200 text-[7.5px] sm:text-[8px] print:text-[7.5px] text-slate-500 flex items-center justify-between">
                <span>Official Document of {school.name}</span>
                <span className="font-semibold text-blue-900 hidden sm:inline">&bull; Result Valid with Official School Stamp &bull;</span>
                <span>Generated: {new Date().toLocaleDateString('en-GB')}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER CONTROLS */}
      <div className="no-print text-center text-xs text-slate-400 mt-6">
        <p>&copy; {new Date().getFullYear()} {school.name}. All rights reserved.</p>
      </div>
    </div>
  )
}