import { StyleSheet, Text, View } from 'react-native';
import { FollowUpItemCard, type FollowUpItem } from './FollowUpItemCard';
import {
  DEFAULT_FOLLOW_UP_LABEL,
  type FollowUpLabel,
} from '../../lib/follow-up-labels';
import { colors } from '../../theme/colors';

type Props = {
  title: string;
  items: FollowUpItem[];
  tone: 'accent' | 'warning';
  labelFilter: FollowUpLabel | '';
  updatingId: string | null;
  onLabelChange: (id: string, label: FollowUpLabel) => void;
  onOpenLead: (leadMongoId: string) => void;
};

export function FollowUpSection({
  title,
  items,
  tone,
  labelFilter,
  updatingId,
  onLabelChange,
  onOpenLead,
}: Props) {
  const visible = items.filter((item) => {
    if (!labelFilter) return true;
    return (item.label ?? DEFAULT_FOLLOW_UP_LABEL) === labelFilter;
  });

  return (
    <View
      style={[
        styles.section,
        tone === 'accent' ? styles.sectionAccent : styles.sectionWarning,
      ]}
    >
      <Text style={styles.title}>{title}</Text>
      <View style={styles.list}>
        {visible.map((item) => (
          <FollowUpItemCard
            key={item._id}
            item={item}
            updating={updatingId === item._id}
            onLabelChange={(label) => onLabelChange(item._id, label)}
            onOpenLead={
              item.leadId?._id
                ? () => onOpenLead(item.leadId!._id)
                : undefined
            }
          />
        ))}
        {visible.length === 0 ? (
          <Text style={styles.empty}>Nothing here — good job.</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    flex: 1,
    minWidth: '100%',
  },
  sectionAccent: {
    backgroundColor: 'rgba(45,157,140,0.08)',
    borderColor: 'rgba(45,157,140,0.25)',
  },
  sectionWarning: {
    backgroundColor: 'rgba(212,160,23,0.1)',
    borderColor: 'rgba(212,160,23,0.28)',
  },
  title: { fontSize: 14, fontWeight: '700', color: colors.foreground },
  list: { marginTop: 10, gap: 8 },
  empty: { fontSize: 13, color: colors.muted },
});
