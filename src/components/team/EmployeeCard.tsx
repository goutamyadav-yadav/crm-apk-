import { Pressable, StyleSheet, Text, View } from 'react-native';
import { roleDisplayName, type TeamEmployee } from '../../lib/team-types';
import { colors } from '../../theme/colors';

type Props = {
  employee: TeamEmployee;
  isSelf: boolean;
  canManage: boolean;
  onEdit: () => void;
  onDelete: () => void;
};

export function EmployeeCard({
  employee,
  isSelf,
  canManage,
  onEdit,
  onDelete,
}: Props) {
  const inactive = employee.status === 'INACTIVE';

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={styles.name} numberOfLines={1}>
            {employee.fullName}
            {isSelf ? <Text style={styles.you}> (you)</Text> : null}
          </Text>
          <Text style={styles.email} numberOfLines={1}>
            {employee.email}
          </Text>
        </View>
        <View
          style={[
            styles.status,
            inactive ? styles.statusInactive : styles.statusActive,
          ]}
        >
          <Text
            style={[
              styles.statusText,
              inactive ? styles.statusTextInactive : styles.statusTextActive,
            ]}
          >
            {employee.status ?? 'ACTIVE'}
          </Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <View style={styles.metaCol}>
          <Text style={styles.metaLabel}>Role</Text>
          <Text style={styles.metaVal}>{roleDisplayName(employee)}</Text>
        </View>
        <View style={styles.metaCol}>
          <Text style={styles.metaLabel}>Dept</Text>
          <Text style={styles.metaVal}>{employee.department ?? '—'}</Text>
        </View>
      </View>

      {canManage ? (
        <View style={styles.actions}>
          <Pressable style={styles.editBtn} onPress={onEdit}>
            <Text style={styles.editText}>Edit</Text>
          </Pressable>
          <Pressable
            style={[styles.delBtn, isSelf && styles.disabled]}
            onPress={onDelete}
            disabled={isSelf}
          >
            <Text style={[styles.delText, isSelf && styles.disabledText]}>
              Delete
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  head: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  headText: { flex: 1, minWidth: 0 },
  name: { fontSize: 15, fontWeight: '700', color: colors.foreground },
  you: { fontSize: 12, fontWeight: '600', color: colors.accent },
  email: { marginTop: 2, fontSize: 12, color: colors.muted },
  status: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusActive: { backgroundColor: '#d1fae5' },
  statusInactive: { backgroundColor: '#fef3c7' },
  statusText: { fontSize: 10, fontWeight: '700' },
  statusTextActive: { color: '#065f46' },
  statusTextInactive: { color: '#92400e' },
  metaRow: { flexDirection: 'row', gap: 16, marginTop: 10 },
  metaCol: { flex: 1 },
  metaLabel: { fontSize: 10, color: colors.muted },
  metaVal: { marginTop: 2, fontSize: 12, color: colors.foreground },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 10,
  },
  editBtn: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  editText: { fontSize: 11, fontWeight: '600', color: colors.foreground },
  delBtn: {
    borderWidth: 1,
    borderColor: 'rgba(196,92,92,0.35)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  delText: { fontSize: 11, fontWeight: '600', color: colors.danger },
  disabled: { opacity: 0.4 },
  disabledText: { color: colors.muted },
});
