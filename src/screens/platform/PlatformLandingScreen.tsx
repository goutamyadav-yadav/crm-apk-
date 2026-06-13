import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  errorCodes,
  isErrorWithCode,
  pick,
  types,
} from '@react-native-documents/picker';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FilterSelect } from '../../components/ui/FilterSelect';
import { TextField } from '../../components/ui/TextField';
import { PlatformShell } from '../../components/platform/PlatformShell';
import { useAuth } from '../../context/AuthContext';
import type { LandingConfig } from '../../lib/landing-config';
import {
  resolveHeroVideoUrl,
  type SiteSettingsFull,
  type VideoProvider,
} from '../../lib/site-settings';
import type { PlatformStackParamList } from '../../navigation/platform-types';
import { apiJson, apiUpload, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

type Props = NativeStackScreenProps<PlatformStackParamList, 'Landing'>;

const MAX_VIDEO_BYTES = 80 * 1024 * 1024;

const PROVIDERS: { value: VideoProvider; label: string }[] = [
  { value: 'self-hosted', label: 'Self-hosted (MP4 URL)' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'vimeo', label: 'Vimeo' },
];

type PickedVideo = {
  uri: string;
  name: string;
  type: string;
  size: number;
};

type HeroVideoUploadResponse = {
  url: string;
  heroVideoUrl: string;
  filename: string;
  size: number;
  settings: SiteSettingsFull;
};

function CheckRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Pressable style={styles.checkRow} onPress={() => onChange(!checked)}>
      <View style={[styles.checkBox, checked && styles.checkBoxOn]}>
        {checked ? <Text style={styles.checkMark}>✓</Text> : null}
      </View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Pressable>
  );
}

