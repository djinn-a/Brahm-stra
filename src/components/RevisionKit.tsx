import { useState } from "react";
import { BookOpen, RotateCcw, Layers, FileText } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import ReactMarkdown from "react-markdown";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface FlashCard {
  front: string;
  back: string;
}

interface Props {
  revisionSheet: string;
  flashCards: FlashCard[];
}

export default function RevisionKit({ revisionSheet, flashCards }: Props) {
  const [activeTab, setActiveTab] = useState<"sheet" | "flashcards">("sheet");
  const [currentCard, setCurrentCard] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const nextCard = () => {
    setFlipped(false);
    setCurrentCard((prev) => (prev + 1) % flashCards.length);
  };

  const prevCard = () => {
    setFlipped(false);
    setCurrentCard((prev) => (prev - 1 + flashCards.length) % flashCards.length);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex gap-1 bg-white border border-slate-200 rounded-lg p-1 mb-4 shrink-0">
        <button
          onClick={() => setActiveTab("sheet")}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-1.5 rounded-md text-xs font-semibold transition-all",
            activeTab === "sheet"
              ? "bg-violet-600 text-white"
              : "text-slate-500 hover:bg-slate-50"
          )}
        >
          <FileText className="w-3.5 h-3.5" />
          Revision Sheet
        </button>
        <button
          onClick={() => setActiveTab("flashcards")}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-1.5 rounded-md text-xs font-semibold transition-all",
            activeTab === "flashcards"
              ? "bg-violet-600 text-white"
              : "text-slate-500 hover:bg-slate-50"
          )}
        >
          <Layers className="w-3.5 h-3.5" />
          Flash Cards
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === "sheet" ? (
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <BookOpen className="w-4 h-4 text-violet-600" />
              <h3 className="text-sm font-bold text-slate-800">Personalized Revision Sheet</h3>
            </div>
            <div className="prose prose-xs prose-slate max-w-none text-xs leading-relaxed text-slate-700">
              <ReactMarkdown>{revisionSheet}</ReactMarkdown>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full">
            {flashCards.length > 0 ? (
              <div className="w-full max-w-md">
                <div
                  onClick={() => setFlipped(!flipped)}
                  className={cn(
                    "relative w-full aspect-[4/3] cursor-pointer perspective-1000",
                    "bg-white border border-slate-200 rounded-xl shadow-sm",
                    "flex items-center justify-center p-6 text-center transition-all duration-300",
                    flipped ? "bg-violet-50 border-violet-200" : ""
                  )}
                >
                  <div className="text-sm font-medium text-slate-800 leading-relaxed">
                    {flipped ? flashCards[currentCard].back : flashCards[currentCard].front}
                  </div>
                  <div className="absolute bottom-3 left-0 right-0 flex justify-center">
                    <span className="text-[10px] text-slate-400 font-medium">
                      {flipped ? "Answer" : "Question"} — Tap to flip
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4 px-2">
                  <button
                    onClick={prevCard}
                    className="flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <span className="text-xs text-slate-400 font-medium">
                    {currentCard + 1} / {flashCards.length}
                  </span>
                  <button
                    onClick={nextCard}
                    className="flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
                  >
                    Next
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center opacity-50">
                <Layers className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs text-slate-400">No flash cards available</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
