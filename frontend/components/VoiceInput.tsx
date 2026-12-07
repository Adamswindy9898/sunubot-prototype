"use client";

import { useState, useRef, useCallback } from "react";
import { Mic, MicOff, Volume2, VolumeX, Loader2 } from "lucide-react";

// Déclarations pour la Web Speech API (non incluses dans lib TypeScript par défaut)
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}
interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}
interface SpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}
declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

interface VoiceInputProps {
  onTranscript: (text: string) => void;
  langue?: string;
  disabled?: boolean;
}

export default function VoiceInput({ onTranscript, langue, disabled }: VoiceInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [interim, setInterim] = useState("");
  const [_whisperStatus, setWhisperStatus] = useState<"idle" | "recording" | "processing" | "error">("idle");
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsListening(false);
    setInterim("");
  }, []);

  // ── Mode Wolof : MediaRecorder → Whisper Wolof (derguene/whisper-large-v3-wo)
  const startWhisperWolof = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
      chunksRef.current = [];
      setIsListening(true);
      setWhisperStatus("recording");

      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };

      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        setIsListening(false);
        setWhisperStatus("processing");
        setIsProcessing(true);

        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const form = new FormData();
        form.append("file", blob, "audio.webm");

        try {
          const res = await fetch("/api/transcribe", { method: "POST", body: form });
          const data = await res.json();
          if (data.success && data.text) {
            onTranscript(data.text);
            setWhisperStatus("idle");
          } else if (data.loading) {
            setWhisperStatus("error");
            setInterim("Modèle en chargement, réessayez dans 30s...");
            setTimeout(() => setInterim(""), 4000);
          } else {
            setWhisperStatus("error");
            setInterim("Transcription indisponible.");
            setTimeout(() => setInterim(""), 3000);
          }
        } catch {
          setWhisperStatus("error");
        }
        setIsProcessing(false);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();

      // Arrêt automatique après 8 secondes
      setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 8000);
    } catch {
      setWhisperStatus("error");
      setInterim("Microphone inaccessible.");
      setTimeout(() => setInterim(""), 3000);
    }
  }, [onTranscript]);

  // ── Mode Français : Web Speech API
  const startSpeechAPI = useCallback(() => {
    if (typeof window === "undefined") return;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const recognition = new SpeechRec();
    recognition.lang = "fr-FR";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (e: SpeechRecognitionEvent) => {
      let interimText = "";
      let finalText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t;
        else interimText += t;
      }
      setInterim(interimText);
      if (finalText) { onTranscript(finalText.trim()); stopListening(); }
    };
    recognition.onerror = () => stopListening();
    recognition.onend = () => { setIsListening(false); setInterim(""); };

    recognitionRef.current = recognition;
    recognition.start();
  }, [onTranscript, stopListening]);

  const toggle = () => {
    if (isListening || isProcessing) { stopListening(); return; }
    if (langue === "wolof") startWhisperWolof();
    else startSpeechAPI();
  };

  const isWolof = langue === "wolof";
  const isActive = isListening || isProcessing;

  return (
    <div className="relative flex items-center gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={disabled}
        title={isWolof ? "Wax ci Wolof — Whisper AI" : "Parler en Français"}
        className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-all ${
          isActive
            ? isProcessing
              ? "bg-amber-500 text-white shadow-lg shadow-amber-200"
              : "bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-200"
            : isWolof
              ? "bg-green-100 hover:bg-green-200 text-green-700"
              : "bg-gray-100 hover:bg-gray-200 text-gray-500"
        } disabled:opacity-40`}
      >
        {isProcessing ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : isListening ? (
          <>
            <MicOff className="w-4 h-4" />
            <span className="absolute inset-0 rounded-full bg-red-400 animate-ping opacity-30" />
          </>
        ) : (
          <Mic className="w-4 h-4" />
        )}
      </button>

      {/* Badge Whisper Wolof */}
      {isWolof && !isActive && (
        <span className="text-[8px] text-green-600 font-bold bg-green-50 border border-green-200 px-1.5 py-0.5 rounded-full">
          Whisper WO
        </span>
      )}
      {isWolof && isListening && (
        <span className="text-[8px] text-red-600 font-bold animate-pulse">Écoute... (8s)</span>
      )}
      {isProcessing && (
        <span className="text-[8px] text-amber-600 font-bold animate-pulse">Transcription...</span>
      )}

      {/* Message intermédiaire */}
      {interim && (
        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-black/80 text-white text-xs px-3 py-1.5 rounded-lg whitespace-nowrap max-w-[220px] text-center">
          {interim}
        </div>
      )}
    </div>
  );
}

// ─── Text-to-Speech (synthèse vocale) ──────────────────────────────────────

interface TTSButtonProps {
  text: string;
  langue?: string;
}

export function TTSButton({ text, langue }: TTSButtonProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [supported] = useState(() => typeof window !== "undefined" && "speechSynthesis" in window);

  const speak = () => {
    if (!supported || !text) return;
    window.speechSynthesis.cancel();

    // Nettoyer le markdown pour la lecture
    const clean = text
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/`(.*?)`/g, "$1")
      .replace(/#{1,6}\s/g, "")
      .replace(/>\s/g, "")
      .replace(/\n/g, ". ")
      .slice(0, 500); // Limiter pour éviter les lectures trop longues

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = "fr-FR";
    utterance.rate = 0.9;
    utterance.pitch = 1;

    // Essayer de trouver une voix française
    const voices = window.speechSynthesis.getVoices();
    const frVoice = voices.find((v) => v.lang.startsWith("fr"));
    if (frVoice) utterance.voice = frVoice;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const stop = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  if (!supported) return null;

  return (
    <button
      onClick={isSpeaking ? stop : speak}
      title={isSpeaking ? "Arrêter" : (langue === "wolof" ? "Dégël ci baat" : "Écouter ce message")}
      className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
        isSpeaking ? "text-blue-600 bg-blue-50" : "text-gray-400 hover:text-gray-600"
      }`}
    >
      {isSpeaking
        ? <VolumeX className="w-3.5 h-3.5" />
        : <Volume2 className="w-3.5 h-3.5" />
      }
    </button>
  );
}

