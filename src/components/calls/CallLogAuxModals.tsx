import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { TextField } from '../ui/TextField';
import type { CallLog } from '../../lib/call-log-types';
import {
  MAX_FULL_NAME_LENGTH,
  normalizeFullNameInput,
} from '../../lib/form-validation';
import { colors } from '../../theme/colors';

export function DeleteCallLogModal({
  visible,
  log,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  log: CallLog | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  if (!log) return null;
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} />
        <View style={styles.sheet}>
          <Text style={styles.title}>Delete this call log?</Text>
          <Text style={styles.sub}>
            {log.contactName || 'Unknown'} · {log.phone}
          </Text>
          <Text style={styles.hint}>This cannot be undone.</Text>
          <View style={styles.actions}>
            <Pressable style={styles.dangerBtn} onPress={onConfirm}>
              <Text style={styles.saveText}>Delete</Text>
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

export type ConvertToLeadForm = {
  name: string;
  email: string;
  companyName: string;
  source: string;
  remarks: string;
};

export function ConvertToLeadModal({
  visible,
  log,
  form,
  onChange,
  onSubmit,
  onClose,
}: {
  visible: boolean;
  log: CallLog | null;
  form: ConvertToLeadForm;
  onChange: (patch: Partial<ConvertToLeadForm>) => void;
  onSubmit: () => void;
  onClose: () => void;
}) {
  if (!log) return null;
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} />
        <View style={styles.sheet}>
          <Text style={styles.title}>Add to leads</Text>
          <Text style={styles.sub}>
            Phone {log.phone} will be linked. If a lead with this phone already
            exists, the call log will be linked to it.
          </Text>
          <ScrollView
            style={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <TextField
              label="Name"
              value={form.name}
              onChangeText={(v) =>
                onChange({ name: normalizeFullNameInput(v) })
              }
              maxLength={MAX_FULL_NAME_LENGTH}
            />
            <TextField
              label="Email (optional)"
              value={form.email}
              onChangeText={(v) => onChange({ email: v })}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextField
              label="Company (optional)"
              value={form.companyName}
              onChangeText={(v) => onChange({ companyName: v })}
            />
            <TextField
              label="Source"
              value={form.source}
              onChangeText={(v) => onChange({ source: v })}
            />
            <TextField
              label="Remarks"
              value={form.remarks}
              onChangeText={(v) => onChange({ remarks: v })}
              multiline
            />
          </ScrollView>
          <View style={styles.actions}>
            <Pressable style={styles.saveBtn} onPress={onSubmit}>
              <Text style={styles.saveText}>Create / link lead</Text>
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
  sub: { marginTop: 6, fontSize: 13, color: colors.muted, lineHeight: 20 },
  hint: { marginTop: 8, fontSize: 12, color: colors.muted },
  scroll: { marginTop: 12, maxHeight: 360 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  saveBtn: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveText: { color: colors.white, fontWeight: '700', fontSize: 14 },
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
  cancelText: { color: colors.foreground, fontSize: 14, fontWeight: '600' },
});
