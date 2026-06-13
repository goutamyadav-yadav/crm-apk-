import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { CopyableValueRow } from './CopyableValueRow';
import { providerLabel, type LeadSource } from '../../lib/lead-sources-types';
import { colors } from '../../theme/colors';

type Props = {
  source: LeadSource;
  busy: boolean;
  onToggleActive: () => void;
  onRotateSecret: () => void;
  onRemove: () => void;
  onCopied?: () => void;
};

export function LeadSourceCard({
  source,
  busy,
  onToggleActive,
  onRotateSecret,
  onRemove,
  onCopied,
}: Props) {
  function confirmRemove() {
    Alert.alert(
      'Remove lead source?',
      `Remove "${source.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: onRemove },
      ],
    );
  }

  const lastIngest = source.lastIngestedAt
    ? ` · last ${new Date(source.lastIngestedAt).toLocaleString('en-IN')}`
    : '';

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={styles.name}>{source.name}</Text>
          <Text style={styles.meta}>
            {providerLabel(source.provider)} · {source.ingestCount} leads ingested
            {lastIngest}
          </Text>
        </View>
        <Text
          style={[styles.status, source.active ? styles.statusOn : styles.statusOff]}
        >
          {source.active ? 'Active' : 'Paused'}
        </Text>
      </View>

      <CopyableValueRow
        label="Generic webhook"
        value={source.endpoints.generic}
        showVerify
        onCopied={onCopied}
      />
      <CopyableValueRow
        label="Meta webhook"
        value={source.endpoints.meta}
        showVerify
        onCopied={onCopied}
      />
      <CopyableValueRow
        label="Google Ads webhook"
        value={source.endpoints.google}
        showVerify
        onCopied={onCopied}
      />

      <Text style={styles.example}>
        Generic payload:{' '}
        <Text style={styles.exampleCode}>
          {`{"name":"Asha","phone":"+919876543210","email":"asha@example.com","source":"Meta Ads"}`}
        </Text>
      </Text>

      <View style={styles.actions}>
        <Pressable
          style={[styles.outlineBtn, busy && styles.disabled]}
          onPress={onToggleActive}
          disabled={busy}
        >
          <Text style={styles.outlineText}>
            {source.active ? 'Pause source' : 'Activate source'}
          </Text>
        </Pressable>
        <Pressable
          style={[styles.outlineBtn, busy && styles.disabled]}
          onPress={onRotateSecret}
          disabled={busy}
        >
          <Text style={styles.outlineText}>Rotate signing secret</Text>
        </Pressable>
        <Pressable
          style={[styles.dangerBtn, busy && styles.disabled]}
          onPress={confirmRemove}
          disabled={busy}
        >
          <Text style={styles.dangerText}>Remove</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    padding: 14,
    gap: 10,
    marginBottom: 10,
  },
  head: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  headText: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700', color: colors.foreground },
  meta: { marginTop: 4, fontSize: 11, color: colors.muted, lineHeight: 16 },
  status: { fontSize: 10, fontWeight: '700' },
  statusOn: { color: colors.accent },
  statusOff: { color: colors.muted },
  example: { fontSize: 11, color: colors.muted, lineHeight: 16 },
  exampleCode: { fontFamily: 'monospace', fontSize: 10 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  outlineBtn: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  outlineText: { fontSize: 11, fontWeight: '600', color: colors.foreground },
  dangerBtn: {
    borderWidth: 1,
    borderColor: 'rgba(196,92,92,0.35)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  dangerText: { fontSize: 11, fontWeight: '600', color: colors.danger },
  disabled: { opacity: 0.5 },
});
