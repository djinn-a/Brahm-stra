import { useState } from "react";
import { Loader2, CheckCircle2, XCircle, ArrowRight, BookOpen } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface Question {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface Props {
  questions: Question[];
  answers: number[];
  onAnswersChange: (a: number[]) => void;
  onSubmit: () => void;
  submitting: boolean;
  submitted: boolean;
  onGenerate: () => void;
  generating: boolean;
}

export default function TestPanel({
  questions,
  answers,
  onAnswersChange,
  onSubmit,
  submitting,
  submitted,
  onGenerate,
  generating,
}: Props) {
  const [current, setCurrent] = useState(0);

  if (questions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <BookOpen className="w-10 h-10 text-slate-300 mb-3" />
        <p className="text-sm font-bold text-slate-600 mb-1">No test yet</p>
        <p className="text-xs text-slate-400 mb-4">Generate a diagnostic test based on the lecture</p>
        <button
          onClick={onGenerate}
          disabled={generating}
          className={cn(
            "px-4 py-2 rounded-lg text-xs font-bold text-white transition-all",
            generating ? "bg-slate-300 cursor-not-allowed" : "bg-violet-600 hover:bg-violet-700"
          )}
        >
          {generating ? (
            <>
              <Loader2 className="animate-spin -ml-1 mr-2 h-3.5 w-3.5 inline" />
              Generating...
            </>
          ) : (
            "Generate Test"
          )}
        </button>
      </div>
    );
  }

  const q = questions[current];
  const answered = answers[current] !== undefined && answers[current] !== -1;
  const isCorrect = submitted && answers[current] === q.correctIndex;
  const isWrong = submitted && answers[current] !== q.correctIndex;

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-700">Diagnostic Test</h3>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Question {current + 1} of {questions.length}
          </p>
        </div>
        {!submitted && (
          <button
            onClick={onGenerate}
            disabled={generating}
            className="text-[10px] font-bold text-violet-600 hover:underline disabled:opacity-50"
          >
            Regenerate
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-6">
          <span className="text-[10px] font-bold text-violet-600 uppercase tracking-wider mb-2 block">
            Question {current + 1}
          </span>
          <p className="text-sm font-semibold text-slate-800 leading-relaxed">{q.question}</p>
        </div>

        <div className="space-y-2">
          {q.options.map((opt, i) => {
            const selected = answers[current] === i;
            const correct = submitted && i === q.correctIndex;
            const wrong = submitted && selected && i !== q.correctIndex;

            return (
              <button
                key={i}
                onClick={() => {
                  if (!submitted) {
                    const newAnswers = [...answers];
                    newAnswers[current] = i;
                    onAnswersChange(newAnswers);
                  }
                }}
                disabled={submitted}
                className={cn(
                  "w-full text-left px-4 py-3 rounded-lg border text-xs font-medium transition-all flex items-center gap-3",
                  correct
                    ? "border-green-300 bg-green-50 text-green-800"
                    : wrong
                    ? "border-red-300 bg-red-50 text-red-800"
                    : selected
                    ? "border-violet-500 bg-violet-50 text-violet-800"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                )}
              >
                <span
                  className={cn(
                    "w-5 h-5 rounded-full border flex items-center justify-center text-[10px] font-bold shrink-0",
                    correct
                      ? "border-green-500 bg-green-500 text-white"
                      : wrong
                      ? "border-red-500 bg-red-500 text-white"
                      : selected
                      ? "border-violet-500 bg-violet-500 text-white"
                      : "border-slate-300 text-slate-400"
                  )}
                >
                  {String.fromCharCode(65 + i)}
                </span>
                {opt}
                {correct && <CheckCircle2 className="w-4 h-4 text-green-600 ml-auto shrink-0" />}
                {wrong && <XCircle className="w-4 h-4 text-red-600 ml-auto shrink-0" />}
              </button>
            );
          })}
        </div>

        {submitted && (
          <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-xs font-semibold text-amber-800 mb-1">Explanation</p>
            <p className="text-xs text-amber-700 leading-relaxed">{q.explanation}</p>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
        <div className="flex gap-1">
          {questions.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={cn(
                "w-2 h-2 rounded-full transition-all",
                i === current ? "bg-violet-600 w-4" : "bg-slate-300",
                submitted && answers[i] === questions[i].correctIndex ? "bg-green-400" : "",
                submitted && answers[i] !== questions[i].correctIndex ? "bg-red-400" : ""
              )}
            />
          ))}
        </div>

        <div className="flex gap-2">
          {current > 0 && (
            <button
              onClick={() => setCurrent(current - 1)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50"
            >
              Prev
            </button>
          )}
          {!submitted ? (
            current < questions.length - 1 ? (
              <button
                onClick={() => setCurrent(current + 1)}
                disabled={!answered}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold text-white transition-all flex items-center gap-1",
                  !answered ? "bg-slate-300 cursor-not-allowed" : "bg-violet-600 hover:bg-violet-700"
                )}
              >
                Next <ArrowRight className="w-3 h-3" />
              </button>
            ) : (
              <button
                onClick={onSubmit}
                disabled={submitting || answers.some((a) => a === -1 || a === undefined)}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-xs font-bold text-white transition-all",
                  submitting || answers.some((a) => a === -1 || a === undefined)
                    ? "bg-slate-300 cursor-not-allowed"
                    : "bg-violet-600 hover:bg-violet-700"
                )}
              >
                {submitting ? (
                  <>
                    <Loader2 className="animate-spin -ml-1 mr-1 h-3.5 w-3.5 inline" />
                    Evaluating...
                  </>
                ) : (
                  "Submit Test"
                )}
              </button>
            )
          ) : (
            current < questions.length - 1 && (
              <button
                onClick={() => setCurrent(current + 1)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 flex items-center gap-1"
              >
                Next <ArrowRight className="w-3 h-3" />
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}
