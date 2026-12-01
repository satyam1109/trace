import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import {
  FinanceProvider,
  useFinance,
  type FinanceStore,
} from '../src/ui/store';
import { initialPreferences } from '../src/finance/model';
import { ledger } from '../src/services/ledger';
import type { Snapshot } from '../src/types';

jest.mock('../src/services/ledger', () => ({
  isBrowser: false,
  ledger: { getSnapshot: jest.fn(), savePreferences: jest.fn() },
}));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
const snapshot = (): Snapshot => ({
  transactions: [],
  preferences: { ...initialPreferences, theme: 'dark' },
  detectionEnabled: false,
  smsGranted: false,
  notificationsGranted: false,
  overlayGranted: false,
  nativeAvailable: true,
  locationForegroundGranted: false,
  locationServicesEnabled: false,
  smsDiagnostics: null,
});
let store: FinanceStore;
let renderer: ReactTestRenderer;
function Probe() {
  store = useFinance();
  return null;
}

beforeEach(async () => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.mocked(ledger.getSnapshot).mockImplementation(async () => snapshot());
  jest.mocked(ledger.savePreferences).mockResolvedValue(undefined);
  await act(async () => {
    renderer = create(
      React.createElement(FinanceProvider, null, React.createElement(Probe)),
    );
  });
});
afterEach(async () => {
  await act(async () => renderer.unmount());
  jest.useRealTimers();
});

test('theme updates before a slow disk write and does not reload the ledger', async () => {
  const disk = deferred<void>();
  jest.mocked(ledger.savePreferences).mockReturnValue(disk.promise);
  let saving!: Promise<void>;
  await act(async () => {
    saving = store.savePreferences({ theme: 'light' });
  });
  expect(store.preferences.theme).toBe('light');
  expect(ledger.getSnapshot).toHaveBeenCalledTimes(1);
  await act(async () => {
    disk.resolve();
    await saving;
  });
  expect(store.preferences.theme).toBe('light');
  expect(ledger.getSnapshot).toHaveBeenCalledTimes(1);
});

test('a stale poll completing after persistence cannot revert the new theme', async () => {
  const poll = deferred<Snapshot>();
  jest.mocked(ledger.getSnapshot).mockReturnValueOnce(poll.promise);
  let refreshing!: Promise<void>;
  await act(async () => {
    refreshing = store.refresh();
  });
  await act(async () => {
    await store.savePreferences({ theme: 'light' });
  });
  await act(async () => {
    poll.resolve(snapshot());
    await refreshing;
  });
  expect(store.preferences.theme).toBe('light');
});

test('a poll during a pending write preserves the immediate theme', async () => {
  const disk = deferred<void>();
  jest.mocked(ledger.savePreferences).mockReturnValue(disk.promise);
  let saving!: Promise<void>;
  await act(async () => {
    saving = store.savePreferences({ theme: 'light' });
  });
  await act(async () => {
    await store.refresh();
  });
  expect(store.preferences.theme).toBe('light');
  await act(async () => {
    disk.resolve();
    await saving;
  });
});

test('a failed write restores the prior theme and reports the failure', async () => {
  const disk = deferred<void>();
  jest.mocked(ledger.savePreferences).mockReturnValue(disk.promise);
  let result!: Promise<unknown>;
  await act(async () => {
    result = store.savePreferences({ theme: 'light' }).catch(e => e);
  });
  expect(store.preferences.theme).toBe('light');
  await act(async () => {
    disk.reject(new Error('Disk unavailable'));
    await result;
  });
  expect(store.preferences.theme).toBe('dark');
  expect(await result).toEqual(new Error('Disk unavailable'));
});

test('security preferences apply only after a successful write', async () => {
  const disk = deferred<void>();
  jest.mocked(ledger.savePreferences).mockReturnValue(disk.promise);
  let saving!: Promise<void>;
  await act(async () => {
    saving = store.savePreferences({ appLock: true });
  });
  expect(store.preferences.appLock).toBe(false);
  await act(async () => {
    disk.resolve();
    await saving;
  });
  expect(store.preferences.appLock).toBe(true);
});
