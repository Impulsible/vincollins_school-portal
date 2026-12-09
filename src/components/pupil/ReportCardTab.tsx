/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react/no-unescaped-entities */
/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase/client'
import { 
  Award, 
  FileText, 
  Download, 
  Printer, 
  Eye, 
  ChevronDown, 
  ChevronUp, 
  Calendar, 
  CheckCircle, 
  AlertCircle, 
  BookOpen,
  Filter,
  Sparkles
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

// ── Remark Utilities (Strictly Performance Remarks, No Letter Grades) ───────────
function getScoreRemark(score: number): string {
  if (score >= 80) return 'Excellent'
  if (score >= 70) return 'Very Good'
  if (score >= 60) return 'Good'
  if (score >= 50) return 'Satisfactory'
  if (score >= 40) return 'Average'
  return 'Fair'
}

function normalizeRemark(remarkOrGrade?: string | null, score?: number): string {
  if (remarkOrGrade && typeof remarkOrGrade === 'string') {
    const trimmed = remarkOrGrade.trim()
    if (trimmed.length > 2 && !['N/A', 'N/R', 'NONE', 'NIL', 'NOT GRADED'].includes(trimmed.toUpperCase())) {
      return trimmed
    }
    const upper = trimmed.toUpperCase()
    if (upper === 'A' || upper === 'A+' || upper === 'A-') return 'Excellent'
    if (upper === 'B' || upper === 'B+' || upper === 'B-') return 'Very Good'
    if (upper === 'C' || upper === 'C+') return 'Good'
    if (upper === 'D' || upper === 'P') return 'Satisfactory'
    if (upper === 'E') return 'Average'
    if (upper === 'F') return 'Fair'
  }
  if (typeof score === 'number' && !isNaN(score)) {
    return getScoreRemark(score)
  }
  return 'Satisfactory'
}

function getRemarkBadgeClass(remark: string): string {
  const lower = (remark || '').toLowerCase().trim()
  if (lower.includes('excellent') || lower.includes('outstanding') || lower.includes('distinction')) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
  if (lower.includes('very good') || lower.includes('commendable')) {
    return 'bg-blue-50 text-blue-700 border-blue-200'
  }
  if (lower.includes('good') || lower.includes('credit')) {
    return 'bg-teal-50 text-teal-700 border-teal-200'
  }
  if (lower.includes('satisfactory') || lower.includes('pass')) {
    return 'bg-amber-50 text-amber-700 border-amber-200'
  }
  if (lower.includes('average')) {
    return 'bg-orange-50 text-orange-700 border-orange-200'
  }
  return 'bg-rose-50 text-rose-700 border-rose-200'
}

interface SubjectItem {
  name: string
  ca: number
  exam: number
  total: number
  remark: string
  isAssessed: boolean
}

interface ProcessedReportCard {
  id: string
  term: string
  session_year: string
  status: string
  class_name: string
  created_at?: string
  subjects: SubjectItem[]
  assessedSubjects: SubjectItem[]
  totalScore: number
  averageScore: number
  overallRemark: string
  teacher_comment?: string
  principal_comment?: string
}

interface ReportCardTabProps {
  reportCards: any[]
  profile: any
  currentTerm: string
  currentSession: string
}

export function ReportCardTab({ reportCards, profile, currentTerm, currentSession }: ReportCardTabProps) {
  const [selectedTerm, setSelectedTerm] = useState<string>('all')
  const [selectedSession, setSelectedSession] = useState<string>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [primaryScores, setPrimaryScores] = useState<any[]>([])
  const [showOnlyAssessed, setShowOnlyAssessed] = useState<boolean>(true)

  // 1. Fetch live primary_scores to supplement and merge with report card snapshots
  useEffect(() => {
    async function fetchLiveScores() {
      if (!profile?.id) return
      try {
        const { data, error } = await supabase
          .from('primary_scores')
          .select('subject, ca_score, exam_score, total_score, term, academic_year')
          .eq('student_id', profile.id)

        if (!error && data) {
          setPrimaryScores(data)
        }
      } catch (err) {
        console.error('[ReportCardTab] Error fetching live scores:', err)
      }
    }

    fetchLiveScores()
  }, [profile?.id])

  // 2. Process and merge Report Cards with live scores & filter out unassessed 0% subjects
  const processedCards = useMemo<ProcessedReportCard[]>(() => {
    return reportCards.map((rc: any) => {
      const termName = rc.term || currentTerm || '1st Term'
      const sessionYear = rc.session_year || rc.academic_year || currentSession || '2024/2025'

      // Extract raw subjects list from report card
      let rawList: any[] = []
      if (typeof rc.subjects === 'string') {
        try { rawList = JSON.parse(rc.subjects) } catch { rawList = [] }
      } else if (Array.isArray(rc.subjects)) {
        rawList = rc.subjects
      }

      // Map of subject names to consolidated score records
      const subjectMap = new Map<string, SubjectItem>()

      // First load subjects from report card JSON
      rawList.forEach((sub: any) => {
        const name = (sub.name || sub.subject || sub.subject_name || '').trim()
        if (!name) return

        const ca = Number(sub.ca ?? sub.ca_score ?? sub.test) || 0
        const exam = Number(sub.exam ?? sub.exam_score) || 0
        const total = Number(sub.total ?? sub.total_score ?? sub.score) || (ca + exam)
        const isAssessed = total > 0 || ca > 0 || exam > 0
        const remark = isAssessed ? normalizeRemark(sub.remark || sub.grade, total) : 'Not Graded'

        subjectMap.set(name.toLowerCase(), {
          name,
          ca,
          exam,
          total,
          remark,
          isAssessed
        })
      })

      // Merge / Overwrite with any live primary_scores for this term and session
      const matchingLiveScores = primaryScores.filter(
        (ps) => ps.term === termName && (ps.academic_year === sessionYear || !ps.academic_year)
      )

      matchingLiveScores.forEach((ps) => {
        const name = (ps.subject || '').trim()
        if (!name) return

        const ca = Number(ps.ca_score) || 0
        const exam = Number(ps.exam_score) || 0
        const total = typeof ps.total_score === 'number' && !isNaN(ps.total_score)
          ? ps.total_score
          : ca + exam

        const isAssessed = total > 0 || ca > 0 || exam > 0
        const remark = isAssessed ? getScoreRemark(total) : 'Not Graded'

        subjectMap.set(name.toLowerCase(), {
          name,
          ca,
          exam,
          total,
          remark,
          isAssessed
        })
      })

      const allSubjects = Array.from(subjectMap.values())
      // Assessed subjects only (excludes 0% dummy template subjects)
      const assessedSubjects = allSubjects.filter((s) => s.isAssessed)

      // Calculate totals based on actually assessed subjects
      const subjectsForMetrics = assessedSubjects.length > 0 ? assessedSubjects : allSubjects
      const totalMarks = subjectsForMetrics.reduce((sum, s) => sum + s.total, 0)
      const averageScore = subjectsForMetrics.length > 0
        ? Math.round((totalMarks / subjectsForMetrics.length) * 10) / 10
        : (Number(rc.average_score ?? rc.average) || 0)

      const overallRemark = normalizeRemark(rc.overall_remark || rc.remark || rc.grade, averageScore)

      return {
        id: rc.id,
        term: termName,
        session_year: sessionYear,
        status: rc.status || 'approved',
        class_name: rc.class_name || profile?.class || 'Kindergarten',
        created_at: rc.created_at,
        subjects: allSubjects,
        assessedSubjects: assessedSubjects.length > 0 ? assessedSubjects : allSubjects,
        totalScore: totalMarks,
        averageScore,
        overallRemark,
        teacher_comment: rc.teacher_comment || rc.teacher_remark || 'Good effort and active participation.',
        principal_comment: rc.principal_comment || rc.principal_remark || 'Promising academic progress.',
      }
    })
  }, [reportCards, primaryScores, currentTerm, currentSession, profile?.class])

  // Get unique terms and sessions for filters
  const terms = ['all', ...new Set(processedCards.map((r) => r.term))].filter(Boolean)
  const sessions = ['all', ...new Set(processedCards.map((r) => r.session_year))].filter(Boolean)

  const filteredCards = processedCards.filter((r) => {
    const matchTerm = selectedTerm === 'all' || r.term === selectedTerm
    const matchSession = selectedSession === 'all' || r.session_year === selectedSession
    return matchTerm && matchSession
  })

  // Auto-expand first report card if only one exists
  useEffect(() => {
    if (filteredCards.length === 1 && !expandedId) {
      setExpandedId(filteredCards[0].id)
    }
  }, [filteredCards, expandedId])

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'approved':
      case 'completed':
      case 'published':
      case 'generated':
        return <Badge variant="success" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200">Official</Badge>
      case 'pending':
        return <Badge variant="secondary" className="text-xs bg-amber-50 text-amber-700 border-amber-200">Pending</Badge>
      default:
        return <Badge variant="outline" className="text-xs text-slate-600">{status || 'Official'}</Badge>
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Term Report Cards</h1>
          <p className="text-sm text-slate-500">View official academic evaluations and qualitative remarks</p>
        </div>
        <Badge variant="default" className="text-sm self-start sm:self-auto bg-indigo-600 text-white">
          {filteredCards.length} {filteredCards.length === 1 ? 'Report Card' : 'Report Cards'}
        </Badge>
      </div>

      {/* Filters */}
      <Card className="border border-slate-200/70 shadow-sm bg-white">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex flex-wrap gap-3 w-full sm:w-auto">
              <Select value={selectedTerm} onValueChange={setSelectedTerm}>
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="Filter by term" />
                </SelectTrigger>
                <SelectContent>
                  {terms.map((term) => (
                    <SelectItem key={term} value={term}>
                      {term === 'all' ? 'All Terms' : term}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedSession} onValueChange={setSelectedSession}>
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="Filter by session" />
                </SelectTrigger>
                <SelectContent>
                  {sessions.map((session) => (
                    <SelectItem key={session} value={session}>
                      {session === 'all' ? 'All Sessions' : session}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Toggle to show only completed subjects */}
            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                type="button"
                onClick={() => setShowOnlyAssessed(!showOnlyAssessed)}
                className={cn(
                  'text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1.5',
                  showOnlyAssessed
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                )}
              >
                <Filter className="w-3 h-3" />
                {showOnlyAssessed ? 'Showing Completed Subjects Only' : 'Showing All Roster Subjects'}
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Cards List */}
      <Card className="border border-slate-200/70 shadow-sm bg-white overflow-hidden">
        <CardContent className="p-0">
          {filteredCards.length === 0 ? (
            <div className="text-center py-12 px-4">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-base font-semibold text-slate-700">No Report Cards Found</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                Your report sheets and assessment evaluations will be available once compiled by the school.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredCards.map((card) => {
                const displayedSubjects = showOnlyAssessed ? card.assessedSubjects : card.subjects

                return (
                  <div key={card.id} className="p-4 sm:p-5 hover:bg-slate-50/50 transition-colors">
                    <div 
                      className="flex items-start gap-3 cursor-pointer"
                      onClick={() => setExpandedId(expandedId === card.id ? null : card.id)}
                    >
                      <div className="mt-0.5">
                        <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                          <FileText className="w-5 h-5" />
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                            {card.term} Report Sheet
                          </h3>
                          {getStatusBadge(card.status)}
                          <span className={`px-2.5 py-0.5 rounded-md text-xs font-bold border ${getRemarkBadgeClass(card.overallRemark)}`}>
                            {card.overallRemark}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:gap-4 mt-1.5 text-xs text-slate-500">
                          <span>Session: <strong className="text-slate-700">{card.session_year}</strong></span>
                          <span>•</span>
                          <span>Class: <strong className="text-slate-700">{card.class_name}</strong></span>
                          {card.created_at && (
                            <>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-slate-400" />
                                {new Date(card.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <Link
                          href={`/pupil/results?term=${encodeURIComponent(card.term)}&session=${encodeURIComponent(card.session_year)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors shadow-sm"
                          title="Print / View Full Report"
                        >
                          <Printer className="w-3.5 h-3.5 text-slate-500" />
                          Print Report
                        </Link>

                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-slate-500">
                          {expandedId === card.id ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </div>

                    {/* Expanded Content - Subjects with Remarks */}
                    {expandedId === card.id && (
                      <div className="mt-4 pl-0 sm:pl-11 border-t border-slate-100 pt-4">
                        {displayedSubjects.length > 0 ? (
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                                <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                                Assessed Subjects ({displayedSubjects.length})
                              </p>
                              <Link
                                href={`/pupil/results?term=${encodeURIComponent(card.term)}&session=${encodeURIComponent(card.session_year)}`}
                                className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
                              >
                                View Detailed Breakdown →
                              </Link>
                            </div>

                            {/* Subject Grid with Qualitative Remarks */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                              {displayedSubjects.map((subject, idx) => (
                                <div 
                                  key={idx} 
                                  className="flex items-center justify-between p-3 bg-slate-50/80 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors"
                                >
                                  <div className="min-w-0 pr-2">
                                    <span className="text-xs font-bold text-slate-800 line-clamp-1">{subject.name}</span>
                                    <span className="text-[11px] text-slate-500 font-medium">
                                      Score: <strong className="text-slate-700">{subject.total}%</strong>
                                    </span>
                                  </div>
                                  <span className={`px-2.5 py-1 rounded-md text-xs font-bold border shrink-0 ${getRemarkBadgeClass(subject.remark)}`}>
                                    {subject.remark}
                                  </span>
                                </div>
                              ))}
                            </div>

                            {/* Summary Metrics */}
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-4 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                              <div className="flex items-center gap-4">
                                <span className="text-slate-600">
                                  Total Marks: <strong className="text-slate-900 font-bold">{card.totalScore} / {displayedSubjects.length * 100}</strong>
                                </span>
                                <span className="text-slate-300">•</span>
                                <span className="text-slate-600">
                                  Term Average: <strong className="text-indigo-600 font-bold">{card.averageScore}%</strong>
                                </span>
                              </div>
                              <span className="text-slate-600">
                                Standing: <strong className="text-emerald-600 font-bold">{card.overallRemark}</strong>
                              </span>
                            </div>

                            {/* Qualitative Teacher Comment */}
                            {card.teacher_comment && (
                              <div className="p-3.5 bg-indigo-50/40 rounded-xl border border-indigo-100/60 text-xs text-slate-700">
                                <span className="font-bold text-indigo-900">Teacher's Remark: </span>
                                <em>"{card.teacher_comment}"</em>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 py-2">No completed subject records found for this term.</p>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default ReportCardTab