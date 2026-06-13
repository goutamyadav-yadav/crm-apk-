import { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { colors } from '../../theme/colors';

type Props = {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  placeholder?: string;
};

function formatDisplay(iso: string): string {
  if (!iso.trim()) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DateTimeField({
  label,
  value,
  onChange,
  placeholder = 'Pick date & time',
}: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => {
    const d = value ? new Date(value) : new Date();
    return Number.isNaN(d.getTime()) ? new Date() : d;
  });

  const display = useMemo(() => formatDisplay(value), [value]);

  function openPicker() {
    const d = value ? new Date(value) : new Date();
    setDraft(Number.isNaN(d.getTime()) ? new Date() : d);
    setOpen(true);
  }

  function applyDate(date: Date) {
    onChange(date.toISOString());
  }

  function onPickerChange(event: DateTimePickerEvent, date?: Date) {
    if (Platform.OS === 'android') {
      setOpen(false);
      if (event.type === 'dismissed' || !date) return;
      applyDate(date);
      return;
    }
    if (date) setDraft(date);
  }

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable style={styles.trigger} onPress={openPicker}>
        <Text style={[styles.value, !display && styles.placeholder]}>
          {display || placeholder}
        </Text>
        <Text style={styles.icon}>▾</Text>
      </Pressable>
      {value ? (
        <Pressable onPress={() => onChange('')} hitSlop={8}>
          <Text style={styles.clear}>Clear</Text>
        </Pressable>
      ) : null}

      {open && Platform.OS === 'android' ? (
        <DateTimePicker
          value={draft}
          mode="datetime"
          display="default"
          onChange={onPickerChange}
        />
      ) : null}

      {Platform.OS === 'ios' ? (
        <Modal visible={open} transparent animationType="fade">
          <View style={styles.backdrop}>
            <Pressable style={styles.backdropTap} onPress={() => setOpen(false)} />
            <View style={styles.sheet}>
              <View style={styles.sheetHead}>
                <Pressable onPress={() => setOpen(false)}>
                  <Text style={styles.sheetCancel}>Cancel</Text>
                </Pressable>
                <Text style={styles.sheetTitle}>Schedule</Text>
                <Pressable
                  onPress={() => {
                    applyDate(draft);
                    setOpen(false);
                  }}
                >
                  <Text style={styles.sheetDone}>Done</Text>
                </Pressable>
              </View>
              <DateTimePicker
                value={draft}
                mode="datetime"
                display="spinner"
                onChange={onPickerChange}
                style={styles.iosPicker}
              />
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 4 },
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
  value: { flex: 1, fontSize: 14, color: colors.foreground },
  placeholder: { color: '#9ca3af' },
  icon: { fontSize: 16, marginLeft: 8 },
  clear: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent,
    alignSelf: 'flex-start',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  backdropTap: { ...StyleSheet.absoluteFillObject },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 24,
  },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  sheetTitle: { fontSize: 15, fontWeight: '600', color: colors.foreground },
  sheetCancel: { fontSize: 15, color: colors.muted },
  sheetDone: { fontSize: 15, fontWeight: '600', color: colors.accent },
  iosPicker: { height: 220 },
});
