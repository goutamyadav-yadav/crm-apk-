import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '../../theme/colors';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  label: string;
  value: T | '';
  options: Option<T>[];
  allLabel: string;
  onChange: (value: T | '') => void;
  fullWidth?: boolean;
};

export function FilterSelect<T extends string>({
  label,
  value,
  options,
  allLabel,
  onChange,
  fullWidth,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const selected =
    value === ''
      ? allLabel
      : (options.find((o) => o.value === value)?.label ?? allLabel);

  return (
    <View style={[styles.wrap, fullWidth && styles.wrapFull]}>
      <Text style={styles.label}>{label}</Text>
      <Pressable style={styles.trigger} onPress={() => setOpen(true)}>
        <Text style={styles.triggerText} numberOfLines={1}>
          {selected}
        </Text>
        <Text style={styles.chevron}>▾</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade">
        <View style={styles.backdrop}>
          <Pressable style={styles.backdropTap} onPress={() => setOpen(false)} />
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{label}</Text>
            <ScrollView style={styles.list}>
              <Pressable
                style={[styles.option, value === '' && styles.optionActive]}
                onPress={() => {
                  onChange('');
                  setOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.optionText,
                    value === '' && styles.optionTextActive,
                  ]}
                >
                  {allLabel}
                </Text>
              </Pressable>
              {options.map((opt) => (
                <Pressable
                  key={opt.value}
                  style={[
                    styles.option,
                    value === opt.value && styles.optionActive,
                  ]}
                  onPress={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      value === opt.value && styles.optionTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minWidth: 140 },
  wrapFull: { flex: undefined, width: '100%', minWidth: undefined },
  label: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.muted,
    marginBottom: 6,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.inputFill,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  triggerText: {
    flex: 1,
    fontSize: 14,
    color: colors.foreground,
  },
  chevron: { fontSize: 12, color: colors.muted, marginLeft: 6 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  backdropTap: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '55%',
    paddingBottom: 16,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.foreground,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  list: { maxHeight: 320 },
  option: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.cardBorder,
  },
  optionActive: { backgroundColor: 'rgba(45, 157, 140, 0.08)' },
  optionText: { fontSize: 15, color: colors.foreground },
  optionTextActive: { color: colors.accent, fontWeight: '600' },
});
