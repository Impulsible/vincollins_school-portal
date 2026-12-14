/* eslint-disable react-hooks/set-state-in-effect */
// app/admin/report-cards/page.tsx
'use client'

import { useState, useEffect, useCallback, useMemo, memo } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'
import {
  Loader2, ArrowLeft, Search, X, Filter, RefreshCw,
  ClipboardCheck, FileText, CheckCircle2, Send, Eye,
  Users, Clock, Sparkles, AlertTriangle, Check,
  XCircle, Layers, ArrowRight, Trash2, MessageSquare,
  ChevronLeft, ChevronRight, ChevronDown, Download,
  Undo2, Wand2, GraduationCap, type LucideIcon,
} from 'lucide-react'

// ─── Types ─────────────────────────────────────────────
type ReportCardStatus = 'generated' | 'approved' | 'published' | 'rejected'
type FilterStatus = 'all' | ReportCardStatus
type SortOption = 'recent' | 'name_asc' | 'name_desc' | 'class_asc' | 'average_desc' | 'status'
type ClassLevel = 'playgroup' | 'early_years' | 'lower_primary' | 'upper_primary' | 'secondary'
type CommentTarget = 'both' | 'teacher' | 'principal'
type CommentMode = 'empty_only' | 'overwrite'

interface ReportCard {
  id: string
  student_id: string
  student_name: string
  student_vin: string
  student_admission_number: string
  className: string
  term: string
  academic_year: string
  status: ReportCardStatus
  generated_at: string
  approved_at?: string | null
  published_at?: string | null
  rejected_at?: string | null
  teacher_comments?: string | null
  principal_comments?: string | null
  approved_by?: string | null
  published_by?: string | null
  rejected_by?: string | null
  rejection_reason?: string | null
  photo_url?: string | null
  average_score?: number | null
  total_score?: number | null
  position?: string | null
  grade?: string | null
}

interface Profile { id: string; full_name: string; role?: string | null }
interface Stats { total: number; pending: number; approved: number; published: number; rejected: number }
interface ClassSummary {
  className: string; level: ClassLevel; total: number
  pending: number; approved: number; published: number; rejected: number
  students: ReportCard[]
}
interface BulkDialogState { action: 'approve' | 'publish' | 'unpublish'; ids: string[]; contextLabel: string }
interface CommentPreview {
  cardId: string; studentId: string; studentName: string; className: string
  average: number | null; teacherComment: string; principalComment: string
  teacherEdited: boolean; principalEdited: boolean
}

// ─── Constants ─────────────────────────────────────────
const TERM_OPTIONS = [
  { value: 'First', label: 'First Term' },
  { value: 'Second', label: 'Second Term' },
  { value: 'Third', label: 'Third Term' },
]

const STATUS_FILTERS: { value: FilterStatus; label: string; icon: LucideIcon }[] = [
  { value: 'all', label: 'All Status', icon: Layers },
  { value: 'generated', label: 'Pending Approval', icon: Clock },
  { value: 'approved', label: 'Approved', icon: ClipboardCheck },
  { value: 'published', label: 'Published', icon: CheckCircle2 },
  { value: 'rejected', label: 'Rejected', icon: XCircle },
]

