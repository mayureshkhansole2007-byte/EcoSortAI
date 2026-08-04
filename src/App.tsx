import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Camera, Upload, Trash2, Leaf, Info, CheckCircle2, AlertCircle, RefreshCcw, ArrowRight, Volume2, VolumeX, Languages, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { translations, Language } from './lib/translations';
import { ImageUpload } from './components/ImageUpload';
import { WebcamCapture } from './components/WebcamCapture';
import { ResultCard, AIResult } from './components/ResultCard';
import { HistoryList, ScanRecord } from './components/HistoryList';
import { ThemeToggle } from './components/ThemeToggle';
import { RecyclingMap } from './components/RecyclingMap';

// Initialize Gemini AI
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

interface BackendWasteData {
  categories: {
    [key: string]: {
      color: string;
      items: string[];
      instructions: string;
    };
  };
}

export default function App() {
  const mapRef = useRef<HTMLDivElement>(null);
  const [image, setImage] = useState<string | null>(null);

  const scrollToMap = () => {
    mapRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AIResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [backendData, setBackendData] = useState<BackendWasteData | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [history, setHistory] = useState<ScanRecord[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('scan_history');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });

  const [language, setLanguage] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('app_language');
      return (saved as Language) || 'en';
    }
    return 'en';
  });

  const [voiceEnabled, setVoiceEnabled] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('voice_enabled') === 'true';
    }
    return false;
  });

  useEffect(() => {
    localStorage.setItem('voice_enabled', String(voiceEnabled));
  }, [voiceEnabled]);

  useEffect(() => {
    localStorage.setItem('app_language', language);
  }, [language]);

  useEffect(() => {
    localStorage.setItem('scan_history', JSON.stringify(history));
  }, [history]);

  const t = translations[language];

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/waste-info')
      .then(res => res.json())
      .then(data => setBackendData(data))
      .catch(err => console.error("Failed to fetch backend data:", err));
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        analyzeImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = () => {
    setIsCameraActive(true);
  };

  const analyzeImage = async (base64Image: string) => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const base64Data = base64Image.split(',')[1];
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            role: "user",
            parts: [
              { text: `Analyze this image of waste. Identify the object and classify it into one of these categories: Recyclable, Organic, Hazardous, or Residual. Provide disposal instructions and 3 eco-friendly tips.
CRITICAL LANGUAGE RULES:
- For Marathi ('mr'): Use pure, grammatically fluent Marathi written in Devanagari script (e.g. "ही प्लास्टिकची बाटली पुनर्वापरयोग्य कचऱ्यात टाकावी.").
- Avoid raw English words or acronyms in Marathi sentences (use "प्लास्टिक", "काच", "धातू", "ई-कचरा", "सेंद्रिय" instead of English equivalents).
- Format tips as clear, concise Devanagari sentences that read aloud smoothly with natural speech synthesis rhythm without awkward pauses.
Return the response in JSON format with keys:
                - category: {en: string, hi: string, mr: string}
                - confidence: number (0-1)
                - instructions: {en: string, hi: string, mr: string}
                - recyclable: boolean
                - tips: {en: string[], hi: string[], mr: string[]}` },
              { inlineData: { mimeType: "image/jpeg", data: base64Data } }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json"
        }
      });

      const analysis = JSON.parse(response.text || '{}');
      setResult(analysis);

      // Save to history
      const newRecord: ScanRecord = {
        id: crypto.randomUUID(),
        image: base64Image,
        category: analysis.category.en,
        timestamp: Date.now()
      };
      setHistory(prev => [newRecord, ...prev].slice(0, 20)); // Keep last 20

    } catch (err) {
      console.error("Analysis error:", err);
      setError("Failed to analyze image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setImage(null);
    setResult(null);
    setError(null);
    setIsCameraActive(false);
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('scan_history');
  };

  return (
    <div className="min-h-screen bg-brand-light dark:bg-[#0a0f0d] text-[#1A2F23] dark:text-emerald-50 font-sans selection:bg-emerald-100 dark:selection:bg-emerald-900/40 transition-colors duration-300">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-[#0a0f0d]/80 backdrop-blur-md border-b border-emerald-100 dark:border-emerald-900/20">
        <div className="max-w-6xl mx-auto px-4 h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <motion.div 
              whileHover={{ rotate: 15, scale: 1.1 }}
              className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-200 dark:shadow-emerald-900/20"
            >
              <Leaf size={24} />
            </motion.div>
            <h1 className="text-xl font-display font-bold tracking-tight text-emerald-950 dark:text-emerald-50 hidden xs:block">{t.app_name}</h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 bg-white dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-800/20 rounded-full px-1.5 py-1 shadow-sm shrink-0">
              <Languages size={14} className="text-emerald-600 ml-1 hidden xs:block" />
              {(['en', 'hi', 'mr'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
                    language === lang 
                      ? 'bg-emerald-600 text-white shadow-sm' 
                      : 'text-emerald-800/40 dark:text-emerald-500/40 hover:text-emerald-600 dark:hover:text-emerald-400'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
            
            <div className="h-6 w-px bg-emerald-100 dark:bg-emerald-900/40 mx-1 hidden xs:block" />

            <button 
              onClick={() => setVoiceEnabled(!voiceEnabled)}
              className={`flex items-center gap-2 p-2 xs:px-3 xs:py-2 rounded-xl transition-all shrink-0 ${
                voiceEnabled 
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200 dark:shadow-emerald-900/20' 
                  : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/40'
              }`}
              title={voiceEnabled ? t.voice_off : t.voice_on}
            >
              {voiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
              <span className="text-xs font-black uppercase tracking-wider hidden xs:block">
                {voiceEnabled ? t.voice_on : t.voice_off}
              </span>
            </button>

            <ThemeToggle />
          </div>

          <div className="hidden lg:flex items-center gap-8 text-sm font-bold uppercase tracking-widest text-emerald-900/40 dark:text-emerald-500/40">
            <a href="#" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors uppercase">{t.how_it_works}</a>
            <button className="bg-emerald-600 text-white px-6 py-2 rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 dark:shadow-emerald-900/10 active:scale-95">
              {t.impact_report}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        {!image && !isCameraActive && (
          <section className="relative overflow-hidden pt-16 pb-8 border-b border-emerald-50 dark:border-emerald-900/10">
            <div className="max-w-6xl mx-auto px-4 relative z-10 text-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 text-xs font-black uppercase tracking-[0.2em] mb-8 border border-emerald-100 dark:border-emerald-800/20"
              >
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                AI-Powered Solution
              </motion.div>
              
              <motion.h2 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="text-4xl md:text-6xl lg:text-7xl font-display font-extrabold text-emerald-950 dark:text-emerald-50 leading-[1.1] tracking-tight mb-6"
              >
                {t.tagline} <br />
                <span className="text-emerald-600 text-glow">{t.tagline_highlight}</span>
              </motion.h2>

              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-xl text-emerald-800/60 dark:text-emerald-500/60 max-w-2xl mx-auto leading-relaxed mb-12"
              >
                {t.description}
              </motion.p>
            </div>

            {/* Background elements */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 opacity-30 pointer-events-none">
              <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-emerald-400 blur-[120px] rounded-full animate-blob" />
              <div className="absolute top-1/2 right-1/4 w-96 h-96 bg-blue-400 blur-[120px] rounded-full animate-blob animation-delay-2000" />
            </div>
          </section>
        )}

        <div className="max-w-6xl mx-auto px-4 py-8 lg:py-16">
          <div className="grid lg:grid-cols-[1fr,380px] gap-12 lg:gap-20 items-start">
            
            {/* Left Column: Upload/Capture */}
            <section className="space-y-8">
              <div className="relative aspect-square sm:aspect-video lg:aspect-square bg-white dark:bg-emerald-950/10 rounded-[2.5rem] overflow-hidden shadow-2xl shadow-emerald-900/5 dark:shadow-black/20 border-8 border-white dark:border-emerald-950/30 group">
                {!image && !isCameraActive && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center space-y-8">
                      <div className="relative">
                        <div className="absolute inset-0 bg-emerald-100 dark:bg-emerald-900 rounded-full blur-2xl animate-pulse scale-150 opacity-50" />
                        <ImageUpload 
                          onUploadSuccess={(data, img) => {
                            setImage(img);
                            analyzeImage(img);
                          }}
                          onUploadError={(err) => setError(err)}
                        />
                      </div>
                      
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-sm">
                        <button 
                          onClick={startCamera}
                          className="w-full flex items-center justify-center gap-3 bg-emerald-900 dark:bg-emerald-700 text-white px-8 py-5 rounded-[2rem] font-bold text-lg hover:bg-emerald-950 dark:hover:bg-emerald-600 transition-all shadow-xl active:scale-95"
                        >
                          <Camera size={24} />
                          {t.open_camera}
                        </button>
                      </div>
                    </div>
                  )}

                  {isCameraActive && (
                    <WebcamCapture 
                      onCaptureSuccess={(data, img) => {
                        setImage(img);
                        analyzeImage(img);
                        setIsCameraActive(false);
                      }}
                      onCaptureError={(err) => {
                        setError(err);
                        setIsCameraActive(false);
                      }}
                      onClose={() => setIsCameraActive(false)}
                    />
                  )}

                  {image && (
                    <div className="relative w-full h-full">
                      <img src={image} alt="Captured waste" className="w-full h-full object-cover" />
                      <button 
                        onClick={reset}
                        className="absolute top-6 right-6 bg-white/90 dark:bg-black/80 backdrop-blur-md text-emerald-900 dark:text-emerald-100 p-3 rounded-2xl hover:bg-white transition-all shadow-xl active:scale-90"
                      >
                        <RefreshCcw size={24} />
                      </button>
                      
                      <AnimatePresence>
                        {loading && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-emerald-900/60 dark:bg-black/70 backdrop-blur-md flex flex-col items-center justify-center text-white p-6 text-center"
                          >
                            <div className="relative w-24 h-24 mb-8">
                              <motion.div 
                                animate={{ rotate: 360 }}
                                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                                className="absolute inset-0 border-4 border-dashed border-emerald-400/30 rounded-full"
                              />
                              <motion.div 
                                animate={{ rotate: -360 }}
                                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                                className="absolute inset-2 border-4 border-emerald-400 border-t-transparent rounded-full"
                              />
                              <div className="absolute inset-8 bg-emerald-500 rounded-full animate-pulse" />
                            </div>
                            
                            <p className="text-3xl font-display font-black tracking-tight mb-2">{t.analyzing}</p>
                            <p className="text-emerald-100/60 font-bold uppercase tracking-widest text-xs">AI Processing Engine v3.2</p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </div>

              {/* Quick Stats/Info */}
              <div className="grid grid-cols-2 gap-6">
                <div className="bg-white dark:bg-emerald-950/20 p-6 rounded-[2rem] border border-emerald-50 dark:border-emerald-900/20 shadow-sm transition-all hover:shadow-xl hover:shadow-emerald-950/5">
                  <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-900/40 rounded-xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-4">
                    <CheckCircle2 size={24} />
                  </div>
                  <p className="text-[10px] uppercase font-black tracking-widest text-emerald-800/40 dark:text-emerald-500/40 mb-1">{t.accuracy}</p>
                  <p className="text-2xl font-display font-extrabold text-emerald-950 dark:text-emerald-50 flex items-center gap-2">
                    {result ? `${Math.round(result.confidence * 100)}%` : 'Dynamic'}
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  </p>
                </div>
                <div className="bg-white dark:bg-emerald-950/20 p-6 rounded-[2rem] border border-emerald-50 dark:border-emerald-900/20 shadow-sm transition-all hover:shadow-xl hover:shadow-emerald-950/5">
                  <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/40 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 mb-4">
                    <Info size={24} />
                  </div>
                  <p className="text-[10px] uppercase font-black tracking-widest text-emerald-800/40 dark:text-emerald-500/40 mb-1">{t.database}</p>
                  <p className="text-2xl font-display font-extrabold text-emerald-950 dark:text-emerald-50">{t.real_time}</p>
                </div>
              </div>
            </section>

            {/* Right Column: Results */}
            <section className="space-y-8">
              <AnimatePresence mode="wait">
                {result ? (
                  <ResultCard result={result} onReset={reset} onFindCenters={scrollToMap} voiceEnabled={voiceEnabled} language={language} />
                ) : error ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-rose-50 dark:bg-rose-950/10 border border-rose-100 dark:border-rose-900/30 p-12 rounded-[2.5rem] text-center space-y-6"
                  >
                    <div className="w-20 h-20 bg-rose-100 dark:bg-rose-900 text-rose-600 dark:text-rose-400 rounded-3xl flex items-center justify-center mx-auto shadow-2xl shadow-rose-900/10">
                      <AlertCircle size={40} />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-2xl font-display font-extrabold text-rose-950 dark:text-rose-50">System Error</h3>
                      <p className="text-rose-800/70 dark:text-rose-400/70 text-lg leading-relaxed">{error}</p>
                    </div>
                    <button 
                      onClick={reset}
                      className="w-full bg-rose-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-rose-700 transition-all shadow-xl active:scale-95"
                    >
                      Try Again
                    </button>
                  </motion.div>
                ) : (
                  <div className="space-y-12">
                    <div className="space-y-8">
                      <h3 className="text-2xl font-display font-extrabold text-emerald-950 dark:text-emerald-50 tracking-tight">{t.why_segregate}</h3>
                      <div className="space-y-4">
                        {[
                          { title: t.reduce_landfill, desc: t.reduce_landfill_desc, color: 'emerald' },
                          { title: t.save_energy, desc: t.save_energy_desc, color: 'blue' },
                          { title: t.protect_nature, desc: t.protect_nature_desc, color: 'emerald' }
                        ].map((item, i) => (
                          <motion.div 
                            key={i} 
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="flex gap-5 p-5 rounded-3xl bg-white dark:bg-emerald-950/10 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/20 transition-all border border-transparent hover:border-emerald-100 dark:hover:border-emerald-800/20 group"
                          >
                            <div className={`w-12 h-12 bg-${item.color}-50 dark:bg-${item.color}-900/40 rounded-2xl flex items-center justify-center text-${item.color}-600 dark:text-${item.color}-400 shrink-0 group-hover:scale-110 transition-transform`}>
                              <CheckCircle2 size={24} />
                            </div>
                            <div>
                              <p className="text-lg font-bold text-emerald-950 dark:text-emerald-50 mb-1">{item.title}</p>
                              <p className="text-sm text-emerald-800/60 dark:text-emerald-400/60 leading-relaxed">{item.desc}</p>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </div>

                    <HistoryList 
                      history={history} 
                      onClear={clearHistory} 
                      onSelect={(img) => {
                        setImage(img);
                        analyzeImage(img);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }} 
                      language={language} 
                    />
                  </div>
                )}
              </AnimatePresence>
            </section>
          </div>

          {/* Google Maps Recycling Centers Section */}
          <section ref={mapRef} className="pt-8">
            <RecyclingMap language={language} />
          </section>
        </div>
      </main>

      <footer className="max-w-6xl mx-auto px-4 py-20 border-t border-emerald-100 dark:border-emerald-900/20">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <Leaf className="text-emerald-600" size={24} />
              <span className="font-display font-black text-xl tracking-tight">EcoSort AI</span>
            </div>
            <p className="text-emerald-800/60 dark:text-emerald-500/60 text-sm leading-relaxed">
              Empowering global sustainability through accessible AI-driven waste management solutions.
            </p>
          </div>
          <div className="space-y-4">
            <h4 className="text-[10px] uppercase font-black tracking-widest text-emerald-900/40 dark:text-emerald-500/40">Product</h4>
            <ul className="space-y-3 text-sm font-bold text-emerald-950 dark:text-emerald-50">
              <li><a href="#" className="hover:text-emerald-600 transition-colors">How it works</a></li>
              <li><a href="#" className="hover:text-emerald-600 transition-colors">Guidelines</a></li>
              <li><a href="#" className="hover:text-emerald-600 transition-colors">Impact Report</a></li>
            </ul>
          </div>
          <div className="space-y-4">
            <h4 className="text-[10px] uppercase font-black tracking-widest text-emerald-900/40 dark:text-emerald-500/40">Community</h4>
            <ul className="space-y-3 text-sm font-bold text-emerald-950 dark:text-emerald-50">
              <li><a href="#" className="hover:text-emerald-600 transition-colors">Discord</a></li>
              <li><a href="#" className="hover:text-emerald-600 transition-colors">Twitter</a></li>
              <li><a href="#" className="hover:text-emerald-600 transition-colors">Support</a></li>
            </ul>
          </div>
          <div className="space-y-4">
            <h4 className="text-[10px] uppercase font-black tracking-widest text-emerald-900/40 dark:text-emerald-500/40">Legal</h4>
            <ul className="space-y-3 text-sm font-bold text-emerald-950 dark:text-emerald-50">
              <li><a href="#" className="hover:text-emerald-600 transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-emerald-600 transition-colors">Terms of Service</a></li>
            </ul>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row justify-between items-center gap-6 text-sm text-emerald-800/40 dark:text-emerald-500/40 font-bold uppercase tracking-widest">
          <p>© 2026 EcoSort AI Global. Built for a better planet.</p>
          <div className="flex gap-8">
            <span>Powered by Gemini 1.5</span>
            <span>Made with ✨</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
