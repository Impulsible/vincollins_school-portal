/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'

import { useState } from 'react'
import { 
  FileText, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  Search,
  Calendar,
  ChevronDown,
  ChevronUp
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface AssignmentsTabProps {
  assignments: any[]
  profile: any
}

export function AssignmentsTab({ assignments, profile }: AssignmentsTabProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'completed':
      case 'graded':
        return <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
      case 'pending':
        return <Clock className="w-4 h-4 text-amber-500 shrink-0" />
      default:
        return <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'completed':
      case 'graded':
        return <Badge variant="success" className="text-[10px] sm:text-xs px-2 py-0.5 shrink-0">Completed</Badge>
      case 'pending':
        return <Badge variant="secondary" className="text-[10px] sm:text-xs px-2 py-0.5 shrink-0">Pending</Badge>
      default:
        return <Badge variant="outline" className="text-[10px] sm:text-xs px-2 py-0.5 shrink-0">{status || 'Unknown'}</Badge>
    }
  }

  const filteredAssignments = assignments.filter((a: any) => {
    const matchesSearch = a.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         a.subject?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const stats = {
    total: assignments.length,
    completed: assignments.filter((a: any) => a.status === 'completed' || a.status === 'graded').length,
    pending: assignments.filter((a: any) => a.status === 'pending').length,
  }

  return (
    <div className="w-full max-w-full space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0A2472]">Assignments</h1>
          <p className="text-xs sm:text-sm text-slate-500">Track and complete your class tasks</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="text-xs">
            {stats.completed} Completed
          </Badge>
          <Badge variant="secondary" className="text-xs">
            {stats.pending} Pending
          </Badge>
          <Badge variant="default" className="text-xs">
            {stats.total} Total
          </Badge>
        </div>
      </div>

      {/* Search & Filter */}
      <Card className="border border-slate-100 shadow-sm rounded-2xl overflow-hidden">
        <CardContent className="p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
            <div className="flex-1 min-w-0 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search assignments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-10 text-sm rounded-xl w-full"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-44 h-10 rounded-xl text-sm">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="graded">Graded</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Assignments List */}
      <Card className="border border-slate-100 shadow-sm rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          {filteredAssignments.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="text-4xl sm:text-5xl mb-3">📝</div>
              <p className="text-slate-500 font-medium text-sm">No assignments found</p>
              <p className="text-slate-400 text-xs mt-1">Try adjusting your filters or search terms</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredAssignments.map((assignment: any) => (
                <div key={assignment.id} className="p-3.5 sm:p-4 hover:bg-slate-50/60 transition-colors">
                  <div 
                    className="flex items-start gap-2.5 sm:gap-3.5 cursor-pointer"
                    onClick={() => setExpandedId(expandedId === assignment.id ? null : assignment.id)}
                  >
                    <div className="mt-1">
                      {getStatusIcon(assignment.status)}
                    </div>
                    
                    <div className="flex-1 min-w-0 pr-1">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <h3 className="font-semibold text-slate-800 text-xs sm:text-sm break-words line-clamp-1 sm:line-clamp-none">
                          {assignment.title}
                        </h3>
                        {getStatusBadge(assignment.status)}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] sm:text-xs text-slate-400">
                        <span className="font-medium text-slate-500">{assignment.subject}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {assignment.due_date || 'No due date'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {assignment.score !== undefined && (
                        <Badge variant="outline" className="text-[10px] sm:text-xs font-semibold px-2 py-0.5">
                          {assignment.score}%
                        </Badge>
                      )}
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-lg">
                        {expandedId === assignment.id ? (
                          <ChevronUp className="w-4 h-4 text-slate-500" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-500" />
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Expanded Content */}
                  {expandedId === assignment.id && (
                    <div className="mt-3 pt-3 border-t border-slate-100 text-xs sm:text-sm text-slate-600 space-y-2.5 pl-0 sm:pl-7">
                      <div>
                        <span className="font-semibold text-slate-700">Description: </span>
                        <span>{assignment.description || 'No description provided'}</span>
                      </div>
                      
                      {assignment.instructions && (
                        <div>
                          <span className="font-semibold text-slate-700">Instructions: </span>
                          <span>{assignment.instructions}</span>
                        </div>
                      )}

                      {assignment.attachment && (
                        <div className="pt-1">
                          <Button variant="outline" size="sm" className="text-xs h-8 rounded-lg gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-slate-500" /> Download Attachment
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}