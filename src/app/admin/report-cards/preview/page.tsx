/* eslint-disable @next/next/no-img-element */
/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { Suspense, useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useReactToPrint } from "react-to-print";
import {
  Loader2,
  Printer,
  ArrowLeft,
  TrendingUp,
  TrendingDown,
  School,
  Mail,
  Phone,
  User,
  FileX,
  FileText,
  Edit3,
  RotateCcw,
  ClipboardCheck,
  MapPin,
  CalendarDays,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── AFFECTIVE DOMAINS & PSYCHOMOTOR SKILLS ──────────────────────────────────
const AFFECTIVE_DOMAIN = [
  { id: "honesty", name: "Honesty" },
  { id: "neatness", name: "Neatness" },
  { id: "obedience", name: "Obedience" },
  { id: "orderliness", name: "Orderliness" },
  { id: "diligence", name: "Diligence" },
  { id: "punctuality", name: "Punctuality" },
  { id: "leadership", name: "Leadership" },
  { id: "politeness", name: "Politeness" },
];

const PSYCHOMOTOR_SKILLS = [
  { id: "handwriting", name: "Handwriting" },
  { id: "verbal_fluency", name: "Verbal Fluency" },
  { id: "sports", name: "Sports" },
  { id: "handling_tools", name: "Handling Tools" },
  { id: "club_activities", name: "Club Activities" },
  { id: "art_craft", name: "Art & Craft" },
  { id: "singing", name: "Singing" },
  { id: "dancing", name: "Dancing" },
];

const SUBJECT_ORDER: Record<string, number> = {
  English: 1,
  Mathematics: 2,
  "Basic Science": 3,
  "Social Studies": 4,
  Phonics: 5,
  Yoruba: 6,
  "Civic Education": 7,
  "Creative Arts": 8,
  Agriculture: 9,
  "Computer Education": 10,
  "Christian Religious Studies": 11,
  French: 12,
  "Quantitative Reasoning": 13,
  "Verbal Reasoning": 14,
  Music: 15,
  Handwriting: 16,
  Literature: 17,
  "Vocational Aptitude": 18,
  History: 19,
  "Security Education": 20,
  "Home Economics": 21,
  "Physical and Health Education": 22,
  Rhymes: 23,
  "Social Norms": 24,
  Sensorial: 25,
  "Fine Art": 26,
  "Practical Life": 27,
};

const MAX_SCORE_PER_SUBJECT = 100;

interface SubjectScore {
  subject: string;
  subject_display: string;
  ca: number;
  exam: number;
  total: number;
  remark: string;
}

interface SchoolSettings {
  name: string;
  address: string;
  phone: string;
  email: string;
  logo_url?: string;
  motto?: string;
  next_term_resume?: string | null;
}

const DEFAULT_SCHOOL: SchoolSettings = {
  name: "VINCOLLINS SCHOOLS",
  address: "7/9 Lawani Street, off Ishaga Rd, Surulere, Lagos",
  phone: "+234 907 082 9999",
  email: "vincollinsschools@gmail.com",
  motto: "Geared Towards Excellence",
};

// ─── TIERED REMARK ENGINES BASED ON EXACT AVERAGE SCORE ─────────────────────
export const getHeadTeacherComment = (average: number, studentName?: string): string => {
  const name = studentName ? studentName.split(" ")[0] : "The student";
  const roundedAvg = Math.round(average);

  if (roundedAvg >= 90) {
    return `An exceptional academic achievement by ${name}! Demonstrates exemplary intellectual diligence, discipline, and scholarly brilliance. Keep setting the pace!`;
  }
  if (roundedAvg >= 80) {
    return `An outstanding performance! ${name} has exhibited remarkable focus, consistent hard work, and commendable mastery across subjects. Highly commended.`;
  }
  if (roundedAvg >= 70) {
    return `A very good and commendable term result. ${name} displays solid intellectual competence and dedication. With sustained focus, greater milestones will be achieved.`;
  }
  if (roundedAvg >= 60) {
    return `A good academic outing with promising potential. ${name} is encouraged to participate more actively and dedicate extra revision time to core subjects next term.`;
  }
  if (roundedAvg >= 50) {
    return `Satisfactory performance, but there is substantial capacity for growth. ${name} must cultivate disciplined study habits and concentrate more attentively in class.`;
  }
  if (roundedAvg >= 45) {
    return `An average outcome that requires close academic supervision. ${name} needs consistent guidance and deliberate reinforcement at home to strengthen foundational concepts.`;
  }
  return `Academic performance falls below the expected grade standard. Urgent remedial attention, regular home study, and personal commitment are essential for improvement next term.`;
};

export const getClassTeacherComment = (average: number, studentName?: string): string => {
  const name = studentName ? studentName.split(" ")[0] : "The pupil";
  const roundedAvg = Math.round(average);

  if (roundedAvg >= 80) {
    return `${name} is an exceptionally diligent, well-behaved, and proactive learner who regularly takes initiative and excels in class activities.`;
  }
  if (roundedAvg >= 70) {
    return `${name} is attentive, obedient, and puts commendable effort into classwork and assignments. Ready for greater challenges ahead.`;
  }
  if (roundedAvg >= 60) {
    return `${name} shows steady progress and cooperates well with classmates. Needs to concentrate further on difficult subject topics.`;
  }
  if (roundedAvg >= 50) {
    return `${name} is pleasant and polite, but needs to be more consistent with homework submission and active classroom participation.`;
  }
  return `${name} easily gets distracted during lectures. More disciplined concentration and regular revision are urgently required.`;
};

// ─── UTILITY HELPERS ────────────────────────────────────────────────────────
const normalizeSubjectName = (name: string): string => {
  const map: Record<string, string> = {
    English: "English", Eng: "English",
    Mathematics: "Mathematics", Math: "Mathematics", Maths: "Mathematics",
    Agriculture: "Agriculture", Agric: "Agriculture",
    "Christian Religious Studies": "Christian Religious Studies", CRK: "Christian Religious Studies", CRS: "Christian Religious Studies",
    "Civic Education": "Civic Education", Civic: "Civic Education",
    "Creative Arts": "Creative Arts", CCA: "Creative Arts", Art: "Creative Arts",
    Yoruba: "Yoruba", Yor: "Yoruba",
    French: "French",
    "Security Education": "Security Education", Security: "Security Education", "Sec Ed": "Security Education",
    "Physical and Health Education": "Physical and Health Education", PHE: "Physical and Health Education",
    "Home Economics": "Home Economics", "H. Econ": "Home Economics", "Home Econ": "Home Economics",
    "Vocational Aptitude": "Vocational Aptitude", Vocational: "Vocational Aptitude",
    "Quantitative Reasoning": "Quantitative Reasoning", Quant: "Quantitative Reasoning",
    "Verbal Reasoning": "Verbal Reasoning", Verbal: "Verbal Reasoning",
    Rhymes: "Rhymes", Rhyme: "Rhymes",
    "Social Norms": "Social Norms", "Social Norm": "Social Norms", SN: "Social Norms",
    Sensorial: "Sensorial", Sensory: "Sensorial",
    "Fine Art": "Fine Art", "Fine Arts": "Fine Art", FA: "Fine Art",
    "Practical Life": "Practical Life", PL: "Practical Life",
  };
  return map[name] || name;
};

const SUBJECT_DISPLAY_NAMES: Record<string, string> = {
  "Christian Religious Studies": "CRS",
  "Physical and Health Education": "PHE",
  "Computer Education": "Computer Education",
  "Quantitative Reasoning": "Quantitative Reasoning",
  "Verbal Reasoning": "Verbal Reasoning",
  "Creative Arts": "Creative Arts",
  "Home Economics": "Home Economics",
  "Security Education": "Security Education",
  "Vocational Aptitude": "Vocational Aptitude",
  "Basic Science": "Basic Science",
  "Social Studies": "Social Studies",
  "Civic Education": "Civic Education",
  "Social Norms": "Social Norms",
  "Practical Life": "Practical Life",
};

export type SchoolLevel = "Primary" | "Nursery" | "Kindergarten" | "Playgroup";

const getSchoolLevel = (className?: string): SchoolLevel => {
  if (!className) return "Primary";
  const lower = className.toLowerCase().trim();
  if (lower.includes("kindergarten") || /\bkg\b/.test(lower)) {
    return "Kindergarten";
  }
  if (
    lower.includes("primary") ||
    (lower.includes("p") && /\d/.test(lower)) ||
    ["p1", "p2", "p3", "p4", "p5", "p6"].some((p) => lower.includes(p)) ||
    lower.includes("basic")
  ) {
    return "Primary";
  }
  if (
    lower.includes("nursery") ||
    lower.includes("n1") ||
    lower.includes("n2") ||
    lower.includes("n3") ||
    lower.includes("creche") ||
    lower.includes("toddler")
  ) {
    return "Nursery";
  }
  if (
    lower.includes("playgroup") ||
    lower.includes("play group") ||
    lower.includes("pre-school") ||
    lower.includes("preschool")
  ) {
    return "Playgroup";
  }
  return "Primary";
};

const getFullSchoolName = (school: SchoolSettings, className?: string): string => {
  const level = getSchoolLevel(className);
  const baseName = school.name.replace(/\s*SCHOOLS?\s*$/i, "").trim();
  return `${baseName} ${level}`;
};

const getRemark = (score: number): string => {
  if (score >= 80) return "Excellent";
  if (score >= 70) return "Very Good";
  if (score >= 60) return "Good";
  if (score >= 50) return "Satisfactory";
  if (score >= 45) return "Average";
  if (score > 0) return "Fair";
  return "Not graded";
};

const getRemarkPillColor = (remark: string): string => {
  const colors: Record<string, string> = {
    Excellent: "bg-emerald-600 text-white",
    "Very Good": "bg-blue-600 text-white",
    Good: "bg-cyan-600 text-white",
    Satisfactory: "bg-amber-600 text-white",
    Average: "bg-orange-600 text-white",
    Fair: "bg-rose-600 text-white",
    "Not graded": "bg-slate-400 text-white",
  };
  return colors[remark] || "bg-slate-500 text-white";
};

const generateClassAliases = (className?: string): string[] => {
  if (!className) return [];
  const raw = className.trim();
  const lower = raw.toLowerCase();
  const set = new Set<string>([raw, lower]);

  const numMatch = raw.match(/\d+/);
  const num = numMatch ? numMatch[0] : "";

  if (lower.includes("pri") || lower.includes("basic") || lower.startsWith("p")) {
    if (num) {
      set.add(`Primary ${num}`);
      set.add(`Primary${num}`);
      set.add(`Basic ${num}`);
      set.add(`Basic${num}`);
      set.add(`P${num}`);
      set.add(`P ${num}`);
      set.add(`Grade ${num}`);
    }
  }

  if (lower.includes("kg") || lower.includes("kindergarten")) {
    if (num) {
      set.add(`Kindergarten ${num}`);
      set.add(`KG ${num}`);
      set.add(`KG${num}`);
    } else {
      set.add("Kindergarten");
      set.add("KG");
      set.add("KG 1");
      set.add("KG 2");
    }
  }

  if (lower.includes("nur") || lower.includes("nursery")) {
    if (num) {
      set.add(`Nursery ${num}`);
      set.add(`NUR ${num}`);
      set.add(`N${num}`);
    } else {
      set.add("Nursery");
      set.add("Nursery 1");
      set.add("Nursery 2");
    }
  }

  if (lower.includes("playgroup") || lower.includes("play group") || lower.includes("creche") || lower.includes("toddler")) {
    set.add("Playgroup");
    set.add("Play Group");
    set.add("Creche");
    set.add("Toddler");
    set.add("Pre-School");
  }

  return Array.from(set);
};

// ─── DYNAMIC MULTI-STRATEGY CLASS TEACHER RESOLVER ───────────────────────────
const resolveClassTeacherName = async (
  studentId: string,
  className?: string,
  existingCard?: any,
  rawScores?: any[]
): Promise<string> => {
  // Strategy 1: Check existing report card
  if (existingCard) {
    const directTeacher =
      existingCard.class_teacher_name ||
      existingCard.teacher_name ||
      existingCard.class_teacher;
    if (directTeacher && directTeacher !== "Class Teacher" && directTeacher.trim() !== "") {
      return directTeacher.trim();
    }
  }

  // Strategy 2: Check raw scores uploaded
  if (rawScores && rawScores.length > 0) {
    for (const sc of rawScores) {
      const scTeacher = sc.teacher_name || sc.teacher || sc.class_teacher;
      if (scTeacher && scTeacher !== "Class Teacher" && scTeacher.trim() !== "") {
        return scTeacher.trim();
      }
    }
  }

  // Strategy 3: Check teacher_classes table with class aliases
  const aliases = generateClassAliases(className);
  if (aliases.length > 0) {
    try {
      const { data: tcRows, error: tcErr } = await supabase
        .from("teacher_classes")
        .select("teacher_id, class_name")
        .in("class_name", aliases);

      if (!tcErr && tcRows && tcRows.length > 0) {
        const teacherIds = tcRows.map((r: any) => r.teacher_id).filter(Boolean);
        if (teacherIds.length > 0) {
          const { data: profs } = await supabase
            .from("profiles")
            .select("id, full_name, display_name")
            .in("id", teacherIds);

          if (profs && profs.length > 0) {
            const found = profs[0].full_name || profs[0].display_name;
            if (found && found.trim()) return found.trim();
          }
        }
      }
    } catch (e) {
      console.warn("teacher_classes lookup error:", e);
    }

    // Strategy 4: Check classes table
    try {
      const { data: clsRows } = await supabase
        .from("classes")
        .select("name, class_teacher_id, teacher_id, class_teacher_name")
        .in("name", aliases);

      if (clsRows && clsRows.length > 0) {
        for (const cls of clsRows) {
          if (cls.class_teacher_name && cls.class_teacher_name.trim()) {
            return cls.class_teacher_name.trim();
          }
          const tId = cls.class_teacher_id || cls.teacher_id;
          if (tId) {
            const { data: teacherProf } = await supabase
              .from("profiles")
              .select("full_name, display_name")
              .eq("id", tId)
              .maybeSingle();

            if (teacherProf) {
              const name = teacherProf.full_name || teacherProf.display_name;
              if (name && name.trim()) return name.trim();
            }
          }
        }
      }
    } catch (e) {
      console.warn("classes lookup error:", e);
    }

    // Strategy 5: Query profiles directly where role = teacher
    try {
      const { data: teacherProfiles } = await supabase
        .from("profiles")
        .select("full_name, display_name, assigned_class, class, role")
        .eq("role", "teacher");

      if (teacherProfiles && teacherProfiles.length > 0) {
        const aliasLower = aliases.map((a) => a.toLowerCase().replace(/[\s_-]/g, ""));
        const matchedTeacher = teacherProfiles.find((tp: any) => {
          const target = (tp.assigned_class || tp.class || "").toLowerCase().replace(/[\s_-]/g, "");
          return target && aliasLower.includes(target);
        });

        if (matchedTeacher) {
          const name = matchedTeacher.full_name || matchedTeacher.display_name;
          if (name && name.trim()) return name.trim();
        }
      }
    } catch (e) {
      console.warn("teacher profiles lookup error:", e);
    }
  }

  // Strategy 6: Check creator profile on report_cards
  if (existingCard?.generated_by || existingCard?.teacher_id) {
    try {
      const uid = existingCard.generated_by || existingCard.teacher_id;
      const { data: creatorProf } = await supabase
        .from("profiles")
        .select("full_name, display_name")
        .eq("id", uid)
        .maybeSingle();

      if (creatorProf) {
        const name = creatorProf.full_name || creatorProf.display_name;
        if (name && name.trim()) return name.trim();
      }
    } catch (e) {
      console.warn("creator lookup error:", e);
    }
  }

  // Strategy 7: Check score uploaded_by
  if (rawScores && rawScores.length > 0) {
    for (const sc of rawScores) {
      const creatorId = sc.created_by || sc.uploaded_by || sc.teacher_id;
      if (creatorId) {
        try {
          const { data: scUser } = await supabase
            .from("profiles")
            .select("full_name, display_name")
            .eq("id", creatorId)
            .maybeSingle();

          if (scUser) {
            const name = scUser.full_name || scUser.display_name;
            if (name && name.trim()) return name.trim();
          }
        } catch {}
      }
    }
  }

  return "Class Teacher";
};

const buildReportSubjectRows = (scores: SubjectScore[]): SubjectScore[] => {
  const hasScore = (s: SubjectScore) =>
    (Number(s.ca) || 0) > 0 ||
    (Number(s.exam) || 0) > 0 ||
    (Number(s.total) || 0) > 0;

  const byName = new Map<string, SubjectScore>();
  for (const s of scores) {
    if (!s?.subject || !hasScore(s)) continue;
    const name = normalizeSubjectName(s.subject);
    const existing = byName.get(name);
    if (!existing || (Number(s.total) || 0) > (Number(existing.total) || 0)) {
      byName.set(name, {
        ...s,
        subject: name,
        remark: s.remark || getRemark(s.total),
      });
    }
  }

  return Array.from(byName.values())
    .sort((a, b) => {
      const oa = SUBJECT_ORDER[a.subject] ?? 999;
      const ob = SUBJECT_ORDER[b.subject] ?? 999;
      if (oa !== ob) return oa - ob;
      return a.subject.localeCompare(b.subject);
    })
    .map((s) => ({
      ...s,
      subject_display: SUBJECT_DISPLAY_NAMES[s.subject] ?? s.subject_display ?? s.subject,
    }));
};

const generateRatings = (averageScore: number) => {
  const baseRating = (avg: number): number => {
    if (avg >= 80) return 5;
    if (avg >= 70) return 4;
    if (avg >= 60) return 3;
    if (avg >= 50) return 2;
    return 1;
  };
  const base = baseRating(averageScore);
  return {
    affective: AFFECTIVE_DOMAIN.map((item, index) => ({
      ...item,
      rating: Math.min(5, Math.max(1, base + (index % 2 === 0 ? 1 : 0) - 1)),
    })),
    psychomotor: PSYCHOMOTOR_SKILLS.map((item, index) => ({
      ...item,
      rating: Math.min(5, Math.max(1, base + (index % 3 === 0 ? 1 : 0) - 1)),
    })),
  };
};

function StarRating({ rating, max = 5 }: { rating: number; max?: number }) {
  return (
    <div className="flex items-center gap-[2px]">
      {Array.from({ length: max }, (_, i) => (
        <Star
          key={i}
          className={cn(
            "h-2.5 w-2.5 print:h-[9px] print:w-[9px]",
            i < rating ? "fill-amber-400 text-amber-500" : "fill-slate-200 text-slate-200"
          )}
        />
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// ADMIN REPORT CARD PREVIEW CONTENT
// ═══════════════════════════════════════════════════════════════
function AdminReportPreviewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const printRef = useRef<HTMLDivElement>(null);

  const studentId = searchParams.get("studentId");
  const paramTerm = searchParams.get("term") || "First";
  const paramYear = searchParams.get("year") || `${new Date().getFullYear()}/${new Date().getFullYear() + 1}`;

  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState<SchoolSettings>(DEFAULT_SCHOOL);
  const [student, setStudent] = useState<any>(null);
  const [subjects, setSubjects] = useState<SubjectScore[]>([]);
  const [totalScore, setTotalScore] = useState(0);
  const [averageScore, setAverageScore] = useState(0);
  const [overallRemark, setOverallRemark] = useState("");
  const [teacherComment, setTeacherComment] = useState("");
  const [principalComment, setPrincipalComment] = useState("");
  const [classTeacher, setClassTeacher] = useState("");
  const [resumptionDate, setResumptionDate] = useState<string | null>(null);

  const [editingTeacher, setEditingTeacher] = useState(false);
  const [editingPrincipal, setEditingPrincipal] = useState(false);
  const [tempTeacherComment, setTempTeacherComment] = useState("");
  const [tempPrincipalComment, setTempPrincipalComment] = useState("");
  const [generatingComments, setGeneratingComments] = useState(false);

  // ─── Single-Page A4 Printing Engine ──────────────────────────────────────
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Terminal_Report_${student?.display_name || "Student"}_${paramTerm}_${paramYear}`,
    pageStyle: `
      @page {
        size: A4 portrait;
        margin: 4mm;
      }
      @media print {
        html, body {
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
          page-break-inside: avoid !important;
          break-inside: avoid !important;
          width: 100% !important;
          max-height: 288mm !important;
          overflow: hidden !important;
        }
      }
    `,
  });

  // ─── Fetch Next Term Resumption Date ──────────────────────────────────────
  const fetchResumptionDate = useCallback(async (currentTerm?: string, currentSession?: string) => {
    try {
      const { data: sysSetting } = await supabase
        .from("system_settings")
        .select("value")
        .eq("key", "next_term_date")
        .maybeSingle();

      if (sysSetting?.value) return sysSetting.value;

      if (currentSession) {
        const termCodeLower = (currentTerm || "first").toLowerCase();
        const nextTermMap: Record<string, string[]> = {
          first: ["second", "2nd", "Second", "second_term"],
          second: ["third", "3rd", "Third", "third_term"],
          third: ["first", "1st", "First", "first_term"],
        };
        const targetNextCodes = nextTermMap[termCodeLower] || ["second", "Second"];
        const { data: nextTermRow } = await supabase
          .from("terms")
          .select("start_date")
          .eq("session_year", currentSession)
          .in("term_code", targetNextCodes)
          .maybeSingle();

        if (nextTermRow?.start_date) return nextTermRow.start_date;
      }

      const { data: schoolSet } = await supabase
        .from("school_settings")
        .select("next_term_resume, next_term_resumption_date, next_term_start")
        .maybeSingle();

      if (schoolSet) {
        return schoolSet.next_term_resume || schoolSet.next_term_resumption_date || schoolSet.next_term_start || null;
      }
    } catch (err) {
      console.warn("Error fetching resumption date:", err);
    }
    return null;
  }, []);

  // ─── Load School Settings ──────────────────────────────────────────────────
  const loadSchoolSettings = useCallback(async () => {
    try {
      const { data } = await supabase.from("school_settings").select("*").maybeSingle();
      if (data) {
        setSchool({
          name: data.school_name || DEFAULT_SCHOOL.name,
          address: data.school_address || DEFAULT_SCHOOL.address,
          phone: data.school_phone || DEFAULT_SCHOOL.phone,
          email: data.school_email || DEFAULT_SCHOOL.email,
          logo_url: data.logo_path,
          motto: data.school_motto || DEFAULT_SCHOOL.motto,
          next_term_resume: data.next_term_resume || data.next_term_start || data.next_term_resume_date || null,
        });
      }
    } catch (error) {
      console.error("Error loading school settings:", error);
    }
  }, []);

  // ─── Generate & Save Principal Remark Following Exact Average ─────────────
  const generateAndSavePrincipalComment = useCallback(
    async (std: any, subjs: SubjectScore[], avg: number) => {
      if (!std || subjs.length === 0 || !studentId) return;
      setGeneratingComments(true);
      const studentName = std.display_name || std.full_name || "Student";

      try {
        let finalComment = "";

        try {
          const subjectsForApi = subjs.map((s) => ({ name: s.subject, score: s.total }));
          const response = await fetch("/api/generate-comments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              studentName: studentName.split(" ")[0],
              averageScore: Math.round(avg),
              subjects: subjectsForApi,
              className: std.class,
              gender: std.gender || "male",
            }),
          });

          if (response.ok) {
            const data = await response.json();
            finalComment = data.principal_comment || data.comment || "";
          }
        } catch {
          // Graceful fallback to local tiered engine if endpoint is offline
        }

        // Strictly guarantee that remark correlates with the exact average score
        if (!finalComment || finalComment.trim() === "") {
          finalComment = getHeadTeacherComment(avg, studentName);
        }

        const { error: saveError } = await supabase.from("report_cards").upsert(
          {
            student_id: std.id,
            term: paramTerm,
            session_year: paramYear,
            principal_comment: finalComment,
            class: std.class,
            average: Math.round(avg),
            status: "generated",
          },
          { onConflict: "student_id,term,session_year" }
        );

        if (!saveError) {
          setPrincipalComment(finalComment);
          setTempPrincipalComment(finalComment);
        }
      } catch (err) {
        console.error("Error in generating comment:", err);
      } finally {
        setGeneratingComments(false);
      }
    },
    [studentId, paramTerm, paramYear]
  );

  // ─── Load Student Record, Scores & Teacher ─────────────────────────────────
  const loadScores = useCallback(async () => {
    if (!studentId) {
      toast.error("No student ID provided");
      setLoading(false);
      return;
    }
    setLoading(true);
    setSubjects([]);
    setTotalScore(0);
    setAverageScore(0);

    try {
      const { data: sd } = await supabase.from("profiles").select("*").eq("id", studentId).single();
      if (!sd) {
        toast.error("Student not found");
        setLoading(false);
        return;
      }
      setStudent(sd);

      const dynamicResume = await fetchResumptionDate(paramTerm, paramYear);
      if (dynamicResume) setResumptionDate(dynamicResume);

      const { data: scores } = await supabase
        .from("primary_scores")
        .select("*")
        .eq("student_id", studentId)
        .eq("term", paramTerm)
        .eq("academic_year", paramYear);

      const { data: existingCard } = await supabase
        .from("report_cards")
        .select("*")
        .eq("student_id", studentId)
        .eq("term", paramTerm)
        .eq("session_year", paramYear)
        .maybeSingle();

      // Resolve Real Teacher Name using Multi-Strategy Engine
      const resolvedTeacher = await resolveClassTeacherName(studentId, sd.class, existingCard, scores || []);
      setClassTeacher(resolvedTeacher);

      if (!scores || scores.length === 0) {
        setLoading(false);
        return;
      }

      const processed: SubjectScore[] = scores.map((s: any) => {
        const ca = Number(s.ca_score) || 0;
        const exam = Number(s.exam_score) || 0;
        const total = ca + exam;
        const canonicalName = normalizeSubjectName(s.subject);
        return {
          subject: canonicalName,
          subject_display: canonicalName,
          ca,
          exam,
          total,
          remark: s.remark || getRemark(total),
        };
      });

      const sortedSubjects = buildReportSubjectRows(processed);
      setSubjects(sortedSubjects);
      const total = sortedSubjects.reduce((sum, s) => sum + s.total, 0);
      const avg = sortedSubjects.length > 0 ? total / sortedSubjects.length : 0;

      setTotalScore(total);
      setAverageScore(avg);
      setOverallRemark(getRemark(avg));

      // Handle Teacher and Principal Comments
      const studentFullName = sd.display_name || sd.full_name || "Student";
      const fallbackTeacher = getClassTeacherComment(avg, studentFullName);

      if (existingCard) {
        setTeacherComment(existingCard.teacher_comment || fallbackTeacher);
        if (existingCard.principal_comment && existingCard.principal_comment.trim() !== "") {
          setPrincipalComment(existingCard.principal_comment);
          setTempPrincipalComment(existingCard.principal_comment);
        } else {
          await generateAndSavePrincipalComment(sd, sortedSubjects, avg);
        }
      } else {
        setTeacherComment(fallbackTeacher);
        await generateAndSavePrincipalComment(sd, sortedSubjects, avg);
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to load report data");
    } finally {
      setLoading(false);
    }
  }, [studentId, paramTerm, paramYear, generateAndSavePrincipalComment, fetchResumptionDate]);

  useEffect(() => {
    loadSchoolSettings();
  }, [loadSchoolSettings]);

  useEffect(() => {
    loadScores();
  }, [loadScores]);

  // ─── Manual System Comment Regeneration ──────────────────────────────────
  const handleRegeneratePrincipal = useCallback(async () => {
    if (!student || subjects.length === 0) return;
    await generateAndSavePrincipalComment(student, subjects, averageScore);
    toast.success("Principal comment generated to match term average!");
  }, [student, subjects, averageScore, generateAndSavePrincipalComment]);

  // ─── Manual Save Remarks ───────────────────────────────────────────────────
  const handleSaveTeacherComment = async () => {
    if (!studentId) return;
    try {
      const targetComment = tempTeacherComment || teacherComment;
      const { error } = await supabase.from("report_cards").upsert(
        {
          student_id: studentId,
          term: paramTerm,
          session_year: paramYear,
          teacher_comment: targetComment,
          class: student?.class,
          status: "generated",
        },
        { onConflict: "student_id,term,session_year" }
      );

      if (error) throw error;
      setTeacherComment(targetComment);
      setEditingTeacher(false);
      toast.success("Teacher comment saved!");
    } catch (error) {
      console.error("Error saving teacher comment:", error);
      toast.error("Failed to save comment");
    }
  };

  const handleSavePrincipalComment = async () => {
    if (!studentId) return;
    try {
      const targetComment = tempPrincipalComment || principalComment;
      const { error } = await supabase.from("report_cards").upsert(
        {
          student_id: studentId,
          term: paramTerm,
          session_year: paramYear,
          principal_comment: targetComment,
          class: student?.class,
          status: "generated",
        },
        { onConflict: "student_id,term,session_year" }
      );

      if (error) throw error;
      setPrincipalComment(targetComment);
      setEditingPrincipal(false);
      toast.success("Principal comment saved!");
    } catch (error) {
      console.error("Error saving principal comment:", error);
      toast.error("Failed to save comment");
    }
  };

  const ratings = generateRatings(averageScore);
  const fullSchoolName = getFullSchoolName(school, student?.class);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] p-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-sm text-gray-500 font-medium">Loading live report card…</p>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-[60vh] p-4">
        <FileX className="h-10 w-10 text-red-600" />
        <p className="text-red-600 font-medium text-sm text-center">Student record not found.</p>
        <Button onClick={() => router.back()} size="sm">Go Back</Button>
      </div>
    );
  }

  const fullName = student.display_name || student.full_name || "Student";
  const fmtAvg = averageScore.toFixed(1);
  const totalMarksObtained = totalScore;
  const totalMarksObtainable = subjects.length * MAX_SCORE_PER_SUBJECT;
  const bestSubject = subjects.length > 0 ? subjects.reduce((a, b) => (a.total > b.total ? a : b)) : null;
  const worstSubject = subjects.length > 0 ? subjects.reduce((a, b) => (a.total < b.total ? a : b)) : null;

  const getResumeDateString = () => {
    const rawDate = resumptionDate || school.next_term_resume;
    if (rawDate) {
      try {
        const d = new Date(rawDate);
        if (!isNaN(d.getTime())) {
          return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
        }
      } catch {}
      return rawDate;
    }
    const nextTermDate = new Date();
    nextTermDate.setDate(nextTermDate.getDate() + 84);
    return nextTermDate.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  };

  const nextTermFormatted = getResumeDateString();
  const guaranteedPrincipalRemark = principalComment || getHeadTeacherComment(averageScore, fullName);
  const guaranteedTeacherRemark = teacherComment || getClassTeacherComment(averageScore, fullName);

  return (
    <div className="w-full max-w-5xl mx-auto px-2 sm:px-4 md:px-6 py-3 sm:py-4 pb-20 print:p-0 print:max-w-none bg-slate-100 print:bg-white min-h-screen">
      
      {/* ═══ ADMIN TOOLBAR (NO-PRINT) ═══ */}
      <div className="no-print bg-white rounded-xl border border-gray-200 shadow-sm p-3 sm:p-4 mb-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-base sm:text-lg font-bold text-gray-800 flex items-center gap-1.5">
              <span>Terminal Report Card Preview</span>
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {fullName} &bull; {paramTerm} Term &bull; {paramYear}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => router.back()} className="h-8 text-xs px-2.5 gap-1">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </Button>
            {subjects.length > 0 && (
              <Button onClick={handlePrint} className="h-8 bg-blue-700 hover:bg-blue-800 text-white text-xs px-3.5 gap-1.5 shadow-sm">
                <Printer className="h-3.5 w-3.5" />
                <span>Print / Download PDF</span>
              </Button>
            )}
          </div>
        </div>

        {subjects.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-2.5 flex items-center gap-2.5">
            <ClipboardCheck className="h-4 w-4 text-blue-700 shrink-0" />
            <div className="flex-1 min-w-0 text-xs text-blue-900">
              <span className="font-bold">Assigned Class Teacher:</span> {classTeacher} &bull; <span className="text-blue-700">Class: {student?.class || "N/A"}</span>
            </div>
          </div>
        )}
      </div>

      {/* Empty State */}
      {subjects.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm py-12 px-4 text-center">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-3">
            <FileX className="h-8 w-8 text-gray-400" />
          </div>
          <h2 className="text-base font-bold text-gray-800 mb-1">No Scores Recorded</h2>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            {fullName} has no scores recorded for {paramTerm} Term, {paramYear}. Enter scores in the broadsheet first.
          </p>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/*  STANDARDIZED REPORT CARD CERTIFICATE (SINGLE PAGE A4 COMPLIANT)*/}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {subjects.length > 0 && (
        <div ref={printRef} className="print-card font-sans">
          <div className="bg-white w-full shadow-2xl print:shadow-none border border-slate-200 print:border-none relative overflow-hidden">
            
            {/* Elegant Double Border Accent */}
            <div className="absolute inset-0 border-[3px] border-blue-900 pointer-events-none" style={{ zIndex: 30 }} />
            <div className="absolute inset-[4px] border border-blue-700/40 pointer-events-none" style={{ zIndex: 30 }} />

            {/* Watermark Crest */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden" style={{ zIndex: 1 }} aria-hidden="true">
              {school.logo_url ? (
                <img
                  src={school.logo_url}
                  alt=""
                  className="w-[360px] h-[360px] object-contain"
                  style={{ opacity: 0.05, filter: "grayscale(30%)" }}
                  draggable={false}
                />
              ) : (
                <School className="w-[300px] h-[300px] text-blue-900" style={{ opacity: 0.04 }} />
              )}
            </div>

            <div className="relative p-4 sm:p-5 print:p-3 space-y-2.5" style={{ zIndex: 2 }}>
              
              {/* 1. INSTITUTION HEADER */}
              <div className="flex items-center gap-3.5 pb-1 border-b border-blue-100">
                <div className="shrink-0 w-16 h-16 sm:w-20 sm:h-20 print:w-16 print:h-16 border border-blue-200 rounded-lg flex items-center justify-center bg-white p-1.5 shadow-sm">
                  {school.logo_url ? (
                    <img src={school.logo_url} alt="School Logo" className="w-full h-full object-contain" />
                  ) : (
                    <School className="h-8 w-8 text-blue-900" />
                  )}
                </div>

                <div className="flex-1 text-center min-w-0">
                  <h1 className="text-xl sm:text-2xl print:text-xl font-black text-blue-950 tracking-tight uppercase leading-none">
                    {fullSchoolName}
                  </h1>
                  <p className="text-[10px] print:text-[9px] text-slate-600 mt-1 flex items-center justify-center gap-1">
                    <MapPin className="h-2.5 w-2.5 text-blue-700 shrink-0" />
                    <span>{school.address}</span>
                  </p>
                  <div className="flex items-center justify-center gap-3 mt-0.5 text-[9px] print:text-[8.5px] text-slate-500 font-medium">
                    <span className="flex items-center gap-1"><Mail className="h-2.5 w-2.5 text-blue-700" />{school.email}</span>
                    <span className="flex items-center gap-1"><Phone className="h-2.5 w-2.5 text-blue-700" />{school.phone}</span>
                  </div>
                  {school.motto && (
                    <div className="mt-1 inline-block">
                      <span className="text-[9.5px] print:text-[8.5px] italic text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-0.5 rounded-full font-semibold">
                        &ldquo;{school.motto}&rdquo;
                      </span>
                    </div>
                  )}
                </div>

                <div className="shrink-0 w-16 h-20 sm:w-20 sm:h-24 print:w-16 print:h-20 border-2 border-blue-900 rounded bg-slate-50 overflow-hidden shadow-sm flex items-center justify-center">
                  {student?.photo_url ? (
                    <img src={student.photo_url} alt={fullName} className="w-full h-full object-cover object-top" />
                  ) : (
                    <User className="h-9 w-9 text-slate-300" />
                  )}
                </div>
              </div>

              {/* 2. REPORT CARD TITLE & STUDENT PROFILE STRIP */}
              <div className="bg-slate-50 border border-blue-200 rounded-md overflow-hidden shadow-xs">
                <div className="bg-blue-900 text-white text-center py-1 px-2">
                  <h2 className="text-xs sm:text-[13px] print:text-[11.5px] font-black uppercase tracking-wider">
                    CONTINUOUS ASSESSMENT REPORT SHEET
                  </h2>
                </div>
                <div className="p-2 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-[10px] print:text-[9.5px]">
                  <div>
                    <span className="text-blue-900 font-bold block text-[8px] uppercase tracking-wide">Student Name</span>
                    <span className="font-extrabold text-slate-900 truncate block">{fullName}</span>
                  </div>
                  <div>
                    <span className="text-blue-900 font-bold block text-[8px] uppercase tracking-wide">Admission No</span>
                    <span className="font-extrabold text-slate-900 block">{student.admission_number || student.vin_id || "—"}</span>
                  </div>
                  <div>
                    <span className="text-blue-900 font-bold block text-[8px] uppercase tracking-wide">Class</span>
                    <span className="font-extrabold text-slate-900 block">{student.class || "—"}</span>
                  </div>
                  <div>
                    <span className="text-blue-900 font-bold block text-[8px] uppercase tracking-wide">Term</span>
                    <span className="font-extrabold text-slate-900 block">{paramTerm} Term</span>
                  </div>
                  <div>
                    <span className="text-blue-900 font-bold block text-[8px] uppercase tracking-wide">Session</span>
                    <span className="font-extrabold text-slate-900 block">{paramYear}</span>
                  </div>
                  <div>
                    <span className="text-blue-900 font-bold block text-[8px] uppercase tracking-wide">Class Teacher</span>
                    <span className="font-extrabold text-slate-900 truncate block">{classTeacher}</span>
                  </div>
                </div>
              </div>

              {/* 3. PERFORMANCE SUMMARY BANNER */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="bg-blue-50/90 border border-blue-200 rounded p-1.5 shadow-2xs">
                  <span className="text-[8.5px] font-bold uppercase text-blue-800 tracking-wider block">Total Marks</span>
                  <div className="flex items-baseline justify-center gap-1 mt-0.5">
                    <span className="text-base print:text-sm font-black text-blue-950">{totalMarksObtained}</span>
                    <span className="text-[9px] text-blue-600 font-bold">/ {totalMarksObtainable}</span>
                  </div>
                </div>

                <div className="bg-indigo-50/90 border border-indigo-200 rounded p-1.5 shadow-2xs">
                  <span className="text-[8.5px] font-bold uppercase text-indigo-800 tracking-wider block">Term Average</span>
                  <div className="flex items-baseline justify-center gap-1 mt-0.5">
                    <span className="text-base print:text-sm font-black text-indigo-950">{fmtAvg}%</span>
                  </div>
                </div>

                <div className="bg-emerald-50/90 border border-emerald-200 rounded p-1.5 shadow-2xs">
                  <span className="text-[8.5px] font-bold uppercase text-emerald-800 tracking-wider block">Overall Standing</span>
                  <div className="flex items-center justify-center gap-1 mt-0.5">
                    <span className="text-xs print:text-[11px] font-black text-emerald-900 uppercase">
                      {overallRemark}
                    </span>
                  </div>
                </div>

                <div className="bg-amber-50/90 border border-amber-200 rounded p-1.5 shadow-2xs">
                  <span className="text-[8.5px] font-bold uppercase text-amber-800 tracking-wider block">Next Term Resumes</span>
                  <div className="flex items-center justify-center gap-1 mt-0.5">
                    <CalendarDays className="h-3 w-3 text-amber-700" />
                    <span className="text-xs print:text-[11px] font-black text-amber-950">{nextTermFormatted}</span>
                  </div>
                </div>
              </div>

              {/* 4. MAIN BODY: ACADEMIC SCORES & BEHAVIORAL DOMAINS */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 print:grid-cols-12 items-stretch">
                
                {/* ─── LEFT: ACADEMIC SUBJECT PERFORMANCE (NO GRADE COLUMN) ─── */}
                <div className="lg:col-span-7 print:col-span-7 border-2 border-blue-900 rounded-md overflow-hidden bg-white flex flex-col justify-between shadow-2xs">
                  <table className="w-full text-[10px] print:text-[9.5px]">
                    <thead>
                      <tr className="bg-blue-900 text-white font-extrabold uppercase text-[8.5px] tracking-wider text-center">
                        <th className="px-2 py-1.5 text-left w-auto">Subject</th>
                        <th className="px-1 py-1.5 w-10">CA (40)</th>
                        <th className="px-1 py-1.5 w-12">Exam (60)</th>
                        <th className="px-1 py-1.5 w-12">Total</th>
                        <th className="px-2 py-1.5 text-center w-24">Remark</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-50">
                      {subjects.map((s, i) => (
                        <tr key={i} className={cn("transition-colors", i % 2 === 0 ? "bg-white" : "bg-slate-50/80")}>
                          <td className="px-2 py-1 font-bold text-slate-800 border-r border-blue-50 leading-tight">
                            {s.subject_display || s.subject}
                          </td>
                          <td className="px-1 py-1 text-center font-semibold text-slate-600 tabular-nums border-r border-blue-50">
                            {s.ca}
                          </td>
                          <td className="px-1 py-1 text-center font-semibold text-slate-600 tabular-nums border-r border-blue-50">
                            {s.exam}
                          </td>
                          <td className="px-1 py-1 text-center font-black tabular-nums border-r border-blue-50">
                            <span className={cn(
                              "inline-block px-1 rounded font-black",
                              s.total >= 70 ? "text-emerald-700 bg-emerald-50" :
                              s.total >= 50 ? "text-blue-800 bg-blue-50" : "text-rose-700 bg-rose-50"
                            )}>
                              {s.total}
                            </span>
                          </td>
                          <td className="px-2 py-1 text-center">
                            <span className={cn(
                              "inline-block px-2 py-[1px] rounded-full text-[8px] font-bold tracking-wide uppercase",
                              getRemarkPillColor(s.remark)
                            )}>
                              {s.remark}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-blue-100/80 font-black border-t-2 border-blue-900 text-blue-950 text-[10px] print:text-[9px]">
                        <td className="px-2 py-1.5 uppercase tracking-wide border-r border-blue-200">Summary Totals</td>
                        <td colSpan={2} className="px-1 py-1.5 text-center text-slate-600 font-bold text-[8.5px] border-r border-blue-200">
                          Avg: {fmtAvg}%
                        </td>
                        <td className="px-1 py-1.5 text-center font-black text-blue-900 text-[11px] border-r border-blue-200">{totalScore}</td>
                        <td className="px-2 py-1.5 text-center text-[9px] uppercase font-black text-blue-900">{overallRemark}</td>
                      </tr>
                    </tfoot>
                  </table>

                  {/* Highest / Lowest Subject Indicator Ribbon */}
                  {(bestSubject || worstSubject) && (
                    <div className="bg-slate-50 border-t border-blue-100 p-1.5 grid grid-cols-2 text-[8.5px]">
                      {bestSubject && (
                        <div className="flex items-center gap-1 text-emerald-800">
                          <TrendingUp className="h-3 w-3 text-emerald-600 shrink-0" />
                          <span className="font-semibold truncate">
                            <strong>Strongest:</strong> {bestSubject.subject_display || bestSubject.subject} ({bestSubject.total}%)
                          </span>
                        </div>
                      )}
                      {worstSubject && (
                        <div className="flex items-center gap-1 text-rose-800 justify-end">
                          <TrendingDown className="h-3 w-3 text-rose-600 shrink-0" />
                          <span className="font-semibold truncate">
                            <strong>Focus Area:</strong> {worstSubject.subject_display || worstSubject.subject} ({worstSubject.total}%)
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* ─── RIGHT: BEHAVIORAL DOMAINS & SKILLS RATINGS (5 COLS) ─── */}
                <div className="lg:col-span-5 print:col-span-5 flex flex-col gap-2">
                  
                  <div className="border-2 border-blue-900 rounded-md overflow-hidden bg-white shadow-2xs">
                    <div className="bg-blue-900 text-white font-extrabold text-[8.5px] uppercase tracking-wider text-center py-1">
                      Behavioral Assessment &amp; Psychomotor Development
                    </div>

                    <div className="p-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[9px] print:text-[8.5px]">
                      <div>
                        <div className="border-b border-blue-200 pb-0.5 mb-1 font-bold text-blue-900 uppercase text-[8px]">
                          Affective Traits
                        </div>
                        <div className="space-y-1">
                          {ratings.affective.map((item) => (
                            <div key={item.id} className="flex justify-between items-center">
                              <span className="text-slate-700 font-medium truncate pr-1">{item.name}</span>
                              <StarRating rating={item.rating} />
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="border-b border-blue-200 pb-0.5 mb-1 font-bold text-blue-900 uppercase text-[8px]">
                          Psychomotor Skills
                        </div>
                        <div className="space-y-1">
                          {ratings.psychomotor.map((item) => (
                            <div key={item.id} className="flex justify-between items-center">
                              <span className="text-slate-700 font-medium truncate pr-1">{item.name}</span>
                              <StarRating rating={item.rating} />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border border-blue-200 rounded-md bg-white p-2 shadow-2xs">
                    <div className="grid grid-cols-2 gap-2 text-[8px] print:text-[7.5px]">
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

              {/* 5. OFFICIAL REMARKS & ENDORSEMENTS (TIERED TO AVERAGE SCORE) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 print:grid-cols-2 pt-0.5">
                
                {/* Class Teacher Endorsement */}
                <div className="border border-purple-200 rounded-md bg-purple-50/20 p-2 flex flex-col justify-between min-h-[90px] shadow-2xs">
                  <div>
                    <div className="flex items-center justify-between pb-1 border-b border-purple-100">
                      <span className="text-[9px] font-extrabold uppercase text-purple-900 flex items-center gap-1">
                        <FileText className="h-2.5 w-2.5 text-purple-600" />
                        Class Teacher&apos;s Appraisal
                      </span>
                      <div className="no-print">
                        {!editingTeacher ? (
                          <button
                            onClick={() => {
                              setTempTeacherComment(teacherComment || guaranteedTeacherRemark);
                              setEditingTeacher(true);
                            }}
                            className="p-1 text-purple-700 hover:text-purple-900 hover:bg-purple-100 rounded text-[9px] flex items-center gap-0.5 font-semibold"
                          >
                            <Edit3 className="h-2.5 w-2.5" /> Edit
                          </button>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button onClick={handleSaveTeacherComment} className="px-1.5 py-0.5 bg-emerald-600 text-white rounded text-[8px] font-bold">Save</button>
                            <button onClick={() => setEditingTeacher(false)} className="px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded text-[8px]">Cancel</button>
                          </div>
                        )}
                      </div>
                    </div>

                    {editingTeacher ? (
                      <Textarea
                        value={tempTeacherComment}
                        onChange={(e) => setTempTeacherComment(e.target.value)}
                        className="text-[9px] mt-1 h-12 border-purple-200 focus-visible:ring-1 focus-visible:ring-purple-400 bg-white"
                        placeholder="Write class teacher's comment..."
                      />
                    ) : (
                      <p className="text-[9.5px] print:text-[9px] italic text-slate-800 leading-snug mt-1.5">
                        &ldquo;{guaranteedTeacherRemark}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="pt-2 mt-1 border-t border-purple-100 flex items-center justify-between text-[8px] text-purple-950 font-bold">
                    <span>Teacher: {classTeacher}</span>
                    <span className="text-slate-400">Signature: _______________</span>
                  </div>
                </div>

                {/* Head Teacher / Principal Endorsement (Strictly matches average) */}
                <div className="border border-blue-200 rounded-md bg-blue-50/20 p-2 flex flex-col justify-between min-h-[90px] shadow-2xs">
                  <div>
                    <div className="flex items-center justify-between pb-1 border-b border-blue-100">
                      <span className="text-[9px] font-extrabold uppercase text-blue-900 flex items-center gap-1">
                        <ClipboardCheck className="h-2.5 w-2.5 text-blue-700" />
                        Head Teacher / Principal&apos;s Decision
                      </span>
                      <div className="no-print flex items-center gap-1">
                        {!editingPrincipal ? (
                          <>
                            <button
                              onClick={handleRegeneratePrincipal}
                              disabled={generatingComments}
                              className="p-1 text-blue-700 hover:text-blue-900 hover:bg-blue-100 rounded text-[9px] flex items-center gap-0.5 font-semibold"
                            >
                              {generatingComments ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <RotateCcw className="h-2.5 w-2.5" />}
                              Generate Remark
                            </button>
                            <button
                              onClick={() => {
                                setTempPrincipalComment(principalComment || guaranteedPrincipalRemark);
                                setEditingPrincipal(true);
                              }}
                              className="p-1 text-blue-700 hover:text-blue-900 hover:bg-blue-100 rounded text-[9px] flex items-center gap-0.5 font-semibold"
                            >
                              <Edit3 className="h-2.5 w-2.5" /> Edit
                            </button>
                          </>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button onClick={handleSavePrincipalComment} className="px-1.5 py-0.5 bg-emerald-600 text-white rounded text-[8px] font-bold">Save</button>
                            <button onClick={() => setEditingPrincipal(false)} className="px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded text-[8px]">Cancel</button>
                          </div>
                        )}
                      </div>
                    </div>

                    {editingPrincipal ? (
                      <Textarea
                        value={tempPrincipalComment}
                        onChange={(e) => setTempPrincipalComment(e.target.value)}
                        className="text-[9px] mt-1 h-12 border-blue-200 focus-visible:ring-1 focus-visible:ring-blue-400 bg-white"
                        placeholder="Write principal's comment..."
                      />
                    ) : (
                      <p className="text-[9.5px] print:text-[9px] italic text-slate-800 leading-snug mt-1.5">
                        &ldquo;{guaranteedPrincipalRemark}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="pt-2 mt-1 border-t border-blue-100 flex items-center justify-between text-[8px] text-blue-950 font-bold">
                    <span>Head of School: Verified</span>
                    <span className="text-slate-400">Stamp &amp; Signature: _______________</span>
                  </div>
                </div>
              </div>

              {/* 6. AUTHENTICATION FOOTER STRIP */}
              <div className="pt-1 border-t border-slate-200 text-[8px] print:text-[7.5px] text-slate-500 flex items-center justify-between">
                <span>Official Document of {school.name}</span>
                <span className="font-semibold text-blue-900">&bull; Result Valid with Official School Stamp &bull;</span>
                <span>Generated: {new Date().toLocaleDateString("en-GB")}</span>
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
  );
}

export default function AdminReportPreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <AdminReportPreviewContent />
    </Suspense>
  );
}