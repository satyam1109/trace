import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  BackHandler,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from '../components/SafeArea';
import { Icon } from '../components/Icon';
import { IncomingPaymentPrompt } from '../components/IncomingPaymentPrompt';
import { samples } from '../demo';
import { isBrowser, ledger } from '../services/ledger';
import type { Transaction, TransactionCategory } from '../types';
import { monthKey, monthLabel } from '../finance/model';
import { FinanceProvider, useFinance } from './store';
import { Theme, ui, useTheme, fonts } from './theme';
import { BlueAmbience } from './BlueBackdrop';
import { GlassPanel } from './GlassSurface';
import { GlassMotionContext } from './GlassPressable';
import { Button, Chip, Copy, Empty, ErrorNotice } from './components';
import { Home } from './Home';
import {
  History,
  TransactionDetails,
  TransactionEditor,
  type HistoryFilter,
} from './Transactions';
import { Analytics } from './Analytics';
import { MonthPicker } from './MonthPicker';
import {
  Budgets,
  GoalDetails,
  Lending,
  LoanDetails,
  Savings,
} from './Planning';
import { Settings } from './Settings';
type Route = { screen: string; id?: string; filter?: HistoryFilter };
const settingsScreens = [
  'settings',
  'appearance',
  'profile',
  'categories',
  'vendors',
  'alerts',
  'security',
  'detection',
  'location',
  'data',
  'privacy',
];
const titles: Record<string, string> = {
  privacy: 'Privacy policy',
  home: 'moneynoted.',
  history: 'History',
  analytics: 'Analytics',
  settings: 'Settings',
  budgets: 'Monthly budget',
  savings: 'Savings',
  goal: 'Savings goal',
  lent: 'Money owed to you',
  loan: 'Lending details',
  appearance: 'Appearance',
  profile: 'Your profile',
  categories: 'Categories',
  vendors: 'Remembered vendors',
  alerts: 'Budget alerts',
  security: 'App lock',
  detection: 'Payment detection',
  location: 'Payment location',
  data: 'Data & storage',
};
function Workspace() {
  const store = useFinance(),
    system = useColorScheme(),
    dark =
      store.preferences.theme === 'system'
        ? system === 'dark'
        : store.preferences.theme === 'dark';
  return (
    <Theme dark={dark}>
      <WorkspaceContent />
    </Theme>
  );
}
function WorkspaceContent() {
  const store = useFinance(),
    { colors: c, dark } = useTheme();
  const [month, setMonth] = useState(monthKey()),
    [routes, setRoutes] = useState<Route[]>([{ screen: 'home' }]),
    [monthPicker, setMonthPicker] = useState(false),
    [hidden, setHidden] = useState(false),
    [fundsExpanded, setFundsExpanded] = useState(false),
    [editor, setEditor] = useState<{
      item?: Transaction;
      type?: TransactionCategory;
      categorySelected?: boolean;
    } | null>(null),
    [selected, setSelected] = useState<string | null>(null),
    [popup, setPopup] = useState<Transaction | null>(null),
    [reduceMotion, setReduceMotion] = useState(true),
    [unlocking, setUnlocking] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null),
    opacity = useRef(new Animated.Value(1)).current,
    route = routes[routes.length - 1];
  const push = (screen: string, id?: string, filter?: HistoryFilter) => {
    if (screen === 'income') {
      setRoutes(v => [...v, { screen: 'history', filter: { type: 'income' } }]);
      return;
    }
    if (screen === 'category') {
      setRoutes(v => [
        ...v,
        { screen: 'history', filter: { category: id, type: 'expense' } },
      ]);
      return;
    }
    setRoutes(v => [...v, { screen, id, filter }]);
  };
  const root = (screen: string) => {
    setRoutes([{ screen }]);
    store.setError('');
  };
  const back = () => {
    if (routes.length > 1) setRoutes(v => v.slice(0, -1));
    else if (route.screen !== 'home') root('home');
  };
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const l = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion,
    );
    return () => l.remove();
  }, []);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    opacity.stopAnimation();
    if (reduceMotion) {
      opacity.setValue(1);
      return;
    }
    opacity.setValue(0);
    Animated.timing(opacity, {
      toValue: 1,
      duration: 180,
      useNativeDriver: !isBrowser,
    }).start();
  }, [route, month, reduceMotion, opacity]);
  useEffect(() => {
    if (isBrowser) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route.screen === 'home' && fundsExpanded) {
        setFundsExpanded(false);
        return true;
      }
      if (routes.length > 1 || route.screen !== 'home') {
        setRoutes(previous =>
          previous.length > 1 ? previous.slice(0, -1) : [{ screen: 'home' }],
        );
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [routes.length, route.screen, fundsExpanded]);
  const launchRoute = store.snapshot?.launchRoute;
  const launchHandlers = useRef({
    savePreferences: store.savePreferences,
    setError: store.setError,
  });
  launchHandlers.current = {
    savePreferences: store.savePreferences,
    setError: store.setError,
  };
  useEffect(() => {
    if (!launchRoute) return;
    setMonth(launchRoute.month);
    setRoutes([{ screen: 'home' }, { screen: 'budgets' }]);
    if (launchRoute.currency)
      launchHandlers.current
        .savePreferences({ currency: launchRoute.currency })
        .catch(e => launchHandlers.current.setError(String(e)));
  }, [launchRoute]);
  const record = store.transactions.find(t => t.id === selected),
    goal = store.finance.goals.find(g => g.id === route.id),
    loan = store.transactions.find(
      t => t.id === route.id && t.category === 'lent',
    );
  const homeScreen = route.screen === 'home';
  const chrome = c;
  const active =
    route.screen === 'history'
      ? 'History'
      : route.screen === 'analytics'
      ? 'Analytics'
      : settingsScreens.includes(route.screen)
      ? 'Settings'
      : 'Home';
  async function preview() {
    try {
      const result = await ledger.ingestDemo(
        samples[0].sender,
        samples[0].message,
      );
      if (!result.transaction) throw Error(result.reason);
      store.setDemo(true);
      await store.refresh();
      setPopup(result.transaction);
    } catch (e) {
      store.setError(
        e instanceof Error ? e.message : 'Could not preview the popup.',
      );
    }
  }
  async function unlock() {
    if (unlocking) return;
    setUnlocking(true);
    store.setError('');
    try {
      await store.authenticate();
    } catch (e) {
      store.setError(
        e instanceof Error ? e.message : 'Could not unlock MoneyNoted.',
      );
    } finally {
      setUnlocking(false);
    }
  }
  if (store.loading)
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: c.bg,
          justifyContent: 'center',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <ActivityIndicator color={c.gold} />
        <Copy muted>Opening your local ledger…</Copy>
      </SafeAreaView>
    );
  if (!store.snapshot)
    return (
      <SafeAreaView style={[ui.body, { flex: 1, backgroundColor: c.bg }]}>
        <Empty
          title="Your records could not be loaded"
          copy={store.error || 'Try opening your local database again.'}
          action="Retry"
          onPress={() => store.refresh().catch(e => store.setError(String(e)))}
        />
      </SafeAreaView>
    );
  if (store.locked)
    return (
      <SafeAreaView
        style={[
          ui.body,
          { flex: 1, backgroundColor: c.bg, justifyContent: 'center' },
        ]}
      >
        <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
        <View
          style={{ maxWidth: 420, width: '100%', alignSelf: 'center', gap: 22 }}
        >
          <Icon name="lock" size={40} color={c.goldInk} />
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            style={[ui.amount, { color: c.ink }]}
          >
            moneynoted.
          </Text>
          <Copy muted>
            Your money stays private. Unlock to open your ledger.
          </Copy>
          <ErrorNotice message={store.error} />
          <Button
            label={unlocking ? 'Unlocking…' : 'Unlock MoneyNoted'}
            disabled={unlocking}
            onPress={unlock}
          />
        </View>
      </SafeAreaView>
    );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: chrome.bg }}>
      <BlueAmbience />
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <View
        style={{ flex: 1, width: '100%', maxWidth: 680, alignSelf: 'center' }}
      >
        <View
          style={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: 10,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            minHeight: 68,
          }}
        >
          {routes.length > 1 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={back}
              style={{
                width: 40,
                height: 44,
                justifyContent: 'center',
                transform: [{ rotate: '180deg' }],
              }}
            >
              <Icon name="arrow" color={c.ink} />
            </Pressable>
          ) : null}
          <Text
            testID="app-header-title"
            numberOfLines={homeScreen ? 1 : undefined}
            adjustsFontSizeToFit={homeScreen}
            minimumFontScale={0.65}
            style={{
              fontFamily: homeScreen ? undefined : fonts.display,
              fontSize: homeScreen ? 26 : 25,
              lineHeight: 38,
              fontWeight: homeScreen ? '600' : '500',
              letterSpacing: homeScreen ? -1.5 : -0.7,
              color: chrome.ink,
              flex: 1,
            }}
          >
            {route.screen === 'goal'
              ? goal?.name || 'Savings goal'
              : route.screen === 'loan'
              ? loan?.recipient || 'Lending details'
              : titles[route.screen] || 'MoneyNoted'}
          </Text>
          {['home', 'history', 'analytics', 'budgets', 'savings'].includes(
            route.screen,
          ) ? (
            <Chip
              label={monthLabel(month, true)}
              style={
                homeScreen
                  ? { backgroundColor: 'transparent', paddingHorizontal: 6 }
                  : undefined
              }
              onPress={() => setMonthPicker(true)}
            />
          ) : null}
          {route.screen === 'home' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={hidden ? 'Show amounts' : 'Hide amounts'}
              accessibilityState={{ selected: hidden }}
              onPress={() => setHidden(!hidden)}
              style={{
                width: 40,
                height: 44,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Icon name="eye" color={chrome.muted} />
            </Pressable>
          ) : null}
        </View>
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={ui.body}
        >
          <Animated.View
            style={{
              gap: 18,
              opacity,
              transform: [
                {
                  translateY: opacity.interpolate({
                    inputRange: [0, 1],
                    outputRange: [reduceMotion ? 0 : 8, 0],
                  }),
                },
              ],
            }}
          >
            {isBrowser ? (
              <Copy color={chrome.muted} size={11}>
                Browser preview · Sample data · {store.preferences.currency}
              </Copy>
            ) : store.demo ? (
              <View style={ui.spread}>
                <Copy color={chrome.muted} size={11}>
                  Sample workspace
                </Copy>
                <Chip
                  label="Back to my records"
                  onPress={() => store.setDemo(false)}
                />
              </View>
            ) : null}
            <ErrorNotice message={store.error} />
            {route.screen === 'home' ? (
              <GlassMotionContext.Provider value={reduceMotion}>
                <Home
                  month={month}
                  hidden={hidden}
                  fundsExpanded={fundsExpanded}
                  onFundsExpandedChange={setFundsExpanded}
                  onNavigate={push}
                  onAdd={income =>
                    setEditor({ type: income ? 'income' : 'expense' })
                  }
                  onOpen={t => setSelected(t.id)}
                />
              </GlassMotionContext.Provider>
            ) : null}
            {route.screen === 'history' ? (
              <History
                key={JSON.stringify(route.filter) || 'history'}
                month={month}
                items={store.transactions}
                initial={route.filter}
                onOpen={t => setSelected(t.id)}
              />
            ) : null}
            {route.screen === 'analytics' ? (
              <Analytics
                month={month}
                onMonthChange={setMonth}
                reduceMotion={reduceMotion}
                onHistory={filter => push('history', undefined, filter)}
              />
            ) : null}
            {route.screen === 'budgets' ? (
              <Budgets month={month} onAlerts={() => push('alerts')} />
            ) : null}
            {route.screen === 'savings' ? (
              <Savings month={month} onGoal={g => push('goal', g.id)} />
            ) : null}
            {route.screen === 'goal' ? (
              goal ? (
                <GoalDetails key={goal.id} goal={goal} onDeleted={back} />
              ) : (
                <Empty
                  title="Goal no longer exists"
                  copy="Return to your savings goals."
                  action="Back"
                  onPress={back}
                />
              )
            ) : null}
            {route.screen === 'lent' ? (
              <Lending
                onOpen={t => push('loan', t.id)}
                onHistory={() => push('history')}
              />
            ) : null}
            {route.screen === 'loan' ? (
              loan ? (
                <LoanDetails
                  loan={loan}
                  onEdit={() => setEditor({ item: loan })}
                />
              ) : (
                <Empty
                  title="Lending entry no longer exists"
                  copy="Return to your history."
                  action="Back"
                  onPress={back}
                />
              )
            ) : null}
            {settingsScreens.includes(route.screen) ? (
              <GlassMotionContext.Provider value={reduceMotion}>
                <Settings
                  key={route.screen}
                  section={route.screen}
                  onNavigate={push}
                  onPreview={preview}
                  onReset={() => {
                    store.setDemo(isBrowser);
                    root('home');
                  }}
                />
              </GlassMotionContext.Provider>
            ) : null}
          </Animated.View>
        </ScrollView>
        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: 6,
            paddingBottom: 12,
            backgroundColor: 'transparent',
          }}
        >
          <GlassPanel
            testID="glass-bottom-navigation"
            style={{
              flexDirection: 'row',
              minHeight: 68,
              padding: 6,
              paddingHorizontal: 14,
              backgroundColor: chrome.surface,
            }}
          >
            {[
              { name: 'Home', icon: 'home', screen: 'home' },
              { name: 'History', icon: 'activity', screen: 'history' },
              { name: 'Add', icon: 'plus', screen: 'add' },
              { name: 'Analytics', icon: 'chart', screen: 'analytics' },
              { name: 'Settings', icon: 'settings', screen: 'settings' },
            ].map(tab => (
              <Pressable
                key={tab.name}
                accessibilityRole="button"
                accessibilityLabel={tab.name}
                accessibilityState={{ selected: active === tab.name }}
                onPress={() =>
                  tab.screen === 'add'
                    ? setEditor({ type: 'expense' })
                    : root(tab.screen)
                }
                style={({ pressed }) => ({
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  opacity: pressed ? 0.65 : 1,
                })}
              >
                <View
                  style={{
                    width: tab.screen === 'add' ? 46 : 24,
                    height: tab.screen === 'add' ? 46 : 24,
                    borderRadius: tab.screen === 'add' ? 16 : 12,
                    backgroundColor:
                      tab.screen === 'add' ? chrome.gold : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon
                    name={tab.icon}
                    size={tab.screen === 'add' ? 23 : 21}
                    color={
                      tab.screen === 'add'
                        ? chrome.onAccent
                        : active === tab.name
                        ? chrome.goldInk
                        : chrome.muted
                    }
                  />
                </View>
                {tab.screen !== 'add' ? (
                  <Copy
                    size={10}
                    color={active === tab.name ? chrome.goldInk : chrome.muted}
                  >
                    {tab.name}
                  </Copy>
                ) : null}
              </Pressable>
            ))}
          </GlassPanel>
        </View>
      </View>
      {monthPicker ? (
        <MonthPicker
          month={month}
          maxMonth={route.screen === 'analytics' ? monthKey() : undefined}
          onSelect={m => {
            setMonth(m);
            setMonthPicker(false);
          }}
          onClose={() => setMonthPicker(false)}
        />
      ) : null}
      {editor ? (
        <TransactionEditor
          key={editor.item?.id || editor.type}
          item={editor.item}
          type={editor.type}
          initialCategorySelected={editor.categorySelected}
          onClose={() => setEditor(null)}
          onSaved={() => {
            if (!editor.item) root('history');
          }}
        />
      ) : null}
      {record && !editor ? (
        <TransactionDetails
          item={record}
          onClose={() => setSelected(null)}
          onEdit={() => {
            setEditor({ item: record });
            setSelected(null);
          }}
          onLending={() => {
            setSelected(null);
            push('loan', record.id);
          }}
        />
      ) : null}
      {popup ? (
        <IncomingPaymentPrompt
          key={popup.id}
          payment={popup}
          customCategories={store.finance.categories.map(cat => ({
            value: cat.id as import('../categories').ExpenseCategory,
            label: cat.name,
            icon: cat.icon,
          }))}
          onSaved={() => {
            setPopup(null);
            store.refresh().catch(e => store.setError(String(e)));
          }}
          onEdit={details => {
            const { categorySelected, ...values } = details;
            setEditor({ item: { ...popup, ...values }, categorySelected });
            setPopup(null);
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}
export default function MoneyNotedApp() {
  return (
    <SafeAreaProvider>
      <FinanceProvider>
        <Workspace />
      </FinanceProvider>
    </SafeAreaProvider>
  );
}
