import { StyleSheet, Text, View } from 'react-native';
import {
  followUpLabelConfig,
  type FollowUpLabel,
} from '../../lib/follow-up-labels';

type Props = {
  label?: FollowUpLabel | string | null;
  dimmed?: boolean;
};

export function FollowUpLabelBadge({ label, dimmed }: Props) {
  const cfg = followUpLabelConfig(label);
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: cfg.badge.backgroundColor,
          borderColor: cfg.badge.borderColor,
        },
        dimmed && styles.dimmed,
      ]}
    >
      <Text style={[styles.text, { color: cfg.badge.color }]}>{cfg.title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  text: { fontSize: 10, fontWeight: '600' },
  dimmed: { opacity: 0.4 },
});
