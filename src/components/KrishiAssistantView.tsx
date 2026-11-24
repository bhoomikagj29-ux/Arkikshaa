import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Loader2,
  Mic,
  Send,
  Square,
  Volume2,
  VolumeX,
  Sparkles,
} from 'lucide-react';
import type { CropListing, FarmerProfile, Language, MarketPriceRecord } from '../types/arviksha';

interface KrishiAssistantViewProps {
  language: Language;
  farmerProfile?: FarmerProfile | null;
  activeListings?: CropListing[];
  onBack?: () => void;
}

interface AssistantTurn {
  id: string;
  question: string;
  answer: string;
  audioBase64?: string;
  detectedLanguage?: 'en' | 'kn';
}

const EXAMPLE_QUESTIONS: Record<Language, string[]> = {
  en: [
    "What is today's tomato price in Hassan?",
    'Which farmer needs tomatoes?',
    'How can I exchange my surplus rice?',
    'Which companies purchase mangoes?',
    'What can I do with my extra vegetables?',
  ],
  kn: [
    'ಹಾಸನದಲ್ಲಿ ಇಂದಿನ ಟೊಮ್ಯಾಟೊ ಬೆಲೆ ಎಷ್ಟು?',
    'ಯಾವ ರೈತರಿಗೆ ಟೊಮ್ಯಾಟೊ ಬೇಕು?',
    'ನನ್ನ ಹೆಚ್ಚುವರಿ ಅಕ್ಕಿಯನ್ನು ಹೇಗೆ ವಿನಿಮಯ ಮಾಡಬಹುದು?',
    'ಯಾವ ಕಂಪನಿಗಳು ಮಾವಿನಹಣ್ಣು ಖರೀದಿಸುತ್ತವೆ?',
    'ನನ್ನ ಹೆಚ್ಚುವರಿ ತರಕಾರಿಗಳನ್ನು ಏನು ಮಾಡಬಹುದು?',
  ],
};

