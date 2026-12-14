/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'

import { useState } from 'react'
import { 
  NotebookPen, 
  Search,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface NotesTabProps {
  notes: any[]
  profile: any
}

export function NotesTab({ notes, profile }: NotesTabProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const filteredNotes = notes.filter((n: any) => 
    n.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    n.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    n.content?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="w-full max-w-full space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0A2472]">Class Notes</h1>
          <p className="text-xs sm:text-sm text-slate-500">Read and study materials posted by teachers</p>
        </div>
        <Badge variant="default" className="text-xs self-start sm:self-auto">
          {notes.length} {notes.length === 1 ? 'Note' : 'Notes'} Available
        </Badge>
      </div>

      {/* Search */}
      <Card className="border border-slate-100 shadow-sm rounded-2xl overflow-hidden">
        <CardContent className="p-3 sm:p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search notes by subject or title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-10 text-sm rounded-xl w-full"
            />
          </div>
        </CardContent>
      </Card>

      {/* Notes List */}
      <Card className="border border-slate-100 shadow-sm rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          {filteredNotes.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="text-4xl sm:text-5xl mb-3">📓</div>
              <p className="text-slate-500 font-medium text-sm">No notes available</p>
              <p className="text-slate-400 text-xs mt-1">Study notes from your teachers will show up here</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredNotes.map((note: any) => (
                <div key={note.id} className="p-3.5 sm:p-4 hover:bg-slate-50/60 transition-colors">
                  <div 
                    className="flex items-start gap-2.5 sm:gap-3.5 cursor-pointer"
                    onClick={() => setExpandedId(expandedId === note.id ? null : note.id)}
                  >
                    <div className="mt-1">
                      <NotebookPen className="w-4 h-4 sm:w-5 sm:h-5 text-violet-500 shrink-0" />
                    </div>
                    
                    <div className="flex-1 min-w-0 pr-1">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <h3 className="font-semibold text-slate-800 text-xs sm:text-sm break-words line-clamp-1 sm:line-clamp-none">
                          {note.title}
                        </h3>
                        {note.subject && (
                          <Badge variant="outline" className="text-[10px] sm:text-xs px-2 py-0.5 shrink-0">
                            {note.subject}
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] sm:text-xs text-slate-400">
                        <span>Class: {note.class || profile?.class || 'General'}</span>
                        {note.created_at && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(note.created_at).toLocaleDateString()}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-lg shrink-0">
                      {expandedId === note.id ? (
                        <ChevronUp className="w-4 h-4 text-slate-500" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-500" />
                      )}
                    </Button>
                  </div>

                  {/* Expanded Content */}
                  {expandedId === note.id && (
                    <div className="mt-3 pt-3 border-t border-slate-100 pl-0 sm:pl-7">
                      <div className="prose prose-sm max-w-none text-xs sm:text-sm text-slate-600">
                        <p className="whitespace-pre-wrap leading-relaxed">{note.content || 'No content available'}</p>
                      </div>

                      {note.attachments && note.attachments.length > 0 && (
                        <div className="mt-3 pt-2">
                          <p className="text-[11px] font-semibold text-slate-500 mb-1.5">Attachments:</p>
                          <div className="flex flex-wrap gap-2">
                            {note.attachments.map((file: string, i: number) => (
                              <Button key={i} variant="outline" size="sm" className="text-xs h-8 rounded-lg gap-1.5">
                                <FileText className="w-3.5 h-3.5 text-slate-500" />
                                <span className="truncate max-w-[180px]">{file}</span>
                              </Button>
                            ))}
                          </div>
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