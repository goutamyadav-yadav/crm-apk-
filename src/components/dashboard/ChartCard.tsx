import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewProps } from 'react-native';
import { colors } from '../../theme/colors';

type Props = ViewProps & {
  title: string;
  children: ReactNode;
};

export function ChartCard({ title, children, style, ...rest }: Props) {
  return (
    <View style={[styles.card, style]} {...rest}>
      <Text style={styles.title}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 14,
    marginBottom: 16,
    minHeight: 300,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.foreground,
    marginBottom: 12,
  },
});
