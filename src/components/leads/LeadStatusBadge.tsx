import { StyleSheet, Text, View } from 'react-native';
import { leadStatusStyle } from '../../lib/lead-status-styles';
import type { LeadStatus } from '../../lib/leads-types';

type Props = {
  status: LeadStatus | string;
  compact?: boolean;
};

export function LeadStatusBadge({ status, compact }: Props) {
  const cfg = leadStatusStyle(status);
  return (
    <View
      style={[
        styles.badge,
        compact && styles.badgeCompact,
        {
          backgroundColor: cfg.backgroundColor,
          borderColor: cfg.borderColor,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: cfg.dotColor }]} />
      <Text style={[styles.text, { color: cfg.color }]} numberOfLines={1}>
        {cfg.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    maxWidth: 120,
  },
  badgeCompact: {
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
