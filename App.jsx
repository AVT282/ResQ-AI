```react
import React, { useState, useEffect, useRef } from 'react';
import { 
  AlertTriangle, CheckCircle, XCircle, Loader2, 
  Volume2, ShieldAlert, Flame, Activity, 
  Shield, Car, Wind, Siren, ChevronLeft, Mic, 
  Waves, Mountain, CloudLightning, TreePine, Video, Image as ImageIcon, PlayCircle,
  MessageSquare, HeartPulse, Pill, UserX, Thermometer, Send, X, ThumbsUp, ThumbsDown,
  Phone, PhoneCall, Info, Zap, Plus, Trash2
} from 'lucide-react';

const apiKey = "";

const EMERGENCY_CATEGORIES = [
  { id: 'medical', label: 'Medical Emergency', icon: <Activity />, color: 'bg-red-600' },
  { id: 'disaster', label: 'Natural Disaster', icon: <Waves />, color: 'bg-emerald-600' },
  { id: 'accident', label: 'Accident/Crash', icon: <Car />, color: 'bg-slate-700' },
  { id: 'fire', label: 'Fire/Gas Leak', icon: <Flame />, color: 'bg-orange-500' },
  { id: 'crime', label: 'Security/Crime', icon: <Shield />, color: 'bg-blue-600' }
];

const PRE_INSTALLED_MEDICAL = [
  { id: 'allergy', label: 'Allergic Reaction', icon: <Pill />, info: "Anaphylaxis / Food Allergy" },
  { id: 'cardiac', label: 'Heart / Cardiac', icon: <HeartPulse />, info: "Chest pain / Unresponsive" },
  { id: 'asthma', label: 'Asthma / Breathing', icon: <Wind />, info: "Shortness of breath" },
  { id: 'seizure', label: 'Seizure / Stroke', icon: <UserX />, info: "Involuntary movement" }
];

const PRE_INSTALLED_DISASTERS = [
  { id: 'earthquake', label: 'Earthquake', icon: <Mountain />, info: "Tremors / Structural damage" },
  { id: 'flood', label: 'Flood / Tsunami', icon: <Waves />, info: "Rising water / Flash flood" },
  { id: 'storm', label: 'Severe Storm / Tornado', icon: <CloudLightning />, info: "High winds / Lightning" },
  { id: 'wildfire', label: 'Wildfire', icon: <TreePine />, info: "Nearby fire / Smoke inhalation" }
];

const HELPLINES = [
  { id: 'in-universal', label: 'Emergency (All)', number: '112', country: 'INDIA' },
  { id: 'in-police', label: 'Police', number: '100', country: 'INDIA' },
  { id: 'in-fire', label: 'Fire', number: '101', country: 'INDIA' },
  { id: 'in-ambulance', label: 'Ambulance', number: '102', country: 'INDIA' },
  { id: 'usa-universal', label: 'Emergency', number: '911', country: 'USA/CAN' }
];

const App = () => {
  const [view, setView] = useState('home'); 
  const [textDescription, setTextDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [selectedImages, setSelectedImages] = useState([]); // Array of {base64, previewUrl}
  
  const audioRef = useRef(null);
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastSpokenRef = useRef("");

  useEffect(() => {
    if (view === 'home') nukeAllAudio();
  }, [view]);

  const nukeAllAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = ""; 
      setIsSpeaking(false);
      lastSpokenRef.current = ""; 
    }
  };

  const playResQVoice = (base64Data) => {
    if (view === 'home' && !loading) return;
    nukeAllAudio();
    try {
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Uint8Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) byteNumbers[i] = byteCharacters.charCodeAt(i);
      
      const header = new ArrayBuffer(44);
      const viewBuf = new DataView(header);
      const writeString = (o, s) => { for (let i = 0; i < s.length; i++) viewBuf.setUint8(o + i, s.charCodeAt(i)); };
      writeString(0, 'RIFF');
      viewBuf.setUint32(4, 36 + byteNumbers.length, true);
      writeString(8, 'WAVE');
      writeString(12, 'fmt ');
      viewBuf.setUint32(16, 16, true);
      viewBuf.setUint16(20, 1, true);
      viewBuf.setUint16(22, 1, true);
      viewBuf.setUint32(24, 24000, true);
      viewBuf.setUint32(28, 48000, true);
      viewBuf.setUint16(32, 2, true);
      viewBuf.setUint16(34, 16, true);
      writeString(36, 'data');
      viewBuf.setUint32(40, byteNumbers.length, true);

      const blob = new Blob([header, byteNumbers], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      if (audioRef.current) {
        audioRef.current.src = url;
        audioRef.current.onplay = () => setIsSpeaking(true);
        audioRef.current.onended = () => {
          setIsSpeaking(false);
          setIsListening(false);
        };
        audioRef.current.play().catch(() => setIsSpeaking(false));
      }
    } catch (e) { console.error("Audio error:", e); }
  };

  const askResQToSpeak = async (text, force = false) => {
    if (!text || (view === 'home' && !force)) return;
    if (text === lastSpokenRef.current && !force) return;
    lastSpokenRef.current = text;
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: text }] }],
          generationConfig: { 
            responseModalities: ["AUDIO"],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Puck" } } }
          }
        })
      });
      const data = await response.json();
      const audioData = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (audioData) playResQVoice(audioData);
    } catch (e) { console.error("TTS failed", e); }
  };

  const handleMicClick = () => {
    setIsListening(true);
    askResQToSpeak("ResQ AI is listening. Please describe the emergency clearly.", true);
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const newImages = [];
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        newImages.push({
          previewUrl: URL.createObjectURL(file),
          base64: reader.result.split(',')[1]
        });
        if (newImages.length === files.length) {
          setSelectedImages(prev => [...prev, ...newImages]);
          setView('photo_review');
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index) => {
    const updated = [...selectedImages];
    URL.revokeObjectURL(updated[index].previewUrl);
    updated.splice(index, 1);
    setSelectedImages(updated);
    if (updated.length === 0) setView('home');
  };

  const runAnalysis = async (label = null, overrideImgs = null) => {
    setLoading(true);
    setView('result');
    
    // Use override images (like from single file capture) or the stored multi-image state
    const targetImgs = overrideImgs || selectedImages.map(img => img.base64);

    try {
      const prompt = `ACT AS RESQ AI EMERGENCY RESPONSE. TONE: Professional, Calm, Clear. 
      Situation: ${label || textDescription || "Analyze the attached visual evidence"}.
      ${targetImgs.length > 1 ? `I have provided ${targetImgs.length} images for context. Please analyze them together to understand the full scope of the emergency.` : ""}
      Analyze the situation and provide:
      1. title: Professional title.
      2. seriousness: "Minor", "Moderate", or "Severe".
      3. dos: Array of 4-5 immediate life-saving actions.
      4. donts: Array of 3-4 strictly prohibited actions.
      5. voice: A short 2-sentence reassurance and main instruction for TTS.
      Return JSON format strictly.`;
      
      const imageParts = targetImgs.map(base64 => ({
        inlineData: { mimeType: "image/png", data: base64 }
      }));

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ 
            parts: [
              { text: prompt }, 
              ...imageParts
            ] 
          }],
          generationConfig: { responseMimeType: "application/json" }
        })
      });
      const data = await response.json();
      const result = JSON.parse(data.candidates[0].content.parts[0].text);
      setAnalysis(result);
      if (result.voice) askResQToSpeak(result.voice);
    } catch (e) { 
      console.error(e);
      setView('home'); 
    }
    setLoading(false);
  };

  const startLive = async () => {
    setView('live');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      setView('home');
    }
  };

  const goHome = () => {
    nukeAllAudio();
    setIsListening(false);
    if (videoRef.current?.srcObject) { 
      videoRef.current.srcObject.getTracks().forEach(t => t.stop()); 
    }
    // Clean up preview URLs
    selectedImages.forEach(img => URL.revokeObjectURL(img.previewUrl));
    setSelectedImages([]);
    setView('home');
    setAnalysis(null);
    setTextDescription('');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-red-100 pb-10">
      <audio ref={audioRef} />
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept="image/*" 
        multiple 
        onChange={handleFileChange} 
      />

      {/* Modern, Clean Header */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-[60] shadow-sm">
        <div className="flex items-center gap-3 cursor-pointer" onClick={goHome}>
          <div className="bg-red-600 p-1.5 rounded-lg">
            <ShieldAlert className="text-white" size={20} />
          </div>
          <span className="font-bold text-xl tracking-tight text-slate-900">ResQ AI</span>
        </div>
        {loading && (
          <div className="flex items-center gap-2 text-red-600 font-semibold text-xs animate-pulse">
            <Loader2 size={14} className="animate-spin" /> ANALYZING
          </div>
        )}
      </nav>

      <main className="max-w-xl mx-auto p-4 space-y-6">
        {view === 'home' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            
            {/* Primary Action Button */}
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col items-center space-y-5">
              <button 
                onClick={() => setView('triage_main')} 
                className="w-24 h-24 bg-red-600 rounded-full flex items-center justify-center cursor-pointer active:scale-95 hover:bg-red-700 transition-all shadow-lg ring-8 ring-red-50"
              >
                <Siren className="text-white" size={40} />
              </button>
              <div className="text-center space-y-1">
                <h2 className="text-2xl font-bold text-slate-900">Emergency</h2>
                <p className="text-sm text-slate-500 font-medium">Instant protocols for critical situations</p>
              </div>
            </div>

            {/* Assessment Grid */}
            <div className="grid grid-cols-2 gap-4">
              <button onClick={startLive} className="bg-white border border-slate-200 p-6 rounded-3xl flex flex-col items-start justify-between shadow-sm h-40 active:scale-95 transition-all group">
                <div className="bg-red-50 p-3 rounded-2xl group-hover:bg-red-100 transition-colors">
                  <Video className="text-red-600" size={24} />
                </div>
                <h2 className="text-lg font-bold text-slate-900 leading-tight">Live Scene<br/>Scanner</h2>
              </button>
              <button onClick={() => fileInputRef.current.click()} className="bg-white border border-slate-200 p-6 rounded-3xl flex flex-col items-start justify-between shadow-sm h-40 active:scale-95 transition-all group">
                <div className="bg-blue-50 p-3 rounded-2xl group-hover:bg-blue-100 transition-colors">
                  <ImageIcon className="text-blue-600" size={24} />
                </div>
                <h2 className="text-lg font-bold text-slate-900 leading-tight">Identify via<br/>Photo(s)</h2>
              </button>
            </div>

            {/* Smart Input Field */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
               <div className="flex items-center gap-2">
                 <MessageSquare size={16} className="text-slate-400" />
                 <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Describe Emergency</span>
               </div>
              <textarea
                value={textDescription}
                onChange={e => setTextDescription(e.target.value)}
                placeholder="What is happening? (e.g. 'Someone is choking' or 'Smoke in the building')"
                className="w-full h-28 p-4 rounded-xl bg-slate-50 border border-slate-100 focus:border-blue-300 focus:ring-4 focus:ring-blue-50 outline-none text-base font-medium placeholder:text-slate-400 resize-none transition-all"
              />
              <div className="flex gap-3">
                <button 
                  onClick={() => runAnalysis()} 
                  disabled={!textDescription || loading} 
                  className="flex-1 py-4 bg-slate-900 text-white rounded-xl font-bold text-sm shadow-md active:scale-95 transition-all disabled:opacity-30 flex items-center justify-center gap-2"
                >
                  <Send size={16} /> Analyze Situation
                </button>
                <button 
                  onClick={handleMicClick}
                  className={`w-14 h-14 rounded-xl flex items-center justify-center active:scale-95 transition-all shadow-md ${isListening ? 'bg-red-600 animate-pulse' : 'bg-blue-600 hover:bg-blue-700'} text-white`}
                >
                  <Mic size={24} />
                </button>
              </div>
            </div>

          </div>
        )}

        {view === 'photo_review' && (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-300">
             <div className="flex justify-between items-center px-1">
              <button onClick={goHome} className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1 hover:text-slate-600 transition-colors">
                <X size={16} /> Cancel
              </button>
              <p className="text-xs font-bold text-slate-400 uppercase">{selectedImages.length} Image(s) selected</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {selectedImages.map((img, idx) => (
                <div key={idx} className="relative group aspect-square rounded-2xl overflow-hidden shadow-sm border border-slate-200">
                  <img src={img.previewUrl} className="w-full h-full object-cover" />
                  <button 
                    onClick={() => removeImage(idx)}
                    className="absolute top-2 right-2 bg-red-600 text-white p-1.5 rounded-lg shadow-lg active:scale-90 transition-transform"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <button 
                onClick={() => fileInputRef.current.click()}
                className="aspect-square rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 hover:text-slate-600 hover:border-slate-300 transition-all bg-white"
              >
                <Plus size={32} />
                <span className="text-xs font-bold mt-2">Add More</span>
              </button>
            </div>

            <button 
              onClick={() => runAnalysis("Multi-image visual analysis")}
              className="w-full py-5 bg-red-600 text-white rounded-2xl font-bold text-lg shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3"
            >
              <Activity size={24} /> Analyze All Evidence
            </button>
          </div>
        )}

        {view === 'triage_main' && (
          <div className="space-y-4 animate-in slide-in-from-right-8 duration-300">
            <button onClick={goHome} className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1 hover:text-slate-600 transition-colors">
              <ChevronLeft size={16} /> Back to Home
            </button>
            <h2 className="text-2xl font-bold text-slate-900 px-1">Select Category</h2>
            <div className="grid grid-cols-1 gap-3 pb-6">
              {EMERGENCY_CATEGORIES.map(cat => (
                <button 
                  key={cat.id} 
                  onClick={() => {
                    if (cat.id === 'medical') setView('triage_medical');
                    else if (cat.id === 'disaster') setView('triage_disaster');
                    else runAnalysis(cat.label);
                  }}
                  className="bg-white p-5 rounded-2xl border border-slate-200 flex items-center gap-4 shadow-sm active:scale-[0.98] transition-all hover:border-slate-300"
                >
                  <div className={`${cat.color} text-white p-3.5 rounded-xl shadow-sm`}>{cat.icon}</div>
                  <p className="font-bold text-slate-800 text-lg">{cat.label}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {(view === 'triage_medical' || view === 'triage_disaster') && (
          <div className="space-y-4 animate-in slide-in-from-right-8 duration-300">
            <button onClick={() => setView('triage_main')} className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1 hover:text-slate-600 transition-colors">
              <ChevronLeft size={16} /> All Categories
            </button>
            <h2 className="text-2xl font-bold text-slate-900 px-1">
              {view === 'triage_medical' ? 'Medical Crisis' : 'Natural Hazards'}
            </h2>
            <div className="grid grid-cols-1 gap-3 pb-8">
              {(view === 'triage_medical' ? PRE_INSTALLED_MEDICAL : PRE_INSTALLED_DISASTERS).map(item => (
                <button 
                  key={item.id} 
                  onClick={() => runAnalysis(item.label)}
                  className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-4 shadow-sm active:scale-[0.98] text-left hover:border-slate-300 transition-all"
                >
                  <div className={`p-3.5 rounded-xl ${view === 'triage_medical' ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>
                    {item.icon}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-base leading-tight">{item.label}</p>
                    <p className="text-xs font-medium text-slate-400 mt-0.5">{item.info}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {view === 'live' && (
          <div className="fixed inset-0 bg-black z-[100] flex flex-col">
            <div className="absolute top-0 inset-x-0 p-6 flex justify-between items-center z-10 bg-gradient-to-b from-black/70 to-transparent">
              <button onClick={goHome} className="bg-white/20 backdrop-blur-lg text-white p-2.5 rounded-xl"><ChevronLeft size={24} /></button>
              <button onClick={() => {
                const canvas = document.createElement('canvas');
                canvas.width = videoRef.current.videoWidth;
                canvas.height = videoRef.current.videoHeight;
                canvas.getContext('2d').drawImage(videoRef.current, 0, 0);
                runAnalysis("Live Scene Analysis", [canvas.toDataURL('image/pn