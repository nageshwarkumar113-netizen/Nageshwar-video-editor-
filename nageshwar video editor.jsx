import { useState, useRef, useEffect } from "react";

const FILTERS = [
  { id: "none",       label: "Original",  css: "none",                                          icon: "\ud83c\udfac" },
  { id: "grayscale",  label: "B&W",       css: "grayscale(100%)",                               icon: "\u2b1b" },
  { id: "sepia",      label: "Sepia",     css: "sepia(100%)",                                   icon: "\ud83d\udfe4" },
  { id: "saturate",   label: "Vivid",     css: "saturate(200%)",                                icon: "\ud83c\udf08" },
  { id: "brightness", label: "Bright",    css: "brightness(160%)",                              icon: "\u2600\ufe0f" },
  { id: "contrast",   label: "Contrast",  css: "contrast(180%)",                                icon: "\ud83d\udd32" },
  { id: "invert",     label: "Invert",    css: "invert(100%)",                                  icon: "\ud83d\udd04" },
  { id: "hue",        label: "Hue Shift", css: "hue-rotate(180deg)",                            icon: "\ud83c\udfa8" },
  { id: "dream",      label: "Dream",     css: "blur(2px) brightness(110%)",                    icon: "\u2728" },
  { id: "vintage",    label: "Vintage",   css: "sepia(60%) contrast(110%) brightness(90%)",     icon: "\ud83d\udcf7" },
];

const AI_EFFECTS = [
  { id: "cinema", label: "Cinematic",  desc: "Hollywood grade color grading", icon: "\ud83c\udfa5", filter: "contrast(120%) saturate(80%) brightness(95%)" },
  { id: "night",  label: "Night Mode", desc: "Dark atmospheric look",         icon: "\ud83c\udf19", filter: "brightness(60%) saturate(120%) hue-rotate(200deg)" },
  { id: "warm",   label: "Warm Glow",  desc: "Golden hour feel",              icon: "\ud83c\udf05", filter: "sepia(40%) saturate(150%) brightness(110%)" },
  { id: "cool",   label: "Ice Cold",   desc: "Cool blue tones",               icon: "\u2744\ufe0f", filter: "hue-rotate(180deg) saturate(120%) brightness(90%)" },
  { id: "retro",  label: "Retro 80s",  desc: "Nostalgic vintage look",        icon: "\ud83d\udcfc", filter: "sepia(50%) hue-rotate(300deg) saturate(180%)" },
  { id: "neon",   label: "Neon Glow",  desc: "Cyberpunk neon effect",         icon: "\ud83d\udc9c", filter: "saturate(300%) contrast(130%) hue-rotate(270deg)" },
];

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];

const S = {
  panel: { background: "#08080f", borderLeft: "1px solid #1a1a2e", display: "flex", flexDirection: "column", overflow: "hidden", width: "320px" },
  sectionTitle: { fontSize: "11px", color: "#6b7280", marginBottom: "10px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px" },
  card: { background: "#0d0d1a", borderRadius: "10px", border: "1px solid #1a1a2e", padding: "12px" },
  btn: (active) => ({
    background: active ? "linear-gradient(135deg,#7c3aed33,#06b6d433)" : "#0d0d1a",
    border: `1px solid ${active ? "#7c3aed" : "#1a1a2e"}`,
    borderRadius: "8px", color: active ? "#a78bfa" : "#9ca3af",
    cursor: "pointer", transition: "all 0.18s",
  }),
  gradBtn: { background: "linear-gradient(135deg,#7c3aed,#06b6d4)", border: "none", borderRadius: "8px", color: "white", fontWeight: "700", cursor: "pointer" },
};

