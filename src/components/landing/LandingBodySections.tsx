import type { ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type View as RNView,
} from 'react-native';
import type { LandingNavId } from './LandingHeader';
import {
  BENEFITS,
  FAQ,
  MODULES,
  STEPS,
  TESTIMONIALS,
  TRUST_ITEMS,
} from '../../lib/landing-content';
import type { PublicSiteSettings } from '../../lib/site-settings';
import { colors } from '../../theme/colors';
import { SectionHeading } from './SectionHeading';

type Props = {
  settings: PublicSiteSettings;
  attachSectionRef: (id: LandingNavId) => (node: RNView | null) => void;
  onSectionLayout?: (id: LandingNavId, event: LayoutChangeEvent) => void;
};

function SectionWrap({
  id,
  children,
  style,
  sectionRef,
  onSectionLayout,
}: {
  id: LandingNavId;
  children: ReactNode;
  style?: object;
  sectionRef: (node: RNView | null) => void;
  onSectionLayout?: (id: LandingNavId, event: LayoutChangeEvent) => void;
}) {
  return (
    <View
      ref={sectionRef}
      collapsable={false}
      style={style}
      onLayout={(e) => {
        if (e?.nativeEvent?.layout) onSectionLayout?.(id, e);
      }}
    >
      {children}
    </View>
  );
}

export function LandingBodySections({
  settings,
  attachSectionRef,
  onSectionLayout,
}: Props) {
  return (
    <>
      <View style={styles.trust}>
        <SectionHeading
          eyebrow="All-in-one workspace"
          title="Everything your sales team needs"
          description="One platform for leads, calls, follow-ups, team management, and reporting."
        />
        {TRUST_ITEMS.map((item) => (
          <View key={item} style={styles.trustItem}>
            <Text style={styles.check}>✓</Text>
            <Text style={styles.trustText}>{item}</Text>
          </View>
        ))}
      </View>

      <SectionWrap
        id="features"
        style={styles.section}
        sectionRef={attachSectionRef('features')}
        onSectionLayout={onSectionLayout}
      >
        <SectionHeading
          eyebrow="Core capabilities"
          title="A complete sales operating system"
        />
        {settings.features.map((f, i) => (
          <View key={`${f.title}-${i}`} style={styles.card}>
            <Text style={styles.cardTitle}>{f.title}</Text>
            <Text style={styles.cardBody}>{f.description}</Text>
          </View>
        ))}
      </SectionWrap>

      <View style={styles.benefitsSection}>
        <SectionHeading eyebrow="Why teams switch" title="Built for Indian sales teams" />
        {BENEFITS.map((b) => (
          <View key={b.title} style={[styles.card, styles.cardSpaced]}>
            <Text style={styles.cardTitle}>{b.title}</Text>
            <Text style={styles.cardBody}>{b.body}</Text>
          </View>
        ))}
      </View>

      <SectionWrap
        id="modules"
        style={styles.section}
        sectionRef={attachSectionRef('modules')}
        onSectionLayout={onSectionLayout}
      >
        <SectionHeading eyebrow="Inside the product" title="Six modules. One workflow." />
        {MODULES.map((m, i) => (
          <View key={m.name} style={[styles.card, styles.cardSpaced]}>
            <Text style={styles.moduleTag}>Module {i + 1}</Text>
            <Text style={styles.cardTitle}>{m.name}</Text>
            <Text style={styles.cardBody}>{m.desc}</Text>
          </View>
        ))}
      </SectionWrap>

      <SectionWrap
        id="how-it-works"
        style={styles.darkSection}
        sectionRef={attachSectionRef('how-it-works')}
        onSectionLayout={onSectionLayout}
      >
        <SectionHeading eyebrow="Simple rollout" title="How it works" dark />
        {STEPS.map((s) => (
          <View key={s.step} style={[styles.stepCard, styles.cardSpaced]}>
            <Text style={styles.stepNum}>{s.step}</Text>
            <Text style={styles.stepTitle}>{s.title}</Text>
            <Text style={styles.stepBody}>{s.body}</Text>
          </View>
        ))}
      </SectionWrap>

      <SectionWrap
        id="testimonials"
        style={styles.section}
        sectionRef={attachSectionRef('testimonials')}
        onSectionLayout={onSectionLayout}
      >
        <SectionHeading eyebrow="Customer stories" title="Loved by sales-led teams" />
        {TESTIMONIALS.map((t) => (
          <View key={t.name} style={[styles.card, styles.cardSpaced]}>
            <Text style={styles.cardBody}>&ldquo;{t.quote}&rdquo;</Text>
            <Text style={[styles.cardTitle, styles.quoteName]}>{t.name}</Text>
            <Text style={styles.cardBody}>{t.role}</Text>
          </View>
        ))}
      </SectionWrap>

      <SectionWrap
        id="faq"
        style={styles.faqSection}
        sectionRef={attachSectionRef('faq')}
        onSectionLayout={onSectionLayout}
      >
        <SectionHeading eyebrow="Support" title="Frequently asked questions" />
        {FAQ.map((item) => (
          <View key={item.q} style={[styles.card, styles.cardSpaced]}>
            <Text style={styles.cardTitle}>{item.q}</Text>
            <Text style={styles.cardBody}>{item.a}</Text>
          </View>
        ))}
      </SectionWrap>
    </>
  );
}

const styles = StyleSheet.create({
  section: { paddingVertical: 48, paddingHorizontal: 20, backgroundColor: colors.background },
  trust: {
    paddingVertical: 40,
    paddingHorizontal: 20,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  trustItem: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  check: { color: colors.accent, marginRight: 10, fontWeight: '700' },
  trustText: { fontSize: 14, fontWeight: '500', color: colors.foreground },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    padding: 18,
    marginTop: 14,
  },
  cardSpaced: { marginTop: 14 },
  cardTitle: { fontSize: 17, fontWeight: '600', color: colors.foreground },
  cardBody: { marginTop: 6, fontSize: 14, lineHeight: 20, color: colors.muted },
  benefitsSection: {
    paddingVertical: 48,
    paddingHorizontal: 20,
    backgroundColor: colors.card,
  },
  moduleTag: { fontSize: 10, fontWeight: '700', color: colors.accent },
  darkSection: {
    paddingVertical: 48,
    paddingHorizontal: 20,
    backgroundColor: colors.sidebar,
  },
  stepCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 18,
  },
  stepNum: { fontSize: 28, fontWeight: '700', color: colors.accentSoft },
  stepTitle: { marginTop: 8, fontSize: 17, fontWeight: '600', color: colors.white },
  stepBody: { marginTop: 6, fontSize: 14, color: 'rgba(255,255,255,0.7)' },
  quoteName: { marginTop: 12 },
  faqSection: {
    paddingVertical: 48,
    paddingHorizontal: 20,
    backgroundColor: colors.card,
  },
});
