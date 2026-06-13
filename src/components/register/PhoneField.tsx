import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  DEFAULT_PHONE_COUNTRY,
  getCountryByDial,
  normalizeNationalNumber,
  PHONE_COUNTRIES,
  phoneValidationMessage,
} from '../../lib/phone-countries';
import { colors } from '../../theme/colors';

type Props = {
  countryDial: string;
  nationalNumber: string;
  onCountryDialChange: (dial: string) => void;
  onNationalNumberChange: (national: string) => void;
  error?: string;
  label?: string;
  required?: boolean;
};

export function PhoneField({
  countryDial,
  nationalNumber,
  onCountryDialChange,
  onNationalNumberChange,
  error,
  label = 'Contact number',
  required,
}: Props) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const country = getCountryByDial(countryDial);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.star}> *</Text> : null}
      </Text>
      <View style={styles.row}>
        <Pressable
          style={[styles.dialBtn, error ? styles.inputError : null]}
          onPress={() => setPickerOpen(true)}
        >
          <Text style={styles.dialText}>{countryDial}</Text>
        </Pressable>
        <TextInput
          style={[styles.input, error ? styles.inputError : null]}
          value={nationalNumber}
          onChangeText={(t) =>
            onNationalNumberChange(normalizeNationalNumber(t, country))
          }
          keyboardType="phone-pad"
          placeholder={phoneValidationMessage(countryDial)}
          placeholderTextColor="#9ca3af"
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Modal visible={pickerOpen} transparent animationType="fade">
        <Pressable style={styles.modalBg} onPress={() => setPickerOpen(false)}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Country code</Text>
            <ScrollView style={styles.modalList}>
              {PHONE_COUNTRIES.map((c) => (
                <Pressable
                  key={`${c.code}-${c.dial}`}
                  style={styles.modalRow}
                  onPress={() => {
                    onCountryDialChange(c.dial);
                    onNationalNumberChange(
                      normalizeNationalNumber(nationalNumber, c),
                    );
                    setPickerOpen(false);
                  }}
                >
                  <Text style={styles.modalDial}>{c.dial}</Text>
                  <Text style={styles.modalName}>{c.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 4 },
  label: { fontSize: 12, fontWeight: '500', color: colors.muted, marginBottom: 6 },
  star: { color: colors.danger },
  row: { flexDirection: 'row', gap: 8 },
  dialBtn: {
    width: 88,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    backgroundColor: colors.inputFill,
    paddingVertical: 11,
    alignItems: 'center',
  },
  dialText: { fontSize: 14, fontWeight: '500', color: colors.foreground },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.inputFill,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.foreground,
  },
  inputError: { borderColor: colors.danger },
  error: { marginTop: 4, fontSize: 12, color: colors.danger },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    maxHeight: '70%',
    padding: 16,
  },
  modalTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  modalList: { maxHeight: 320 },
  modalRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
    gap: 12,
  },
  modalDial: { fontWeight: '600', width: 48 },
  modalName: { color: colors.muted, flex: 1 },
});
