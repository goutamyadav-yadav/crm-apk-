import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { PromoValidateResult } from '../../lib/types';
import { apiJson } from '../../services/api';
import { colors } from '../../theme/colors';
import { formatPlanPrice } from '../../lib/landing-plans';

type Props = {
  planId: string;
  grossAmountPaise: number;
  applied: PromoValidateResult | null;
  onApplied: (result: PromoValidateResult | null) => void;
  disabled?: boolean;
};

export function PromoCodeCheckout({
  planId,
  grossAmountPaise,
  applied,
  onApplied,
  disabled,
}: Props) {
  const [input, setInput] = useState(applied?.code ?? '');
  const [checking, setChecking] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setInput(applied?.code ?? '');
  }, [applied?.code]);

  async function apply() {
    const code = input.trim();
    if (!code) {
      onApplied(null);
      setErr(null);
      return;
    }
    setChecking(true);
    setErr(null);
    try {
      const res = await apiJson<PromoValidateResult>(
        `/public/promo/validate?code=${encodeURIComponent(code)}&planId=${encodeURIComponent(planId)}`,
      );
      if (!res.valid) {
        onApplied(null);
        setErr(res.message ?? 'Invalid promo code.');
        return;
      }
      onApplied(res);
    } catch (e) {
      onApplied(null);
      setErr(e instanceof Error ? e.message : 'Could not validate code.');
    } finally {
      setChecking(false);
    }
  }

  function clear() {
    setInput('');
    setErr(null);
    onApplied(null);
  }

  const isApplied = Boolean(applied?.valid && applied.code);

  return (
    <View style={styles.box}>
      <Text style={styles.label}>Promo code (optional)</Text>
      <View style={styles.row}>
        <TextInput
          value={input}
          editable={!disabled && !checking && !isApplied}
          onChangeText={(t) => {
            setInput(t.toUpperCase().replace(/\s/g, ''));
            if (applied) onApplied(null);
            setErr(null);
          }}
          placeholder="Enter code"
          placeholderTextColor="#9ca3af"
          style={styles.input}
          maxLength={24}
          autoCapitalize="characters"
        />
        {isApplied ? (
          <Pressable style={styles.sideBtn} onPress={clear} disabled={disabled}>
            <Text style={styles.sideBtnText}>Remove</Text>
          </Pressable>
        ) : (
          <Pressable
            style={[styles.sideBtn, (!input.trim() || checking) && styles.sideBtnDisabled]}
            onPress={() => void apply()}
            disabled={disabled || checking || !input.trim()}
          >
            <Text style={styles.sideBtnText}>{checking ? 'Checking…' : 'Apply'}</Text>
          </Pressable>
        )}
      </View>
      {err ? <Text style={styles.err}>{err}</Text> : null}
      {isApplied && applied?.discountPaise != null ? (
        <Text style={styles.success}>
          <Text style={styles.successBold}>{applied.code}</Text> applied — save{' '}
          {formatPlanPrice(applied.discountPaise)}. You pay{' '}
          <Text style={styles.successBold}>
            {formatPlanPrice(
              applied.payablePaise ?? grossAmountPaise - applied.discountPaise,
            )}
          </Text>{' '}
          (before wallet, if any).
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: 'rgba(255,255,255,0.5)',
    padding: 12,
    gap: 8,
  },
  label: { fontSize: 12, fontWeight: '500', color: colors.muted },
  row: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    backgroundColor: colors.inputFill,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: 'monospace',
    letterSpacing: 1,
  },
  sideBtn: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  sideBtnDisabled: { opacity: 0.5 },
  sideBtnText: { fontSize: 13, fontWeight: '500', color: colors.foreground },
  err: { fontSize: 12, color: colors.danger },
  success: { fontSize: 12, color: '#047857', lineHeight: 18 },
  successBold: { fontWeight: '600' },
});
