import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Sparkles, MapPin, ShieldAlert } from 'lucide-react';

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="border-t bg-slate-50/80">
      <div className="container py-10">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="text-base font-bold">{t('brand')}</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t('footer.cspNote')}
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
              <MapPin className="h-3.5 w-3.5" />
              Vedullanarava, Duvvada, Visakhapatnam (AP)
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold">Platform</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/check-eligibility" className="hover:text-primary transition-colors">
                  {t('nav.check')}
                </Link>
              </li>
              <li>
                <Link to="/schemes" className="hover:text-primary transition-colors">
                  {t('nav.schemes')}
                </Link>
              </li>
              <li>
                <Link to="/assistant" className="hover:text-primary transition-colors">
                  {t('nav.assistant')}
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-primary transition-colors">
                  {t('nav.dashboard')}
                </Link>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              {t('disclaimer.title')}
            </div>
            <p className="text-xs text-amber-900/85 leading-relaxed">
              {t('disclaimer.body')}
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-2 border-t pt-5 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} {t('footer.rights')}</span>
          <span>Languages: English • తెలుగు • हिन्दी • தமிழ்</span>
        </div>
      </div>
    </footer>
  );
}
