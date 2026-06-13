import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AdminPermissionsPanel } from '../../components/team/AdminPermissionsPanel';
import { DeleteEmployeeModal } from '../../components/team/DeleteEmployeeModal';
import { EmployeeCard } from '../../components/team/EmployeeCard';
import {
  EmployeeFormModal,
  type EmployeeCreateForm,
  type EmployeeEditForm,
} from '../../components/team/EmployeeFormModal';
import { TeamRolesPanel } from '../../components/team/TeamRolesPanel';
import { TeamTabBar, type TeamTab } from '../../components/team/TeamTabBar';
import { WorkspaceShell } from '../../components/workspace/WorkspaceShell';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_PHONE_COUNTRY } from '../../lib/phone-countries';
import {
  companyRoleIdFromEmployee,
  findLocalEmployeeDuplicate,
  mapEmployeeApiError,
} from '../../lib/team-helpers';
import type { CompanyRole, TeamEmployee, UserAvailability } from '../../lib/team-types';
import {
  normalizePhoneForStorage,
  phoneFromStored,
  validateEmployeeCreateForm,
  validateEmployeeEditForm,
  type PhoneFieldValue,
} from '../../lib/form-validation';
import type { UserRole } from '../../lib/types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

function emptyMobile(): PhoneFieldValue {
  return { countryDial: DEFAULT_PHONE_COUNTRY.dial, nationalNumber: '' };
}

