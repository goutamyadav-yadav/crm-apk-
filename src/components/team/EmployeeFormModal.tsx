import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PhoneField } from '../register/PhoneField';
import { FilterSelect } from '../ui/FilterSelect';
import { PasswordField } from '../ui/PasswordField';
import { TextField } from '../ui/TextField';
import type { CompanyRole } from '../../lib/team-types';
import {
  MAX_FULL_NAME_LENGTH,
  normalizeFullNameInput,
  type PhoneFieldValue,
} from '../../lib/form-validation';
import type { UserRole } from '../../lib/types';
import { colors } from '../../theme/colors';

export type EmployeeCreateForm = {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  companyRoleId: string;
  designation: string;
  mobile: PhoneFieldValue;
  department: string;
};

export type EmployeeEditForm = {
  fullName: string;
  designation: string;
  mobile: PhoneFieldValue;
  department: string;
  role: UserRole;
  companyRoleId: string;
  newPassword: string;
  status: 'ACTIVE' | 'INACTIVE';
};

const ACCOUNT_OPTIONS = [
  { value: 'SALES_EXECUTIVE', label: 'Staff' },
  { value: 'ADMIN', label: 'Company admin' },
];

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
];

type Props =
  | {
      mode: 'create';
      visible: boolean;
      form: EmployeeCreateForm;
      fieldErrors: Record<string, string>;
      bannerError: string | null;
      companyRoles: CompanyRole[];
      busy: boolean;
      onChange: (patch: Partial<EmployeeCreateForm>) => void;
      onClearError: (key: string) => void;
      onSubmit: () => void;
      onClose: () => void;
    }
  | {
      mode: 'edit';
      visible: boolean;
      email: string;
      form: EmployeeEditForm;
      fieldErrors: Record<string, string>;
      bannerError: string | null;
      companyRoles: CompanyRole[];
      onChange: (patch: Partial<EmployeeEditForm>) => void;
      onClearError: (key: string) => void;
      onSubmit: () => void;
      onClose: () => void;
    };

export function EmployeeFormModal(props: Props) {
  if (!props.visible) return null;

  const roleOptions = props.companyRoles.map((r) => ({
    value: r._id,
    label: r.name,
  }));

  return (
    <Modal visible transparent animationType="slide">
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={props.onClose} />
        <View style={styles.sheet}>
          <Text style={styles.title}>
            {props.mode === 'create' ? 'New employee' : 'Edit employee'}
          </Text>
          {props.mode === 'edit' ? (
            <Text style={styles.sub}>{props.email}</Text>
          ) : null}
          {props.bannerError ? (
            <Text style={styles.bannerErr}>{props.bannerError}</Text>
          ) : null}

          <ScrollView
            style={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {props.mode === 'create' ? (
              <>
                <TextField
                  label="Full name"
                  value={props.form.fullName}
                  onChangeText={(v) => {
                    props.onChange({ fullName: normalizeFullNameInput(v) });
                    props.onClearError('fullName');
                  }}
                  maxLength={MAX_FULL_NAME_LENGTH}
                  error={props.fieldErrors.fullName}
                />
                <TextField
                  label="Email"
                  value={props.form.email}
                  onChangeText={(v) => {
                    props.onChange({ email: v });
                    props.onClearError('email');
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  error={props.fieldErrors.email}
                />
                <PasswordField
                  label="Password"
                  required
                  value={props.form.password}
                  onChangeText={(v) => {
                    props.onChange({ password: v });
                    props.onClearError('password');
                  }}
                  placeholder="Min 6 characters"
                  error={props.fieldErrors.password}
                />
              </>
            ) : (
              <TextField
                label="Full name"
                value={props.form.fullName}
                onChangeText={(v) => {
                  props.onChange({ fullName: normalizeFullNameInput(v) });
                  props.onClearError('fullName');
                }}
                maxLength={MAX_FULL_NAME_LENGTH}
                error={props.fieldErrors.fullName}
              />
            )}

            <FilterSelect
              label="Account type"
              value={props.form.role === 'ADMIN' ? 'ADMIN' : 'SALES_EXECUTIVE'}
              options={ACCOUNT_OPTIONS}
              allLabel="Select type"
              onChange={(v) => {
                if (!v) return;
                props.onChange({
                  role: v as UserRole,
                  companyRoleId: v === 'ADMIN' ? '' : props.form.companyRoleId,
                });
              }}
              fullWidth
            />

            {props.form.role !== 'ADMIN' ? (
              <FilterSelect
                label="Role"
                value={props.form.companyRoleId}
                options={roleOptions}
                allLabel="Select role…"
                onChange={(v) => props.onChange({ companyRoleId: v })}
                fullWidth
              />
            ) : null}

            <TextField
              label="Designation"
              value={props.form.designation}
              onChangeText={(v) => props.onChange({ designation: v })}
            />
            <TextField
              label="Department"
              value={props.form.department}
              onChangeText={(v) => props.onChange({ department: v })}
            />

            <PhoneField
              label="Mobile"
              countryDial={props.form.mobile.countryDial}
              nationalNumber={props.form.mobile.nationalNumber}
              onCountryDialChange={(dial) => {
                props.onChange({
                  mobile: { ...props.form.mobile, countryDial: dial },
                });
                props.onClearError('mobile');
              }}
              onNationalNumberChange={(national) => {
                props.onChange({
                  mobile: { ...props.form.mobile, nationalNumber: national },
                });
                props.onClearError('mobile');
              }}
              error={props.fieldErrors.mobile}
            />

            {props.mode === 'edit' ? (
              <>
                <PasswordField
                  label="New password (optional)"
                  value={props.form.newPassword}
                  onChangeText={(v) => {
                    props.onChange({ newPassword: v });
                    props.onClearError('newPassword');
                  }}
                  placeholder="Leave blank to keep current"
                  error={props.fieldErrors.newPassword}
                />
                <FilterSelect
                  label="Status"
                  value={props.form.status}
                  options={STATUS_OPTIONS}
                  allLabel="Active"
                  onChange={(v) => {
                    if (v === 'ACTIVE' || v === 'INACTIVE') {
                      props.onChange({ status: v });
                    }
                  }}
                  fullWidth
                />
              </>
            ) : null}
          </ScrollView>

          <View style={styles.actions}>
            <Pressable
              style={[styles.saveBtn, props.mode === 'create' && props.busy && styles.disabled]}
              onPress={props.onSubmit}
              disabled={props.mode === 'create' && props.busy}
            >
              <Text style={styles.saveText}>
                {props.mode === 'create'
                  ? props.busy
                    ? 'Saving…'
                    : 'Save'
                  : 'Save changes'}
              </Text>
            </Pressable>
            <Pressable style={styles.cancelBtn} onPress={props.onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  backdropTap: { ...StyleSheet.absoluteFillObject },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 18,
    maxHeight: '92%',
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.foreground },
  sub: { marginTop: 4, fontSize: 12, color: colors.muted },
  bannerErr: {
    marginTop: 8,
    fontSize: 12,
    color: colors.danger,
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(196,92,92,0.1)',
  },
  scroll: { marginTop: 12, maxHeight: 440 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  saveBtn: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelText: { color: colors.foreground, fontSize: 14, fontWeight: '600' },
  disabled: { opacity: 0.6 },
});
