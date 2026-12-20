import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  History,
  ClipboardList,
  Download,
  ExternalLink,
  Trash2,
  Sparkles,
  Loader2,
  Plus,
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { SchemeCard } from '@/components/schemes/SchemeCard';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import { downloadAssessmentReport, formatDate } from '@/lib/utils';
import { toast } from 'sonner';

const TRACKER_STATUSES = [
  { value: 'saved', label: 'Saved', variant: 'outline' },
  { value: 'preparing_docs', label: 'Preparing Docs', variant: 'warning' },
  { value: 'applied', label: 'Applied', variant: 'info' },
  { value: 'under_review', label: 'Under Review', variant: 'secondary' },
  { value: 'approved', label: 'Approved', variant: 'success' },
  { value: 'rejected', label: 'Rejected', variant: 'destructive' },
];

export function DashboardPage() {
  const { profile, user, refreshProfile } = useAuth();
  const [savedSchemes, setSavedSchemes] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [trackerItems, setTrackerItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingTracker, setEditingTracker] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [savedRes, assessRes, trackRes] = await Promise.all([
        api.getSavedSchemes(),
        api.getMyAssessments(),
        api.getTracker(),
      ]);
      setSavedSchemes(savedRes.items || []);
      setAssessments(assessRes.items || []);
      setTrackerItems(trackRes.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSavedChange = async (schemeId, nowSaved) => {
    if (!nowSaved) {
      setSavedSchemes((prev) => prev.filter((s) => s._id !== schemeId));
    }
    await refreshProfile();
  };

  const handleTrackerStatus = async (item, newStatus) => {
    try {
      const updated = await api.updateTracker(item._id, { status: newStatus });
      setTrackerItems((prev) => prev.map((t) => (t._id === item._id ? updated : t)));
      toast.success('Application status updated.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveTrackerDetails = async (e) => {
    e.preventDefault();
    if (!editingTracker) return;
    try {
      const updated = await api.updateTracker(editingTracker._id, {
        status: editingTracker.status,
        referenceNumber: editingTracker.referenceNumber || '',
        notes: editingTracker.notes || '',
      });
      setTrackerItems((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
      setEditingTracker(null);
      toast.success('Tracker details saved.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteTracker = async (id) => {
    try {
      await api.deleteTracker(id);
      setTrackerItems((prev) => prev.filter((t) => t._id !== id));
      toast.success('Removed from tracker.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="container py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome, {profile?.displayName || user?.displayName || 'Citizen'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {profile?.habitation || 'Vedullanarava'} • {user?.email}
          </p>
        </div>
        <Button asChild>
          <Link to="/check-eligibility">
            <Sparkles className="h-4 w-4" />
            New Eligibility Check
          </Link>
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium">Saved Schemes</p>
              <p className="text-2xl font-bold mt-1">{savedSchemes.length}</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-secondary text-primary flex items-center justify-center">
              <Bookmark className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium">Past Assessments</p>
              <p className="text-2xl font-bold mt-1">{assessments.length}</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <History className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium">Tracked Applications</p>
              <p className="text-2xl font-bold mt-1">{trackerItems.length}</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <ClipboardList className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <div className="py-16 flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <p className="text-sm">Loading your dashboard...</p>
        </div>
      ) : (
        <Tabs defaultValue="tracker">
          <TabsList>
            <TabsTrigger value="tracker">Application Tracker ({trackerItems.length})</TabsTrigger>
            <TabsTrigger value="saved">Saved Schemes ({savedSchemes.length})</TabsTrigger>
            <TabsTrigger value="history">Assessments ({assessments.length})</TabsTrigger>
          </TabsList>

          {/* Tracker Tab */}
          <TabsContent value="tracker" className="space-y-4">
            {trackerItems.length === 0 ? (
              <Card className="p-10 text-center space-y-3">
                <p className="text-muted-foreground text-sm">
                  You are not tracking any applications yet. Open any scheme and click “Track
                  Application”.
                </p>
                <Button variant="outline" asChild>
                  <Link to="/schemes">
                    <Plus className="h-4 w-4" />
                    Browse Schemes
                  </Link>
                </Button>
              </Card>
            ) : (
              trackerItems.map((item) => {
                const statusInfo =
                  TRACKER_STATUSES.find((s) => s.value === item.status) || TRACKER_STATUSES[0];
                const isEditing = editingTracker?._id === item._id;

                return (
                  <Card key={item._id}>
                    <CardHeader className="pb-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                            {item.referenceNumber && (
                              <span className="text-xs text-muted-foreground">
                                Ref: <strong>{item.referenceNumber}</strong>
                              </span>
                            )}
                          </div>
                          <CardTitle className="text-lg">
                            {item.schemeId?.title || 'Welfare Scheme'}
                          </CardTitle>
                          <CardDescription>
                            Updated {formatDate(item.updatedAt)}
                            {item.notes ? ` • ${item.notes}` : ''}
                          </CardDescription>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Select
                            value={item.status}
                            onValueChange={(v) => handleTrackerStatus(item, v)}
                          >
                            <SelectTrigger className="w-[155px] h-9">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {TRACKER_STATUSES.map((s) => (
                                <SelectItem key={s.value} value={s.value}>
                                  {s.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setEditingTracker(isEditing ? null : { ...item })
                            }
                          >
                            {isEditing ? 'Cancel' : 'Edit Notes'}
                          </Button>
                          {item.schemeId?.officialUrl && (
                            <Button variant="ghost" size="icon" asChild>
                              <a
                                href={item.schemeId.officialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Official portal"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteTracker(item._id)}
                            aria-label="Delete tracker entry"
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>

                    {isEditing && (
                      <CardContent className="border-t pt-4">
                        <form onSubmit={handleSaveTrackerDetails} className="grid gap-3 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <Label>Application Reference Number</Label>
                            <Input
                              value={editingTracker.referenceNumber || ''}
                              onChange={(e) =>
                                setEditingTracker((p) => ({
                                  ...p,
                                  referenceNumber: e.target.value,
                                }))
                              }
                              placeholder="e.g., AP-SSP-2026-12345"
                            />
                          </div>
                          <div className="space-y-1.5 sm:col-span-2">
                            <Label>Personal Notes</Label>
                            <Textarea
                              value={editingTracker.notes || ''}
                              onChange={(e) =>
                                setEditingTracker((p) => ({ ...p, notes: e.target.value }))
                              }
                              placeholder="e.g., Submitted Aadhaar & income cert at Duvvada Sachivalayam"
                            />
                          </div>
                          <div className="sm:col-span-2 flex justify-end">
                            <Button type="submit" size="sm">
                              Save Changes
                            </Button>
                          </div>
                        </form>
                      </CardContent>
                    )}
                  </Card>
                );
              })
            )}
          </TabsContent>

          {/* Saved Schemes Tab */}
          <TabsContent value="saved">
            {savedSchemes.length === 0 ? (
              <Card className="p-10 text-center space-y-3">
                <p className="text-muted-foreground text-sm">No saved schemes yet.</p>
                <Button variant="outline" asChild>
                  <Link to="/schemes">Explore Schemes</Link>
                </Button>
              </Card>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {savedSchemes.map((s) => (
                  <SchemeCard key={s._id} scheme={s} onSavedChange={handleSavedChange} />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Assessment History Tab */}
          <TabsContent value="history" className="space-y-4">
            {assessments.length === 0 ? (
              <Card className="p-10 text-center space-y-3">
                <p className="text-muted-foreground text-sm">
                  You have not run a saved eligibility assessment yet.
                </p>
                <Button asChild>
                  <Link to="/check-eligibility">Start Eligibility Check</Link>
                </Button>
              </Card>
            ) : (
              assessments.map((a) => (
                <Card key={a._id}>
                  <CardHeader className="pb-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={a.aiProvider === 'gemini' ? 'default' : 'secondary'}>
                            {a.aiProvider === 'gemini' ? 'Gemini AI' : 'Rule Engine'}
                          </Badge>
                          <Badge variant="outline" className="uppercase">
                            {a.language}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(a.createdAt)}
                          </span>
                        </div>
                        <CardTitle className="text-base">
                          {a.matchedSchemes?.length || 0} matched scheme(s) •{' '}
                          {a.profileSnapshot?.habitation}, {a.profileSnapshot?.state}
                        </CardTitle>
                        <CardDescription className="line-clamp-2">{a.aiSummary}</CardDescription>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0"
                        onClick={() => downloadAssessmentReport(a)}
                      >
                        <Download className="h-4 w-4" />
                        Download Summary
                      </Button>
                    </div>
                  </CardHeader>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
