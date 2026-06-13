import { useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { colors } from '../../theme/colors';
import { BAR_COLOR, GRID_COLOR } from './chart-colors';

type Props = {
  data: { label: string; leads: number }[];
};

const CHART_HEIGHT = 240;

export function MonthlyLeadsChart({ data }: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const chartWidth = Math.min(screenWidth - 64, 400);

  const chartData = useMemo(() => {
    if (!data.length) return [];
    const barCount = data.length;
    const spacing = 12;
    const available = chartWidth - 48;
    const barWidth = Math.min(
      32,
      Math.max(14, Math.floor((available - spacing * (barCount - 1)) / barCount)),
    );
    return data.map((row) => ({
      value: row.leads,
      label: row.label,
      frontColor: BAR_COLOR,
      topLabelComponent: () => (
        <Text style={styles.barTopLabel}>{row.leads}</Text>
      ),
    }));
  }, [data, chartWidth]);

  const maxValue = useMemo(() => {
    const m = Math.max(...data.map((d) => d.leads), 0);
    return m <= 0 ? 4 : Math.ceil(m * 1.15);
  }, [data]);

  if (!data.length) {
    return (
      <View style={[styles.chartBox, { height: CHART_HEIGHT }]}>
        <Text style={styles.empty}>No monthly data</Text>
      </View>
    );
  }

  const barCount = chartData.length;
  const spacing = 12;
  const barWidth = Math.min(
    32,
    Math.max(
      14,
      Math.floor((chartWidth - 48 - spacing * (barCount - 1)) / barCount),
    ),
  );

  return (
    <View style={[styles.chartBox, { height: CHART_HEIGHT }]}>
      <BarChart
        data={chartData}
        width={chartWidth}
        height={CHART_HEIGHT - 8}
        barWidth={barWidth}
        spacing={spacing}
        roundedTop
        roundedBottom={0}
        maxValue={maxValue}
        noOfSections={4}
        yAxisColor={GRID_COLOR}
        xAxisColor={GRID_COLOR}
        yAxisThickness={1}
        xAxisThickness={1}
        rulesType="dashed"
        rulesColor={GRID_COLOR}
        dashWidth={3}
        dashGap={4}
        yAxisTextStyle={styles.axisText}
        xAxisLabelTextStyle={styles.axisText}
        initialSpacing={8}
        endSpacing={8}
        isAnimated
        animationDuration={400}
        barBorderRadius={6}
        frontColor={BAR_COLOR}
        yAxisLabelWidth={32}
        formatYLabel={(v) => String(Math.round(Number(v)))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  chartBox: {
    width: '100%',
    alignItems: 'center',
    overflow: 'hidden',
  },
  empty: { fontSize: 13, color: colors.muted },
  axisText: {
    fontSize: 10,
    color: colors.muted,
  },
  barTopLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: colors.muted,
    marginBottom: 2,
  },
});
