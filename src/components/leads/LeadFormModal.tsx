import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PhoneField } from '../register/PhoneField';
import { FilterSelect } from '../ui/FilterSelect';
import { TextField } from '../ui/TextField';
import { LEAD_STATUSES, type AssignableUser, type LeadStatus } from '../../lib/leads-types';
import {
  MAX_FULL_NAME_LENGTH,
  normalizeFullNameInput,
  type PhoneFieldValue,
} from '../../lib/form-validation';
import { colors } from '../../theme/colors';

export type LeadFormState = {
  name: string;
  phone: PhoneFieldValue;
  email: string;
  companyName: string;
  source: string;
  status: LeadStatus;
  assignedTo: string;
};

type Props = {
  visible: boolean;
  title: string;
  form: LeadFormState;
  fieldErrors: Record<string, string>;
  assignable: AssignableUser[];
  showAssign: boolean;
  userId?: string;
  userRole?: string;
  onChange: (patch: Partial<LeadFormState>) => void;
  onClearError: (key: string) => void;
  onSubmit: () => void;
  onClose: () => void;
  submitting?: boolean;
};

export function LeadFormModal({
  visible,
  title,
  form,
  fieldErrors,
  assignable,
  showAssign,
  userId,
  userRole,
  onChange,
  onClearError,
  onSubmit,
  onClose,
  submitting = false,
}: Props) {
  const statusOptions = LEAD_STATUSES.map((s) => ({
    value: s,
    label: s.replace(/_/g, ' '),
  }));

  const assignOptions = assignable.map((u) => ({
    value: u._id,
    label: `${u.fullName}${u._id === userId ? ' (me)' : ''}`,
  }));

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <Pressable
          style={styles.backdropTap}
          onPress={submitting ? undefined : onClose}
          disabled={submitting}
        />
        <View style={styles.sheet}>
          <Text style={styles.title}>{title}</Text>
          <ScrollView
            style={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {fieldErrors._form ? (
              <Text style={styles.formErr}>{fieldErrors._form}</Text>
            ) : null}
            <TextField
              label="Name"
              value={form.name}
              onChangeText={(v) => {
                onChange({ name: normalizeFullNameInput(v) });
                onClearError('name');
              }}
              maxLength={MAX_FULL_NAME_LENGTH}
              error={fieldErrors.name}
            />
            <PhoneField
              label="Phone"
              required
              countryDial={form.phone.countryDial}
              nationalNumber={form.phone.nationalNumber}
              onCountryDialChange={(dial) => {
                onChange({ phone: { ...form.phone, countryDial: dial } });
                onClearError('phone');
              }}
              onNationalNumberChange={(national) => {
                onChange({ phone: { ...form.phone, nationalNumber: national } });
                onClearError('phone');
              }}
              error={fieldErrors.phone}
            />
            <TextField
              label="Email"
              value={form.email}
              onChangeText={(v) => {
                onChange({ email: v });
                onClearError('email');
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              error={fieldErrors.email}
            />
            <TextField
              label="Company (optional)"
              value={form.companyName}
              onChangeText={(v) => {
                onChange({ companyName: v });
                onClearError('companyName');
              }}
              error={fieldErrors.companyName}
            />
            <TextField
              label="Source"
              value={form.source}
              onChangeText={(v) => onChange({ source: v })}
            />
            <FilterSelect
              label="Status"
              value={form.status}
              options={statusOptions}
              allLabel="Select status"
              onChange={(v) => {
                if (v) onChange({ status: v });
              }}
              fullWidth
            />
            {showAssign && assignable.length > 0 ? (
              <FilterSelect
                label="Assign to"
                value={form.assignedTo}
                options={assignOptions}
                allLabel={
                  userRole === 'SALES_EXECUTIVE' || userRole === 'TEAM_LEADER'
                    ? 'Myself (default)'
                    : 'Unassigned'
                }
                onChange={(v) => onChange({ assignedTo: v })}
                fullWidth
              />
            ) : null}
          </ScrollView>
          <View style={styles.actions}>
            <Pressable
              style={[styles.saveBtn, submitting && styles.btnDisabled]}
              onPress={onSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <Text style={styles.saveText}>Save</Text>
              )}
            </Pressable>
            <Pressable
              style={[styles.cancelBtn, submitting && styles.btnDisabled]}
              onPress={onClose}
              disabled={submitting}
            >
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
    justifyContent: 'center',
    padding: 16,
  },
  backdropTap: { ...StyleSheet.absoluteFillObject },
  sheet: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 18,
    maxHeight: '88%',
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.foreground },
  scroll: { marginTop: 12, maxHeight: 420 },
  formErr: {
    fontSize: 12,
    color: colors.danger,
    marginBottom: 10,
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(196,92,92,0.08)',
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  saveBtn: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  btnDisabled: { opacity: 0.55 },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelText: { color: colors.foreground, fontSize: 14, fontWeight: '600' },
});