export const KrishiAssistantView: React.FC<KrishiAssistantViewProps> = ({
  language,
  farmerProfile,
  activeListings = [],
  onBack,
}) => {
  const [questionInput, setQuestionInput] = useState('');
  const [turns, setTurns] = useState<AssistantTurn[]>([]);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);
  const [loadingAudioTurnId, setLoadingAudioTurnId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [marketSnapshot, setMarketSnapshot] = useState<MarketPriceRecord[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/market-prices?state=Karnataka');
        if (res.ok) {
          const data = (await res.json()) as { records?: MarketPriceRecord[] };
          setMarketSnapshot(data.records || []);
        }
      } catch {
        // Ignore silent snapshot preload failure
      }
    })();

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingTurnId(null);
  };

  const playResponseAudio = async (turnId: string, text: string, lang: 'en' | 'kn', cachedAudio?: string) => {
    stopAudio();
    setSpeakingTurnId(turnId);

    const playBase64Wav = (b64: string) => {
      const audio = new Audio(`data:audio/wav;base64,${b64}`);
      audioRef.current = audio;
      audio.onended = () => setSpeakingTurnId(null);
      audio.onerror = () => setSpeakingTurnId(null);
      void audio.play();
    };

    if (cachedAudio) {
      playBase64Wav(cachedAudio);
      return;
    }

    setLoadingAudioTurnId(turnId);
    try {
      const res = await fetch('/api/krishi-tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language: lang }),
      });
      if (res.ok) {
        const data = (await res.json()) as { audioBase64?: string };
        if (data.audioBase64) {
          setTurns((prev) =>
            prev.map((item) =>
              item.id === turnId ? { ...item, audioBase64: data.audioBase64 } : item
            )
          );
          setLoadingAudioTurnId(null);
          playBase64Wav(data.audioBase64);
          return;
        }
      }
      throw new Error('TTS unavailable');
    } catch {
      setLoadingAudioTurnId(null);
      // Graceful browser SpeechSynthesis fallback if server TTS fails
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = lang === 'kn' ? 'kn-IN' : 'en-IN';
        utter.onend = () => setSpeakingTurnId(null);
        utter.onerror = () => setSpeakingTurnId(null);
        window.speechSynthesis.speak(utter);
      } else {
        setSpeakingTurnId(null);
      }
    }
  };

  const askQuestion = async (rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q) return;

    setError(null);
    setThinking(true);
    setQuestionInput('');

    try {
      const listingContext = activeListings.slice(0, 15).map((l) => ({
        crop: l.cropName,
        quantity: `${l.quantity} ${l.unit}`,
        farmer: l.farmerName,
        district: l.district,
        type: l.listingType,
        needsInReturn: l.requiredCrop || 'N/A',
      }));

      const res = await fetch('/api/krishi-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          language,
          farmerContext: farmerProfile
            ? {
                name: farmerProfile.name,
                district: farmerProfile.district,
                state: farmerProfile.state,
                crops: farmerProfile.mainCrops,
                activePlatformListings: listingContext,
              }
            : { activePlatformListings: listingContext },
          marketSnapshot: marketSnapshot.slice(0, 12),
        }),
      });

      const data = (await res.json()) as {
        answer?: string;
        detectedLanguage?: 'en' | 'kn';
        error?: string;
      };

      if (!res.ok || !data.answer) {
        throw new Error(data.error || 'Could not get a response from Krishi Assistant.');
      }

      const turnId = `turn_${Date.now()}`;
      const detectedLang = data.detectedLanguage || language;
      const newTurn: AssistantTurn = {
        id: turnId,
        question: q,
        answer: data.answer,
        detectedLanguage: detectedLang,
      };
      setTurns((prev) => [newTurn, ...prev]);

      // Automatically read the response aloud
      void playResponseAudio(turnId, data.answer, detectedLang);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assistant request failed.');
    } finally {
      setThinking(false);
    }
  };

  const startRecording = async () => {
    setError(null);
    stopAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size < 400) {
          setError('Recording was too short. Please hold or speak clearly and try again.');
          return;
        }
        setTranscribing(true);
        try {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
            reader.readAsDataURL(blob);
          });

          const res = await fetch('/api/krishi-transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64,
              mimeType,
              languageHint: language,
            }),
          });
          const data = (await res.json()) as { transcript?: string; error?: string };
          if (!res.ok || !data.transcript) {
            throw new Error(data.error || 'Could not transcribe voice recording.');
          }
          setQuestionInput(data.transcript);
          await askQuestion(data.transcript);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Voice transcription failed.');
        } finally {
          setTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError(
        language === 'kn'
          ? 'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ ಕೇಳಿ.'
          : 'Microphone access was denied or unavailable. You can type your question below.'
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#14281D] hover:text-[#1B6B3A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{language === 'kn' ? 'ಹಿಂದಕ್ಕೆ' : 'Back'}</span>
        </button>
      )}

      {/* Voice Hero Card */}
      <div className="bg-white border border-[#DCE4D7] rounded-2xl p-6 sm:p-8 text-center">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1B6B3A] mb-2">
          <Sparkles className="w-4 h-4" />
          <span>
            {language === 'kn'
              ? 'ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್ ಧ್ವನಿ ಸಹಾಯಕ'
              : 'Kannada & English Voice Assistant'}
          </span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14281D] mb-2">
          {language === 'kn' ? 'AI ಕೃಷಿ ಸಹಾಯಕ' : 'AI Krishi Assistant'}
        </h2>
        <p className="text-sm text-[#4A5D50] max-w-xl mx-auto mb-6">
          {language === 'kn'
            ? 'ಮೈಕ್ ಬಟನ್ ಒತ್ತಿ ಕನ್ನಡದಲ್ಲಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ. ಉತ್ತರವನ್ನು ಓದಬಹುದು ಮತ್ತು ಕೇಳಬಹುದು.'
            : 'Tap the microphone button and speak in Kannada or English. Your answer appears in text and reads aloud automatically.'}
        </p>

        {/* Large Microphone Button */}
        <div className="flex flex-col items-center justify-center mb-6">
          <button
            type="button"
            disabled={transcribing || thinking}
            onClick={recording ? stopRecording : startRecording}
            aria-label={recording ? 'Stop voice recording' : 'Start voice question'}
            className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1B6B3A]/30 ${
              recording
                ? 'bg-red-600 text-white scale-105'
                : 'bg-[#1B6B3A] text-white hover:bg-[#14532D]'
            } disabled:opacity-60`}
          >
            {transcribing || thinking ? (
              <Loader2 className="w-10 h-10 animate-spin" />
            ) : recording ? (
              <Square className="w-9 h-9 fill-current" />
            ) : (
              <Mic className="w-10 h-10" />
            )}
          </button>
          <span className="mt-3 text-sm font-semibold text-[#14281D]">
            {recording
              ? language === 'kn'
                ? 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ... ನಿಲ್ಲಿಸಲು ಟ್ಯಾಪ್ ಮಾಡಿ'
                : 'Listening... Tap to stop and send'
              : transcribing
              ? language === 'kn'
                ? 'ನಿಮ್ಮ ಧ್ವನಿಯನ್ನು ಬರೆಯಲಾಗುತ್ತಿದೆ...'
                : 'Converting speech to text...'
              : thinking
              ? language === 'kn'
                ? 'ಉತ್ತರ ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ...'
                : 'Thinking of the best answer...'
              : language === 'kn'
              ? 'ಮಾತನಾಡಲು ಟ್ಯಾಪ್ ಮಾಡಿ'
              : 'Tap to Speak'}
          </span>
        </div>

        {/* Text Input Fallback / Quick Edit */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askQuestion(questionInput);
          }}
          className="flex flex-col sm:flex-row gap-2.5 max-w-2xl mx-auto"
        >
          <input
            type="text"
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            placeholder={
              language === 'kn'
                ? 'ಅಥವಾ ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ...'
                : 'Or type your question in English or Kannada...'
            }
            className="flex-1 px-4 py-3 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
          />
          <button
            type="submit"
            disabled={thinking || !questionInput.trim()}
            className="px-5 py-3 rounded-xl bg-[#D98A16] text-white font-semibold text-sm hover:bg-[#B8730E] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>{language === 'kn' ? 'ಕೇಳಿ' : 'Ask'}</span>
          </button>
        </form>

        {/* Example Questions */}
        <div className="mt-6 pt-5 border-t border-[#DCE4D7] text-left">
          <p className="text-xs font-semibold text-[#4A5D50] mb-2.5">
            {language === 'kn' ? 'ಉದಾಹರಣೆ ಪ್ರಶ್ನೆಗಳು (ಟ್ಯಾಪ್ ಮಾಡಿ):' : 'Try asking:'}
          </p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_QUESTIONS[language].map((q) => (
              <button
                key={q}
                type="button"
                disabled={thinking || transcribing}
                onClick={() => void askQuestion(q)}
                className="px-3.5 py-2 rounded-xl bg-[#F1F5EE] hover:bg-[#E4ECE0] border border-[#DCE4D7] text-xs font-medium text-[#14281D] text-left transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Conversation Responses */}
      {turns.length > 0 && (
        <div className="space-y-4">
          {turns.map((turn) => {
            const isSpeaking = speakingTurnId === turn.id;
            const isAudioLoading = loadingAudioTurnId === turn.id;
            return (
              <div
                key={turn.id}
                className="bg-white border border-[#DCE4D7] rounded-2xl p-5 sm:p-6 space-y-3"
              >
                <div className="text-xs font-semibold text-[#4A5D50]">
                  {language === 'kn' ? 'ನಿಮ್ಮ ಪ್ರಶ್ನೆ:' : 'You asked:'}{' '}
                  <span className="text-[#14281D]">{turn.question}</span>
                </div>
                <p className="text-base text-[#14281D] leading-relaxed whitespace-pre-line">
                  {turn.answer}
                </p>
                <div className="pt-2 flex items-center gap-3">
                  {isSpeaking ? (
                    <button
                      type="button"
                      onClick={stopAudio}
                      className="px-4 py-2 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <VolumeX className="w-4 h-4" />
                      <span>{language === 'kn' ? 'ಧ್ವನಿ ನಿಲ್ಲಿಸಿ' : 'Stop Voice'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        void playResponseAudio(
                          turn.id,
                          turn.answer,
                          turn.detectedLanguage || language,
                          turn.audioBase64
                        )
                      }
                      className="px-4 py-2 rounded-xl bg-[#F1F5EE] border border-[#DCE4D7] text-[#14281D] text-xs font-semibold hover:bg-[#E4ECE0] inline-flex items-center gap-2 cursor-pointer"
                    >
                      {isAudioLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-[#1B6B3A]" />
                      )}
                      <span>
                        {language === 'kn' ? 'ಧ್ವನಿಯಲ್ಲಿ ಕೇಳಿ' : 'Listen Aloud'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
