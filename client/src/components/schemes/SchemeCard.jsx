import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bookmark, BookmarkCheck, ArrowRight, Landmark } from 'lucide-react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getLocalizedScheme } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

const CATEGORY_LABELS = {
  agriculture: 'Agriculture',
  education: 'Education',
  women: 'Women',
  senior: 'Senior & Pension',
  health: 'Healthcare',
  housing: 'Housing',
  employment: 'Livelihood',
  disability: 'Disability',
  financial: 'Financial',
};

export function SchemeCard({ scheme, onSavedChange }) {
  const { t, i18n } = useTranslation();
  const { isSaved, toggleSaveScheme } = useAuth();
  const navigate = useNavigate();

  const lang = i18n.language?.slice(0, 2) || 'en';
  const localized = getLocalizedScheme(scheme, lang);
  const saved = isSaved(scheme._id);

  const handleToggleSave = async (e) => {
    e.preventDefault();
    try {
      const nowSaved = await toggleSaveScheme(scheme._id);
      toast.success(nowSaved ? 'Scheme saved to your dashboard.' : 'Removed from saved schemes.');
      if (onSavedChange) onSavedChange(scheme._id, nowSaved);
    } catch (err) {
      if (err.message === 'AUTH_REQUIRED') {
        toast.info('Please sign in to save welfare schemes.');
        navigate('/login');
      } else {
        toast.error(err.message);
      }
    }
  };

  return (
    <Card className="flex h-full flex-col hover:shadow-md transition-shadow border-border/80">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex flex-wrap gap-1.5">
            <Badge variant={scheme.level === 'central' ? 'info' : 'secondary'}>
              {scheme.level === 'central' ? t('schemes.central') : t('schemes.state')}
            </Badge>
            <Badge variant="outline">
              {CATEGORY_LABELS[scheme.category] || scheme.category}
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={handleToggleSave}
            aria-label={saved ? 'Remove saved scheme' : 'Save scheme'}
          >
            {saved ? (
              <BookmarkCheck className="h-4 w-4 text-primary" />
            ) : (
              <Bookmark className="h-4 w-4 text-muted-foreground" />
            )}
          </Button>
        </div>

        <CardTitle className="text-base sm:text-lg leading-snug line-clamp-2">
          {localized.title}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 space-y-3 pb-4">
        <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
          {localized.shortDescription}
        </p>

        <div className="rounded-lg bg-secondary/50 border border-primary/10 px-3 py-2 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-primary">
            <Landmark className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{scheme.benefitAmount || 'Support benefit'}</span>
          </div>
        </div>
      </CardContent>

      <CardFooter className="pt-0">
        <Button variant="outline" className="w-full justify-between group" asChild>
          <Link to={`/schemes/${scheme.slug}`}>
            <span>{t('schemes.viewDetails')}</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
