import { useState } from "react";
import {
  GraduationCap,
  Users,
  BookOpen,
  Loader2,
  BrainCircuit,
  MessageSquare,
  ClipboardCheck,
  FileBarChart,
  Sparkles,
  Zap,
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import TranscriptInput, { type TranscriptData } from "./components/TranscriptInput";
import ChatPanel from "./components/ChatPanel";
import TestPanel, { type Question } from "./components/TestPanel";
import ReportCard from "./components/ReportCard";
import RevisionKit from "./components/RevisionKit";
import TeacherDashboard from "./components/TeacherDashboard";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type Mode = "student" | "teacher";
type StudentTab = "chat" | "test" | "report" | "revision";

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

interface ReportResult {
  score: number;
  total: number;
  weakTopics: string[];
  strongTopics: string[];
  recommendations: string[];
  questionFeedback: Array<{
    questionIndex: number;
    wasCorrect: boolean;
    studentAnswer: string;
    correctAnswer: string;
    feedback: string;
  }>;
  revisionSheet: string;
  flashCards: Array<{ front: string; back: string }>;
}

export default function App() {
  const [mode, setMode] = useState<Mode>("student");
  const [transcript, setTranscript] = useState<TranscriptData | null>(null);

  // Student state
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<number[]>([]);
  const [report, setReport] = useState<ReportResult | null>(null);
  const [studentTab, setStudentTab] = useState<StudentTab>("chat");
  const [studentLoading, setStudentLoading] = useState<string | null>(null);

  // Teacher state
  const [teacherResult, setTeacherResult] = useState<any>(null);
  const [teacherLoading, setTeacherLoading] = useState(false);

  const resetStudent = () => {
    setChatMessages([]);
    setQuestions([]);
    setAnswers([]);
    setReport(null);
    setStudentTab("chat");
  };

  const handleGenerateTest = async () => {
    if (!transcript) return;
    setStudentLoading("test");
    setReport(null);
    setAnswers([]);
    try {
      const res = await fetch("/api/generate-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: transcript.fullText,
          chatHistory: chatMessages,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setQuestions(data.questions || []);
      setAnswers(new Array(data.questions?.length || 0).fill(-1));
      setStudentTab("test");
    } catch (e: any) {
      alert("Error generating test: " + e.message);
    } finally {
      setStudentLoading(null);
    }
  };

  const handleSubmitTest = async () => {
    if (!transcript || questions.length === 0) return;
    setStudentLoading("submit");
    try {
      const res = await fetch("/api/submit-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: transcript.fullText,
          questions,
          answers,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setReport({
        score: data.score || 0,
        total: data.total || questions.length,
        weakTopics: data.weakTopics || [],
        strongTopics: data.strongTopics || [],
        recommendations: data.recommendations || [],
        questionFeedback: data.questionFeedback || [],
        revisionSheet: data.revisionSheet || "",
        flashCards: data.flashCards || [],
      });
      setStudentTab("report");
    } catch (e: any) {
      alert("Error evaluating test: " + e.message);
    } finally {
      setStudentLoading(null);
    }
  };

  const handleAnalyzeLecture = async () => {
    if (!transcript) return;
    setTeacherLoading(true);
    try {
      const res = await fetch("/api/analyze-lecture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: transcript.fullText }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setTeacherResult(data);
    } catch (e: any) {
      alert("Error analyzing lecture: " + e.message);
    } finally {
      setTeacherLoading(false);
    }
  };

  return (
    <div className="h-screen w-full bg-slate-50 text-slate-900 flex flex-col overflow-hidden font-sans">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 bg-white border-b border-slate-200 shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-violet-600 p-2 rounded-lg">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-slate-800">
            Brahm<span className="text-violet-600">ā</span>stra
          </h1>
          <span className="ml-3 px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-[10px] font-bold text-slate-500 uppercase tracking-widest hidden sm:inline-block">
            Lecture Intelligence
          </span>
        </div>

        {/* Mode Toggle */}
        <div className="flex bg-slate-100 rounded-lg p-0.5 border border-slate-200">
          <button
            onClick={() => {
              setMode("student");
              setTeacherResult(null);
            }}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all",
              mode === "student"
                ? "bg-white text-violet-700 shadow-sm border border-slate-200"
                : "text-slate-500 hover:text-slate-700"
            )}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            Student
          </button>
          <button
            onClick={() => {
              setMode("teacher");
              resetStudent();
            }}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all",
              mode === "teacher"
                ? "bg-white text-violet-700 shadow-sm border border-slate-200"
                : "text-slate-500 hover:text-slate-700"
            )}
          >
            <Users className="w-3.5 h-3.5" />
            Teacher
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-80 lg:w-96 bg-slate-100 border-r border-slate-200 flex flex-col p-5 overflow-y-auto shrink-0 space-y-6">
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 block">
              Lecture Source
            </label>
            <TranscriptInput transcript={transcript} onTranscriptChange={setTranscript} />
          </div>

          {transcript && mode === "student" && (
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 block">
                Student Actions
              </label>
              <div className="space-y-2">
                <button
                  onClick={() => setStudentTab("chat")}
                  className={cn(
                    "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all border",
                    studentTab === "chat"
                      ? "bg-white border-violet-300 text-violet-700 shadow-sm"
                      : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                  )}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Chat with Kimi
                </button>
                <button
                  onClick={handleGenerateTest}
                  disabled={studentLoading === "test"}
                  className={cn(
                    "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all border",
                    studentLoading === "test"
                      ? "bg-slate-50 border-slate-200 text-slate-400 cursor-wait"
                      : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                  )}
                >
                  <BrainCircuit className="w-3.5 h-3.5" />
                  {studentLoading === "test" ? (
                    <>
                      <Loader2 className="animate-spin w-3 h-3" />
                      Generating...
                    </>
                  ) : (
                    "Generate Test"
                  )}
                </button>
                {report && (
                  <>
                    <button
                      onClick={() => setStudentTab("report")}
                      className={cn(
                        "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all border",
                        studentTab === "report"
                          ? "bg-white border-violet-300 text-violet-700 shadow-sm"
                          : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                      )}
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      Report Card
                    </button>
                    <button
                      onClick={() => setStudentTab("revision")}
                      className={cn(
                        "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all border",
                        studentTab === "revision"
                          ? "bg-white border-violet-300 text-violet-700 shadow-sm"
                          : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                      )}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Revision Kit
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {transcript && mode === "teacher" && (
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 block">
                Teacher Actions
              </label>
              <button
                onClick={handleAnalyzeLecture}
                disabled={teacherLoading}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-bold transition-all",
                  teacherLoading
                    ? "bg-slate-300 text-slate-500 cursor-wait"
                    : "bg-violet-600 text-white hover:bg-violet-700 active:scale-[0.98]"
                )}
              >
                {teacherLoading ? (
                  <>
                    <Loader2 className="animate-spin w-3.5 h-3.5" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5" />
                    Analyze Lecture Quality
                  </>
                )}
              </button>
            </div>
          )}

          <div className="mt-auto pt-4 border-t border-slate-200">
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Powered by Kimi K2.6 via NVAPI. All processing is session-based; nothing persists on refresh.
            </p>
          </div>
        </aside>

        {/* Main Panel */}
        <section className="flex-1 flex flex-col overflow-hidden bg-slate-50">
          {!transcript ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center opacity-50 px-8">
              <BookOpen className="h-16 w-16 text-slate-300 mb-4" />
              <h2 className="text-xl font-bold text-slate-500">
                {mode === "student" ? "Ready to Learn" : "Ready to Analyze"}
              </h2>
              <p className="text-slate-400 mt-2 max-w-md text-sm">
                {mode === "student"
                  ? "Upload a YouTube lecture or paste a transcript from the sidebar to start learning with Kimi."
                  : "Upload a YouTube lecture or paste a transcript to analyze lecture quality and pedagogical effectiveness."}
              </p>
            </div>
          ) : mode === "student" ? (
            <div className="flex-1 flex flex-col overflow-hidden p-6">
              {studentTab === "chat" && (
                <ChatPanel
                  transcript={transcript.fullText}
                  messages={chatMessages}
                  onMessagesChange={setChatMessages}
                />
              )}
              {studentTab === "test" && (
                <TestPanel
                  questions={questions}
                  answers={answers}
                  onAnswersChange={setAnswers}
                  onSubmit={handleSubmitTest}
                  submitting={studentLoading === "submit"}
                  submitted={!!report}
                  onGenerate={handleGenerateTest}
                  generating={studentLoading === "test"}
                />
              )}
              {studentTab === "report" && report && (
                <div className="overflow-y-auto">
                  <ReportCard
                    score={report.score}
                    total={report.total}
                    weakTopics={report.weakTopics}
                    strongTopics={report.strongTopics}
                    recommendations={report.recommendations}
                    questionFeedback={report.questionFeedback}
                  />
                </div>
              )}
              {studentTab === "revision" && report && (
                <RevisionKit
                  revisionSheet={report.revisionSheet}
                  flashCards={report.flashCards}
                />
              )}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-6">
              {!teacherResult ? (
                <div className="flex flex-col items-center justify-center h-full text-center opacity-50">
                  <FileBarChart className="h-16 w-16 text-slate-300 mb-4" />
                  <h2 className="text-xl font-bold text-slate-500">Analyze a Lecture</h2>
                  <p className="text-slate-400 mt-2 max-w-md text-sm">
                    Click "Analyze Lecture Quality" in the sidebar to generate pedagogical insights, engagement metrics, and improvement suggestions.
                  </p>
                </div>
              ) : (
                <TeacherDashboard
                  concept_mastery_map={teacherResult.concept_mastery_map || []}
                  weak_areas={teacherResult.weak_areas || []}
                  engagement_estimate={teacherResult.engagement_estimate || 0}
                  engagement_graph={teacherResult.engagement_graph || []}
                  pacing_analysis={teacherResult.pacing_analysis || ""}
                  overall_rating={teacherResult.overall_rating || 0}
                  improvement_suggestions={teacherResult.improvement_suggestions || []}
                  summary={teacherResult.summary || ""}
                />
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
