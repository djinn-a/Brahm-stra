import { Award, TrendingUp, TrendingDown, Lightbulb, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface QuestionFeedback {
  questionIndex: number;
  wasCorrect: boolean;
  studentAnswer: string;
  correctAnswer: string;
  feedback: string;
}

interface Props {
  score: number;
  total: number;
  weakTopics: string[];
  strongTopics: string[];
  recommendations: string[];
  questionFeedback: QuestionFeedback[];
}

export default function ReportCard({
  score,
  total,
  weakTopics,
  strongTopics,
  recommendations,
  questionFeedback,
}: Props) {
  const pct = Math.round((score / total) * 100);

  let grade = "F";
  let color = "red";
  if (pct >= 90) { grade = "A+"; color = "emerald"; }
  else if (pct >= 80) { grade = "A"; color = "emerald"; }
  else if (pct >= 70) { grade = "B"; color = "blue"; }
  else if (pct >= 60) { grade = "C"; color = "amber"; }
  else if (pct >= 50) { grade = "D"; color = "orange"; }

  return (
    <div className="space-y-5">
      {/* Score Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-violet-600" />
            <h3 className="text-sm font-bold text-slate-800">Test Report Card</h3>
          </div>
          <div
            className={cn(
              "px-3 py-1 rounded-full text-xs font-bold",
              color === "emerald" ? "bg-emerald-100 text-emerald-700" :
              color === "blue" ? "bg-blue-100 text-blue-700" :
              color === "amber" ? "bg-amber-100 text-amber-700" :
              color === "orange" ? "bg-orange-100 text-orange-700" :
              "bg-red-100 text-red-700"
            )}
          >
            Grade: {grade}
          </div>
        </div>

        <div className="flex items-end gap-3 mb-3">
          <span className="text-3xl font-extrabold text-slate-900">{score}</span>
          <span className="text-sm text-slate-400 font-medium mb-1">/ {total}</span>
          <span className="text-sm font-bold text-slate-600 mb-1 ml-2">({pct}%)</span>
        </div>

        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-700",
              pct >= 70 ? "bg-emerald-500" : pct >= 50 ? "bg-amber-500" : "bg-red-500"
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Topics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {strongTopics.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Strong Areas</p>
            </div>
            <ul className="space-y-1.5">
              {strongTopics.map((t, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        )}
        {weakTopics.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <TrendingDown className="w-4 h-4 text-red-500" />
              <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Weak Areas</p>
            </div>
            <ul className="space-y-1.5">
              {weakTopics.map((t, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                  <AlertCircle className="w-3.5 h-3.5 text-red-500 mt-0.5 shrink-0" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Recommendations</p>
          </div>
          <ul className="space-y-2">
            {recommendations.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
                <span className="text-violet-500 font-bold shrink-0">{i + 1}.</span>
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Per-question feedback */}
      {questionFeedback && questionFeedback.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Question Feedback</p>
          <div className="space-y-3">
            {questionFeedback.map((qf) => (
              <div
                key={qf.questionIndex}
                className={cn(
                  "p-3 rounded-lg border text-xs",
                  qf.wasCorrect
                    ? "bg-emerald-50 border-emerald-100"
                    : "bg-red-50 border-red-100"
                )}
              >
                <div className="flex items-center gap-2 mb-1">
                  {qf.wasCorrect ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-red-500" />
                  )}
                  <span className="font-semibold text-slate-700">
                    Q{qf.questionIndex + 1}: {qf.wasCorrect ? "Correct" : "Incorrect"}
                  </span>
                </div>
                {!qf.wasCorrect && (
                  <p className="text-[10px] text-slate-500 mb-1">
                    Your answer: <span className="text-red-600">{qf.studentAnswer}</span>
                    {" "}• Correct: <span className="text-emerald-600">{qf.correctAnswer}</span>
                  </p>
                )}
                <p className="text-[11px] text-slate-600 leading-relaxed">{qf.feedback}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
