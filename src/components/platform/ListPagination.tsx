import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';

type Props = {
  page: number;
  pages: number;
  total: number;
  limit?: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
  itemLabel?: string;
};

function getVisiblePages(
  current: number,
  total: number,
): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const items: (number | 'ellipsis')[] = [1];
  if (current > 3) items.push('ellipsis');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) items.push(i);
  if (current < total - 2) items.push('ellipsis');
  if (total > 1) items.push(total);
  return items;
}

export function ListPagination({
  page,
  pages,
  total,
  limit = 10,
  onPageChange,
  disabled = false,
  itemLabel = 'entries',
}: Props) {
  if (total <= 0) return null;

  const perPage = Math.max(1, limit);
  const safePages = Math.max(1, pages);
  const safePage = Math.min(Math.max(1, page), safePages);
  const from = (safePage - 1) * perPage + 1;
  const to = Math.min(safePage * perPage, total);
  const pageNumbers = getVisiblePages(safePage, safePages);

  return (
    <View style={[styles.wrap, disabled && styles.wrapDisabled]}>
      <View style={styles.summaryRow}>
        <Text style={styles.summary}>
          Showing{' '}
          <Text style={styles.summaryStrong}>
            {from}–{to}
          </Text>{' '}
          of <Text style={styles.summaryStrong}>{total}</Text> {itemLabel}
        </Text>
        <Text style={styles.pageMeta}>
          Page {safePage} of {safePages} · {perPage} per page
        </Text>
      </View>

      {safePages > 1 ? (
        <View style={styles.controls}>
          <Pressable
            style={[styles.navBtn, safePage <= 1 && styles.btnDisabled]}
            disabled={disabled || safePage <= 1}
            onPress={() => onPageChange(safePage - 1)}
          >
            <Text
              style={[
                styles.navBtnText,
                safePage <= 1 && styles.navBtnTextDisabled,
              ]}
            >
              ← Prev
            </Text>
          </Pressable>

          <View style={styles.pageNums}>
            {pageNumbers.map((item, idx) =>
              item === 'ellipsis' ? (
                <Text key={`e-${idx}`} style={styles.ellipsis}>
                  …
                </Text>
              ) : (
                <Pressable
                  key={item}
                  style={[
                    styles.pageBtn,
                    item === safePage && styles.pageBtnActive,
                  ]}
                  disabled={disabled || item === safePage}
                  onPress={() => onPageChange(item)}
                >
                  <Text
                    style={[
                      styles.pageBtnText,
                      item === safePage && styles.pageBtnTextActive,
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              ),
            )}
          </View>

          <Pressable
            style={[styles.navBtn, safePage >= safePages && styles.btnDisabled]}
            disabled={disabled || safePage >= safePages}
            onPress={() => onPageChange(safePage + 1)}
          >
            <Text
              style={[
                styles.navBtnText,
                safePage >= safePages && styles.navBtnTextDisabled,
              ]}
            >
              Next →
            </Text>
          </Pressable>
        </View>
      ) : (
        <Text style={styles.singlePageHint}>
          All {itemLabel} fit on one page.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 8,
    marginHorizontal: -16,
    marginBottom: -16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
    backgroundColor: 'rgba(243, 248, 247, 0.85)',
    gap: 12,
  },
  wrapDisabled: { opacity: 0.55 },
  summaryRow: { gap: 4 },
  summary: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  summaryStrong: { fontWeight: '600', color: colors.foreground },
  pageMeta: { fontSize: 12, color: colors.muted },
  singlePageHint: {
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  navBtn: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    minHeight: 36,
    justifyContent: 'center',
  },
  navBtnText: { fontSize: 12, fontWeight: '600', color: colors.foreground },
  navBtnTextDisabled: { color: colors.muted },
  btnDisabled: { opacity: 0.45 },
  pageNums: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  pageBtn: {
    minWidth: 36,
    minHeight: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  pageBtnActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
  },
  pageBtnText: { fontSize: 12, fontWeight: '600', color: colors.foreground },
  pageBtnTextActive: { color: colors.white },
  ellipsis: {
    fontSize: 14,
    color: colors.muted,
    paddingHorizontal: 4,
    minWidth: 24,
    textAlign: 'center',
  },
});
