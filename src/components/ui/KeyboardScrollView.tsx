import { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Approx. back-link header row below safe area */
const HEADER_OFFSET = 56;

type Props = {
  children: ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
  bottomInset?: number;
  /** Override default header offset (login screens use safe-area only). */
  keyboardVerticalOffset?: number;
  /** Vertically center children when keyboard is closed. */
  centerContent?: boolean;
};

export function KeyboardScrollView({
  children,
  contentContainerStyle,
  bottomInset = 24,
  keyboardVerticalOffset,
  centerContent = false,
}: Props) {
  const insets = useSafeAreaInsets();
  const offset =
    keyboardVerticalOffset ??
    (Platform.OS === 'ios' ? insets.top + HEADER_OFFSET : HEADER_OFFSET);

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
      keyboardVerticalOffset={offset}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          centerContent && styles.centered,
          { paddingBottom: Math.max(insets.bottom, bottomInset) },
          contentContainerStyle,
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        bounces={false}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  centered: {
    justifyContent: 'center',
  },
});
