import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import type { CallLog } from '../../lib/call-log-types';
import { formatCallLogDateTime, formatOutcomeLabel } from '../../lib/call-log-types';
import { formatCallDuration, phoneForTel, phoneForWhatsApp } from '../../lib/format-duration';
import { colors } from '../../theme/colors';

type Props = {
  log: CallLog;
  isLive: boolean;
  liveDurationSeconds?: number;
  showAgent: boolean;
  onCall: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onConvert: () => void;
};

function directionStyle(d: CallLog['direction']) {
  if (d === 'INCOMING') {
    return { pill: styles.pillIn, text: styles.pillInText, label: 'Incoming' };
  }
  if (d === 'OUTGOING') {
    return { pill: styles.pillOut, text: styles.pillOutText, label: 'Outgoing' };
  }
  return { pill: styles.pillMiss, text: styles.pillMissText, label: 'Missed' };
}

export function CallLogCard({
  log,
  isLive,
  liveDurationSeconds,
  showAgent,
  onCall,
  onEdit,
  onDelete,
  onConvert,
}: Props) {
  const dir = directionStyle(log.direction);
  const wa = phoneForWhatsApp(log.phone);

  return (
    <View style={[styles.card, isLive && styles.cardLive]}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={styles.name} numberOfLines={1}>
            {log.contactName?.trim() || 'Unknown'}
          </Text>
          {log.leadId ? (
            <Text style={styles.leadLink} numberOfLines={1}>
              Lead {log.leadId.leadId}
            </Text>
          ) : (
            <Text style={styles.notInCrm}>Not in CRM</Text>
          )}
        </View>
        <View style={dir.pill}>
          <Text style={dir.text}>{dir.label}</Text>
        </View>
      </View>

      <Text style={styles.phone}>{log.phone}</Text>

      <View style={styles.grid}>
        <View>
          <Text style={styles.gridLabel}>When</Text>
          <Text style={styles.gridVal}>{formatCallLogDateTime(log.startedAt)}</Text>
        </View>
        <View style={styles.gridRight}>
          <Text style={styles.gridLabel}>Duration</Text>
          {isLive && liveDurationSeconds != null ? (
            <View style={styles.liveDurRow}>
              <View style={styles.liveDot} />
              <Text style={styles.liveDur}>
                {formatCallDuration(liveDurationSeconds)}
              </Text>
            </View>
          ) : (
            <Text style={styles.gridVal}>
              {formatCallDuration(log.durationSeconds)}
            </Text>
          )}
        </View>
      </View>

      {(log.outcome || log.notes) && (
        <View style={styles.notesBox}>
          {log.outcome ? (
            <Text style={styles.outcome}>{formatOutcomeLabel(log.outcome)}</Text>
          ) : null}
          {log.notes ? (
            <Text style={styles.notes} numberOfLines={3}>
              {log.notes}
            </Text>
          ) : null}
        </View>
      )}

      {showAgent ? (
        <Text style={styles.agent}>By {log.userId?.fullName ?? '—'}</Text>
      ) : null}

      <View style={styles.actions}>
        <ActionBtn label="Call" tone="call" onPress={onCall} />
        <ActionBtn
          label="WA"
          tone="wa"
          onPress={() => void Linking.openURL(`https://wa.me/${wa}`)}
        />
        {log.leadId ? null : (
          <ActionBtn label="Add lead" tone="accent" onPress={onConvert} />
        )}
        <View style={styles.actionsSpacer} />
        <ActionBtn label="Edit" tone="edit" onPress={onEdit} />
        <ActionBtn label="Del" tone="danger" onPress={onDelete} />
      </View>
    </View>
  );
}

function ActionBtn({
  label,
  tone,
  onPress,
}: {
  label: string;
  tone: 'call' | 'wa' | 'accent' | 'edit' | 'danger';
  onPress: () => void;
}) {
  const toneStyle =
    tone === 'call'
      ? styles.btnCall
      : tone === 'wa'
        ? styles.btnWa
        : tone === 'accent'
          ? styles.btnAccent
          : tone === 'danger'
            ? styles.btnDanger
            : styles.btnEdit;
  return (
    <Pressable style={[styles.actionBtn, toneStyle]} onPress={onPress}>
      <Text
        style={[
          styles.actionText,
          tone === 'accent' && styles.actionTextOnAccent,
          tone === 'danger' && styles.actionTextDanger,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function openTel(phone: string) {
  return Linking.openURL(`tel:${phoneForTel(phone)}`);
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  cardLive: { backgroundColor: 'rgba(16,185,129,0.06)' },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  headText: { flex: 1, minWidth: 0 },
  name: { fontSize: 15, fontWeight: '700', color: colors.foreground },
  leadLink: { marginTop: 2, fontSize: 11, fontWeight: '600', color: colors.accent },
  notInCrm: { marginTop: 2, fontSize: 11, color: colors.muted },
  pillIn: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pillInText: { fontSize: 10, fontWeight: '600', color: '#047857' },
  pillOut: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#bae6fd',
    backgroundColor: '#f0f9ff',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pillOutText: { fontSize: 10, fontWeight: '600', color: '#0369a1' },
  pillMiss: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#fecdd3',
    backgroundColor: '#fff1f2',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pillMissText: { fontSize: 10, fontWeight: '600', color: '#be123c' },
  phone: {
    marginTop: 6,
    fontSize: 12,
    color: colors.muted,
    fontFamily: 'monospace',
  },
  grid: { flexDirection: 'row', marginTop: 10, gap: 8 },
  gridRight: { flex: 1, alignItems: 'flex-end' },
  gridLabel: { fontSize: 10, color: colors.muted },
  gridVal: { marginTop: 2, fontSize: 12, color: colors.foreground },
  liveDurRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  liveDur: {
    fontSize: 12,
    fontWeight: '700',
    color: '#047857',
    fontVariant: ['tabular-nums'],
  },
  notesBox: {
    marginTop: 8,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.background,
  },
  outcome: { fontSize: 12, fontWeight: '600', color: colors.foreground },
  notes: { marginTop: 2, fontSize: 12, color: colors.muted },
  agent: { marginTop: 6, fontSize: 11, color: colors.muted },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  actionsSpacer: { flex: 1, minWidth: 4 },
  actionBtn: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  btnCall: { borderColor: '#a7f3d0', backgroundColor: 'rgba(16,185,129,0.08)' },
  btnWa: { borderColor: '#a7f3d0', backgroundColor: 'rgba(37,211,102,0.08)' },
  btnAccent: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
  },
  btnEdit: { borderColor: `${colors.accent}55`, backgroundColor: `${colors.accentSoft}44` },
  btnDanger: {
    borderColor: 'rgba(196,92,92,0.35)',
    backgroundColor: 'rgba(196,92,92,0.08)',
  },
  actionText: { fontSize: 11, fontWeight: '600', color: colors.foreground },
  actionTextOnAccent: { color: colors.white },
  actionTextDanger: { color: colors.danger },
});
