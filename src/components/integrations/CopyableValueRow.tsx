import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import { colors } from '../../theme/colors';

type Props = {
  label: string;
  value: string;
  showVerify?: boolean;
  onCopied?: () => void;
};

export function CopyableValueRow({
  label,
  value,
  showVerify,
  onCopied,
}: Props) {
  function copy() {
    Clipboard.setString(value);
    onCopied?.();
  }

  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.actions}>
          {showVerify ? (
            <Pressable onPress={() => void Linking.openURL(value)} hitSlop={8}>
              <Text style={styles.link}>Verify link</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={copy} hitSlop={8}>
            <Text style={styles.link}>Copy</Text>
          </Pressable>
        </View>
      </View>
      <Text style={styles.value} selectable>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.background,
    padding: 12,
    gap: 6,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: { fontSize: 13, fontWeight: '600', color: colors.foreground },
  actions: { flexDirection: 'row', gap: 12 },
  link: { fontSize: 12, fontWeight: '700', color: colors.accent },
  value: { fontSize: 11, color: colors.muted, lineHeight: 16 },
});
