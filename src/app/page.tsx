"use client";

import { useState, useCallback, useRef } from "react";
import { UploadCloud, FileText, Loader2, X, CheckCircle2, AlertCircle } from "lucide-react";

const PROGRESS_STEPS = [
  { id: 1, label: "Uploading Documents", sublabel: "Transmitting PDF payload" },
  { id: 2, label: "Extracting Text", sublabel: "Parsing document structure" },
  { id: 3, label: "Running Diff Engine", sublabel: "Identifying delta regions" },
  { id: 4, label: "Generating Report", sublabel: "Compiling revision markers" },
  { id: 5, label: "Packaging Output", sublabel: "Building ZIP archive" },
];

export default function Home() {
  const [file1, setFile1] = useState<File | null>(null);
  const [file2, setFile2] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const validateFile = (file: File) => {
    if (file.type !== "application/pdf") { alert("Only PDF files allowed"); return false; }
    if (file.size > 10 * 1024 * 1024) { alert("File too large (max 10MB)"); return false; }
    return true;
  };

  const handleDrop = useCallback((e: React.DragEvent, setFile: any) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (!file || !validateFile(file)) return;
    setFile(file);
  }, []);

  const simulateProgress = async () => {
    for (let i = 1; i <= PROGRESS_STEPS.length; i++) {
      setCurrentStep(i);
      await new Promise((r) => setTimeout(r, 900 + Math.random() * 400));
    }
  };

  const handleCompare = async () => {
    if (!file1 || !file2) { alert("Upload both PDFs"); return; }
    if (file1.name === file2.name) { alert("Both files cannot be the same"); return; }

    setLoading(true);
    setResult(null);
    setCurrentStep(0);

    const formData = new FormData();
    formData.append("old", file1);
    formData.append("new", file2);

    const progressPromise = simulateProgress();

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL;
      const res = await fetch(`${API_URL}/compare`, { method: "POST", body: formData });
      await progressPromise;

      if (!res.ok) {
        const errorText = await res.text();
        setResult({ ok: false, msg: "Backend Error: " + errorText });
        return;
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "pdf_diff_result.zip";
      document.body.appendChild(a); a.click(); a.remove();
      window.URL.revokeObjectURL(url);
      setResult({ ok: true, msg: "Comparison complete. Differential report downloaded." });
    } catch (err) {
      await progressPromise;
      setResult({ ok: false, msg: "Error connecting to backend service." });
    } finally {
      setLoading(false);
    }
  };

  const DropZone = ({ file, setFile, label, version }: any) => {
    const inputRef = useRef<HTMLInputElement>(null);

    const handleZoneClick = (e: React.MouseEvent) => {
      // Don't trigger file picker if the remove button was clicked
      if ((e.target as HTMLElement).closest(".dropzone__remove")) return;
      inputRef.current?.click();
    };

    return (
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => handleDrop(e, setFile)}
        onClick={handleZoneClick}
        className={`dropzone ${file ? "dropzone--active" : ""}`}
        style={{ cursor: "pointer" }}
      >
        {/* Hidden file input — triggered programmatically */}
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          style={{ display: "none" }}
          onChange={(e) => {
            const s = e.target.files?.[0];
            if (!s || !validateFile(s)) return;
            setFile(s);
            // Reset so the same file can be re-selected
            e.target.value = "";
          }}
        />

        <div className="dropzone__inner">
          <div className="dropzone__icon">
            {file
              ? <FileText size={32} className="text-amber-400" />
              : <UploadCloud size={32} className="text-slate-500" />}
          </div>
          <div className="dropzone__version">{version}</div>
          <p className="dropzone__label">{label}</p>
          <p className="dropzone__filename">{file ? file.name : "Drag & drop or click to select"}</p>
          {file && (
            <span className="dropzone__size">{(file.size / 1024).toFixed(1)} KB</span>
          )}
        </div>

        {file && (
          <button
            onClick={(e) => { e.stopPropagation(); setFile(null); }}
            className="dropzone__remove"
          >
            <X size={14} />
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;500;600;700&family=Share+Tech+Mono&family=Barlow:wght@300;400;500&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --bg-deep:    #060b14;
          --bg-panel:   #0b1525;
          --bg-card:    #0f1e35;
          --border:     #1b3257;
          --border-glow:#2a5490;
          --amber:      #f0a500;
          --amber-dim:  #b87b00;
          --amber-glow: rgba(240,165,0,0.15);
          --cyan:       #00d4ff;
          --cyan-dim:   #0098b8;
          --red:        #e03c3c;
          --green:      #00c97a;
          --text-hi:    #e8f0fe;
          --text-mid:   #8aa5c8;
          --text-lo:    #3d5a7a;
          --font-hud:   'Rajdhani', sans-serif;
          --font-mono:  'Share Tech Mono', monospace;
          --font-body:  'Barlow', sans-serif;
        }

        body { background: var(--bg-deep); color: var(--text-hi); font-family: var(--font-body); min-height: 100vh; overflow-x: hidden; }

        /* ── Cockpit grid scanline overlay ── */
        body::before {
          content: ''; position: fixed; inset: 0; pointer-events: none; z-index: 0;
          background: repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,60,120,0.04) 3px, rgba(0,60,120,0.04) 4px);
        }

        /* ── Aircraft SVG watermark ── */
        .watermark {
          position: fixed; bottom: -60px; right: -80px; opacity: 0.045;
          pointer-events: none; z-index: 0; transform: rotate(-18deg);
          filter: blur(0.5px);
        }

        .watermark-top {
          position: fixed; top: -40px; left: -60px; opacity: 0.03;
          pointer-events: none; z-index: 0; transform: rotate(12deg) scaleX(-1);
        }

        /* ── Layout ── */
        .page { position: relative; z-index: 1; min-height: 100vh; display: flex; flex-direction: column; align-items: center; padding: 40px 24px 80px; }

        /* ── Header ── */
        .header { width: 100%; max-width: 900px; margin-bottom: 48px; }
        .header__badge {
          display: inline-flex; align-items: center; gap: 8px;
          background: rgba(240,165,0,0.1); border: 1px solid var(--amber-dim);
          padding: 4px 12px; border-radius: 2px; margin-bottom: 16px;
          font-family: var(--font-mono); font-size: 11px; color: var(--amber); letter-spacing: 2px;
        }
        .header__badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: var(--amber); box-shadow: 0 0 8px var(--amber); animation: blink 1.8s infinite; }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }

        .header__title {
          font-family: var(--font-hud); font-size: clamp(28px, 5vw, 52px);
          font-weight: 700; letter-spacing: 3px; line-height: 1;
          color: var(--text-hi);
          text-shadow: 0 0 40px rgba(0,180,255,0.25);
        }
        .header__title span { color: var(--amber); }
        .header__subtitle {
          margin-top: 10px; font-family: var(--font-mono); font-size: 12px;
          color: var(--text-mid); letter-spacing: 2px;
        }
        .header__rule {
          margin-top: 20px; height: 1px;
          background: linear-gradient(90deg, var(--amber) 0%, var(--border-glow) 40%, transparent 100%);
        }

        /* ── Corner decoration ── */
        .corner-decor {
          position: absolute; top: 0; right: 0; width: 200px; height: 200px;
          pointer-events: none; overflow: hidden;
        }
        .corner-decor svg { position: absolute; top: 0; right: 0; }

        /* ── Drop zones ── */
        .zones { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; width: 100%; max-width: 900px; }
        @media(max-width:640px){ .zones { grid-template-columns: 1fr; } }

        .dropzone {
          position: relative; border: 1px solid var(--border);
          background: var(--bg-card);
          border-radius: 4px; overflow: hidden; transition: border-color 0.25s, box-shadow 0.25s;
          clip-path: polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 20px 100%, 0 calc(100% - 20px));
        }
        .dropzone::before {
          content: ''; position: absolute; inset: 0; opacity: 0; transition: opacity 0.3s;
          background: radial-gradient(ellipse at center, var(--amber-glow) 0%, transparent 70%);
        }
        .dropzone:hover { border-color: var(--border-glow); box-shadow: 0 0 30px rgba(0,100,200,0.15); }
        .dropzone:hover::before { opacity: 1; }
        .dropzone--active { border-color: var(--amber-dim); box-shadow: 0 0 24px rgba(240,165,0,0.12); }
        .dropzone--active::before { opacity: 1; }

        .dropzone__inner {
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          padding: 32px 20px; cursor: pointer; min-height: 200px; gap: 8px;
        }
        .dropzone__version {
          font-family: var(--font-mono); font-size: 10px; letter-spacing: 3px;
          color: var(--amber); background: rgba(240,165,0,0.1);
          border: 1px solid var(--amber-dim); padding: 2px 10px; border-radius: 2px;
        }
        .dropzone__label { font-family: var(--font-hud); font-size: 18px; font-weight: 600; color: var(--text-hi); letter-spacing: 1px; }
        .dropzone__filename { font-family: var(--font-mono); font-size: 11px; color: var(--text-mid); text-align: center; word-break: break-all; }
        .dropzone__size { font-family: var(--font-mono); font-size: 10px; color: var(--cyan-dim); }
        .dropzone__remove {
          position: absolute; top: 10px; right: 10px; background: rgba(224,60,60,0.2);
          border: 1px solid rgba(224,60,60,0.5); color: var(--red); border-radius: 2px;
          width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;
          cursor: pointer; transition: background 0.2s;
        }
        .dropzone__remove:hover { background: rgba(224,60,60,0.4); }

        /* ── VS divider ── */
        .vs-divider {
          display: flex; align-items: center; justify-content: center;
          font-family: var(--font-mono); font-size: 11px; color: var(--text-lo); letter-spacing: 2px;
          margin: 4px 0; gap: 12px;
        }
        .vs-divider::before, .vs-divider::after {
          content: ''; flex: 1; height: 1px; background: var(--border);
        }

        /* ── Compare button ── */
        .cta-wrap { margin-top: 32px; display: flex; flex-direction: column; align-items: center; gap: 8px; }
        .cta-btn {
          position: relative; font-family: var(--font-hud); font-size: 18px; font-weight: 700;
          letter-spacing: 3px; color: var(--bg-deep); background: var(--amber);
          border: none; padding: 16px 56px; cursor: pointer; border-radius: 2px;
          clip-path: polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%);
          transition: background 0.2s, box-shadow 0.2s; text-transform: uppercase;
          box-shadow: 0 0 30px rgba(240,165,0,0.3);
        }
        .cta-btn:hover:not(:disabled) { background: #ffc72c; box-shadow: 0 0 50px rgba(240,165,0,0.5); }
        .cta-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .cta-hint { font-family: var(--font-mono); font-size: 10px; color: var(--text-lo); letter-spacing: 2px; }

        /* ── Progress panel ── */
        .progress-panel {
          width: 100%; max-width: 900px; margin-top: 32px;
          background: var(--bg-panel); border: 1px solid var(--border);
          border-radius: 4px; overflow: hidden;
          clip-path: polygon(0 0, calc(100% - 24px) 0, 100% 24px, 100% 100%, 24px 100%, 0 calc(100% - 24px));
        }
        .progress-panel__header {
          background: rgba(0,40,80,0.5); border-bottom: 1px solid var(--border);
          padding: 10px 20px; display: flex; align-items: center; gap: 10px;
          font-family: var(--font-mono); font-size: 11px; color: var(--cyan); letter-spacing: 2px;
        }
        .progress-panel__header::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: var(--cyan); box-shadow: 0 0 8px var(--cyan); animation: blink 1s infinite; }
        .progress-panel__body { padding: 20px 24px; display: flex; flex-direction: column; gap: 12px; }

        .step {
          display: flex; align-items: center; gap: 14px; padding: 12px 16px;
          border: 1px solid transparent; border-radius: 2px; transition: all 0.3s;
          background: transparent;
        }
        .step--done { border-color: rgba(0,201,122,0.2); background: rgba(0,201,122,0.04); }
        .step--active { border-color: rgba(240,165,0,0.35); background: rgba(240,165,0,0.07); animation: step-pulse 1.5s ease-in-out infinite; }
        .step--pending { opacity: 0.35; }
        @keyframes step-pulse { 0%,100%{ box-shadow: 0 0 0 rgba(240,165,0,0); } 50%{ box-shadow: 0 0 16px rgba(240,165,0,0.2); } }

        .step__num {
          font-family: var(--font-mono); font-size: 11px; min-width: 28px; height: 28px;
          display: flex; align-items: center; justify-content: center;
          border: 1px solid var(--border); border-radius: 2px; color: var(--text-lo);
        }
        .step--done .step__num { border-color: var(--green); color: var(--green); }
        .step--active .step__num { border-color: var(--amber); color: var(--amber); animation: blink 0.9s infinite; }

        .step__info { flex: 1; }
        .step__label { font-family: var(--font-hud); font-size: 15px; font-weight: 600; letter-spacing: 0.5px; }
        .step--done .step__label { color: var(--green); }
        .step--active .step__label { color: var(--amber); }
        .step--pending .step__label { color: var(--text-mid); }
        .step__sub { font-family: var(--font-mono); font-size: 10px; color: var(--text-lo); margin-top: 2px; letter-spacing: 1px; }

        .step__bar-wrap { width: 140px; height: 3px; background: var(--border); border-radius: 2px; overflow: hidden; }
        .step__bar { height: 100%; border-radius: 2px; }
        .step--done .step__bar { width: 100%; background: var(--green); }
        .step--active .step__bar { width: 60%; background: var(--amber); animation: bar-flow 1.2s ease-in-out infinite; }
        .step--pending .step__bar { width: 0%; background: var(--border); }
        @keyframes bar-flow { 0%{ width:5% } 50%{ width:75% } 100%{ width:5% } }

        /* ── Overall progress bar ── */
        .overall-bar-wrap { margin: 0 24px 20px; }
        .overall-bar-label { display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 10px; color: var(--text-mid); margin-bottom: 6px; letter-spacing: 1px; }
        .overall-bar-track { height: 4px; background: var(--border); border-radius: 2px; overflow: hidden; }
        .overall-bar-fill { height: 100%; background: linear-gradient(90deg, var(--cyan) 0%, var(--amber) 100%); border-radius: 2px; transition: width 0.5s ease; box-shadow: 0 0 8px rgba(0,212,255,0.5); }

        /* ── Result banner ── */
        .result-banner {
          width: 100%; max-width: 900px; margin-top: 20px;
          padding: 16px 24px; border-radius: 4px; display: flex; align-items: center; gap: 12px;
          font-family: var(--font-hud); font-size: 16px; letter-spacing: 0.5px;
          clip-path: polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px));
        }
        .result-banner--ok { background: rgba(0,201,122,0.08); border: 1px solid rgba(0,201,122,0.3); color: var(--green); }
        .result-banner--err { background: rgba(224,60,60,0.08); border: 1px solid rgba(224,60,60,0.3); color: var(--red); }
        .result-banner__msg { flex: 1; }
        .result-banner__code { font-family: var(--font-mono); font-size: 10px; opacity: 0.6; letter-spacing: 2px; }

        /* ── Footer info strip ── */
        .footer-strip {
          margin-top: 56px; width: 100%; max-width: 900px; padding-top: 16px;
          border-top: 1px solid var(--border);
          display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px;
          font-family: var(--font-mono); font-size: 10px; color: var(--text-lo); letter-spacing: 1.5px;
        }
      `}</style>

      {/* ── PRIMARY WATERMARK: Wide-body airliner — top view, technical blueprint style ── */}
      <svg className="watermark" width="900" height="900" viewBox="0 0 900 900" xmlns="http://www.w3.org/2000/svg" fill="none">
        <g transform="translate(450,450) rotate(-20)">
          {/* ── Fuselage — main barrel ── */}
          <path d="M-310,0 Q-300,-28 -250,-32 L200,-32 Q240,-32 270,-18 Q300,-8 320,0 Q300,8 270,18 Q240,32 200,32 L-250,32 Q-300,28 -310,0Z" fill="white"/>
          {/* Nose section — pointed, tapered */}
          <path d="M320,0 Q335,-6 355,-3 Q368,0 355,3 Q335,6 320,0Z" fill="white"/>
          {/* Nose radome dome */}
          <ellipse cx="350" cy="0" rx="18" ry="8" fill="white" opacity="0.6"/>
          {/* Cockpit windows cutout shape */}
          <path d="M290,-18 Q310,-26 330,-20 L328,-10 Q308,-16 290,-10Z" fill="white" opacity="0.4"/>
          {/* Tail cone */}
          <path d="M-310,0 Q-330,-5 -340,0 Q-330,5 -310,0Z" fill="white"/>
          {/* APU exhaust nub */}
          <ellipse cx="-338" cy="0" rx="6" ry="3" fill="white" opacity="0.5"/>

          {/* ── Main wing — left (up) ── */}
          {/* Wing root to tip — swept planform */}
          <path d="M60,-32 Q80,-100 110,-190 Q130,-260 140,-310 L158,-300 Q148,-248 128,-178 Q100,-90 82,-32Z" fill="white"/>
          {/* Wing leading edge detail stripe */}
          <path d="M60,-32 Q78,-95 108,-185 Q128,-255 138,-305 L142,-302 Q132,-250 112,-180 Q82,-90 64,-32Z" fill="white" opacity="0.5"/>
          {/* Winglet — upswept blade */}
          <path d="M140,-310 Q148,-335 156,-342 Q162,-346 165,-340 Q160,-328 158,-300Z" fill="white"/>
          {/* Winglet side fin */}
          <path d="M158,-300 Q165,-310 168,-305 L165,-295 Q162,-298 158,-300Z" fill="white" opacity="0.6"/>
          {/* Flap track fairings */}
          <ellipse cx="95" cy="-95" rx="7" ry="14" fill="white" opacity="0.55" transform="rotate(-30,95,-95)"/>
          <ellipse cx="110" cy="-155" rx="6" ry="11" fill="white" opacity="0.45" transform="rotate(-30,110,-155)"/>
          {/* Aileron panel line */}
          <path d="M120,-220 L135,-295" stroke="white" strokeWidth="1.5" opacity="0.35"/>
          {/* Spoiler lines */}
          <path d="M88,-120 L100,-170" stroke="white" strokeWidth="1" opacity="0.25"/>
          <path d="M80,-95 L92,-135" stroke="white" strokeWidth="1" opacity="0.25"/>

          {/* ── Main wing — right (down) ── */}
          <path d="M60,32 Q80,100 110,190 Q130,260 140,310 L158,300 Q148,248 128,178 Q100,90 82,32Z" fill="white"/>
          <path d="M60,32 Q78,95 108,185 Q128,255 138,305 L142,302 Q132,250 112,180 Q82,90 64,32Z" fill="white" opacity="0.5"/>
          <path d="M140,310 Q148,335 156,342 Q162,346 165,340 Q160,328 158,300Z" fill="white"/>
          <path d="M158,300 Q165,310 168,305 L165,295 Q162,298 158,300Z" fill="white" opacity="0.6"/>
          <ellipse cx="95" cy="95" rx="7" ry="14" fill="white" opacity="0.55" transform="rotate(30,95,95)"/>
          <ellipse cx="110" cy="155" rx="6" ry="11" fill="white" opacity="0.45" transform="rotate(30,110,155)"/>
          <path d="M120,220 L135,295" stroke="white" strokeWidth="1.5" opacity="0.35"/>
          <path d="M88,120 L100,170" stroke="white" strokeWidth="1" opacity="0.25"/>
          <path d="M80,95 L92,135" stroke="white" strokeWidth="1" opacity="0.25"/>

          {/* ── Engine 1 — left wing inner pylon ── */}
          {/* Pylon */}
          <path d="M72,-65 L82,-115 L86,-115 L76,-65Z" fill="white" opacity="0.7"/>
          {/* Nacelle — outer shell */}
          <path d="M55,-115 Q62,-138 82,-142 Q102,-138 110,-115 Q102,-100 82,-97 Q62,-100 55,-115Z" fill="white"/>
          {/* Nacelle intake ring */}
          <ellipse cx="82" cy="-115" rx="28" ry="10" fill="white" opacity="0.5"/>
          {/* Nacelle center highlight */}
          <ellipse cx="82" cy="-120" rx="10" ry="4" fill="white" opacity="0.3"/>
          {/* Thrust reverser line */}
          <path d="M60,-115 Q82,-110 108,-115" stroke="white" strokeWidth="1.2" opacity="0.4" fill="none"/>

          {/* ── Engine 2 — left wing outer pylon ── */}
          <path d="M108,-178 L116,-218 L120,-218 L112,-178Z" fill="white" opacity="0.7"/>
          <path d="M95,-218 Q102,-238 116,-241 Q130,-238 138,-218 Q130,-205 116,-202 Q102,-205 95,-218Z" fill="white"/>
          <ellipse cx="116" cy="-218" rx="23" ry="8" fill="white" opacity="0.5"/>
          <ellipse cx="116" cy="-222" rx="8" ry="3" fill="white" opacity="0.3"/>
          <path d="M100,-218 Q116,-214 132,-218" stroke="white" strokeWidth="1.2" opacity="0.4" fill="none"/>

          {/* ── Engine 3 — right wing inner pylon ── */}
          <path d="M72,65 L82,115 L86,115 L76,65Z" fill="white" opacity="0.7"/>
          <path d="M55,115 Q62,138 82,142 Q102,138 110,115 Q102,100 82,97 Q62,100 55,115Z" fill="white"/>
          <ellipse cx="82" cy="115" rx="28" ry="10" fill="white" opacity="0.5"/>
          <ellipse cx="82" cy="120" rx="10" ry="4" fill="white" opacity="0.3"/>
          <path d="M60,115 Q82,110 108,115" stroke="white" strokeWidth="1.2" opacity="0.4" fill="none"/>

          {/* ── Engine 4 — right wing outer pylon ── */}
          <path d="M108,178 L116,218 L120,218 L112,178Z" fill="white" opacity="0.7"/>
          <path d="M95,218 Q102,238 116,241 Q130,238 138,218 Q130,205 116,202 Q102,205 95,218Z" fill="white"/>
          <ellipse cx="116" cy="218" rx="23" ry="8" fill="white" opacity="0.5"/>
          <ellipse cx="116" cy="222" rx="8" ry="3" fill="white" opacity="0.3"/>
          <path d="M100,218 Q116,214 132,218" stroke="white" strokeWidth="1.2" opacity="0.4" fill="none"/>

          {/* ── Horizontal stabilizer — left ── */}
          <path d="M-270,-32 Q-255,-75 -232,-90 Q-215,-98 -205,-95 L-208,-82 Q-218,-85 -232,-78 Q-252,-64 -264,-32Z" fill="white"/>
          {/* HS leading edge */}
          <path d="M-270,-32 Q-254,-72 -232,-87 L-234,-82 Q-254,-68 -268,-32Z" fill="white" opacity="0.45"/>
          {/* HS elevator line */}
          <path d="M-240,-68 L-218,-90" stroke="white" strokeWidth="1.2" opacity="0.3" fill="none"/>

          {/* ── Horizontal stabilizer — right ── */}
          <path d="M-270,32 Q-255,75 -232,90 Q-215,98 -205,95 L-208,82 Q-218,85 -232,78 Q-252,64 -264,32Z" fill="white"/>
          <path d="M-270,32 Q-254,72 -232,87 L-234,82 Q-254,68 -268,32Z" fill="white" opacity="0.45"/>
          <path d="M-240,68 L-218,90" stroke="white" strokeWidth="1.2" opacity="0.3" fill="none"/>

          {/* ── Vertical stabilizer (top view — shows as slim dorsal fin) ── */}
          <path d="M-270,-32 Q-252,-20 -240,-10 L-238,-8 L-238,0 L-310,0 L-310,-4 Q-276,-10 -268,-26Z" fill="white" opacity="0.6"/>

          {/* ── Fuselage detail lines — panel seams ── */}
          <path d="M200,-32 L200,32" stroke="white" strokeWidth="0.8" opacity="0.2"/>
          <path d="M100,-32 L100,32" stroke="white" strokeWidth="0.8" opacity="0.2"/>
          <path d="M0,-32 L0,32" stroke="white" strokeWidth="0.8" opacity="0.2"/>
          <path d="M-100,-32 L-100,32" stroke="white" strokeWidth="0.8" opacity="0.2"/>
          <path d="M-200,-32 L-200,32" stroke="white" strokeWidth="0.8" opacity="0.2"/>
          {/* Center line */}
          <line x1="-340" y1="0" x2="370" y2="0" stroke="white" strokeWidth="0.5" strokeDasharray="12,8" opacity="0.15"/>
          {/* Wing box spar lines */}
          <path d="M60,-32 L60,32" stroke="white" strokeWidth="0.8" opacity="0.2"/>
          <path d="M180,-32 L180,32" stroke="white" strokeWidth="0.8" opacity="0.15"/>

          {/* ── Landing gear doors ── */}
          <ellipse cx="40" cy="0" rx="18" ry="10" fill="white" opacity="0.25"/>
          <ellipse cx="-40" cy="0" rx="18" ry="10" fill="white" opacity="0.25"/>
          <ellipse cx="90" cy="-32" rx="8" ry="5" fill="white" opacity="0.2"/>
          <ellipse cx="90" cy="32" rx="8" ry="5" fill="white" opacity="0.2"/>

          {/* ── Overwing exits (small rectangles) ── */}
          <rect x="30" y="-36" width="18" height="6" rx="1" fill="white" opacity="0.3"/>
          <rect x="30" y="30" width="18" height="6" rx="1" fill="white" opacity="0.3"/>
          <rect x="55" y="-36" width="16" height="6" rx="1" fill="white" opacity="0.3"/>
          <rect x="55" y="30" width="16" height="6" rx="1" fill="white" opacity="0.3"/>
        </g>
      </svg>

      {/* ── SECONDARY WATERMARK: Fighter jet top-view ── */}
      <svg className="watermark-top" width="520" height="520" viewBox="0 0 520 520" xmlns="http://www.w3.org/2000/svg" fill="none">
        <g transform="translate(260,260) rotate(15)">
          {/* Fuselage — slender delta fighter */}
          <path d="M-20,-220 Q0,-240 20,-220 L28,-60 Q28,10 20,50 L10,100 Q10,115 0,120 Q-10,115 -10,100 L-20,50 Q-28,10 -28,-60Z" fill="white"/>
          {/* Nose spike / pitot */}
          <path d="M-3,-240 L0,-260 L3,-240 Q0,-245 -3,-240Z" fill="white" opacity="0.7"/>
          {/* Canopy */}
          <path d="M-10,-165 Q0,-175 10,-165 L12,-130 Q0,-125 -12,-130Z" fill="white" opacity="0.45"/>
          {/* Canopy rail */}
          <path d="M-10,-165 L-12,-130" stroke="white" strokeWidth="1" opacity="0.35"/>
          <path d="M10,-165 L12,-130" stroke="white" strokeWidth="1" opacity="0.35"/>

          {/* ── Delta wing — left ── */}
          <path d="M-28,-60 Q-70,-40 -130,10 Q-175,50 -190,90 L-165,95 Q-148,58 -110,22 Q-60,-15 -20,0 L-20,50 L-28,50Z" fill="white"/>
          {/* Wing leading edge sharp line */}
          <path d="M-28,-60 Q-68,-38 -128,12 L-132,8 Q-70,-42 -28,-64Z" fill="white" opacity="0.4"/>
          {/* Wing trailing edge */}
          <path d="M-20,50 Q-90,80 -165,95 L-162,100 Q-88,86 -18,56Z" fill="white" opacity="0.35"/>
          {/* Elevon line */}
          <path d="M-100,60 Q-140,78 -162,95" stroke="white" strokeWidth="1.2" opacity="0.3" fill="none"/>
          {/* Wing panel seam */}
          <path d="M-60,-20 L-120,65" stroke="white" strokeWidth="0.8" opacity="0.2"/>

          {/* ── Delta wing — right ── */}
          <path d="M28,-60 Q70,-40 130,10 Q175,50 190,90 L165,95 Q148,58 110,22 Q60,-15 20,0 L20,50 L28,50Z" fill="white"/>
          <path d="M28,-60 Q68,-38 128,12 L132,8 Q70,-42 28,-64Z" fill="white" opacity="0.4"/>
          <path d="M20,50 Q90,80 165,95 L162,100 Q88,86 18,56Z" fill="white" opacity="0.35"/>
          <path d="M100,60 Q140,78 162,95" stroke="white" strokeWidth="1.2" opacity="0.3" fill="none"/>
          <path d="M60,-20 L120,65" stroke="white" strokeWidth="0.8" opacity="0.2"/>

          {/* ── Twin vertical tails (seen from top as small fins) ── */}
          <path d="M-18,55 Q-25,80 -22,100 L-18,98 Q-20,78 -15,56Z" fill="white" opacity="0.6"/>
          <path d="M18,55 Q25,80 22,100 L18,98 Q20,78 15,56Z" fill="white" opacity="0.6"/>

          {/* ── Twin engine nozzles ── */}
          <ellipse cx="-10" cy="115" rx="8" ry="6" fill="white" opacity="0.5"/>
          <ellipse cx="10" cy="115" rx="8" ry="6" fill="white" opacity="0.5"/>
          {/* Afterburner ring */}
          <ellipse cx="-10" cy="118" rx="5" ry="3" fill="white" opacity="0.25"/>
          <ellipse cx="10" cy="118" rx="5" ry="3" fill="white" opacity="0.25"/>
          {/* Engine intake — LERX blends */}
          <path d="M-25,-80 Q-35,-50 -30,-20 L-26,-22 Q-30,-50 -22,-80Z" fill="white" opacity="0.45"/>
          <path d="M25,-80 Q35,-50 30,-20 L26,-22 Q30,-50 22,-80Z" fill="white" opacity="0.45"/>

          {/* ── Centerline weapons/stores ── */}
          <rect x="-3" y="-50" width="6" height="30" rx="3" fill="white" opacity="0.2"/>
          <rect x="-3" y="10" width="6" height="25" rx="3" fill="white" opacity="0.2"/>

          {/* ── Fuselage panel lines ── */}
          <line x1="0" y1="-240" x2="0" y2="120" stroke="white" strokeWidth="0.5" strokeDasharray="8,6" opacity="0.12"/>
          <path d="M-20,-100 L20,-100" stroke="white" strokeWidth="0.8" opacity="0.2"/>
          <path d="M-22,-140 L22,-140" stroke="white" strokeWidth="0.8" opacity="0.2"/>
          <path d="M-26,-20 L26,-20" stroke="white" strokeWidth="0.8" opacity="0.2"/>
        </g>
      </svg>

      <div className="page">
        <header className="header" style={{position:"relative"}}>
          <div className="corner-decor">
            <svg width="200" height="200" viewBox="0 0 200 200">
              <path d="M200,0 L200,80 L120,0Z" fill="rgba(240,165,0,0.06)"/>
              <path d="M200,0 L200,40 L160,0Z" fill="rgba(240,165,0,0.1)"/>
              <line x1="200" y1="0" x2="200" y2="200" stroke="rgba(240,165,0,0.08)" strokeWidth="1"/>
            </svg>
          </div>
          <div className="header__badge">◈ AERONAUTICAL INFORMATION PUBLICATION ◈</div>
          <h1 className="header__title">AIP <span>TEXT</span> COMPARE</h1>
          <p className="header__subtitle"> DOCUMENT DIFFERENTIAL ANALYSIS SYSTEM</p>
          <div className="header__rule"/>
        </header>

        <div className="zones">
          <DropZone file={file1} setFile={setFile1} label="Previous Revision" version="AMDT-OLD" />
          <DropZone file={file2} setFile={setFile2} label="Current Revision" version="AMDT-NEW" />
        </div>

        <div className="vs-divider" style={{width:"100%",maxWidth:"900px",marginTop:"8px"}}>
          ▸ DIFFERENTIAL VECTOR ◂
        </div>

        <div className="cta-wrap">
          <button className="cta-btn" onClick={handleCompare} disabled={loading}>
            {loading
              ? <span style={{display:"flex",alignItems:"center",gap:"10px"}}><Loader2 size={18} style={{animation:"spin 1s linear infinite"}}/> PROCESSING</span>
              : "INITIATE COMPARISON"}
          </button>
          
        </div>

        {loading && (
          <div className="progress-panel" style={{animation:"fadeIn 0.4s ease"}}>
            <div className="progress-panel__header">COMPARISON PIPELINE · LIVE STATUS</div>
            <div className="overall-bar-wrap" style={{marginTop:"20px"}}>
              <div className="overall-bar-label">
                <span>OVERALL PROGRESS</span>
                <span>{Math.round((currentStep / PROGRESS_STEPS.length) * 100)}%</span>
              </div>
              <div className="overall-bar-track">
                <div className="overall-bar-fill" style={{width:`${(currentStep/PROGRESS_STEPS.length)*100}%`}}/>
              </div>
            </div>
            <div className="progress-panel__body">
              {PROGRESS_STEPS.map((step, i) => {
                const state = i + 1 < currentStep ? "done" : i + 1 === currentStep ? "active" : "pending";
                return (
                  <div key={step.id} className={`step step--${state}`}>
                    <div className="step__num">
                      {state === "done" ? <CheckCircle2 size={14}/> : `0${step.id}`}
                    </div>
                    <div className="step__info">
                      <div className="step__label">{step.label}</div>
                      <div className="step__sub">{step.sublabel}</div>
                    </div>
                    <div className="step__bar-wrap">
                      <div className="step__bar"/>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {result && (
          <div className={`result-banner result-banner--${result.ok ? "ok" : "err"}`}>
            {result.ok ? <CheckCircle2 size={20}/> : <AlertCircle size={20}/>}
            <span className="result-banner__msg">{result.msg}</span>
            <span className="result-banner__code">{result.ok ? "STATUS · 200 OK" : "STATUS · ERR"}</span>
          </div>
        )}

       
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </>
  );
}