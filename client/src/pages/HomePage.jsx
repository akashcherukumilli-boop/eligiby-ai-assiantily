import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Languages,
  Mic,
  FileCheck2,
  GraduationCap,
  Sprout,
  HeartHandshake,
  Users,
  Briefcase,
  Home,
  ShieldAlert,
  MapPin,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { SchemeCard } from '@/components/schemes/SchemeCard';
import { api } from '@/services/api';

export function HomePage() {
  const { t } = useTranslation();
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .getSchemes({ featured: 'true', limit: 6 })
      .then((res) => {
        if (active) setFeatured(res.items || []);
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
  }, []);

  const steps = [
    { num: '01', title: t('how.step1Title'), desc: t('how.step1Desc'), icon: Users },
    { num: '02', title: t('how.step2Title'), desc: t('how.step2Desc'), icon: Sparkles },
    { num: '03', title: t('how.step3Title'), desc: t('how.step3Desc'), icon: FileCheck2 },
  ];

  const beneficiaries = [
    { icon: GraduationCap, title: t('csp.b1'), desc: t('csp.b1Desc'), color: 'bg-sky-50 text-sky-700' },
    { icon: Sprout, title: t('csp.b2'), desc: t('csp.b2Desc'), color: 'bg-emerald-50 text-emerald-700' },
    { icon: HeartHandshake, title: t('csp.b3'), desc: t('csp.b3Desc'), color: 'bg-amber-50 text-amber-700' },
    { icon: Users, title: t('csp.b4'), desc: t('csp.b4Desc'), color: 'bg-violet-50 text-violet-700' },
    { icon: Briefcase, title: t('csp.b5'), desc: t('csp.b5Desc'), color: 'bg-orange-50 text-orange-700' },
    { icon: Home, title: t('csp.b6'), desc: t('csp.b6Desc'), color: 'bg-teal-50 text-teal-700' },
  ];

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="hero-grid border-b">
        <div className="container py-14 md:py-20 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <Badge variant="secondary" className="gap-1.5 px-3 py-1 text-xs font-semibold">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                {t('hero.badge')}
              </Badge>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.15]">
                {t('hero.title')}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                {t('hero.subtitle')}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Button size="lg" asChild className="shadow-md">
                  <Link to="/check-eligibility">
                    <Sparkles className="h-5 w-5" />
                    {t('hero.ctaPrimary')}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link to="/schemes">{t('hero.ctaSecondary')}</Link>
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
                {[
                  { icon: CheckCircle2, label: t('hero.trust1') },
                  { icon: Languages, label: t('hero.trust2') },
                  { icon: Mic, label: t('hero.trust3') },
                  { icon: Sparkles, label: t('hero.trust4') },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center gap-2 rounded-lg border bg-white/80 px-3 py-2 text-xs font-medium text-slate-700 shadow-sm"
                  >
                    <item.icon className="h-4 w-4 shrink-0 text-primary" />
                    <span className="leading-tight">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right visual preview card */}
            <div className="lg:col-span-5">
              <Card className="overflow-hidden border-primary/15 shadow-xl bg-white/95">
                <div className="bg-primary px-5 py-4 text-white">
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-wider text-white/80 font-semibold">
                      Sample AI Eligibility Match
                    </span>
                    <Badge className="bg-white/20 text-white border-0">Gemini + Rules</Badge>
                  </div>
                  <p className="mt-1 text-lg font-bold">Vedullanarava Household Preview</p>
                </div>
                <CardContent className="p-5 space-y-3">
                  {[
                    { name: 'PM-KISAN Samman Nidhi', tag: 'Central • Farmer', score: '94%' },
                    { name: 'AP Annadata Sukhibhava', tag: 'State (AP) • Farmer', score: '91%' },
                    { name: 'AP Jnanabhumi Scholarship', tag: 'State (AP) • Student', score: '88%' },
                    { name: 'Ayushman Bharat PM-JAY', tag: 'Central • Health', score: '84%' },
                  ].map((row) => (
                    <div
                      key={row.name}
                      className="flex items-center justify-between gap-3 rounded-xl border bg-slate-50/70 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{row.name}</p>
                        <p className="text-xs text-muted-foreground">{row.tag}</p>
                      </div>
                      <Badge variant="success" className="shrink-0 font-bold">
                        {row.score}
                      </Badge>
                    </div>
                  ))}
                  <p className="text-[11px] text-muted-foreground pt-1">
                    Illustrative preview. Run the wizard with your real profile to generate a
                    personalized document checklist.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="container py-16">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{t('how.title')}</h2>
          <p className="text-muted-foreground">{t('how.subtitle')}</p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {steps.map((step) => (
            <Card key={step.num} className="relative overflow-hidden border-border/80">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary">
                    <step.icon className="h-5 w-5" />
                  </div>
                  <span className="text-3xl font-extrabold text-slate-100 select-none">
                    {step.num}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-semibold">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Featured Schemes */}
      <section className="border-y bg-slate-50/70">
        <div className="container py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {t('featured.title')}
              </h2>
              <p className="text-muted-foreground">{t('featured.subtitle')}</p>
            </div>
            <Button variant="outline" asChild>
              <Link to="/schemes">
                {t('featured.viewAll')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="p-6 space-y-4">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-6 w-4/5" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-9 w-full" />
                </Card>
              ))}
            </div>
          ) : error ? (
            <Alert variant="warning">
              <ShieldAlert className="h-4 w-4" />
              <AlertTitle>Unable to load featured schemes</AlertTitle>
              <AlertDescription>
                {error}. Make sure the Express backend and MongoDB are running, and run{' '}
                <code>npm run seed</code> inside <code>server/</code>.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((scheme) => (
                <SchemeCard key={scheme._id} scheme={scheme} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Community Service Project Section */}
      <section className="container py-16">
        <div className="max-w-3xl space-y-3 mb-10">
          <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
            {t('csp.badge')}
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{t('csp.title')}</h2>
          <p className="text-muted-foreground leading-relaxed">{t('csp.subtitle')}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {beneficiaries.map((b) => (
            <Card key={b.title} className="border-border/80">
              <CardContent className="p-5 flex items-start gap-3.5">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${b.color}`}>
                  <b.icon className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold">{b.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{b.desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-12 rounded-2xl bg-primary px-6 py-8 sm:px-10 sm:py-10 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h3 className="text-2xl font-bold">Ready to discover schemes tailored to your family?</h3>
            <p className="text-white/85 text-sm leading-relaxed">
              Use voice input in Telugu, Hindi, Tamil, or English — no account needed to run an
              instant assessment.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Button size="lg" variant="accent" asChild>
              <Link to="/check-eligibility">
                {t('hero.ctaPrimary')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              asChild
            >
              <Link to="/assistant">
                <Mic className="h-4 w-4" />
                {t('nav.assistant')}
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
