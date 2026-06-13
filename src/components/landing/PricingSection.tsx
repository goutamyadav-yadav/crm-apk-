import { useEffect, useState } from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  fetchLandingPlans,
  formatPlanPrice,
  planCtaLabel,
  planDurationLabel,
  planHighlights,
  type LandingPlan,
} from '../../lib/landing-plans';
import { colors } from '../../theme/colors';
import { SectionHeading } from './SectionHeading';

const CARD_WIDTH = Math.min(300, Dimensions.get('window').width - 48);
const CARD_GAP = 16;

type Props = {
  onRegister: (planSlug?: string) => void;
  onLogin: () => void;
  onContentReady?: () => void;
};

function PlanCard({
  plan,
  onRegister,
}: {
  plan: LandingPlan;
  onRegister: (slug?: string) => void;
}) {
  const featured = plan.featuredOnLanding || plan.isDefault;
  const highlights = planHighlights(plan);
  const ctaLabel = planCtaLabel(plan);

  return (
    <View style={[styles.card, featured && styles.cardFeatured]}>
      {featured ? (
        <View style={styles.badgeWrap}>
          <Text style={styles.badge}>POPULAR</Text>
        </View>
      ) : (
        <View style={styles.badgeSpacer} />
      )}

      <Text style={styles.planName}>{plan.name}</Text>
      {plan.tagline ? <Text style={styles.tagline}>{plan.tagline}</Text> : null}

      <Text style={styles.price}>
        {plan.pricePaise === 0 ? 'Free' : formatPlanPrice(plan.pricePaise, plan.currency)}
      </Text>
      <Text style={styles.priceMeta}>
        {plan.pricePaise === 0
          ? 'Get started'
          : planDurationLabel(plan.durationDays)}
        {plan.trialDays > 0 ? ` · ${plan.trialDays}-day trial` : ''}
      </Text>

      <View style={styles.highlights}>
        {highlights.map((line) => (
          <View key={line} style={styles.highlightRow}>
            <Text style={styles.check}>✓</Text>
            <Text style={styles.highlightText}>{line}</Text>
          </View>
        ))}
      </View>

      <Pressable
        style={[styles.planCta, !featured && styles.planCtaOutline]}
        onPress={() => onRegister(plan.slug)}
      >
        <Text style={[styles.planCtaText, !featured && styles.planCtaTextOutline]}>
          {ctaLabel}
        </Text>
      </Pressable>
    </View>
  );
}

function SkeletonCard() {
  return <View style={[styles.card, styles.skeleton]} />;
}

export function PricingSection({ onRegister, onLogin, onContentReady }: Props) {
  const [plans, setPlans] = useState<LandingPlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetchLandingPlans().then((data) => {
      setPlans(data);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!loading) {
      requestAnimationFrame(() => onContentReady?.());
    }
  }, [loading, plans.length, onContentReady]);

  return (
    <View style={styles.section}>
      <SectionHeading
        eyebrow="Pricing"
        title="Plans that scale with your team"
        description="Choose a plan built in the platform console. Start with a trial, upgrade when your pipeline grows."
      />

      {loading ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.carousel}
          style={styles.carouselScroll}
        >
          {[1, 2, 3].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </ScrollView>
      ) : plans.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            Plans will appear here once you add them in{' '}
            <Text style={styles.emptyBold}>Platform → Plans</Text> and turn{' '}
            <Text style={styles.emptyBold}>Landing ON</Text> for each plan.
          </Text>
          <Pressable style={styles.emptyCta} onPress={onLogin}>
            <Text style={styles.emptyCtaText}>Sign in to get started</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={CARD_WIDTH + CARD_GAP}
          snapToAlignment="start"
          contentContainerStyle={styles.carousel}
          style={styles.carouselScroll}
        >
          {plans.map((plan) => (
            <PlanCard
              key={plan._id}
              plan={plan}
              onRegister={onRegister}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingTop: 48,
    paddingBottom: 40,
    backgroundColor: colors.background,
  },
  carouselScroll: { marginTop: 28 },
  carousel: {
    paddingHorizontal: 20,
    gap: CARD_GAP,
    paddingBottom: 8,
  },
  card: {
    width: CARD_WIDTH,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    paddingHorizontal: 22,
    paddingBottom: 22,
    paddingTop: 20,
    minHeight: 380,
    shadowColor: '#1a3d38',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 3,
  },
  cardFeatured: {
    borderColor: colors.accent,
    borderWidth: 2,
    shadowColor: colors.accent,
    shadowOpacity: 0.14,
    elevation: 5,
  },
  skeleton: {
    backgroundColor: colors.card,
    opacity: 0.6,
  },
  badgeWrap: {
    position: 'absolute',
    top: -11,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  badgeSpacer: { height: 8 },
  badge: {
    backgroundColor: colors.accent,
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    overflow: 'hidden',
  },
  planName: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.foreground,
    marginTop: 4,
  },
  tagline: {
    marginTop: 8,
    fontSize: 14,
    color: colors.muted,
    lineHeight: 20,
  },
  price: {
    marginTop: 20,
    fontSize: 32,
    fontWeight: '700',
    color: colors.foreground,
    letterSpacing: -0.5,
  },
  priceMeta: {
    marginTop: 4,
    fontSize: 12,
    color: colors.muted,
  },
  highlights: {
    marginTop: 18,
    flex: 1,
    gap: 10,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  check: {
    color: colors.accent,
    fontWeight: '700',
    fontSize: 14,
    marginRight: 8,
    lineHeight: 20,
  },
  highlightText: {
    flex: 1,
    fontSize: 14,
    color: colors.muted,
    lineHeight: 20,
  },
  planCta: {
    marginTop: 20,
    backgroundColor: colors.accent,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  planCtaOutline: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  planCtaText: {
    color: colors.white,
    fontWeight: '600',
    fontSize: 14,
  },
  planCtaTextOutline: {
    color: colors.foreground,
  },
  empty: {
    marginTop: 28,
    marginHorizontal: 20,
    padding: 28,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 22,
  },
  emptyBold: { fontWeight: '600', color: colors.foreground },
  emptyCta: {
    marginTop: 20,
    backgroundColor: colors.accent,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  emptyCtaText: { color: colors.white, fontWeight: '600', fontSize: 14 },
});