// ─── Traduction FR ↔ Wolof (via LibreTranslate ou simulation) ──────────────

interface TranslationBadgeProps {
  text: string;
  sourceLangue: string;
}

const TRADUCTIONS_COMMUNES: Record<string, string> = {
  "bonjour": "Mangui fi",
  "merci": "Jereejef",
  "comment ça va": "Na nga def?",
  "je veux": "Dama begg",
  "acte de naissance": "kàrt bëccëg",
  "carte d'identité": "kàrt boppam",
  "inscription": "bind",
  "demande": "laaj",
  "document": "kayit",
  "bourse": "bourse njang",
  "impôts": "wàll",
  "santé": "wer gi",
  "école": "daara",
  "aide": "ndimbal",
  "trouver": "seet",
  "payer": "fey",
  "suivre": "topp",
  "voir": "xool",
  "mon": "sama",
};

export function TranslationHint({ text, sourceLangue }: TranslationBadgeProps) {
  const [translation, setTranslation] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [shown, setShown] = useState(false);

  const translate = async () => {
    if (shown) { setShown(false); return; }
    setLoading(true);

    // Chercher des traductions locales communes
    const lower = text.toLowerCase();
    const found = Object.entries(TRADUCTIONS_COMMUNES).find(([fr]) => lower.includes(fr));
    if (found) {
      setTranslation(sourceLangue === "francais"
        ? `Wolof : "${found[1]}"`
        : `Français : "${found[0]}"`
      );
      setShown(true);
      setLoading(false);
      return;
    }

    // Simulation d'une traduction basique (en production : appel LibreTranslate)
    await new Promise((r) => setTimeout(r, 300));
    setTranslation(
      sourceLangue === "francais"
        ? "Traduction wolof non disponible pour ce texte."
        : "Traduction française non disponible pour ce texte."
    );
    setShown(true);
    setLoading(false);
  };

  return (
    <div className="inline-flex items-center gap-1">
      <button
        onClick={translate}
        className="text-[9px] text-gray-400 hover:text-blue-500 border border-gray-200 hover:border-blue-200 px-1.5 py-0.5 rounded transition flex items-center gap-1"
        title={sourceLangue === "francais" ? "Voir en wolof" : "Voir en français"}
      >
        {loading ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : "🌐"}
        {sourceLangue === "francais" ? "WO" : "FR"}
      </button>
      {shown && translation && (
        <span className="text-[9px] text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full">
          {translation}
        </span>
      )}
    </div>
  );
}
