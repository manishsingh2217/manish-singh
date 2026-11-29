import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, RefreshCw, Search } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

type ActivityFilter = 'all' | 'content' | 'access';

const entityLabels: Record<string, string> = {
  experiences: 'Experience',
  personal_info: 'Personal information',
  projects: 'Project',
  resources: 'Resource',
  skills: 'Skill',
  social_links: 'Social link',
  'administrator access': 'Administrator access',
};

const actionLabels: Record<string, string> = {
  CREATE: 'Created',
  UPDATE: 'Updated',
  DELETE: 'Deleted',
  GRANT: 'Access granted',
  REVOKE: 'Access removed',
  ROLE_CHANGE: 'Permission changed',
};

const ActivityLog = () => {
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const [search, setSearch] = useState('');
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['activity-log'],
    queryFn: async () => {
      const { data: records, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(150);
      if (error) throw error;
      return records ?? [];
    },
    refetchInterval: 15_000,
  });

  const filteredRecords = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return (data ?? []).filter((record) => {
      const isAccess = record.entity_type === 'administrator access';
      if (filter === 'content' && isAccess) return false;
      if (filter === 'access' && !isAccess) return false;
      if (!normalizedSearch) return true;
      const searchable = [
        record.actor_email,
        record.entity_label,
        record.entity_type,
        record.action,
        ...(record.changed_fields ?? []),
      ].filter(Boolean).join(' ').toLowerCase();
      return searchable.includes(normalizedSearch);
    });
  }, [data, filter, search]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base sm:text-lg font-semibold">Activity history</h2>
          <p className="mt-1 text-sm text-muted-foreground">Recent content and administrator-permission changes.</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Refresh activity history"
          title="Refresh history"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_190px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search people or changes"
            aria-label="Search activity history"
            className="pl-9"
          />
        </div>
        <Select value={filter} onValueChange={(value) => setFilter(value as ActivityFilter)}>
          <SelectTrigger aria-label="Filter activity history">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All activity</SelectItem>
            <SelectItem value="content">Content changes</SelectItem>
            <SelectItem value="access">Access changes</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading activity…
        </div>
      ) : isError ? (
        <p className="border-t border-border/50 py-8 text-center text-sm text-destructive">
          Activity history could not be loaded.
        </p>
      ) : filteredRecords.length === 0 ? (
        <p className="border-t border-border/50 py-8 text-center text-sm text-muted-foreground">
          No matching activity found.
        </p>
      ) : (
        <div className="divide-y divide-border/50">
          {filteredRecords.map((record) => {
            const isAccess = record.entity_type === 'administrator access';
            const actionLabel = actionLabels[record.action] ?? record.action;
            const entityLabel = entityLabels[record.entity_type] ?? record.entity_type;
            return (
              <article key={record.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={record.action === 'DELETE' || record.action === 'REVOKE' ? 'destructive' : isAccess ? 'default' : 'secondary'}>
                      {actionLabel}
                    </Badge>
                    <span className="text-sm font-medium">{entityLabel}</span>
                    {record.entity_label && <span className="break-all text-sm text-muted-foreground">· {record.entity_label}</span>}
                  </div>
                  {record.changed_fields?.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {record.changed_fields.slice(0, 6).map((field) => field.replaceAll('_', ' ')).join(' · ')}
                      {record.changed_fields.length > 6 ? ' · more' : ''}
                    </p>
                  )}
                </div>
                <div className="shrink-0 text-xs text-muted-foreground sm:text-right">
                  <p>{record.actor_email || 'System'}</p>
                  <time dateTime={record.created_at}>
                    {new Intl.DateTimeFormat(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }).format(new Date(record.created_at))}
                  </time>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="text-xs text-muted-foreground">Showing up to the latest 150 changes.</p>
    </section>
  );
};

export default ActivityLog;