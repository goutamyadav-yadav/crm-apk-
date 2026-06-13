import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  planUsageHint,
  rupees,
  showOnLanding,
} from '../../lib/platform-plans-form';
import type { PlatformPlan } from '../../lib/platform-types';
import { colors } from '../../theme/colors';

type Props = {
  plan: PlatformPlan;
  busy: boolean;
  onToggleLanding: (plan: PlatformPlan) => void;
  onEdit: (plan: PlatformPlan) => void;
  onToggleActive: (plan: PlatformPlan) => void;
  onMakeDefault: (plan: PlatformPlan) => void;
  onDelete: (plan: PlatformPlan) => void;
};

export function PlanCard({
  plan: p,
  busy,
  onToggleLanding,
  onEdit,
  onToggleActive,
  onMakeDefault,
  onDelete,
}: Props) {
  const landing = showOnLanding(p);
  const usage = planUsageHint(p);

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{p.name}</Text>
            {p.isDefault ? (
              <View style={styles.defaultBadge}>
                <Text style={styles.defaultBadgeText}>Default</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.slug}>{p.slug}</Text>
          {p.tagline ? <Text style={styles.tagline}>{p.tagline}</Text> : null}
        </View>
        <View style={styles.badges}>
          <View
            style={[styles.statusBadge, p.isActive ? styles.activeBadge : styles.inactiveBadge]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                p.isActive ? styles.activeBadgeText : styles.inactiveBadgeText,
              ]}
            >
              {p.isActive ? 'Active' : 'Inactive'}
            </Text>
          </View>
          {landing ? (
            <View style={styles.landingBadge}>
              <Text style={styles.landingBadgeText}>
                On landing{p.featuredOnLanding ? ' · Featured' : ''}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <View>
        <Text style={styles.price}>{rupees(p.pricePaise)}</Text>
        <Text style={styles.billing}>
          per {p.durationDays} days · {p.trialDays}d trial
        </Text>
      </View>

      <View style={styles.limits}>
        <Text style={styles.limitLine}>
          {p.maxUsers === 0
            ? 'Unlimited users'
            : `Up to ${p.maxUsers} users (incl. admin)`}
        </Text>
        <Text style={styles.limitLine}>
          {p.maxLeadsPerPeriod === 0
            ? 'Unlimited leads'
            : `${p.maxLeadsPerPeriod.toLocaleString()} leads / period`}
        </Text>
        {p.usage?.inUse ? (
          <Text style={styles.usageWarn}>In use: {usage}</Text>
        ) : (
          <Text style={styles.usageSafe}>
            Not linked to any customer yet — safe to delete
          </Text>
        )}
      </View>

      <View style={styles.actions}>
        <Pressable
          style={[
            styles.actionBtn,
            landing ? styles.actionPrimary : styles.actionSecondary,
            (busy || !p.isActive) && styles.actionDisabled,
          ]}
          disabled={busy || !p.isActive}
          onPress={() => onToggleLanding(p)}
        >
          <Text
            style={[
              styles.actionBtnText,
              landing ? styles.actionPrimaryText : styles.actionSecondaryText,
            ]}
          >
            Landing {landing ? 'ON' : 'OFF'}
          </Text>
        </Pressable>
        <Pressable
          style={[styles.actionBtn, styles.actionSecondary]}
          onPress={() => onEdit(p)}
        >
          <Text style={[styles.actionBtnText, styles.actionSecondaryText]}>Edit</Text>
        </Pressable>
        <Pressable
          style={[styles.actionBtn, styles.actionSecondary, busy && styles.actionDisabled]}
          disabled={busy}
          onPress={() => onToggleActive(p)}
        >
          <Text style={[styles.actionBtnText, styles.actionSecondaryText]}>
            {p.isActive ? 'Deactivate' : 'Activate'}
          </Text>
        </Pressable>
        {!p.isDefault ? (
          <Pressable
            style={[styles.actionBtn, styles.actionSecondary, busy && styles.actionDisabled]}
            disabled={busy}
            onPress={() => onMakeDefault(p)}
          >
            <Text style={[styles.actionBtnText, styles.actionSecondaryText]}>
              Make default
            </Text>
          </Pressable>
        ) : null}
        {p.isActive ? (
          <Pressable
            style={[
              styles.actionBtn,
              styles.actionDanger,
              (busy || p.usage?.inUse) && styles.actionDisabled,
            ]}
            disabled={busy || Boolean(p.usage?.inUse)}
            onPress={() => {
              if (p.usage?.inUse) {
                Alert.alert(
                  'Cannot delete',
                  `"${p.name}" cannot be deleted — ${usage}. You can deactivate it to hide from new signups.`,
                );
                return;
              }
              Alert.alert(
                'Delete plan',
                `Delete "${p.name}"? It will be hidden from new signups and upgrades.`,
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => onDelete(p) },
                ],
              );
            }}
          >
            <Text style={[styles.actionBtnText, styles.actionDangerText]}>
              Delete plan
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 16,
    gap: 12,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  headText: { flex: 1 },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  title: { fontSize: 17, fontWeight: '600', color: colors.foreground },
  defaultBadge: {
    backgroundColor: 'rgba(45, 157, 140, 0.12)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  defaultBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  slug: { fontSize: 12, color: colors.muted, marginTop: 2 },
  tagline: { fontSize: 12, color: colors.muted, marginTop: 4 },
  badges: { alignItems: 'flex-end', gap: 6 },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
  },
  activeBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  inactiveBadge: {
    backgroundColor: colors.background,
    borderColor: colors.cardBorder,
  },
  statusBadgeText: { fontSize: 11, fontWeight: '600' },
  activeBadgeText: { color: '#047857' },
  inactiveBadgeText: { color: colors.muted },
  landingBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: 'rgba(45, 157, 140, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(45, 157, 140, 0.2)',
  },
  landingBadgeText: { fontSize: 10, color: colors.accent, fontWeight: '600' },
  price: { fontSize: 24, fontWeight: '700', color: colors.foreground },
  billing: { fontSize: 12, color: colors.muted, marginTop: 2 },
  limits: { gap: 2 },
  limitLine: { fontSize: 12, color: colors.muted },
  usageWarn: { fontSize: 12, color: '#b45309', marginTop: 6 },
  usageSafe: { fontSize: 12, color: '#047857', marginTop: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  actionBtn: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
  },
  actionPrimary: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  actionSecondary: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
  },
  actionDanger: {
    backgroundColor: 'rgba(196, 92, 92, 0.12)',
    borderColor: 'rgba(196, 92, 92, 0.35)',
  },
  actionDisabled: { opacity: 0.45 },
  actionBtnText: { fontSize: 12, fontWeight: '600' },
  actionPrimaryText: { color: colors.white },
  actionSecondaryText: { color: colors.foreground },
  actionDangerText: { color: colors.danger },
});
