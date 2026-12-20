import React from 'react';
import { useTranslation } from 'react-i18next';
import { Mic, Globe, ShieldAlert, Volume2 } from 'lucide-react';
import { ChatPanel } from '@/components/chat/ChatWidget';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export function AssistantPage() {
  const { t } = useTranslation();

  return (
    <div className="container py-10 max-w-5xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t('chat.title')}</h1>
        <p className="text-muted-foreground">{t('chat.subtitle')}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8">
          <ChatPanel />
        </div>

        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardContent className="p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <Mic className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Voice Input</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Tap the microphone icon and speak naturally in your chosen language (works best
                    in Chrome & Edge).
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <Volume2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Audio Readout</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Tap “Listen” below any reply to have the assistant read out welfare guidance
                    aloud.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <Globe className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">4 Supported Languages</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Switch languages from the top navigation bar: English, తెలుగు, हिन्दी, and தமிழ்.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Alert variant="warning">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>{t('disclaimer.title')}</AlertTitle>
            <AlertDescription className="text-xs">{t('disclaimer.body')}</AlertDescription>
          </Alert>
        </div>
      </div>
    </div>
  );
}
