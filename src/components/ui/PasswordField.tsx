import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors } from '../../theme/colors';

type Props = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
};

export function PasswordField({
  label,
  value,
  onChangeText,
  placeholder = 'Enter your password',
  error,
  required,
}: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.wrap}>
      {label ? (
        <View style={styles.labelRow}>
          <Text style={styles.label}>
            {label}
            {required ? <Text style={styles.star}> *</Text> : null}
          </Text>
        </View>
      ) : null}
      <View style={styles.inputWrap}>
        <TextInput
          style={[styles.input, error ? styles.inputError : null]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#9ca3af"
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Pressable
          onPress={() => setVisible((v) => !v)}
          style={styles.showBtn}
          hitSlop={8}
        >
          <Text style={styles.showText}>{visible ? 'Hide' : 'Show'}</Text>
        </Pressable>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 4 },
  labelRow: { flexDirection: 'row', marginBottom: 6 },
  label: { fontSize: 12, fontWeight: '500', color: colors.muted },
  star: { color: colors.danger },
  inputWrap: { position: 'relative' },
  input: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.inputFill,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    paddingRight: 56,
    fontSize: 14,
    color: colors.foreground,
  },
  inputError: { borderColor: colors.danger },
  showBtn: { position: 'absolute', right: 10, top: 12 },
  showText: { fontSize: 12, fontWeight: '500', color: colors.muted },
  error: { marginTop: 4, fontSize: 12, color: colors.danger },
});
