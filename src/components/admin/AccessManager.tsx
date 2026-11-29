import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, MailPlus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { safeErrorMessage } from '@/lib/validation';
import { toast } from 'sonner';

type ManagedRole = 'admin' | 'super_admin';

interface AdminAccount {
  userId: string;
  email: string;
  role: ManagedRole;
  emailVerified: boolean;
}

interface AccessListResponse {
  accounts: AdminAccount[];
}

interface ResolveResponse {
  userId: string;
  email: string;
  invited: boolean;
  emailVerified: boolean;
}

interface AccessManagerProps {
  currentUserId: string;
}

const AccessManager = ({ currentUserId }: AccessManagerProps) => {
  const queryClient = useQueryClient();
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<ManagedRole>('admin');

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke<AccessListResponse>(
      'admin-access-manager',
      { body: { action: 'list' } },
    );

    if (error || !data) {
      toast.error(safeErrorMessage(error, 'Could not load administrator access.'));
      setLoading(false);
      return;
    }

    setAccounts(data.accounts ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  const saveRole = async (userId: string, nextRole: ManagedRole) => {
    const { data: rows, error: readError } = await supabase
      .from('user_roles')
      .select('id, role')
      .eq('user_id', userId)
      .in('role', ['admin', 'super_admin']);

    if (readError) throw readError;

    const currentRows = rows ?? [];
    const keep = currentRows.find((row) => row.role === nextRole) ?? currentRows[0];

    if (keep && keep.role !== nextRole) {
      const { error } = await supabase
        .from('user_roles')
        .update({ role: nextRole })
        .eq('id', keep.id);
      if (error) throw error;
    } else if (!keep) {
      const { error } = await supabase
        .from('user_roles')
        .insert({ user_id: userId, role: nextRole });
      if (error) throw error;
    }

    const staleRows = currentRows.filter((row) => row.id !== keep?.id);
    if (staleRows.length > 0) {
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .in('id', staleRows.map((row) => row.id));
      if (error) throw error;
    }

    return currentRows.some((row) => row.role !== nextRole) || currentRows.length === 0;
  };

  const handleAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return;

    setSaving(true);
    try {
      const { data, error } = await supabase.functions.invoke<ResolveResponse>(
        'admin-access-manager',
        { body: { action: 'resolve', email: normalizedEmail } },
      );

      if (error || !data?.userId) {
        throw error ?? new Error('Unable to verify the account.');
      }

      await saveRole(data.userId, role);
      await loadAccounts();
      await queryClient.invalidateQueries({ queryKey: ['activity-log'] });
      setEmail('');
      toast.success(
        data.invited
          ? `Invitation sent and ${role === 'super_admin' ? 'Super Admin' : 'Admin'} access added.`
          : `${role === 'super_admin' ? 'Super Admin' : 'Admin'} access saved.`,
      );
      if (!data.emailVerified) {
        toast.info('The account must verify its email before signing in.');
      }
    } catch (error) {
      toast.error(safeErrorMessage(error, 'Could not add administrator access.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (account: AdminAccount, nextRole: ManagedRole) => {
    if (account.role === nextRole) return;
    setSaving(true);
    try {
      await saveRole(account.userId, nextRole);
      await loadAccounts();
      await queryClient.invalidateQueries({ queryKey: ['activity-log'] });
      toast.success(`${account.email} now has ${nextRole === 'super_admin' ? 'Super Admin' : 'Admin'} access.`);
    } catch (error) {
      toast.error(safeErrorMessage(error, 'Could not change this administrator role.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (account: AdminAccount) => {
    if (!window.confirm(`Remove administrator access for ${account.email}?`)) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', account.userId)
        .in('role', ['admin', 'super_admin']);

      if (error) throw error;
      await loadAccounts();
      await queryClient.invalidateQueries({ queryKey: ['activity-log'] });
      toast.success('Administrator access removed.');
    } catch (error) {
      toast.error(safeErrorMessage(error, 'Could not remove administrator access.'));
    } finally {
      setSaving(false);
    }
  };

  const superAdminCount = accounts.filter((account) => account.role === 'super_admin').length;

  return (
    <div className="space-y-6">
      <section className="glass-card rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-semibold">Administrator access</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Invite verified accounts and choose their permission level.
            </p>
          </div>
        </div>

        <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_auto] sm:items-end">
          <div className="space-y-2">
            <Label htmlFor="admin-access-email">Email address</Label>
            <Input
              id="admin-access-email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              disabled={saving}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="admin-access-role">Permission</Label>
            <Select value={role} onValueChange={(value) => setRole(value as ManagedRole)} disabled={saving}>
              <SelectTrigger id="admin-access-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="super_admin">Super Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" disabled={saving} className="w-full sm:w-auto">
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <MailPlus className="mr-2 h-4 w-4" />}
            Add access
          </Button>
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-semibold">People with access</h2>
            <p className="text-sm text-muted-foreground">{accounts.length} administrator{accounts.length === 1 ? '' : 's'}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Refresh administrator access list"
            title="Refresh list"
            onClick={() => void loadAccounts()}
            disabled={loading || saving}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading access list…
          </div>
        ) : accounts.length === 0 ? (
          <p className="border-t border-border/50 py-8 text-center text-sm text-muted-foreground">
            No administrator accounts are listed.
          </p>
        ) : (
          <div className="divide-y divide-border/50">
            {accounts.map((account) => {
              const isLastSuperAdmin = account.role === 'super_admin' && superAdminCount <= 1;
              return (
                <div key={account.userId} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="break-all font-medium text-sm sm:text-base">{account.email}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge variant={account.emailVerified ? 'secondary' : 'outline'}>
                        {account.emailVerified ? 'Email verified' : 'Verification pending'}
                      </Badge>
                      {account.userId === currentUserId && <span className="text-xs text-muted-foreground">You</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <Select
                      value={account.role}
                      onValueChange={(value) => void handleRoleChange(account, value as ManagedRole)}
                      disabled={saving || isLastSuperAdmin}
                    >
                      <SelectTrigger className="w-[140px]" aria-label={`Permission for ${account.email}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="super_admin">Super Admin</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      aria-label={`Remove access for ${account.email}`}
                      title={isLastSuperAdmin ? 'At least one Super Admin must remain' : 'Remove access'}
                      onClick={() => void handleRemove(account)}
                      disabled={saving || isLastSuperAdmin}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default AccessManager;