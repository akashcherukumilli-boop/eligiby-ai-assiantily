import { useState, useRef, useCallback, useEffect } from 'react';

const SPEECH_LOCALES = {
  en: 'en-IN',
  te: 'te-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
};

export function useSpeech(language = 'en') {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState('');
  const recognitionRef = useRef(null);

  const recognitionSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const synthesisSupported =
    typeof window !== 'undefined' && Boolean(window.speechSynthesis);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
    }
    setListening(false);
  }, []);

  const startListening = useCallback(
    (onTranscript) => {
      setError('');
      if (!recognitionSupported) {
        setError('Voice input is not supported in this browser. Try Chrome or Edge.');
        return;
      }

      stopListening();

      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.lang = SPEECH_LOCALES[language] || 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => setListening(true);
      recognition.onend = () => setListening(false);
      recognition.onerror = (event) => {
        setListening(false);
        if (event.error === 'not-allowed') {
          setError('Microphone permission denied. Please allow microphone access.');
        } else if (event.error === 'no-speech') {
          setError('No speech detected. Please try speaking again.');
        } else {
          setError('Voice recognition could not capture audio.');
        }
      };
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript && onTranscript) {
          onTranscript(transcript);
        }
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch {
        setListening(false);
        setError('Unable to start microphone right now.');
      }
    },
    [language, recognitionSupported, stopListening]
  );

  const stopSpeaking = useCallback(() => {
    if (synthesisSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, [synthesisSupported]);

  const speak = useCallback(
    (text) => {
      if (!synthesisSupported || !text) return;
      stopSpeaking();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = SPEECH_LOCALES[language] || 'en-IN';
      utterance.rate = 0.96;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [language, synthesisSupported, stopSpeaking]
  );

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, [stopListening, stopSpeaking]);

  return {
    recognitionSupported,
    synthesisSupported,
    listening,
    speaking,
    error,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
