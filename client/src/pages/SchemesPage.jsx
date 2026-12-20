import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, RotateCcw, ShieldAlert, ChevronLeft, ChevronRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SchemeCard } from '@/components/schemes/SchemeCard';
import { api } from '@/services/api';

const CATEGORIES = [
  'agriculture',
  'education',
  'women',
  'senior',
  'health',
  'housing',
  'employment',
  'disability',
  'financial',
];

export function SchemesPage() {
  const { t } = useTranslation();
  const [schemes, setSchemes] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [level, setLevel] = useState('all');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const loadSchemes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getSchemes({
        q: debouncedQuery,
        level: level === 'all' ? '' : level,
        category: category === 'all' ? '' : category,
        page,
        limit: 12,
      });
      setSchemes(res.items || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, level, category, page]);

  useEffect(() => {
    loadSchemes();
  }, [loadSchemes]);

  const resetFilters = () => {
    setQuery('');
    setDebouncedQuery('');
    setLevel('all');
    setCategory('all');
    setPage(1);
  };

  return (
    <div className="container py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t('schemes.title')}</h1>
        <p className="text-muted-foreground">{t('schemes.subtitle')}</p>
      </div>

      <Alert variant="warning">
        <ShieldAlert className="h-4 w-4" />
        <AlertTitle>{t('disclaimer.title')}</AlertTitle>
        <AlertDescription>{t('disclaimer.body')}</AlertDescription>
      </Alert>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('schemes.searchPlaceholder')}
              className="pl-9"
            />
          </div>

          <div className="md:col-span-3">
            <Select
              value={level}
              onValueChange={(v) => {
                setLevel(v);
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('schemes.allLevels')}</SelectItem>
                <SelectItem value="central">{t('schemes.central')}</SelectItem>
                <SelectItem value="state">{t('schemes.state')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-3">
            <Select
              value={category}
              onValueChange={(v) => {
                setCategory(v);
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('schemes.allCategories')}</SelectItem>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c} className="capitalize">
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-1">
            <Button
              variant="outline"
              className="w-full"
              onClick={resetFilters}
              title={t('schemes.resetFilters')}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {loading ? t('common.loading') : `${pagination.total} scheme(s) found`}
        </span>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="p-6 space-y-4">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-6 w-4/5" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-9 w-full" />
            </Card>
          ))}
        </div>
      ) : error ? (
        <Alert variant="destructive">
          <AlertTitle>Error loading schemes</AlertTitle>
          <AlertDescription className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={loadSchemes}>
              {t('common.retry')}
            </Button>
          </AlertDescription>
        </Alert>
      ) : schemes.length === 0 ? (
        <Card className="p-12 text-center space-y-3">
          <p className="text-muted-foreground">{t('schemes.empty')}</p>
          <Button variant="outline" onClick={resetFilters}>
            {t('schemes.resetFilters')}
          </Button>
        </Card>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {schemes.map((scheme) => (
              <SchemeCard key={scheme._id} scheme={scheme} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
