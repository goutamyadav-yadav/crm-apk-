import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { TeamEmployee } from '../../lib/team-types';
import { colors } from '../../theme/colors';

type Props = {
  visible: boolean;
  employee: TeamEmployee | null;
  onConfirm: () => void;
  onClose: () => void;
};

export function DeleteEmployeeModal({
  visible,
  employee,
  onConfirm,
  onClose,
}: Props) {
  if (!employee) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} />
        <View style={styles.sheet}>
          <Text style={styles.title}>Delete employee?</Text>
          <Text style={styles.sub}>
            This will permanently remove{' '}
            <Text style={styles.bold}>{employee.fullName}</Text> ({employee.email}
            ). Any leads currently assigned to them will become unassigned.
          </Text>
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
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.foreground },
  sub: { marginTop: 8, fontSize: 13, color: colors.muted, lineHeight: 20 },
  bold: { fontWeight: '700', color: colors.foreground },
  actions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  dangerBtn: {
    flex: 1,
    backgroundColor: colors.danger,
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
