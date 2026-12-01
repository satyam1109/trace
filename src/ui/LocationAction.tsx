import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { Transaction } from '../types';
import { isBrowser, ledger } from '../services/ledger';
import { useFinance } from './store';
import { Button, Copy } from './components';
import { Icon } from '../components/Icon';
import { useTheme } from './theme';

export function LocationAction({
  item,
  onInteraction,
  onBusyChange,
  compact = false,
}: {
  item: Transaction;
  onInteraction?: () => void;
  onBusyChange?: (busy: boolean) => void;
  compact?: boolean;
}) {
  const { refresh } = useFinance();
  const { colors: c } = useTheme();
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState('');
  const mounted = useRef(true),
    pending = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (pending.current) ledger.cancelLocation().catch(() => {});
    };
  }, []);
  async function add() {
    if (pending.current || isBrowser || item.demo || item.location) return;
    pending.current = true;
    setBusy(true);
    setMessage('');
    onInteraction?.();
    onBusyChange?.(true);
    try {
      const allowed = await ledger.requestLocationPermission();
      if (!mounted.current) return;
      if (!allowed) {
        setMessage(
          'Location permission was not granted. Your payment stays saved.',
        );
        return;
      }
      const result = await ledger.captureLocation(item.id);
      if (!mounted.current) return;
      if (result.location) await refresh();
      else
        setMessage(
          result.status === 'services_disabled'
            ? 'Phone location is off. Turn it on in Android Settings and retry.'
            : result.status === 'permission_required'
            ? 'Allow approximate location in Android Settings, then retry.'
            : 'No fresh location was added. Your payment stays saved; tap again to retry.',
        );
    } catch {
      if (mounted.current)
        setMessage(
          'Could not add location. Your payment stays saved; please retry.',
        );
    } finally {
      pending.current = false;
      if (mounted.current) {
        setBusy(false);
        onBusyChange?.(false);
        onInteraction?.();
      }
    }
  }
  if (item.location) return null;
  return (
    <View style={{ gap: 8 }}>
      {compact ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add current location"
          disabled={busy || isBrowser || item.demo}
          onPress={add}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            minHeight: 48,
            opacity: busy || isBrowser || item.demo ? 0.55 : 1,
          }}
        >
          <Icon name="pin" size={18} color={c.goldInk} />
          <Copy size={13} color={c.goldInk}>
            {busy ? 'Finding location…' : 'Add current location'}
          </Copy>
        </Pressable>
      ) : (
        <Button
          label={
            busy ? 'Finding approximate location…' : 'Add current location'
          }
          secondary
          disabled={busy || isBrowser || item.demo}
          onPress={add}
        />
      )}
      <Copy muted size={compact ? 11 : 12}>
        {message ||
          (isBrowser || item.demo
            ? 'Location is available for real entries in the Android app. Sample payments do not collect location.'
            : 'Optional · adds your approximate location now. It may differ from where the payment happened.')}
      </Copy>
    </View>
  );
}
