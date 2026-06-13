import { useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import { colors } from '../../theme/colors';
import { PIE_COLORS } from './chart-colors';

type Item = { name: string; value: number };

type Props = {
  data: Item[];
};

const CHART_HEIGHT = 240;
const OUTER_RADIUS = 84;
const INNER_RADIUS = 52;

export function StatusDistributionChart({ data }: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const chartWidth = Math.min(screenWidth - 64, 360);

  const filtered = useMemo(() => data.filter((d) => d.value > 0), [data]);
  const total = filtered.reduce((s, d) => s + d.value, 0);

  const pieData = useMemo(
    () =>
      filtered.map((row, i) => ({
        value: row.value,
        color: PIE_COLORS[i % PIE_COLORS.length],
        text: row.name,
      })),
    [filtered],
  );

  if (total === 0) {
    return (
      <View style={[styles.chartBox, { height: CHART_HEIGHT }]}>
        <Text style={styles.empty}>No leads yet</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={[styles.chartBox, { height: CHART_HEIGHT }]}>
        <PieChart
          data={pieData}
          donut
          radius={OUTER_RADIUS}
          innerRadius={INNER_RADIUS}
          innerCircleColor={colors.card}
          sectionAutoFocus
          focusOnPress
          paddingAngle={2}
          showText={false}
          showValuesAsLabels={false}
          width={chartWidth}
          height={CHART_HEIGHT - 20}
        />
      </View>
      <View style={styles.legend}>
        {filtered.map((row, i) => (
          <View key={row.name} style={styles.legendItem}>
            <View
              style={[
                styles.legendSwatch,
                { backgroundColor: PIE_COLORS[i % PIE_COLORS.length] },
              ]}
            />
            <Text style={styles.legendText} numberOfLines={1}>
              {row.name}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  chartBox: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  empty: { fontSize: 13, color: colors.muted },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 4,
    paddingHorizontal: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '48%',
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 11,
    color: colors.muted,
    textTransform: 'capitalize',
    flexShrink: 1,
  },
});
