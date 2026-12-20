import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  FileWarning,
  ExternalLink,
  Download,
  RotateCcw,
  Volume2,
  VolumeX,
  Bookmark,
  BookmarkCheck,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { api } from '@/services/api';
import { downloadAssessmentReport } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useSpeech } from '@/hooks/useSpeech';
import { toast } from 'sonner';

const STATES = [
  'Andhra Pradesh',
  'Telangana',
  'Tamil Nadu',
  'Karnataka',
  'Kerala',
  'Maharashtra',
  'Odisha',
  'Other',
];

const HABITATIONS = [
  'Vedullanarava',
  'Duvvada',
  'Gajuwaka',
  'Kurmannapalem',
  'Visakhapatnam Urban',
  'Visakhapatnam Rural',
  'Other Rural Village',
  'Other Urban Ward',
];

const OCCUPATIONS = [
  { value: 'student', label: 'Student' },
  { value: 'farmer', label: 'Farmer / Agricultural Worker' },
  { value: 'daily_wage', label: 'Daily Wage / Construction Worker' },
  { value: 'street_vendor', label: 'Street Vendor' },
  { value: 'artisan', label: 'Traditional Artisan / Weaver' },
  { value: 'self_employed', label: 'Self-Employed / Small Business' },
  { value: 'homemaker', label: 'Homemaker' },
  { value: 'salaried', label: 'Salaried Employee' },
  { value: 'unemployed', label: 'Unemployed' },
  { value: 'retired', label: 'Retired / Senior' },
];

const INCOME_BRACKETS = [
  { value: 'below_50k', label: 'Below ₹50,000 / year' },
  { value: '50k_1l', label: '₹50,000 – ₹1,00,000 / year' },
  { value: '1l_2l', label: '₹1,00,000 – ₹2,00,000 / year' },
  { value: '2l_3l', label: '₹2,00,000 – ₹3,00,000 / year' },
  { value: '3l_5l', label: '₹3,00,000 – ₹5,00,000 / year' },
  { value: 'above_5l', label: 'Above ₹5,00,000 / year' },
];

const CATEGORIES = ['General', 'OBC', 'BC', 'SC', 'ST', 'EWS', 'Minority'];

const COMMON_DOCUMENTS = [
  'Aadhaar Card',
  'Ration Card / Rice Card',
  'Income Certificate',
  'Caste Certificate',
  'Bank Passbook',
  'Land Records (Pattadar Passbook)',
  'Student ID',
  'Bonafide Certificate',
  'Disability Certificate',
  'Mobile Number linked with Aadhaar',
];

const INITIAL_FORM = {
  age: '21',
  gender: 'female',
  state: 'Andhra Pradesh',
  habitation: 'Vedullanarava',
  category: 'BC',
  occupation: 'student',
  incomeBracket: '50k_1l',
  hasBplCard: true,
  isStudent: true,
  isFarmer: false,
  isSenior: false,
  isWidow: false,
  hasDisability: false,
  ownedDocuments: ['Aadhaar Card', 'Bank Passbook', 'Ration Card / Rice Card'],
};

const STATUS_BADGE = {
  likely_eligible: { label: 'Likely Eligible', variant: 'success' },
  needs_verification: { label: 'Needs Verification', variant: 'warning' },
  partial_match: { label: 'Partial Match', variant: 'outline' },
};