export default function NageshwarVideoEditor() {
  const videoRef      = useRef(null);
  const canvasRef     = useRef(null);
  const fileInputRef  = useRef(null);
  const trimTimerRef  = useRef(null);

  const [videoSrc,    setVideoSrc]    = useState(null);
  const [videoFile,   setVideoFile]   = useState(null);
  const [videoName,   setVideoName]   = useState("");
  const [isPlaying,   setIsPlaying]   = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration,    setDuration]    = useState(0);
  const [volume,      setVolume]      = useState(1);
  const [isMuted,     setIsMuted]     = useState(false);
  const [activeFilter,setActiveFilter]= useState("none");
  const [activeAI,    setActiveAI]    = useState(null);
  const [speed,       setSpeed]       = useState(1);
  const [brightness,  setBrightness]  = useState(100);
  const [contrast,    setContrast]    = useState(100);
  const [saturation,  setSaturation]  = useState(100);
  const [activeTab,   setActiveTab]   = useState("filters");
  const [aiThinking,  setAiThinking]  = useState(false);
  const [aiMessage,   setAiMessage]   = useState("");
  const [trimStart,   setTrimStart]   = useState(0);
  const [trimEnd,     setTrimEnd]     = useState(100);
  const [showExport,  setShowExport]  = useState(false);
  const [isDragging,  setIsDragging]  = useState(false);
  const [rotation,    setRotation]    = useState(0);
  const [flipH,       setFlipH]       = useState(false);
  const [flipV,       setFlipV]       = useState(false);
  const [exportStatus,setExportStatus]= useState("");   // "", "recording", "done", "error"
  const [exportProgress,setExportProgress] = useState(0);
  const [toast,       setToast]       = useState(null);
  const [screenshotURL,setScreenshotURL] = useState(null);

  // \u2500\u2500 helpers \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  const showToast = (msg, type = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const getFilterCSS = () => {
    if (activeAI) return AI_EFFECTS.find(e => e.id === activeAI)?.filter || "none";
    if (activeFilter !== "none") return FILTERS.find(f => f.id === activeFilter)?.css || "none";
    return `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
  };

  const getTransformCSS = () => {
    const sx = flipH ? -1 : 1, sy = flipV ? -1 : 1;
    return `rotate(${rotation}deg) scale(${sx},${sy})`;
  };

  const formatTime = (t) => {
    if (!isFinite(t)) return "00:00";
    const m = Math.floor(t / 60).toString().padStart(2,"0");
    const s = Math.floor(t % 60).toString().padStart(2,"0");
    return `${m}:${s}`;
  };

  // \u2500\u2500 upload \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  const handleFileUpload = (file) => {
    if (!file || !file.type.startsWith("video/")) { showToast("\u274c Sirf video files allowed hain", "error"); return; }
    if (videoSrc) URL.revokeObjectURL(videoSrc);
    const url = URL.createObjectURL(file);
    setVideoSrc(url); setVideoFile(file); setVideoName(file.name);
    setActiveFilter("none"); setActiveAI(null);
    setBrightness(100); setContrast(100); setSaturation(100);
    setSpeed(1); setRotation(0); setFlipH(false); setFlipV(false);
    setTrimStart(0); setTrimEnd(100);
    setIsPlaying(false); setCurrentTime(0);
    setAiMessage(""); setExportStatus(""); setScreenshotURL(null);
    showToast("\u2705 Video load ho gayi!", "success");
  };

  // \u2500\u2500 playback \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  useEffect(() => { if (videoRef.current) videoRef.current.playbackRate = speed; }, [speed]);

  const togglePlay = () => {
    if (!videoRef.current || !videoSrc) return;
    if (isPlaying) { videoRef.current.pause(); setIsPlaying(false); }
    else           { videoRef.current.play();  setIsPlaying(true);  }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const t = videoRef.current.currentTime;
    setCurrentTime(t);
    // Trim: auto-stop at end point
    const endSec = (trimEnd / 100) * duration;
    if (t >= endSec && isPlaying) {
      videoRef.current.pause(); setIsPlaying(false);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) { setDuration(videoRef.current.duration); setTrimEnd(100); }
  };

  const handleSeek = (e) => {
    const val = parseFloat(e.target.value);
    if (videoRef.current) videoRef.current.currentTime = val;
    setCurrentTime(val);
  };

  const handleVolume = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val); if (videoRef.current) videoRef.current.volume = val;
    setIsMuted(val === 0);
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const m = !isMuted; videoRef.current.muted = m; setIsMuted(m);
    showToast(m ? "\ud83d\udd07 Muted" : "\ud83d\udd0a Unmuted");
  };

  const skip = (sec) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.max(0, Math.min(duration, currentTime + sec));
  };

  // \u2500\u2500 trim preview \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  const previewTrim = () => {
    if (!videoRef.current) return;
    const start = (trimStart / 100) * duration;
    videoRef.current.currentTime = start;
    videoRef.current.play(); setIsPlaying(true);
    showToast("\u25b6\ufe0f Trim preview chal raha hai...");
  };

  // \u2500\u2500 screenshot \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  const takeScreenshot = () => {
    if (!videoRef.current) { showToast("\u274c Pehle video load karo", "error"); return; }
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.filter = getFilterCSS();
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(videoRef.current, -canvas.width / 2, -canvas.height / 2);
    ctx.restore();
    const url = canvas.toDataURL("image/png");
    setScreenshotURL(url);
    // Also trigger download
    const a = document.createElement("a");
    a.href = url; a.download = `nageshwar_screenshot_${Date.now()}.png`; a.click();
    showToast("\ud83d\udcf8 Screenshot save ho gayi!", "success");
  };

  // \u2500\u2500 export via MediaRecorder \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  const handleExport = async (quality) => {
    if (!videoRef.current || !videoSrc) { showToast("\u274c Pehle video load karo", "error"); return; }
    if (!window.MediaRecorder) { showToast("\u274c Aapka browser export support nahi karta", "error"); return; }

    setExportStatus("recording"); setExportProgress(0); setShowExport(false);
    showToast("\u23fa\ufe0f Recording shuru ho gayi...");

    const vid = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    canvas.width  = vid.videoWidth  || 1280;
    canvas.height = vid.videoHeight || 720;

    const startSec = (trimStart / 100) * duration;
    const endSec   = (trimEnd   / 100) * duration;
    vid.currentTime = startSec;

    const stream = canvas.captureStream(30);
    // Add audio track if possible
    try {
      const audioCtx = new AudioContext();
      const src = audioCtx.createMediaElementSource(vid);
      const dst = audioCtx.createMediaStreamDestination();
      src.connect(dst); src.connect(audioCtx.destination);
      dst.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    } catch (_) {}

    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9" : "video/webm";
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: quality === "hd" ? 8000000 : 3000000 });
    const chunks = [];

    recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href = url; a.download = `nageshwar_edited_${Date.now()}.webm`; a.click();
      URL.revokeObjectURL(url);
      setExportStatus("done"); setExportProgress(100);
      showToast("\u2705 Video export ho gayi! Download dekho.", "success");
      setTimeout(() => setExportStatus(""), 4000);
    };

    // Draw loop
    let animId;
    const drawFrame = () => {
      if (!vid.paused && !vid.ended) {
        ctx.save();
        ctx.filter = getFilterCSS();
        ctx.translate(canvas.width/2, canvas.height/2);
        ctx.rotate((rotation*Math.PI)/180);
        ctx.scale(flipH?-1:1, flipV?-1:1);
        ctx.drawImage(vid, -canvas.width/2, -canvas.height/2, canvas.width, canvas.height);
        ctx.restore();
        const prog = Math.min(100, ((vid.currentTime - startSec) / (endSec - startSec)) * 100);
        setExportProgress(Math.floor(prog));
      }
      if (vid.currentTime < endSec && exportStatus !== "") animId = requestAnimationFrame(drawFrame);
      else { recorder.stop(); cancelAnimationFrame(animId); vid.pause(); setIsPlaying(false); }
    };

    recorder.start(100);
    await vid.play(); setIsPlaying(true);
    animId = requestAnimationFrame(drawFrame);
  };

  // \u2500\u2500 AI analysis via Claude API \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  const handleAIAnalyze = async () => {
    if (!videoSrc) { showToast("\u274c Pehle video upload karo", "error"); return; }
    setAiThinking(true); setAiMessage("");

    // Capture a frame for Claude to analyze
    let imageBase64 = null;
    if (videoRef.current) {
      const c = document.createElement("canvas");
      c.width  = videoRef.current.videoWidth  || 640;
      c.height = videoRef.current.videoHeight || 360;
      c.getContext("2d").drawImage(videoRef.current, 0, 0);
      imageBase64 = c.toDataURL("image/jpeg", 0.7).split(",")[1];
    }

    try {
      const messages = imageBase64
        ? [{ role: "user", content: [
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: imageBase64 } },
            { type: "text", text: `Yeh video ka ek frame hai. Is video ko ek professional video editor ki tarah analyze karo. Hindi/Hinglish mein 2-3 lines mein practical suggestions do \u2014 jaise filter kaun sa lagana chahiye, brightness/contrast kaisa hona chahiye, koi special effect suitable hai kya? Response short aur direct rakho, bullet points mein.` }
          ]}]
        : [{ role: "user", content: "Ek video editor ke liye 3 AI tips do \u2014 filter, color grading, aur speed ke baare mein. Hindi mein, short bullet points." }];

      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 300, messages }),
      });
      const data = await res.json();
      const text = data.content?.map(b => b.text || "").join("") || "Analysis nahi ho saki.";
      setAiMessage(text);
    } catch (err) {
      setAiMessage("\ud83e\udd16 AI suggestions:\n\u2022 Cinematic filter try karo\n\u2022 Brightness 110% karo\n\u2022 Speed 1.25x rakho for pacing");
    }
    setAiThinking(false);
  };

  // \u2500\u2500 reset all \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  const resetAll = () => {
    setActiveFilter("none"); setActiveAI(null);
    setBrightness(100); setContrast(100); setSaturation(100);
    setRotation(0); setFlipH(false); setFlipV(false);
    setSpeed(1); setTrimStart(0); setTrimEnd(100);
    if (videoRef.current) { videoRef.current.volume = 1; videoRef.current.muted = false; }
    setVolume(1); setIsMuted(false);
    showToast("\ud83d\udd04 Sab reset ho gaya!");
  };

  const tabs = [
    { id: "filters",   label: "Filters",   icon: "\ud83c\udfa8" },
    { id: "ai",        label: "AI",        icon: "\ud83e\udd16" },
    { id: "adjust",    label: "Adjust",    icon: "\u2699\ufe0f" },
    { id: "transform", label: "Transform", icon: "\ud83d\udd04" },
    { id: "trim",      label: "Trim",      icon: "\u2702\ufe0f" },
  ];

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: "#0a0a0f", fontFamily: "'Segoe UI',system-ui,sans-serif", color: "#e0e0ff", overflow: "hidden" }}>

      {/* Toast */}
      {toast && (
        <div style={{ position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)", zIndex: 999,
          background: toast.type === "error" ? "#7f1d1d" : toast.type === "success" ? "#14532d" : "#1e1b4b",
          border: `1px solid ${toast.type === "error" ? "#ef4444" : toast.type === "success" ? "#22c55e" : "#7c3aed"}`,
          borderRadius: 10, padding: "10px 20px", fontSize: 13, fontWeight: 600, color: "white",
          boxShadow: "0 4px 20px #00000066", whiteSpace: "nowrap",
        }}>{toast.msg}</div>
      )}

      {/* Export progress bar */}
      {exportStatus === "recording" && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 998, height: 4, background: "#1a1a2e" }}>
          <div style={{ height: "100%", width: `${exportProgress}%`, background: "linear-gradient(90deg,#7c3aed,#06b6d4)", transition: "width 0.3s" }} />
        </div>
      )}

      {/* HEADER */}
      <div style={{ background: "linear-gradient(90deg,#1a0033,#0d1117,#001a33)", borderBottom: "1px solid #2a2a4a",
        padding: "10px 20px", display: "flex", alignItems: "center", justifyContent: "space-between",
        boxShadow: "0 4px 30px #7c3aed22", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ background: "linear-gradient(135deg,#7c3aed,#06b6d4)", borderRadius: 8, padding: "6px 12px",
            fontSize: 16, fontWeight: 900, boxShadow: "0 0 16px #7c3aed55" }}>\ud83c\udfac NVE</div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800,
              background: "linear-gradient(90deg,#a78bfa,#06b6d4)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              Nageshwar Video Editor</div>
            <div style={{ fontSize: 10, color: "#6b7280" }}>AI-Powered Professional Editor</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {videoSrc && <>
            <button onClick={takeScreenshot}
              style={{ ...S.gradBtn, padding: "7px 13px", fontSize: 12 }}>\ud83d\udcf8 Screenshot</button>
            <button onClick={resetAll}
              style={{ background:"transparent", border:"1px solid #4a4a7a", borderRadius:8, padding:"7px 13px", color:"#f87171", cursor:"pointer", fontSize:12, fontWeight:600 }}>\ud83d\udd04 Reset</button>
            <button onClick={() => setShowExport(true)}
              style={{ ...S.gradBtn, padding: "7px 13px", fontSize: 12 }}>\ud83d\udce4 Export</button>
          </>}
          <button onClick={() => fileInputRef.current?.click()}
            style={{ background:"transparent", border:"1px solid #4a4a7a", borderRadius:8, padding:"7px 13px", color:"#a78bfa", cursor:"pointer", fontSize:12, fontWeight:600 }}>
            \ud83d\udcc1 Open Video</button>
        </div>
      </div>

      {/* BODY */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

        {/* VIDEO AREA */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: 12, gap: 10, overflow: "hidden" }}>

          {/* Preview box */}
          <div style={{ flex: 1, background: "#050508", borderRadius: 14, border: "1px solid #1a1a2e",
            overflow: "hidden", position: "relative", display: "flex", alignItems: "center", justifyContent: "center",
            minHeight: 200, boxShadow: "0 0 40px #7c3aed11" }}
            onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={e => { e.preventDefault(); setIsDragging(false); handleFileUpload(e.dataTransfer.files[0]); }}>

            {videoSrc ? (
              <video ref={videoRef} src={videoSrc}
                style={{ maxWidth: "100%", maxHeight: "100%", filter: getFilterCSS(), transform: getTransformCSS(), transition: "filter 0.25s,transform 0.25s", display: "block" }}
                onTimeUpdate={handleTimeUpdate} onLoadedMetadata={handleLoadedMetadata}
                onEnded={() => setIsPlaying(false)} onClick={togglePlay} />
            ) : (
              <div style={{ textAlign: "center", padding: 32, opacity: isDragging ? 1 : 0.65, transition: "opacity 0.2s" }}>
                <div style={{ fontSize: 56, marginBottom: 12 }}>\ud83c\udfac</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: "#a78bfa", marginBottom: 6 }}>
                  {isDragging ? "Drop kar do!" : "Video Upload Karo"}</div>
                <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 20 }}>Drag & Drop ya neeche button dabao</div>
                <button onClick={() => fileInputRef.current?.click()}
                  style={{ ...S.gradBtn, padding: "11px 26px", fontSize: 14, boxShadow: "0 0 20px #7c3aed44", borderRadius: 10 }}>
                  \ud83d\udcc1 Video Choose Karo</button>
              </div>
            )}

            {isDragging && (
              <div style={{ position:"absolute", inset:0, background:"#7c3aed22", border:"2px dashed #7c3aed",
                borderRadius:14, display:"flex", alignItems:"center", justifyContent:"center", zIndex:10 }}>
                <span style={{ fontSize:22, color:"#a78bfa", fontWeight:800 }}>Drop Here! \ud83c\udfac</span>
              </div>
            )}

            {/* Export recording overlay */}
            {exportStatus === "recording" && (
              <div style={{ position:"absolute", inset:0, background:"#00000066", display:"flex",
                flexDirection:"column", alignItems:"center", justifyContent:"center", gap:12, zIndex:20 }}>
                <div style={{ fontSize:36 }}>\u23fa\ufe0f</div>
                <div style={{ color:"#f87171", fontWeight:700, fontSize:16 }}>Recording... {exportProgress}%</div>
                <div style={{ width:200, height:6, background:"#1a1a2e", borderRadius:4, overflow:"hidden" }}>
                  <div style={{ height:"100%", width:`${exportProgress}%`, background:"linear-gradient(90deg,#7c3aed,#06b6d4)" }} />
                </div>
              </div>
            )}
          </div>

          {/* CONTROLS */}
          {videoSrc && (
            <div style={{ background:"#0d0d1a", borderRadius:12, padding:"12px 14px", border:"1px solid #1a1a2e", flexShrink:0 }}>
              <div style={{ fontSize:11, color:"#4b5563", marginBottom:6, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                \ud83d\udcf9 {videoName}
              </div>
              {/* Seek bar */}
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
                <span style={{ fontSize:11, color:"#9ca3af", minWidth:38 }}>{formatTime(currentTime)}</span>
                <div style={{ flex:1, position:"relative", height:6 }}>
                  {/* Trim region highlight */}
                  <div style={{ position:"absolute", top:0, height:"100%",
                    left:`${trimStart}%`, width:`${trimEnd-trimStart}%`,
                    background:"#7c3aed44", borderRadius:4, pointerEvents:"none", zIndex:1 }} />
                  <input type="range" min="0" max={duration||1} step="0.05" value={currentTime}
                    onChange={handleSeek}
                    style={{ position:"absolute", inset:0, width:"100%", margin:0, zIndex:2, opacity:0.01, cursor:"pointer", height:"100%" }} />
                  <div style={{ width:"100%", height:"100%", background:"#1a1a2e", borderRadius:4, overflow:"hidden" }}>
                    <div style={{ height:"100%", width:`${duration?((currentTime/duration)*100):0}%`, background:"linear-gradient(90deg,#7c3aed,#06b6d4)" }} />
                  </div>
                </div>
                <span style={{ fontSize:11, color:"#9ca3af", minWidth:38 }}>{formatTime(duration)}</span>
              </div>
              {/* Buttons row */}
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:8 }}>
                {/* Play controls */}
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <button onClick={() => skip(-10)} title="-10s"
                    style={{ background:"none", border:"none", color:"#9ca3af", cursor:"pointer", fontSize:18, padding:"2px 4px" }}>\u23ee</button>
                  <button onClick={() => skip(-5)} title="-5s"
                    style={{ background:"none", border:"none", color:"#9ca3af", cursor:"pointer", fontSize:14, padding:"2px 4px" }}>-5s</button>
                  <button onClick={togglePlay}
                    style={{ ...S.gradBtn, borderRadius:"50%", width:40, height:40, fontSize:17,
                      display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 0 14px #7c3aed55" }}>
                    {isPlaying ? "\u23f8" : "\u25b6\ufe0f"}</button>
                  <button onClick={() => skip(5)} title="+5s"
                    style={{ background:"none", border:"none", color:"#9ca3af", cursor:"pointer", fontSize:14, padding:"2px 4px" }}>+5s</button>
                  <button onClick={() => skip(10)} title="+10s"
                    style={{ background:"none", border:"none", color:"#9ca3af", cursor:"pointer", fontSize:18, padding:"2px 4px" }}>\u23ed</button>
                </div>
                {/* Speed */}
                <div style={{ display:"flex", gap:3 }}>
                  {SPEEDS.map(s => (
                    <button key={s} onClick={() => { setSpeed(s); showToast(`\u26a1 Speed: ${s}x`); }}
                      style={{ ...S.btn(speed===s), padding:"3px 6px", fontSize:10, fontWeight:700 }}>{s}x</button>
                  ))}
                </div>
                {/* Volume */}
                <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                  <button onClick={toggleMute}
                    style={{ background:"none", border:"none", color:"#9ca3af", cursor:"pointer", fontSize:16 }}>
                    {isMuted ? "\ud83d\udd07" : volume>0.5 ? "\ud83d\udd0a" : "\ud83d\udd09"}</button>
                  <input type="range" min="0" max="1" step="0.05" value={isMuted?0:volume}
                    onChange={handleVolume}
                    style={{ width:70, accentColor:"#06b6d4", cursor:"pointer" }} />
                  <span style={{ fontSize:10, color:"#6b7280", minWidth:28 }}>{Math.round((isMuted?0:volume)*100)}%</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PANEL */}
        <div style={S.panel}>
          {/* Tabs */}
          <div style={{ display:"flex", borderBottom:"1px solid #1a1a2e", flexShrink:0 }}>
            {tabs.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                style={{ flex:1, background: activeTab===tab.id?"#1a1a2e":"transparent", border:"none",
                  borderBottom: activeTab===tab.id?"2px solid #7c3aed":"2px solid transparent",
                  color: activeTab===tab.id?"#a78bfa":"#6b7280", padding:"9px 4px", cursor:"pointer",
                  fontSize:10, fontWeight:700, display:"flex", flexDirection:"column", alignItems:"center", gap:2, transition:"all 0.18s" }}>
                <span style={{ fontSize:15 }}>{tab.icon}</span>{tab.label}
              </button>
            ))}
          </div>

          {/* Panel body */}
          <div style={{ flex:1, overflowY:"auto", padding:14 }}>

            {/* AI Analyze button */}
            {videoSrc && (
              <button onClick={handleAIAnalyze} disabled={aiThinking}
                style={{ width:"100%", background: aiThinking?"#1a1a2e":"linear-gradient(135deg,#7c3aed22,#06b6d422)",
                  border:"1px solid #7c3aed44", borderRadius:10, padding:"9px", color:"#a78bfa",
                  cursor: aiThinking?"not-allowed":"pointer", fontSize:12, fontWeight:700, marginBottom:12,
                  display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
                {aiThinking
                  ? <><span style={{ display:"inline-block", animation:"spin 1s linear infinite" }}>\u2699\ufe0f</span> AI Soch raha hai...</>
                  : "\ud83e\udd16 AI se Video Analyze Karwao"}
              </button>
            )}

            {aiMessage && (
              <div style={{ background:"#7c3aed11", border:"1px solid #7c3aed33", borderRadius:10,
                padding:12, marginBottom:14, fontSize:12, color:"#c4b5fd", lineHeight:1.7, whiteSpace:"pre-wrap" }}>
                <strong style={{ color:"#a78bfa" }}>\ud83e\udd16 AI:</strong><br />{aiMessage}
              </div>
            )}

            {/* \u2500\u2500 FILTERS \u2500\u2500 */}
            {activeTab==="filters" && (
              <div>
                <div style={S.sectionTitle}>Video Filters</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:7 }}>
                  {FILTERS.map(f => (
                    <button key={f.id}
                      onClick={() => { setActiveFilter(f.id); setActiveAI(null); showToast(`\ud83c\udfa8 ${f.label} filter laga diya`); }}
                      style={{ ...S.btn(activeFilter===f.id), padding:"9px 6px", fontSize:11, fontWeight:700,
                        display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
                      <span style={{ fontSize:19 }}>{f.icon}</span>{f.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* \u2500\u2500 AI EFFECTS \u2500\u2500 */}
            {activeTab==="ai" && (
              <div>
                <div style={S.sectionTitle}>AI Effects</div>
                {AI_EFFECTS.map(e => (
                  <button key={e.id}
                    onClick={() => { setActiveAI(activeAI===e.id?null:e.id); setActiveFilter("none"); showToast(`${e.icon} ${e.label} ${activeAI===e.id?"hata diya":"laga diya"}`); }}
                    style={{ ...S.btn(activeAI===e.id), width:"100%", padding:"11px 12px", marginBottom:7,
                      display:"flex", alignItems:"center", gap:11, textAlign:"left" }}>
                    <span style={{ fontSize:24 }}>{e.icon}</span>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:700, fontSize:13, color: activeAI===e.id?"#a78bfa":"#e0e0ff" }}>{e.label}</div>
                      <div style={{ fontSize:11, color:"#6b7280", marginTop:2 }}>{e.desc}</div>
                    </div>
                    {activeAI===e.id && <span style={{ color:"#7c3aed", fontSize:17 }}>\u2713</span>}
                  </button>
                ))}
              </div>
            )}

            {/* \u2500\u2500 ADJUST \u2500\u2500 */}
            {activeTab==="adjust" && (
              <div>
                <div style={S.sectionTitle}>Manual Adjustments</div>
                {[
                  { label:"\u2600\ufe0f Brightness", val:brightness, set:setBrightness, min:50,  max:200 },
                  { label:"\ud83d\udd32 Contrast",   val:contrast,   set:setContrast,   min:50,  max:200 },
                  { label:"\ud83c\udf08 Saturation", val:saturation, set:setSaturation, min:0,   max:300 },
                ].map(({ label, val, set, min, max }) => (
                  <div key={label} style={{ marginBottom:18 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                      <span style={{ fontSize:12, color:"#9ca3af" }}>{label}</span>
                      <span style={{ fontSize:12, color:"#a78bfa", fontWeight:700 }}>{val}%</span>
                    </div>
                    <input type="range" min={min} max={max} value={val}
                      onChange={e => { set(parseInt(e.target.value)); setActiveFilter("none"); setActiveAI(null); }}
                      style={{ width:"100%", accentColor:"#7c3aed", cursor:"pointer" }} />
                    <div style={{ display:"flex", justifyContent:"space-between", marginTop:3 }}>
                      <span style={{ fontSize:10, color:"#374151" }}>{min}%</span>
                      <button onClick={() => { set(100); showToast(`\ud83d\udd04 ${label} reset`); }}
                        style={{ background:"none", border:"none", color:"#6b7280", cursor:"pointer", fontSize:10, fontWeight:600 }}>Reset</button>
                      <span style={{ fontSize:10, color:"#374151" }}>{max}%</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* \u2500\u2500 TRANSFORM \u2500\u2500 */}
            {activeTab==="transform" && (
              <div>
                <div style={S.sectionTitle}>Transform</div>
                <div style={{ marginBottom:18 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                    <span style={{ fontSize:12, color:"#9ca3af" }}>\ud83d\udd04 Rotation</span>
                    <span style={{ fontSize:12, color:"#a78bfa", fontWeight:700 }}>{rotation}\u00b0</span>
                  </div>
                  <input type="range" min="-180" max="180" value={rotation}
                    onChange={e => setRotation(parseInt(e.target.value))}
                    style={{ width:"100%", accentColor:"#7c3aed", cursor:"pointer" }} />
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:7, marginBottom:12 }}>
                  <button onClick={() => { setFlipH(!flipH); showToast(flipH?"\u2194\ufe0f Flip hata diya":"\u2194\ufe0f Horizontal flip"); }}
                    style={{ ...S.btn(flipH), padding:"10px 8px", fontSize:12, fontWeight:700 }}>\u2194\ufe0f Flip H</button>
                  <button onClick={() => { setFlipV(!flipV); showToast(flipV?"\u2195\ufe0f Flip hata diya":"\u2195\ufe0f Vertical flip"); }}
                    style={{ ...S.btn(flipV), padding:"10px 8px", fontSize:12, fontWeight:700 }}>\u2195\ufe0f Flip V</button>
                </div>
                <div style={S.sectionTitle}>Quick Rotate</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:7 }}>
                  {[0,90,180,270].map(r => (
                    <button key={r} onClick={() => { setRotation(r); showToast(`\ud83d\udd04 Rotated to ${r}\u00b0`); }}
                      style={{ ...S.btn(rotation===r), padding:"8px", fontSize:12 }}>\ud83d\udd04 {r}\u00b0</button>
                  ))}
                </div>
                <button onClick={() => { setRotation(0); setFlipH(false); setFlipV(false); showToast("\ud83d\udd04 Transform reset"); }}
                  style={{ width:"100%", marginTop:12, background:"transparent", border:"1px solid #1a1a2e", borderRadius:8,
                    padding:"8px", color:"#6b7280", cursor:"pointer", fontSize:12 }}>Reset Transform</button>
              </div>
            )}

            {/* \u2500\u2500 TRIM \u2500\u2500 */}
            {activeTab==="trim" && (
              <div>
                <div style={S.sectionTitle}>Trim Video</div>
                {videoSrc ? (
                  <>
                    <div style={{ marginBottom:18 }}>
                      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                        <span style={{ fontSize:12, color:"#9ca3af" }}>\u25b6\ufe0f Start Point</span>
                        <span style={{ fontSize:12, color:"#06b6d4", fontWeight:700 }}>{formatTime((trimStart/100)*duration)}</span>
                      </div>
                      <input type="range" min="0" max="100" value={trimStart}
                        onChange={e => { const v=Math.min(parseInt(e.target.value),trimEnd-5); setTrimStart(v); if(videoRef.current) videoRef.current.currentTime=(v/100)*duration; }}
                        style={{ width:"100%", accentColor:"#06b6d4", cursor:"pointer" }} />
                    </div>
                    <div style={{ marginBottom:18 }}>
                      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                        <span style={{ fontSize:12, color:"#9ca3af" }}>\u23f9\ufe0f End Point</span>
                        <span style={{ fontSize:12, color:"#a78bfa", fontWeight:700 }}>{formatTime((trimEnd/100)*duration)}</span>
                      </div>
                      <input type="range" min="0" max="100" value={trimEnd}
                        onChange={e => setTrimEnd(Math.max(parseInt(e.target.value),trimStart+5))}
                        style={{ width:"100%", accentColor:"#7c3aed", cursor:"pointer" }} />
                    </div>
                    <div style={{ ...S.card, fontSize:12, color:"#9ca3af", lineHeight:1.9, marginBottom:12 }}>
                      <div>\ud83d\udccf Total: <strong style={{ color:"#a78bfa" }}>{formatTime(duration)}</strong></div>
                      <div>\u2702\ufe0f Trimmed: <strong style={{ color:"#06b6d4" }}>{formatTime(((trimEnd-trimStart)/100)*duration)}</strong></div>
                      <div>\u25b6\ufe0f Start: <strong style={{ color:"#fbbf24" }}>{formatTime((trimStart/100)*duration)}</strong></div>
                      <div>\u23f9\ufe0f End: &nbsp;<strong style={{ color:"#f87171" }}>{formatTime((trimEnd/100)*duration)}</strong></div>
                    </div>
                    <button onClick={previewTrim}
                      style={{ ...S.gradBtn, width:"100%", padding:"10px", fontSize:13, borderRadius:8 }}>
                      \u25b6\ufe0f Preview Trim</button>
                    <button onClick={() => { setTrimStart(0); setTrimEnd(100); showToast("\u2702\ufe0f Trim reset"); }}
                      style={{ width:"100%", marginTop:8, background:"transparent", border:"1px solid #1a1a2e",
                        borderRadius:8, padding:"8px", color:"#6b7280", cursor:"pointer", fontSize:12 }}>Reset Trim</button>
                  </>
                ) : (
                  <div style={{ color:"#4b5563", fontSize:13, textAlign:"center", padding:20 }}>Pehle video upload karo</div>
                )}
              </div>
            )}
          </div>

          {/* Panel footer */}
          <div style={{ padding:"10px 14px", borderTop:"1px solid #1a1a2e", background:"#05050a",
            fontSize:11, color:"#374151", textAlign:"center", flexShrink:0 }}>
            Made with \u2764\ufe0f by <span style={{ color:"#7c3aed" }}>Nageshwar</span> \u2022 AI Video Editor
          </div>
        </div>
      </div>

      {/* EXPORT MODAL */}
      {showExport && (
        <div style={{ position:"fixed", inset:0, background:"#000000aa", display:"flex",
          alignItems:"center", justifyContent:"center", zIndex:200 }}
          onClick={() => setShowExport(false)}>
          <div style={{ background:"#0d0d1a", border:"1px solid #2a2a4a", borderRadius:16, padding:26,
            width:350, boxShadow:"0 0 60
