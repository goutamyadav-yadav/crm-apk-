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
import { TextField } from '../ui/TextField';
import {
  CALL_DIRECTIONS,
  CALL_OUTCOMES,
  type CallDirection,
} from '../../lib/call-log-types';
import {
  MAX_FULL_NAME_LENGTH,
  normalizeFullNameInput,
  type PhoneFieldValue,
} from '../../lib/form-validation';
import { colors } from '../../theme/colors';

export type CallLogFormState = {
  contactName: string;
  phone: PhoneFieldValue;
  direction: CallDirection;
  durationSeconds: string;
  outcome: string;
  notes: string;
};

type Props = {
  visible: boolean;
  title: string;
  mode: 'create' | 'edit';
  form: CallLogFormState;
  fieldErrors: Record<string, string>;
  phoneDisplay?: string;
  onChange: (patch: Partial<CallLogFormState>) => void;
  onClearError: (key: string) => void;
  onSubmit: () => void;
  onClose: () => void;
};

export function CallLogFormModal({
  visible,
  title,
  mode,
  form,
  fieldErrors,
  phoneDisplay,
  onChange,
  onClearError,
  onSubmit,
  onClose,
}: Props) {
  const directionOptions = CALL_DIRECTIONS.filter((d) => d.value !== '').map(
    (d) => ({ value: d.value, label: d.label }),
  );
  const outcomeOptions = CALL_OUTCOMES.filter((o) => o.value !== '').map(
    (o) => ({ value: o.value, label: o.label }),
  );

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} />
        <View style={styles.sheet}>
          <Text style={styles.title}>{title}</Text>
          <ScrollView
            style={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {mode === 'create' ? (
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
            ) : (
              <View style={styles.readOnly}>
                <Text style={styles.readLabel}>Phone</Text>
                <Text style={styles.readValue}>{phoneDisplay ?? '—'}</Text>
              </View>
            )}
            <TextField
              label="Contact name (optional)"
              value={form.contactName}
              onChangeText={(v) => {
                onChange({ contactName: normalizeFullNameInput(v) });
                onClearError('contactName');
              }}
              maxLength={MAX_FULL_NAME_LENGTH}
              error={fieldErrors.contactName}
            />
            <FilterSelect
              label="Direction"
              value={form.direction}
              options={directionOptions}
              allLabel="Select direction"
              onChange={(v) => {
                if (v) onChange({ direction: v as CallDirection });
              }}
              fullWidth
            />
            <TextField
              label="Duration (seconds)"
              value={form.durationSeconds}
              onChangeText={(v) =>
                onChange({ durationSeconds: v.replace(/\D/g, '') })
              }
              keyboardType="number-pad"
            />
            <FilterSelect
              label="Outcome"
              value={form.outcome}
              options={outcomeOptions}
              allLabel="—"
              onChange={(v) => onChange({ outcome: v })}
              fullWidth
            />
            <TextField
              label="Notes"
              value={form.notes}
              onChangeText={(v) => onChange({ notes: v })}
              multiline
            />
          </ScrollView>
          <View style={styles.actions}>
            <Pressable style={styles.saveBtn} onPress={onSubmit}>
              <Text style={styles.saveText}>Save</Text>
            </Pressable>
            <Pressable style={styles.cancelBtn} onPress={onClose}>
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
  readOnly: { marginBottom: 12 },
  readLabel: { fontSize: 12, fontWeight: '500', color: colors.muted },
  readValue: { marginTop: 4, fontSize: 14, color: colors.foreground },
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
});
