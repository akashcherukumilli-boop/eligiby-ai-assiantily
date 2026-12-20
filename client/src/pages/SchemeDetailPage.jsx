import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  FileText,
  ListChecks,
  ShieldAlert,
  Volume2,
  VolumeX,
  ClipboardPlus,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { api } from '@/services/api';
import { getLocalizedScheme } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useSpeech } from '@/hooks/useSpeech';
import { toast } from 'sonner';

export function SchemeDetailPage() {
  const { idOrSlug } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, isSaved, toggleSaveScheme } = useAuth();
  const lang = i18n.language?.slice(0, 2) || 'en';
  const speech = useSpeech(lang);

  const [scheme, setScheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tracking, setTracking] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .getScheme(idOrSlug)
      .then((data) => {
        if (active) setScheme(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [idOrSlug]);

  if (loading) {
    return (
      <div className="container py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
        <p className="text-sm">{t('common.loading')}</p>
      </div>
    );
  }

  if (error || !scheme) {
    return (
      <div className="container py-16 max-w-xl space-y-4">
        <Alert variant="destructive">
          <AlertTitle>Scheme not found</AlertTitle>
          <AlertDescription>{error || 'This scheme could not be loaded.'}</AlertDescription>
        </Alert>
        <Button variant="outline" asChild>
          <Link to="/schemes">
            <ArrowLeft className="h-4 w-4" />
            {t('common.backToSchemes')}
          </Link>
        </Button>
      </div>
    );
  }

  const localized = getLocalizedScheme(scheme, lang);
  const saved = isSaved(scheme._id);
  const rules = scheme.eligibilityRules || {};

  const handleSave = async () => {
    try {
      const nowSaved = await toggleSaveScheme(scheme._id);
      toast.success(nowSaved ? 'Saved to your dashboard.' : 'Removed from saved schemes.');
    } catch (err) {
      if (err.message === 'AUTH_REQUIRED') {
        toast.info('Please sign in to save schemes.');
        navigate('/login');
      } else {
        toast.error(err.message);
      }
    }
  };

  const handleAddTracker = async () => {
    if (!user) {
      toast.info('Please sign in to track your application.');
      navigate('/login');
      return;
    }
    setTracking(true);
    try {
      await api.upsertTracker({
        schemeId: scheme._id,
        status: 'preparing_docs',
        notes: 'Added from scheme details page.',
      });
      toast.success('Added to your Application Status Tracker!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setTracking(false);
    }
  };

  const handleReadAloud = () => {
    if (speech.speaking) {
      speech.stopSpeaking();
      return;
    }
    const text = `${localized.title}. ${localized.shortDescription}. Benefit: ${localized.benefitSummary}. Required documents: ${(scheme.requiredDocuments || []).join(', ')}.`;
    speech.speak(text);
  };

  return (
    <div className="container py-10 max-w-5xl space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link to="/schemes">
          <ArrowLeft className="h-4 w-4" />
          {t('common.backToSchemes')}
        </Link>
      </Button>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main content */}
        <div className="lg:col-span-8 space-y-6">
          <Card>
            <CardHeader className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={scheme.level === 'central' ? 'info' : 'secondary'}>
                  {scheme.level === 'central' ? 'Central Government' : `${scheme.state} State Scheme`}
                </Badge>
                <Badge variant="outline" className="capitalize">
                  {scheme.category}
                </Badge>
                {scheme.department && (
                  <span className="text-xs text-muted-foreground">{scheme.department}</span>
                )}
              </div>

              <CardTitle className="text-2xl sm:text-3xl leading-tight">
                {localized.title}
              </CardTitle>
              <p className="text-muted-foreground leading-relaxed">{localized.shortDescription}</p>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="rounded-xl bg-secondary/50 border border-primary/15 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1">
                  Key Benefit
                </p>
                <p className="text-lg font-bold text-slate-900">{scheme.benefitAmount}</p>
                <p className="text-sm text-slate-700 mt-1">{localized.benefitSummary}</p>
              </div>

              <div>
                <h3 className="text-base font-semibold mb-2">Overview</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{scheme.description}</p>
              </div>

              <Separator />

              <div>
                <h3 className="text-base font-semibold flex items-center gap-2 mb-3">
                  <ListChecks className="h-4 w-4 text-primary" />
                  How to Apply
                </h3>
                <ol className="space-y-2.5">
                  {(scheme.applicationSteps || []).map((step, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-700">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {i + 1}
                      </span>
                      <span className="pt-0.5 leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </CardContent>
          </Card>

          <Alert variant="warning">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>{t('disclaimer.title')}</AlertTitle>
            <AlertDescription>{scheme.verificationDisclaimer || t('disclaimer.body')}</AlertDescription>
          </Alert>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardContent className="p-5 space-y-2.5">
              <Button className="w-full" asChild>
                <a href={scheme.officialUrl} target="_blank" rel="noopener noreferrer">
                  {t('common.officialPortal')}
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>

              <Button variant="outline" className="w-full" onClick={handleSave}>
                {saved ? (
                  <>
                    <BookmarkCheck className="h-4 w-4 text-primary" />
                    {t('schemes.saved')}
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" />
                    {t('schemes.save')}
                  </>
                )}
              </Button>

              <Button variant="secondary" className="w-full" onClick={handleAddTracker} disabled={tracking}>
                <ClipboardPlus className="h-4 w-4" />
                Track Application
              </Button>

              {speech.synthesisSupported && (
                <Button variant="ghost" className="w-full" onClick={handleReadAloud}>
                  {speech.speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  {speech.speaking ? 'Stop Reading' : 'Read Aloud'}
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Required Documents
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {(scheme.requiredDocuments || []).map((doc) => (
                  <li key={doc} className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Eligibility Snapshot</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-slate-700">
              <div className="flex justify-between py-1 border-b">
                <span className="text-muted-foreground">Age range</span>
                <span className="font-medium">
                  {rules.minAge ?? 0} – {rules.maxAge ?? 'No limit'} yrs
                </span>
              </div>
              <div className="flex justify-between py-1 border-b">
                <span className="text-muted-foreground">Max annual income</span>
                <span className="font-medium">
                  {rules.maxIncome ? `₹${rules.maxIncome.toLocaleString('en-IN')}` : 'No strict cap'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b">
                <span className="text-muted-foreground">Categories</span>
                <span className="font-medium">{(rules.allowedCategories || ['All']).join(', ')}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Gender</span>
                <span className="font-medium capitalize">{(rules.allowedGenders || ['all']).join(', ')}</span>
              </div>
              {rules.customNotes && (
                <p className="pt-2 text-muted-foreground leading-relaxed">{rules.customNotes}</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