const STATUS_CONFIG: Record<ReportCardStatus, { label: string; shortLabel: string; bg: string; text: string; border: string; dot: string; icon: LucideIcon }> = {
  generated: { label: 'Pending Approval', shortLabel: 'Pending', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500', icon: Clock },
  approved: { label: 'Approved', shortLabel: 'Approved', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500', icon: ClipboardCheck },
  published: { label: 'Published', shortLabel: 'Published', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500', icon: CheckCircle2 },
  rejected: { label: 'Rejected', shortLabel: 'Rejected', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', dot: 'bg-rose-500', icon: XCircle },
}

const REJECTION_SUGGESTIONS = ['Missing scores', 'Incorrect grades', 'Incomplete comments', 'Wrong student data', 'Needs teacher review', 'Attendance not updated']

// ─── Comment Banks ─────────────────────────────────────
const TEACHER_COMMENT_BANK: Record<ClassLevel, string[]> = {
  playgroup: [
    "{name} is settling in wonderfully and shows joy in classroom activities",
    "{name} interacts warmly with peers and shares toys with gentle reminders",
    "{name} is developing confidence in group play and circle time",
    "{name} enjoys rhymes, songs and story time with growing attention",
    "{name} is making steady progress in fine motor activities like scribbling and stacking",
    "{name} shows curiosity during discovery play and explores materials happily",
    "{name} follows simple routines and instructions with increasing independence",
    "{name} communicates needs clearly and is expanding vocabulary daily",
    "{name} shows kindness to friends and is learning to take turns",
    "{name} participates actively in outdoor play and shows good energy",
    "{name} is becoming more independent in eating, tidying and self-care",
    "{name} responds positively to praise and is eager to try new tasks",
    "{name} shows a cheerful disposition and brightens the classroom",
    "{name} is improving in sitting, listening and participating in group activities",
    "{name} demonstrates growing creativity in art, music and imaginative play",
    "{name} is developing early language skills through songs and conversations",
    "{name} shows good progress in gross motor skills like running, jumping and balancing",
    "{name} is learning classroom rules and adapts well to daily routines",
    "{name} enjoys hands-on activities and shows good concentration for age",
    "{name} is a happy learner who is thriving in a nurturing environment",
    "{name} shows affection for teachers and feels secure in school",
    "{name} is beginning to recognise colours, shapes and sounds with excitement",
    "{name} demonstrates patience and persistence during play-based learning",
    "{name} is making friends easily and plays cooperatively",
    "{name} shows steady growth in speech, listening and social confidence",
  ],
  early_years: [
    "{name} shows growing confidence in letter sounds and early phonics",
    "{name} is making excellent progress in number recognition and counting",
    "{name} writes with improving pencil control and formation",
    "{name} reads simple words with increasing fluency and enthusiasm",
    "{name} participates eagerly in class discussions and group activities",
    "{name} shows curiosity and asks thoughtful questions during lessons",
    "{name} works neatly and takes pride in completing tasks",
    "{name} demonstrates good listening skills and follows instructions well",
    "{name} is developing strong early maths skills through hands-on activities",
    "{name} shows kindness, shares well and plays cooperatively with peers",
    "{name} is becoming an independent learner who tries tasks before asking for help",
    "{name} shows creativity in drawing, colouring and storytelling",
    "{name} speaks clearly and expresses ideas with growing confidence",
    "{name} shows steady improvement in concentration and task completion",
    "{name} enjoys learning centres and stays engaged in activities",
    "{name} demonstrates good manners and respects classroom routines",
    "{name} is building a solid foundation in literacy and numeracy",
    "{name} shows persistence when tasks are challenging and does not give up easily",
    "{name} responds well to guidance and applies corrections positively",
    "{name} shows a love for books and enjoys reading time",
    "{name} counts, sorts and matches with developing accuracy",
    "{name} is polite, cheerful and a joy to teach",
    "{name} shows responsibility in caring for materials and tidying up",
    "{name} is making commendable progress across all early learning goals",
    "{name} blends sounds and attempts to write simple sentences independently",
  ],
  lower_primary: [
    "{name} works diligently and shows genuine interest in learning",
    "{name} reads with growing fluency and comprehension",
    "{name} shows strong understanding of number concepts and problem-solving",
    "{name} writes legibly with improving grammar and spelling",
    "{name} participates actively and contributes meaningfully in class",
    "{name} is focused, well-behaved and completes work on time",
    "{name} demonstrates good recall and applies learning to new tasks",
    "{name} shows steady improvement in all core subjects",
    "{name} is a curious learner who enjoys asking questions",
    "{name} shows responsibility and takes pride in neat presentation",
    "{name} cooperates well with peers during group work",
    "{name} follows instructions carefully and works independently",
    "{name} shows growing confidence in mental maths and calculations",
    "{name} expresses ideas clearly in both oral and written work",
    "{name} is respectful, attentive and eager to learn",
    "{name} shows commendable effort and a positive attitude to school",
    "{name} handles homework responsibly and meets deadlines",
    "{name} demonstrates good critical thinking for this level",
    "{name} is making consistent progress and reaching learning targets",
    "{name} shows leadership potential and helps classmates willingly",
    "{name} maintains focus during lessons and avoids distractions",
    "{name} shows improvement in spelling, vocabulary and sentence construction",
    "{name} is enthusiastic about science and discovery activities",
    "{name} balances academics and social skills admirably",
    "{name} approaches challenges with determination and optimism",
  ],
  upper_primary: [
    "{name} demonstrates excellent analytical skills and a strong work ethic",
    "{name} produces well-organised written work with rich vocabulary",
    "{name} shows mastery of mathematical concepts and logical reasoning",
    "{name} reads widely and comprehends complex texts with ease",
    "{name} is a self-motivated learner who strives for excellence",
    "{name} contributes insightfully to class discussions",
    "{name} manages time effectively and submits quality work consistently",
    "{name} shows leadership, integrity and respect for others",
    "{name} applies knowledge creatively across subjects",
    "{name} demonstrates persistence and resilience in challenging tasks",
    "{name} shows commendable progress and academic maturity",
    "{name} is detail-oriented and takes pride in accuracy",
    "{name} collaborates effectively and supports peers in group tasks",
    "{name} shows strong comprehension and retention of key concepts",
    "{name} is disciplined, focused and goal-driven",
    "{name} exhibits curiosity and a passion for discovery",
    "{name} communicates confidently in presentations and debates",
    "{name} shows balanced performance across all subjects",
    "{name} takes initiative and goes beyond basic requirements",
    "{name} demonstrates responsible behaviour and positive influence on classmates",
    "{name} shows growth in critical thinking and independent reasoning",
    "{name} is consistent, reliable and hardworking",
    "{name} embraces feedback and uses it to improve performance",
    "{name} shows readiness for higher academic challenges",
    "{name} maintains high standards in both academics and conduct",
  ],
  secondary: [
    "{name} demonstrates intellectual maturity and academic discipline",
    "{name} analyses concepts deeply and articulates ideas with clarity",
    "{name} shows exceptional problem-solving and critical thinking skills",
    "{name} is focused, self-driven and committed to excellence",
    "{name} produces thorough, well-researched assignments",
    "{name} participates confidently and leads constructively in discussions",
    "{name} manages academic demands with commendable organisation",
    "{name} shows consistency, integrity and a strong sense of responsibility",
    "{name} applies theoretical knowledge to practical situations effectively",
    "{name} demonstrates leadership and positive peer influence",
    "{name} shows significant growth in independent study habits",
    "{name} communicates with precision in both written and oral tasks",
    "{name} embraces challenges and pursues improvement relentlessly",
    "{name} maintains exemplary conduct alongside strong academics",
    "{name} shows depth of understanding across core subjects",
    "{name} is inquisitive, reflective and academically curious",
    "{name} collaborates maturely and respects diverse viewpoints",
    "{name} shows readiness for external examinations and future studies",
    "{name} balances academics with co-curricular commitments admirably",
    "{name} demonstrates resilience and a growth mindset",
    "{name} is punctual, diligent and highly motivated",
    "{name} shows originality of thought and creative expression",
    "{name} takes ownership of learning and sets high personal standards",
    "{name} exhibits professionalism in presentation and time management",
    "{name} is a role model whose dedication inspires others",
  ],
}

const PRINCIPAL_COMMENT_BANK: Record<ClassLevel, string[]> = {
  playgroup: [
    "{name} is thriving in our nurturing early years environment",
    "We are delighted with {name}'s happy adjustment to school life",
    "{name} shows lovely social growth and we encourage continued play-based learning at home",
    "A cheerful learner and we look forward to {name}'s continued blossoming",
    "{name} is making a smooth transition and we encourage curiosity and rest",
    "We commend {name}'s steady developmental milestones this term",
    "{name} is well-settled and responding beautifully to routines",
    "Keep nurturing {name}'s love for songs, stories and play",
    "{name} shows great promise and regular attendance will boost confidence further",
    "We appreciate your support in {name}'s early learning journey",
    "{name} is a delightful child with a bright start to schooling",
    "Continue to encourage {name}'s independence and language at home",
    "{name} has had a wonderful term of growth and discovery",
    "We celebrate {name}'s social warmth and playful spirit",
    "{name} is progressing well and we anticipate even greater strides next term",
    "A joyful beginning as {name} is in safe and caring hands",
    "{name} adapts well and we recommend plenty of sleep and reading together",
    "We are proud of {name}'s gentle manners and growing confidence",
    "{name} enjoys school and sustained encouragement will yield more growth",
    "Excellent foundation laid as {name} is ready for the next step",
  ],
  early_years: [
    "{name} has laid a solid foundation for future learning",
    "Commendable progress and we encourage daily reading and number play at home",
    "{name} is a focused young learner with great potential",
    "We are pleased with {name}'s literacy and numeracy growth",
    "Keep supporting {name}'s homework routine and early bedtime",
    "{name} shows good character alongside academic improvement",
    "A promising term and {name} should keep practising phonics and writing",
    "We celebrate {name}'s hard work and positive attitude",
    "{name} is well-prepared for the next class with continued support",
    "Excellent effort and consistency at home will strengthen gains",
    "{name} demonstrates readiness for more challenging tasks",
    "We commend {name}'s neatness, politeness and diligence",
    "{name} has shown admirable growth in confidence and skills",
    "Keep motivating {name} to read widely and speak boldly",
    "{name} is on the right track and we expect greater achievements",
    "A well-rounded performance and the momentum should be maintained",
    "{name} benefits from a supportive home-school partnership",
    "We look forward to {name}'s continued excellence",
    "{name} has made us proud this term",
    "Promoted in good standing and should keep aiming higher",
  ],
  lower_primary: [
    "{name} has worked hard and earned a commendable result",
    "Good performance and we encourage {name} to read more widely",
    "{name} shows diligence and sustained effort will bring greater success",
    "We are pleased with {name}'s conduct and academic focus",
    "Keep guiding {name} in time management and revision habits",
    "{name} is a responsible pupil with bright prospects",
    "A solid term and {name} should aim for greater consistency",
    "We appreciate {name}'s positive behaviour and teamwork",
    "{name} shows steady growth and home study should be supported",
    "Excellent attitude and {name} is encouraged to maintain this standard",
    "{name} has potential for outstanding achievement with more practice",
    "Commendable result and we look forward to higher attainment",
    "{name} is respectful, focused and progressing well",
    "Continue to monitor {name}'s homework and reading",
    "{name} is valued for good conduct and effort",
    "Well done as greater heights are within reach",
    "{name} shows promise and perseverance will pay off",
    "We commend {name}'s improvement across subjects",
    "{name} is promoted on merit and should keep striving",
    "Keep encouraging {name}'s curiosity and discipline",
  ],
  upper_primary: [
    "{name} has demonstrated academic excellence and good leadership",
    "Outstanding diligence as {name} is a pride to the school",
    "{name} shows maturity and readiness for higher challenges",
    "We commend {name}'s consistency and exemplary conduct",
    "Keep challenging {name} with advanced reading and problem-solving",
    "{name} is focused and goal-oriented and should maintain this path",
    "Excellent performance and we expect continued distinction",
    "{name} balances academics and character admirably",
    "A role model to peers and should keep soaring higher",
    "{name} shows strong preparation for secondary transition",
    "Commendable results and sustained hard work will yield more",
    "We are proud of {name}'s resilience and achievements",
    "{name} exhibits integrity alongside intellectual growth",
    "Keep supporting {name}'s ambitions and study discipline",
    "{name} has earned promotion with distinction",
    "Well-rounded excellence and high standards should be maintained",
    "{name} is encouraged to mentor others and lead by example",
    "Superb effort and the future looks bright",
    "{name} maintains a commendable academic record",
    "Continue to aim for the top as success awaits",
  ],
  secondary: [
    "{name} exemplifies diligence, discipline and distinction",
    "Commendable academic standing and focus should be maintained towards external exams",
    "{name} shows intellectual depth and commendable conduct",
    "We are proud of {name}'s maturity and achievements",
    "Keep sustaining {name}'s study ethics and career focus",
    "{name} is a worthy ambassador of the school",
    "Excellent disposition and greater laurels await with consistency",
    "{name} demonstrates leadership and academic seriousness",
    "A distinguished performance and the bar should be raised further",
    "{name} is well-positioned for future academic pursuits",
    "We commend {name}'s resilience and commitment to excellence",
    "Maintain this trajectory as success is assured",
    "{name} shows commendable character and scholarship",
    "Keep guiding {name} towards purposeful goals",
    "{name} has our confidence for higher responsibilities",
    "Outstanding conduct paired with strong academics",
    "{name} is encouraged to sustain this admirable standard",
    "We celebrate {name}'s all-round development",
    "{name} remains an asset to the school community",
    "Excellent and the pursuit of distinction should continue",
  ],
}

const ACADEMIC_PREFIXES: Record<'excellent' | 'very_good' | 'good' | 'average' | 'needs_improvement', string[]> = {
  excellent: ["An outstanding term's work.", "Exceptional performance across board.", "A truly distinguished result.", "First-class effort and achievement.", "Superb mastery of all subjects."],
  very_good: ["A very good performance.", "Commendable achievement this term.", "Very impressive effort and results.", "Strong performance with clear understanding.", "Excellent progress maintained."],
  good: ["A good performance overall.", "Solid effort with pleasing results.", "Good progress with room to soar higher.", "Steady achievement this term.", "Promising work well done."],
  average: ["A fair performance with potential for more.", "Satisfactory effort and greater focus will help.", "Average performance and consistency will improve results.", "Fair work and more revision is encouraged.", "Modest progress and can do better with diligence."],
  needs_improvement: ["Needs greater effort and focus.", "Below potential and serious improvement is needed.", "Requires more dedication to studies.", "Must work harder to meet expectations.", "Needs consistent support and supervision."],
}
const DEV_EXCELLENT = ["A delightful term of growth.", "Wonderful developmental progress.", "Thriving beautifully this term.", "A joyful and fruitful term.", "Lovely progress across milestones."]
const DEV_GOOD = ["Steady growth observed.", "Good developmental strides.", "Pleasing progress this term.", "Growing confidently each week.", "Positive adjustment and learning."]
const DEV_EMERGING = ["Settling in gradually.", "Showing early signs of progress.", "Beginning to blossom steadily.", "Making gentle strides forward.", "Warming up nicely to school life."]
const ACADEMIC_CLOSERS = ["Keep it up!", "Well done!", "Keep soaring higher!", "Continue the excellent work!", "We are proud of you!", "Maintain this momentum!", "Greater heights ahead!", "Keep striving for the best!"]
const EARLY_CLOSERS = ["Keep shining, little star!", "We are proud of you!", "Keep growing beautifully!", "Well done, champ!", "Keep smiling and learning!", "We love your spirit!", "Keep exploring and playing!", "Bigger strides await!"]
const UNIQUE_TRAITS = ["cheerful","bright","curious","kind","diligent","creative","gentle","confident","playful","thoughtful","polite","energetic","imaginative","patient","neat","focused","friendly","honest","brave","joyful","calm","smart","lively","warm","careful","eager","humble","neat","resilient","articulate","observant","helpful","responsible","punctual","respectful","persistent","optimistic","sincere","tolerant","witty","disciplined","generous","attentive","cooperative","courageous","dependable","enthusiastic","flexible","grateful","hardworking","independent","innovative","loyal","mature","motivated","orderly","positive","proactive","reflective","studious"]

// ─── Safe extract helpers ──────────────────────────────────
function toRecord(v: unknown): Record<string, unknown> {
  return typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {}
}
function pickString(obj: Record<string, unknown>, keys: string[], fallback = ''): string {
  for (const k of keys) { const v = obj[k]; if (typeof v === 'string' && v.trim() !== '') return v.trim() }
  return fallback
}
function pickNullableString(obj: Record<string, unknown>, keys: string[]): string | null {
  for (const k of keys) { const v = obj[k]; if (typeof v === 'string' && v.trim() !== '') return v.trim() }
  return null
}
function pickNumber(obj: Record<string, unknown>, keys: string[]): number | null {
  for (const k of keys) {
    const v = obj[k]
    if (typeof v === 'number' && Number.isFinite(v)) return v
    if (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v))) return Number(v)
  }
  return null
}
function pickStatus(v: unknown): ReportCardStatus {
  return v === 'approved' || v === 'published' || v === 'rejected' ? v : 'generated'
}
function mapReportCard(row: unknown): ReportCard | null {
  const rec = toRecord(row)
  const id = pickString(rec, ['id'])
  if (!id) return null
  let studentRec: Record<string, unknown> = {}
  const raw = rec['student']
  if (Array.isArray(raw) && raw.length > 0) studentRec = toRecord(raw[0])
  else if (typeof raw === 'object' && raw !== null) studentRec = toRecord(raw)
  const student_name = pickString(studentRec, ['display_name', 'full_name'], pickString(rec, ['student_name', 'full_name'], 'Student'))
  const posRaw: unknown = rec['position'] ?? rec['class_position'] ?? rec['rank']
  let position: string | null = null
  if (typeof posRaw === 'number' && Number.isFinite(posRaw)) position = String(posRaw)
  else if (typeof posRaw === 'string' && posRaw.trim()) position = posRaw.trim()
  return {
    id,
    student_id: pickString(rec, ['student_id'], pickString(studentRec, ['id'])),
    student_name,
    student_vin: pickString(studentRec, ['vin_id'], pickString(rec, ['student_vin', 'vin_id'], 'N/A')),
    student_admission_number: pickString(studentRec, ['admission_number'], pickString(rec, ['student_admission_number', 'admission_number'], 'N/A')),
    className: pickString(rec, ['class', 'class_name', 'current_class'], 'Unassigned'),
    term: pickString(rec, ['term'], 'N/A'),
    academic_year: pickString(rec, ['academic_year', 'session_year', 'session'], 'N/A'),
    status: pickStatus(rec['status']),
    generated_at: pickString(rec, ['generated_at', 'created_at'], new Date().toISOString()),
    approved_at: pickNullableString(rec, ['approved_at']),
    published_at: pickNullableString(rec, ['published_at']),
    rejected_at: pickNullableString(rec, ['rejected_at']),
    teacher_comments: pickNullableString(rec, ['teacher_comments', 'teacher_comment', 'class_teacher_remarks', 'teacher_remark', 'class_teacher_comment']),
    principal_comments: pickNullableString(rec, ['principal_comments', 'principal_comment', 'principal_remarks', 'head_teacher_comment']),
    approved_by: pickNullableString(rec, ['approved_by']),
    published_by: pickNullableString(rec, ['published_by']),
    rejected_by: pickNullableString(rec, ['rejected_by']),
    rejection_reason: pickNullableString(rec, ['rejection_reason', 'reject_reason']),
    photo_url: pickNullableString(studentRec, ['photo_url']) ?? pickNullableString(rec, ['photo_url']),
    average_score: pickNumber(rec, ['average_score', 'average', 'overall_average', 'percentage', 'avg']),
    total_score: pickNumber(rec, ['total_score', 'total']),
    position,
    grade: pickNullableString(rec, ['grade', 'overall_grade']),
  }
}

// ─── Class helpers ────────────────────────────────────────
function parseClassOrder(className: string): { levelOrder: number; number: number } {
  const lower = (className || '').toLowerCase()
  const m = lower.match(/(\d+)/)
  const num = m ? parseInt(m[1], 10) : 999
  if (/(play|creche|toddler|pre[\s-]?kg|pg[\s-]?[a-c]?)/.test(lower)) return { levelOrder: 0, number: num }
  if (/(nursery|kg|kinder|reception|montessori)/.test(lower)) return { levelOrder: 10, number: num }
  if (/(jss|jhs|js\s?[123])/.test(lower)) return { levelOrder: 30, number: num }
  if (/(sss|ss\s?[123]|senior)/.test(lower)) return { levelOrder: 40, number: num }
  if (/(basic|pry|primary|grade|std|class)/.test(lower)) {
    if (num >= 7 && num <= 9) return { levelOrder: 30, number: num }
    if (num >= 10) return { levelOrder: 40, number: num }
    return { levelOrder: 20, number: num }
  }
  return { levelOrder: 100, number: num }
}
function classSortComparator(a: string, b: string): number {
  const pa = parseClassOrder(a); const pb = parseClassOrder(b)
  if (pa.levelOrder !== pb.levelOrder) return pa.levelOrder - pb.levelOrder
  if (pa.number !== pb.number) return pa.number - pb.number
  return a.localeCompare(b)
}
function detectClassLevel(className: string): ClassLevel {
  const lower = (className || '').toLowerCase()
  if (/(play|creche|toddler|pre[\s-]?kg|pg\s)/.test(lower)) return 'playgroup'
  if (/(nursery|kg|kinder|reception|montessori)/.test(lower)) return 'early_years'
  if (/(jss|jhs|sss|ss\s?[123]|secondary|college|senior)/.test(lower)) return 'secondary'
  if (/(basic|pry|primary|grade|std|class|lower|upper)/.test(lower)) {
    const m = lower.match(/(\d+)/)
    if (m) { const n = parseInt(m[1], 10); if (n >= 1 && n <= 3) return 'lower_primary'; if (n >= 4 && n <= 6) return 'upper_primary'; if (n >= 7) return 'secondary' }
    if (lower.includes('upper')) return 'upper_primary'
    return 'lower_primary'
  }
  return 'upper_primary'
}
function getClassLevelLabel(level: ClassLevel): string {
  switch (level) {
    case 'playgroup': return 'Playgroup'
    case 'early_years': return 'Early Years'
    case 'lower_primary': return 'Lower Primary'
    case 'upper_primary': return 'Upper Primary'
    case 'secondary': return 'Secondary'
  }
}
function getLevelBadgeClass(level: ClassLevel): string {
  switch (level) {
    case 'playgroup': return 'bg-pink-50 text-pink-700 border-pink-200'
    case 'early_years': return 'bg-amber-50 text-amber-700 border-amber-200'
    case 'lower_primary': return 'bg-sky-50 text-sky-700 border-sky-200'
    case 'upper_primary': return 'bg-indigo-50 text-indigo-700 border-indigo-200'
    case 'secondary': return 'bg-violet-50 text-violet-700 border-violet-200'
  }
}
async function enrichClassList(cardClasses: string[]): Promise<string[]> {
  const set = new Set<string>()
  for (const c of cardClasses) { const t = (c || '').trim(); if (t) set.add(t) }
  try {
    const res = await supabase.from('classes').select('name').limit(500)
    for (const r of ((res.data ?? []) as unknown[])) { const n = pickString(toRecord(r), ['name', 'class_name', 'title']); if (n) set.add(n) }
  } catch { /* table may not exist */ }
  for (const col of ['class', 'current_class', 'class_name', 'present_class']) {
    try {
      const { data, error } = await supabase.from('profiles').select(col).limit(5000)
      if (error || !data) continue
      let added = 0
      for (const r of (data as unknown[])) { const v = toRecord(r)[col]; if (typeof v === 'string' && v.trim()) { set.add(v.trim()); added++ } }
      if (added > 0) break
    } catch { continue }
  }
  const list = [...set].filter(Boolean)
  list.sort(classSortComparator)
  return list.length > 0 ? list : [...new Set(cardClasses)].sort(classSortComparator)
}

// ─── Display helpers ─────────────────────────────────────
function getInitials(name?: string | null): string {
  if (!name || typeof name !== 'string' || !name.trim()) return '?'
  const parts = name.trim().split(/\s+/)
  return parts.length >= 2 ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase() : parts[0][0].toUpperCase()
}
function getAvatarGradient(name?: string | null): string {
  const g = ['from-rose-500 to-pink-600','from-blue-500 to-indigo-600','from-emerald-500 to-teal-600','from-amber-500 to-orange-600','from-violet-500 to-purple-600','from-cyan-500 to-blue-600','from-fuchsia-500 to-pink-600']
  const safe = name && typeof name === 'string' && name.trim() ? name : 'Student'
  return g[safe.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % g.length]
}
function getFirstName(fullName: string): string { return (fullName || '').trim().split(/\s+/)[0] || 'The pupil' }
function formatDate(d?: string | null): string | null {
  if (!d) return null
  return new Date(d).toLocaleDateString('en-NG', { month: 'short', day: 'numeric', year: 'numeric' })
}
function formatRelativeTime(d?: string | null): string | null {
  if (!d) return null
  const diff = Date.now() - new Date(d).getTime()
  const mins = Math.floor(diff / 60000); const hrs = Math.floor(mins / 60); const days = Math.floor(hrs / 24)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  if (hrs < 24) return `${hrs}h ago`
  if (days < 7) return `${days}d ago`
  return formatDate(d)
}
function getAverageColor(avg?: number | null): string {
  if (avg == null) return 'bg-slate-100 text-slate-600 border-slate-200'
  if (avg >= 90) return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (avg >= 80) return 'bg-blue-50 text-blue-700 border-blue-200'
  if (avg >= 70) return 'bg-amber-50 text-amber-700 border-amber-200'
  if (avg >= 60) return 'bg-orange-50 text-orange-700 border-orange-200'
  return 'bg-rose-50 text-rose-700 border-rose-200'
}

// ─── Random helpers ──────────────────────────────────────
function randomInt(max: number): number {
  if (max <= 0) return 0
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % max
    }
  } catch { /* fallback */ }
  return Math.floor(Math.random() * max)
}
function shuffleArray<T>(input: T[]): T[] {
  const a = [...input]
  for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t }
  return a
}
function pickRandom<T>(arr: T[]): T { return arr[randomInt(arr.length)] }
function findDuplicates(values: string[]): string[] {
  const seen = new Set<string>(); const dupes = new Set<string>()
  for (const v of values) { const t = v.trim(); if (!t) continue; if (seen.has(t)) dupes.add(t); else seen.add(t) }
  return [...dupes]
}
function getPrefixesForStudent(avg: number | null | undefined, level: ClassLevel): string[] {
  const early = level === 'playgroup' || level === 'early_years'
  if (early) {
    if (avg == null) return [...DEV_EXCELLENT, ...DEV_GOOD, ...DEV_EMERGING]
    if (avg >= 85) return DEV_EXCELLENT
    if (avg >= 70) return DEV_GOOD
    return DEV_EMERGING
  }
  if (avg == null) return [...ACADEMIC_PREFIXES.very_good, ...ACADEMIC_PREFIXES.good]
  if (avg >= 90) return ACADEMIC_PREFIXES.excellent
  if (avg >= 80) return ACADEMIC_PREFIXES.very_good
  if (avg >= 70) return ACADEMIC_PREFIXES.good
  if (avg >= 60) return ACADEMIC_PREFIXES.average
  return ACADEMIC_PREFIXES.needs_improvement
}
function getClosersForLevel(level: ClassLevel): string[] {
  return level === 'playgroup' || level === 'early_years' ? EARLY_CLOSERS : ACADEMIC_CLOSERS
}
function withPeriod(s: string): string { const t = s.trim(); return /[.!?]$/.test(t) ? t : `${t}.` }
function buildUniqueComment(baseTemplate: string, firstName: string, prefixes: string[], closers: string[], used: Set<string>): string {
  for (let attempt = 0; attempt < 90; attempt++) {
    const prefix = pickRandom(prefixes)
    const closer = pickRandom(closers)
    const base = withPeriod(baseTemplate.replaceAll('{name}', firstName))
    const pattern = randomInt(3)
    let candidate = pattern === 0 ? `${prefix} ${base} ${closer}` : pattern === 1 ? `${base} ${closer}` : `${prefix} ${base}`
    candidate = candidate.replace(/\s+/g, ' ').trim()
    if (!used.has(candidate)) { used.add(candidate); return candidate }
  }
  for (const trait of shuffleArray(UNIQUE_TRAITS)) {
    const base = withPeriod(baseTemplate.replaceAll('{name}', firstName))
    const candidate = `${base} Your ${trait} spirit is commendable.`
    if (!used.has(candidate)) { used.add(candidate); return candidate }
  }
  const fallback = `${withPeriod(baseTemplate.replaceAll('{name}', firstName))} Unique remark ${used.size + 1}.`
  used.add(fallback)
  return fallback
}

