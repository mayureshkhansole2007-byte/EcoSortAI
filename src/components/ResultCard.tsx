import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { speak, stopSpeech, addSpeechListener } from '../lib/speech';
import { translations, Language } from '../lib/translations';
import { 
  Trash2, 
  Leaf, 
  Info, 
  CheckCircle2, 
  RefreshCcw,
  AlertCircle,
  MapPin,
  Volume2,
  VolumeX,
  Sparkles
} from 'lucide-react';

export interface AIResult {
  category: { [key in Language]: string };
  confidence: number;
  instructions: { [key in Language]: string };
  recyclable: boolean;
  tips: { [key in Language]: string[] };
}

interface ResultCardProps {
  result: AIResult;
  onReset?: () => void;
  onFindCenters?: () => void;
  voiceEnabled?: boolean;
  language: Language;
}

export const ResultCard: React.FC<ResultCardProps> = ({ result, onReset, onFindCenters, voiceEnabled, language }) => {
  const t = translations[language];
  const [isPlaying, setIsPlaying] = useState(false);

  // Subscribe to speech synthesis state changes
  useEffect(() => {
    const unsubscribe = addSpeechListener((speaking) => {
      setIsPlaying(speaking);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  // Map category to styles
  const styles: Record<string, { bg: string; text: string; icon: any; border: string }> = {
    'Recyclable': { 
      bg: 'bg-blue-50/50 dark:bg-blue-900/10', 
      text: 'text-blue-700 dark:text-blue-400', 
      icon: CheckCircle2, 
      border: 'border-blue-100 dark:border-blue-800/20' 
    },
    'Organic': { 
      bg: 'bg-emerald-50/50 dark:bg-emerald-900/10', 
      text: 'text-emerald-700 dark:text-emerald-400', 
      icon: Leaf, 
      border: 'border-emerald-100 dark:border-emerald-800/20' 
    },
    'Hazardous': { 
      bg: 'bg-amber-50/50 dark:bg-amber-900/10', 
      text: 'text-amber-700 dark:text-amber-400', 
      icon: AlertCircle, 
      border: 'border-amber-100 dark:border-amber-800/20' 
    },
    'Residual': { 
      bg: 'bg-slate-50/50 dark:bg-slate-900/10', 
      text: 'text-slate-700 dark:text-slate-400', 
      icon: Trash2, 
      border: 'border-slate-100 dark:border-slate-800/20' 
    },
  };

  const baseCategory = Object.keys(styles).find(s => 
    result.category.en.toLowerCase().includes(s.toLowerCase())
  ) || 'Residual';
  
  const currentStyle = styles[baseCategory];

  const buildFullNarrationText = () => {
    const categoryText = `${t.suggested_disposal}: ${result.category[language]}`;
    const instructionText = `${t.instructions}: ${result.instructions[language]}`;
    const tipsArray = result.tips[language] || [];
    const tipsText = tipsArray.length > 0 
      ? `${t.sustainability_tips}: ${tipsArray.join('. ')}`
      : '';

    return `${categoryText}. ${instructionText}. ${tipsText}`;
  };

  const handleToggleFullSpeech = () => {
    if (isPlaying) {
      stopSpeech();
    } else {
      speak(buildFullNarrationText(), language);
    }
  };

  useEffect(() => {
    if (voiceEnabled) {
      speak(buildFullNarrationText(), language);
    } else {
      stopSpeech();
    }
  }, [result, voiceEnabled, language]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-white dark:bg-emerald-950/10 rounded-[2.5rem] border border-emerald-50 dark:border-emerald-900/20 shadow-2xl shadow-emerald-900/5 dark:shadow-black/20 overflow-hidden"
    >
      {/* Category Header */}
      <div className={`p-8 sm:p-10 ${currentStyle.bg} border-b ${currentStyle.border} transition-colors`}>
        <div className="flex items-start justify-between mb-8">
          <div className="space-y-1">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/40 dark:text-emerald-500/40">{t.suggested_disposal}</h3>
            <p className={`text-4xl sm:text-5xl font-display font-black tracking-tight ${currentStyle.text}`}>{result.category[language]}</p>
          </div>
          <div className={`w-14 h-14 ${currentStyle.bg} rounded-2xl flex items-center justify-center ${currentStyle.text} shadow-xl shadow-black/5 border ${currentStyle.border}`}>
            <currentStyle.icon size={32} />
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex-1 h-3 bg-white/50 dark:bg-white/10 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${result.confidence * 100}%` }}
              transition={{ duration: 1, delay: 0.5 }}
              className={`h-full ${currentStyle.text.replace('text-', 'bg-')} opacity-60`}
            />
          </div>
          <span className={`text-[10px] font-black tracking-widest uppercase ${currentStyle.text}`}>
            {Math.round(result.confidence * 100)}% {t.match}
          </span>
        </div>
      </div>

      <div className="p-8 sm:p-10 space-y-8">
        {/* Voice Playback Control Bar */}
        <div className="bg-emerald-50/70 dark:bg-emerald-900/30 border border-emerald-200/60 dark:border-emerald-800/40 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white transition-all ${isPlaying ? 'bg-emerald-600 animate-pulse' : 'bg-emerald-800'}`}>
              {isPlaying ? <Volume2 size={20} className="animate-bounce" /> : <Volume2 size={20} />}
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <span>{language === 'mr' ? 'मराठी स्पष्ट आवाज' : language === 'hi' ? 'हिंदी आवाज़' : 'English Voice'}</span>
                {isPlaying && (
                  <span className="inline-flex items-center gap-0.5 ml-1">
                    <span className="w-1 h-3 bg-emerald-500 rounded-full animate-[bounce_1s_infinite_100ms]"></span>
                    <span className="w-1 h-4 bg-emerald-500 rounded-full animate-[bounce_1s_infinite_300ms]"></span>
                    <span className="w-1 h-2 bg-emerald-500 rounded-full animate-[bounce_1s_infinite_200ms]"></span>
                  </span>
                )}
              </p>
              <p className="text-xs text-slate-500 dark:text-emerald-300/70">
                {isPlaying ? t.playing_audio : t.speak_full_guide}
              </p>
            </div>
          </div>

          <button
            onClick={handleToggleFullSpeech}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all active:scale-95 shadow-sm ${
              isPlaying
                ? 'bg-rose-500 hover:bg-rose-600 text-white'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {isPlaying ? (
              <>
                <VolumeX size={16} />
                <span>{t.stop_audio}</span>
              </>
            ) : (
              <>
                <Volume2 size={16} />
                <span>{t.listen_again}</span>
              </>
            )}
          </button>
        </div>

        {/* Instructions */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-900/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Info size={16} />
              </div>
              <h4 className="text-sm font-black uppercase tracking-widest text-emerald-900/60 dark:text-emerald-100/60">{t.instructions}</h4>
            </div>

            <button
              onClick={() => speak(result.instructions[language], language)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 text-xs font-bold hover:bg-emerald-200 dark:hover:bg-emerald-800/70 transition-all active:scale-95 shadow-sm"
              title="Speak instructions"
            >
              <Volume2 size={14} className="text-emerald-600 dark:text-emerald-400" />
              <span>{t.listen_again}</span>
            </button>
          </div>
          <p className="text-lg sm:text-xl text-emerald-950 dark:text-emerald-50 font-medium leading-relaxed bg-slate-50/50 dark:bg-emerald-950/20 p-5 rounded-2xl border border-slate-100 dark:border-emerald-900/30">
            {result.instructions[language]}
          </p>
        </section>

        {/* Sustainability Tips */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-900/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Leaf size={16} />
              </div>
              <h4 className="text-sm font-black uppercase tracking-widest text-emerald-900/60 dark:text-emerald-100/60">{t.sustainability_tips}</h4>
            </div>

            <button
              onClick={() => {
                const tipsText = (result.tips[language] || []).join('. ');
                speak(tipsText, language);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 text-xs font-bold hover:bg-emerald-200 dark:hover:bg-emerald-800/70 transition-all active:scale-95 shadow-sm"
            >
              <Volume2 size={14} className="text-emerald-600 dark:text-emerald-400" />
              <span>{t.listen_again}</span>
            </button>
          </div>

          <div className="grid gap-3">
            {result.tips[language].map((tip, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + (i * 0.1) }}
                className="flex items-start gap-4 p-5 rounded-2xl bg-emerald-50/30 dark:bg-emerald-950/20 border border-emerald-100/50 dark:border-emerald-800/10 text-emerald-900 dark:text-emerald-100 text-sm font-medium leading-relaxed"
              >
                <div className="w-2 h-2 rounded-full bg-emerald-500 mt-2 shrink-0" />
                <span>{tip}</span>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Action Buttons */}
        {onFindCenters && (
          <button 
            onClick={onFindCenters}
            className="w-full py-4 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-100 rounded-[1.25rem] font-bold text-sm hover:bg-emerald-200 dark:hover:bg-emerald-800/60 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <MapPin size={20} className="text-emerald-600 dark:text-emerald-400" />
            <span>{t.nearby_centers}</span>
          </button>
        )}

        <button 
          onClick={() => {
            stopSpeech();
            if (onReset) onReset();
          }}
          className="w-full h-18 bg-emerald-900 dark:bg-emerald-700 text-white rounded-[1.25rem] font-black uppercase tracking-widest hover:bg-emerald-950 dark:hover:bg-emerald-600 transition-all flex items-center justify-center gap-3 active:scale-[0.98] shadow-2xl shadow-emerald-900/20 dark:shadow-black/40 group"
        >
          <RefreshCcw size={24} className="group-hover:rotate-180 transition-transform duration-700" />
          {t.scan_new}
        </button>
      </div>
    </motion.div>
  );
};
