import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MessageSquareText,
  X,
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { api } from '@/services/api';
import { useSpeech } from '@/hooks/useSpeech';
import { toast } from 'sonner';

const QUICK_PROMPTS = {
  en: ['Student scholarships', 'PM-KISAN documents', 'Senior citizen pension', 'Free health card'],
  te: ['విద్యార్థి స్కాలర్‌షిప్', 'పీఎం-కిసాన్ పత్రాలు', 'వృద్ధాప్య పెన్షన్'],
  hi: ['छात्रवृत्ति योजना', 'पीएम-किसान दस्तावेज', 'वृद्धावस्था पेंशन'],
  ta: ['மாணவர் உதவித்தொகை', 'பி.எம்-கிசான் ஆவணங்கள்', 'முதியோர் ஓய்வூதியம்'],
};

export function ChatPanel({ compact = false, onClose }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'en';
  const speech = useSpeech(lang);

  const [messages, setMessages] = useState([
    { role: 'assistant', content: t('chat.greeting'), aiProvider: 'system' },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [usedVoice, setUsedVoice] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].aiProvider === 'system') {
        return [{ role: 'assistant', content: t('chat.greeting'), aiProvider: 'system' }];
      }
      return prev;
    });
  }, [lang, t]);

  const sendMessage = async (textOverride, voiceFlag = false) => {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;

    const nextHistory = messages
      .filter((m) => m.aiProvider !== 'system')
      .slice(-8)
      .map(({ role, content: c }) => ({ role, content: c }));

    setMessages((prev) => [...prev, { role: 'user', content }]);
    setInput('');
    setSending(true);

    try {
      const res = await api.sendChat({
        message: content,
        language: lang,
        usedVoice: voiceFlag || usedVoice,
        history: nextHistory,
      });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.reply, aiProvider: res.aiProvider },
      ]);
      setUsedVoice(false);
    } catch (err) {
      toast.error(err.message);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Sorry, I could not reach the assistant right now. Please try again in a moment.',
          aiProvider: 'error',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleMicToggle = () => {
    if (speech.listening) {
      speech.stopListening();
      return;
    }
    speech.startListening((transcript) => {
      setInput(transcript);
      setUsedVoice(true);
      toast.success('Voice captured! Tap Send or wait.');
      sendMessage(transcript, true);
    });
  };

  const prompts = QUICK_PROMPTS[lang] || QUICK_PROMPTS.en;

  return (
    <div
      className={`flex flex-col bg-background ${
        compact ? 'h-[520px] w-[min(92vw,390px)] rounded-2xl border shadow-2xl overflow-hidden' : 'h-[620px] rounded-2xl border shadow-sm overflow-hidden'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 bg-primary px-4 py-3 text-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{t('chat.title')}</p>
            <p className="text-[11px] text-white/80 truncate">{t('chat.subtitle')}</p>
          </div>
        </div>
        {onClose && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-white hover:bg-white/15 hover:text-white"
            onClick={onClose}
            aria-label="Close chat"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/60">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                m.role === 'user'
                  ? 'bg-primary text-white rounded-br-sm'
                  : 'bg-white border border-border/80 text-foreground rounded-bl-sm shadow-sm'
              }`}
            >
              {m.content}
            </div>
            {m.role === 'assistant' && m.aiProvider !== 'error' && (
              <div className="mt-1 flex items-center gap-2 px-1">
                {m.aiProvider && m.aiProvider !== 'system' && (
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                    {m.aiProvider === 'gemini' ? 'Gemini AI' : 'Catalog Assistant'}
                  </Badge>
                )}
                {speech.synthesisSupported && (
                  <button
                    type="button"
                    onClick={() => (speech.speaking ? speech.stopSpeaking() : speech.speak(m.content))}
                    className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary transition-colors"
                  >
                    {speech.speaking ? (
                      <VolumeX className="h-3 w-3" />
                    ) : (
                      <Volume2 className="h-3 w-3" />
                    )}
                    {t('chat.readAloud')}
                  </button>
                )}
              </div>
            )}
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground px-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
            <span>Thinking...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick prompts */}
      <div className="flex gap-1.5 overflow-x-auto border-t bg-background px-3 py-2">
        {prompts.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => sendMessage(p)}
            className="shrink-0 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-foreground hover:border-primary/40 hover:bg-secondary/60 transition-colors"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Speech error notice */}
      {speech.error && (
        <div className="bg-amber-50 px-3 py-1.5 text-[11px] text-amber-800 border-t border-amber-200">
          {speech.error}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex items-center gap-2 border-t bg-background p-3"
      >
        <Button
          type="button"
          variant={speech.listening ? 'destructive' : 'outline'}
          size="icon"
          onClick={handleMicToggle}
          title={speech.recognitionSupported ? t('chat.listen') : 'Speech API not supported'}
          className={speech.listening ? 'animate-pulse shrink-0' : 'shrink-0'}
          aria-label="Voice input"
        >
          {speech.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </Button>

        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={speech.listening ? t('chat.listening') : t('chat.placeholder')}
          className="h-10 text-sm"
          disabled={sending}
        />

        <Button type="submit" size="icon" disabled={sending || !input.trim()} aria-label={t('chat.send')}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && <ChatPanel compact onClose={() => setOpen(false)} />}

      <Button
        size="lg"
        onClick={() => setOpen((v) => !v)}
        className="h-12 rounded-full px-5 shadow-lg hover:shadow-xl transition-all"
        aria-label={open ? 'Close AI assistant' : 'Open AI assistant'}
      >
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <>
            <MessageSquareText className="h-5 w-5" />
            <span className="hidden sm:inline font-semibold">Ask Eligify AI</span>
          </>
        )}
      </Button>
    </div>
  );
}
