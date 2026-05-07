import { useState } from "react";
import { Link2, FileText, Loader2, Youtube } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface TranscriptData {
  fullText: string;
  segments: Array<{ text: string; start: number; duration: number }>;
  youtubeUrl?: string;
}

interface Props {
  transcript: TranscriptData | null;
  onTranscriptChange: (t: TranscriptData | null) => void;
}

export default function TranscriptInput({ transcript, onTranscriptChange }: Props) {
  const [url, setUrl] = useState("");
  const [manualText, setManualText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"youtube" | "paste">("youtube");

  const extractTranscript = async () => {
    if (!url.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/extract-transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ youtubeUrl: url.trim() }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setError(data.error || "Failed to extract transcript");
        if (data.needsManualPaste) {
          setTab("paste");
        }
        return;
      }
      onTranscriptChange({
        fullText: data.transcript,
        segments: data.segments || [],
        youtubeUrl: url.trim(),
      });
    } catch (e: any) {
      setError(e.message || "Network error");
    } finally {
      setLoading(false);
    }
  };

  const useManual = () => {
    if (!manualText.trim()) return;
    onTranscriptChange({
      fullText: manualText.trim(),
      segments: [],
    });
    setError(null);
  };

  const clear = () => {
    onTranscriptChange(null);
    setUrl("");
    setManualText("");
    setError(null);
  };

  return (
    <div className="space-y-4">
      {!transcript ? (
        <>
          <div className="flex gap-1 bg-white border border-slate-200 rounded-lg p-1">
            <button
              onClick={() => setTab("youtube")}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-1.5 rounded-md text-xs font-semibold transition-all",
                tab === "youtube"
                  ? "bg-violet-600 text-white"
                  : "text-slate-500 hover:bg-slate-50"
              )}
            >
              <Youtube className="w-3.5 h-3.5" />
              YouTube URL
            </button>
            <button
              onClick={() => setTab("paste")}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-1.5 rounded-md text-xs font-semibold transition-all",
                tab === "paste"
                  ? "bg-violet-600 text-white"
                  : "text-slate-500 hover:bg-slate-50"
              )}
            >
              <FileText className="w-3.5 h-3.5" />
              Paste Text
            </button>
          </div>

          {tab === "youtube" ? (
            <div className="space-y-2">
              <div className="relative">
                <Link2 className="absolute left-2.5 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
                />
              </div>
              <button
                onClick={extractTranscript}
                disabled={loading || !url.trim()}
                className={cn(
                  "w-full flex items-center justify-center py-2 px-3 rounded-lg text-xs font-bold text-white transition-all",
                  loading || !url.trim()
                    ? "bg-slate-300 cursor-not-allowed"
                    : "bg-violet-600 hover:bg-violet-700 active:scale-[0.98]"
                )}
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin -ml-1 mr-2 h-3.5 w-3.5" />
                    Extracting...
                  </>
                ) : (
                  "Extract Transcript"
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <textarea
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder="Paste lecture transcript here..."
                rows={8}
                className="w-full p-3 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500 resize-none"
              />
              <button
                onClick={useManual}
                disabled={!manualText.trim()}
                className={cn(
                  "w-full py-2 px-3 rounded-lg text-xs font-bold text-white transition-all",
                  !manualText.trim()
                    ? "bg-slate-300 cursor-not-allowed"
                    : "bg-violet-600 hover:bg-violet-700 active:scale-[0.98]"
                )}
              >
                Use Transcript
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="w-4 h-4 text-violet-500" />
            <p className="text-xs font-bold text-slate-700">Lecture Loaded</p>
          </div>
          <p className="text-[10px] text-slate-400 line-clamp-3 leading-relaxed">
            {transcript.fullText.slice(0, 200)}
            {transcript.fullText.length > 200 ? "..." : ""}
          </p>
          <div className="flex gap-2 mt-3">
            <span className="text-[10px] text-slate-400">
              {transcript.fullText.length.toLocaleString()} chars
            </span>
            {transcript.youtubeUrl && (
              <span className="text-[10px] text-violet-500">YouTube</span>
            )}
            <button
              onClick={clear}
              className="ml-auto text-[10px] font-bold text-red-500 hover:underline"
            >
              Remove
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-3 py-2 rounded-lg">
          {error}
        </div>
      )}
    </div>
  );
}
