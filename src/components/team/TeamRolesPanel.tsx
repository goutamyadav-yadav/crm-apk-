import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PermissionCheckboxList } from './PermissionCheckboxList';
import { TextField } from '../ui/TextField';
import type { CompanyRole, PermissionOptionsResponse } from '../../lib/team-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

type RoleForm = {
  name: string;
  description: string;
  nav: string[];
  actions: string[];
};

const emptyForm = (): RoleForm => ({
  name: '',
  description: '',
  nav: ['dashboard', 'leads', 'calls', 'follow-ups', 'reports', 'support', 'profile'],
  actions: ['createLead', 'assignLead'],
});

type Props = {
  onRolesChange?: () => void;
};

export function TeamRolesPanel({ onRolesChange }: Props) {
  const [roles, setRoles] = useState<CompanyRole[]>([]);
  const [options, setOptions] = useState<PermissionOptionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editing, setEditing] = useState<CompanyRole | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<RoleForm>(emptyForm);
  const [deleting, setDeleting] = useState<CompanyRole | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const [r, o] = await Promise.all([
        apiJson<CompanyRole[]>('/company-roles'),
        apiJson<PermissionOptionsResponse>('/permissions/options'),
      ]);
      setRoles(r);
      setOptions(o);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to load roles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(null), 3500);
    return () => clearTimeout(t);
  }, [success]);

  const showForm = creating || editing;

  async function saveRole() {
    if (!form.name.trim()) {
      setErr('Role name is required.');
      return;
    }
    setSaving(true);
    setErr(null);
    try {
      if (editing) {
        await apiJson(`/company-roles/${editing._id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: form.name.trim(),
            description: form.description.trim() || undefined,
            nav: form.nav,
            actions: form.actions,
          }),
        });
        setSuccess(`Role "${form.name}" updated.`);
      } else {
        await apiJson('/company-roles', {
          method: 'POST',
          body: JSON.stringify({
            name: form.name.trim(),
            description: form.description.trim() || undefined,
            nav: form.nav,
            actions: form.actions,
          }),
        });
        setSuccess(`Role "${form.name}" created.`);
      }
      setCreating(false);
      setEditing(null);
      await load();
      onRolesChange?.();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setSaving(true);
    setErr(null);
    try {
      await apiJson(`/company-roles/${deleting._id}`, { method: 'DELETE' });
      setSuccess(`Role "${deleting.name}" deleted.`);
      setDeleting(null);
      await load();
      onRolesChange?.();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Delete failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={styles.title}>Roles & permissions</Text>
          <Text style={styles.sub}>
            Create roles and choose menus and capabilities. Assign a role when
            adding each employee.
          </Text>
        </View>
        <Pressable style={styles.primaryBtn} onPress={() => {
          setCreating(true);
          setEditing(null);
          setForm(emptyForm());
          setErr(null);
        }}>
          <Text style={styles.primaryBtnText}>New role</Text>
        </Pressable>
      </View>

      {err ? <Text style={styles.err}>{err}</Text> : null}
      {success ? <Text style={styles.ok}>{success}</Text> : null}

      {loading ? (
        <ActivityIndicator color={colors.accent} style={styles.loader} />
      ) : (
        <View style={styles.listCard}>
          {roles.length === 0 ? (
            <Text style={styles.empty}>No roles yet.</Text>
          ) : null}
          {roles.map((role) => (
            <View key={role._id} style={styles.roleRow}>
              <View style={styles.roleBody}>
                <Text style={styles.roleName}>{role.name}</Text>
                {role.description ? (
                  <Text style={styles.roleDesc}>{role.description}</Text>
                ) : null}
                {role.isSystem ? (
                  <Text style={styles.builtIn}>Built-in</Text>
                ) : null}
                <Text style={styles.roleMeta}>
                  {role.nav.length} menus · {role.actions.length} capabilities
                </Text>
              </View>
              <View style={styles.roleActions}>
                <Pressable
                  style={styles.smallBtn}
                  onPress={() => {
                    setEditing(role);
                    setCreating(false);
                    setForm({
                      name: role.name,
                      description: role.description ?? '',
                      nav: [...role.nav],
                      actions: [...role.actions],
                    });
                  }}
                >
                  <Text style={styles.smallBtnText}>Edit</Text>
                </Pressable>
                {!role.isSystem ? (
                  <Pressable
                    style={styles.smallDanger}
                    onPress={() => setDeleting(role)}
                  >
                    <Text style={styles.smallDangerText}>Delete</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      )}

      {showForm && options ? (
        <Modal visible transparent animationType="fade">
          <View style={styles.modalBackdrop}>
            <Pressable
              style={styles.backdropTap}
              onPress={() => {
                setCreating(false);
                setEditing(null);
              }}
            />
            <View style={styles.modalSheet}>
              <Text style={styles.modalTitle}>
                {editing ? `Edit: ${editing.name}` : 'New role'}
              </Text>
              <ScrollView style={styles.modalScroll} keyboardShouldPersistTaps="handled">
                <TextField
                  label="Role name"
                  value={form.name}
                  onChangeText={(v) => setForm((f) => ({ ...f, name: v }))}
                />
                <TextField
                  label="Description (optional)"
                  value={form.description}
                  onChangeText={(v) => setForm((f) => ({ ...f, description: v }))}
                  multiline
                />
                <PermissionCheckboxList
                  title="Sidebar menus"
                  options={options.nav}
                  selected={form.nav}
                  onToggle={(key, enabled) =>
                    setForm((f) => ({
                      ...f,
                      nav: enabled
                        ? [...f.nav, key]
                        : f.nav.filter((k) => k !== key),
                    }))
                  }
                />
                <PermissionCheckboxList
                  title="Capabilities"
                  options={options.actions}
                  selected={form.actions}
                  onToggle={(key, enabled) =>
                    setForm((f) => ({
                      ...f,
                      actions: enabled
                        ? [...f.actions, key]
                        : f.actions.filter((k) => k !== key),
                    }))
                  }
                />
              </ScrollView>
              <View style={styles.modalActions}>
                <Pressable
                  style={[styles.saveBtn, saving && styles.disabled]}
                  onPress={() => void saveRole()}
                  disabled={saving}
                >
                  <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Save'}</Text>
                </Pressable>
                <Pressable
                  style={styles.cancelBtn}
                  onPress={() => {
                    setCreating(false);
                    setEditing(null);
                  }}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}

      {deleting ? (
        <Modal visible transparent animationType="fade">
          <View style={styles.modalBackdrop}>
            <Pressable style={styles.backdropTap} onPress={() => setDeleting(null)} />
            <View style={styles.confirmSheet}>
              <Text style={styles.modalTitle}>Delete role?</Text>
              <Text style={styles.sub}>
                Delete <Text style={styles.bold}>{deleting.name}</Text>? Reassign
                users first.
              </Text>
              <View style={styles.modalActions}>
                <Pressable
                  style={styles.dangerBtn}
                  onPress={() => void confirmDelete()}
                  disabled={saving}
                >
                  <Text style={styles.saveBtnText}>Delete</Text>
                </Pressable>
                <Pressable style={styles.cancelBtn} onPress={() => setDeleting(null)}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  head: { gap: 10 },
  headText: {},
  title: { fontSize: 16, fontWeight: '700', color: colors.foreground },
  sub: { marginTop: 4, fontSize: 12, color: colors.muted, lineHeight: 18 },
  primaryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  primaryBtnText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  err: { fontSize: 12, color: colors.danger },
  ok: { fontSize: 12, color: '#047857' },
  loader: { marginVertical: 16 },
  listCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
  },
  empty: { padding: 20, textAlign: 'center', color: colors.muted, fontSize: 13 },
  roleRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  roleBody: { flex: 1 },
  roleName: { fontSize: 14, fontWeight: '700', color: colors.foreground },
  roleDesc: { marginTop: 2, fontSize: 11, color: colors.muted },
  builtIn: { marginTop: 4, fontSize: 10, color: colors.muted },
  roleMeta: { marginTop: 4, fontSize: 11, color: colors.muted },
  roleActions: { gap: 6, alignItems: 'flex-end' },
  smallBtn: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  smallBtnText: { fontSize: 11, fontWeight: '600', color: colors.foreground },
  smallDanger: {
    borderWidth: 1,
    borderColor: 'rgba(196,92,92,0.35)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  smallDangerText: { fontSize: 11, fontWeight: '600', color: colors.danger },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    padding: 16,
  },
  backdropTap: { ...StyleSheet.absoluteFillObject },
  modalSheet: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 16,
    maxHeight: '88%',
  },
  confirmSheet: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: colors.foreground },
  bold: { fontWeight: '700' },
  modalScroll: { marginTop: 10, maxHeight: 400 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  saveBtn: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveBtnText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  dangerBtn: {
    flex: 1,
    backgroundColor: colors.danger,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelText: { fontSize: 14, fontWeight: '600', color: colors.foreground },
  disabled: { opacity: 0.6 },
});
