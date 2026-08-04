import React from 'react';
import { motion } from 'motion/react';
import { Trash2, Calendar, Clock, ChevronRight } from 'lucide-react';
import { Language, translations } from '../lib/translations';

export interface ScanRecord {
  id: string;
  image: string;
  category: string;
  timestamp: number;
}

interface HistoryListProps {
  history: ScanRecord[];
  onClear: () => void;
  onSelect: (image: string) => void;
  language: Language;
}

export const HistoryList: React.FC<HistoryListProps> = ({ history, onClear, onSelect, language }) => {
  const t = translations[language];

  if (history.length === 0) {
    return (
      <div className="bg-white dark:bg-emerald-950/10 p-12 rounded-[2.5rem] border border-emerald-50 dark:border-emerald-900/20 text-center space-y-4">
        <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-900/40 text-emerald-300 dark:text-emerald-700 rounded-full flex items-center justify-center mx-auto">
          <Clock size={32} />
        </div>
        <p className="text-emerald-800/50 dark:text-emerald-500/40 font-bold uppercase tracking-widest text-xs">{t.no_history}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/40 dark:text-emerald-500/40">{t.scan_history}</h4>
        <button 
          onClick={onClear}
          className="text-[10px] font-black uppercase tracking-widest text-rose-500 hover:text-rose-600 transition-colors flex items-center gap-1.5"
        >
          <Trash2 size={12} />
          {t.clear_history}
        </button>
      </div>

      <div className="grid gap-3">
        {history.map((record, index) => {
          const date = new Date(record.timestamp);
          return (
            <motion.button
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              key={record.id}
              onClick={() => onSelect(record.image)}
              className="w-full flex items-center gap-4 p-4 rounded-[1.5rem] bg-white dark:bg-emerald-950/20 border border-emerald-50 dark:border-emerald-900/20 hover:border-emerald-200 dark:hover:border-emerald-700/40 hover:shadow-xl hover:shadow-emerald-950/5 transition-all group text-left"
            >
              <div className="relative w-16 h-16 rounded-2xl overflow-hidden shrink-0 border border-emerald-50 dark:border-emerald-900/20 shadow-sm">
                <img src={record.image} alt={record.category} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                <div className="absolute inset-0 bg-emerald-900/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              
              <div className="flex-1 min-w-0">
                <p className="font-display font-black text-emerald-950 dark:text-emerald-50 truncate uppercase tracking-tight">{record.category}</p>
                <div className="flex items-center gap-4 text-[10px] text-emerald-800/40 dark:text-emerald-500/40 font-bold mt-1.5">
                  <span className="flex items-center gap-1.5">
                    <Calendar size={12} />
                    {date.toLocaleDateString()}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock size={12} />
                    {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>

              <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-900/40 flex items-center justify-center text-emerald-300 dark:text-emerald-700 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 group-hover:bg-emerald-100 transition-all">
                <ChevronRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
