import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { motion } from 'motion/react';

export const ThemeToggle = () => {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark') || 
             localStorage.getItem('theme') === 'dark';
    }
    return false;
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  return (
    <button
      onClick={() => setIsDark(!isDark)}
      className="relative p-2 rounded-xl glass hover:scale-110 transition-transform active:scale-95 overflow-hidden"
      aria-label="Toggle Theme"
    >
      <motion.div
        initial={false}
        animate={{ y: isDark ? -40 : 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <Sun size={20} className="text-amber-500" />
      </motion.div>
      <motion.div
        className="absolute top-2 left-2"
        initial={false}
        animate={{ y: isDark ? 0 : 40 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <Moon size={20} className="text-indigo-400" />
      </motion.div>
    </button>
  );
};