// ─── Persistence ──────────────────────────────────────────
async function bulkUpdateWithFallback(ids: string[], full: Record<string, unknown>, minimal: Record<string, unknown>): Promise<void> {
  if (ids.length === 0) return
  const { error } = await supabase.from('report_cards').update(full as unknown as { status: string }).in('id', ids)
  if (!error) return
  const { error: e2 } = await supabase.from('report_cards').update(minimal as unknown as { status: string }).in('id', ids)
  if (!e2) return
  let failures = 0
  for (const id of ids) {
    const { error: a } = await supabase.from('report_cards').update(full as unknown as { status: string }).eq('id', id)
    if (!a) continue
    const { error: b } = await supabase.from('report_cards').update(minimal as unknown as { status: string }).eq('id', id)
    if (b) failures++
  }
  if (failures > 0) throw new Error(`${failures} update(s) failed`)
}
async function persistStatusUpdate(ids: string[], action: 'approve' | 'publish' | 'unpublish', actorId: string | null, ts: string): Promise<void> {
  if (action === 'approve') await bulkUpdateWithFallback(ids, { status: 'approved', approved_at: ts, approved_by: actorId }, { status: 'approved' })
  else if (action === 'publish') await bulkUpdateWithFallback(ids, { status: 'published', published_at: ts, published_by: actorId }, { status: 'published' })
  else await bulkUpdateWithFallback(ids, { status: 'approved', published_at: null, published_by: null }, { status: 'approved' })
}
async function logAudit(action: string, cardIds: string[], actorId?: string | null, meta?: Record<string, unknown>): Promise<void> {
  try {
    await supabase.from('activity_logs').insert({ action: `report_card_${action}`, entity_ids: cardIds, created_by: actorId ?? null, details: meta ?? {}, created_at: new Date().toISOString() })
  } catch { /* best-effort */ }
}
function downloadCSV(filename: string, rows: string[][]): void {
  const csv = rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = filename
  document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url)
}

// ─── Skeleton ────────────────────────────────────────────
function LoadingSkeleton() {
  return (
    <div className="space-y-3 animate-pulse px-3 sm:px-4 lg:px-6 py-4">
      <div className="h-16 bg-white rounded-2xl border border-slate-200" />
      <div className="grid grid-cols-2 gap-2">
        {[0,1,2,3].map(i => <div key={i} className="h-24 bg-white rounded-xl border border-slate-200" />)}
      </div>
      <div className="h-20 bg-white rounded-xl border border-slate-200" />
      {[0,1,2].map(i => (
        <div key={i} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-slate-200" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-32 bg-slate-200 rounded" />
              <div className="h-2.5 w-24 bg-slate-100 rounded" />
            </div>
            <div className="h-6 w-16 bg-slate-200 rounded-full" />
          </div>
          <div className="h-2.5 w-40 bg-slate-100 rounded" />
        </div>
      ))}
    </div>
  )
}

function EmptyState({ title, description, actionLabel, onAction }: { title: string; description: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm py-16 text-center px-4 mx-3 sm:mx-0">
      <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4"><ClipboardCheck className="h-8 w-8 text-slate-400" /></div>
      <h3 className="text-base font-black text-slate-800 mb-1">{title}</h3>
      <p className="text-sm text-slate-500 max-w-sm mx-auto">{description}</p>
      {actionLabel && onAction && <Button onClick={onAction} className="mt-4 h-10 text-xs font-bold gap-1.5 rounded-xl"><FileText className="h-4 w-4" />{actionLabel}</Button>}
    </div>
  )
}

const StatCard = memo(function StatCard({ label, value, icon: Icon, tone, subtitle, active, onClick }: {
  label: string; value: string | number; icon: LucideIcon; tone: 'slate' | 'amber' | 'blue' | 'emerald' | 'rose'; subtitle?: string; active?: boolean; onClick?: () => void
}) {
  const tones = {
    slate: { bg: 'bg-slate-50', icon: 'text-slate-600', accent: 'bg-slate-500' },
    amber: { bg: 'bg-amber-50', icon: 'text-amber-600', accent: 'bg-amber-500' },
    blue: { bg: 'bg-blue-50', icon: 'text-blue-600', accent: 'bg-blue-500' },
    emerald: { bg: 'bg-emerald-50', icon: 'text-emerald-600', accent: 'bg-emerald-500' },
    rose: { bg: 'bg-rose-50', icon: 'text-rose-600', accent: 'bg-rose-500' },
  }
  const t = tones[tone]
  return (
    <button
      onClick={onClick}
      className={cn(
        'relative overflow-hidden bg-white rounded-xl border shadow-sm hover:shadow-md transition-all active:scale-[0.98] group text-left w-full min-h-[88px]',
        active ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200/60 hover:border-slate-300'
      )}
    >
      <div className={cn('absolute top-0 left-0 right-0 h-0.5', t.accent)} />
      <div className="p-3">
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-tight truncate">{label}</p>
          <div className={cn('shrink-0 h-6 w-6 rounded-lg flex items-center justify-center', t.bg)}><Icon className={cn('h-3 w-3', t.icon)} /></div>
        </div>
        <p className="text-xl sm:text-2xl font-black text-slate-900 leading-none tracking-tight tabular-nums">{value}</p>
        {subtitle && <p className="text-[9px] text-slate-500 font-semibold mt-1 truncate">{subtitle}</p>}
      </div>
    </button>
  )
})