export function PlatformLandingScreen({ navigation }: Props) {
  const { logout } = useAuth();
  const [siteForm, setSiteForm] = useState<SiteSettingsFull | null>(null);
  const [pricingForm, setPricingForm] = useState<LandingConfig | null>(null);
  const [busy, setBusy] = useState(false);
  const [pricingBusy, setPricingBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pickedFile, setPickedFile] = useState<PickedVideo | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savedVideoMissing, setSavedVideoMissing] = useState(false);

  const load = useCallback(async () => {
    setErr(null);
    const [site, pricing] = await Promise.all([
      apiJson<SiteSettingsFull>('/platform/site-settings'),
      apiJson<LandingConfig>('/platform/landing-config'),
    ]);
    setSiteForm(site);
    setPricingForm(pricing);
    setSavedVideoMissing(false);
  }, []);

  useEffect(() => {
    setLoading(true);
    void load()
      .catch((e) =>
        setErr(e instanceof ApiError ? e.message : 'Failed to load settings'),
      )
      .finally(() => setLoading(false));
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    try {
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to refresh');
    } finally {
      setRefreshing(false);
    }
  }

  async function onSignOut() {
    await logout();
    navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Login' }] });
  }

  async function chooseVideo() {
    setErr(null);
    try {
      const [file] = await pick({
        type: [types.video],
        allowMultiSelection: false,
      });
      const size = file.size ?? 0;
      if (size > MAX_VIDEO_BYTES) {
        setErr('Video must be 80 MB or smaller.');
        return;
      }
      setPickedFile({
        uri: file.uri,
        name: file.name ?? 'video.mp4',
        type: file.type ?? 'video/mp4',
        size,
      });
    } catch (e) {
      if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) return;
      setErr('Could not pick video file.');
    }
  }

  async function onUploadVideo() {
    if (!pickedFile) {
      setErr('Choose a video file first.');
      return;
    }
    setUploading(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await apiUpload<HeroVideoUploadResponse>(
        '/platform/site-settings/hero-video/upload',
        {
          uri: pickedFile.uri,
          name: pickedFile.name,
          type: pickedFile.type,
        },
      );
      setSiteForm(res.settings);
      setSavedVideoMissing(false);
      setMsg('Video uploaded and saved. It will play on the landing page hero.');
      setPickedFile(null);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Video upload failed');
    } finally {
      setUploading(false);
    }
  }

  async function onSaveSite() {
    if (!siteForm) return;
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const updated = await apiJson<SiteSettingsFull>('/platform/site-settings', {
        method: 'PATCH',
        body: JSON.stringify({
          heroVideoEnabled: siteForm.heroVideoEnabled,
          videoProvider: siteForm.videoProvider,
          heroVideoUrl: siteForm.heroVideoUrl || undefined,
          heroVideoPosterUrl: siteForm.heroVideoPosterUrl || undefined,
          youtubeVideoId: siteForm.youtubeVideoId || undefined,
          vimeoVideoId: siteForm.vimeoVideoId || undefined,
          heroHeadline: siteForm.heroHeadline,
          heroSubheadline: siteForm.heroSubheadline,
          heroCtaText: siteForm.heroCtaText,
          features: siteForm.features,
          stats: siteForm.stats,
          ctaHeadline: siteForm.ctaHeadline,
          ctaSubheadline: siteForm.ctaSubheadline,
        }),
      });
      setSiteForm(updated);
      setMsg(
        'Landing page updated. Open the home page in a private window to preview.',
      );
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  }

  async function onSavePricing() {
    if (!pricingForm) return;
    setPricingBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const updated = await apiJson<LandingConfig>('/platform/landing-config', {
        method: 'PATCH',
        body: JSON.stringify(pricingForm),
      });
      setPricingForm(updated);
      setMsg('Pricing and contact settings saved.');
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Save failed');
    } finally {
      setPricingBusy(false);
    }
  }

  const resolvedVideoUrl = siteForm?.heroVideoUrl
    ? resolveHeroVideoUrl(siteForm.heroVideoUrl)
    : undefined;

  if (loading && (!siteForm || !pricingForm)) {
    return (
      <PlatformShell
        active="landing"
        navigation={navigation}
        onSignOut={() => void onSignOut()}
      >
        <View style={styles.boot}>
          <ActivityIndicator color={colors.accent} size="large" />
          <Text style={styles.bootText}>{err ?? 'Loading landing settings…'}</Text>
        </View>
      </PlatformShell>
    );
  }

  if (!siteForm || !pricingForm) {
    return (
      <PlatformShell
        active="landing"
        navigation={navigation}
        onSignOut={() => void onSignOut()}
      >
        <View style={styles.boot}>
          <Text style={styles.alertErrText}>{err ?? 'Failed to load settings'}</Text>
        </View>
      </PlatformShell>
    );
  }

  return (
    <PlatformShell
      active="landing"
      navigation={navigation}
      onSignOut={() => void onSignOut()}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
        }
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Landing page</Text>
        <Text style={styles.desc}>
          Hero video and marketing copy for the public site. Plans are managed under{' '}
          <Text
            style={styles.link}
            onPress={() => navigation.navigate('Plans')}
          >
            Plans
          </Text>
          . Preview at{' '}
          <Text
            style={styles.link}
            onPress={() =>
              navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Login' }] })
            }
          >
            home
          </Text>
          .
        </Text>

        {err ? (
          <View style={styles.alertErr}>
            <Text style={styles.alertErrText}>{err}</Text>
          </View>
        ) : null}
        {msg ? (
          <View style={styles.alertOk}>
            <Text style={styles.alertOkText}>{msg}</Text>
          </View>
        ) : null}

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Hero video & marketing copy</Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Hero video</Text>
            <CheckRow
              label="Show video in hero carousel"
              checked={siteForm.heroVideoEnabled}
              onChange={(v) => setSiteForm({ ...siteForm, heroVideoEnabled: v })}
            />
            <FilterSelect
              label="Video provider"
              value={siteForm.videoProvider}
              allLabel="Select provider"
              options={PROVIDERS}
              fullWidth
              onChange={(v) => {
                if (v) setSiteForm({ ...siteForm, videoProvider: v });
              }}
            />

            {siteForm.videoProvider === 'self-hosted' ? (
              <>
                <Text style={styles.fieldLabel}>
                  Upload video (MP4, WebM, or MOV — max 80 MB)
                </Text>
                {pickedFile ? (
                  <Text style={styles.hint}>
                    Selected: {pickedFile.name} (
                    {(pickedFile.size / (1024 * 1024)).toFixed(1)} MB)
                  </Text>
                ) : null}
                <View style={styles.btnRow}>
                  <Pressable
                    style={[styles.secondaryBtn, (uploading || busy) && styles.btnDisabled]}
                    disabled={uploading || busy}
                    onPress={() => void chooseVideo()}
                  >
                    <Text style={styles.secondaryBtnText}>Choose video file</Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.primaryBtn,
                      (!pickedFile || uploading || busy) && styles.btnDisabled,
                    ]}
                    disabled={!pickedFile || uploading || busy}
                    onPress={() => void onUploadVideo()}
                  >
                    <Text style={styles.primaryBtnText}>
                      {uploading ? 'Uploading…' : 'Upload & use on landing'}
                    </Text>
                  </Pressable>
                </View>

                {(pickedFile || siteForm.heroVideoUrl) && (
                  <View style={styles.videoBox}>
                    <Text style={styles.videoBoxLabel}>
                      {pickedFile
                        ? 'Preview (not uploaded yet)'
                        : 'Current hero video'}
                    </Text>
                    {siteForm.heroVideoPosterUrl && !pickedFile ? (
                      <Image
                        source={{ uri: siteForm.heroVideoPosterUrl }}
                        style={styles.poster}
                        resizeMode="contain"
                      />
                    ) : (
                      <View style={styles.videoPlaceholder}>
                        <Text style={styles.videoPlaceholderIcon}>▶</Text>
                      </View>
                    )}
                    {!pickedFile && resolvedVideoUrl ? (
                      <Pressable
                        style={styles.previewBtn}
                        onPress={() => void Linking.openURL(resolvedVideoUrl)}
                      >
                        <Text style={styles.previewBtnText}>Watch preview</Text>
                      </Pressable>
                    ) : null}
                    {savedVideoMissing && !pickedFile ? (
                      <Text style={styles.videoWarn}>
                        This URL is saved but the file is not on the server (404).
                        Re-upload or copy the MP4 into uploads/landing-videos/.
                      </Text>
                    ) : null}
                  </View>
                )}

                <TextField
                  label="Or paste video URL (MP4)"
                  value={siteForm.heroVideoUrl ?? ''}
                  onChangeText={(v) =>
                    setSiteForm({ ...siteForm, heroVideoUrl: v })
                  }
                  placeholder="https://cdn.example.com/demo.mp4"
                  autoCapitalize="none"
                />
              </>
            ) : null}

            {siteForm.videoProvider === 'youtube' ? (
              <TextField
                label="YouTube video ID"
                value={siteForm.youtubeVideoId ?? ''}
                onChangeText={(v) =>
                  setSiteForm({ ...siteForm, youtubeVideoId: v })
                }
                placeholder="dQw4w9WgXcQ"
                autoCapitalize="none"
              />
            ) : null}

            {siteForm.videoProvider === 'vimeo' ? (
              <TextField
                label="Vimeo video ID"
                value={siteForm.vimeoVideoId ?? ''}
                onChangeText={(v) =>
                  setSiteForm({ ...siteForm, vimeoVideoId: v })
                }
                placeholder="123456789"
                keyboardType="number-pad"
              />
            ) : null}

            <TextField
              label="Poster image URL (optional)"
              value={siteForm.heroVideoPosterUrl ?? ''}
              onChangeText={(v) =>
                setSiteForm({ ...siteForm, heroVideoPosterUrl: v })
              }
              placeholder="https://cdn.example.com/poster.jpg"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.sectionBorder}>
            <Text style={styles.sectionTitle}>Hero text</Text>
            <TextField
              label="Headline"
              value={siteForm.heroHeadline}
              onChangeText={(v) => setSiteForm({ ...siteForm, heroHeadline: v })}
            />
            <Text style={styles.fieldLabel}>Subheadline</Text>
            <TextInput
              style={styles.textarea}
              value={siteForm.heroSubheadline}
              onChangeText={(v) =>
                setSiteForm({ ...siteForm, heroSubheadline: v })
              }
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
            <TextField
              label="Primary button text"
              value={siteForm.heroCtaText}
              onChangeText={(v) => setSiteForm({ ...siteForm, heroCtaText: v })}
              placeholder="Get started with your 5 days free trial"
            />
            <Text style={styles.hint}>
              Hero button links to the signup page (/register).
            </Text>
          </View>

          <View style={styles.sectionBorder}>
            <Text style={styles.sectionTitle}>Bottom CTA</Text>
            <TextField
              label="Headline"
              value={siteForm.ctaHeadline}
              onChangeText={(v) => setSiteForm({ ...siteForm, ctaHeadline: v })}
            />
            <Text style={styles.fieldLabel}>Subheadline</Text>
            <TextInput
              style={styles.textarea}
              value={siteForm.ctaSubheadline}
              onChangeText={(v) =>
                setSiteForm({ ...siteForm, ctaSubheadline: v })
              }
              multiline
              numberOfLines={2}
              textAlignVertical="top"
            />
          </View>

          <Pressable
            style={[styles.primaryBtn, styles.saveBtn, busy && styles.btnDisabled]}
            disabled={busy}
            onPress={() => void onSaveSite()}
          >
            {busy ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryBtnText}>Save hero & marketing copy</Text>
            )}
          </Pressable>
        </View>

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Pricing section & contact</Text>
          <Text style={styles.panelDesc}>
            Copy for the plans block and footer contact links on the public site.
          </Text>

          <View style={styles.form}>
            <TextField
              label="Pricing eyebrow"
              value={pricingForm.pricingEyebrow}
              onChangeText={(v) =>
                setPricingForm({ ...pricingForm, pricingEyebrow: v })
              }
            />
            <TextField
              label="Pricing title"
              value={pricingForm.pricingTitle}
              onChangeText={(v) =>
                setPricingForm({ ...pricingForm, pricingTitle: v })
              }
            />
            <Text style={styles.fieldLabel}>Pricing description</Text>
            <TextInput
              style={styles.textarea}
              value={pricingForm.pricingDescription}
              onChangeText={(v) =>
                setPricingForm({ ...pricingForm, pricingDescription: v })
              }
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
            <TextField
              label="Annual billing discount (%)"
              value={String(pricingForm.annualDiscountPercent)}
              onChangeText={(v) =>
                setPricingForm({
                  ...pricingForm,
                  annualDiscountPercent: Math.min(
                    50,
                    Math.max(0, Number(v || 0)),
                  ),
                })
              }
              keyboardType="numeric"
            />
            <TextField
              label="WhatsApp number"
              value={pricingForm.whatsappNumber}
              onChangeText={(v) =>
                setPricingForm({ ...pricingForm, whatsappNumber: v })
              }
            />
            <Text style={styles.hint}>Digits only, with country code</Text>
            <TextField
              label="Support email"
              value={pricingForm.supportEmail}
              onChangeText={(v) =>
                setPricingForm({ ...pricingForm, supportEmail: v })
              }
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextField
              label="CRM sign-in URL"
              value={pricingForm.crmLoginUrl}
              onChangeText={(v) =>
                setPricingForm({ ...pricingForm, crmLoginUrl: v })
              }
              autoCapitalize="none"
            />
          </View>

          <Pressable
            style={[
              styles.primaryBtn,
              styles.saveBtn,
              pricingBusy && styles.btnDisabled,
            ]}
            disabled={pricingBusy}
            onPress={() => void onSavePricing()}
          >
            {pricingBusy ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryBtnText}>Save pricing & contact</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </PlatformShell>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32 },
  boot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  bootText: { fontSize: 14, color: colors.muted },
  title: { fontSize: 24, fontWeight: '700', color: colors.foreground },
  desc: { marginTop: 8, fontSize: 14, lineHeight: 22, color: colors.muted },
  link: { color: colors.accent, fontWeight: '600' },
  alertErr: {
    marginTop: 16,
    backgroundColor: 'rgba(196, 92, 92, 0.1)',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(196, 92, 92, 0.2)',
  },
  alertErrText: { fontSize: 13, color: colors.danger },
  alertOk: {
    marginTop: 16,
    backgroundColor: 'rgba(45, 157, 140, 0.1)',
    borderRadius: 10,
    padding: 12,
  },
  alertOkText: { fontSize: 13, color: colors.accent },
  panel: {
    marginTop: 20,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 16,
  },
  panelTitle: { fontSize: 17, fontWeight: '600', color: colors.foreground },
  panelDesc: { marginTop: 6, fontSize: 13, lineHeight: 20, color: colors.muted },
  section: { marginTop: 16, gap: 12 },
  sectionBorder: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
    gap: 12,
  },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: colors.foreground },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.muted,
    marginBottom: -4,
  },
  hint: { fontSize: 11, color: colors.muted, lineHeight: 16, marginTop: -4 },
  form: { marginTop: 16, gap: 10 },
  textarea: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.inputFill,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.foreground,
    minHeight: 88,
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  checkMark: { color: colors.white, fontSize: 14, fontWeight: '700' },
  checkLabel: { flex: 1, fontSize: 14, color: colors.foreground },
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  primaryBtnText: { color: colors.white, fontSize: 13, fontWeight: '600' },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '600', color: colors.foreground },
  btnDisabled: { opacity: 0.55 },
  videoBox: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
    backgroundColor: '#111',
  },
  videoBoxLabel: {
    fontSize: 12,
    color: colors.muted,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  poster: { width: '100%', height: 180, backgroundColor: '#111' },
  videoPlaceholder: {
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111',
  },
  videoPlaceholderIcon: { fontSize: 36, color: colors.white },
  previewBtn: {
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  previewBtnText: { fontSize: 13, fontWeight: '600', color: colors.accent },
  videoWarn: {
    fontSize: 11,
    color: '#b45309',
    padding: 10,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  saveBtn: { marginTop: 16, alignSelf: 'flex-start', minWidth: 220 },
});
