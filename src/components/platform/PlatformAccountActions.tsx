import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { PlatformAccount } from '../../lib/platform-types';
import { colors } from '../../theme/colors';

export type AccountActionHandlers = {
  onActivate: (signupId: string) => void;
  onReject: (signupId: string) => void;
  onMarkPayment: (signupId: string) => void;
  onRemoveSignup: (signupId: string) => void;
  onDeleteCompany: (companyId: string) => void;
  onSetCompanyStatus: (
    companyId: string,
    status: 'ACTIVE' | 'SUSPENDED' | 'CANCELLED',
  ) => void;
  onCancelSubscription: (companyId: string) => void;
  onManageAdminAccess: (companyId: string, companyName: string) => void;
  busyId: string | null;
};

type MenuItem = {
  label: string;
  onPress?: () => void;
  danger?: boolean;
  disabled?: boolean;
};

function buildMenuItems(
  row: PlatformAccount,
  handlers: AccountActionHandlers,
): MenuItem[] {
  const items: MenuItem[] = [];
  const companyId =
    row.companyId ?? (row.rowType === 'company' ? row.id : undefined);
  const signupId =
    row.signupId ?? (row.rowType === 'signup' ? row.id : undefined);

  if (companyId) {
    items.push({
      label: 'View company',
      onPress: () =>
        Alert.alert(
          'View company',
          `${row.displayName}\n\nFull company detail is available on the web platform console.`,
        ),
    });
    items.push({
      label: 'Edit plan & limits',
      onPress: () =>
        Alert.alert(
          'Edit plan & limits',
          'Open the web platform console to edit plan and limits.',
        ),
    });
    items.push({
      label: 'Upgrade plan',
      onPress: () =>
        Alert.alert(
          'Upgrade plan',
          'Open the web platform console to upgrade this company plan.',
        ),
    });
    items.push({
      label: 'Record payment',
      onPress: () =>
        Alert.alert(
          'Record payment',
          'Open the web platform console to record a payment for this company.',
        ),
    });
    items.push({
      label: 'Admin access',
      onPress: () =>
        handlers.onManageAdminAccess(
          companyId,
          row.displayName ?? row.ownerEmail ?? 'Company',
        ),
    });
    if (row.companyStatus !== 'ACTIVE') {
      items.push({
        label: 'Activate account',
        onPress: () => handlers.onSetCompanyStatus(companyId, 'ACTIVE'),
      });
    }
    if (row.companyStatus === 'ACTIVE') {
      items.push({
        label: 'Suspend account',
        onPress: () => handlers.onSetCompanyStatus(companyId, 'SUSPENDED'),
      });
    }
    if (row.companyStatus !== 'CANCELLED') {
      items.push({
        label: 'Cancel account',
        danger: true,
        onPress: () => handlers.onSetCompanyStatus(companyId, 'CANCELLED'),
      });
    }
    items.push({
      label: 'Delete company',
      danger: true,
      onPress: () => handlers.onDeleteCompany(companyId),
    });
    if (row.subscriptionStatus && row.subscriptionStatus !== 'CANCELLED') {
      items.push({
        label: 'Cancel subscription',
        danger: true,
        onPress: () => handlers.onCancelSubscription(companyId),
      });
    }
  }

  if (signupId && row.rowType === 'signup') {
    items.push({
      label: 'View registration',
      onPress: () =>
        Alert.alert(
          'View registration',
          `${row.displayName}\n\nFull registration detail is on the web platform console.`,
        ),
    });

    if (row.signupStatus === 'PENDING_APPROVAL') {
      items.push({
        label: 'Activate account',
        onPress: () => handlers.onActivate(signupId),
      });
      items.push({
        label: 'Reject registration',
        danger: true,
        onPress: () => handlers.onReject(signupId),
      });
    }

    if (row.signupStatus === 'PENDING_PAYMENT') {
      items.push({
        label: 'Mark payment received',
        onPress: () => handlers.onMarkPayment(signupId),
      });
      items.push({
        label: 'Reject registration',
        danger: true,
        onPress: () => handlers.onReject(signupId),
      });
    }

    if (row.signupStatus !== 'ACTIVATED') {
      items.push({
        label: 'Delete registration',
        danger: true,
        onPress: () => handlers.onRemoveSignup(signupId),
      });
    }
  }

  return items;
}

type Props = {
  row: PlatformAccount;
  handlers: AccountActionHandlers;
};

export function PlatformAccountActions({ row, handlers }: Props) {
  const [open, setOpen] = useState(false);
  const busy = handlers.busyId === row.id;
  const items = buildMenuItems(row, handlers);

  if (items.length === 0) return null;

  return (
    <>
      <Pressable
        style={[styles.btn, busy && styles.btnBusy]}
        disabled={busy}
        onPress={() => setOpen(true)}
      >
        {busy ? (
          <ActivityIndicator size="small" color={colors.foreground} />
        ) : (
          <>
            <Text style={styles.btnText}>Actions</Text>
            <Text style={styles.chevron}>▾</Text>
          </>
        )}
      </Pressable>

      <Modal visible={open} transparent animationType="fade">
        <View style={styles.backdrop}>
          <Pressable style={styles.backdropTap} onPress={() => setOpen(false)} />
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Actions</Text>
            <Text style={styles.sheetSub} numberOfLines={2}>
              {row.displayName}
            </Text>
            <ScrollView style={styles.list}>
              {items.map((item) => (
                <Pressable
                  key={item.label}
                  style={styles.option}
                  disabled={item.disabled}
                  onPress={() => {
                    setOpen(false);
                    item.onPress?.();
                  }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      item.danger && styles.optionDanger,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Pressable style={styles.cancel} onPress={() => setOpen(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
  },
  btnBusy: { minWidth: 88, justifyContent: 'center' },
  btnText: { fontSize: 13, fontWeight: '600', color: colors.foreground },
  chevron: { fontSize: 11, color: colors.muted },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  backdropTap: { ...StyleSheet.absoluteFillObject },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '70%',
    paddingBottom: 8,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.foreground,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  sheetSub: {
    fontSize: 13,
    color: colors.muted,
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  list: { maxHeight: 360 },
  option: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.cardBorder,
  },
  optionText: { fontSize: 15, color: colors.foreground },
  optionDanger: { color: colors.danger, fontWeight: '600' },
  cancel: {
    marginTop: 8,
    marginHorizontal: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: colors.background,
  },
  cancelText: { fontSize: 15, fontWeight: '600', color: colors.muted },
});
