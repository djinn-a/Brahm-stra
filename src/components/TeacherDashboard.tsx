import { BarChart3, Target, TrendingUp, AlertTriangle, Lightbulb, Clock, Award } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ConceptMastery {
  concept: string;
  coverage_depth: number;
  clarity_score: number;
}

interface EngagementPoint {
  minute: number;
  score: number;
}

interface Props {
  concept_mastery_map: ConceptMastery[];
  weak_areas: string[];
  engagement_estimate: number;
  engagement_graph: EngagementPoint[];
  pacing_analysis: string;
  overall_rating: number;
  improvement_suggestions: string[];
  summary: string;
}

function ScoreBadge({ score, label }: { score: number; label: string }) {
  let color = "red";
  if (score >= 8) color = "emerald";
  else if (score >= 6) color = "blue";
  else if (score >= 4) color = "amber";

  return (
    <div className="flex flex-col items-center p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
      <div
        className={cn(
          "w-12 h-12 rounded-full flex items-center justify-center text-lg font-extrabold mb-1",
          color === "emerald" ? "bg-emerald-100 text-emerald-700" :
          color === "blue" ? "bg-blue-100 text-blue-700" :
          color === "amber" ? "bg-amber-100 text-amber-700" :
          "bg-red-100 text-red-700"
        )}
      >
        {score}
      </div>
      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{label}</p>
    </div>
  );
}

function MiniBar({ value, max = 10, color = "violet" }: { value: number; max?: number; color?: string }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
      <div
        className={cn(
          "h-full rounded-full",
          color === "emerald" ? "bg-emerald-500" :
          color === "blue" ? "bg-blue-500" :
          color === "amber" ? "bg-amber-500" :
          "bg-violet-500"
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function TeacherDashboard({
  concept_mastery_map,
  weak_areas,
  engagement_estimate,
  engagement_graph,
  pacing_analysis,
  overall_rating,
  improvement_suggestions,
  summary,
}: Props) {
  const maxEng = Math.max(...engagement_graph.map((e) => e.score), 10);

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <Award className="w-5 h-5 text-violet-600" />
          <h3 className="text-sm font-bold text-slate-800">Lecture Analysis Summary</h3>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">{summary}</p>
      </div>

      {/* Top Scores */}
      <div className="grid grid-cols-2 gap-4">
        <ScoreBadge score={overall_rating} label="Overall Rating" />
        <ScoreBadge score={engagement_estimate} label="Engagement" />
      </div>

      {/* Engagement Graph */}
      {engagement_graph.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-violet-600" />
            <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Engagement Over Time</p>
          </div>
          <div className="flex items-end gap-1 h-32">
            {engagement_graph.map((pt, i) => {
              const h = Math.max(8, (pt.score / maxEng) * 100);
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                  <div
                    className={cn(
                      "w-full rounded-t transition-all duration-300",
                      pt.score >= 7 ? "bg-emerald-400" :
                      pt.score >= 5 ? "bg-amber-400" :
                      "bg-red-400"
                    )}
                    style={{ height: `${h}%` }}
                    title={`${pt.minute}min: ${pt.score}/10`}
                  />
                  <span className="text-[9px] text-slate-400 font-medium">{pt.minute}m</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Concept Mastery Map */}
      {concept_mastery_map.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Target className="w-4 h-4 text-violet-600" />
            <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Concept Mastery Map</p>
          </div>
          <div className="space-y-3">
            {concept_mastery_map.map((cm, i) => (
              <div key={i}>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-semibold text-slate-700">{cm.concept}</span>
                  <span className="text-[10px] text-slate-400 font-medium">
                    Depth {cm.coverage_depth}/10 • Clarity {cm.clarity_score}/10
                  </span>
                </div>
                <div className="flex gap-2">
                  <MiniBar value={cm.coverage_depth} max={10} color={cm.coverage_depth >= 7 ? "emerald" : cm.coverage_depth >= 5 ? "blue" : "amber"} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pacing */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <Clock className="w-4 h-4 text-violet-600" />
          <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Pacing Analysis</p>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">{pacing_analysis}</p>
      </div>

      {/* Weak Areas */}
      {weak_areas.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Weak Areas</p>
          </div>
          <ul className="space-y-2">
            {weak_areas.map((wa, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                <span className="text-amber-500 font-bold shrink-0">{i + 1}.</span>
                {wa}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Improvement Suggestions */}
      {improvement_suggestions.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Improvement Suggestions</p>
          </div>
          <ul className="space-y-2">
            {improvement_suggestions.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
                <BarChart3 className="w-3.5 h-3.5 text-violet-500 mt-0.5 shrink-0" />
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
