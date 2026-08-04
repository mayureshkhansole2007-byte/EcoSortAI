/**
 * Utility for Text-to-Speech using the Web Speech API.
 * High-precision pronunciation engine for Marathi (मराठी), Hindi (हिंदी), and English.
 * Supports multi-sentence chunking for smooth, uninterrupted speech synthesis.
 */

import { Language } from './translations';

let voiceList: SpeechSynthesisVoice[] = [];
let activeUtteranceQueue: SpeechSynthesisUtterance[] = [];
type SpeechStateListener = (speaking: boolean) => void;
const listeners = new Set<SpeechStateListener>();

const notifyListeners = (speaking: boolean) => {
  listeners.forEach(fn => fn(speaking));
};

export const addSpeechListener = (listener: SpeechStateListener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const loadVoices = (): SpeechSynthesisVoice[] => {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    voiceList = window.speechSynthesis.getVoices();
  }
  return voiceList;
};

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = () => {
      loadVoices();
    };
  }
}

/**
 * Phonetic replacement map for common waste management terms
 * to ensure native Devanagari pronunciation in Marathi mode.
 */
const marathiPhoneticMap: Record<string, string> = {
  'Recyclable': 'पुनर्वापरयोग्य',
  'Organic': 'सेंद्रिय',
  'Hazardous': 'धोकादायक',
  'Residual': 'उर्वरित',
  'Plastic': 'प्लास्टिक',
  'Polythene': 'पॉलिथिन',
  'Polymer': 'पॉलिमर',
  'Paper': 'कागद',
  'Glass': 'काच',
  'Metal': 'धातू',
  'E-waste': 'ई कचरा',
  'E-Waste': 'ई कचरा',
  'Bottle': 'बाटली',
  'Cardboard': 'कागडी पुठ्ठा',
  'Can': 'डबा',
  'Box': 'खोके',
  'Bag': 'पिशवी',
  'Compost': 'कंपोस्ट खत',
  'Dustbin': 'कचरापेटी',
  'Trash': 'कचरा',
  'Waste': 'कचरा',
  'Tips': 'महत्त्वाच्या टिप्स',
  'Tip': 'टीप',
  'Match': 'तंतोतंत',
  'Confidence': 'विश्वासार्हता',
  'AI': 'एआय',
  'EcoSort': 'इको सॉर्ट',
  'Clean': 'स्वच्छ करा',
  'Rinse': 'धुऊन घ्या',
  'Dry': 'सुका',
  'Wet': 'ओला',
  'Segregate': 'वेगळे करा',
  'Segregation': 'कचरा वर्गीकरण',
  'Recycle': 'पुनर्वापर करा',
  'Recycling Center': 'रिसायकलिंग केंद्र',
};

/**
 * Clean and normalize text for speech synthesis
 */
