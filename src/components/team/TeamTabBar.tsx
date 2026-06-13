import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';

export type TeamTab = 'employees' | 'roles' | 'admin-access';

type TabDef = { key: TeamTab; label: string };

type Props = {
  tabs: TabDef[];
  active: TeamTab;
  onChange: (tab: TeamTab) => void;
};

export function TeamTabBar({ tabs, active, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      {tabs.map((t) => {
        const on = active === t.key;
        return (
          <Pressable
            key={t.key}
            style={[styles.tab, on && styles.tabOn]}
            onPress={() => onChange(t.key)}
          >
            <Text style={[styles.tabText, on && styles.tabTextOn]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
    marginBottom: 12,
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },
  tabOn: { borderBottomColor: colors.accent },
  tabText: { fontSize: 13, fontWeight: '600', color: colors.muted },
  tabTextOn: { color: colors.accent },
});
