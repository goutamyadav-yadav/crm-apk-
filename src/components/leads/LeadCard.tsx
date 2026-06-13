import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Lead } from '../../lib/leads-types';
import { phoneForTel, phoneForWhatsApp } from '../../lib/format-duration';
import { colors } from '../../theme/colors';
import { LeadStatusBadge } from './LeadStatusBadge';

type Props = {
  lead: Lead;
  checked: boolean;
  canSelect: boolean;
  onToggleSelect: () => void;
  onOpenDetail: () => void;
  onEdit: () => void;
  onCall: () => void;
};

export function LeadCard({
  lead,
  checked,
  canSelect,
  onToggleSelect,
  onOpenDetail,
  onEdit,
  onCall,
}: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        {canSelect ? (
          <Pressable onPress={onToggleSelect} hitSlop={8} style={styles.check}>
            <View style={[styles.checkbox, checked && styles.checkboxOn]}>
              {checked ? <Text style={styles.checkMark}>✓</Text> : null}
            </View>
          </Pressable>
        ) : null}
        <View style={styles.body}>
          <Pressable onPress={onOpenDetail} style={styles.head}>
            <View style={styles.headText}>
              <Text style={styles.name} numberOfLines={1}>
                {lead.name}
              </Text>
              <Text style={styles.leadId}>{lead.leadId}</Text>
            </View>
            <LeadStatusBadge status={lead.status} compact />
          </Pressable>

          {lead.phone ? (
            <Text style={styles.phone}>{lead.phone}</Text>
          ) : null}
          {lead.email ? (
            <Text style={styles.meta} numberOfLines={1}>
              {lead.email}
            </Text>
          ) : null}
          {(lead.companyName || lead.source) && (
            <Text style={styles.meta} numberOfLines={1}>
              {lead.companyName ?? '—'}
              {lead.source ? ` · ${lead.source}` : ''}
            </Text>
          )}

          <View style={styles.grid}>
            <View>
              <Text style={styles.gridLabel}>Created</Text>
              <Text style={styles.gridVal}>
                {lead.createdAt
                  ? new Date(lead.createdAt).toLocaleDateString('en-IN')
                  : '—'}
              </Text>
            </View>
            <View style={styles.gridRight}>
              <Text style={styles.gridLabel}>Assigned</Text>
              <Text style={styles.gridVal} numberOfLines={1}>
                {lead.assignedTo?.fullName ?? 'Unassigned'}
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <ActionBtn
              label="Call"
              disabled={!lead.phone}
              tone="call"
              onPress={onCall}
            />
            <ActionBtn
              label="WA"
              disabled={!lead.phone}
              tone="wa"
              onPress={() => {
                if (lead.phone) {
                  void Linking.openURL(
                    `https://wa.me/${phoneForWhatsApp(lead.phone)}`,
                  );
                }
              }}
            />
            <ActionBtn
              label="Email"
              disabled={!lead.email}
              tone="mail"
              onPress={() => {
                if (lead.email) void Linking.openURL(`mailto:${lead.email}`);
              }}
            />
            <ActionBtn
              label="SMS"
              disabled={!lead.phone}
              tone="sms"
              onPress={() => {
                if (lead.phone) {
                  void Linking.openURL(`sms:${phoneForTel(lead.phone)}`);
                }
              }}
            />
            <Pressable style={styles.editBtn} onPress={onEdit}>
              <Text style={styles.editText}>Edit</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function ActionBtn({
  label,
  disabled,
  tone,
  onPress,
}: {
  label: string;
  disabled?: boolean;
  tone: 'call' | 'wa' | 'mail' | 'sms';
  onPress: () => void;
}) {
  const toneStyle =
    tone === 'call'
      ? styles.toneCall
      : tone === 'wa'
        ? styles.toneWa
        : tone === 'mail'
          ? styles.toneMail
          : styles.toneSms;
  return (
    <Pressable
      style={[styles.actionBtn, toneStyle, disabled && styles.actionDisabled]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={[styles.actionLabel, disabled && styles.actionLabelDisabled]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  row: { flexDirection: 'row', gap: 10 },
  check: { paddingTop: 4 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  checkMark: { color: colors.white, fontSize: 12, fontWeight: '700' },
  body: { flex: 1, minWidth: 0 },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  headText: { flex: 1, minWidth: 0 },
  name: { fontSize: 16, fontWeight: '600', color: colors.foreground },
  leadId: { fontSize: 12, color: colors.accent, marginTop: 2 },
  phone: {
    marginTop: 8,
    fontSize: 13,
    fontFamily: 'monospace',
    color: colors.muted,
  },
  meta: { marginTop: 4, fontSize: 12, color: colors.muted },
  grid: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  gridLabel: { fontSize: 10, color: colors.muted },
  gridVal: { fontSize: 12, color: colors.foreground, marginTop: 2 },
  gridRight: { flex: 1, alignItems: 'flex-end' },
  actions: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  actionBtn: {
    minWidth: 40,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
  },
  actionDisabled: { opacity: 0.4 },
  actionLabel: { fontSize: 11, fontWeight: '600' },
  actionLabelDisabled: { color: colors.muted },
  toneCall: { backgroundColor: 'rgba(16,185,129,0.08)' },
  toneWa: { backgroundColor: 'rgba(16,185,129,0.08)' },
  toneMail: { backgroundColor: 'rgba(59,130,246,0.08)' },
  toneSms: { backgroundColor: 'rgba(147,51,234,0.08)' },
  editBtn: {
    marginLeft: 'auto',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: `${colors.accentSoft}66`,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  editText: { fontSize: 12, fontWeight: '600', color: colors.accent },
});