export const cleanTextForTTS = (text: string, lang: Language): string => {
  if (!text) return '';

  let cleaned = text;

  // 1. Remove markdown symbols, special chars
  cleaned = cleaned
    .replace(/[*_~`#]/g, '')
    .replace(/[\/\\]/g, ' किंवा ')
    .replace(/[()[\]{}]/g, ' ')
    .replace(/[:;\-]+/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();

  // 2. Phonetic mapping for Marathi
  if (lang === 'mr') {
    Object.entries(marathiPhoneticMap).forEach(([eng, mrPhonetic]) => {
      const regex = new RegExp(`\\b${eng}\\b`, 'gi');
      cleaned = cleaned.replace(regex, mrPhonetic);
    });

    // Formatting list points for natural speech phrasing
    cleaned = cleaned
      .replace(/1\.\s*/g, 'पहिले, ')
      .replace(/2\.\s*/g, 'दुसरे, ')
      .replace(/3\.\s*/g, 'तिसरे, ')
      .replace(/(\d+)%/g, '$1 टक्के');
  } else if (lang === 'hi') {
    cleaned = cleaned
      .replace(/1\.\s*/g, 'पहला, ')
      .replace(/2\.\s*/g, 'दूसरा, ')
      .replace(/3\.\s*/g, 'तीसरा, ')
      .replace(/(\d+)%/g, '$1 प्रतिशत');
  }

  return cleaned;
};

/**
 * Select best available TTS voice for selected language
 */
export const getBestVoice = (lang: Language): SpeechSynthesisVoice | null => {
  const voices = loadVoices();
  if (!voices || voices.length === 0) return null;

  if (lang === 'mr') {
    // 1. Dedicated Marathi voice (mr-IN, mr_IN, Marathi)
    let voice = voices.find(v =>
      v.lang.toLowerCase().startsWith('mr') ||
      v.name.toLowerCase().includes('marathi')
    );

    // 2. Fallback to Hindi voice (hi-IN) - uses same Devanagari script engine & reads Marathi Devanagari flawlessly
    if (!voice) {
      voice = voices.find(v =>
        v.lang.toLowerCase().startsWith('hi') ||
        v.name.toLowerCase().includes('hindi') ||
        v.name.toLowerCase().includes('google हिंदी')
      );
    }

    // 3. Fallback to Indian English voice
    if (!voice) {
      voice = voices.find(v =>
        v.lang.toLowerCase() === 'en-in' ||
        v.name.toLowerCase().includes('india')
      );
    }

    return voice || voices[0] || null;
  }

  if (lang === 'hi') {
    let voice = voices.find(v =>
      v.lang.toLowerCase().startsWith('hi') ||
      v.name.toLowerCase().includes('hindi')
    );

    if (!voice) {
      voice = voices.find(v => v.lang.toLowerCase().startsWith('mr'));
    }

    return voice || voices[0] || null;
  }

  // English
  const englishVoice = voices.find(v =>
    v.lang.toLowerCase().startsWith('en') &&
    (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Samantha') || v.name.includes('Microsoft'))
  );

  return englishVoice || voices.find(v => v.lang.toLowerCase().startsWith('en')) || voices[0] || null;
};

/**
 * Stop any active utterance and clear queue
 */
export const stopSpeech = () => {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    activeUtteranceQueue = [];
    notifyListeners(false);
  }
};

/**
 * Check if speech synthesis is currently active
 */
export const isSpeaking = (): boolean => {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    return window.speechSynthesis.speaking;
  }
  return false;
};

/**
 * Split text into natural sentence chunks to prevent TTS truncation
 */
const splitIntoSentences = (text: string): string[] => {
  return text
    .split(/([.!?।\n]+)/)
    .reduce<string[]>((acc, cur, idx, arr) => {
      if (idx % 2 === 0) {
        if (cur.trim()) acc.push(cur.trim() + (arr[idx + 1] || ''));
      }
      return acc;
    }, [])
    .filter(s => s.trim().length > 0);
};

/**
 * Speak text with tuned rate, pitch, and voice settings for Marathi, Hindi, English
 */
export const speak = (text: string, language: Language = 'en') => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    console.warn("Speech synthesis not supported in this browser.");
    return;
  }

  stopSpeech();

  const cleanedText = cleanTextForTTS(text, language);
  if (!cleanedText) return;

  const sentences = splitIntoSentences(cleanedText);
  if (sentences.length === 0) return;

  const bestVoice = getBestVoice(language);

  // Build queue of utterances
  activeUtteranceQueue = sentences.map((sentence, index) => {
    const utterance = new SpeechSynthesisUtterance(sentence);

    if (bestVoice) {
      utterance.voice = bestVoice;
      utterance.lang = bestVoice.lang;
    } else {
      utterance.lang = language === 'mr' ? 'mr-IN' : language === 'hi' ? 'hi-IN' : 'en-US';
    }

    if (language === 'mr') {
      utterance.rate = 0.82; // Steady, clear enunciation for Devanagari phonemes
      utterance.pitch = 1.05;
    } else if (language === 'hi') {
      utterance.rate = 0.85;
      utterance.pitch = 1.0;
    } else {
      utterance.rate = 0.98;
      utterance.pitch = 1.0;
    }

    utterance.volume = 1.0;

    utterance.onstart = () => {
      notifyListeners(true);
    };

    utterance.onend = () => {
      if (index === activeUtteranceQueue.length - 1) {
        notifyListeners(false);
      }
    };

    utterance.onerror = (e) => {
      console.warn("Speech error:", e);
      notifyListeners(false);
    };

    return utterance;
  });

  // Speak queue
  setTimeout(() => {
    activeUtteranceQueue.forEach((u) => {
      window.speechSynthesis.speak(u);
    });
  }, 60);
};
