import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FilterSelect } from '../ui/FilterSelect';
import { FollowUpLabelBadge } from './FollowUpLabelBadge';
import {
  DEFAULT_FOLLOW_UP_LABEL,
  FOLLOW_UP_LABEL_FILTER_OPTIONS,
  type FollowUpLabel,
} from '../../lib/follow-up-labels';
import { colors } from '../../theme/colors';

export type FollowUpItem = {
  _id: string;
  scheduledAt: string;
  note?: string;
  status: string;
  label?: FollowUpLabel;
  leadId?: { _id: string; leadId: string; name: string; phone: string };
};

type Props = {
  item: FollowUpItem;
  updating: boolean;
  onLabelChange: (label: FollowUpLabel) => void;
  onOpenLead?: () => void;
};

function formatScheduled(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function FollowUpItemCard({
  item,
  updating,
  onLabelChange,
  onOpenLead,
}: Props) {
  const currentLabel = item.label ?? DEFAULT_FOLLOW_UP_LABEL;

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.topText}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {item.leadId?.name ?? 'Lead'}
            </Text>
            {item.leadId?.leadId ? (
              <Text style={styles.leadId}> ({item.leadId.leadId})</Text>
            ) : null}
            <FollowUpLabelBadge label={item.label} />
          </View>
          <Text style={styles.meta} numberOfLines={2}>
            {formatScheduled(item.scheduledAt)}
            {item.note ? ` · ${item.note}` : ''}
          </Text>
        </View>
        {item.leadId?._id && onOpenLead ? (
          <Pressable onPress={onOpenLead} hitSlop={8}>
            <Text style={styles.openLead}>Open lead</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.labelRow}>
        <Text style={styles.labelCaption}>LABEL</Text>
        <View style={styles.labelSelect}>
          <FilterSelect
            label=""
            value={currentLabel}
            options={FOLLOW_UP_LABEL_FILTER_OPTIONS}
            allLabel="General"
            onChange={(v) => {
              if (v) onLabelChange(v as FollowUpLabel);
            }}
            fullWidth
          />
        </View>
        {updating ? <Text style={styles.saving}>Saving…</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    padding: 12,
    gap: 10,
  },
  top: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  topText: { flex: 1, minWidth: 0 },
  nameRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  name: { fontSize: 14, fontWeight: '600', color: colors.foreground },
  leadId: { fontSize: 13, fontWeight: '400', color: colors.muted },
  meta: { marginTop: 4, fontSize: 11, color: colors.muted, lineHeight: 16 },
  openLead: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.accent,
  },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  labelCaption: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.6,
    color: colors.muted,
  },
  labelSelect: { flex: 1, minWidth: 0 },
  saving: { fontSize: 10, color: colors.muted },
});
