import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';

type Option = { key: string; label: string };

type Props = {
  title: string;
  options: Option[];
  selected: string[];
  onToggle: (key: string, enabled: boolean) => void;
  lockedKeys?: string[];
};

export function PermissionCheckboxList({
  title,
  options,
  selected,
  onToggle,
  lockedKeys = [],
}: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.list}>
        {options.map((opt) => {
          const checked = selected.includes(opt.key);
          const locked = lockedKeys.includes(opt.key);
          return (
            <Pressable
              key={opt.key}
              style={styles.row}
              onPress={() => !locked && onToggle(opt.key, !checked)}
              disabled={locked}
            >
              <View style={[styles.box, checked && styles.boxOn]}>
                {checked ? <Text style={styles.check}>✓</Text> : null}
              </View>
              <Text style={styles.label}>{opt.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  title: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: colors.muted,
    textTransform: 'uppercase',
  },
  list: { gap: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.card,
  },
  box: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  boxOn: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
  },
  check: { color: colors.white, fontSize: 12, fontWeight: '700' },
  label: { flex: 1, fontSize: 13, color: colors.foreground },
});
