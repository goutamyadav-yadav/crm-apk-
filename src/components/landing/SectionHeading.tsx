import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';

type Props = {
  eyebrow: string;
  title: string;
  description?: string;
  dark?: boolean;
  align?: 'center' | 'left';
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  dark = false,
  align = 'center',
}: Props) {
  return (
    <View style={[styles.wrap, align === 'center' && styles.center]}>
      <Text style={[styles.eyebrow, dark && styles.eyebrowDark]}>{eyebrow}</Text>
      <Text style={[styles.title, dark && styles.titleDark]}>{title}</Text>
      {description ? (
        <Text style={[styles.desc, dark && styles.descDark]}>{description}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { maxWidth: 560 },
  center: { alignSelf: 'center', alignItems: 'center' },
  eyebrow: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: colors.accent,
  },
  eyebrowDark: { color: colors.accentSoft },
  title: {
    marginTop: 10,
    fontSize: 26,
    fontWeight: '700',
    color: colors.foreground,
    lineHeight: 32,
  },
  titleDark: { color: colors.white },
  desc: {
    marginTop: 12,
    fontSize: 15,
    lineHeight: 22,
    color: colors.muted,
    textAlign: 'center',
  },
  descDark: { color: 'rgba(255,255,255,0.75)' },
});
