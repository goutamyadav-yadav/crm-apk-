import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FilterSelect } from '../ui/FilterSelect';
import { CALL_OUTCOMES } from '../../lib/call-log-types';
import type { AssignableUser, ImportReport } from '../../lib/leads-types';
import { formatCallDuration } from '../../lib/format-duration';
import { colors } from '../../theme/colors';

export function ImportReportModal({
  visible,
  fileName,
  report,
  onClose,
}: {
  visible: boolean;
  fileName: string | null;
  report: ImportReport | null;
  onClose: () => void;
}) {
  if (!report) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} />
        <View style={[styles.sheet, styles.sheetWide]}>
          <Text style={styles.title}>Import report</Text>
          <Text style={styles.sub}>
            {fileName ?? 'CSV'} · {report.summary.total} row
            {report.summary.total === 1 ? '' : 's'} processed
          </Text>
          <View style={styles.importGrid}>
            <StatBox label="Imported" value={report.summary.imported} tone="ok" />
            <StatBox
              label="DB duplicates"
              value={report.summary.duplicatesInDb}
              tone="warn"
            />
            <StatBox
              label="File duplicates"
              value={report.summary.duplicatesInFile}
              tone="warn"
            />
            <StatBox label="Errors" value={report.summary.errors} tone="err" />
          </View>
          <ScrollView style={styles.reportScroll}>
            {report.duplicatesInDb.map((d) => (
              <ReportRow key={`db-${d.row}`} row={d.row} phone={d.phone} reason={d.reason} />
            ))}
            {report.duplicatesInFile.map((d) => (
              <ReportRow
                key={`file-${d.row}`}
                row={d.row}
                phone={d.phone}
                reason={d.reason}
              />
            ))}
            {report.errors.map((d, idx) => (
              <ReportRow
                key={`err-${idx}`}
                row={d.row}
                phone={d.phone}
                reason={d.reason}
                danger
              />
            ))}
          </ScrollView>
          <Pressable style={styles.saveBtn} onPress={onClose}>
            <Text style={styles.saveText}>Done</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function StatBox({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'ok' | 'warn' | 'err';
}) {
  const box =
    tone === 'ok' ? styles.statOk : tone === 'warn' ? styles.statWarn : styles.statErr;
  return (
    <View style={[styles.statBox, box]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function ReportRow({
  row,
  phone,
  reason,
  danger,
}: {
  row: number;
  phone: string;
  reason: string;
  danger?: boolean;
}) {
  return (
    <View style={styles.reportRow}>
      <Text style={styles.reportRowMeta}>Row {row}</Text>
      <Text style={styles.reportPhone} numberOfLines={1}>
        {phone || '—'}
      </Text>
      <Text style={[styles.reportReason, danger && styles.reportDanger]}>
        {reason}
      </Text>
    </View>
  );
}

export function BulkConfirmModal({
  visible,
  count,
  assigneeName,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  count: number;
  assigneeName: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} />
        <View style={styles.sheet}>
          <Text style={styles.title}>Confirm assignment</Text>
          <Text style={styles.sub}>
            Assign {count} selected lead{count === 1 ? '' : 's'} to {assigneeName}?
          </Text>
          <View style={styles.actions}>
            <Pressable style={styles.saveBtn} onPress={onConfirm}>
              <Text style={styles.saveText}>Confirm</Text>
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

export function CallLogModal({
  visible,
  contactName,
  phone,
  durationSeconds,
  callEnded,
  outcome,
  notes,
  saving,
  onOutcomeChange,
  onNotesChange,
  onSave,
  onClose,
}: {
  visible: boolean;
  contactName: string;
  phone: string;
  durationSeconds: number;
  callEnded: boolean;
  outcome: string;
  notes: string;
  saving: boolean;
  onOutcomeChange: (v: string) => void;
  onNotesChange: (v: string) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  if (!visible || !phone) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
      >
        <Pressable
          style={styles.backdropTap}
          onPress={saving ? undefined : onClose}
          disabled={saving}
        />
        <View style={[styles.sheet, styles.callSheet]}>
          <Text style={styles.title}>Log this call</Text>

          <ScrollView
            style={styles.callScroll}
            contentContainerStyle={styles.callScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <View style={styles.contactCard}>
              <Text style={styles.contactName} numberOfLines={1}>
                {contactName || 'Unknown contact'}
              </Text>
              <Text style={styles.contactPhone}>{phone}</Text>
            </View>

            <View style={styles.talkBox}>
              <View style={styles.talkHead}>
                <Text style={styles.talkLabel}>Talk time</Text>
                {callEnded ? (
                  <View style={styles.readyPill}>
                    <Text style={styles.readyPillText}>Ready to save</Text>
                  </View>
                ) : (
                  <View style={styles.livePill}>
                    <View style={styles.liveDot} />
                    <Text style={styles.livePillText}>On call</Text>
                  </View>
                )}
              </View>
              <Text style={styles.talkValue}>
                {formatCallDuration(durationSeconds)}
              </Text>
              <Text style={styles.talkHint}>
                Timer runs while you are on the call. It stops when you return to
                the app.
              </Text>
            </View>

            <FilterSelect
              label="Outcome"
              value={outcome}
              options={CALL_OUTCOMES.filter((o) => o.value !== '').map((o) => ({
                value: o.value,
                label: o.label,
              }))}
              allLabel="Select outcome"
              onChange={(v) => onOutcomeChange(v)}
              fullWidth
            />

            <Text style={styles.fieldLabel}>Notes</Text>
            <TextInput
              style={styles.notes}
              value={notes}
              onChangeText={onNotesChange}
              placeholder="What was discussed?"
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </ScrollView>

          <View style={styles.callActions}>
            <Pressable
              style={[styles.callCancelBtn, saving && styles.disabled]}
              onPress={onClose}
              disabled={saving}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.callSaveBtn, saving && styles.disabled]}
              onPress={onSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <Text style={styles.saveText}>Save call</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function BulkAssignBar({
  selectedCount,
  bulkUser,
  assignable,
  onUserChange,
  onAssignPress,
}: {
  selectedCount: number;
  bulkUser: string;
  assignable: AssignableUser[];
  onUserChange: (id: string) => void;
  onAssignPress: () => void;
}) {
  const options = assignable.map((u) => ({
    value: u._id,
    label: `${u.fullName} (${u.role})`,
  }));

  return (
    <View style={styles.bulkBar}>
      <Text style={styles.bulkText}>{selectedCount} selected — assign to</Text>
      <FilterSelect
        label=""
        value={bulkUser}
        options={options}
        allLabel="Choose teammate…"
        onChange={(v) => onUserChange(v)}
        fullWidth
      />
      <Pressable
        style={[styles.bulkAssignBtn, !bulkUser && styles.disabled]}
        onPress={onAssignPress}
        disabled={!bulkUser}
      >
        <Text style={styles.bulkAssignText}>Assign</Text>
      </Pressable>
    </View>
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
  sheetWide: { maxHeight: '92%' },
  callSheet: {
    paddingHorizontal: 0,
    paddingTop: 18,
    paddingBottom: 16,
    overflow: 'hidden',
  },
  callScroll: { maxHeight: 420 },
  callScrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.foreground,
    paddingHorizontal: 18,
  },
  sub: { marginTop: 6, fontSize: 13, color: colors.muted, lineHeight: 20 },
  bold: { fontWeight: '700', color: colors.foreground },
  hint: { marginTop: 8, fontSize: 12, color: colors.muted, lineHeight: 18 },
  contactCard: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.background,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.foreground,
  },
  contactPhone: {
    marginTop: 4,
    fontSize: 13,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    color: colors.muted,
  },
  talkBox: {
    marginTop: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    backgroundColor: '#ecfdf5',
  },
  talkHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  talkLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  talkValue: {
    marginTop: 8,
    fontSize: 28,
    fontWeight: '700',
    color: '#064e3b',
    fontVariant: ['tabular-nums'],
  },
  talkHint: {
    marginTop: 8,
    fontSize: 11,
    color: '#047857',
    lineHeight: 16,
    opacity: 0.85,
  },
  readyPill: {
    backgroundColor: '#d1fae5',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  readyPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#047857',
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#fef3c7',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#f59e0b',
  },
  livePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#b45309',
  },
  callActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  callSaveBtn: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },
  callCancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
    backgroundColor: colors.card,
  },
  fieldLabel: {
    marginTop: 12,
    fontSize: 12,
    fontWeight: '500',
    color: colors.muted,
  },
  notes: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    padding: 10,
    fontSize: 14,
    color: colors.foreground,
    minHeight: 72,
    textAlignVertical: 'top',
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
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelText: { color: colors.foreground, fontSize: 14, fontWeight: '600' },
  disabled: { opacity: 0.5 },
  importGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  statBox: {
    width: '47%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
  },
  statOk: {
    borderColor: '#a7f3d0',
    backgroundColor: '#ecfdf5',
  },
  statWarn: {
    borderColor: '#fde68a',
    backgroundColor: '#fffbeb',
  },
  statErr: {
    borderColor: 'rgba(196,92,92,0.35)',
    backgroundColor: 'rgba(196,92,92,0.08)',
  },
  statLabel: { fontSize: 11, color: colors.muted },
  statValue: { fontSize: 20, fontWeight: '700', color: colors.foreground },
  reportScroll: { maxHeight: 200, marginTop: 8 },
  reportRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  reportRowMeta: { fontSize: 11, color: colors.muted },
  reportPhone: { fontSize: 13, fontWeight: '600', color: colors.foreground },
  reportReason: { fontSize: 12, color: colors.muted, marginTop: 2 },
  reportDanger: { color: colors.danger },
  bulkBar: {
    backgroundColor: `${colors.accentSoft}44`,
    borderWidth: 1,
    borderColor: `${colors.accent}44`,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 8,
  },
  bulkText: { fontSize: 13, color: colors.foreground },
  bulkAssignBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  bulkAssignText: { color: colors.white, fontWeight: '700', fontSize: 14 },
});