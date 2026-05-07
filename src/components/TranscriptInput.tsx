import { useState } from "react";
import { Link2, FileText, Loader2, Youtube, BookOpen } from "lucide-react";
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

const DEMO_TRANSCRIPT = `**Lecture Transcript: Introduction to Routing and Switching**
**Course:** Computer Networks (Routing and Switching)
**Institution:** Punjab Technical University (PTU)
**Lecture Duration:** ~60 minutes
**Instructor:** [Professor Name]
**Date:** [Insert Date]

---

**[00:00 – 02:00] Opening Remarks**

Good morning everyone. Welcome to the course on *Routing and Switching*. This subject forms the backbone of modern computer networking and is essential for understanding how data travels across networks—whether within a small office or across the entire internet.

Before we begin, I’d like to briefly outline what you can expect from this course. We will cover both theoretical concepts and practical implementations, ensuring that you not only understand how networks work but also how to configure and troubleshoot them.

---

**[02:00 – 08:00] Course Overview**

Routing and Switching are two fundamental processes in networking:

* **Switching** refers to the process of forwarding data within a local network (LAN).
* **Routing** is the process of directing data between different networks (WAN or internet).

Throughout this course, we will explore:

* Network fundamentals and models (OSI & TCP/IP)
* IP addressing and subnetting
* Switching concepts including VLANs
* Routing protocols such as RIP, OSPF, and EIGRP
* Network security basics
* Practical configurations using simulation tools like Cisco Packet Tracer

---

**[08:00 – 15:00] What is a Network?**

Let’s start with the basics. A **computer network** is a collection of interconnected devices that can communicate with each other. These devices include computers, servers, routers, switches, and more.

Networks can be categorized into:

* **LAN (Local Area Network)** – small geographical area (e.g., office, college)
* **MAN (Metropolitan Area Network)** – city-wide network
* **WAN (Wide Area Network)** – large-scale network (e.g., the Internet)

The goal of networking is to share resources, exchange data, and enable communication efficiently.

---

**[15:00 – 25:00] Introduction to Switching**

Now let’s talk about switching.

A **network switch** operates mainly at Layer 2 (Data Link Layer) of the OSI model. It uses MAC addresses to forward data frames within a LAN.

Key concepts:

* **MAC Address Table**: Switch learns device addresses dynamically.
* **Frame Forwarding**: Sends data only to the intended device, unlike hubs.
* **Collision Domain**: Each port on a switch is a separate collision domain.

Why switches are important:

* Reduce network congestion
* Improve efficiency and performance
* Enable segmentation of networks

---

**[25:00 – 35:00] Introduction to Routing**

Routing is the process of selecting paths in a network along which to send data packets.

A **router** operates at Layer 3 (Network Layer) and uses IP addresses to determine the best path for data transmission.

Important points:

* Routers connect multiple networks
* They maintain a **routing table**
* Use protocols to determine optimal paths

Routing can be:

* **Static** – manually configured
* **Dynamic** – automatically updated using routing protocols

---

**[35:00 – 45:00] Difference Between Routing and Switching**

| Feature      | Switching           | Routing                         |
| ------------ | ------------------- | ------------------------------- |
| Layer        | Layer 2 (Data Link) | Layer 3 (Network)               |
| Address Used | MAC Address         | IP Address                      |
| Scope        | Local Network (LAN) | Between Networks (WAN/Internet) |
| Device       | Switch              | Router                          |

In simple terms:

* Switching = within the network
* Routing = between networks

---

**[45:00 – 52:00] Real-World Analogy**

Think of switching like delivering a letter within the same building—quick and direct.

Routing is like sending a letter to another city—you need a postal system that determines the best route.

---

**[52:00 – 58:00] Tools and Practical Exposure**

In this course, we will be using:

* **Cisco Packet Tracer** for simulations
* Basic CLI (Command Line Interface) for configuration
* Network diagrams and case studies

You are expected to practice regularly, as networking is best learned by doing.

---

**[58:00 – 60:00] Conclusion and Assignment**

To conclude:

* Routing and Switching are core networking concepts
* They define how data moves efficiently across systems
* Understanding both theory and practical setup is crucial

**Assignment 1:**

1. Define LAN, MAN, and WAN with examples
2. Explain the difference between a hub and a switch
3. Research basic functions of a router

Please submit this by the next lecture.

---

**End of Lecture 1**`;

interface Props {
  transcript: TranscriptData | null;
  onTranscriptChange: (t: TranscriptData | null) => void;
}

export default function TranscriptInput({
  transcript,
  onTranscriptChange,
}: Props) {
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

  const loadDemo = () => {
    onTranscriptChange({
      fullText: DEMO_TRANSCRIPT,
      segments: [],
    });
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
                  : "text-slate-500 hover:bg-slate-50",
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
                  : "text-slate-500 hover:bg-slate-50",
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
                    : "bg-violet-600 hover:bg-violet-700 active:scale-[0.98]",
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
                    : "bg-violet-600 hover:bg-violet-700 active:scale-[0.98]",
                )}
              >
                Use Transcript
              </button>
            </div>
          )}

          <button
            onClick={loadDemo}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-all active:scale-[0.98]"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Try Demo Transcript
          </button>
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
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-3 py-2 rounded-lg whitespace-pre-wrap leading-relaxed">
          {error}
        </div>
      )}
    </div>
  );
}