// ─── MOBILE-FIRST REPORT CARD ROW ──────────────────────────
const ReportCardRow = memo(function ReportCardRow({
  card, index, selected, isProcessing, onToggleSelect, onApprove, onReject, onPublish, onUnpublish, onView, onDelete, onGenerateSingle,
}: {
  card: ReportCard; index: number; selected: boolean; isProcessing: boolean
  onToggleSelect: (id: string) => void; onApprove: (c: ReportCard) => void; onReject: (c: ReportCard) => void
  onPublish: (c: ReportCard) => void; onUnpublish: (c: ReportCard) => void; onView: (c: ReportCard) => void
  onDelete: (c: ReportCard) => void; onGenerateSingle: (c: ReportCard) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const prefersReducedMotion = useReducedMotion()
  const status = STATUS_CONFIG[card.status] || STATUS_CONFIG.generated
  const StatusIcon = status.icon
  const ts = card.status === 'published' ? card.published_at : card.status === 'approved' ? card.approved_at : card.status === 'rejected' ? card.rejected_at : card.generated_at
  const tsLabel = card.status === 'published' ? 'Published' : card.status === 'approved' ? 'Approved' : card.status === 'rejected' ? 'Rejected' : 'Generated'

  const primaryAction = card.status === 'generated'
    ? { label: 'Approve', icon: ClipboardCheck, onClick: () => onApprove(card), className: 'bg-blue-600 hover:bg-blue-700 text-white' }
    : card.status === 'approved'
    ? { label: 'Publish', icon: Send, onClick: () => onPublish(card), className: 'bg-emerald-600 hover:bg-emerald-700 text-white' }
    : card.status === 'published'
    ? { label: 'Unpublish', icon: Undo2, onClick: () => onUnpublish(card), className: 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100' }
    : { label: 'Delete', icon: Trash2, onClick: () => onDelete(card), className: 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100' }

  const PrimaryIcon = primaryAction.icon

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: prefersReducedMotion ? 0 : Math.min(index * 0.02, 0.3) }}
      className={cn(
        'group bg-white rounded-2xl border transition-all overflow-hidden',
        selected ? 'border-blue-400 ring-2 ring-blue-500/10 shadow-sm' : 'border-slate-200/60 hover:border-slate-300 hover:shadow-sm'
      )}
    >
      <div className="p-3 sm:p-4">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            onClick={() => onToggleSelect(card.id)}
            aria-label={selected ? 'Deselect' : 'Select'}
            className={cn(
              'shrink-0 h-5 w-5 rounded-md border-2 flex items-center justify-center transition-colors',
              selected ? 'bg-blue-600 border-blue-600' : 'border-slate-300 hover:border-slate-400'
            )}
          >
            {selected && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
          </button>

          {card.photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={card.photo_url} alt={card.student_name} className="shrink-0 h-11 w-11 sm:h-12 sm:w-12 rounded-xl object-cover shadow-sm border border-slate-200" />
          ) : (
            <div className={cn('shrink-0 h-11 w-11 sm:h-12 sm:w-12 rounded-xl flex items-center justify-center text-white font-black text-xs sm:text-sm shadow-sm bg-gradient-to-br', getAvatarGradient(card.student_name))}>
              {getInitials(card.student_name)}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <button
                onClick={() => onView(card)}
                className="text-sm sm:text-base font-black text-slate-900 truncate hover:text-blue-600 transition-colors text-left"
              >
                {card.student_name}
              </button>
              <span className={cn('sm:hidden shrink-0 h-2 w-2 rounded-full', status.dot)} aria-label={status.label} />
            </div>
            <div className="flex items-center gap-1.5 flex-wrap mt-0.5 text-[10px] sm:text-[11px]">
              <span className="font-mono text-slate-400 font-semibold">{card.student_admission_number}</span>
              <span className="text-slate-300">·</span>
              <span className="font-semibold text-slate-500">{card.className}</span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-500">{card.term} · {card.academic_year}</span>
              {card.average_score != null && (
                <span className={cn('font-black px-1.5 py-0.5 rounded-md border tabular-nums', getAverageColor(card.average_score))}>
                  {Number(card.average_score).toFixed(1)}%
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <span title={card.teacher_comments ? 'Teacher comment added' : 'No teacher comment'} className={cn('text-[9px] font-black px-1.5 py-px rounded border', card.teacher_comments?.trim() ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-400 border-slate-200')}>T</span>
              <span title={card.principal_comments ? 'Principal comment added' : 'No principal comment'} className={cn('text-[9px] font-black px-1.5 py-px rounded border', card.principal_comments?.trim() ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-50 text-slate-400 border-slate-200')}>P</span>
              {card.position && <span className="text-[9px] font-bold text-slate-500">Pos: {card.position}</span>}
            </div>
          </div>

          <div className={cn('hidden sm:flex items-center gap-1 px-2 py-1 rounded-full border shrink-0', status.bg, status.border)}>
            <StatusIcon className={cn('h-2.5 w-2.5', status.text)} />
            <span className={cn('text-[10px] font-bold', status.text)}>{status.label}</span>
          </div>

          <button
            onClick={() => setExpanded(v => !v)}
            aria-label={expanded ? 'Collapse actions' : 'Expand actions'}
            aria-expanded={expanded}
            className="sm:hidden shrink-0 h-9 w-9 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-400"
          >
            <ChevronDown className={cn('h-4 w-4 transition-transform', expanded && 'rotate-180')} />
          </button>
        </div>

        <div className="sm:hidden mt-2.5 flex items-center gap-2">
          <Button
            size="sm"
            onClick={primaryAction.onClick}
            disabled={isProcessing}
            className={cn('flex-1 h-10 gap-1.5 rounded-xl font-bold text-xs shadow-sm disabled:opacity-40', primaryAction.className)}
          >
            {isProcessing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <><PrimaryIcon className="h-3.5 w-3.5" /><span>{primaryAction.label}</span></>}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onView(card)}
            className="h-10 w-10 p-0 rounded-xl text-slate-600 hover:text-blue-700 hover:bg-blue-50 border-slate-200"
            aria-label="View report card"
          >
            <Eye className="h-4 w-4" />
          </Button>
        </div>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="sm:hidden overflow-hidden"
            >
              <div className="pt-2.5 mt-2.5 border-t border-slate-100 flex items-center gap-2">
                {card.status === 'generated' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onReject(card)}
                    disabled={isProcessing}
                    className="flex-1 h-9 gap-1.5 rounded-xl text-rose-600 border-rose-200 hover:bg-rose-50 font-bold text-xs"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onGenerateSingle(card)}
                  disabled={isProcessing}
                  className="flex-1 h-9 gap-1.5 rounded-xl text-violet-600 border-violet-200 hover:bg-violet-50 font-bold text-xs"
                >
                  <Wand2 className="h-3.5 w-3.5" /> Comments
                </Button>
                {card.status === 'rejected' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onDelete(card)}
                    disabled={isProcessing}
                    className="flex-1 h-9 gap-1.5 rounded-xl text-rose-600 border-rose-200 hover:bg-rose-50 font-bold text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </Button>
                )}
              </div>
              <div className="pt-2.5 mt-2.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                <span className="font-semibold">{tsLabel}</span>
                <span className="font-semibold">{formatRelativeTime(ts)}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="hidden sm:flex items-center justify-between gap-2 px-4 pb-3">
        <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
          <span className="font-bold uppercase tracking-widest">{tsLabel}</span>
          <span>·</span>
          <span className="font-semibold">{formatRelativeTime(ts)}</span>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => onView(card)} className="h-8 w-8 p-0 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg" title="View report card"><Eye className="h-3.5 w-3.5" /></Button>
          <Button variant="ghost" size="sm" onClick={() => onGenerateSingle(card)} disabled={isProcessing} className="h-8 w-8 p-0 text-violet-600 hover:text-violet-700 hover:bg-violet-50 rounded-lg" title="Generate unique comments"><Wand2 className="h-3.5 w-3.5" /></Button>
          {card.status === 'generated' && (
            <>
              <Button size="sm" onClick={() => onApprove(card)} disabled={isProcessing} className="h-8 px-3 gap-1 bg-blue-600 hover:bg-blue-700 shadow-sm disabled:opacity-40" title="Approve">
                {isProcessing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <><ClipboardCheck className="h-3.5 w-3.5" /><span className="text-xs font-bold">Approve</span></>}
              </Button>
              <Button size="sm" variant="outline" onClick={() => onReject(card)} disabled={isProcessing} className="h-8 w-8 p-0 text-rose-600 border-rose-200 hover:bg-rose-50" title="Reject"><XCircle className="h-3.5 w-3.5" /></Button>
            </>
          )}
          {card.status === 'approved' && (
            <Button size="sm" onClick={() => onPublish(card)} disabled={isProcessing} className="h-8 px-3 gap-1 bg-emerald-600 hover:bg-emerald-700 shadow-sm disabled:opacity-40" title="Publish to pupil">
              {isProcessing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <><Send className="h-3.5 w-3.5" /><span className="text-xs font-bold">Publish</span></>}
            </Button>
          )}
          {card.status === 'published' && (
            <Button size="sm" variant="outline" onClick={() => onUnpublish(card)} disabled={isProcessing} className="h-8 px-3 gap-1 text-amber-700 border-amber-200 hover:bg-amber-50" title="Unpublish (hide from pupil)">
              {isProcessing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <><Undo2 className="h-3.5 w-3.5" /><span className="text-xs font-bold">Unpublish</span></>}
            </Button>
          )}
          {card.status === 'rejected' && (
            <Button size="sm" variant="ghost" onClick={() => onDelete(card)} disabled={isProcessing} className="h-8 w-8 p-0 text-rose-600 hover:bg-rose-50" title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
          )}
        </div>
      </div>
    </motion.div>
  )
})

// ═════════════════════════ MAIN PAGE ═════════════════════════
export default function AdminReportCardsPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reportCards, setReportCards] = useState<ReportCard[]>([])
  const [allClassNames, setAllClassNames] = useState<string[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set())
  const [profile, setProfile] = useState<Profile | null>(null)
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const [filterClass, setFilterClass] = useState<string>('all')
  const [filterTerm, setFilterTerm] = useState<string>('all')
  const [filterYear, setFilterYear] = useState<string>('all')
  const [sortBy, setSortBy] = useState<SortOption>('recent')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const [viewingCard, setViewingCard] = useState<ReportCard | null>(null)
  const [rejectingCard, setRejectingCard] = useState<ReportCard | null>(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [rejectingSubmitting, setRejectingSubmitting] = useState(false)
  const [deletingCard, setDeletingCard] = useState<ReportCard | null>(null)
  const [deletingSubmitting, setDeletingSubmitting] = useState(false)

  const [bulkDialog, setBulkDialog] = useState<BulkDialogState | null>(null)
  const [bulkExecuting, setBulkExecuting] = useState(false)
  const [bulkProgress, setBulkProgress] = useState<{ current: number; total: number } | null>(null)

  const [commentOpen, setCommentOpen] = useState(false)
  const [commentClassScope, setCommentClassScope] = useState<string>('__filtered')
  const [commentTermScope, setCommentTermScope] = useState<string>('all')
  const [commentSessionScope, setCommentSessionScope] = useState<string>('all')
  const [commentTarget, setCommentTarget] = useState<CommentTarget>('both')
  const [commentMode, setCommentMode] = useState<CommentMode>('empty_only')
  const [commentPreviews, setCommentPreviews] = useState<CommentPreview[]>([])
  const [commentGenerating, setCommentGenerating] = useState(false)
  const [commentSaving, setCommentSaving] = useState(false)
  const [commentSaveProgress, setCommentSaveProgress] = useState<{ current: number; total: number } | null>(null)

  const [publishByClassOpen, setPublishByClassOpen] = useState(false)
  const [classSearchQuery, setClassSearchQuery] = useState('')

  // ─── Profile ───
  useEffect(() => {
    let mounted = true
    void (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return
        const { data } = await supabase.from('profiles').select('id, full_name, display_name, role').eq('id', user.id).single()
        if (mounted && data) {
          const rec = toRecord(data as unknown)
          setProfile({
            id: typeof rec['id'] === 'string' ? rec['id'] : user.id,
            full_name: pickString(rec, ['full_name', 'display_name'], 'Admin'),
            role: typeof rec['role'] === 'string' ? rec['role'] : null,
          })
        }
      } catch { /* ignore */ }
    })()
    return () => { mounted = false }
  }, [])

  // ─── Fetch report cards ───
  const fetchReportCards = useCallback(async () => {
    setRefreshing(true); setError(null)
    try {
      const { data, error: joinError } = await supabase
        .from('report_cards')
        .select(`*, student:profiles!report_cards_student_id_fkey (id, full_name, display_name, admission_number, vin_id, photo_url)`)
        .order('generated_at', { ascending: false }).limit(5000)
      if (!joinError && data) {
        const mapped: ReportCard[] = []
        for (const r of (data as unknown[])) { const m = mapReportCard(r); if (m) mapped.push(m) }
        setReportCards(mapped); setLastRefreshed(new Date())
        void enrichClassList(mapped.map(m => m.className)).then(setAllClassNames).catch(() => undefined)
        return
      }
      const { data: fb, error: fbErr } = await supabase.from('report_cards').select('*').order('generated_at', { ascending: false }).limit(5000)
      if (fbErr) throw fbErr
      const rows = ((fb ?? []) as unknown[])
      const sIds = [...new Set(rows.map(r => { const v = toRecord(r)['student_id']; return typeof v === 'string' ? v : null }).filter((x): x is string => !!x))]
      const sMap = new Map<string, Record<string, unknown>>()
      for (let i = 0; i < sIds.length; i += 200) {
        const chunk = sIds.slice(i, i + 200)
        const { data: sData } = await supabase.from('profiles').select('id, full_name, display_name, admission_number, vin_id, photo_url').in('id', chunk)
        for (const s of ((sData ?? []) as unknown[])) { const rec = toRecord(s); const id = rec['id']; if (typeof id === 'string') sMap.set(id, rec) }
      }
      const mapped: ReportCard[] = []
      for (const r of rows) {
        const rec = toRecord(r)
        const sid = typeof rec['student_id'] === 'string' ? rec['student_id'] : ''
        const merged: Record<string, unknown> = { ...rec, student: sMap.get(sid) ?? null }
        const m = mapReportCard(merged); if (m) mapped.push(m)
      }
      setReportCards(mapped); setLastRefreshed(new Date())
      void enrichClassList(mapped.map(m => m.className)).then(setAllClassNames).catch(() => undefined)
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load report cards'
      setError(msg); toast.error('Failed to load report cards')
    } finally { setLoading(false); setRefreshing(false) }
  }, [])
  useEffect(() => { void fetchReportCards() }, [fetchReportCards])

  // ─── Debounce + pagination reset ───
  useEffect(() => { const t = setTimeout(() => setDebouncedQuery(searchQuery), 300); return () => clearTimeout(t) }, [searchQuery])
  useEffect(() => { setCurrentPage(1) }, [debouncedQuery, filterStatus, filterClass, filterTerm, filterYear, sortBy, pageSize])

  // ─── Computed ───
  const stats = useMemo<Stats>(() => ({
    total: reportCards.length,
    pending: reportCards.filter(c => c.status === 'generated').length,
    approved: reportCards.filter(c => c.status === 'approved').length,
    published: reportCards.filter(c => c.status === 'published').length,
    rejected: reportCards.filter(c => c.status === 'rejected').length,
  }), [reportCards])

  const availableClasses = useMemo(() => allClassNames.length > 0 ? allClassNames : [...new Set(reportCards.map(c => c.className))].sort(classSortComparator), [allClassNames, reportCards])
  const availableYears = useMemo(() => [...new Set(reportCards.map(c => c.academic_year).filter(Boolean))].sort().reverse(), [reportCards])
  const availableTerms = useMemo(() => {
    const fromData = [...new Set(reportCards.map(c => c.term).filter(Boolean))]
    return [...new Set([...TERM_OPTIONS.map(t => t.value), ...fromData])]
  }, [reportCards])

  const classSummaries = useMemo<ClassSummary[]>(() => {
    let base = [...reportCards]
    if (filterTerm !== 'all') base = base.filter(c => c.term === filterTerm)
    if (filterYear !== 'all') base = base.filter(c => c.academic_year === filterYear)
    const classes = availableClasses.length > 0 ? availableClasses : [...new Set(base.map(c => c.className))].sort(classSortComparator)
    return classes.map(className => {
      const students = base.filter(c => c.className === className)
      return {
        className, level: detectClassLevel(className), total: students.length,
        pending: students.filter(s => s.status === 'generated').length,
        approved: students.filter(s => s.status === 'approved').length,
        published: students.filter(s => s.status === 'published').length,
        rejected: students.filter(s => s.status === 'rejected').length, students,
      }
    })
  }, [reportCards, availableClasses, filterTerm, filterYear])

  const filteredCards = useMemo(() => {
    let f = [...reportCards]
    if (filterStatus !== 'all') f = f.filter(c => c.status === filterStatus)
    if (filterClass !== 'all') f = f.filter(c => c.className === filterClass)
    if (filterTerm !== 'all') f = f.filter(c => c.term === filterTerm)
    if (filterYear !== 'all') f = f.filter(c => c.academic_year === filterYear)
    if (debouncedQuery) {
      const q = debouncedQuery.toLowerCase()
      f = f.filter(c => c.student_name.toLowerCase().includes(q) || c.student_admission_number.toLowerCase().includes(q) || c.student_vin.toLowerCase().includes(q) || c.className.toLowerCase().includes(q))
    }
    switch (sortBy) {
      case 'name_asc': f.sort((a, b) => a.student_name.localeCompare(b.student_name)); break
      case 'name_desc': f.sort((a, b) => b.student_name.localeCompare(a.student_name)); break
      case 'class_asc': f.sort((a, b) => classSortComparator(a.className, b.className) || a.student_name.localeCompare(b.student_name)); break
      case 'average_desc': f.sort((a, b) => (b.average_score ?? -1) - (a.average_score ?? -1)); break
      case 'status': f.sort((a, b) => a.status.localeCompare(b.status)); break
      default: f.sort((a, b) => new Date(b.generated_at).getTime() - new Date(a.generated_at).getTime())
    }
    return f
  }, [reportCards, filterStatus, filterClass, filterTerm, filterYear, debouncedQuery, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredCards.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  useEffect(() => { if (currentPage > totalPages) setCurrentPage(totalPages) }, [currentPage, totalPages])
  const paginatedCards = useMemo(() => filteredCards.slice((safePage - 1) * pageSize, safePage * pageSize), [filteredCards, safePage, pageSize])
  const selectedCards = useMemo(() => reportCards.filter(c => selectedIds.has(c.id)), [reportCards, selectedIds])
  const pageSelectedCount = paginatedCards.filter(c => selectedIds.has(c.id)).length
  const isPageFullySelected = paginatedCards.length > 0 && pageSelectedCount === paginatedCards.length
  const canBulkApprove = selectedCards.length > 0 && selectedCards.every(c => c.status === 'generated')
  const canBulkPublish = selectedCards.length > 0 && selectedCards.every(c => c.status === 'approved')
  const canBulkUnpublish = selectedCards.length > 0 && selectedCards.every(c => c.status === 'published')
  const activeClassSummary = useMemo(() => filterClass === 'all' ? null : (classSummaries.find(s => s.className === filterClass) ?? null), [filterClass, classSummaries])
  const hasActiveFilters = filterStatus !== 'all' || filterClass !== 'all' || filterTerm !== 'all' || filterYear !== 'all' || !!searchQuery
  const filteredClassSummaries = useMemo(() => {
    if (!classSearchQuery.trim()) return classSummaries
    const q = classSearchQuery.toLowerCase()
    return classSummaries.filter(s => s.className.toLowerCase().includes(q))
  }, [classSummaries, classSearchQuery])
  const bulkPreviewCards = useMemo(() => bulkDialog ? reportCards.filter(c => bulkDialog.ids.includes(c.id)).slice(0, 10) : [], [bulkDialog, reportCards])

  const commentScopeCards = useMemo(() => {
    let scope: ReportCard[] = []
    if (commentClassScope === '__filtered') scope = [...filteredCards]
    else if (commentClassScope === '__selected') scope = [...selectedCards]
    else {
      scope = reportCards.filter(c => c.className === commentClassScope)
      if (commentTermScope !== 'all') scope = scope.filter(c => c.term === commentTermScope)
      if (commentSessionScope !== 'all') scope = scope.filter(c => c.academic_year === commentSessionScope)
    }
    if (commentMode === 'empty_only') {
      if (commentTarget === 'teacher') scope = scope.filter(c => !c.teacher_comments?.trim())
      else if (commentTarget === 'principal') scope = scope.filter(c => !c.principal_comments?.trim())
      else scope = scope.filter(c => !c.teacher_comments?.trim() || !c.principal_comments?.trim())
    }
    return scope
  }, [commentClassScope, filteredCards, selectedCards, reportCards, commentTermScope, commentSessionScope, commentTarget, commentMode])

  const commentDuplicates = useMemo(() => ({
    teacher: findDuplicates(commentPreviews.map(p => p.teacherComment).filter(Boolean)),
    principal: findDuplicates(commentPreviews.map(p => p.principalComment).filter(Boolean)),
  }), [commentPreviews])
  const commentsAllUnique = commentDuplicates.teacher.length === 0 && commentDuplicates.principal.length === 0

  // ─── Selection ───
  const toggleSelect = useCallback((id: string) => {
    setSelectedIds(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n })
  }, [])
  const togglePage = useCallback(() => {
    setSelectedIds(prev => {
      const n = new Set(prev)
      const allSelected = paginatedCards.every(c => n.has(c.id))
      if (allSelected) paginatedCards.forEach(c => n.delete(c.id))
      else paginatedCards.forEach(c => n.add(c.id))
      return n
    })
  }, [paginatedCards])
  const selectAllFiltered = useCallback(() => setSelectedIds(new Set(filteredCards.map(c => c.id))), [filteredCards])
  const clearSelection = useCallback(() => setSelectedIds(new Set()), [])

  const addProcessing = useCallback((id: string) => setProcessingIds(prev => new Set(prev).add(id)), [])
  const removeProcessing = useCallback((id: string) => setProcessingIds(prev => { const n = new Set(prev); n.delete(id); return n }), [])

  // ─── Single actions ───
  const handleApprove = useCallback(async (card: ReportCard) => {
    addProcessing(card.id)
    const now = new Date().toISOString()
    try {
      await persistStatusUpdate([card.id], 'approve', profile?.id ?? null, now)
      setReportCards(prev => prev.map(c => c.id === card.id ? { ...c, status: 'approved', approved_at: now, approved_by: profile?.id ?? c.approved_by } : c))
      toast.success(`Approved ${card.student_name}`)
      void logAudit('approved', [card.id], profile?.id, { student: card.student_name, class: card.className })
    } catch { toast.error('Failed to approve') } finally { removeProcessing(card.id) }
  }, [profile, addProcessing, removeProcessing])

  const handlePublish = useCallback(async (card: ReportCard) => {
    addProcessing(card.id)
    const now = new Date().toISOString()
    try {
      await persistStatusUpdate([card.id], 'publish', profile?.id ?? null, now)
      setReportCards(prev => prev.map(c => c.id === card.id ? { ...c, status: 'published', published_at: now, published_by: profile?.id ?? c.published_by } : c))
      toast.success(`Published ${card.student_name}'s report`)
      void logAudit('published', [card.id], profile?.id, { student: card.student_name, class: card.className })
    } catch { toast.error('Failed to publish') } finally { removeProcessing(card.id) }
  }, [profile, addProcessing, removeProcessing])

  const handleUnpublishRequest = useCallback((card: ReportCard) => {
    setBulkDialog({ action: 'unpublish', ids: [card.id], contextLabel: `${card.student_name} (${card.className})` })
  }, [])
  const handleView = useCallback((card: ReportCard) => router.push(`/admin/report-cards/${card.id}/view`), [router])
  const handleRejectRequest = useCallback((card: ReportCard) => { setRejectingCard(card); setRejectionReason('') }, [])
  const handleDeleteRequest = useCallback((card: ReportCard) => setDeletingCard(card), [])

  const handleRejectSubmit = async () => {
    if (!rejectingCard || !rejectionReason.trim()) { toast.error('Please provide a rejection reason'); return }
    setRejectingSubmitting(true)
    addProcessing(rejectingCard.id)
    const now = new Date().toISOString()
    try {
      const full = { status: 'rejected', rejected_by: profile?.id ?? null, rejected_at: now, rejection_reason: rejectionReason.trim() }
      const { error: e1 } = await supabase.from('report_cards').update(full as unknown as { status: string }).eq('id', rejectingCard.id)
      if (e1) {
        const { error: e2 } = await supabase.from('report_cards').update({ status: 'rejected', rejection_reason: rejectionReason.trim() } as unknown as { status: string }).eq('id', rejectingCard.id)
        if (e2) {
          const { error: e3 } = await supabase.from('report_cards').update({ status: 'rejected' } as unknown as { status: string }).eq('id', rejectingCard.id)
          if (e3) throw e3
        }
      }
      setReportCards(prev => prev.map(c => c.id === rejectingCard.id ? { ...c, status: 'rejected', rejected_at: now, rejected_by: profile?.id ?? null, rejection_reason: rejectionReason.trim() } : c))
      toast.success(`Rejected ${rejectingCard.student_name}`)
      void logAudit('rejected', [rejectingCard.id], profile?.id, { reason: rejectionReason.trim() })
      setRejectingCard(null); setRejectionReason('')
    } catch { toast.error('Failed to reject') } finally { setRejectingSubmitting(false); removeProcessing(rejectingCard.id) }
  }

  const handleDeleteConfirm = async () => {
    if (!deletingCard) return
    setDeletingSubmitting(true)
    try {
      const { error } = await supabase.from('report_cards').delete().eq('id', deletingCard.id)
      if (error) throw error
      setReportCards(prev => prev.filter(c => c.id !== deletingCard.id))
      setSelectedIds(prev => { const n = new Set(prev); n.delete(deletingCard.id); return n })
      toast.success('Report card deleted')
      setDeletingCard(null)
    } catch { toast.error('Failed to delete') } finally { setDeletingSubmitting(false) }
  }

  // ─── Bulk ───
  const requestBulk = useCallback((action: 'approve' | 'publish' | 'unpublish') => {
    if (selectedCards.length === 0) return
    setBulkDialog({ action, ids: selectedCards.map(c => c.id), contextLabel: `${selectedCards.length} selected report card${selectedCards.length > 1 ? 's' : ''}` })
  }, [selectedCards])

  const requestClassAction = useCallback((summary: ClassSummary, action: 'approve' | 'publish' | 'unpublish') => {
    const ids = summary.students.filter(s => action === 'approve' ? s.status === 'generated' : action === 'publish' ? s.status === 'approved' : s.status === 'published').map(s => s.id)
    if (ids.length === 0) { toast.info(`No ${action === 'approve' ? 'pending' : action === 'publish' ? 'approved' : 'published'} cards in ${summary.className}`); return }
    setPublishByClassOpen(false)
    setBulkDialog({ action, ids, contextLabel: `Class ${summary.className} (${ids.length} card${ids.length > 1 ? 's' : ''})` })
  }, [])

  const handleBulkConfirm = async () => {
    if (!bulkDialog || bulkExecuting) return
    setBulkExecuting(true)
    setBulkProgress({ current: Math.floor(bulkDialog.ids.length / 2), total: bulkDialog.ids.length })
    const now = new Date().toISOString()
    try {
      await persistStatusUpdate(bulkDialog.ids, bulkDialog.action, profile?.id ?? null, now)
      setReportCards(prev => prev.map(c => {
        if (!bulkDialog.ids.includes(c.id)) return c
        if (bulkDialog.action === 'approve') return { ...c, status: 'approved', approved_at: now, approved_by: profile?.id ?? c.approved_by }
        if (bulkDialog.action === 'publish') return { ...c, status: 'published', published_at: now, published_by: profile?.id ?? c.published_by }
        return { ...c, status: 'approved', published_at: null, published_by: null }
      }))
      setBulkProgress({ current: bulkDialog.ids.length, total: bulkDialog.ids.length })
      toast.success(bulkDialog.action === 'approve' ? `Approved ${bulkDialog.ids.length} report card(s)` : bulkDialog.action === 'publish' ? `Published ${bulkDialog.ids.length} report card(s)` : `Unpublished ${bulkDialog.ids.length} report card(s)`)
      void logAudit(bulkDialog.action === 'unpublish' ? 'unpublished' : `${bulkDialog.action}d`, bulkDialog.ids, profile?.id, { context: bulkDialog.contextLabel })
      setSelectedIds(prev => { const n = new Set(prev); bulkDialog.ids.forEach(id => n.delete(id)); return n })
      setBulkDialog(null)
    } catch { toast.error(`Failed to ${bulkDialog.action}`) } finally { setBulkExecuting(false); setBulkProgress(null) }
  }

  // ─── Comments ───
  const openCommentDialog = useCallback((preset?: string) => {
    const scope = preset ?? (filterClass !== 'all' ? filterClass : '__filtered')
    setCommentClassScope(scope)
    setCommentTermScope(filterTerm); setCommentSessionScope(filterYear)
    setCommentPreviews([]); setCommentSaveProgress(null)
    setCommentOpen(true)
  }, [filterClass, filterTerm, filterYear])

  const handleGeneratePreviews = useCallback(() => {
    if (commentScopeCards.length === 0) { toast.error('No students in scope. Adjust class or mode.'); return }
    setCommentGenerating(true)
    try {
      const grouped = new Map<string, ReportCard[]>()
      for (const card of commentScopeCards) {
        const key = card.className || 'Unassigned'
        if (!grouped.has(key)) grouped.set(key, [])
        grouped.get(key)!.push(card)
      }
      const all: CommentPreview[] = []
      for (const [className, students] of grouped) {
        const level = detectClassLevel(className)
        const teacherBank = shuffleArray(TEACHER_COMMENT_BANK[level])
        const principalBank = shuffleArray(PRINCIPAL_COMMENT_BANK[level])
        const usedT = new Set<string>(); const usedP = new Set<string>()
        const classmatesAll = reportCards.filter(c => c.className === className)
        for (const c of classmatesAll) {
          if (c.teacher_comments?.trim()) usedT.add(c.teacher_comments.trim())
          if (c.principal_comments?.trim()) usedP.add(c.principal_comments.trim())
        }
        const shuffled = shuffleArray(students)
        shuffled.forEach((student, i) => {
          const first = getFirstName(student.student_name)
          const prefixes = getPrefixesForStudent(student.average_score, level)
          const closers = getClosersForLevel(level)
          let t = '', p = ''
          if (commentTarget === 'teacher' || commentTarget === 'both') {
            if (commentTarget === 'both' && commentMode === 'empty_only' && student.teacher_comments?.trim()) t = student.teacher_comments.trim()
            else t = buildUniqueComment(teacherBank[i % teacherBank.length], first, prefixes, closers, usedT)
          }
          if (commentTarget === 'principal' || commentTarget === 'both') {
            if (commentTarget === 'both' && commentMode === 'empty_only' && student.principal_comments?.trim()) p = student.principal_comments.trim()
            else p = buildUniqueComment(principalBank[i % principalBank.length], first, prefixes, closers, usedP)
          }
          all.push({ cardId: student.id, studentId: student.student_id, studentName: student.student_name, className: student.className, average: student.average_score ?? null, teacherComment: t, principalComment: p, teacherEdited: false, principalEdited: false })
        })
      }
      all.sort((a, b) => classSortComparator(a.className, b.className) || a.studentName.localeCompare(b.studentName))
      setCommentPreviews(all)
      const dT = findDuplicates(all.map(x => x.teacherComment).filter(Boolean))
      const dP = findDuplicates(all.map(x => x.principalComment).filter(Boolean))
      if (dT.length === 0 && dP.length === 0) toast.success(`Generated ${all.length} unique comment set(s) — no duplicates`)
      else toast.warning(`${dT.length + dP.length} duplicate(s) detected — tap Regenerate`)
    } finally { setCommentGenerating(false) }
  }, [commentScopeCards, reportCards, commentTarget, commentMode])

  const handleRegenerateOne = useCallback((cardId: string, field: 'teacher' | 'principal') => {
    setCommentPreviews(prev => {
      const target = prev.find(p => p.cardId === cardId)
      if (!target) return prev
      const level = detectClassLevel(target.className)
      const used = new Set<string>()
      for (const p of prev) {
        if (p.className !== target.className || p.cardId === cardId) continue
        const v = field === 'teacher' ? p.teacherComment : p.principalComment
        if (v.trim()) used.add(v.trim())
      }
      for (const c of reportCards) {
        if (c.className !== target.className || c.id === cardId) continue
        const v = field === 'teacher' ? c.teacher_comments : c.principal_comments
        if (v?.trim()) used.add(v.trim())
      }
      const bank = field === 'teacher' ? TEACHER_COMMENT_BANK[level] : PRINCIPAL_COMMENT_BANK[level]
      const fresh = buildUniqueComment(pickRandom(bank), getFirstName(target.studentName), getPrefixesForStudent(target.average, level), getClosersForLevel(level), used)
      return prev.map(p => p.cardId === cardId ? (field === 'teacher' ? { ...p, teacherComment: fresh, teacherEdited: false } : { ...p, principalComment: fresh, principalEdited: false }) : p)
    })
  }, [reportCards])

  const handleSaveComments = async () => {
    if (commentPreviews.length === 0 || commentSaving) return
    setCommentSaving(true)
    setCommentSaveProgress({ current: 0, total: commentPreviews.length })
    const byId = new Map(reportCards.map(c => [c.id, c]))
    let ok = 0, fail = 0
    for (const pv of commentPreviews) {
      try {
        const orig = byId.get(pv.cardId)
        const payload: { teacher_comments?: string; principal_comments?: string } = {}
        if ((commentTarget === 'teacher' || commentTarget === 'both') && pv.teacherComment.trim() && pv.teacherComment.trim() !== orig?.teacher_comments?.trim()) payload.teacher_comments = pv.teacherComment.trim()
        if ((commentTarget === 'principal' || commentTarget === 'both') && pv.principalComment.trim() && pv.principalComment.trim() !== orig?.principal_comments?.trim()) payload.principal_comments = pv.principalComment.trim()
        if (Object.keys(payload).length > 0) {
          const { error: e } = await supabase.from('report_cards').update(payload as unknown as { teacher_comments: string }).eq('id', pv.cardId)
          if (e) throw e
          setReportCards(prev => prev.map(c => c.id === pv.cardId ? { ...c, ...payload } : c))
        }
        ok++
      } catch { fail++ }
      setCommentSaveProgress({ current: ok + fail, total: commentPreviews.length })
    }
    setCommentSaving(false); setCommentSaveProgress(null)
    if (ok > 0) toast.success(`Saved comments for ${ok} pupil(s)`)
    if (fail > 0) toast.warning(`${fail} failed to save`)
    if (fail === 0) { setCommentOpen(false); setCommentPreviews([]) }
  }

  const handleGenerateSingle = useCallback(async (card: ReportCard) => {
    addProcessing(card.id)
    try {
      const level = detectClassLevel(card.className)
      const usedT = new Set<string>(); const usedP = new Set<string>()
      for (const c of reportCards) {
        if (c.className !== card.className || c.id === card.id) continue
        if (c.teacher_comments?.trim()) usedT.add(c.teacher_comments.trim())
        if (c.principal_comments?.trim()) usedP.add(c.principal_comments.trim())
      }
      const first = getFirstName(card.student_name)
      const prefixes = getPrefixesForStudent(card.average_score, level)
      const closers = getClosersForLevel(level)
      const teacher_comments = buildUniqueComment(pickRandom(TEACHER_COMMENT_BANK[level]), first, prefixes, closers, usedT)
      const principal_comments = buildUniqueComment(pickRandom(PRINCIPAL_COMMENT_BANK[level]), first, prefixes, closers, usedP)
      const { error } = await supabase.from('report_cards').update({ teacher_comments, principal_comments } as unknown as { teacher_comments: string }).eq('id', card.id)
      if (error) throw error
      setReportCards(prev => prev.map(c => c.id === card.id ? { ...c, teacher_comments, principal_comments } : c))
      toast.success(`Unique comments generated for ${card.student_name}`)
    } catch { toast.error('Failed to generate comments') } finally { removeProcessing(card.id) }
  }, [reportCards, addProcessing, removeProcessing])

  const handleExportCSV = useCallback(() => {
    if (filteredCards.length === 0) { toast.info('Nothing to export'); return }
    const rows: string[][] = [['Student', 'Admission No', 'VIN', 'Class', 'Term', 'Session', 'Status', 'Average', 'Position', 'Teacher Comment', 'Principal Comment', 'Generated At']]
    for (const c of filteredCards) rows.push([c.student_name, c.student_admission_number, c.student_vin, c.className, c.term, c.academic_year, c.status, c.average_score != null ? String(c.average_score) : '', c.position ?? '', c.teacher_comments ?? '', c.principal_comments ?? '', c.generated_at])
    downloadCSV(`report-cards-${new Date().toISOString().slice(0, 10)}.csv`, rows)
    toast.success(`Exported ${filteredCards.length} record(s)`)
  }, [filteredCards])

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 pb-24">
        <LoadingSkeleton />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-8">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-5 space-y-3 sm:space-y-4">

        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => router.back()}
              className="shrink-0 h-10 w-10 sm:h-9 sm:w-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 active:scale-95 transition-all"
              aria-label="Go back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-2xl font-black text-slate-900 flex items-center gap-2 tracking-tight truncate">
                <span className="hidden sm:flex h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 items-center justify-center shadow-sm shrink-0"><ClipboardCheck className="h-4 w-4 text-white" /></span>
                <span className="truncate">Report Card Approval</span>
              </h1>
              <p className="text-[10px] sm:text-sm text-slate-500 mt-0.5 truncate">
                {lastRefreshed ? `Updated ${formatRelativeTime(lastRefreshed.toISOString())}` : 'Review, approve & publish'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void fetchReportCards()}
              disabled={refreshing}
              className="h-10 w-10 sm:h-8 sm:w-auto sm:px-3 p-0 rounded-xl border-slate-200 font-semibold"
              aria-label="Refresh"
            >
              <RefreshCw className={cn('h-4 w-4 sm:h-3.5 sm:w-3.5', refreshing && 'animate-spin')} />
            </Button>
            <Button
              size="sm"
              onClick={() => setFiltersOpen(v => !v)}
              className={cn(
                'h-10 sm:h-8 px-3 sm:px-3 gap-1.5 rounded-xl font-bold text-xs relative sm:hidden',
                filtersOpen ? 'bg-blue-600 hover:bg-blue-700' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              )}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>Filters</span>
              {hasActiveFilters && <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />}
            </Button>
          </div>
        </div>

        {/* Desktop action row */}
        <div className="hidden sm:flex flex-wrap items-center gap-1.5">
          <Button size="sm" onClick={() => openCommentDialog()} className="h-8 text-xs gap-1.5 rounded-lg font-bold bg-violet-600 hover:bg-violet-700 shadow-sm"><Wand2 className="h-3.5 w-3.5" />Generate Comments</Button>
          <Button size="sm" onClick={() => setPublishByClassOpen(true)} className="h-8 text-xs gap-1.5 rounded-lg font-bold bg-slate-900 hover:bg-slate-800"><GraduationCap className="h-3.5 w-3.5" />Publish by Class</Button>
          <Button size="sm" variant="outline" onClick={() => router.push('/admin/broadsheet')} className="h-8 text-xs gap-1.5 rounded-lg font-semibold"><FileText className="h-3.5 w-3.5" />Broad Sheet</Button>
          <Button size="sm" variant="outline" onClick={handleExportCSV} className="h-8 text-xs gap-1.5 rounded-lg font-semibold"><Download className="h-3.5 w-3.5" />Export</Button>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-center gap-2 text-xs text-rose-700 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0" />{error}
            <Button size="sm" variant="outline" onClick={() => void fetchReportCards()} className="ml-auto h-7 text-[11px]">Retry</Button>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          <StatCard label="Total" value={stats.total} icon={Users} tone="slate" active={filterStatus === 'all'} onClick={() => setFilterStatus('all')} />
          <StatCard label="Pending" value={stats.pending} icon={Clock} tone="amber" subtitle="awaiting review" active={filterStatus === 'generated'} onClick={() => setFilterStatus('generated')} />
          <StatCard label="Approved" value={stats.approved} icon={ClipboardCheck} tone="blue" subtitle="ready to publish" active={filterStatus === 'approved'} onClick={() => setFilterStatus('approved')} />
          <StatCard label="Published" value={stats.published} icon={CheckCircle2} tone="emerald" subtitle="visible to pupils" active={filterStatus === 'published'} onClick={() => setFilterStatus('published')} />
          <StatCard label="Rejected" value={stats.rejected} icon={XCircle} tone="rose" subtitle="sent back" active={filterStatus === 'rejected'} onClick={() => setFilterStatus('rejected')} />
        </div>

        {/* Workflow hint — desktop only */}
        <div className="hidden md:block bg-gradient-to-r from-blue-50 via-indigo-50 to-violet-50 border border-blue-200/60 rounded-xl p-3 sm:p-4">
          <div className="flex items-center gap-2 mb-2"><Sparkles className="h-3.5 w-3.5 text-blue-600" /><p className="text-[11px] font-black text-blue-900 uppercase tracking-widest">Approval Workflow</p></div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 flex-wrap">
            <span className="flex items-center gap-1"><span className="h-5 w-5 rounded-full bg-amber-100 text-amber-700 font-black flex items-center justify-center text-[10px]">1</span>Pending Review</span>
            <ArrowRight className="h-3 w-3 text-slate-400" />
            <span className="flex items-center gap-1"><span className="h-5 w-5 rounded-full bg-blue-100 text-blue-700 font-black flex items-center justify-center text-[10px]">2</span>Approve or Reject</span>
            <ArrowRight className="h-3 w-3 text-slate-400" />
            <span className="flex items-center gap-1"><span className="h-5 w-5 rounded-full bg-emerald-100 text-emerald-700 font-black flex items-center justify-center text-[10px]">3</span>Publish to Pupils</span>
            <ArrowRight className="h-3 w-3 text-slate-400" />
            <span className="flex items-center gap-1"><span className="h-5 w-5 rounded-full bg-slate-200 text-slate-700 font-black flex items-center justify-center text-[10px]">4</span>Unpublish if correction needed</span>
          </div>
        </div>

        {/* Search — always visible */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search students, admission no, class..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-9 pr-9 h-11 sm:h-9 text-sm bg-white border-slate-200 rounded-xl font-medium shadow-sm"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 rounded-lg hover:bg-slate-100 flex items-center justify-center"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5 text-slate-400" />
            </button>
          )}
        </div>

        {/* Mobile collapsible filters */}
        <AnimatePresence>
          {filtersOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="sm:hidden overflow-hidden"
            >
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 space-y-2.5">
                <div className="grid grid-cols-1 gap-2">
                  <Select value={filterStatus} onValueChange={(v: string) => setFilterStatus(v as FilterStatus)}>
                    <SelectTrigger className="h-10 text-xs bg-slate-50/50 border-slate-200 rounded-lg font-semibold"><SelectValue placeholder="Status" /></SelectTrigger>
                    <SelectContent>{STATUS_FILTERS.map(s => <SelectItem key={s.value} value={s.value} className="text-xs"><span className="flex items-center gap-2"><s.icon className="h-3 w-3 text-slate-400" />{s.label}</span></SelectItem>)}</SelectContent>
                  </Select>
                  <Select value={filterClass} onValueChange={setFilterClass}>
                    <SelectTrigger className="h-10 text-xs bg-slate-50/50 border-slate-200 rounded-lg font-semibold"><SelectValue placeholder="Class" /></SelectTrigger>
                    <SelectContent className="max-h-[320px]">
                      <SelectItem value="all">All Classes ({availableClasses.length})</SelectItem>
                      {availableClasses.map(cls => <SelectItem key={cls} value={cls} className="text-xs">{cls} · {getClassLevelLabel(detectClassLevel(cls))}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <div className="grid grid-cols-2 gap-2">
                    <Select value={filterTerm} onValueChange={setFilterTerm}>
                      <SelectTrigger className="h-10 text-xs bg-slate-50/50 border-slate-200 rounded-lg font-semibold"><SelectValue placeholder="Term" /></SelectTrigger>
                      <SelectContent><SelectItem value="all">All Terms</SelectItem>{availableTerms.map(t => <SelectItem key={t} value={t} className="text-xs">{TERM_OPTIONS.find(o => o.value === t)?.label ?? t}</SelectItem>)}</SelectContent>
                    </Select>
                    <Select value={filterYear} onValueChange={setFilterYear}>
                      <SelectTrigger className="h-10 text-xs bg-slate-50/50 border-slate-200 rounded-lg font-semibold"><SelectValue placeholder="Session" /></SelectTrigger>
                      <SelectContent><SelectItem value="all">All Sessions</SelectItem>{availableYears.map(y => <SelectItem key={y} value={y} className="text-xs">{y}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <Select value={sortBy} onValueChange={(v: string) => setSortBy(v as SortOption)}>
                    <SelectTrigger className="h-10 text-xs bg-slate-50/50 border-slate-200 rounded-lg font-semibold"><SelectValue placeholder="Sort" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recent" className="text-xs">Most recent</SelectItem>
                      <SelectItem value="name_asc" className="text-xs">Name A–Z</SelectItem>
                      <SelectItem value="name_desc" className="text-xs">Name Z–A</SelectItem>
                      <SelectItem value="class_asc" className="text-xs">Class order</SelectItem>
                      <SelectItem value="average_desc" className="text-xs">Highest average</SelectItem>
                      <SelectItem value="status" className="text-xs">Status</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {hasActiveFilters && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => { setSearchQuery(''); setFilterStatus('all'); setFilterClass('all'); setFilterTerm('all'); setFilterYear('all') }}
                    className="w-full h-10 text-xs font-bold rounded-lg text-rose-600 border-rose-200 hover:bg-rose-50"
                  >
                    <X className="h-3.5 w-3.5 mr-1.5" />Clear all filters
                  </Button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Desktop filter bar */}
        <div className="hidden sm:block bg-white rounded-xl border border-slate-200/60 shadow-sm p-3 sm:p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <p className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Filters & Search</p>
            <span className="ml-auto text-[11px] font-bold text-slate-400 tabular-nums">{filteredCards.length} of {reportCards.length}</span>
          </div>
          <div className="grid grid-cols-3 lg:grid-cols-5 gap-2">
            <Select value={filterStatus} onValueChange={(v: string) => setFilterStatus(v as FilterStatus)}>
              <SelectTrigger className="h-9 text-xs bg-slate-50/50 border-slate-200 rounded-lg font-semibold"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>{STATUS_FILTERS.map(s => <SelectItem key={s.value} value={s.value} className="text-xs"><span className="flex items-center gap-2"><s.icon className="h-3 w-3 text-slate-400" />{s.label}</span></SelectItem>)}</SelectContent>
            </Select>
            <Select value={filterClass} onValueChange={setFilterClass}>
              <SelectTrigger className="h-9 text-xs bg-slate-50/50 border-slate-200 rounded-lg font-semibold"><SelectValue placeholder="Class" /></SelectTrigger>
              <SelectContent className="max-h-[320px]">
                <SelectItem value="all">All Classes ({availableClasses.length})</SelectItem>
                {availableClasses.map(cls => <SelectItem key={cls} value={cls} className="text-xs">{cls} · {getClassLevelLabel(detectClassLevel(cls))}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterTerm} onValueChange={setFilterTerm}>
              <SelectTrigger className="h-9 text-xs bg-slate-50/50 border-slate-200 rounded-lg font-semibold"><SelectValue placeholder="Term" /></SelectTrigger>
              <SelectContent><SelectItem value="all">All Terms</SelectItem>{availableTerms.map(t => <SelectItem key={t} value={t} className="text-xs">{TERM_OPTIONS.find(o => o.value === t)?.label ?? t}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={filterYear} onValueChange={setFilterYear}>
              <SelectTrigger className="h-9 text-xs bg-slate-50/50 border-slate-200 rounded-lg font-semibold"><SelectValue placeholder="Session" /></SelectTrigger>
              <SelectContent><SelectItem value="all">All Sessions</SelectItem>{availableYears.map(y => <SelectItem key={y} value={y} className="text-xs">{y}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(v: string) => setSortBy(v as SortOption)}>
              <SelectTrigger className="h-9 text-xs bg-slate-50/50 border-slate-200 rounded-lg font-semibold"><SelectValue placeholder="Sort" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="recent" className="text-xs">Most recent</SelectItem>
                <SelectItem value="name_asc" className="text-xs">Name A–Z</SelectItem>
                <SelectItem value="name_desc" className="text-xs">Name Z–A</SelectItem>
                <SelectItem value="class_asc" className="text-xs">Class order</SelectItem>
                <SelectItem value="average_desc" className="text-xs">Highest average</SelectItem>
                <SelectItem value="status" className="text-xs">Status</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {hasActiveFilters && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <p className="text-xs text-slate-500 font-semibold"><span className="font-black text-slate-800 tabular-nums">{filteredCards.length}</span> result(s)</p>
              <button onClick={() => { setSearchQuery(''); setFilterStatus('all'); setFilterClass('all'); setFilterTerm('all'); setFilterYear('all') }} className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"><X className="h-3 w-3" />Clear filters</button>
            </div>
          )}
        </div>

        {/* Active class summary */}
        {activeClassSummary && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 rounded-xl bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200/60">
            <div className="flex items-center gap-2 min-w-0">
              <GraduationCap className="h-4 w-4 text-indigo-600 shrink-0" />
              <p className="text-xs font-black text-slate-800 truncate">{activeClassSummary.className}</p>
              <Badge variant="outline" className={cn('text-[9px] font-bold', getLevelBadgeClass(activeClassSummary.level))}>{getClassLevelLabel(activeClassSummary.level)}</Badge>
              <span className="text-[11px] text-slate-500 font-semibold tabular-nums">{activeClassSummary.approved} approved · {activeClassSummary.published} published · {activeClassSummary.pending} pending</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
              {activeClassSummary.pending > 0 && <Button size="sm" onClick={() => requestClassAction(activeClassSummary, 'approve')} className="h-9 sm:h-7 text-xs sm:text-[11px] font-bold bg-blue-600 hover:bg-blue-700 rounded-lg">Approve all ({activeClassSummary.pending})</Button>}
              {activeClassSummary.approved > 0 && <Button size="sm" onClick={() => requestClassAction(activeClassSummary, 'publish')} className="h-9 sm:h-7 text-xs sm:text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 rounded-lg">Publish all ({activeClassSummary.approved})</Button>}
              {activeClassSummary.published > 0 && <Button size="sm" variant="outline" onClick={() => requestClassAction(activeClassSummary, 'unpublish')} className="h-9 sm:h-7 text-xs sm:text-[11px] font-bold text-amber-700 border-amber-200 hover:bg-amber-50 rounded-lg">Unpublish all ({activeClassSummary.published})</Button>}
            </div>
          </div>
        )}

        {/* List header */}
        {filteredCards.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 px-1">
            <button onClick={togglePage} className="text-xs sm:text-[11px] font-bold text-slate-500 hover:text-slate-700 flex items-center gap-1.5 min-h-[36px] sm:min-h-0">
              <span className={cn('h-5 w-5 sm:h-4 sm:w-4 rounded border-2 flex items-center justify-center transition-colors', isPageFullySelected ? 'bg-blue-600 border-blue-600' : pageSelectedCount > 0 ? 'bg-blue-200 border-blue-400' : 'border-slate-300')}>
                {isPageFullySelected && <Check className="h-3 w-3 sm:h-2.5 sm:w-2.5 text-white" strokeWidth={3} />}
              </span>
              {isPageFullySelected ? `Deselect page (${paginatedCards.length})` : `Select page (${paginatedCards.length})`}
            </button>
            {filteredCards.length > paginatedCards.length && (
              <button onClick={selectAllFiltered} className="text-xs sm:text-[11px] font-bold text-blue-600 hover:text-blue-700">Select all {filteredCards.length}</button>
            )}
            <span className="ml-auto text-xs sm:text-[11px] font-semibold text-slate-400 tabular-nums">Page {safePage} of {totalPages}</span>
          </div>
        )}

        {/* Cards list */}
        {filteredCards.length === 0 ? (
          <EmptyState
            title="No report cards found"
            description={searchQuery ? 'No report cards match your search.' : 'Generate report cards from the Broad Sheet page first.'}
            actionLabel={reportCards.length === 0 ? 'Go to Broad Sheet' : undefined}
            onAction={reportCards.length === 0 ? () => router.push('/admin/broadsheet') : undefined}
          />
        ) : (
          <>
            <div className="space-y-2.5 sm:space-y-2">
              {paginatedCards.map((card, i) => (
                <ReportCardRow
                  key={card.id}
                  card={card}
                  index={i}
                  selected={selectedIds.has(card.id)}
                  isProcessing={processingIds.has(card.id)}
                  onToggleSelect={toggleSelect}
                  onApprove={handleApprove}
                  onReject={handleRejectRequest}
                  onPublish={handlePublish}
                  onUnpublish={handleUnpublishRequest}
                  onView={handleView}
                  onDelete={handleDeleteRequest}
                  onGenerateSingle={handleGenerateSingle}
                />
              ))}
            </div>

            {/* Pagination */}
            <div className="bg-white rounded-xl border border-slate-200/60 shadow-sm p-3 flex flex-col sm:flex-row items-center gap-2">
              <p className="text-[11px] font-semibold text-slate-500 tabular-nums">
                Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredCards.length)} of {filteredCards.length}
              </p>
              <div className="flex items-center gap-1.5 sm:ml-auto">
                <Select value={String(pageSize)} onValueChange={(v: string) => setPageSize(Number(v))}>
                  <SelectTrigger className="h-9 sm:h-8 w-[110px] text-[11px] font-bold"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="25">25 / page</SelectItem><SelectItem value="50">50 / page</SelectItem><SelectItem value="100">100 / page</SelectItem></SelectContent>
                </Select>
                <Button size="sm" variant="outline" disabled={safePage <= 1} onClick={() => setCurrentPage(p => Math.max(1, p - 1))} className="h-9 w-9 sm:h-8 sm:w-8 p-0 rounded-lg"><ChevronLeft className="h-4 w-4" /></Button>
                <span className="text-[11px] font-black tabular-nums px-1">{safePage} / {totalPages}</span>
                <Button size="sm" variant="outline" disabled={safePage >= totalPages} onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} className="h-9 w-9 sm:h-8 sm:w-8 p-0 rounded-lg"><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
          </>
        )}

        <footer className="pt-4 pb-2 flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-200/50">
          <p className="font-semibold">Vincollins Schools · Report Card Approval</p>
          <p>&copy; {new Date().getFullYear()} All rights reserved</p>
        </footer>
      </div>

      {/* ── MOBILE STICKY BOTTOM SELECTION BAR ── */}
      <AnimatePresence>
        {selectedCards.length > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 shadow-2xl px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:hidden"
          >
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-black text-slate-900 tabular-nums">{selectedCards.length} selected</p>
                <button onClick={clearSelection} className="text-[10px] font-bold text-slate-400 hover:text-slate-600">Clear selection</button>
              </div>
              {canBulkApprove && (
                <Button size="sm" onClick={() => requestBulk('approve')} className="h-10 gap-1.5 bg-blue-600 hover:bg-blue-700 rounded-xl font-bold text-xs px-3">
                  <ClipboardCheck className="h-4 w-4" />Approve
                </Button>
              )}
              {canBulkPublish && (
                <Button size="sm" onClick={() => requestBulk('publish')} className="h-10 gap-1.5 bg-emerald-600 hover:bg-emerald-700 rounded-xl font-bold text-xs px-3">
                  <Send className="h-4 w-4" />Publish
                </Button>
              )}
              {canBulkUnpublish && (
                <Button size="sm" variant="outline" onClick={() => requestBulk('unpublish')} className="h-10 gap-1.5 rounded-xl font-bold text-xs px-3 text-amber-700 border-amber-200 hover:bg-amber-50">
                  <Undo2 className="h-4 w-4" />Unpublish
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => { setCommentClassScope('__selected'); setCommentTermScope('all'); setCommentSessionScope('all'); setCommentPreviews([]); setCommentOpen(true) }} className="h-10 w-10 p-0 rounded-xl" aria-label="Generate comments">
                <Wand2 className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── DESKTOP FLOATING SELECTION BAR ── */}
      <AnimatePresence>
        {selectedCards.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="hidden sm:block fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-slate-900 text-white rounded-2xl shadow-2xl px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <span className="text-xs font-black tabular-nums">{selectedCards.length} selected</span>
              <button onClick={clearSelection} className="text-[11px] font-bold text-slate-400 hover:text-white">Clear</button>
              <div className="h-4 w-px bg-slate-700" />
              {canBulkApprove && <Button size="sm" onClick={() => requestBulk('approve')} className="h-8 gap-1.5 bg-blue-600 hover:bg-blue-700 rounded-lg font-bold text-xs"><ClipboardCheck className="h-3.5 w-3.5" />Approve {selectedCards.length}</Button>}
              {canBulkPublish && <Button size="sm" onClick={() => requestBulk('publish')} className="h-8 gap-1.5 bg-emerald-600 hover:bg-emerald-700 rounded-lg font-bold text-xs"><Send className="h-3.5 w-3.5" />Publish {selectedCards.length}</Button>}
              {canBulkUnpublish && <Button size="sm" variant="outline" onClick={() => requestBulk('unpublish')} className="h-8 gap-1.5 rounded-lg font-bold text-xs text-amber-300 border-amber-700 hover:bg-amber-950"><Undo2 className="h-3.5 w-3.5" />Unpublish {selectedCards.length}</Button>}
              <Button size="sm" variant="outline" onClick={() => { setCommentClassScope('__selected'); setCommentTermScope('all'); setCommentSessionScope('all'); setCommentPreviews([]); setCommentOpen(true) }} className="h-8 gap-1.5 rounded-lg font-bold text-xs text-white border-slate-600 hover:bg-slate-800"><Wand2 className="h-3.5 w-3.5" />Comments</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── VIEW DIALOG ── */}
      <Dialog open={!!viewingCard} onOpenChange={(o) => !o && setViewingCard(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl">
          {viewingCard && (
            <>
              <DialogHeader>
                <div className="flex items-start gap-3 mb-2">
                  <div className={cn('h-12 w-12 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-lg bg-gradient-to-br', getAvatarGradient(viewingCard.student_name))}>{getInitials(viewingCard.student_name)}</div>
                  <div className="flex-1 min-w-0">
                    <DialogTitle className="text-lg font-black text-slate-900 truncate">{viewingCard.student_name}</DialogTitle>
                    <DialogDescription className="text-slate-500 text-xs mt-0.5">{viewingCard.student_admission_number} · {viewingCard.className}</DialogDescription>
                  </div>
                </div>
              </DialogHeader>
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100"><p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Term</p><p className="text-sm font-black text-slate-800 mt-0.5">{viewingCard.term}</p></div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100"><p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Session</p><p className="text-sm font-black text-slate-800 mt-0.5">{viewingCard.academic_year}</p></div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100"><p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Average</p><p className="text-sm font-black text-slate-800 mt-0.5 tabular-nums">{viewingCard.average_score != null ? `${Number(viewingCard.average_score).toFixed(1)}%` : '—'}</p></div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100"><p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Position</p><p className="text-sm font-black text-slate-800 mt-0.5">{viewingCard.position ?? '—'}</p></div>
                </div>
                <div className="space-y-2">
                  <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100">
                    <div className="flex items-center gap-1.5 mb-1"><MessageSquare className="h-3 w-3 text-emerald-600" /><p className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest">Teacher Comment</p></div>
                    <p className="text-xs text-slate-700 leading-relaxed">{viewingCard.teacher_comments || 'No teacher comment yet.'}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
                    <div className="flex items-center gap-1.5 mb-1"><MessageSquare className="h-3 w-3 text-blue-600" /><p className="text-[10px] font-bold text-blue-700 uppercase tracking-widest">Principal Comment</p></div>
                    <p className="text-xs text-slate-700 leading-relaxed">{viewingCard.principal_comments || 'No principal comment yet.'}</p>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-slate-50 to-blue-50/40 border border-slate-200">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Timeline</p>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center gap-2"><FileText className="h-3.5 w-3.5 text-slate-500" /><span className="font-bold">Generated</span><span className="ml-auto text-slate-500">{formatDate(viewingCard.generated_at)}</span></div>
                    {viewingCard.approved_at && <div className="flex items-center gap-2"><ClipboardCheck className="h-3.5 w-3.5 text-blue-600" /><span className="font-bold">Approved</span><span className="ml-auto text-slate-500">{formatDate(viewingCard.approved_at)}</span></div>}
                    {viewingCard.published_at && <div className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /><span className="font-bold">Published</span><span className="ml-auto text-slate-500">{formatDate(viewingCard.published_at)}</span></div>}
                    {viewingCard.rejected_at && <div className="flex items-center gap-2"><XCircle className="h-3.5 w-3.5 text-rose-600" /><span className="font-bold">Rejected</span><span className="ml-auto text-slate-500">{formatDate(viewingCard.rejected_at)}</span></div>}
                  </div>
                </div>
                {viewingCard.rejection_reason && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200"><p className="text-[10px] font-bold text-rose-700 uppercase tracking-widest mb-1">Rejection Reason</p><p className="text-xs text-rose-800">{viewingCard.rejection_reason}</p></div>}
              </div>
              <DialogFooter className="gap-2 flex-wrap">
                {viewingCard.status === 'generated' && (
                  <>
                    <Button variant="outline" size="sm" onClick={() => { setRejectingCard(viewingCard); setViewingCard(null); setRejectionReason('') }} className="text-rose-600 border-rose-200 hover:bg-rose-50 font-bold"><XCircle className="h-4 w-4 mr-1.5" />Reject</Button>
                    <Button size="sm" onClick={() => { void handleApprove(viewingCard); setViewingCard(null) }} className="bg-blue-600 hover:bg-blue-700 font-bold"><ClipboardCheck className="h-4 w-4 mr-1.5" />Approve</Button>
                  </>
                )}
                {viewingCard.status === 'approved' && <Button size="sm" onClick={() => { void handlePublish(viewingCard); setViewingCard(null) }} className="bg-emerald-600 hover:bg-emerald-700 font-bold"><Send className="h-4 w-4 mr-1.5" />Publish to Pupil</Button>}
                {viewingCard.status === 'published' && <Button size="sm" variant="outline" onClick={() => { handleUnpublishRequest(viewingCard); setViewingCard(null) }} className="text-amber-700 border-amber-200 hover:bg-amber-50 font-bold"><Undo2 className="h-4 w-4 mr-1.5" />Unpublish</Button>}
                <Button variant="outline" size="sm" onClick={() => setViewingCard(null)}>Close</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ── REJECT DIALOG ── */}
      <Dialog open={!!rejectingCard} onOpenChange={(o) => { if (!o) { setRejectingCard(null); setRejectionReason('') } }}>
        <DialogContent className="max-w-md rounded-2xl">
          {rejectingCard && (
            <>
              <DialogHeader>
                <div className="flex items-start gap-3 mb-1">
                  <div className="h-11 w-11 rounded-xl bg-rose-100 flex items-center justify-center"><XCircle className="h-5 w-5 text-rose-600" /></div>
                  <div><DialogTitle className="text-lg font-black">Reject Report Card</DialogTitle><DialogDescription className="text-xs">{rejectingCard.student_name} · {rejectingCard.className}</DialogDescription></div>
                </div>
              </DialogHeader>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">{REJECTION_SUGGESTIONS.map(s => <button key={s} onClick={() => setRejectionReason(prev => prev ? `${prev}; ${s}` : s)} className="text-[10px] font-bold px-2 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600">{s}</button>)}</div>
                <Textarea value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} placeholder="e.g., Missing subject scores, incorrect data..." className="min-h-[100px] text-sm resize-none rounded-lg" autoFocus />
              </div>
              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => { setRejectingCard(null); setRejectionReason('') }}>Cancel</Button>
                <Button onClick={() => void handleRejectSubmit()} disabled={!rejectionReason.trim() || rejectingSubmitting} className="bg-rose-600 hover:bg-rose-700 font-bold gap-1.5">{rejectingSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}Confirm Reject</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ── DELETE DIALOG ── */}
      <Dialog open={!!deletingCard} onOpenChange={(o) => !o && setDeletingCard(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          {deletingCard && (
            <>
              <DialogHeader>
                <div className="flex items-start gap-3"><div className="h-11 w-11 rounded-xl bg-rose-100 flex items-center justify-center"><Trash2 className="h-5 w-5 text-rose-600" /></div>
                <div><DialogTitle className="text-lg font-black">Delete report card?</DialogTitle><DialogDescription className="text-xs">{deletingCard.student_name} · This cannot be undone.</DialogDescription></div></div>
              </DialogHeader>
              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => setDeletingCard(null)}>Cancel</Button>
                <Button onClick={() => void handleDeleteConfirm()} disabled={deletingSubmitting} className="bg-rose-600 hover:bg-rose-700 font-bold">{deletingSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Delete'}</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ── BULK DIALOG ── */}
      <Dialog open={!!bulkDialog} onOpenChange={(o) => !o && !bulkExecuting && setBulkDialog(null)}>
        <DialogContent className="max-w-md rounded-2xl max-h-[90vh] overflow-y-auto">
          {bulkDialog && (
            <>
              <DialogHeader>
                <div className="flex items-start gap-3 mb-1">
                  <div className={cn('h-11 w-11 rounded-xl flex items-center justify-center', bulkDialog.action === 'approve' ? 'bg-blue-100' : bulkDialog.action === 'publish' ? 'bg-emerald-100' : 'bg-amber-100')}>
                    {bulkDialog.action === 'approve' ? <ClipboardCheck className="h-5 w-5 text-blue-600" /> : bulkDialog.action === 'publish' ? <Send className="h-5 w-5 text-emerald-600" /> : <Undo2 className="h-5 w-5 text-amber-600" />}
                  </div>
                  <div>
                    <DialogTitle className="text-lg font-black capitalize">{bulkDialog.action} {bulkDialog.ids.length} Report Card{bulkDialog.ids.length > 1 ? 's' : ''}</DialogTitle>
                    <DialogDescription className="text-xs">{bulkDialog.contextLabel}</DialogDescription>
                  </div>
                </div>
              </DialogHeader>
              {bulkDialog.action === 'publish' && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800 flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0" />Pupils and parents will be able to view and download these reports immediately.</div>}
              {bulkDialog.action === 'unpublish' && <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800 flex gap-2"><AlertTriangle className="h-4 w-4 shrink-0" />These reports will be hidden from pupils and returned to Approved. You can republish anytime.</div>}
              <div className="max-h-[220px] overflow-y-auto space-y-1 py-1">
                {bulkPreviewCards.map(c => (
                  <div key={c.id} className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 text-xs">
                    <div className={cn('h-6 w-6 rounded-md flex items-center justify-center text-white font-black text-[9px] bg-gradient-to-br shrink-0', getAvatarGradient(c.student_name))}>{getInitials(c.student_name)}</div>
                    <span className="font-bold text-slate-700 truncate">{c.student_name}</span>
                    <span className="text-slate-400 ml-auto shrink-0">{c.className}</span>
                  </div>
                ))}
                {bulkDialog.ids.length > 10 && <p className="text-[10px] text-slate-400 text-center font-semibold">+{bulkDialog.ids.length - 10} more</p>}
              </div>
              {bulkProgress && (
                <div className="space-y-1">
                  <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-blue-600 transition-all" style={{ width: `${Math.round((bulkProgress.current / Math.max(1, bulkProgress.total)) * 100)}%` }} /></div>
                  <p className="text-[10px] font-bold text-slate-500 tabular-nums">{bulkProgress.current}/{bulkProgress.total}</p>
                </div>
              )}
              <DialogFooter className="gap-2">
                <Button variant="outline" disabled={bulkExecuting} onClick={() => setBulkDialog(null)}>Cancel</Button>
                <Button onClick={() => void handleBulkConfirm()} disabled={bulkExecuting} className={cn('font-bold gap-1.5 text-white', bulkDialog.action === 'approve' ? 'bg-blue-600 hover:bg-blue-700' : bulkDialog.action === 'publish' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-amber-600 hover:bg-amber-700')}>
                  {bulkExecuting ? <Loader2 className="h-4 w-4 animate-spin" /> : bulkDialog.action === 'approve' ? <ClipboardCheck className="h-4 w-4" /> : bulkDialog.action === 'publish' ? <Send className="h-4 w-4" /> : <Undo2 className="h-4 w-4" />}
                  Confirm {bulkDialog.action}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ── GENERATE COMMENTS DIALOG ── */}
      <Dialog open={commentOpen} onOpenChange={setCommentOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="h-11 w-11 rounded-xl bg-violet-100 flex items-center justify-center shrink-0"><Wand2 className="h-5 w-5 text-violet-600" /></div>
              <div className="flex-1 min-w-0">
                <DialogTitle className="text-lg font-black">Generate Unique Comments</DialogTitle>
                <DialogDescription className="text-xs">Randomized, level-aware comments — unique per pupil in each class</DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Class Scope</label>
                <Select value={commentClassScope} onValueChange={setCommentClassScope}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-[320px]">
                    <SelectItem value="__filtered" className="text-xs">Current filtered ({filteredCards.length})</SelectItem>
                    <SelectItem value="__selected" className="text-xs">Selected ({selectedCards.length})</SelectItem>
                    {availableClasses.map(cls => <SelectItem key={cls} value={cls} className="text-xs">{cls}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Term</label>
                <Select value={commentTermScope} onValueChange={setCommentTermScope}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">All terms</SelectItem>
                    {availableTerms.map(t => <SelectItem key={t} value={t} className="text-xs">{TERM_OPTIONS.find(o => o.value === t)?.label ?? t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Session</label>
                <Select value={commentSessionScope} onValueChange={setCommentSessionScope}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">All sessions</SelectItem>
                    {availableYears.map(y => <SelectItem key={y} value={y} className="text-xs">{y}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="flex-1 min-w-[200px]">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Target</label>
                <div className="flex gap-1.5">
                  {(['both', 'teacher', 'principal'] as CommentTarget[]).map(t => (
                    <button key={t} onClick={() => setCommentTarget(t)} className={cn('flex-1 h-9 rounded-lg text-xs font-bold border transition-all', commentTarget === t ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50')}>
                      {t === 'both' ? 'Both' : t === 'teacher' ? 'Teacher' : 'Principal'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Mode</label>
                <div className="flex gap-1.5">
                  {(['empty_only', 'overwrite'] as CommentMode[]).map(m => (
                    <button key={m} onClick={() => setCommentMode(m)} className={cn('flex-1 h-9 rounded-lg text-xs font-bold border transition-all', commentMode === m ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50')}>
                      {m === 'empty_only' ? 'Empty only' : 'Overwrite'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2">
              <Users className="h-4 w-4 text-slate-500 shrink-0" />
              <p className="text-xs font-semibold text-slate-600"><span className="font-black text-slate-900 tabular-nums">{commentScopeCards.length}</span> pupil(s) in scope</p>
              <Button size="sm" onClick={handleGeneratePreviews} disabled={commentGenerating || commentScopeCards.length === 0} className="ml-auto h-8 bg-violet-600 hover:bg-violet-700 font-bold text-xs gap-1.5">
                {commentGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                Generate
              </Button>
            </div>

            {commentPreviews.length > 0 && (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-700">{commentPreviews.length} preview(s)</p>
                  <div className="flex items-center gap-2">
                    {commentsAllUnique ? (
                      <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700"><CheckCircle2 className="h-3 w-3" />All unique</span>
                    ) : (
                      <span className="flex items-center gap-1 text-[10px] font-bold text-amber-700"><AlertTriangle className="h-3 w-3" />{commentDuplicates.teacher.length + commentDuplicates.principal.length} duplicate(s)</span>
                    )}
                  </div>
                </div>
                <div className="max-h-[320px] overflow-y-auto space-y-2">
                  {commentPreviews.map(pv => (
                    <div key={pv.cardId} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center gap-2">
                        <div className={cn('h-7 w-7 rounded-lg flex items-center justify-center text-white font-black text-[10px] bg-gradient-to-br shrink-0', getAvatarGradient(pv.studentName))}>{getInitials(pv.studentName)}</div>
                        <span className="font-bold text-xs text-slate-800 truncate">{pv.studentName}</span>
                        <span className="text-[10px] text-slate-400 font-semibold">{pv.className}</span>
                        {pv.average != null && <span className={cn('ml-auto text-[9px] font-black px-1.5 py-0.5 rounded border tabular-nums', getAverageColor(pv.average))}>{pv.average.toFixed(1)}%</span>}
                      </div>
                      {(commentTarget === 'teacher' || commentTarget === 'both') && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-[9px] font-bold text-emerald-700 uppercase tracking-widest">Teacher</label>
                            <button onClick={() => handleRegenerateOne(pv.cardId, 'teacher')} className="text-[10px] font-bold text-violet-600 hover:text-violet-700 flex items-center gap-1"><RefreshCw className="h-2.5 w-2.5" />Regenerate</button>
                          </div>
                          <Textarea value={pv.teacherComment} onChange={e => setCommentPreviews(prev => prev.map(p => p.cardId === pv.cardId ? { ...p, teacherComment: e.target.value, teacherEdited: true } : p))} className="text-xs min-h-[50px] resize-none rounded-lg" />
                        </div>
                      )}
                      {(commentTarget === 'principal' || commentTarget === 'both') && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-[9px] font-bold text-blue-700 uppercase tracking-widest">Principal</label>
                            <button onClick={() => handleRegenerateOne(pv.cardId, 'principal')} className="text-[10px] font-bold text-violet-600 hover:text-violet-700 flex items-center gap-1"><RefreshCw className="h-2.5 w-2.5" />Regenerate</button>
                          </div>
                          <Textarea value={pv.principalComment} onChange={e => setCommentPreviews(prev => prev.map(p => p.cardId === pv.cardId ? { ...p, principalComment: e.target.value, principalEdited: true } : p))} className="text-xs min-h-[50px] resize-none rounded-lg" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCommentOpen(false)} disabled={commentSaving}>Cancel</Button>
            {commentPreviews.length > 0 && (
              <Button onClick={() => void handleSaveComments()} disabled={commentSaving} className="bg-violet-600 hover:bg-violet-700 font-bold gap-1.5">
                {commentSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Save {commentPreviews.length} comment(s)
              </Button>
            )}
          </DialogFooter>
          {commentSaveProgress && (
            <div className="space-y-1">
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-violet-600 transition-all" style={{ width: `${Math.round((commentSaveProgress.current / Math.max(1, commentSaveProgress.total)) * 100)}%` }} /></div>
              <p className="text-[10px] font-bold text-slate-500 tabular-nums text-center">{commentSaveProgress.current}/{commentSaveProgress.total}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── PUBLISH BY CLASS DIALOG ── */}
      <Dialog open={publishByClassOpen} onOpenChange={setPublishByClassOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="h-11 w-11 rounded-xl bg-slate-900 flex items-center justify-center shrink-0"><GraduationCap className="h-5 w-5 text-white" /></div>
              <div>
                <DialogTitle className="text-lg font-black">Publish by Class</DialogTitle>
                <DialogDescription className="text-xs">Approve, publish or unpublish all report cards in a class</DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <Input placeholder="Search classes..." value={classSearchQuery} onChange={e => setClassSearchQuery(e.target.value)} className="pl-9 h-10 text-sm rounded-lg" />
          </div>

          <div className="max-h-[400px] overflow-y-auto space-y-2">
            {filteredClassSummaries.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400 font-semibold">No classes match your search.</div>
            ) : (
              filteredClassSummaries.map(summary => (
                <div key={summary.className} className="p-3 rounded-xl border border-slate-200 bg-white space-y-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-black text-slate-900 truncate">{summary.className}</p>
                    <Badge variant="outline" className={cn('text-[9px] font-bold', getLevelBadgeClass(summary.level))}>{getClassLevelLabel(summary.level)}</Badge>
                    <span className="ml-auto text-[10px] text-slate-400 font-semibold tabular-nums">{summary.total} pupil(s)</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    {summary.pending > 0 && <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">{summary.pending} pending</span>}
                    {summary.approved > 0 && <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">{summary.approved} approved</span>}
                    {summary.published > 0 && <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">{summary.published} published</span>}
                    {summary.rejected > 0 && <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">{summary.rejected} rejected</span>}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {summary.pending > 0 && <Button size="sm" onClick={() => requestClassAction(summary, 'approve')} className="h-8 text-[11px] font-bold bg-blue-600 hover:bg-blue-700 gap-1"><ClipboardCheck className="h-3 w-3" />Approve all</Button>}
                    {summary.approved > 0 && <Button size="sm" onClick={() => requestClassAction(summary, 'publish')} className="h-8 text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 gap-1"><Send className="h-3 w-3" />Publish all</Button>}
                    {summary.published > 0 && <Button size="sm" variant="outline" onClick={() => requestClassAction(summary, 'unpublish')} className="h-8 text-[11px] font-bold text-amber-700 border-amber-200 hover:bg-amber-50 gap-1"><Undo2 className="h-3 w-3" />Unpublish all</Button>}
                  </div>
                </div>
              ))
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPublishByClassOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}