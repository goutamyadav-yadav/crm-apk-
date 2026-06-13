import { useCallback, useEffect, useRef, useState } from 'react';
import {
  InteractionManager,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type View as RNView,
} from 'react-native';
import {
  useFocusEffect,
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { HeroSection } from '../components/landing/HeroSection';
import type { LandingNavId } from '../components/landing/LandingHeader';
import { LandingHeader } from '../components/landing/LandingHeader';
import { LandingBodySections } from '../components/landing/LandingBodySections';
import { LandingContactSection } from '../components/landing/LandingContactSection';
import { LandingFooter } from '../components/landing/LandingFooter';
import { PricingSection } from '../components/landing/PricingSection';
import { measureLayoutRelativeTo } from '../lib/landing-scroll';
import {
  DEFAULT_SITE_SETTINGS,
  fetchPublicSiteSettings,
  type PublicSiteSettings,
} from '../lib/site-settings';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';

/** Page order top → bottom (matches web: pricing before features). */
const SECTION_DOM_ORDER: LandingNavId[] = [
  'pricing',
  'features',
  'modules',
  'how-it-works',
  'testimonials',
  'faq',
  'contact',
];

const SCROLL_LOCK_MS = 900;

export function LandingScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'Landing'>>();
  const scrollRef = useRef<ScrollView>(null);
  const contentRef = useRef<RNView>(null);
  const scrollYRef = useRef(0);
  const headerInsetRef = useRef(100);
  const sectionRefs = useRef<Partial<Record<LandingNavId, RNView>>>({});
  const sectionOffsets = useRef<Partial<Record<LandingNavId, number>>>({});
  /** While true, onScroll must not override nav highlight from a tap */
  const scrollLockRef = useRef<LandingNavId | null>(null);
  const scrollLockTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [settings, setSettings] = useState<PublicSiteSettings>(DEFAULT_SITE_SETTINGS);
  const [activeSectionId, setActiveSectionId] = useState<LandingNavId | null>(null);

  useEffect(() => {
    void fetchPublicSiteSettings().then(setSettings);
  }, []);

  useEffect(
    () => () => {
      if (scrollLockTimer.current) clearTimeout(scrollLockTimer.current);
    },
    [],
  );

  const sectionRefCallbacks = useRef<
    Partial<Record<LandingNavId, (node: RNView | null) => void>>
  >({});

  const attachSectionRef = useCallback((id: LandingNavId) => {
    if (!sectionRefCallbacks.current[id]) {
      sectionRefCallbacks.current[id] = (node: RNView | null) => {
        if (node) sectionRefs.current[id] = node;
        else delete sectionRefs.current[id];
      };
    }
    return sectionRefCallbacks.current[id]!;
  }, []);

  const lockScrollHighlight = useCallback((id: LandingNavId) => {
    scrollLockRef.current = id;
    setActiveSectionId(id);
    if (scrollLockTimer.current) clearTimeout(scrollLockTimer.current);
    scrollLockTimer.current = setTimeout(() => {
      scrollLockRef.current = null;
      scrollLockTimer.current = null;
    }, SCROLL_LOCK_MS);
  }, []);

  const remeasureSection = useCallback((sectionId: LandingNavId) => {
    const target = sectionRefs.current[sectionId];
    const content = contentRef.current;
    if (!target || !content) return Promise.resolve(null);
    return measureLayoutRelativeTo(target, content)
      .then((y) => {
        sectionOffsets.current[sectionId] = y;
        return y;
      })
      .catch(() => null);
  }, []);

  const remeasureAllSections = useCallback(() => {
    void InteractionManager.runAfterInteractions(() => {
      for (const id of SECTION_DOM_ORDER) {
        void remeasureSection(id);
      }
    });
  }, [remeasureSection]);

  const scrollToY = useCallback((y: number) => {
    scrollRef.current?.scrollTo({
      y: Math.max(0, y - headerInsetRef.current),
      animated: true,
    });
  }, []);

  const scrollTo = useCallback(
    (sectionId: LandingNavId) => {
      lockScrollHighlight(sectionId);

      const run = async () => {
        let y = sectionOffsets.current[sectionId];
        if (typeof y !== 'number') {
          y = (await remeasureSection(sectionId)) ?? undefined;
        }
        if (typeof y !== 'number') {
          await new Promise((r) => requestAnimationFrame(() => r(undefined)));
          y = (await remeasureSection(sectionId)) ?? undefined;
        }
        if (typeof y === 'number') {
          scrollToY(y);
        }
      };

      void run();
    },
    [lockScrollHighlight, remeasureSection, scrollToY],
  );

  const onNavPress = useCallback(
    (sectionId: LandingNavId) => scrollTo(sectionId),
    [scrollTo],
  );

  useFocusEffect(
    useCallback(() => {
      const target = route.params?.scrollTo;
      if (!target) return;
      navigation.setParams({ scrollTo: undefined });
      if (target === 'hero') {
        scrollLockRef.current = null;
        setActiveSectionId(null);
        scrollRef.current?.scrollTo({ y: 0, animated: true });
        return;
      }
      scrollTo(target);
    }, [navigation, route.params?.scrollTo, scrollTo]),
  );

  const onLogin = useCallback(() => {
    navigation.navigate('Login');
  }, [navigation]);

  const onRegister = useCallback(
    (planSlug?: string) => {
      navigation.navigate('Register', planSlug ? { planSlug } : undefined);
    },
    [navigation],
  );

  const updateActiveFromScroll = useCallback(() => {
    const scrollY = scrollYRef.current + headerInsetRef.current;
    let current: LandingNavId = SECTION_DOM_ORDER[0];
    for (const id of SECTION_DOM_ORDER) {
      const top = sectionOffsets.current[id];
      if (top !== undefined && scrollY >= top - 24) {
        current = id;
      }
    }
    setActiveSectionId((prev) => (prev === current ? prev : current));
  }, []);

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetY = e?.nativeEvent?.contentOffset?.y;
      if (typeof offsetY !== 'number') return;
      scrollYRef.current = offsetY;
      if (scrollLockRef.current) {
        setActiveSectionId(scrollLockRef.current);
        return;
      }
      updateActiveFromScroll();
    },
    [updateActiveFromScroll],
  );

  const onMomentumScrollEnd = useCallback(() => {
    if (scrollLockRef.current) {
      setActiveSectionId(scrollLockRef.current);
      return;
    }
    updateActiveFromScroll();
  }, [updateActiveFromScroll]);

  useEffect(() => {
    remeasureAllSections();
  }, [settings, remeasureAllSections]);

  const handleSectionLayout = useCallback(
    (id: LandingNavId, event?: LayoutChangeEvent) => {
      const y = event?.nativeEvent?.layout?.y;
      if (typeof y === 'number') {
        sectionOffsets.current[id] = y;
      }
      void remeasureSection(id);
    },
    [remeasureSection],
  );

  const bindSection = useCallback(
    (id: LandingNavId) => ({
      ref: attachSectionRef(id),
      collapsable: false as const,
      onLayout: (e: LayoutChangeEvent) => handleSectionLayout(id, e),
    }),
    [attachSectionRef, handleSectionLayout],
  );

  return (
    <View style={styles.root}>
      <View
        onLayout={(e) => {
          const h = e?.nativeEvent?.layout?.height;
          if (typeof h === 'number' && h > 0) {
            headerInsetRef.current = h;
          }
        }}
      >
        <LandingHeader
          activeSectionId={activeSectionId}
          onLogin={onLogin}
          onNavPress={onNavPress}
        />
      </View>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        onMomentumScrollEnd={onMomentumScrollEnd}
        scrollEventThrottle={16}
      >
        <View
          ref={contentRef}
          collapsable={false}
          onLayout={() => {
            void remeasureAllSections();
          }}
        >
          <View
            collapsable={false}
            onLayout={() => {
              void remeasureAllSections();
            }}
          >
            <HeroSection settings={settings} onGetStarted={() => onRegister()} />
          </View>
          <View {...bindSection('pricing')}>
            <PricingSection
              onRegister={onRegister}
              onLogin={onLogin}
              onContentReady={remeasureAllSections}
            />
          </View>
          <LandingBodySections
            settings={settings}
            attachSectionRef={attachSectionRef}
            onSectionLayout={(id, e) => handleSectionLayout(id, e)}
          />
          <View {...bindSection('contact')}>
            <LandingContactSection
              onLogin={onLogin}
              onScrollToHero={() => {
                scrollLockRef.current = null;
                setActiveSectionId(null);
                scrollRef.current?.scrollTo({ y: 0, animated: true });
              }}
            />
          </View>
          <LandingFooter
            onLogin={onLogin}
            onContact={() => scrollTo('contact')}
            onNavigateSection={onNavPress}
            onPrivacy={() => navigation.navigate('Privacy')}
            onTerms={() => navigation.navigate('Terms')}
            onHome={() => {
              scrollRef.current?.scrollTo({ y: 0, animated: true });
            }}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 24 },
});
