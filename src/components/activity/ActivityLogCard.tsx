import { StyleSheet, Text, View } from 'react-native';
import {
  formatActivityAction,
  formatActivityResource,
  formatActivityWhen,
  type ActivityLogRow,
} from '../../lib/activity-types';
import { colors } from '../../theme/colors';

type Props = {
  row: ActivityLogRow;
};

export function ActivityLogCard({ row }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.when}>{formatActivityWhen(row.createdAt)}</Text>

      <View style={styles.userBlock}>
        <Text style={styles.userName} numberOfLines={1}>
          {row.userId?.fullName ?? 'Unknown user'}
        </Text>
        {row.userId?.email ? (
          <Text style={styles.userEmail} numberOfLines={1}>
            {row.userId.email}
          </Text>
        ) : null}
      </View>

      <Text style={styles.action}>{formatActivityAction(row.action)}</Text>

      <Text style={styles.resource} numberOfLines={3}>
        {formatActivityResource(row)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
    gap: 6,
  },
  when: { fontSize: 12, color: colors.muted },
  userBlock: { marginTop: 2 },
  userName: { fontSize: 14, fontWeight: '700', color: colors.foreground },
  userEmail: { marginTop: 2, fontSize: 11, color: colors.muted },
  action: { marginTop: 4, fontSize: 13, fontWeight: '600', color: colors.foreground },
  resource: { fontSize: 12, color: colors.muted, lineHeight: 17 },
});