async function fetchUserAvailability(body: {
  email?: string;
  mobile?: string;
  excludeUserId?: string;
}): Promise<UserAvailability | null> {
  try {
    return await apiJson<UserAvailability>('/users/check-availability', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  } catch {
    return null;
  }
}

export function TeamWorkspaceScreen() {
  const { user, hasAction, isSuperAdmin } = useAuth();

  const canManageTeam = hasAction('manageTeam');
  const canManageRoles = hasAction('manageCompanyRoles');
  const showTabs = canManageTeam || canManageRoles || isSuperAdmin;

  const [tab, setTab] = useState<TeamTab>('employees');
  const [rows, setRows] = useState<TeamEmployee[]>([]);
  const [companyRoles, setCompanyRoles] = useState<CompanyRole[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState<EmployeeCreateForm>({
    fullName: '',
    email: '',
    password: '',
    role: 'SALES_EXECUTIVE',
    companyRoleId: '',
    designation: '',
    mobile: emptyMobile(),
    department: '',
  });
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});
  const [createBanner, setCreateBanner] = useState<string | null>(null);
  const [createBusy, setCreateBusy] = useState(false);

  const [editing, setEditing] = useState<TeamEmployee | null>(null);
  const [editForm, setEditForm] = useState<EmployeeEditForm>({
    fullName: '',
    designation: '',
    mobile: emptyMobile(),
    department: '',
    role: 'SALES_EXECUTIVE',
    companyRoleId: '',
    newPassword: '',
    status: 'ACTIVE',
  });
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [editBanner, setEditBanner] = useState<string | null>(null);

  const [deleting, setDeleting] = useState<TeamEmployee | null>(null);

  const tabs = useMemo(() => {
    const list: { key: TeamTab; label: string }[] = [
      { key: 'employees', label: 'Employees' },
    ];
    if (canManageRoles) list.push({ key: 'roles', label: 'Roles' });
    if (isSuperAdmin) list.push({ key: 'admin-access', label: 'Admin access' });
    return list;
  }, [canManageRoles, isSuperAdmin]);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const r = await apiJson<TeamEmployee[]>('/users');
      setRows(r);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to load team');
    }
  }, []);

  const loadRoles = useCallback(async () => {
    if (!canManageRoles) return;
    try {
      const r = await apiJson<CompanyRole[]>('/company-roles');
      setCompanyRoles(r);
    } catch {
      /* ignore */
    }
  }, [canManageRoles]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void Promise.all([load(), loadRoles()]).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [load, loadRoles]);

  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(null), 3500);
    return () => clearTimeout(t);
  }, [success]);

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([load(), loadRoles()]);
    setRefreshing(false);
  }

  function openCreate() {
    setCreateForm((f) => ({
      ...f,
      companyRoleId: companyRoles[0]?._id ?? '',
    }));
    setCreateBanner(null);
    setCreateErrors({});
    setShowCreate(true);
  }

  function openEdit(emp: TeamEmployee) {
    setEditing(emp);
    setEditForm({
      fullName: emp.fullName ?? '',
      designation: emp.designation ?? '',
      mobile: emp.mobile ? phoneFromStored(emp.mobile) : emptyMobile(),
      department: emp.department ?? '',
      role: emp.role === 'ADMIN' ? 'ADMIN' : 'SALES_EXECUTIVE',
      companyRoleId: companyRoleIdFromEmployee(emp),
      newPassword: '',
      status: emp.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    });
    setEditBanner(null);
    setEditErrors({});
  }

  async function submitCreate() {
    setCreateBanner(null);
    const errors = validateEmployeeCreateForm({
      fullName: createForm.fullName,
      email: createForm.email,
      password: createForm.password,
      phone: createForm.mobile.nationalNumber.replace(/\D/g, '')
        ? createForm.mobile
        : undefined,
    });
    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      setCreateBanner('Please fix the highlighted fields.');
      return;
    }
    if (
      createForm.role !== 'ADMIN' &&
      !createForm.companyRoleId
    ) {
      setCreateBanner('Please select a role for this employee.');
      return;
    }

    const mobileStored = createForm.mobile.nationalNumber.replace(/\D/g, '')
      ? normalizePhoneForStorage(createForm.mobile)
      : undefined;

    const localDup = findLocalEmployeeDuplicate(
      rows,
      createForm.email,
      mobileStored,
    );
    if (localDup) {
      setCreateErrors(localDup.fieldErrors);
      setCreateBanner(localDup.banner);
      return;
    }

    setCreateBusy(true);
    try {
      const availability = await fetchUserAvailability({
        email: createForm.email.trim(),
        mobile: mobileStored,
      });
      if (availability && !availability.available) {
        const fieldErrors: Record<string, string> = {};
        const parts: string[] = [];
        if (availability.emailTaken && availability.emailMessage) {
          fieldErrors.email = availability.emailMessage;
          parts.push(availability.emailMessage);
        }
        if (availability.mobileTaken && availability.mobileMessage) {
          fieldErrors.mobile = availability.mobileMessage;
          parts.push(availability.mobileMessage);
        }
        setCreateErrors(fieldErrors);
        setCreateBanner(
          parts.join(' ') || 'Email or mobile number is already in use.',
        );
        return;
      }

      await apiJson('/users', {
        method: 'POST',
        body: JSON.stringify({
          fullName: createForm.fullName.trim().replace(/\s+/g, ' '),
          email: createForm.email.trim(),
          password: createForm.password,
          role: createForm.role,
          companyRoleId:
            createForm.role === 'ADMIN'
              ? undefined
              : createForm.companyRoleId || undefined,
          designation: createForm.designation.trim() || undefined,
          department: createForm.department.trim() || undefined,
          mobile: mobileStored,
        }),
      });
      setShowCreate(false);
      setCreateForm({
        fullName: '',
        email: '',
        password: '',
        role: 'SALES_EXECUTIVE',
        companyRoleId: companyRoles[0]?._id ?? '',
        designation: '',
        mobile: emptyMobile(),
        department: '',
      });
      setSuccess('Employee added.');
      void load();
    } catch (e) {
      const message =
        e instanceof ApiError ? e.message : 'Create failed';
      const mapped = mapEmployeeApiError(message);
      setCreateErrors(mapped.fieldErrors);
      setCreateBanner(mapped.banner);
    } finally {
      setCreateBusy(false);
    }
  }

  async function submitEdit() {
    if (!editing) return;
    setEditBanner(null);
    const errors = validateEmployeeEditForm({
      fullName: editForm.fullName,
      phone: editForm.mobile.nationalNumber.replace(/\D/g, '')
        ? editForm.mobile
        : undefined,
      newPassword: editForm.newPassword,
    });
    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      setEditBanner('Please fix the highlighted fields.');
      return;
    }
    if (editForm.role !== 'ADMIN' && !editForm.companyRoleId) {
      setEditBanner('Please select a role for this employee.');
      return;
    }

    const mobileStored = editForm.mobile.nationalNumber.replace(/\D/g, '')
      ? normalizePhoneForStorage(editForm.mobile)
      : undefined;

    const localDup = findLocalEmployeeDuplicate(
      rows,
      editing.email,
      mobileStored,
      editing._id,
    );
    if (localDup) {
      setEditErrors(localDup.fieldErrors);
      setEditBanner(localDup.banner);
      return;
    }

    try {
      if (mobileStored) {
        const availability = await fetchUserAvailability({
          mobile: mobileStored,
          excludeUserId: editing._id,
        });
        if (availability?.mobileTaken && availability.mobileMessage) {
          setEditErrors({ mobile: availability.mobileMessage });
          setEditBanner(availability.mobileMessage);
          return;
        }
      }

      await apiJson(`/users/${editing._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: editForm.fullName.trim().replace(/\s+/g, ' '),
          designation: editForm.designation || undefined,
          mobile: mobileStored,
          department: editForm.department || undefined,
          role: editForm.role,
          companyRoleId:
            editForm.role === 'ADMIN' ? null : editForm.companyRoleId,
          status: editForm.status,
          ...(editForm.newPassword.trim()
            ? { password: editForm.newPassword.trim() }
            : {}),
        }),
      });
      setEditing(null);
      setSuccess(`${editForm.fullName} updated.`);
      void load();
    } catch (e) {
      const message =
        e instanceof ApiError ? e.message : 'Update failed';
      const mapped = mapEmployeeApiError(message);
      setEditErrors(mapped.fieldErrors);
      setEditBanner(mapped.banner);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setErr(null);
    try {
      await apiJson(`/users/${deleting._id}`, { method: 'DELETE' });
      const name = deleting.fullName;
      setDeleting(null);
      setSuccess(`${name} removed from the team.`);
      void load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Delete failed');
    }
  }

  return (
    <WorkspaceShell screen="Team">
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          tab === 'employees' ? (
            <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
          ) : undefined
        }
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.pageTitle}>Team</Text>
            <Text style={styles.pageSub}>
              Manage employees, roles, and departments.
            </Text>
          </View>
          {canManageTeam && tab === 'employees' ? (
            <Pressable style={styles.primaryBtn} onPress={openCreate}>
              <Text style={styles.primaryBtnText}>Add employee</Text>
            </Pressable>
          ) : null}
        </View>

        {showTabs && tabs.length > 1 ? (
          <TeamTabBar tabs={tabs} active={tab} onChange={setTab} />
        ) : null}

        {err ? <Text style={styles.err}>{err}</Text> : null}
        {success ? <Text style={styles.ok}>{success}</Text> : null}

        {tab === 'roles' && canManageRoles ? (
          <TeamRolesPanel onRolesChange={() => void loadRoles()} />
        ) : tab === 'admin-access' && isSuperAdmin ? (
          <AdminPermissionsPanel />
        ) : (
          <View style={styles.listCard}>
            {loading && rows.length === 0 ? (
              <ActivityIndicator color={colors.accent} style={styles.loader} />
            ) : null}
            {!loading && rows.length === 0 ? (
              <Text style={styles.empty}>No employees yet.</Text>
            ) : null}
            {rows.map((r) => (
              <EmployeeCard
                key={r._id}
                employee={r}
                isSelf={r._id === user?.id}
                canManage={canManageTeam}
                onEdit={() => openEdit(r)}
                onDelete={() => setDeleting(r)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <EmployeeFormModal
        mode="create"
        visible={showCreate}
        form={createForm}
        fieldErrors={createErrors}
        bannerError={createBanner}
        companyRoles={companyRoles}
        busy={createBusy}
        onChange={(patch) => setCreateForm((f) => ({ ...f, ...patch }))}
        onClearError={(key) =>
          setCreateErrors((prev) => {
            const next = { ...prev };
            delete next[key];
            return next;
          })
        }
        onSubmit={() => void submitCreate()}
        onClose={() => {
          setShowCreate(false);
          setCreateBanner(null);
          setCreateErrors({});
        }}
      />

      <EmployeeFormModal
        mode="edit"
        visible={!!editing}
        email={editing?.email ?? ''}
        form={editForm}
        fieldErrors={editErrors}
        bannerError={editBanner}
        companyRoles={companyRoles}
        onChange={(patch) => setEditForm((f) => ({ ...f, ...patch }))}
        onClearError={(key) =>
          setEditErrors((prev) => {
            const next = { ...prev };
            delete next[key];
            return next;
          })
        }
        onSubmit={() => void submitEdit()}
        onClose={() => {
          setEditing(null);
          setEditBanner(null);
          setEditErrors({});
        }}
      />

      <DeleteEmployeeModal
        visible={!!deleting}
        employee={deleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => setDeleting(null)}
      />
    </WorkspaceShell>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 28 },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 8,
  },
  headerText: { flex: 1, minWidth: 200 },
  pageTitle: { fontSize: 22, fontWeight: '700', color: colors.foreground },
  pageSub: { marginTop: 4, fontSize: 13, color: colors.muted },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  primaryBtnText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  err: {
    fontSize: 13,
    color: colors.danger,
    marginBottom: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(196,92,92,0.08)',
  },
  ok: {
    fontSize: 13,
    color: '#047857',
    marginBottom: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#ecfdf5',
  },
  listCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    minHeight: 80,
  },
  loader: { marginVertical: 24 },
  empty: {
    padding: 24,
    textAlign: 'center',
    fontSize: 13,
    color: colors.muted,
  },
});
