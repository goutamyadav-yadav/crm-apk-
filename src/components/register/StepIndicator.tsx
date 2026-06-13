import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';

export type RegisterStep = 'verify' | 'register' | 'payment' | 'done';

const ITEMS = [
  { id: 'verify' as const, label: 'Verify email' },
  { id: 'register' as const, label: 'Your details' },
  { id: 'payment' as const, label: 'Payment' },
];

type Props = { step: RegisterStep };

export function StepIndicator({ step }: Props) {
  const visible =
    step === 'done'
      ? ITEMS
      : step === 'payment'
        ? ITEMS
        : step === 'register'
          ? ITEMS.slice(0, 2)
          : ITEMS.slice(0, 1);

  const order = ['verify', 'register', 'payment'] as const;
  const stepIdx =
    step === 'done' ? 3 : order.indexOf(step as (typeof order)[number]);

  return (
    <View style={styles.row}>
      {visible.map((item, i) => {
        const itemIdx = order.indexOf(item.id);
        const done = step === 'done' || stepIdx > itemIdx;
        const active =
          step === item.id || (step === 'done' && item.id === 'payment');
        return (
          <View key={item.id} style={styles.itemWrap}>
            {i > 0 ? <Text style={styles.arrow}>→</Text> : null}
            <View
              style={[
                styles.chip,
                done && styles.chipDone,
                active && !done && styles.chipActive,
              ]}
            >
              <View
                style={[
                  styles.badge,
                  done && styles.badgeDone,
                  active && !done && styles.badgeActive,
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    (done || active) && styles.badgeTextOn,
                  ]}
                >
                  {done ? '✓' : String(i + 1)}
                </Text>
              </View>
              <Text
                style={[
                  styles.label,
                  done && styles.labelDone,
                  active && !done && styles.labelActive,
                ]}
              >
                {item.label}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  itemWrap: { flexDirection: 'row', alignItems: 'center' },
  arrow: { color: colors.muted, marginRight: 6, fontSize: 12 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  chipActive: {
    borderColor: colors.accent,
    backgroundColor: 'rgba(45, 157, 140, 0.1)',
  },
  chipDone: {
    borderColor: '#6ee7b7',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  badge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.inputFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeActive: { backgroundColor: colors.accent },
  badgeDone: { backgroundColor: '#059669' },
  badgeText: { fontSize: 10, fontWeight: '700', color: colors.muted },
  badgeTextOn: { color: colors.white },
  label: { fontSize: 12, color: colors.muted },
  labelActive: { color: colors.accent, fontWeight: '600' },
  labelDone: { color: '#047857', fontWeight: '500' },
});
