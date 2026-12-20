import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '@/lib/i18n';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function LanguageSwitcher({ className = '' }) {
  const { i18n } = useTranslation();
  const { user } = useAuth();

  const handleChange = async (code) => {
    i18n.changeLanguage(code);
    try {
      localStorage.setItem('eligify_lang', code);
    } catch {
      // ignore storage errors
    }
    if (user) {
      api.updateMe({ preferredLanguage: code }).catch(() => {});
    }
  };

  return (
    <Select value={i18n.language?.slice(0, 2) || 'en'} onValueChange={handleChange}>
      <SelectTrigger
        aria-label="Select language"
        className={`h-9 w-[112px] rounded-full border-border/80 bg-background/90 text-xs font-medium ${className}`}
      >
        <div className="flex items-center gap-1.5 truncate">
          <Globe className="h-3.5 w-3.5 shrink-0 text-primary" />
          <SelectValue />
        </div>
      </SelectTrigger>
      <SelectContent align="end">
        {SUPPORTED_LANGUAGES.map((lang) => (
          <SelectItem key={lang.code} value={lang.code}>
            {lang.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
