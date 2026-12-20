import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  FileText,
  Users,
  BarChart3,
  MessageSquare,
  Archive,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { api } from '@/services/api';
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';

const EMPTY_FORM = {
  slug: '',
  title: '',
  shortDescription: '',
  description: '',
  level: 'state',
  state: 'Andhra Pradesh',
  category: 'education',
  department: '',
  benefitAmount: '',
  benefitSummary: '',
  officialUrl: 'https://',
  status: 'published',
  featured: false,
  minAge: '',
  maxAge: '',
  maxIncome: '',
  requireStudent: false,
  requireFarmer: false,
  requireSenior: false,
  requireWidow: false,
  requireDisability: false,
  requireBpl: false,
  customNotes: '',
  requiredDocumentsText: 'Aadhaar Card\nBank Passbook',
  applicationStepsText: 'Verify documents.\nApply on the official portal.',
};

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

function schemeToForm(s) {
  const r = s.eligibilityRules || {};
  return {
    slug: s.slug || '',
    title: s.title || '',
    shortDescription: s.shortDescription || '',
    description: s.description || '',
    level: s.level || 'state',
    state: s.state || 'Andhra Pradesh',
    category: s.category || 'education',
    department: s.department || '',
    benefitAmount: s.benefitAmount || '',
    benefitSummary: s.benefitSummary || '',
    officialUrl: s.officialUrl || 'https://',
    status: s.status || 'published',
    featured: Boolean(s.featured),
    minAge: r.minAge ?? '',
    maxAge: r.maxAge ?? '',
    maxIncome: r.maxIncome ?? '',
    requireStudent: Boolean(r.requireStudent),
    requireFarmer: Boolean(r.requireFarmer),
    requireSenior: Boolean(r.requireSenior),
    requireWidow: Boolean(r.requireWidow),
    requireDisability: Boolean(r.requireDisability),
    requireBpl: Boolean(r.requireBpl),
    customNotes: r.customNotes || '',
    requiredDocumentsText: (s.requiredDocuments || []).join('\n'),
    applicationStepsText: (s.applicationSteps || []).join('\n'),
  };
}

function formToPayload(f) {
  return {
    slug: f.slug.trim().toLowerCase(),
    title: f.title.trim(),
    shortDescription: f.shortDescription.trim(),
    description: f.description.trim(),
    level: f.level,
    state: f.level === 'central' ? 'All India' : f.state.trim() || 'Andhra Pradesh',
    category: f.category,
    department: f.department.trim(),
    benefitAmount: f.benefitAmount.trim(),
    benefitSummary: f.benefitSummary.trim(),
    officialUrl: f.officialUrl.trim(),
    status: f.status,
    featured: Boolean(f.featured),
    eligibilityRules: {
      minAge: f.minAge === '' ? null : Number(f.minAge),
      maxAge: f.maxAge === '' ? null : Number(f.maxAge),
      maxIncome: f.maxIncome === '' ? null : Number(f.maxIncome),
      requireStudent: f.requireStudent,
      requireFarmer: f.requireFarmer,
      requireSenior: f.requireSenior,
      requireWidow: f.requireWidow,
      requireDisability: f.requireDisability,
      requireBpl: f.requireBpl,
      customNotes: f.customNotes.trim(),
    },
    requiredDocuments: f.requiredDocumentsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
    applicationSteps: f.applicationStepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
  };
}