export function AssessmentWizardPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'en';
  const navigate = useNavigate();
  const { isSaved, toggleSaveScheme } = useAuth();
  const speech = useSpeech(lang);

  const [step, setStep] = useState(1);
  const [form, setForm] = useState(INITIAL_FORM);
  const [validationError, setValidationError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');

  const updateField = (key, value) => {
    setValidationError('');
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'age') {
        const ageNum = Number(value);
        if (ageNum >= 60) next.isSenior = true;
      }
      if (key === 'occupation') {
        if (value === 'student') next.isStudent = true;
        if (value === 'farmer') next.isFarmer = true;
      }
      return next;
    });
  };

  const toggleDocument = (doc) => {
    setForm((prev) => ({
      ...prev,
      ownedDocuments: prev.ownedDocuments.includes(doc)
        ? prev.ownedDocuments.filter((d) => d !== doc)
        : [...prev.ownedDocuments, doc],
    }));
  };

  const validateStep = (s) => {
    if (s === 1) {
      const ageNum = Number(form.age);
      if (!form.age || Number.isNaN(ageNum) || ageNum < 0 || ageNum > 120) {
        return 'Please enter a valid age between 0 and 120.';
      }
      if (!form.state) return 'Please select your state.';
    }
    if (s === 2) {
      if (!form.occupation) return 'Please select your primary occupation.';
      if (!form.incomeBracket) return 'Please select your household annual income bracket.';
    }
    return '';
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setValidationError(err);
      return;
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const handleSubmit = async () => {
    const err = validateStep(1) || validateStep(2);
    if (err) {
      setValidationError(err);
      return;
    }
    setSubmitting(true);
    setValidationError('');
    try {
      const data = await api.evaluateEligibility({
        ...form,
        age: Number(form.age),
        language: lang,
      });
      setResult(data);
      toast.success('Eligibility assessment completed!');
    } catch (e) {
      setValidationError(e.message);
      toast.error(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSave = async (schemeId) => {
    try {
      const saved = await toggleSaveScheme(schemeId);
      toast.success(saved ? 'Saved to your dashboard.' : 'Removed from saved schemes.');
    } catch (err) {
      if (err.message === 'AUTH_REQUIRED') {
        toast.info('Please sign in to save matched schemes.');
        navigate('/login');
      } else {
        toast.error(err.message);
      }
    }
  };

  const stepLabels = [
    t('wizard.step1'),
    t('wizard.step2'),
    t('wizard.step3'),
    t('wizard.step4'),
  ];

  // Results View
  if (result) {
    const allMatches = result.matchedSchemes || [];
    const filteredMatches =
      statusFilter === 'all' ? allMatches : allMatches.filter((m) => m.status === statusFilter);

    return (
      <div className="container py-10 max-w-5xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Your Eligibility Results
              </h1>
              <Badge variant={result.aiProvider === 'gemini' ? 'default' : 'secondary'}>
                {result.aiProvider === 'gemini' ? 'Gemini AI + Rules' : 'Rule Engine'}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {allMatches.length} matching scheme(s) found for {result.profileSnapshot?.habitation},{' '}
              {result.profileSnapshot?.state}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => downloadAssessmentReport(result)}>
              <Download className="h-4 w-4" />
              {t('wizard.download')}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setResult(null);
                setStep(1);
                speech.stopSpeaking();
              }}
            >
              <RotateCcw className="h-4 w-4" />
              {t('wizard.reset')}
            </Button>
          </div>
        </div>

        {/* AI Summary */}
        <Card className="border-primary/20 bg-secondary/40">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                <Sparkles className="h-4 w-4" />
                Assessment Summary
              </span>
              {speech.synthesisSupported && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    speech.speaking ? speech.stopSpeaking() : speech.speak(result.aiSummary)
                  }
                >
                  {speech.speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  {t('chat.readAloud')}
                </Button>
              )}
            </div>
            <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
              {result.aiSummary}
            </p>
          </CardContent>
        </Card>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {[
            { value: 'all', label: `All (${allMatches.length})` },
            {
              value: 'likely_eligible',
              label: `Likely Eligible (${allMatches.filter((m) => m.status === 'likely_eligible').length})`,
            },
            {
              value: 'needs_verification',
              label: `Needs Verification (${allMatches.filter((m) => m.status === 'needs_verification').length})`,
            },
            {
              value: 'partial_match',
              label: `Partial Match (${allMatches.filter((m) => m.status === 'partial_match').length})`,
            },
          ].map((pill) => (
            <Button
              key={pill.value}
              size="sm"
              variant={statusFilter === pill.value ? 'default' : 'outline'}
              onClick={() => setStatusFilter(pill.value)}
            >
              {pill.label}
            </Button>
          ))}
        </div>

        {/* Matched Schemes */}
        {filteredMatches.length === 0 ? (
          <Card className="p-10 text-center text-muted-foreground">
            No schemes in this status filter. Try selecting “All” or adjusting your profile details.
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredMatches.map((m) => {
              const badgeInfo = STATUS_BADGE[m.status] || STATUS_BADGE.needs_verification;
              const saved = isSaved(m.schemeId);
              return (
                <Card key={m.slug} className="overflow-hidden">
                  <CardHeader className="pb-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={badgeInfo.variant}>{badgeInfo.label}</Badge>
                          <Badge variant={m.level === 'central' ? 'info' : 'secondary'}>
                            {m.level === 'central' ? 'Central' : 'State'}
                          </Badge>
                          <Badge variant="outline" className="capitalize">
                            {m.category}
                          </Badge>
                        </div>
                        <CardTitle className="text-xl">{m.title}</CardTitle>
                        <p className="text-sm text-muted-foreground">{m.benefitSummary}</p>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                        <div className="rounded-xl border bg-slate-50 px-3.5 py-2 text-center min-w-[92px]">
                          <p className="text-[10px] font-semibold uppercase text-muted-foreground">
                            Confidence
                          </p>
                          <p className="text-xl font-extrabold text-primary">{m.aiConfidence}%</p>
                        </div>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 space-y-1.5">
                        <p className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Why You Qualify
                        </p>
                        <ul className="space-y-1 text-xs text-slate-700">
                          {(m.whyYouQualify || []).map((line, i) => (
                            <li key={i}>• {line}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 space-y-1.5">
                        <p className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                          <AlertCircle className="h-3.5 w-3.5" />
                          What to Verify
                        </p>
                        <ul className="space-y-1 text-xs text-slate-700">
                          {(m.whatToVerify || []).length > 0 ? (
                            m.whatToVerify.map((line, i) => <li key={i}>• {line}</li>)
                          ) : (
                            <li>• Confirm latest deadline on official portal.</li>
                          )}
                        </ul>
                      </div>

                      <div className="rounded-lg border border-sky-200 bg-sky-50/50 p-3 space-y-1.5">
                        <p className="text-xs font-semibold text-sky-800 flex items-center gap-1.5">
                          <FileWarning className="h-3.5 w-3.5" />
                          Missing Documents
                        </p>
                        <ul className="space-y-1 text-xs text-slate-700">
                          {(m.missingDocuments || []).length > 0 ? (
                            m.missingDocuments.map((doc) => <li key={doc}>• {doc}</li>)
                          ) : (
                            <li className="text-emerald-700 font-medium">
                              All core listed documents appear ready!
                            </li>
                          )}
                        </ul>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button size="sm" asChild>
                        <Link to={`/schemes/${m.slug}`}>View Scheme Details</Link>
                      </Button>
                      <Button size="sm" variant="outline" asChild>
                        <a href={m.officialUrl} target="_blank" rel="noopener noreferrer">
                          Official Portal
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => handleSave(m.schemeId)}>
                        {saved ? (
                          <>
                            <BookmarkCheck className="h-3.5 w-3.5" />
                            Saved
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3.5 w-3.5" />
                            Save Scheme
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <Alert variant="warning">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>{t('disclaimer.title')}</AlertTitle>
          <AlertDescription>{t('disclaimer.body')}</AlertDescription>
        </Alert>
      </div>
    );
  }

  // Wizard View
  return (
    <div className="container py-10 max-w-3xl space-y-6">
      <div className="space-y-2 text-center">
        <Badge variant="secondary" className="gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          Rule-Based Filter + Gemini AI Reasoning
        </Badge>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t('wizard.title')}</h1>
        <p className="text-muted-foreground">{t('wizard.subtitle')}</p>
      </div>

      {/* Stepper */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs font-medium text-muted-foreground">
          {stepLabels.map((label, idx) => (
            <span
              key={label}
              className={idx + 1 === step ? 'text-primary font-semibold' : idx + 1 < step ? 'text-slate-700' : ''}
            >
              {idx + 1}. <span className="hidden sm:inline">{label}</span>
            </span>
          ))}
        </div>
        <Progress value={(step / 4) * 100} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{stepLabels[step - 1]}</CardTitle>
          <CardDescription>Step {step} of 4</CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {validationError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{validationError}</AlertDescription>
            </Alert>
          )}

          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="age">Age (Years)</Label>
                <Input
                  id="age"
                  type="number"
                  min={0}
                  max={120}
                  value={form.age}
                  onChange={(e) => updateField('age', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Gender</Label>
                <Select value={form.gender} onValueChange={(v) => updateField('gender', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>State / UT</Label>
                <Select value={form.state} onValueChange={(v) => updateField('state', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Habitation / Area</Label>
                <Select value={form.habitation} onValueChange={(v) => updateField('habitation', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HABITATIONS.map((h) => (
                      <SelectItem key={h} value={h}>
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label>Social Category</Label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => (
                    <Button
                      key={cat}
                      type="button"
                      size="sm"
                      variant={form.category === cat ? 'default' : 'outline'}
                      onClick={() => updateField('category', cat)}
                    >
                      {cat}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label>Primary Occupation</Label>
                <Select value={form.occupation} onValueChange={(v) => updateField('occupation', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {OCCUPATIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Estimated Annual Household Income</Label>
                <Select
                  value={form.incomeBracket}
                  onValueChange={(v) => updateField('incomeBracket', v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INCOME_BRACKETS.map((b) => (
                      <SelectItem key={b.value} value={b.value}>
                        {b.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between rounded-xl border p-4 bg-muted/40">
                <div className="space-y-0.5 pr-4">
                  <Label htmlFor="bpl-switch" className="text-sm font-semibold">
                    BPL / White Ration (Rice) Card Holder
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Enable if your household holds an eligible AP Rice Card or Below Poverty Line card.
                  </p>
                </div>
                <Switch
                  id="bpl-switch"
                  checked={form.hasBplCard}
                  onCheckedChange={(checked) => updateField('hasBplCard', checked)}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              {[
                { key: 'isStudent', title: 'Student', desc: 'Currently enrolled in school, diploma, ITI, UG, or PG.' },
                { key: 'isFarmer', title: 'Farmer / Tenant Cultivator', desc: 'Cultivating agricultural land or tenant farmer household.' },
                { key: 'isSenior', title: 'Senior Citizen (60+)', desc: 'Eligible for old-age pension and senior healthcare support.' },
                { key: 'isWidow', title: 'Widow / Single Woman', desc: 'Check targeted pension and family support schemes.' },
                { key: 'hasDisability', title: 'Person with Disability (PwD)', desc: 'Benchmark disability / SADAREM / UDID assistance.' },
              ].map((flag) => (
                <div
                  key={flag.key}
                  className="flex items-center justify-between rounded-xl border p-4 hover:bg-muted/30 transition-colors"
                >
                  <div className="space-y-0.5 pr-4">
                    <Label htmlFor={flag.key} className="text-sm font-semibold cursor-pointer">
                      {flag.title}
                    </Label>
                    <p className="text-xs text-muted-foreground">{flag.desc}</p>
                  </div>
                  <Switch
                    id={flag.key}
                    checked={Boolean(form[flag.key])}
                    onCheckedChange={(checked) => updateField(flag.key, checked)}
                  />
                </div>
              ))}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Tick the documents you already have so Eligify AI can build an accurate missing
                documents checklist.
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {COMMON_DOCUMENTS.map((doc) => {
                  const checked = form.ownedDocuments.includes(doc);
                  return (
                    <label
                      key={doc}
                      className={`flex items-center gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${
                        checked ? 'border-primary/40 bg-secondary/40' : 'hover:bg-muted/40'
                      }`}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleDocument(doc)}
                      />
                      <span className="text-sm font-medium">{doc}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center justify-between pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              disabled={step === 1 || submitting}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              {t('wizard.back')}
            </Button>

            {step < 4 ? (
              <Button type="button" onClick={handleNext}>
                {t('wizard.next')}
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" onClick={handleSubmit} disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t('wizard.evaluating')}
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {t('wizard.submit')}
                  </>
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
