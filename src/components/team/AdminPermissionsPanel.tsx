import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PermissionCheckboxList } from './PermissionCheckboxList';
import { useAuth } from '../../context/AuthContext';
import type {
  AdminPermissionsMatrix,
  PermissionOptionsResponse,
} from '../../lib/team-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

export function AdminPermissionsPanel() {
  const { refreshPermissions } = useAuth();
  const [options, setOptions] = useState<PermissionOptionsResponse | null>(null);
  const [matrix, setMatrix] = useState<AdminPermissionsMatrix | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const [o, m] = await Promise.all([
        apiJson<PermissionOptionsResponse>('/admin-permissions/options'),
        apiJson<AdminPermissionsMatrix>('/admin-permissions'),
      ]);
      setOptions(o);
      setMatrix(m);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to load permissions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!ok) return;
    const t = setTimeout(() => setOk(null), 3500);
    return () => clearTimeout(t);
  }, [ok]);

  async function save() {
    if (!matrix) return;
    setSaving(true);
    setErr(null);
    setOk(null);
    try {
      await apiJson('/admin-permissions', {
        method: 'PATCH',
        body: JSON.stringify(matrix),
      });
      await refreshPermissions();
      setOk('Admin access updated.');
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <ActivityIndicator color={colors.accent} style={styles.loader} />;
  }

  if (!options || !matrix) {
    return <Text style={styles.err}>{err ?? 'Could not load permissions.'}</Text>;
  }

  const navOptions = options.nav.filter((n) => n.key !== 'profile');

  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Company admin access</Text>
      <Text style={styles.sub}>
        Choose which sidebar sections and capabilities users with the Company admin
        role can use. Staff roles are configured under the Roles tab.
      </Text>

      {err ? <Text style={styles.err}>{err}</Text> : null}
      {ok ? <Text style={styles.ok}>{ok}</Text> : null}

      <PermissionCheckboxList
        title="Sidebar menus for company admins"
        options={navOptions}
        selected={matrix.nav}
        onToggle={(key, enabled) => {
          setMatrix((m) => {
            if (!m) return m;
            const nav = new Set(m.nav);
            if (enabled) nav.add(key);
            else nav.delete(key);
            return { ...m, nav: Array.from(nav) };
          });
        }}
      />
      <Text style={styles.hint}>
        My profile is always available. If nothing is checked, admins only see My
        profile.
      </Text>

      <PermissionCheckboxList
        title="Capabilities for company admins"
        options={options.actions}
        selected={matrix.actions}
        onToggle={(key, enabled) => {
          setMatrix((m) => {
            if (!m) return m;
            const actions = new Set(m.actions);
            if (enabled) actions.add(key);
            else actions.delete(key);
            return { ...m, actions: Array.from(actions) };
          });
        }}
      />

      <Pressable
        style={[styles.saveBtn, saving && styles.disabled]}
        onPress={() => void save()}
        disabled={saving}
      >
        <Text style={styles.saveBtnText}>
          {saving ? 'Saving…' : 'Save admin access'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingBottom: 24, gap: 12 },
  loader: { marginVertical: 20 },
  title: { fontSize: 16, fontWeight: '700', color: colors.foreground },
  sub: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  hint: { fontSize: 11, color: colors.muted, marginTop: -4 },
  err: { fontSize: 12, color: colors.danger },
  ok: { fontSize: 12, color: '#047857' },
  saveBtn: {
    marginTop: 8,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveBtnText: { color: colors.white, fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.6 },
});