export function AdminDashboardPage() {
  const [metrics, setMetrics] = useState(null);
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [metricsRes, schemesRes] = await Promise.all([
        api.getAdminMetrics(),
        api.getSchemes({ status: 'all', limit: 100 }),
      ]);
      setMetrics(metricsRes);
      setSchemes(schemesRes.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (scheme) => {
    setEditingId(scheme._id);
    setForm(schemeToForm(scheme));
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = formToPayload(form);
      if (editingId) {
        await api.updateScheme(editingId, payload);
        toast.success('Scheme updated.');
      } else {
        await api.createScheme(payload);
        toast.success('Scheme created.');
      }
      setDialogOpen(false);
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (scheme, status) => {
    try {
      await api.updateSchemeStatus(scheme._id, status);
      toast.success(`Scheme status changed to ${status}.`);
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (scheme) => {
    if (!window.confirm(`Delete "${scheme.title}" permanently?`)) return;
    try {
      await api.deleteScheme(scheme._id);
      toast.success('Scheme deleted.');
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="container py-20 flex flex-col items-center gap-3 text-muted-foreground">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
        <p className="text-sm">Loading admin analytics & schemes...</p>
      </div>
    );
  }

  const totals = metrics?.totals || {};

  return (
    <div className="container py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Admin Console</h1>
          <p className="text-sm text-muted-foreground">
            Manage welfare schemes and review anonymized CSP community impact metrics.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add New Scheme
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Published Schemes', value: totals.publishedSchemes ?? 0, sub: `${totals.draftSchemes ?? 0} draft / ${totals.archivedSchemes ?? 0} archived`, icon: FileText },
          { label: 'Total Assessments', value: totals.totalAssessments ?? 0, sub: 'Anonymized citizen checks', icon: BarChart3 },
          { label: 'Registered Users', value: totals.totalUsers ?? 0, sub: `${totals.totalTrackedApps ?? 0} tracked applications`, icon: Users },
          { label: 'Assistant Queries', value: totals.totalChatQueries ?? 0, sub: `${totals.voiceChatQueries ?? 0} voice-assisted`, icon: MessageSquare },
        ].map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{kpi.label}</p>
                <p className="text-2xl font-bold mt-1">{kpi.value}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{kpi.sub}</p>
              </div>
              <div className="h-9 w-9 rounded-lg bg-secondary text-primary flex items-center justify-center shrink-0">
                <kpi.icon className="h-4 w-4" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="schemes">
        <TabsList>
          <TabsTrigger value="schemes">Manage Schemes ({schemes.length})</TabsTrigger>
          <TabsTrigger value="analytics">Aggregate Analytics</TabsTrigger>
        </TabsList>

        {/* Schemes CRUD */}
        <TabsContent value="schemes">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/60 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Scheme</th>
                    <th className="px-4 py-3 font-semibold">Level / State</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {schemes.map((s) => (
                    <tr key={s._id} className="hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{s.title}</p>
                        <p className="text-xs text-muted-foreground">{s.slug}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant={s.level === 'central' ? 'info' : 'secondary'}>
                          {s.level === 'central' ? 'Central' : s.state}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 capitalize whitespace-nowrap">{s.category}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge
                          variant={
                            s.status === 'published'
                              ? 'success'
                              : s.status === 'draft'
                                ? 'warning'
                                : 'outline'
                          }
                          className="capitalize"
                        >
                          {s.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(s)} title="Edit">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {s.status !== 'published' ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleToggleStatus(s, 'published')}
                              title="Publish"
                            >
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleToggleStatus(s, 'archived')}
                              title="Archive"
                            >
                              <Archive className="h-4 w-4 text-amber-600" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(s)}
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Assessments by Language</CardTitle>
                <CardDescription>Aggregate language preference distribution</CardDescription>
              </CardHeader>
              <CardContent className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics?.charts?.byLanguage || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="language" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0F766E" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Top Matched Schemes</CardTitle>
                <CardDescription>Most frequently recommended schemes</CardDescription>
              </CardHeader>
              <CardContent className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics?.charts?.topMatchedSchemes || []} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="title" width={140} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="matches" fill="#D97706" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle className="text-base">Recent Anonymized Assessments</CardTitle>
              <CardDescription>
                No citizen names, emails, or personal identifiers are displayed.
              </CardDescription>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/60 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Habitation</th>
                    <th className="px-4 py-3">Occupation</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Lang</th>
                    <th className="px-4 py-3">Engine</th>
                    <th className="px-4 py-3 text-right">Matches</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(metrics?.recentAssessments || []).length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                        No assessments recorded yet.
                      </td>
                    </tr>
                  ) : (
                    metrics.recentAssessments.map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-2.5 whitespace-nowrap">{formatDate(a.createdAt)}</td>
                        <td className="px-4 py-2.5">{a.habitation}</td>
                        <td className="px-4 py-2.5 capitalize">{a.occupation.replace('_', ' ')}</td>
                        <td className="px-4 py-2.5">{a.category}</td>
                        <td className="px-4 py-2.5 uppercase">{a.language}</td>
                        <td className="px-4 py-2.5">
                          <Badge variant={a.aiProvider === 'gemini' ? 'default' : 'outline'}>
                            {a.aiProvider}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold">{a.matchCount}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create / Edit Scheme Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Welfare Scheme' : 'Create Welfare Scheme'}</DialogTitle>
            <DialogDescription>
              Configure metadata, eligibility rules, required documents, and application steps.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Title *</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Slug * (lowercase-hyphens)</Label>
                <Input
                  value={form.slug}
                  onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                  placeholder="ap-example-scheme"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Level</Label>
                <Select
                  value={form.level}
                  onValueChange={(v) =>
                    setForm((p) => ({
                      ...p,
                      level: v,
                      state: v === 'central' ? 'All India' : 'Andhra Pradesh',
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="central">Central</SelectItem>
                    <SelectItem value="state">State</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select
                  value={form.category}
                  onValueChange={(v) => setForm((p) => ({ ...p, category: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c} className="capitalize">
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Benefit Amount</Label>
                <Input
                  value={form.benefitAmount}
                  onChange={(e) => setForm((p) => ({ ...p, benefitAmount: e.target.value }))}
                  placeholder="₹6,000 / year"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Official Portal URL *</Label>
                <Input
                  type="url"
                  value={form.officialUrl}
                  onChange={(e) => setForm((p) => ({ ...p, officialUrl: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Short Description *</Label>
                <Input
                  value={form.shortDescription}
                  onChange={(e) => setForm((p) => ({ ...p, shortDescription: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Benefit Summary *</Label>
                <Input
                  value={form.benefitSummary}
                  onChange={(e) => setForm((p) => ({ ...p, benefitSummary: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Full Description *</Label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Min Age</Label>
                <Input
                  type="number"
                  value={form.minAge}
                  onChange={(e) => setForm((p) => ({ ...p, minAge: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Max Income (Annual INR)</Label>
                <Input
                  type="number"
                  value={form.maxIncome}
                  onChange={(e) => setForm((p) => ({ ...p, maxIncome: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={form.status}
                  onValueChange={(v) => setForm((p) => ({ ...p, status: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between rounded-lg border px-3 py-2 self-end">
                <Label htmlFor="feat-switch">Featured on Home</Label>
                <Switch
                  id="feat-switch"
                  checked={form.featured}
                  onCheckedChange={(c) => setForm((p) => ({ ...p, featured: c }))}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 rounded-xl border p-3 bg-muted/30">
              {[
                ['requireStudent', 'Student'],
                ['requireFarmer', 'Farmer'],
                ['requireSenior', 'Senior'],
                ['requireWidow', 'Widow'],
                ['requireDisability', 'Disability'],
                ['requireBpl', 'BPL/Rice Card'],
              ].map(([key, label]) => (
                <label key={key} className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <Switch
                    checked={Boolean(form[key])}
                    onCheckedChange={(c) => setForm((p) => ({ ...p, [key]: c }))}
                  />
                  {label}
                </label>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Required Documents (one per line)</Label>
                <Textarea
                  value={form.requiredDocumentsText}
                  onChange={(e) => setForm((p) => ({ ...p, requiredDocumentsText: e.target.value }))}
                  rows={4}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Application Steps (one per line)</Label>
                <Textarea
                  value={form.applicationStepsText}
                  onChange={(e) => setForm((p) => ({ ...p, applicationStepsText: e.target.value }))}
                  rows={4}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingId ? 'Update Scheme' : 'Create Scheme'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
