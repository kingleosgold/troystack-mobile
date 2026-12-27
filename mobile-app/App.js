/**
 * TroyStack - React Native App
 * Privacy-First Precious Metals Portfolio Tracker
 * "Make Stacking Great Again" Edition 🪙
 */

import 'react-native-reanimated';
// metro.config.js turns on inline requires, which load a module on first use.
// These three have to run at launch: the gesture handler sets itself up, the
// URL polyfill fills in globals before any fetch builds a URL, and the
// background task has to be defined before iOS wakes the app to run it. Each
// is also on metro.config.js's LAUNCH_REQUIRES, since a bare import alone gets
// merged with the names App.js imports from the same module.
import 'react-native-gesture-handler';
import 'react-native-url-polyfill/auto';
import './src/utils/backgroundTasks';
import React, { useState, useEffect, useLayoutEffect, useRef, Component, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput,
  Alert, Modal, Platform, SafeAreaView, StatusBar, ActivityIndicator,
  Keyboard, TouchableWithoutFeedback, KeyboardAvoidingView, Dimensions, AppState, FlatList, Clipboard, Linking, Share,
  useColorScheme, RefreshControl, Switch, Image, Animated, LayoutAnimation, PanResponder, AccessibilityInfo,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import ErrorBoundary from './ErrorBoundary';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as LocalAuthentication from 'expo-local-authentication';
import { File, Paths } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { Audio, InterruptionModeIOS } from 'expo-av';
import { setAudioModeAsync as setAudioModeAsyncV2 } from 'expo-audio';
import TrackPlayer, { Capability, Event, State } from 'react-native-track-player';
import Purchases from 'react-native-purchases';
import * as Notifications from 'expo-notifications';
import { CloudStorage, CloudStorageScope } from 'react-native-cloud-storage';
import { initializePurchases, loginRevenueCat, hasGoldEntitlement, getUserEntitlements, restorePurchases, logoutRevenueCat, loadGoldOffering } from './src/utils/entitlements';
import { fetchWebPlan, mergePlans, readCachedWebPlan, cacheWebPlan, webPlanCacheKey, shouldRecheckWebPlan, withTimeout, WEB_PLAN_TIMEOUT_MS, WEB_PLAN_WRONG_ACCOUNT, revenueCatReadCounts, revenueCatListenerCounts } from './src/utils/webPlan';
import { syncStorePlanFor, strongerPlan, oncePerAccount } from './src/utils/storeSync';
import { sessionAuthHeader } from './src/utils/sessionAuth';
import { pushOffAlert, alertCreatedMessage, pushHint, alertScreenSubtitle, freeAlertsLabel, aboutAlertsLine } from './src/utils/pushOffAlert';
import { alertSaved, alertNotSavedCopy, mergeSyncedAlerts, deletedSinceStart, deletedOnServer, loadedAlerts, withCreatedAlert, nextAlertSync, withStoredAlerts, ALERTS_OWNER_KEY, alertsOwnedElsewhere, storedAlertsFor, claimsStoredAlerts, runAlertDelete } from './src/utils/alertSave';
import { latestWriteQueue } from './src/utils/profileWrites';
import { plainDashes, isQuotaRefusal, troyLimitPrompt, GUEST_MESSAGE_MAX, answeredTurns, guestAskBody, readGuestAsk, guestQuota, guestQuestionsLeft, guestQuestionsLine, guestLimitPrompt, FREE_PLAN_LINE, replyTimeLabel, groupConversations, FREE_CHAT_HISTORY, chatHistoryNote } from './src/utils/troyChat';
import { bubbleFrame, TROY_MARKDOWN_STYLE } from './src/utils/troyBubble';
import { ppSections, pp1971, ppCardRows, ppHasAny, PP_1971_NOTE, PP_1971_SOURCE } from './src/utils/purchasingPower';
import { unlockLine, TROY_GOLD_LINE, TROY_FREE_DAILY_QUESTIONS, speakFailure, listenRefusedPrompt, listenLimitPrompt, priceHistoryPrompt, upsellPlan, upsellTrial } from './src/utils/goldOffer';
import { FREE_HOLDINGS_LIMIT, holdingsLimitPrompt, scanLimitPrompt } from './src/utils/limitPrompt';
import { pullFailedAlert, pullFailedDue, pullUnsentDue, recordSyncOutcome } from './src/utils/pullFailed';
import { unsentCount, unsentSignOutAlert } from './src/utils/signOutUnsent';
import { SCAN_AI_NOTE, SCAN_SOURCE_MESSAGE, scanPickerButtons } from './src/utils/scanNotice';
import { fitAlertButtons } from './src/utils/alertButtons';
import { HOLDINGS_OWNER_KEY, asAddedBy, holdingMetal, mayAddEditedHolding, editMarkAhead, asRestoredBy, localHoldingsToSync, mayUploadLocalStack, pendingEdits, stackOwnerOf, syncedKeys, withEditMarks, withPendingEdits, withRetryMarks, withRowLookups, withoutGuestMark, withoutGuestMarkOn, withoutSentEditMark } from './src/utils/holdingsUpload';
import { GUEST_MODE_KEY, SEEN_FIRST_LAUNCH_KEY, isFirstLaunch, guestModeAtLaunch, canSaveHoldings, GUEST_SAVE_NOTE, GUEST_BANNER, GUEST_CONTINUE } from './src/utils/guestMode';
import { troyStarters, heldMetalsOf } from './src/utils/troyStarters';
import { quickPicksFor, applyQuickPick, isQuickPickChosen, formAfterMetalChange, starterPicks } from './src/utils/quickPicks';
import { duplicateHoldings, duplicateNote, formHasEntries } from './src/utils/duplicateHolding';
import { spotHeader, spotNote, metalNotLive, heldNotLive, partialNote, liveMovers } from './src/utils/spotNote';
import { priceSourceLine } from './src/utils/priceSource';
import { marketLine, marketStatus } from './src/utils/marketHours';
import { briefSignal, signalFetchDue, signalLabel } from './src/utils/briefSignal';
import { REPORT_FOOTER, mergeKnownSpots, pdfSafe, plColor, reportMoney, reportPct, reportPriceLines, reportReady, reportRows, reportWaiting, savedSpotsKnown } from './src/utils/stackReport';
import { SHARE_MODE_KEY, shareModeFrom, shareCardRows, shareHeadline, shareRowRight, shareRowSub, shareSpotLabel, shareCardDate } from './src/utils/shareCard';
import { saveSpotReply, fetchSpotRaw, FOREGROUND_PRICE_FETCH_TIMEOUT_MS } from './src/utils/spotReply';
import { runSpotFetch, dropStaleLive, stampLive } from './src/utils/spotFetch';
import { todaysUnitValue, offersTodaysValue, applyTodaysValue, formAfterTodaysValueChange, localDateString } from './src/utils/todaysValue';
import { spotForSave, premiumForSave, formWithTypedPremium, openedPremium, formAfterPriceChange } from './src/utils/spotSave';
import { createLatestOnly } from './src/utils/latestOnly';
import { clearDataPrompt, clearDataDone } from './src/utils/clearData';
import { FIRST_ALERT_OFFER_KEY, freeWeekOfferPending, topMetal, suggestedAlert, showFirstAlertOffer, firstAlertOfferCopy } from './src/utils/firstAlertOffer';
import { FREE_WEEK_OFFER_KEY, FREE_WEEK_OFFER_DELAY_MS, FREE_WEEK_OFFER_TROY_DELAY_MS, isFirstHolding, freeWeekOfferMoment, freeWeekOfferBlocker, freeWeekOfferCopy, watchAlerts } from './src/utils/freeWeekOffer';
import { logLifecycleEvent, getLifecycleLog, clearLifecycleLog } from './src/utils/lifecycleLogger';
import { checkMinVersion } from './src/utils/minVersion';
import { UPDATE_NUDGE_KEY, fetchStoreVersion, showUpdateNudge, updateNudgeCopy } from './src/utils/updateNudge';
import { syncRetryDelay, syncRetryDue } from './src/utils/syncRetry';
import { shouldSnapshot, snapshotDateKey, snapshotDateKeys, createSnapshotSaveLatch } from './src/utils/snapshotGate';
import { editOutlivesSwaps, holdingInStack } from './src/utils/editAcrossSync';
import { sendTroyReport, reportEmailUrl, reportText, REPORT_REASONS, SUPPORT_EMAIL } from './src/utils/troyReport';
import { syncWidgetData, isWidgetKitAvailable } from './src/utils/widgetKit';
import { WIDGET_PAYLOAD_KEY, LOCKED_WIDGET, widgetChanges, widgetPlanKnownFree } from './src/utils/widgetRefresh';
import { registerBackgroundFetch, getBackgroundFetchStatus } from './src/utils/backgroundTasks';
import { refusedHoldingsAlert } from './src/utils/refusedAlert';
import { withHoldingRestored, deleteMissAlert } from './src/utils/deleteMiss';
import { sendListDelete } from './src/utils/listDelete';
import { PENDING_DELETES_KEY, deleteQueueStore, deletesFor, withoutDeletes, withoutQueuedDeletes, queuedNotSending, deleteTurns } from './src/utils/deleteQueue';
import { cloudMissAlert, cloudMissDue } from './src/utils/cloudMiss';
import { pendingWrites, sendAllWithin, settleWithin, HOLDING_WRITES_WAIT_MS, SYNC_UPLOAD_WAIT_MS } from './src/utils/pendingWrites';
import { knownRows } from './src/utils/knownRows';
import { openDealerLink, onceUntilDismissed, DEALER_LINK_FAILED } from './src/utils/dealerLink';
import { CURRENCIES, CURRENCY_KEY, RATE_KEY, readCurrency, readHeldRate, readRateReply, rateDue, rateUrl, convertedLine } from './src/utils/currency';
import PieChart from './src/components/PieChart';
import ProgressBar from './src/components/ProgressBar';
import FloatingInput from './src/components/FloatingInput';
// LineChart removed — all charts now use ScrubChart
import Svg, { Path, Circle, Line, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import { Swipeable, GestureHandlerRootView, Gesture, GestureDetector } from 'react-native-gesture-handler';
import { NavigationContainer, useNavigation, DrawerActions } from '@react-navigation/native';
import { createDrawerNavigator, useDrawerStatus } from '@react-navigation/drawer';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
const Drawer = createDrawerNavigator();

// Fire the very-first lifecycle event at module load — before any component
// mounts. This timestamp marks JS bundle evaluation start for this process.
logLifecycleEvent('app:module_load');

// ============================================
// LIFECYCLE LOG DIAGNOSTIC SCREEN
// ============================================
// Visibility for the rapid-relaunch zero-state bug. Renders the persisted
// lifecycle event buffer with absolute timestamps and per-event deltas so
// gaps in the JS event loop are visually obvious. Bad-launch sequence vs
// good-launch sequence should differ in either order of events, missing
// events, or gap durations between them.

const LifecycleLogScreen = () => {
  const [entries, setEntries] = useState([]);

  // Poll every 1s — entries can be added asynchronously from many sites.
  useEffect(() => {
    let alive = true;
    const refresh = () => {
      getLifecycleLog().then(log => {
        if (alive) setEntries(log);
      }).catch(() => {});
    };
    refresh();
    const interval = setInterval(refresh, 1000);
    return () => { alive = false; clearInterval(interval); };
  }, []);

  const handleClear = () => {
    clearLifecycleLog().finally(() => setEntries([]));
  };

  const formatAbs = (ts) => {
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    const mmm = String(d.getMilliseconds()).padStart(3, '0');
    return `${hh}:${mm}:${ss}.${mmm}`;
  };

  const formatDelta = (deltaMs) => {
    if (deltaMs == null) return '';
    if (deltaMs < 1000) return `+${deltaMs}ms`;
    return `+${(deltaMs / 1000).toFixed(1)}s`;
  };

  const isErrorEvent = (e) => {
    if (typeof e.label === 'string' && e.label.toLowerCase().includes('error')) return true;
    if (e.payload && e.payload.ok === false) return true;
    return false;
  };

  // Build display rows newest-first. Each row carries the delta from the
  // PREVIOUS event chronologically (so reading top-to-bottom shows "gap
  // since previous"), and a session-separator flag when the delta exceeds
  // 30s (indicates a relaunch boundary).
  const rows = [];
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const prev = i > 0 ? entries[i - 1] : null;
    const delta = prev ? e.ts - prev.ts : null;
    rows.push({
      ...e,
      delta,
      sessionBreak: delta != null && delta > 30000,
    });
  }
  const displayRows = rows.slice().reverse();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.1)' }}>
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700' }}>Lifecycle Log</Text>
        <TouchableOpacity onPress={handleClear} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' }}>
          <Text style={{ color: '#a1a1aa', fontSize: 13, fontWeight: '600' }}>Clear</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12 }}>
        {displayRows.length === 0 ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <Text style={{ color: '#71717a', fontSize: 14 }}>No lifecycle events captured yet.</Text>
            <Text style={{ color: '#52525b', fontSize: 12, marginTop: 6, textAlign: 'center' }}>Force-quit and relaunch the app to capture a startup sequence.</Text>
          </View>
        ) : (
          displayRows.map((r, idx) => {
            const isError = isErrorEvent(r);
            const labelColor = isError ? '#ef4444' : '#d4d4d8';
            // r.sessionBreak is true on the first event of a new session
            // chronologically (B, where prev-event A is from a prior session
            // separated by a >30s gap). In newest-first order B appears
            // ABOVE A, so the boundary marker must render AFTER B (between
            // B and A) — putting events above the divider on the newer side
            // and events below on the older side.
            return (
              <React.Fragment key={`${r.ts}-${idx}`}>
                <View style={{ marginBottom: 8, padding: 10, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(255,255,255,0.02)' }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Text style={{ color: '#a1a1aa', fontSize: 11, fontFamily: 'Courier' }}>{formatAbs(r.ts)}</Text>
                    <Text style={{ color: '#71717a', fontSize: 11, fontFamily: 'Courier' }}>{formatDelta(r.delta)}</Text>
                  </View>
                  <Text style={{ color: labelColor, fontSize: 13, fontFamily: 'Courier', fontWeight: '600' }}>{r.label}</Text>
                  {r.payload !== undefined && (
                    <Text style={{ color: '#71717a', fontSize: 11, fontFamily: 'Courier', marginTop: 2 }} numberOfLines={4}>
                      {JSON.stringify(r.payload)}
                    </Text>
                  )}
                </View>
                {r.sessionBreak && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 12 }}>
                    <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(212,168,67,0.3)' }} />
                    <Text style={{ color: '#C9A84C', fontSize: 11, fontWeight: '600', paddingHorizontal: 8, letterSpacing: 0.5 }}>── new session ──</Text>
                    <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(212,168,67,0.3)' }} />
                  </View>
                )}
              </React.Fragment>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

// ============================================
// VOICE TIMING DIAGNOSTIC BUFFER
// ============================================
// Captures last N playTroyVoice timing summaries (from PR #22's instrumentation)
// for in-app display via the "Voice Timings" debug screen. Module scope so it
// persists across re-renders but resets on app reload. Jon's on Windows with no
// Mac Console.app access — this is the visibility layer for the timing data.

const voiceTimingHistory = [];
const VOICE_TIMING_HISTORY_MAX = 10;

const recordVoiceTiming = (timings) => {
  voiceTimingHistory.push({
    timestamp: Date.now(),
    ...timings,
  });
  if (voiceTimingHistory.length > VOICE_TIMING_HISTORY_MAX) {
    voiceTimingHistory.shift();
  }
};

const getVoiceTimingHistory = () => [...voiceTimingHistory]; // defensive copy
const clearVoiceTimingHistory = () => {
  voiceTimingHistory.length = 0;
};

const VoiceTimingsScreen = () => {
  const [entries, setEntries] = useState(getVoiceTimingHistory());

  // Poll every 1s so new entries appear without manual refresh.
  // Cheap: just reads a module-level array.
  useEffect(() => {
    const interval = setInterval(() => {
      setEntries(getVoiceTimingHistory());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleClear = () => {
    clearVoiceTimingHistory();
    setEntries([]);
  };

  // Color-code total time: green <5s, yellow 5-15s, red >15s.
  const colorForTotal = (totalMs) => {
    if (totalMs == null) return '#71717a';
    if (totalMs < 5000) return '#10b981';
    if (totalMs < 15000) return '#f59e0b';
    return '#ef4444';
  };

  // Identify the dominant step in the dataset (average per step across all entries).
  let slowestStepNote = null;
  if (entries.length > 0) {
    const steps = ['voice:fetch', 'voice:arrayBuffer', 'voice:write', 'voice:createAsync'];
    const sums = {};
    const counts = {};
    for (const e of entries) {
      for (const s of steps) {
        const v = e[s];
        if (typeof v === 'number') {
          sums[s] = (sums[s] || 0) + v;
          counts[s] = (counts[s] || 0) + 1;
        }
      }
    }
    let topStep = null;
    let topAvg = -1;
    for (const s of steps) {
      if (counts[s]) {
        const avg = sums[s] / counts[s];
        if (avg > topAvg) {
          topAvg = avg;
          topStep = s;
        }
      }
    }
    if (topStep) {
      slowestStepNote = `Slowest step (avg over ${entries.length} entries): ${topStep} ≈ ${Math.round(topAvg)}ms`;
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.1)' }}>
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700' }}>Voice Timings</Text>
        <TouchableOpacity onPress={handleClear} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' }}>
          <Text style={{ color: '#a1a1aa', fontSize: 13, fontWeight: '600' }}>Clear</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12 }}>
        {entries.length === 0 ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <Text style={{ color: '#71717a', fontSize: 14 }}>No timings captured yet.</Text>
            <Text style={{ color: '#52525b', fontSize: 12, marginTop: 6, textAlign: 'center' }}>Tap "Listen" on a Troy reply to capture a timing entry.</Text>
          </View>
        ) : (
          entries.slice().reverse().map((e, idx) => {
            const ts = new Date(e.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            const total = e['voice:total'] ?? e['voice:elapsed'];
            const totalColor = colorForTotal(total);
            const isErrorPath = e['voice:total'] == null && e['voice:elapsed'] != null;
            return (
              <View key={`${e.timestamp}-${idx}`} style={{ marginBottom: 12, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(255,255,255,0.02)' }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <Text style={{ color: '#a1a1aa', fontSize: 12 }}>{ts}{isErrorPath ? '  (error path)' : ''}</Text>
                  <Text style={{ color: totalColor, fontSize: 14, fontWeight: '700' }}>
                    {isErrorPath ? 'voice:elapsed' : 'voice:total'}: {total != null ? `${total}ms` : '—'}
                  </Text>
                </View>
                {['voice:fetch', 'voice:arrayBuffer', 'voice:write', 'voice:createAsync'].map((k) => (
                  <Text key={k} style={{ color: '#d4d4d8', fontSize: 12, fontFamily: 'Courier' }}>
                    {k}: {e[k] != null ? `${e[k]}ms` : '—'}
                  </Text>
                ))}
              </View>
            );
          })
        )}
        {slowestStepNote && (
          <Text style={{ color: '#71717a', fontSize: 12, marginTop: 8, marginBottom: 24, textAlign: 'center' }}>
            {slowestStepNote}
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

// ============================================
// PREVIEW CONTEXT + BOTTOM SHEET
// ============================================

const PreviewContext = React.createContext();

function PreviewProvider({ children }) {
  const [previewContent, setPreviewContent] = useState(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const onOpenFullRef = useRef(null);

  const openPreview = useCallback((content) => {
    setPreviewContent(content);
    setPreviewVisible(true);
  }, []);

  const closePreview = useCallback(() => {
    setPreviewVisible(false);
    setTimeout(() => setPreviewContent(null), 300);
  }, []);

  const setOnOpenFull = useCallback((fn) => { onOpenFullRef.current = fn; }, []);
  const handleOpenFull = useCallback(() => {
    if (onOpenFullRef.current && previewContent) {
      onOpenFullRef.current(previewContent);
      closePreview();
    }
  }, [previewContent, closePreview]);

  return (
    <PreviewContext.Provider value={{ openPreview, closePreview, handleOpenFull, setOnOpenFull, previewContent, previewVisible }}>
      {children}
    </PreviewContext.Provider>
  );
}

function usePreview() {
  return React.useContext(PreviewContext);
}

// Preview content components
const PREVIEW_METAL_COLORS = { gold: '#D4A843', silver: '#C0C0C0', platinum: '#7BB3D4', palladium: '#6BBF8A' };

function formatBriefGeneratedAt(generatedAt) {
  if (!generatedAt) return '';
  const d = new Date(generatedAt);
  if (isNaN(d.getTime())) return '';
  const time = d.toLocaleTimeString('en-US', {
    timeZone: 'America/New_York',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${time} ET`;
}

function PreviewChart({ data, chartType }) {
  if (!data) return <Text style={{ color: '#52525b', padding: 24 }}>No chart data available</Text>;

  if (chartType === 'ratio') {
    const ratio = data.ratio || 'N/A';
    return (
      <View style={{ padding: 24 }}>
        <Text style={{ color: '#fff', fontSize: 48, fontWeight: '700', textAlign: 'center', marginBottom: 4 }}>{ratio}</Text>
        <Text style={{ color: '#71717a', fontSize: 14, textAlign: 'center', marginBottom: 24 }}>Gold / Silver Ratio</Text>
        <View style={{ backgroundColor: '#1a1a1a', borderRadius: 12, padding: 16 }}>
          <Text style={{ color: '#a1a1aa', fontSize: 14, lineHeight: 20 }}>
            The gold-to-silver ratio measures how many ounces of silver it takes to buy one ounce of gold.
            Historically, ratios above 80 have preceded significant silver rallies.
          </Text>
        </View>
      </View>
    );
  }

  // Spot price display
  const metals = [
    { key: 'gold', label: 'Gold', price: data.goldPrice, color: PREVIEW_METAL_COLORS.gold },
    { key: 'silver', label: 'Silver', price: data.silverPrice, color: PREVIEW_METAL_COLORS.silver },
    { key: 'platinum', label: 'Platinum', price: data.platinumPrice, color: PREVIEW_METAL_COLORS.platinum },
    { key: 'palladium', label: 'Palladium', price: data.palladiumPrice, color: PREVIEW_METAL_COLORS.palladium },
  ].filter(m => m.price);

  return (
    <View style={{ padding: 16 }}>
      {metals.map(m => {
        const chg = data.change?.[m.key];
        const pct = chg?.percent;
        const isUp = pct >= 0;
        return (
          <View key={m.key} style={{ backgroundColor: '#1a1a1a', borderRadius: 12, padding: 16, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View>
              <Text style={{ color: m.color, fontSize: 13, fontWeight: '600', marginBottom: 2 }}>{m.label}</Text>
              <Text style={{ color: '#fff', fontSize: 24, fontWeight: '700' }}>${m.price?.toFixed(2)}</Text>
            </View>
            {pct != null && (
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: isUp ? '#22c55e' : '#ef4444', fontSize: 16, fontWeight: '700' }}>{isUp ? '+' : ''}{pct.toFixed(2)}%</Text>
                {chg?.amount != null && <Text style={{ color: '#71717a', fontSize: 12 }}>{isUp ? '+' : ''}${chg.amount.toFixed(2)}</Text>}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

function PreviewArticle({ article }) {
  return (
    <View style={{ padding: 24 }}>
      <Text style={{ color: '#C9A84C', fontSize: 20, fontWeight: '700', marginBottom: 12 }}>{article?.title || 'Stack Signal'}</Text>
      {article?.troy_commentary ? (
        <Text style={{ color: '#d4d4d8', fontSize: 15, lineHeight: 22 }}>{article.troy_commentary}</Text>
      ) : (
        <Text style={{ color: '#71717a', fontSize: 14 }}>Open the Stack Signal tab for the latest articles.</Text>
      )}
    </View>
  );
}

function PreviewPortfolio({ data }) {
  if (!data) return <Text style={{ color: '#52525b', padding: 24 }}>No portfolio data available</Text>;

  const { totalValue, totalCost, totalGain, totalGainPercent, metalTotals, holdings } = data;
  const isPositive = totalGain >= 0;
  const metalEntries = metalTotals ? Object.entries(metalTotals).filter(([_, v]) => v.oz > 0) : [];

  return (
    <View style={{ padding: 16 }}>
      {/* Total value */}
      <View style={{ alignItems: 'center', marginBottom: 20, paddingVertical: 16 }}>
        <Text style={{ color: '#71717a', fontSize: 13, marginBottom: 4 }}>Total Stack Value</Text>
        <Text style={{ color: '#fff', fontSize: 36, fontWeight: '700' }}>${totalValue?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
          <Text style={{ color: isPositive ? '#22c55e' : '#ef4444', fontSize: 16, fontWeight: '700' }}>
            {isPositive ? '+' : ''}${totalGain?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
          </Text>
          <Text style={{ color: isPositive ? '#22c55e' : '#ef4444', fontSize: 14 }}>
            ({isPositive ? '+' : ''}{parseFloat(totalGainPercent || 0)}%)
          </Text>
        </View>
      </View>

      {/* Metal breakdown */}
      {metalEntries.map(([metal, vals]) => {
        const value = vals.oz * (data[`${metal}Price`] || (metal === 'gold' ? data.goldPrice : data.silverPrice) || 0);
        const gain = value - vals.cost;
        const gainPct = vals.cost > 0 ? ((gain / vals.cost) * 100) : 0;
        const color = PREVIEW_METAL_COLORS[metal] || '#C0C0C0';
        return (
          <View key={metal} style={{ backgroundColor: '#1a1a1a', borderRadius: 12, padding: 14, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={{ color, fontSize: 14, fontWeight: '600', marginBottom: 2 }}>{metal.charAt(0).toUpperCase() + metal.slice(1)}</Text>
              <Text style={{ color: '#a1a1aa', fontSize: 12 }}>{vals.oz.toFixed(2)} oz</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>${value.toFixed(2)}</Text>
              <Text style={{ color: gain >= 0 ? '#22c55e' : '#ef4444', fontSize: 12 }}>{gain >= 0 ? '+' : ''}{gainPct.toFixed(1)}%</Text>
            </View>
          </View>
        );
      })}

      {/* Cost basis line */}
      <View style={{ marginTop: 8, paddingTop: 12, borderTopWidth: 0.5, borderTopColor: 'rgba(255,255,255,0.1)', flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: '#71717a', fontSize: 13 }}>Cost Basis</Text>
        <Text style={{ color: '#a1a1aa', fontSize: 13, fontWeight: '600' }}>${totalCost?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}</Text>
      </View>
    </View>
  );
}

function PreviewDailyBrief({ data }) {
  const briefDate = data?.date
    ? new Date(data.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : '';
  const generatedAtLabel = formatBriefGeneratedAt(data?.generated_at);
  let headerText = 'Daily Brief';
  if (briefDate) headerText += ` · ${briefDate}`;
  if (generatedAtLabel) headerText += ` · as of ${generatedAtLabel}`;

  return (
    <View style={{ padding: 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <Text style={{ fontSize: 20 }}>☀️</Text>
        <Text style={{ color: '#C9A84C', fontSize: 18, fontWeight: '700' }}>{headerText}</Text>
      </View>
      {data?.brief_text ? (
        <Text style={{ color: '#d4d4d8', fontSize: 15, lineHeight: 22 }}>{data.brief_text}</Text>
      ) : (
        <Text style={{ color: '#71717a', fontSize: 14 }}>Open the Dashboard to read today's brief from Troy.</Text>
      )}
    </View>
  );
}

function PreviewDealerComparison({ data }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
      <Text style={{ color: '#C9A84C', fontSize: 18, fontWeight: '700', marginBottom: 8 }}>Dealer Comparison</Text>
      <Text style={{ color: '#71717a', fontSize: 14, textAlign: 'center' }}>Open Compare Dealers from the sidebar for live pricing.</Text>
    </View>
  );
}

function PreviewCostBasis({ data }) {
  if (!data?.holdings?.length) return <Text style={{ color: '#52525b', padding: 24 }}>No holdings data available</Text>;

  const { holdings, totalCost, totalValue } = data;

  // Group by metal
  const byMetal = {};
  for (const h of holdings) {
    if (!byMetal[h.metal]) byMetal[h.metal] = { items: [], totalOz: 0, totalCost: 0, totalValue: 0 };
    byMetal[h.metal].items.push(h);
    byMetal[h.metal].totalOz += parseFloat(h.totalOz);
    byMetal[h.metal].totalCost += parseFloat(h.totalCost);
    byMetal[h.metal].totalValue += parseFloat(h.currentValue);
  }

  return (
    <View style={{ padding: 16 }}>
      {Object.entries(byMetal).map(([metal, d]) => {
        const avgCost = d.totalOz > 0 ? d.totalCost / d.totalOz : 0;
        const color = PREVIEW_METAL_COLORS[metal] || '#C0C0C0';
        const gain = d.totalValue - d.totalCost;
        return (
          <View key={metal} style={{ backgroundColor: '#1a1a1a', borderRadius: 12, padding: 14, marginBottom: 10 }}>
            <Text style={{ color, fontSize: 15, fontWeight: '700', marginBottom: 8 }}>{metal.charAt(0).toUpperCase() + metal.slice(1)}</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ color: '#71717a', fontSize: 13 }}>Avg Cost/oz</Text>
              <Text style={{ color: '#d4d4d8', fontSize: 13, fontWeight: '600' }}>${avgCost.toFixed(2)}</Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ color: '#71717a', fontSize: 13 }}>Total Invested</Text>
              <Text style={{ color: '#d4d4d8', fontSize: 13 }}>${d.totalCost.toFixed(2)}</Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ color: '#71717a', fontSize: 13 }}>Current Value</Text>
              <Text style={{ color: '#d4d4d8', fontSize: 13 }}>${d.totalValue.toFixed(2)}</Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: '#71717a', fontSize: 13 }}>Gain/Loss</Text>
              <Text style={{ color: gain >= 0 ? '#22c55e' : '#ef4444', fontSize: 13, fontWeight: '600' }}>{gain >= 0 ? '+' : ''}${gain.toFixed(2)}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function PreviewSpeculation({ data }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
      <Text style={{ color: '#C9A84C', fontSize: 18, fontWeight: '700', marginBottom: 8 }}>What If...</Text>
      <Text style={{ color: '#71717a', fontSize: 14, textAlign: 'center' }}>Open the Speculation Tool from Analytics for scenario modeling.</Text>
    </View>
  );
}

function PreviewPurchasingPower({ data }) {
  const sections = ppSections(data);
  const then1971 = pp1971(data);
  if (sections.length === 0 && then1971.length === 0) return <Text style={{ color: '#52525b', padding: 24 }}>No purchasing power data available</Text>;

  const PPRow = ({ icon, label, value }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.06)' }}>
      <Text style={{ fontSize: 18, width: 30, textAlign: 'center' }}>{icon}</Text>
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={{ color: '#d4d4d8', fontSize: 14 }}>{label}</Text>
      </View>
      <Text style={{ color: '#C9A84C', fontSize: 16, fontWeight: '700' }}>{value}</Text>
    </View>
  );
  const TITLE_COLORS = { stack: '#fff', gold: '#D4A843', silver: '#C0C0C0' };

  return (
    <View style={{ padding: 16 }}>
      {sections.map((sec) => (
        <View key={sec.key}>
          <Text style={{ color: TITLE_COLORS[sec.key], fontSize: sec.key === 'stack' ? 18 : 15, fontWeight: '700', marginBottom: sec.subtitle ? 4 : 8 }}>{sec.title}</Text>
          {!!sec.subtitle && <Text style={{ color: '#71717a', fontSize: 13, marginBottom: 12 }}>{sec.subtitle}</Text>}
          <View style={{ backgroundColor: '#1a1a1a', borderRadius: 12, paddingHorizontal: 14, marginBottom: 20 }}>
            {sec.rows.map((r) => <PPRow key={r.label} icon={r.icon} label={r.label} value={r.value} />)}
          </View>
        </View>
      ))}

      {then1971.length > 0 && (
        <>
          <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700', marginBottom: 8 }}>vs. 1971 (Nixon Shock)</Text>
          <View style={{ backgroundColor: '#1a1a1a', borderRadius: 12, padding: 14 }}>
            {then1971.map((line) => (
              <View key={line.key} style={{ marginBottom: 12 }}>
                <Text style={{ color: line.metal === 'gold' ? '#D4A843' : '#C0C0C0', fontSize: 13, fontWeight: '600', marginBottom: 4 }}>{line.title}</Text>
                <Text style={{ color: '#a1a1aa', fontSize: 13, lineHeight: 18 }}>
                  1971: 1 oz {line.metal} bought about {line.then} {line.unit}.{'\n'}
                  Today: 1 oz {line.metal} buys <Text style={{ color: '#C9A84C', fontWeight: '700' }}>{line.today}</Text> {line.unit}.
                </Text>
              </View>
            ))}
            <Text style={{ color: '#52525b', fontSize: 12, fontStyle: 'italic' }}>{PP_1971_NOTE}</Text>
            {then1971.some((l) => l.fromTable) && <Text style={{ color: '#52525b', fontSize: 11, marginTop: 6 }}>{PP_1971_SOURCE}</Text>}
          </View>
        </>
      )}
    </View>
  );
}

// ============================================
// INLINE RICH CONTENT CARDS (inside Troy's message bubble)
// ============================================

const INLINE_CARD_STYLE = {
  backgroundColor: 'rgba(255,255,255,0.05)',
  borderRadius: 8,
  borderWidth: 0.5,
  borderColor: 'rgba(255,255,255,0.1)',
  padding: 12,
  marginTop: 8,
};

function InlinePortfolioCard({ data }) {
  if (!data) return null;
  const { totalValue, totalGain, totalGainPercent, metalTotals } = data;
  const isPositive = totalGain >= 0;
  const metalEntries = metalTotals ? Object.entries(metalTotals).filter(([_, v]) => v.oz > 0) : [];

  return (
    <View style={INLINE_CARD_STYLE}>
      <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, marginBottom: 2 }}>Total Stack Value</Text>
      <Text style={{ color: '#DAA520', fontSize: 22, fontWeight: '700' }}>
        ${totalValue?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
      </Text>
      <Text style={{ color: isPositive ? '#4ADE80' : '#EF4444', fontSize: 13, fontWeight: '600', marginBottom: 8 }}>
        {isPositive ? '+' : ''}${totalGain?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'} ({isPositive ? '+' : ''}{parseFloat(totalGainPercent || 0)}%) {isPositive ? '▲' : '▼'}
      </Text>
      {metalEntries.map(([metal, vals]) => {
        const price = data[`${metal}Price`] || 0;
        const value = vals.oz * price;
        const gain = value - vals.cost;
        const gainPct = vals.cost > 0 ? ((gain / vals.cost) * 100) : 0;
        const color = PREVIEW_METAL_COLORS[metal] || '#C0C0C0';
        return (
          <View key={metal} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 3 }}>
            <Text style={{ color, fontSize: 12, fontWeight: '600', width: 50 }}>{metal.charAt(0).toUpperCase() + metal.slice(1)}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, flex: 1 }}>{vals.oz.toFixed(vals.oz >= 100 ? 0 : 2)} oz</Text>
            <Text style={{ color: '#d4d4d8', fontSize: 12, fontWeight: '600', marginRight: 8 }}>${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value.toFixed(0)}</Text>
            <Text style={{ color: gain >= 0 ? '#4ADE80' : '#EF4444', fontSize: 11 }}>{gain >= 0 ? '+' : ''}{gainPct.toFixed(1)}%</Text>
          </View>
        );
      })}
    </View>
  );
}

function InlinePriceCard({ data }) {
  if (!data) return null;
  const metals = [
    { key: 'gold', label: 'Gold', price: data.goldPrice, color: PREVIEW_METAL_COLORS.gold },
    { key: 'silver', label: 'Silver', price: data.silverPrice, color: PREVIEW_METAL_COLORS.silver },
  ].filter(m => m.price);

  return (
    <View style={INLINE_CARD_STYLE}>
      {metals.map((m, i) => {
        const chg = data.change?.[m.key];
        const pct = chg?.percent;
        const isUp = pct >= 0;
        return (
          <View key={m.key} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: i > 0 ? 4 : 0, marginTop: i > 0 ? 4 : 0, borderTopWidth: i > 0 ? 0.5 : 0, borderTopColor: 'rgba(255,255,255,0.06)' }}>
            <Text style={{ color: m.color, fontSize: 13, fontWeight: '600' }}>{m.label}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ color: '#DAA520', fontSize: 14, fontWeight: '700' }}>${m.price?.toFixed(2)}</Text>
              {pct != null && (
                <Text style={{ color: isUp ? '#4ADE80' : '#EF4444', fontSize: 12, fontWeight: '600' }}>
                  {isUp ? '▲' : '▼'} {Math.abs(pct).toFixed(1)}%
                </Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function InlineRatioCard({ data }) {
  if (!data) return null;
  const ratio = data.ratio;
  const ratioDisplay = typeof ratio === 'number' ? ratio.toFixed(1) : (ratio || 'N/A');
  return (
    <View style={INLINE_CARD_STYLE}>
      <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, marginBottom: 2 }}>Gold/Silver Ratio</Text>
      <Text style={{ color: '#DAA520', fontSize: 28, fontWeight: '700', marginBottom: 4 }}>{ratioDisplay}</Text>
      <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, lineHeight: 15 }}>
        {data.interpretation || 'Historically, ratios above 80 have preceded significant silver rallies.'}
      </Text>
    </View>
  );
}

function InlineCostBasisCard({ data }) {
  if (!data?.holdings?.length) return null;
  const { holdings, totalCost, totalValue } = data;

  const byMetal = {};
  for (const h of holdings) {
    if (!byMetal[h.metal]) byMetal[h.metal] = { totalOz: 0, totalCost: 0, totalValue: 0 };
    byMetal[h.metal].totalOz += parseFloat(h.totalOz);
    byMetal[h.metal].totalCost += parseFloat(h.totalCost);
    byMetal[h.metal].totalValue += parseFloat(h.currentValue);
  }

  return (
    <View style={INLINE_CARD_STYLE}>
      <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, marginBottom: 6 }}>Cost Basis</Text>
      {Object.entries(byMetal).map(([metal, d]) => {
        const avgCost = d.totalOz > 0 ? d.totalCost / d.totalOz : 0;
        const spotPrice = d.totalOz > 0 ? d.totalValue / d.totalOz : 0;
        const color = PREVIEW_METAL_COLORS[metal] || '#C0C0C0';
        return (
          <View key={metal} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 2 }}>
            <Text style={{ color, fontSize: 12, fontWeight: '600', width: 55 }}>{metal.charAt(0).toUpperCase() + metal.slice(1)}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, flex: 1 }}>Avg ${avgCost.toFixed(0)}/oz</Text>
            <Text style={{ color: '#DAA520', fontSize: 12 }}>→ Now ${spotPrice.toFixed(0)}</Text>
          </View>
        );
      })}
      <View style={{ borderTopWidth: 0.5, borderTopColor: 'rgba(255,255,255,0.06)', marginTop: 6, paddingTop: 6, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11 }}>Invested: ${totalCost?.toLocaleString(undefined, { maximumFractionDigits: 0 })}</Text>
        <Text style={{ color: '#DAA520', fontSize: 11, fontWeight: '600' }}>Value: ${totalValue?.toLocaleString(undefined, { maximumFractionDigits: 0 })}</Text>
      </View>
    </View>
  );
}

function InlinePurchasingPowerCard({ data, onExpand }) {
  if (!data) return null;
  const cardRows = ppCardRows(data);
  const goldOil = pp1971(data).find((l) => l.key === 'goldOil');
  if (!ppHasAny(data)) return null;
  return (
    <View style={INLINE_CARD_STYLE}>
      <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, marginBottom: 6 }}>{cardRows.length > 0 ? 'Your Stack Buys' : 'Purchasing Power'}</Text>
      {cardRows.map((r) => (
        <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 2 }}>
          <Text style={{ color: '#DAA520', fontSize: 13, fontWeight: '700', marginRight: 4 }}>{r.value}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>{r.short}</Text>
        </View>
      ))}
      {!!goldOil && (
        <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10, marginTop: 6, lineHeight: 14 }}>
          vs 1971: 1 oz gold bought about {goldOil.then} barrels. Today: {goldOil.today} barrels.
        </Text>
      )}
      {onExpand && (
        <TouchableOpacity onPress={onExpand} style={{ marginTop: 6 }}>
          <Text style={{ color: '#DAA520', fontSize: 12, fontWeight: '600' }}>See full breakdown →</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// Linking.openURL reads this, so it's never passed bare.
const openInBrowser = (url) => Linking.openURL(url);

// Repeated taps on a dead link put up one alert, not a stack of them.
const showDealerLinkFailed = onceUntilDismissed((dismiss) => {
  Alert.alert(
    DEALER_LINK_FAILED.title,
    DEALER_LINK_FAILED.message,
    [{ text: 'OK', onPress: dismiss }],
    { cancelable: true, onDismiss: dismiss }
  );
});

function InlineDealerCard({ data }) {
  if (!data) return null;
  // Support new shape (data.dealers array) and legacy shape (single data.dealer/url)
  const dealers = data.dealers || (data.dealer && data.url ? [{ dealer: data.dealer, url: data.url }] : []);
  if (dealers.length === 0) return null;

  return (
    <View style={INLINE_CARD_STYLE}>
      <Text style={{ color: '#DAA520', fontSize: 14, fontWeight: '600', marginBottom: 4 }}>{data.product}</Text>
      <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11, marginBottom: 8 }}>We may earn a commission from these links.</Text>
      {dealers.map((d, i) => (
        <TouchableOpacity
          key={i}
          onPress={() => openDealerLink(d.url, openInBrowser, showDealerLinkFailed)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: 8,
            borderTopWidth: i > 0 ? 0.5 : 0,
            borderTopColor: 'rgba(255,255,255,0.06)',
          }}
        >
          <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>Shop on {d.dealer}</Text>
          <Text style={{ color: '#DAA520', fontSize: 16 }}>→</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function renderInlineCard(preview, openPreview) {
  if (!preview) return null;
  switch (preview.type) {
    case 'portfolio':
      return <InlinePortfolioCard data={preview.data} />;
    case 'purchasing_power':
      return <InlinePurchasingPowerCard data={preview.data} onExpand={() => openPreview(preview)} />;
    case 'cost_basis':
      return <InlineCostBasisCard data={preview.data} />;
    case 'dealer_link':
      return <InlineDealerCard data={preview.data} />;
    case 'chart':
      if (preview.chartType === 'spot_price') return <InlinePriceCard data={preview.data} />;
      if (preview.chartType === 'ratio') return <InlineRatioCard data={preview.data} />;
      return null;
    default:
      return null;
  }
}

function shouldShowPreviewButton(preview) {
  if (!preview) return false;
  const bottomSheetTypes = ['signal_article', 'daily_brief', 'dealer_comparison', 'speculation'];
  if (preview.type === 'chart' && preview.data?.chartData) return true;
  return bottomSheetTypes.includes(preview.type);
}

function getPreviewLabel(preview) {
  if (!preview) return 'View Details';
  switch (preview.type) {
    case 'portfolio': return 'View Portfolio';
    case 'chart':
      if (preview.chartType === 'ratio') return 'View Ratio';
      return 'View Chart';
    case 'cost_basis': return 'View Cost Basis';
    case 'daily_brief': return 'View Daily Brief';
    case 'signal_article': return 'View Article';
    case 'dealer_comparison': return 'View Dealers';
    case 'dealer_link': return `Shop ${preview.data?.product || 'Dealer'}`;
    case 'speculation': return 'View Analysis';
    case 'purchasing_power': return 'View Purchasing Power';
    default: return 'View Details';
  }
}

function renderPreviewContent(content) {
  if (!content) return null;
  switch (content.type) {
    case 'chart': return <PreviewChart data={content.data} chartType={content.chartType} />;
    case 'signal_article': return <PreviewArticle article={content.data} />;
    case 'portfolio': return <PreviewPortfolio data={content.data} />;
    case 'daily_brief': return <PreviewDailyBrief data={content.data} />;
    case 'dealer_comparison': return <PreviewDealerComparison data={content.data} />;
    case 'cost_basis': return <PreviewCostBasis data={content.data} />;
    case 'speculation': return <PreviewSpeculation data={content.data} />;
    case 'purchasing_power': return <PreviewPurchasingPower data={content.data} />;
    default: return <Text style={{ color: '#fff', padding: 24 }}>Unknown content type: {content.type}</Text>;
  }
}

// Preview title based on content type
function getPreviewTitle(content) {
  if (!content) return 'Preview';
  switch (content.type) {
    case 'chart': return content.chartType === 'portfolio_performance' ? 'Portfolio Performance' : content.chartType === 'spot_price' ? 'Spot Price' : 'Chart';
    case 'signal_article': return content.data?.title || 'Stack Signal';
    case 'portfolio': return 'Portfolio Summary';
    case 'daily_brief': return "Troy's Daily Brief";
    case 'dealer_comparison': return 'Dealer Comparison';
    case 'cost_basis': return 'Cost Basis';
    case 'speculation': return 'What If...';
    case 'purchasing_power': return 'Purchasing Power';
    default: return 'Preview';
  }
}

// Full-screen bottom sheet for previewing content
const SCREEN_HEIGHT = Dimensions.get('window').height;

function PreviewBottomSheet() {
  const { previewContent, previewVisible, closePreview, handleOpenFull } = usePreview();
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(SCREEN_HEIGHT);
  const overlayOpacity = useSharedValue(0);

  useEffect(() => {
    if (previewVisible) {
      translateY.value = withSpring(0, { damping: 30, stiffness: 300, overshootClamping: true });
      overlayOpacity.value = withTiming(1, { duration: 200 });
    } else {
      translateY.value = withTiming(SCREEN_HEIGHT, { duration: 250 });
      overlayOpacity.value = withTiming(0, { duration: 200 });
    }
  }, [previewVisible]);

  const startY = useSharedValue(0);
  const panGesture = Gesture.Pan()
    .onStart(() => { startY.value = translateY.value; })
    .onUpdate((event) => {
      translateY.value = Math.max(0, startY.value + event.translationY);
    })
    .onEnd((event) => {
      if (event.translationY > 100 || event.velocityY > 500) {
        translateY.value = withTiming(SCREEN_HEIGHT, { duration: 250 });
        overlayOpacity.value = withTiming(0, { duration: 200 });
        runOnJS(closePreview)();
      } else {
        translateY.value = withSpring(0, { damping: 30, stiffness: 300, overshootClamping: true });
      }
    });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
    pointerEvents: overlayOpacity.value > 0.01 ? 'auto' : 'none',
  }));

  if (!previewContent && !previewVisible) return null;

  const title = getPreviewTitle(previewContent);

  return (
    <>
      {/* Dark overlay */}
      <Reanimated.View style={[{
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 9990,
      }, overlayStyle]}>
        <TouchableWithoutFeedback onPress={closePreview}>
          <View style={{ flex: 1 }} />
        </TouchableWithoutFeedback>
      </Reanimated.View>

      {/* Bottom sheet */}
      <GestureDetector gesture={panGesture}>
        <Reanimated.View style={[{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: '#0F0F13', zIndex: 9991,
          borderTopLeftRadius: 16, borderTopRightRadius: 16,
          paddingTop: insets.top,
        }, sheetStyle]}>
          {/* Drag handle */}
          <View style={{ alignItems: 'center', paddingTop: 8, paddingBottom: 4 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)' }} />
          </View>

          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.1)' }}>
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700', flex: 1 }} numberOfLines={1}>{title}</Text>
            <TouchableOpacity onPress={handleOpenFull} style={{ marginRight: 16 }}>
              <Text style={{ color: '#C9A84C', fontSize: 14, fontWeight: '600' }}>Open full</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={closePreview} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={{ color: '#71717a', fontSize: 22, fontWeight: '300' }}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Content */}
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) }}>
            {renderPreviewContent(previewContent)}
          </ScrollView>
        </Reanimated.View>
      </GestureDetector>
    </>
  );
}

// Small component to capture drawer navigation ref inside the screen
function DrawerNavCapture({ onCapture }) {
  const nav = useNavigation();
  const captured = useRef(false);
  useEffect(() => {
    if (nav && !captured.current) {
      captured.current = true;
      onCapture(nav);
    }
  }, [nav]);
  return null;
}

// Reports whether the side drawer is open, so the free week offer waits for
// it to close. Renders inside the drawer's screen, like DrawerNavCapture.
function DrawerStatusCapture({ onChange }) {
  const open = useDrawerStatus() === 'open';
  useEffect(() => {
    onChange(open);
  }, [open]);
  return null;
}
import GoldPaywall from './src/components/GoldPaywall';
import Tutorial from './src/components/Tutorial';
import TroyCoinIcon from './src/components/TroyCoinIcon';
import GlobeIcon from './src/components/GlobeIcon';
import StackSignalIcon from './src/components/StackSignalIcon';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { AppleLogo, GoogleLogo, ProfileIcon, DashboardIcon, HoldingsIcon, AnalyticsIcon, SettingsIcon, SortIcon, TodayIcon, BellIcon, TrendingUpIcon, CalculatorIcon, TrophyIcon } from './src/components/icons';
import {
  fetchHoldings,
  addHolding,
  updateHolding,
  deleteHolding as deleteHoldingFromSupabase,
  fullSync,
  findHoldingByLocalId,
} from './src/services/supabaseHoldings';
import { supabase } from './src/lib/supabase';
import { lazyModule, lazyComponent } from './src/utils/lazyLoad';

// Screens and libraries the dashboard doesn't need load the first time they're
// used. Receipt scanning, export and import, the share card, Troy's markdown
// and the account screens stay out of the cold start (src/utils/lazyLoad.js).
const ImagePicker = lazyModule(() => require('expo-image-picker'));
const FileSystem = lazyModule(() => require('expo-file-system/legacy'));
const Sharing = lazyModule(() => require('expo-sharing'));
const DocumentPicker = lazyModule(() => require('expo-document-picker'));
const StoreReview = lazyModule(() => require('expo-store-review'));
const ViewShot = lazyComponent(React, () => require('react-native-view-shot'));
const Markdown = lazyComponent(React, () => require('react-native-markdown-display'));
const AuthScreen = lazyComponent(React, () => require('./src/screens/AuthScreen'));
const AccountScreen = lazyComponent(React, () => require('./src/screens/AccountScreen'));
const ResetPasswordScreen = lazyComponent(React, () => require('./src/screens/ResetPasswordScreen'));

// Counts open alerts so the free week offer never comes up on top of one.
// React Native can't say whether an alert is showing, and AppState stays
// active under one, so this wraps Alert.alert once for the whole app; every
// alert's buttons, options and onDismiss work as before (see watchAlerts).
// Tracking only the alerts that can be up on the dashboard today (the
// milestone alerts, a tapped price alert notification, and Restore Purchases
// from the dashboard banner) would quietly miss the next one added there. A
// Fast Refresh runs this line again and it wraps nothing twice.
const alertWatch = watchAlerts(Alert);

// Configure notifications behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: false,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// UUID v4 generator for price alert IDs (must be valid UUID for Supabase)
const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

// iCloud sync key
const ICLOUD_HOLDINGS_KEY = 'stack_tracker_holdings.json';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const API_BASE_URL = Constants.expoConfig?.extra?.apiUrl || 'https://api.stacktrackergold.com';

// Headers for an API call that names a user: the given headers plus the
// signed-in session's token, which the API checks the user id against, or
// no token when signed out (src/utils/sessionAuth.js).
const withSession = async (headers = {}) => ({
  ...headers,
  ...(await sessionAuthHeader({ getSession: () => supabase.auth.getSession() })),
});
// RevenueCat's public Google Play key (goog_...). Empty until the Play app exists in RevenueCat.
const REVENUECAT_GOOGLE_KEY = '';

// Android plays Troy's voice from a service that needs a registered playback
// task, and this runs before expo/AppEntry registers the app. The remote
// controls stay on the in-app handlers in initTrackPlayer, so the task has
// nothing to do. iOS keeps the setup it was tested with on device.
if (Platform.OS === 'android') {
  TrackPlayer.registerPlaybackService(() => async () => {});
}
const appVersion = Constants.expoConfig?.version || Constants.manifest?.version || '0.0.0';
const TROY_AVATAR = require('./assets/troy-avatar.png');

// The screen the app opens on and returns to. The dashboard shows the stack's
// value and today's prices at a glance, and Troy is one tap away from it.
const HOME_SCREEN = 'Dashboard';

const useSwipeBack = (onClose) => {
  const startX = useRef(0);
  return PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (evt, gestureState) => {
      return startX.current < 40 && gestureState.dx > 15 && Math.abs(gestureState.dy) < 30;
    },
    onMoveShouldSetPanResponderCapture: (evt, gestureState) => {
      return startX.current < 40 && gestureState.dx > 15 && Math.abs(gestureState.dy) < 30;
    },
    onPanResponderGrant: () => {},
    onPanResponderMove: () => {},
    onPanResponderRelease: (evt, gestureState) => {
      if (gestureState.dx > 80) onClose();
    },
    onPanResponderTerminate: () => {},
    onStartShouldSetPanResponderCapture: (evt) => {
      startX.current = evt.nativeEvent.pageX;
      return false;
    },
  });
};

/**
 * Determine user subscription tier from RevenueCat customerInfo
 * @param {object} customerInfo - RevenueCat customer info object
 * @returns {'free'|'gold'} User's current tier
 */
const getUserTier = (customerInfo) => {
  const active = customerInfo?.entitlements?.active || {};
  // Silver subscribers are grandfathered to Gold
  if (active['Lifetime'] || active['Gold'] || active['Silver']) return 'gold';
  return 'free';
};

// ============================================
// DEALER CSV TEMPLATES
// ============================================
const DEALER_TEMPLATES = {
  'stacktracker': {
    name: 'Stack Tracker Export',
    instructions: 'Re-import a CSV previously exported from this app',
    columnMap: {
      product: ['product'],
      metal: ['metal'],
      quantity: ['qty'],
      unitPrice: ['unit price'],
      date: ['date'],
      time: ['time'],
      dealer: ['source'],
      ozt: ['ozt'],
      taxes: ['taxes'],
      shipping: ['shipping'],
      spotPrice: ['spot'],
      premium: ['premium'],
    },
    detectPattern: null, // Detected by header fingerprint
    headerFingerprint: ['metal', 'product', 'source', 'ozt', 'unit price'],
    autoDealer: null,
  },
  'generic': {
    name: 'Generic / Custom',
    instructions: 'CSV should have columns: Product Name, Metal Type, OZT, Quantity, Price, Date',
    columnMap: {
      product: ['product', 'name', 'item', 'description'],
      metal: ['metal', 'type', 'metal type'],
      quantity: ['quantity', 'qty', 'count'],
      unitPrice: ['price', 'unit price', 'cost', 'unit cost'],
      date: ['date', 'purchased', 'purchase date', 'order date'],
      dealer: ['dealer', 'source', 'vendor', 'seller'],
      ozt: ['oz', 'ozt', 'ounces', 'troy oz', 'weight'],
    },
    detectPattern: null, // Default fallback
    autoDealer: null,
  },
  'apmex': {
    name: 'APMEX',
    instructions: 'Go to My Account → Order History → Export to CSV',
    columnMap: {
      product: ['description', 'item description', 'product'],
      quantity: ['qty', 'quantity'],
      unitPrice: ['unit price', 'price'],
      date: ['order date', 'date'],
      dealer: null, // Will auto-fill with dealer name
    },
    detectPattern: /apmex|order.*id.*apmex/i,
    autoDealer: 'APMEX',
  },
  'jmbullion': {
    name: 'JM Bullion',
    instructions: 'Go to Order History → Download Order History',
    columnMap: {
      product: ['product name', 'product', 'item', 'description'],
      quantity: ['qty', 'quantity'],
      unitPrice: ['price', 'unit price'],
      date: ['date', 'order date', 'purchase date'],
      dealer: null,
    },
    detectPattern: /jm.*bullion|jmbullion/i,
    autoDealer: 'JM Bullion',
  },
  'sdbullion': {
    name: 'SD Bullion',
    instructions: 'Go to My Orders → Export to CSV',
    columnMap: {
      product: ['product', 'item name', 'description'],
      quantity: ['quantity', 'qty'],
      unitPrice: ['price', 'unit price', 'item price'],
      date: ['order date', 'date'],
      dealer: null,
    },
    detectPattern: /sd.*bullion|sdbullion/i,
    autoDealer: 'SD Bullion',
  },
  'providentmetals': {
    name: 'Provident Metals',
    instructions: 'Go to Order History → Export',
    columnMap: {
      product: ['product', 'description', 'item'],
      quantity: ['qty', 'quantity'],
      unitPrice: ['price', 'unit price'],
      date: ['date', 'order date'],
      dealer: null,
    },
    detectPattern: /provident/i,
    autoDealer: 'Provident Metals',
  },
  'herobullion': {
    name: 'Hero Bullion',
    instructions: 'Go to My Account → Order History → Export',
    columnMap: {
      product: ['product', 'description', 'item name'],
      quantity: ['quantity', 'qty'],
      unitPrice: ['price', 'unit price'],
      date: ['date', 'order date'],
      dealer: null,
    },
    detectPattern: /hero.*bullion/i,
    autoDealer: 'Hero Bullion',
  },
  'boldpreciousmetals': {
    name: 'BOLD Precious Metals',
    instructions: 'Go to Account → Orders → Download CSV',
    columnMap: {
      product: ['item', 'product', 'description'],
      quantity: ['qty', 'quantity'],
      unitPrice: ['price', 'unit price'],
      date: ['date', 'order date'],
      dealer: null,
    },
    detectPattern: /bold.*precious|boldprecious/i,
    autoDealer: 'BOLD Precious Metals',
  },
  'moneymetals': {
    name: 'Money Metals Exchange',
    instructions: 'Go to Order History → Export Orders',
    columnMap: {
      product: ['product', 'description', 'item'],
      quantity: ['qty', 'quantity'],
      unitPrice: ['price', 'unit price'],
      date: ['date', 'order date'],
      dealer: null,
    },
    detectPattern: /money.*metals/i,
    autoDealer: 'Money Metals Exchange',
  },
};

// ============================================
// METAL & WEIGHT DETECTION HELPERS
// ============================================

/**
 * Auto-detect metal type from product name
 * Returns 'gold', 'silver', 'platinum', 'palladium', or null
 */
const detectMetalFromName = (productName) => {
  if (!productName) return null;
  const name = productName.toLowerCase();

  // Gold detection patterns
  const goldPatterns = [
    /\bgold\b/,
    /\bau\b/,
    /\b(1|one|half|quarter|tenth)\s*(oz|ounce).*gold/,
    /gold.*(eagle|buffalo|maple|krugerrand|panda|philharmonic|kangaroo|britannia)/,
    /(eagle|buffalo|maple|krugerrand|panda|philharmonic|kangaroo|britannia).*gold/,
    /\b(american|canadian|south african|chinese|austrian|australian|british).*gold/,
    /\b24k\b|\b22k\b|\b14k\b|\b18k\b/,
    /gold\s*(bar|coin|round)/,
    /\bkilo.*gold\b|\bgold.*kilo\b/,
  ];

  // Silver detection patterns
  const silverPatterns = [
    /\bsilver\b/,
    /\bag\b/,
    /silver.*(eagle|maple|britannia|philharmonic|kookaburra|panda|libertad)/,
    /(eagle|maple|britannia|philharmonic|kookaburra|panda|libertad).*silver/,
    /\b(american|canadian|austrian|australian|mexican|chinese).*silver/,
    /\bjunk\s*silver\b/,
    /\b90%\s*(silver|coin)/,
    /\b40%\s*silver/,
    /silver\s*(bar|coin|round)/,
    /\b(morgan|peace|walking liberty|mercury|roosevelt|washington|kennedy)\b/,
    /\bgeneric.*silver\b|\bsilver.*generic\b/,
    /\b999\s*silver\b|\bsilver.*999\b/,
    /\.999\s*fine\s*silver/,
  ];

  // Platinum detection patterns
  const platinumPatterns = [
    /\bplatinum\b/,
    /\bpt\b/,
    /platinum.*(eagle|maple|britannia|philharmonic)/,
  ];

  // Palladium detection patterns
  const palladiumPatterns = [
    /\bpalladium\b/,
    /\bpd\b/,
    /palladium.*(eagle|maple)/,
  ];

  // Check patterns in order of likelihood
  for (const pattern of silverPatterns) {
    if (pattern.test(name)) return 'silver';
  }
  for (const pattern of goldPatterns) {
    if (pattern.test(name)) return 'gold';
  }
  for (const pattern of platinumPatterns) {
    if (pattern.test(name)) return 'platinum';
  }
  for (const pattern of palladiumPatterns) {
    if (pattern.test(name)) return 'palladium';
  }

  return null;
};

/**
 * Auto-detect troy ounces from product name
 * Returns the OZT value as a number, or null if not detected
 */
const detectOztFromName = (productName) => {
  if (!productName) return null;
  const name = productName.toLowerCase();

  // Common fractional gold sizes
  const fractionalPatterns = [
    { pattern: /\b1\/10\s*(oz|ounce|ozt)\b|\btenth\s*(oz|ounce)\b/i, ozt: 0.1 },
    { pattern: /\b1\/4\s*(oz|ounce|ozt)\b|\bquarter\s*(oz|ounce)\b/i, ozt: 0.25 },
    { pattern: /\b1\/2\s*(oz|ounce|ozt)\b|\bhalf\s*(oz|ounce)\b/i, ozt: 0.5 },
    { pattern: /\b1\/20\s*(oz|ounce|ozt)\b/i, ozt: 0.05 },
    { pattern: /\b2\s*(oz|ounce|ozt)\b/i, ozt: 2 },
    { pattern: /\b5\s*(oz|ounce|ozt)\b/i, ozt: 5 },
    { pattern: /\b10\s*(oz|ounce|ozt)\b/i, ozt: 10 },
    { pattern: /\b100\s*(oz|ounce|ozt)\b/i, ozt: 100 },
    { pattern: /\b1000\s*(oz|ounce|ozt)\b|\b1,000\s*(oz|ounce|ozt)\b/i, ozt: 1000 },
    { pattern: /\b1\s*(oz|ounce|ozt)\b/i, ozt: 1 },
  ];

  // Kilo bars
  if (/\bkilo\b|\b1\s*kg\b|\bkilogram\b/i.test(name)) {
    return 32.15; // 1 kilo = 32.15 troy oz
  }

  // Check fractional patterns (order matters - check specific fractions first)
  for (const { pattern, ozt } of fractionalPatterns) {
    if (pattern.test(name)) return ozt;
  }

  // Try to extract numeric oz value: "10oz", "10 oz", "10-oz"
  const ozMatch = name.match(/(\d+(?:\.\d+)?)\s*[-]?\s*(oz|ozt|ounce|troy\s*oz)/i);
  if (ozMatch) {
    const value = parseFloat(ozMatch[1]);
    if (value > 0 && value <= 1000) return value;
  }

  // Gram bars: "1g", "5g", "10g", "50g", "100g"
  const gramMatch = name.match(/(\d+(?:\.\d+)?)\s*[-]?\s*(g|gram|grams)\b/i);
  if (gramMatch) {
    const grams = parseFloat(gramMatch[1]);
    if (grams > 0 && grams <= 1000) {
      return parseFloat((grams / 31.1035).toFixed(4)); // Convert grams to ozt
    }
  }

  // Common coin defaults (if metal detected but no weight)
  // American Silver Eagle, Canadian Maple, etc. are 1oz
  if (/\b(eagle|maple|britannia|philharmonic|buffalo|krugerrand|panda|libertad|kookaburra)\b/i.test(name)) {
    // If no specific weight mentioned, these are typically 1oz
    return 1;
  }

  // Junk silver - 90% silver coins have specific silver content
  if (/\bjunk\b.*silver|90%/i.test(name)) {
    // $1 face value of 90% silver = 0.715 ozt
    // Can't determine without face value, return null
    return null;
  }

  return null;
};

/**
 * Auto-detect dealer from headers/file content
 * Returns the dealer template key or 'generic'
 */
const detectDealerFromHeaders = (headers, fileContent = '') => {
  const headerStr = headers.join(' ').toLowerCase();
  const contentStr = (fileContent || '').toLowerCase();
  const lowerHeaders = headers.map(h => h.toLowerCase().trim());

  // 1. Check header fingerprints first (exact header-based detection)
  for (const [key, template] of Object.entries(DEALER_TEMPLATES)) {
    if (template.headerFingerprint) {
      const matched = template.headerFingerprint.every(fp =>
        lowerHeaders.some(h => h === fp || h.includes(fp))
      );
      if (matched) return key;
    }
  }

  // 2. Check regex detectPattern against headers and filename
  for (const [key, template] of Object.entries(DEALER_TEMPLATES)) {
    if (template.detectPattern && (template.detectPattern.test(headerStr) || template.detectPattern.test(contentStr))) {
      return key;
    }
  }

  // 3. Check if headers match generic column names well enough to skip dealer selection
  //    Need at least: a product-like column AND (a price-like column OR an ozt-like column)
  const genericMap = DEALER_TEMPLATES['generic'].columnMap;
  const hasProduct = genericMap.product.some(name => lowerHeaders.some(h => h.includes(name)));
  const hasPrice = genericMap.unitPrice.some(name => lowerHeaders.some(h => h.includes(name)));
  const hasOzt = genericMap.ozt.some(name => lowerHeaders.some(h => h.includes(name)));
  if (hasProduct && (hasPrice || hasOzt)) return 'generic';

  // 4. Unrecognized format
  return null;
};

// ============================================
// REUSABLE COMPONENTS
// ============================================

// ============================================
// WHEEL PICKER (scroll-based picker column)
// ============================================
const WHEEL_ITEM_HEIGHT = 44;
const WHEEL_VISIBLE_ITEMS = 5;

const WheelPicker = ({ items, selectedIndex, onSelect, width = 80 }) => {
  const flatListRef = useRef(null);
  const isScrolling = useRef(false);

  const padding = Math.floor(WHEEL_VISIBLE_ITEMS / 2);
  const paddedItems = [
    ...Array(padding).fill({ label: '', value: null }),
    ...items,
    ...Array(padding).fill({ label: '', value: null }),
  ];

  useEffect(() => {
    if (flatListRef.current && !isScrolling.current) {
      setTimeout(() => {
        flatListRef.current?.scrollToOffset({
          offset: selectedIndex * WHEEL_ITEM_HEIGHT,
          animated: false,
        });
      }, 50);
    }
  }, [selectedIndex]);

  return (
    <View style={{ height: WHEEL_ITEM_HEIGHT * WHEEL_VISIBLE_ITEMS, width, overflow: 'hidden' }}>
      <FlatList
        ref={flatListRef}
        data={paddedItems}
        keyExtractor={(_, i) => `wp-${i}`}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_HEIGHT}
        decelerationRate="fast"
        bounces={false}
        nestedScrollEnabled={true}
        getItemLayout={(_, index) => ({ length: WHEEL_ITEM_HEIGHT, offset: WHEEL_ITEM_HEIGHT * index, index })}
        onScrollBeginDrag={() => { isScrolling.current = true; }}
        onMomentumScrollEnd={(e) => {
          isScrolling.current = false;
          const idx = Math.round(e.nativeEvent.contentOffset.y / WHEEL_ITEM_HEIGHT);
          if (idx >= 0 && idx < items.length && idx !== selectedIndex) {
            onSelect(idx);
          }
        }}
        renderItem={({ item, index }) => {
          const realIndex = index - padding;
          const isSelected = realIndex === selectedIndex;
          return (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => {
                if (item.value !== null) {
                  onSelect(realIndex);
                }
              }}
              style={{ height: WHEEL_ITEM_HEIGHT, justifyContent: 'center', alignItems: 'center' }}
            >
              <Text style={{
                fontSize: isSelected ? 20 : 16,
                fontWeight: isSelected ? '700' : '400',
                color: item.value === null ? 'transparent' : (isSelected ? '#fff' : 'rgba(255,255,255,0.35)'),
              }}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        }}
      />
      <View pointerEvents="none" style={{
        position: 'absolute',
        top: WHEEL_ITEM_HEIGHT * padding,
        left: 0, right: 0,
        height: WHEEL_ITEM_HEIGHT,
        borderTopWidth: 1, borderBottomWidth: 1,
        borderColor: 'rgba(251, 191, 36, 0.4)',
        backgroundColor: 'rgba(251, 191, 36, 0.08)',
      }} />
    </View>
  );
};

// ============================================
// DATE/TIME PICKERS (rendered as overlays, not nested Modals)
// ============================================
const DatePickerModal = ({ visible, onClose, onConfirm, initialDate }) => {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 50 }, (_, i) => currentYear - 49 + i);

  const parsed = initialDate ? new Date(initialDate + 'T00:00:00') : new Date();
  const [monthIdx, setMonthIdx] = useState(parsed.getMonth());
  const [dayIdx, setDayIdx] = useState(parsed.getDate() - 1);
  const [yearIdx, setYearIdx] = useState(years.indexOf(parsed.getFullYear()) >= 0 ? years.indexOf(parsed.getFullYear()) : years.length - 1);

  useEffect(() => {
    if (visible) {
      const p = initialDate ? new Date(initialDate + 'T00:00:00') : new Date();
      setMonthIdx(p.getMonth());
      setDayIdx(p.getDate() - 1);
      setYearIdx(years.indexOf(p.getFullYear()) >= 0 ? years.indexOf(p.getFullYear()) : years.length - 1);
    }
  }, [visible]);

  if (!visible) return null;

  const daysInMonth = new Date(years[yearIdx], monthIdx + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const clampedDayIdx = Math.min(dayIdx, daysInMonth - 1);

  const monthItems = months.map((m, i) => ({ label: m, value: i }));
  const dayItems = days.map(d => ({ label: String(d), value: d }));
  const yearItems = years.map(y => ({ label: String(y), value: y }));

  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999 }}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} />
      </TouchableWithoutFeedback>
      <View style={{ backgroundColor: '#1a1a2e', borderRadius: 20, marginHorizontal: 16, marginBottom: 20, paddingBottom: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' }}>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 16 }}>Cancel</Text>
          </TouchableOpacity>
          <Text style={{ color: '#fff', fontSize: 17, fontWeight: '600' }}>Select Date</Text>
          <TouchableOpacity hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} onPress={() => {
            const y = years[yearIdx];
            const m = String(monthIdx + 1).padStart(2, '0');
            const d = String(clampedDayIdx + 1).padStart(2, '0');
            onConfirm(`${y}-${m}-${d}`);
          }}>
            <Text style={{ color: '#fbbf24', fontSize: 16, fontWeight: '600' }}>Done</Text>
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', paddingVertical: 8 }}>
          <WheelPicker items={monthItems} selectedIndex={monthIdx} onSelect={setMonthIdx} width={80} />
          <WheelPicker items={dayItems} selectedIndex={clampedDayIdx} onSelect={setDayIdx} width={60} />
          <WheelPicker items={yearItems} selectedIndex={yearIdx} onSelect={setYearIdx} width={80} />
        </View>
      </View>
    </View>
  );
};

const TimePickerModal = ({ visible, onClose, onConfirm, initialTime }) => {
  // Parse 24h time into 12h components
  const parse24h = (t) => {
    const p = (t || '').split(':');
    const h24 = p.length === 2 ? parseInt(p[0]) || 0 : 12;
    const min = p.length === 2 ? parseInt(p[1]) || 0 : 0;
    const h12 = h24 === 0 ? 12 : h24 > 12 ? h24 - 12 : h24;
    const ampm = h24 >= 12 ? 1 : 0;
    return { hourIdx: h12 - 1, minuteIdx: min, amPmIdx: ampm };
  };

  const init = parse24h(initialTime);
  const [hourIdx, setHourIdx] = useState(init.hourIdx);
  const [minuteIdx, setMinuteIdx] = useState(init.minuteIdx);
  const [amPmIdx, setAmPmIdx] = useState(init.amPmIdx);

  useEffect(() => {
    if (visible) {
      const v = parse24h(initialTime);
      setHourIdx(v.hourIdx);
      setMinuteIdx(v.minuteIdx);
      setAmPmIdx(v.amPmIdx);
    }
  }, [visible]);

  if (!visible) return null;

  const hourItems = Array.from({ length: 12 }, (_, i) => ({ label: String(i + 1), value: i + 1 }));
  const minuteItems = Array.from({ length: 60 }, (_, i) => ({ label: String(i).padStart(2, '0'), value: i }));
  const amPmItems = [{ label: 'AM', value: 0 }, { label: 'PM', value: 1 }];

  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999 }}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} />
      </TouchableWithoutFeedback>
      <View style={{ backgroundColor: '#1a1a2e', borderRadius: 20, marginHorizontal: 16, marginBottom: 20, paddingBottom: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' }}>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 16 }}>Cancel</Text>
          </TouchableOpacity>
          <Text style={{ color: '#fff', fontSize: 17, fontWeight: '600' }}>Select Time</Text>
          <TouchableOpacity hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} onPress={() => {
            // Convert 12h back to 24h for storage
            const h12 = hourIdx + 1;
            const h24 = amPmIdx === 0 ? (h12 === 12 ? 0 : h12) : (h12 === 12 ? 12 : h12 + 12);
            const h = String(h24).padStart(2, '0');
            const m = String(minuteIdx).padStart(2, '0');
            onConfirm(`${h}:${m}`);
          }}>
            <Text style={{ color: '#fbbf24', fontSize: 16, fontWeight: '600' }}>Done</Text>
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 8 }}>
          <WheelPicker items={hourItems} selectedIndex={hourIdx} onSelect={setHourIdx} width={60} />
          <Text style={{ color: '#fff', fontSize: 24, fontWeight: '700', marginHorizontal: 2 }}>:</Text>
          <WheelPicker items={minuteItems} selectedIndex={minuteIdx} onSelect={setMinuteIdx} width={60} />
          <WheelPicker items={amPmItems} selectedIndex={amPmIdx} onSelect={setAmPmIdx} width={56} />
        </View>
      </View>
    </View>
  );
};

// Modal wrapper with proper keyboard handling and smooth scrolling
const ModalWrapper = ({ visible, onClose, title, children, colors, isDarkMode }) => {
  // Default colors for backwards compatibility (dark theme)
  const modalBg = colors ? (isDarkMode ? '#1a1a2e' : '#ffffff') : '#1a1a2e';
  const textColor = colors ? colors.text : '#fff';
  const borderColor = colors ? colors.border : 'rgba(255,255,255,0.1)';
  const buttonBg = colors ? (isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)') : 'rgba(255,255,255,0.1)';

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.modalKeyboardView, { backgroundColor: modalBg }]}
        >
          <View style={[styles.modalContent, { backgroundColor: modalBg }]}>
            {/* Header - always visible */}
            <View style={[styles.modalHeader, { borderBottomColor: borderColor }]}>
              <Text style={[styles.modalTitle, { color: textColor }]}>{title}</Text>
              <TouchableOpacity
                onPress={onClose}
                style={[styles.closeButton, { backgroundColor: buttonBg }]}
                hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
              >
                <Text style={[styles.closeButtonText, { color: textColor }]}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Content - scrollable with keyboard dismiss on scroll */}
            <ScrollView
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 40 }}
            >
              {children}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

// ============================================
// MAIN APP
// ============================================

/**
 * Client-side market hours check (fallback for backend)
 * Markets open: Sunday 6pm ET → Friday 5pm ET
 * Markets closed: Friday 5pm ET → Sunday 6pm ET
 */
function isMarketClosedClientSide() {
  return !marketStatus(new Date()).open;
}

// Swipeable alert row using react-native-gesture-handler's Swipeable
const SwipeableAlertRow = ({ alert, colors, onDelete, onToggle, spotPrices }) => {
  const metalAccent = { gold: '#D4A843', silver: '#C0C0C0', platinum: '#7BB3D4', palladium: '#6BBF8A' };
  const metalLabel = alert.metal.charAt(0).toUpperCase() + alert.metal.slice(1);
  const accentColor = metalAccent[alert.metal] || metalAccent.silver;
  const currentSpot = spotPrices?.[alert.metal] || 0;
  const isActive = alert.enabled !== false;
  const arrow = alert.direction === 'above' ? '↑' : '↓';
  const swipeableRef = useRef(null);

  const renderRightActions = () => (
    <TouchableOpacity
      onPress={() => {
        swipeableRef.current?.close();
        onDelete(alert.id);
      }}
      style={{
        backgroundColor: '#D32F2F', justifyContent: 'center', alignItems: 'center',
        width: 80, borderTopRightRadius: 12, borderBottomRightRadius: 12,
      }}
    >
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>Delete</Text>
    </TouchableOpacity>
  );

  return (
    <View style={{ marginBottom: 10, borderRadius: 12, overflow: 'hidden' }}>
      <Swipeable ref={swipeableRef} renderRightActions={renderRightActions} overshootRight={false} friction={2}>
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          backgroundColor: '#1e1e1e',
          borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
          overflow: 'hidden',
        }}>
          {/* Left accent bar */}
          <View style={{ width: 4, alignSelf: 'stretch', backgroundColor: accentColor }} />
          {/* Text content */}
          <View style={{ flex: 1, paddingVertical: 14, paddingLeft: 12, paddingRight: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 }}>
              <Text style={{ color: accentColor, fontWeight: '700', fontSize: 15 }}>{metalLabel}</Text>
              <Text style={{ color: alert.direction === 'above' ? '#4CAF50' : '#F44336', fontWeight: '700', fontSize: 15 }}>
                {arrow} {alert.direction === 'above' ? 'Above' : 'Below'}
              </Text>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>${parseFloat(alert.targetPrice).toFixed(2)}</Text>
            </View>
            <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12 }}>
              Current: ${currentSpot > 0 ? currentSpot.toFixed(2) : '—'}/oz
            </Text>
          </View>
          {/* Toggle switch */}
          <View style={{ paddingRight: 12 }}>
            <Switch
              value={isActive}
              onValueChange={(val) => onToggle(alert.id, val)}
              trackColor={{ false: '#555', true: '#4CAF50' }}
              thumbColor="#fff"
              ios_backgroundColor="#555"
              style={{ transform: [{ scale: 0.85 }] }}
            />
          </View>
        </View>
      </Swipeable>
    </View>
  );
};

/**
 * Monotone cubic interpolation (Fritsch–Carlson) — produces smooth curves that
 * never overshoot data points, matching Recharts' type="monotone" on web.
 * Takes an array of {x, y} points and returns an SVG path string.
 */
/** Downsample an array to maxPoints using evenly-spaced sampling.
 *  Always preserves first and last elements for accurate start/end values. */
const downsamplePoints = (data, maxPoints) => {
  if (data.length <= maxPoints) return data;
  const step = (data.length - 1) / (maxPoints - 1);
  return Array.from({ length: maxPoints }, (_, i) => data[Math.round(i * step)]);
};

const buildMonotonePath = (points) => {
  const n = points.length;
  if (n === 0) return '';
  if (n === 1) return `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  if (n === 2) return `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)} L${points[1].x.toFixed(1)},${points[1].y.toFixed(1)}`;

  // 1. Compute slopes between consecutive points
  const dx = [], dy = [], m = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(points[i + 1].x - points[i].x);
    dy.push(points[i + 1].y - points[i].y);
    m.push(dx[i] === 0 ? 0 : dy[i] / dx[i]);
  }

  // 2. Compute tangent at each point (Fritsch–Carlson)
  const tangents = new Array(n);
  tangents[0] = m[0];
  tangents[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1] * m[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (m[i - 1] + m[i]) / 2;
    }
  }

  // 3. Adjust tangents to ensure monotonicity
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / m[i];
      const b = tangents[i + 1] / m[i];
      const s = a * a + b * b;
      if (s > 9) {
        const t = 3 / Math.sqrt(s);
        tangents[i] = t * a * m[i];
        tangents[i + 1] = t * b * m[i];
      }
    }
  }

  // 4. Build cubic bezier path
  let d = `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const seg = dx[i] / 3;
    const cp1x = points[i].x + seg;
    const cp1y = points[i].y + tangents[i] * seg;
    const cp2x = points[i + 1].x - seg;
    const cp2y = points[i + 1].y - tangents[i + 1] * seg;
    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${points[i + 1].x.toFixed(1)},${points[i + 1].y.toFixed(1)}`;
  }
  return d;
};

/**
 * ScrubSparkline — sparkline with long-press-to-scrub crosshair and tooltip.
 * Uses onTouchStart/Move/End so it doesn't block ScrollView scroll.
 * Long press (~200ms) activates scrubbing; moving before that lets scroll happen.
 */
const ScrubSparkline = ({ dataPoints, timestamps, svgW, svgH, strokeColor, gradientId, formatValue, label, style, baselineValue }) => {
  const [scrubIndex, setScrubIndex] = useState(null);
  const scrubIndexRef = useRef(null);
  const containerRef = useRef(null);
  const containerX = useRef(0);
  const containerW = useRef(0);
  const longPressTimer = useRef(null);
  const isActive = useRef(false);
  const startPageX = useRef(0);
  const startPageY = useRef(0);

  const dataMin = Math.min(...dataPoints);
  const dataMax = Math.max(...dataPoints);
  const rawRange = dataMax - dataMin;
  // Minimum 0.5% visual range so flat days still show movement
  const minRange = Math.abs(dataMin) * 0.005 || 1;
  const range = Math.max(rawRange, minRange);
  // Center data if artificial range was applied
  const min = rawRange < minRange ? dataMin - (minRange - rawRange) / 2 : dataMin;

  // Tight padding — 2px top/bottom for compact, dramatic sparklines
  const pad = 2;

  // Build points array — downsample large datasets, then always use monotone cubic interpolation
  const sampledData = downsamplePoints(dataPoints, svgH > 40 ? 60 : 24);
  const pts = sampledData.map((v, i) => ({
    x: (i / (sampledData.length - 1)) * svgW,
    y: pad + (svgH - pad * 2) * (1 - (v - min) / range),
  }));
  const pathD = buildMonotonePath(pts);
  const fillD = `${pathD} L${svgW},${svgH} L0,${svgH} Z`;

  // Previous-close baseline Y position
  const baselineY = baselineValue !== undefined ? pad + (svgH - pad * 2) * (1 - (baselineValue - min) / range) : null;

  const getScrubDataIndex = (pageX) => {
    const relX = pageX - containerX.current;
    const pct = Math.max(0, Math.min(1, relX / containerW.current));
    return Math.round(pct * (dataPoints.length - 1));
  };

  const updateScrub = (pageX) => {
    const idx = getScrubDataIndex(pageX);
    if (idx !== scrubIndexRef.current) {
      scrubIndexRef.current = idx;
      setScrubIndex(idx);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleTouchStart = (e) => {
    const { pageX, pageY } = e.nativeEvent;
    startPageX.current = pageX;
    startPageY.current = pageY;
    // Measure container position fresh on each touch
    containerRef.current?.measureInWindow?.((x, _y, w) => {
      containerX.current = x;
      containerW.current = w;
    });
    longPressTimer.current = setTimeout(() => {
      isActive.current = true;
      updateScrub(pageX);
    }, 200);
  };

  const handleTouchMove = (e) => {
    const { pageX, pageY } = e.nativeEvent;
    if (isActive.current) {
      updateScrub(pageX);
    } else if (longPressTimer.current) {
      // If finger moved >10px before long press fired, cancel — let scroll happen
      const dx = Math.abs(pageX - startPageX.current);
      const dy = Math.abs(pageY - startPageY.current);
      if (dx > 10 || dy > 10) {
        clearTimeout(longPressTimer.current);
        longPressTimer.current = null;
      }
    }
  };

  const handleTouchEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    isActive.current = false;
    scrubIndexRef.current = null;
    setScrubIndex(null);
  };

  // Crosshair position in SVG coords
  const scrubXSvg = scrubIndex !== null ? (scrubIndex / (dataPoints.length - 1)) * svgW : 0;
  const scrubYSvg = scrubIndex !== null ? pad + (svgH - pad * 2) * (1 - (dataPoints[scrubIndex] - min) / range) : 0;

  const formatTime = (isoStr) => {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    const h = d.getHours();
    const m = d.getMinutes();
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
  };

  return (
    <View
      ref={containerRef}
      onLayout={(e) => { containerW.current = e.nativeEvent.layout.width; }}
      style={style}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      // When scrub is active, tell parent ScrollView not to steal the touch
      onStartShouldSetResponder={() => false}
      onMoveShouldSetResponder={() => isActive.current}
      onResponderTerminationRequest={() => !isActive.current}
    >
      {/* Floating tooltip */}
      {scrubIndex !== null && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -38,
            left: Math.max(0, Math.min((scrubIndex / (dataPoints.length - 1)) * containerW.current - 60, containerW.current - 120)),
            backgroundColor: 'rgba(0,0,0,0.85)',
            borderRadius: 8,
            paddingHorizontal: 10,
            paddingVertical: 5,
            zIndex: 10,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.15)',
          }}
        >
          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>
            {label ? `${label}: ` : ''}{formatValue ? formatValue(dataPoints[scrubIndex]) : `$${dataPoints[scrubIndex].toFixed(2)}`}
          </Text>
          <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 10 }}>
            {timestamps && timestamps[scrubIndex] ? formatTime(timestamps[scrubIndex]) : ''}
          </Text>
        </View>
      )}
      <Svg width="100%" height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} preserveAspectRatio="none">
        <Defs>
          <SvgLinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={strokeColor} stopOpacity="0.3" />
            <Stop offset="1" stopColor={strokeColor} stopOpacity="0" />
          </SvgLinearGradient>
        </Defs>
        {/* Previous-close baseline — behind sparkline */}
        {baselineY !== null && (
          <Line x1={0} y1={baselineY} x2={svgW} y2={baselineY} stroke="rgba(255,255,255,0.25)" strokeWidth={0.75} strokeDasharray="4 3" />
        )}
        <Path d={fillD} fill={`url(#${gradientId})`} />
        <Path d={pathD} stroke={strokeColor} strokeWidth={svgH > 40 ? 2 : 1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {/* Crosshair line + dot */}
        {scrubIndex !== null && (
          <>
            <Line x1={scrubXSvg} y1={0} x2={scrubXSvg} y2={svgH} stroke="rgba(255,255,255,0.4)" strokeWidth={1} strokeDasharray="3,2" />
            <Circle cx={scrubXSvg} cy={scrubYSvg} r={4} fill={strokeColor} stroke="#fff" strokeWidth={1.5} />
          </>
        )}
      </Svg>
    </View>
  );
};

/**
 * ScrubChart — larger chart with y-axis labels, x-axis date labels, and long-press scrubber.
 * Replaces react-native-chart-kit LineChart for Analytics spot price charts.
 */
const ScrubChart = ({ data, color, fillColor, width, height, range, decimalPlaces = 0, chartId = 'default', yFormat, tooltipFormat, secondaryData, secondaryColor }) => {
  const [scrubIndex, setScrubIndex] = useState(null);
  const scrubIndexRef = useRef(null);
  const containerRef = useRef(null);
  const containerX = useRef(0);
  const containerW = useRef(0);
  const longPressTimer = useRef(null);
  const isActive = useRef(false);
  const startPageX = useRef(0);
  const startPageY = useRef(0);
  const gradientId = `scrubChartFill-${chartId}`;

  // Chart layout
  const yLabelW = 52;
  const xLabelH = 18;
  const topPad = 6;
  const rightPad = 8;
  const chartW = width - yLabelW - rightPad;
  const chartH = height - xLabelH - topPad;

  // Filter out invalid data points and ensure ascending date order
  data = data.filter(d => d.value != null && !isNaN(d.value) && d.value > 0);
  data.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  // Filter out spike artifacts: drop points where value deviates >35% from neighbors' average
  // (real prices don't jump 35% between 15-min data points; sustained jumps are preserved)
  if (data.length > 2) {
    data = data.filter((pt, i) => {
      if (i === 0 || i === data.length - 1) return true;
      const prev = data[i - 1].value;
      const next = data[i + 1].value;
      const avgNeighbor = (prev + next) / 2;
      if (avgNeighbor === 0) return true;
      return Math.abs(pt.value - avgNeighbor) / avgNeighbor < 0.35;
    });
  }

  // Filter out stale data plateaus: when 3+ consecutive points have identical values,
  // keep only the first and last (these represent missing data where last price was carried forward)
  if (data.length > 3) {
    const filtered = [];
    let i = 0;
    while (i < data.length) {
      let j = i;
      while (j < data.length && data[j].value === data[i].value) j++;
      const runLen = j - i;
      if (runLen >= 3) {
        // Long plateau: keep first and last only
        filtered.push(data[i]);
        if (j - 1 > i) filtered.push(data[j - 1]);
      } else {
        // Short run: keep all points
        for (let k = i; k < j; k++) filtered.push(data[k]);
      }
      i = j;
    }
    data = filtered;
  }

  if (data.length < 2) return <View style={{ height }} />;

  // Data bounds (include secondary data in range if present)
  const values = data.map(d => d.value);
  const secValues = secondaryData ? secondaryData.filter(d => d.value != null && d.value > 0).map(d => d.value) : [];
  const allValues = [...values, ...secValues];
  const minVal = Math.min(...allValues);
  const maxVal = Math.max(...allValues);
  const valRange = maxVal - minVal || 1;
  const niceMin = minVal - valRange * 0.02;
  const niceMax = maxVal + valRange * 0.02;
  const niceRange = niceMax - niceMin;

  // SVG viewBox dimensions
  const svgW = chartW;
  const svgH = chartH;

  // Build path — downsample large datasets, always use monotone cubic interpolation
  const sampledChartData = downsamplePoints(data, 120);
  const pts = sampledChartData.map((pt, i) => ({
    x: (i / (sampledChartData.length - 1)) * svgW,
    y: topPad + svgH * (1 - (pt.value - niceMin) / niceRange),
  }));
  const pathD = buildMonotonePath(pts);
  const fillD = `${pathD} L${svgW},${topPad + svgH} L0,${topPad + svgH} Z`;

  // Build secondary path (optional, e.g. eligible line on vault chart)
  let secondaryPathD = null;
  if (secondaryData && secondaryData.length >= 2) {
    const secFiltered = secondaryData.filter(d => d.value != null && d.value > 0);
    if (secFiltered.length >= 2) {
      const sampledSec = downsamplePoints(secFiltered, 120);
      const secPts = sampledSec.map((pt, i) => ({
        x: (i / (sampledSec.length - 1)) * svgW,
        y: topPad + svgH * (1 - (pt.value - niceMin) / niceRange),
      }));
      secondaryPathD = buildMonotonePath(secPts);
    }
  }

  // Y-axis labels (5 levels)
  const yLabelCount = 5;
  const yLabels = [];
  for (let i = 0; i < yLabelCount; i++) {
    yLabels.push(maxVal - (i / (yLabelCount - 1)) * (maxVal - minVal));
  }
  const formatY = yFormat || ((v) => {
    if (v >= 100000) {
      const kVal = v / 1000;
      const kRange = valRange / 1000;
      if (kRange < 5) return `$${kVal.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}k`;
      return `$${kVal.toLocaleString('en-US', { maximumFractionDigits: 0 })}k`;
    }
    return `$${Math.round(v).toLocaleString('en-US')}`;
  });

  // X-axis labels (5 evenly spaced, deduplicated)
  const xLabelCount = 5;
  const xLabels = [];
  const seenLabels = new Set();
  for (let n = 0; n < xLabelCount; n++) {
    const i = n === xLabelCount - 1 ? data.length - 1 : Math.round(n * (data.length - 1) / (xLabelCount - 1));
    const dateStr = data[i].date;
    const d = dateStr.includes('T') ? new Date(dateStr) : new Date(dateStr + 'T12:00:00');
    let label;
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    if (isNaN(d.getTime())) label = '';
    else if (range === 'ALL' || range === '5Y') label = `${d.getFullYear()}`;
    else if (range === '1Y' || range === '6M') label = `${monthNames[d.getMonth()]} '${String(d.getFullYear()).slice(-2)}`;
    else label = `${d.getMonth() + 1}/${d.getDate()}`;
    if (!seenLabels.has(label)) {
      seenLabels.add(label);
      xLabels.push({ i, label, x: (i / (data.length - 1)) * svgW });
    }
  }

  // Grid lines
  const gridYs = yLabels.map(v => topPad + svgH * (1 - (v - niceMin) / niceRange));

  // Scrub touch handlers
  const getScrubIndex = (pageX) => {
    const relX = pageX - containerX.current - yLabelW;
    const pct = Math.max(0, Math.min(1, relX / chartW));
    return Math.round(pct * (data.length - 1));
  };

  const updateScrub = (pageX) => {
    const idx = getScrubIndex(pageX);
    if (idx !== scrubIndexRef.current) {
      scrubIndexRef.current = idx;
      setScrubIndex(idx);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleTouchStart = (e) => {
    const { pageX, pageY } = e.nativeEvent;
    startPageX.current = pageX;
    startPageY.current = pageY;
    containerRef.current?.measureInWindow?.((x, _y, w) => {
      containerX.current = x;
      containerW.current = w;
    });
    longPressTimer.current = setTimeout(() => {
      isActive.current = true;
      updateScrub(pageX);
    }, 200);
  };

  const handleTouchMove = (e) => {
    const { pageX, pageY } = e.nativeEvent;
    if (isActive.current) {
      updateScrub(pageX);
    } else if (longPressTimer.current) {
      const dx = Math.abs(pageX - startPageX.current);
      const dy = Math.abs(pageY - startPageY.current);
      if (dx > 10 || dy > 10) {
        clearTimeout(longPressTimer.current);
        longPressTimer.current = null;
      }
    }
  };

  const handleTouchEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    isActive.current = false;
    scrubIndexRef.current = null;
    setScrubIndex(null);
  };

  // Scrub position
  const scrubXSvg = scrubIndex !== null ? (scrubIndex / (data.length - 1)) * svgW : 0;
  const scrubYSvg = scrubIndex !== null ? topPad + svgH * (1 - (data[scrubIndex].value - niceMin) / niceRange) : 0;

  const formatDate = (dateStr) => {
    const d = dateStr.includes('T') ? new Date(dateStr) : new Date(dateStr + 'T12:00:00');
    if (isNaN(d.getTime())) return dateStr;
    return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
  };

  const formatPrice = tooltipFormat || ((v) => {
    if (decimalPlaces > 0) return `$${v.toFixed(decimalPlaces)}`;
    return `$${v.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  });

  return (
    <View
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onStartShouldSetResponder={() => false}
      onMoveShouldSetResponder={() => isActive.current}
      onResponderTerminationRequest={() => !isActive.current}
    >
      {/* Floating tooltip */}
      {scrubIndex !== null && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -40,
            left: Math.max(0, Math.min(yLabelW + (scrubIndex / (data.length - 1)) * chartW - 70, width - 140)),
            backgroundColor: 'rgba(0,0,0,0.9)',
            borderRadius: 8,
            paddingHorizontal: 10,
            paddingVertical: 5,
            zIndex: 10,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.15)',
          }}
        >
          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>
            {formatPrice(data[scrubIndex].value)}
          </Text>
          <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 10 }}>
            {formatDate(data[scrubIndex].date)}
          </Text>
        </View>
      )}
      <View style={{ flexDirection: 'row' }}>
        {/* Y-axis labels */}
        <View style={{ width: yLabelW, height: chartH + topPad, justifyContent: 'space-between', paddingVertical: 2 }}>
          {yLabels.map((v, i) => (
            <Text key={i} style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10, textAlign: 'right', paddingRight: 4 }}>
              {formatY(v)}
            </Text>
          ))}
        </View>
        {/* SVG chart */}
        <Svg width={chartW} height={chartH + topPad}>
          {/* Grid lines */}
          {gridYs.map((y, i) => (
            <Line key={i} x1={0} y1={y} x2={svgW} y2={y} stroke="rgba(255,255,255,0.06)" strokeWidth={1} />
          ))}
          {/* Fill */}
          <Defs>
            <SvgLinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity="0.2" />
              <Stop offset="1" stopColor={color} stopOpacity="0" />
            </SvgLinearGradient>
          </Defs>
          <Path d={fillD} fill={`url(#${gradientId})`} />
          <Path d={pathD} stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {/* Secondary line (e.g. eligible inventory) */}
          {secondaryPathD && (
            <Path d={secondaryPathD} stroke={secondaryColor || 'rgba(255,255,255,0.4)'} strokeWidth={1.5} fill="none" strokeDasharray="4,3" strokeLinecap="round" strokeLinejoin="round" />
          )}
          {/* Crosshair */}
          {scrubIndex !== null && (
            <>
              <Line x1={scrubXSvg} y1={0} x2={scrubXSvg} y2={topPad + svgH} stroke="rgba(255,255,255,0.4)" strokeWidth={1} strokeDasharray="3,2" />
              <Circle cx={scrubXSvg} cy={scrubYSvg} r={4} fill={color} stroke="#fff" strokeWidth={1.5} />
            </>
          )}
        </Svg>
      </View>
      {/* X-axis labels */}
      <View style={{ flexDirection: 'row', marginLeft: yLabelW, width: chartW, marginTop: 2 }}>
        {xLabels.map((lbl, i) => (
          <Text
            key={i}
            style={{
              color: 'rgba(255,255,255,0.4)',
              fontSize: 10,
              position: 'absolute',
              left: lbl.x - 18,
              width: 36,
              textAlign: 'center',
            }}
          >
            {lbl.label}
          </Text>
        ))}
      </View>
    </View>
  );
};

// Main app content (wrapped by ErrorBoundary below)
function AppContent() {
  // Fire app:root_mount as the very first effect in the main app shell.
  useEffect(() => {
    logLifecycleEvent('app:root_mount');
  }, []);

  // Once-only guard for app:dashboard_mount (currentScreen can re-enter Dashboard).
  const dashboardMountedRef = useRef(false);

  // Diagnostic mirrors for the three fetch helpers that swallow errors
  // internally. We can't observe success from promise resolution alone, so
  // these refs shadow the relevant state and are read synchronously after
  // each await to derive an honest `ok` for lifecycle events. Write-only
  // mirrors — never read inside render, never a hook dep.
  const priceSourceRef = useRef('cached');
  // When the last spot reply landed on this phone (Date.now ms), so a run of
  // missed fetches can stop calling those prices Live.
  const spotLiveAtRef = useRef(null);
  const lastIntelligenceFetchRef = useRef({ count: 0, fetchedAt: 0 });
  const lastBriefStateRef = useRef(null);

  // Safe area insets for proper spacing around system UI (navigation bar, notch, etc.)
  const insets = useSafeAreaInsets();

  // Preview system
  const { openPreview, setOnOpenFull, previewVisible } = usePreview();

  // Register "Open full" handler — navigates from preview to the relevant screen
  useEffect(() => {
    setOnOpenFull((content) => {
      if (!content) return;
      switch (content.type) {
        case 'portfolio': setCurrentScreen('MyStack'); break;
        case 'chart': setCurrentScreen('Analytics'); break;
        case 'cost_basis': setCurrentScreen('Analytics'); break;
        case 'daily_brief': setCurrentScreen('Dashboard'); break;
        case 'signal_article': setCurrentScreen('StackSignal'); break;
        case 'dealer_comparison': setCurrentScreen('CompareDealers'); break;
        case 'speculation': setCurrentScreen('Analytics'); break;
        case 'purchasing_power': setCurrentScreen('Analytics'); break;
        default: break;
      }
    });
  }, [setOnOpenFull]);

  // Supabase Auth
  const { user: supabaseUser, session, loading: authLoading, busy: authBusy, signOut: supabaseSignOut, linkedProviders, linkWithGoogle, linkWithApple } = useAuth();
  const [guestMode, setGuestMode] = useState(null); // null = loading, true = guest, false = require auth
  const [authStartMode, setAuthStartMode] = useState('signIn'); // the tab AuthScreen opens on
  // Once anyone is signed in the next AuthScreen opens on sign in again, since an
  // email sign up confirmed by its link never reaches handleAuthSuccess
  useEffect(() => {
    if (supabaseUser?.id) setAuthStartMode('signIn');
  }, [supabaseUser?.id]);
  const [showAuthScreen, setShowAuthScreen] = useState(false);
  const [showAccountScreen, setShowAccountScreen] = useState(false);
  const [showResetPasswordScreen, setShowResetPasswordScreen] = useState(false);

  // Supabase Holdings Sync
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState(null);
  // The latest sync's number, the promise that settles when the one running
  // ends, and how each recent one went by its number, read by the My Stack
  // pull, so an auto sync ending around a pull never stands in for its own
  const holdingsSyncSeqRef = useRef(0);
  const syncEndRef = useRef(Promise.resolve());
  const syncOutcomesRef = useRef(new Map());
  const [hasSyncedOnce, setHasSyncedOnce] = useState(false);
  // The account whose cloud stack the last finished sync read. hasSyncedOnce
  // outlives an account switch by a render, and this tells the two apart.
  const [syncedUserId, setSyncedUserId] = useState(null);
  // Counts restores, so a sync that was already running when one landed
  // leaves the restored stack for the next sync instead of replacing it
  const restoreCountRef = useRef(0);
  // Holdings writes to the cloud still in flight, which a sync waits for
  // before it reads, so its swap can't drop an add or bring a delete back
  const holdingWritesRef = useRef(null);
  if (!holdingWritesRef.current) holdingWritesRef.current = pendingWrites();
  const holdingWrites = holdingWritesRef.current;
  // Every caller writes for the account signed in at the handler's render,
  // which a sync waits on and each cloud write is pinned to
  const trackHoldingWrite = (run) => holdingWrites.track(run, supabaseUser?.id);
  // The row each holding added or found this session went to, so an edit or
  // a delete before the next sync doesn't hang on a lookup
  const knownRowsRef = useRef(null);
  if (!knownRowsRef.current) knownRowsRef.current = knownRows();
  // Signed-in deletes not yet known to have reached the account, kept on the
  // phone until a sync sends them, so a delete offline or cut off by a
  // closed app sticks rather than pop back
  const pendingDeletesRef = useRef(null);
  if (!pendingDeletesRef.current) pendingDeletesRef.current = deleteQueueStore(AsyncStorage);
  const pendingDeletes = pendingDeletesRef.current;
  // The queued deletes on their way right now, each with its account. Each is
  // in the queue and a write on its way at once, so a sign out counts it once.
  // They're kept by holding rather than counted, so one queued or sent while
  // the count reads, or one still out after a sign out, can't offset another.
  const deletesSendingRef = useRef(new Set());
  // Queued deletes with no row whose lookup found none, from the list or the
  // sync, each with its account. They wait for the sync only so a kill can't
  // upload their holding again, and a sign out loses nothing with them, so it
  // doesn't count them. A queued delete that names a row still counts.
  const deletesRowlessRef = useRef(new Set());
  // Numbers the deletes started for each holding. A delete still out when a
  // later one of the same holding starts, as after a restore brought it back,
  // leaves the rowless mark to the later one, or its mark would hide the
  // later delete from the Sign Out count.
  const deleteTurnsRef = useRef(null);
  if (!deleteTurnsRef.current) deleteTurnsRef.current = deleteTurns();
  // Clears the queue along with what's kept about its deletes. One still on
  // its way or one that found no row belonged to the queue being cleared, so
  // neither hides a delete queued after it from the count. A delete still out
  // keeps the set it started with, so it never marks the new one.
  const clearPendingDeletes = () => {
    deletesSendingRef.current = new Set();
    deletesRowlessRef.current = new Set();
    return pendingDeletes.clear();
  };
  // Local ids of holdings whose cloud add failed, each with its account. A
  // sync that waited for the write can read the stack before React commits
  // the holding's retry mark, so it puts these marks back on what it reads.
  const retryMarksRef = useRef(new Map());
  // The account the Account screen just deleted, which signs out without the
  // unsent ask, and whether that ask is being counted
  const deletedAccountRef = useRef(null);
  const signOutAskRef = useRef(false);
  // Local ids of those retry-marked holdings whose edit failed at the row
  // lookup, each with its account, so the sync sends the edit over the row
  // it finds by local id rather than skip the holding as already there
  const rowLookupMarksRef = useRef(new Map());
  // The same for holdings with a row whose cloud update failed, each local
  // id with its row and account
  const editMarksRef = useRef(new Map());
  // The sync's resends of marked edits still in flight, by row, so an edit
  // of the same row goes after one the sync let go of, never under it
  const rowResendsRef = useRef(new Map());
  // The last edit of each holding still out, by account and local id, so a
  // later edit of it waits for that one rather than race it
  const holdingEditsRef = useRef(new Map());
  // When the app last said a save didn't reach the account
  const cloudMissAtRef = useRef(null);

  // Theme
  const systemColorScheme = useColorScheme();
  const [themePreference, setThemePreference] = useState('dark'); // 'dark', 'light', 'system'
  const [largeText, setLargeText] = useState(false); // Accessibility: increase font sizes
  const [hideWidgetValues, setHideWidgetValues] = useState(false); // Widget: hide dollar amounts
  // A second currency for Today's total (src/utils/currency.js). null is dollars only.
  const [displayCurrency, setDisplayCurrency] = useState(null);
  const [fxRate, setFxRate] = useState(null);
  const fxAskRef = useRef(0);
  const fxPickedRef = useRef(false); // a pick made before the launch read lands wins

  // Derive actual theme from preference
  const isDarkMode = themePreference === 'system'
    ? systemColorScheme !== 'light'
    : themePreference === 'dark';

  // Font size multiplier for accessibility
  const fontScale = largeText ? 1.25 : 1;

  // Scaled font sizes for accessibility - apply to key text elements
  const scaledFonts = {
    huge: Math.round(32 * fontScale),      // Main portfolio value
    xlarge: Math.round(24 * fontScale),    // Spot prices, section values
    large: Math.round(18 * fontScale),     // Card titles, headers
    medium: Math.round(16 * fontScale),    // Button text, important labels
    normal: Math.round(14 * fontScale),    // Body text
    small: Math.round(12 * fontScale),     // Secondary text, descriptions
    tiny: Math.round(10 * fontScale),      // Timestamps, hints
  };

  // Core State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [currentScreen, setCurrentScreen] = useState(HOME_SCREEN);
  const [previousScreen, setPreviousScreen] = useState(HOME_SCREEN);
  const [metalTab, setMetalTab] = useState('both'); // Changed from 'silver' to 'both'

  // Spot Prices - Updated defaults for Dec 2025
  const [silverSpot, setSilverSpot] = useState(77);
  const [goldSpot, setGoldSpot] = useState(4530);
  const [platinumSpot, setPlatinumSpot] = useState(2100);
  const [palladiumSpot, setPalladiumSpot] = useState(1740);
  const [priceSource, setPriceSource] = useState('cached');
  const [priceTimestamp, setPriceTimestamp] = useState(null);
  // When the API last read the prices on screen from a live feed, from the
  // reply's quotedAt, for the source line under the spot grid
  // and which feed it came from, kept apart from priceSource, which reads
  // loading while a refresh is out
  const [priceQuote, setPriceQuote] = useState({ source: null, quotedAt: null });
  const [spotPricesLive, setSpotPricesLive] = useState(false); // True while the last fetch that landed is recent (see dropStaleLive)
  // True once any spot reply has landed this session. Unlike spotPricesLive it
  // stays on through a run of missed fetches, so the widget still hears Hide
  // Values and holdings changes while the prices aren't live.
  const [spotLandedOnce, setSpotLandedOnce] = useState(false);
  // Which metals took a price from the latest fetch. One the API left out keeps the placeholder or an old cached price
  const [liveSpotMetals, setLiveSpotMetals] = useState({});
  // Which metals hold a real fetched price, saved or live. One that isn't
  // still shows the placeholder above, so the Stack Ledger won't print it.
  const [knownSpotMetals, setKnownSpotMetals] = useState({});

  // Spot Price Daily Change
  const [spotChange, setSpotChange] = useState({
    gold: { amount: null, percent: null, prevClose: null },
    silver: { amount: null, percent: null, prevClose: null },
    platinum: { amount: null, percent: null, prevClose: null },
    palladium: { amount: null, percent: null, prevClose: null },
  });
  const [spotChangeDisplayMode, setSpotChangeDisplayMode] = useState('percent'); // 'percent' or 'amount'
  const [marketsClosed, setMarketsClosed] = useState(false); // True when markets are closed (Fri 5pm - Sun 6pm ET)


  // Portfolio Data
  const [silverItems, setSilverItems] = useState([]);
  const [goldItems, setGoldItems] = useState([]);
  const [platinumItems, setPlatinumItems] = useState([]);
  const [palladiumItems, setPalladiumItems] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false); // Prevents saving until initial load completes
  // The stack as last committed. A sync reads it after its wait for writes in
  // flight, since the arrays its own render saw can predate a delete made in
  // the same frame, and a first sync would send that holding up again.
  const committedStackRef = useRef(null);
  useLayoutEffect(() => {
    committedStackRef.current = [silverItems, goldItems, platinumItems, palladiumItems];
  });

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showLedgerPinModal, setShowLedgerPinModal] = useState(false);
  const [ledgerPinDigits, setLedgerPinDigits] = useState(['', '', '', '']);
  const ledgerPinRefs = useRef([null, null, null, null]);
  const [ledgerGenerating, setLedgerGenerating] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showSpeculationModal, setShowSpeculationModal] = useState(false);
  const [showJunkCalcModal, setShowJunkCalcModal] = useState(false);
  const [showPremiumAnalysisModal, setShowPremiumAnalysisModal] = useState(false);
  const [showPaywallModal, setShowPaywallModal] = useState(false);
  // AI consent — one-time gate shown the first time the user initiates a Troy interaction
  // (sending a text message OR starting a voice recording, whichever happens first).
  const [showAiConsentModal, setShowAiConsentModal] = useState(false);
  const [aiConsentGiven, setAiConsentGiven] = useState(false);
  // Authoritative gate value for the handler guards. A ref avoids the stale-closure trap
  // when we replay the stashed action synchronously right after accepting consent.
  const aiConsentGivenRef = useRef(false);
  // The Troy action the user intended before consent was required, replayed on accept.
  const pendingTroyActionRef = useRef(null);
  const [showDealerPrices, setShowDealerPrices] = useState(false);
  const [dealerMetal, setDealerMetal] = useState('silver');
  const [dealerData, setDealerData] = useState(null);
  const [dealerLoading, setDealerLoading] = useState(false);
  const [dealerError, setDealerError] = useState(null);

  useEffect(() => {
    if (!showDealerPrices) return;
    let cancelled = false;
    setDealerLoading(true);
    setDealerError(null);
    fetch(`${API_BASE_URL}/v1/dealer-prices?metal=${dealerMetal}`)
      .then(r => {
        if (!r.ok) throw new Error(`${r.status}`);
        return r.json();
      })
      .then(data => {
        if (!cancelled) { setDealerData(data); setDealerLoading(false); }
      })
      .catch(err => {
        if (!cancelled) { setDealerError(err.message); setDealerLoading(false); }
      });
    return () => { cancelled = true; };
  }, [dealerMetal, showDealerPrices]);

  const [showTutorial, setShowTutorial] = useState(false);
  const [forceUpdate, setForceUpdate] = useState(null);

  // Screenshot Mode (dev only — for App Store screenshots)
  const [screenshotMode, setScreenshotMode] = useState(false);
  const [versionTapCount, setVersionTapCount] = useState(0);
  const versionTapTimer = useRef(null);

  // Diagnostics (Voice Timings, Lifecycle Log) stay out of the drawer unless
  // turned on with a long press on Settings > Version. Saved per device.
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem('stack_show_diagnostics')
      .then((v) => { if (v === 'true') setShowDiagnostics(true); })
      .catch(() => {});
  }, []);
  const toggleDiagnostics = () => {
    const next = !showDiagnostics;
    setShowDiagnostics(next);
    AsyncStorage.setItem('stack_show_diagnostics', next ? 'true' : 'false').catch(() => {});
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  // Troy state
  const [troyConversations, setTroyConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [troyMessages, setTroyMessages] = useState([]);
  // A guest's questions left today from /v1/troy/ask, null until read.
  const [guestTroyQuota, setGuestTroyQuota] = useState(null);
  const [troyLoading, setTroyLoading] = useState(false);
  const [troyInputText, setTroyInputText] = useState('');
  const [advisorQuestionsToday, setAdvisorQuestionsToday] = useState(0);
  const [playingMessageId, setPlayingMessageId] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  // 'idle', 'recording' or 'transcribing'
  const [voiceState, setVoiceState] = useState('idle');
  const currentRecordingRef = useRef(null);
  const recordingStartInFlightRef = useRef(false);
  // Local cache-file URI of the Troy-voice clip TrackPlayer is currently playing,
  // tracked so we can delete it on teardown / queue-end and avoid disk bloat.
  const currentSoundFileRef = useRef(null);
  // False from the moment a new Troy clip begins setup until its TrackPlayer.play()
  // resolves. PlaybackQueueEnded bails while false, so a stale end event for a
  // previous clip cannot run cleanup during the new clip's reset()/add()/play() window.
  const livePlaybackStartedRef = useRef(false);
  // True once TrackPlayer's remote-command listeners have been registered, so we
  // register them exactly once even though initTrackPlayer() re-runs before each play.
  const trackPlayerHandlersRegisteredRef = useRef(false);
  const autoPlayNextResponseRef = useRef(false);
  const maxRecordTimerRef = useRef(null);
  const recordingStartTimeRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const silenceStartRef = useRef(null);
  const troyAbortRef = useRef(null);
  // Bumped whenever the chat switches conversation (new chat, load one), so a
  // send or load still in flight from before drops its result.
  const troySessionRef = useRef(0);
  const messageAnimsRef = useRef(new Map());
  const troyFlatListRef = useRef(null);
  // Swipe-back gesture responders for full-screen pages
  const accountSwipe = useRef(useSwipeBack(() => setShowAccountScreen(false))).current;
  const benefitsSwipe = useRef(useSwipeBack(() => setShowBenefitsScreen(false))).current;
  const addModalSwipe = useRef(useSwipeBack(() => { resetForm(); setShowAddModal(false); })).current;
  const speculationSwipe = useRef(useSwipeBack(() => setShowSpeculationModal(false))).current;
  const junkCalcSwipe = useRef(useSwipeBack(() => setShowJunkCalcModal(false))).current;
  const premiumSwipe = useRef(useSwipeBack(() => setShowPremiumAnalysisModal(false))).current;
  const privacySwipe = useRef(useSwipeBack(() => setShowPrivacyModal(false))).current;
  const helpSwipe = useRef(useSwipeBack(() => setShowHelpModal(false))).current;
  const alertSwipe = useRef(useSwipeBack(() => { setShowAddAlertModal(false); setNewAlert({ metal: 'silver', targetPrice: '', direction: 'above' }); })).current;
  const milestoneSwipe = useRef(useSwipeBack(() => { setShowMilestoneModal(false); setTempSilverMilestone(''); setTempGoldMilestone(''); })).current;
  const detailSwipe = useRef(useSwipeBack(() => { setShowDetailView(false); setDetailItem(null); setDetailMetal(null); })).current;
  const notificationsSwipe = useRef(useSwipeBack(() => setSettingsSubPage(null))).current;
  const appearanceSwipe = useRef(useSwipeBack(() => setSettingsSubPage(null))).current;
  const displaySwipe = useRef(useSwipeBack(() => setSettingsSubPage(null))).current;
  const exportSwipe = useRef(useSwipeBack(() => setSettingsSubPage(null))).current;
  const advancedSwipe = useRef(useSwipeBack(() => setSettingsSubPage(null))).current;
  const stackSignalSwipe = useRef(useSwipeBack(() => setShowStackSignal(false))).current;
  const dealerPricesSwipe = useRef(useSwipeBack(() => setCurrentScreen(HOME_SCREEN))).current;

  const [showImportPreview, setShowImportPreview] = useState(false);
  const [importData, setImportData] = useState([]);
  const [showDealerSelector, setShowDealerSelector] = useState(false);
  const [selectedDealer, setSelectedDealer] = useState(null);
  const [pendingImportFile, setPendingImportFile] = useState(null);
  const [showScannedItemsPreview, setShowScannedItemsPreview] = useState(false);
  const [scannedItems, setScannedItems] = useState([]);
  const [scannedMetadata, setScannedMetadata] = useState({ purchaseDate: '', purchaseTime: '', dealer: '' });
  const [showDetailView, setShowDetailView] = useState(false);
  const [detailItem, setDetailItem] = useState(null);
  const [detailMetal, setDetailMetal] = useState(null);
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showBenefitsScreen, setShowBenefitsScreen] = useState(false);
  const [settingsSubPage, setSettingsSubPage] = useState(null); // null, 'notifications', 'appearance', 'display', 'exportBackup', 'advanced'

  // Sort State
  const [sortBy, setSortBy] = useState('date-newest'); // date-newest, date-oldest, value-high, value-low, metal, name

  // Stack page search & grouping
  const [stackSearchQuery, setStackSearchQuery] = useState('');
  const [stackSearchVisible, setStackSearchVisible] = useState(false);
  const [stackGroupBy, setStackGroupBy] = useState('all'); // 'all', 'metal', 'type', 'dealer'
  const [collapsedSections, setCollapsedSections] = useState(new Set());

  // Entitlements (__DEV__ is automatically false in production builds, so this never affects real users)
  const [hasGold, setHasGold] = useState(__DEV__ ? true : false);
  const [userTier, setUserTier] = useState(__DEV__ ? 'gold' : 'free'); // 'free' or 'gold'
  const [subscriptionLoading, setSubscriptionLoading] = useState(true); // Don't show upgrade prompts until loaded
  // True once the saved Supabase session has been read at launch. RevenueCat
  // setup waits for it, or a slow restore lets setup read the anonymous
  // customer as free and lock a Gold member's widget until the account loads.
  // It latches, so a sign out's own loading doesn't rerun setup.
  const [sessionRestored, setSessionRestored] = useState(false);

  // Server-side scan tracking
  const [scanUsage, setScanUsage] = useState({
    scansUsed: 0,
    scansLimit: 5,
    resetsAt: null,
    loading: true
  });

  // Lifetime Access (granted via RevenueCat)
  const [hasLifetimeAccess, setHasLifetimeAccess] = useState(false);
  const [revenueCatUserId, setRevenueCatUserId] = useState(null);

  // A plan bought on troystack.ai lives in Stripe, not RevenueCat. The API
  // answers for it from Stripe, so a web subscriber has Gold here too and the
  // app never writes free over a plan it didn't sell. null, 'gold' or 'lifetime'.
  const webPlanRef = useRef(null);
  // Bumped at sign-out and when an account is set up, so an answer that comes
  // back after the account changed is dropped instead of landing on the next one.
  const webPlanGenRef = useRef(0);
  // RevenueCat's own answer, kept so a web plan can be merged with it again.
  const rcPlanRef = useRef({ rcGold: false, rcLifetime: false, rcTier: 'free' });
  // Bumped by every profile sync, so a slow one never writes over a newer one.
  const syncSeqRef = useRef(0);
  // When the web plan was last asked about, and what that answer was:
  // 'gold', 'lifetime', null for none, or undefined when it couldn't tell.
  const lastWebCheckRef = useRef({ at: 0, plan: undefined });
  // Whether the last RevenueCat read worked, so a failed one isn't taken as no plan.
  const rcReadOkRef = useRef(false);
  // The account a foreground web check is still running for, so quick app
  // switches don't stack more, and another account's check doesn't block.
  const webCheckInFlightRef = useRef(null);
  // The sync number of the last web plan answer kept in the cache, so an
  // older answer that comes back late never replaces a newer one.
  const webCachedSeqRef = useRef(0);
  // The plan the server last read for this account from RevenueCat through
  // /v1/revenuecat/sync: 'gold', 'lifetime' or null. Shown on top of
  // RevenueCat's and the web plan's answers, never written to profiles.
  const storePlanRef = useRef(null);
  // The account signed in now, so a sync answer for another one is dropped.
  const signedInIdRef = useRef(null);
  // Goes up at each sign out, account change and data wipe. A holdings sync
  // that started before one stops at its next step and writes nothing, so it
  // can't put the last account's owner or stack back on the phone. Unlike
  // signedInIdRef it never reads null while the same account stays signed in.
  const accountGenRef = useRef(0);
  // Goes up only once a sign out has taken, the account has changed or a wipe
  // has started, never for a sign out that failed. A Create Alert save that
  // lands after it moves belongs to the account that's gone.
  const accountChangedGenRef = useRef(0);
  // Moves each time the alert sync or a load commits its list, and on clear
  // all. Each one settles the stored alerts, so a stored list read before it
  // landed is stale, and a second load reading it would bring back a delete
  // made since.
  const alertsSyncGenRef = useRef(0);
  // Moves only on clear all. A sync whose GET ran before the server DELETE
  // still holds the cleared alerts, so once this moves it posts and writes
  // nothing. Loads move alertsSyncGenRef too, so a sync can't watch that one.
  const alertsClearedRef = useRef(0);
  // How many clear alls are between their first move and their server DELETE
  // settling. A sync's GET in that window may beat the DELETE, so a sync stops
  // while one is out, whenever it started.
  const alertsClearingRef = useRef(0);
  // True once a load, a sync, a Create or a toggle or delete has put the
  // stored alerts on the screen this launch, or clear all emptied them. Before
  // that the screen list is missing them, so Create Alert, toggle and delete
  // read storage themselves rather than save the screen list over the rest.
  const alertsLoadedRef = useRef(false);
  // The stored alerts Create put on the screen before a load or sync did. A
  // load or sync already running counts them as on the screen at its start,
  // so a delete or toggle of one made since isn't undone.
  const alertsSurfacedRef = useRef([]);
  // Ids of alerts Create put on the screen but couldn't write to storage,
  // since its read of the stored list threw. A load that starts after that
  // keeps them rather than show the stored list alone.
  const alertsUnsavedRef = useRef([]);
  // The account whose stored alerts the screen list carries, or null for a
  // guest's own. When another account lands the list goes, so its alerts
  // aren't saved, and then sent up, as the new account's.
  const alertsOwnerRef = useRef(null);
  // Ids of alerts the user deleted this session. A sync or a load that read
  // one before the delete landed, including one made after the sync started
  // so it isn't in its starting list, leaves it gone rather than bring it
  // back or send it up again.
  const alertsDeletedRef = useRef(new Set());
  // Bumped each time the widget locks, and the latest widget sync
  const widgetGenRef = useRef(0);
  const syncWidgetRef = useRef(() => {});
  // The account the last account change left signed in, or null.
  const lastAccountIdRef = useRef(null);
  // The account the last alert sync ran for (src/utils/alertSave.js nextAlertSync).
  const alertSyncLastRef = useRef({ ran: false, userId: null });
  // One daily snapshot save per account at a time (src/utils/snapshotGate.js)
  const [snapshotSaveLatch] = useState(() => createSnapshotSaveLatch());
  // The sync after Purchases.logIn runs at most once per account per launch.
  const [claimStoreSync] = useState(() => oncePerAccount());
  // Profile writes go out one at a time, newest wins. See src/utils/profileWrites.js.
  const [profileWrites] = useState(() => latestWriteQueue());
  // The free trial upgrade prompts may promise, as { count, unit, cycle }, or
  // null when this Apple ID can't get one or it hasn't been checked yet.
  // Checked through RevenueCat the same way the Gold screen checks it. cycle is
  // the plan it's on, 'yearly' or 'monthly'.
  const [goldTrial, setGoldTrial] = useState(null);
  // Whether the trial lookup below has answered, either way.
  const [goldTrialLooked, setGoldTrialLooked] = useState(false);
  // The plan the Gold screen opens on when a prompt promised that plan's free
  // trial, or null for its usual opening.
  const [paywallCycle, setPaywallCycle] = useState(null);
  // The last web plan answer applied for an account, as { userId, plan }, for
  // upgrade prompts. A Stripe customer id stays on the profile after a web
  // plan ends, so only Stripe's own answer can say the id no longer means paid
  // (alreadyPaid in src/utils/goldOffer.js). plan is undefined until a check
  // for this account has answered.
  const [webPlanForPrompts, setWebPlanForPrompts] = useState({ userId: null, plan: undefined });

  // iCloud Sync State
  const [iCloudSyncEnabled, setICloudSyncEnabled] = useState(false);
  const [iCloudAvailable, setICloudAvailable] = useState(false);
  const [iCloudSyncing, setICloudSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);

  // Scan State
  const [scanStatus, setScanStatus] = useState(null);
  const [scanMessage, setScanMessage] = useState('');
  const [editingItem, setEditingItem] = useState(null);
  // Counts each time something swaps the whole stack in: a sync, a restore,
  // a claim or a reset. The edit sheet keeps the count and the account from
  // when it opened, and Save drops an edit made across a swap, since the
  // holding on screen may now be another account's with the same local id.
  const stackGenRef = useRef(0);
  // The count at the last swap that wasn't a sync of the account's own stack.
  // A sync like that swaps in the cloud's copy of the same holdings, so an
  // edit opened before it may still save onto that copy.
  const foreignSwapGenRef = useRef(0);
  const editOpenedRef = useRef(null);
  // The same for the detail view, which edits open from. Its holding is a
  // copy taken when it opened, so the count and account are taken then too.
  const detailOpenedRef = useRef(null);
  // Whether a sync is running right now, for the add, edit and delete gates.
  // Only the sync sets it, at its start and in its finally, since a render
  // still showing isSyncing false could otherwise set it back mid sync. The
  // account as of the latest render, for a delete's confirm.
  const isSyncingRef = useRef(false);
  const userIdRef = useRef(null);
  userIdRef.current = supabaseUser?.id || null;
  // Every whole-stack swap goes through here. An open detail view shows a
  // copy of a holding from the stack that's gone, maybe another account's,
  // so it closes rather than show it or act on it.
  const bumpStackGen = (sameStack = false) => {
    stackGenRef.current += 1;
    if (!sameStack) foreignSwapGenRef.current = stackGenRef.current;
    setShowDetailView(false);
    setDetailItem(null);
    setDetailMetal(null);
  };

  // Push Notifications State
  const [expoPushToken, setExpoPushToken] = useState(null);

  // Price Alerts State (free feature)
  const [priceAlerts, setPriceAlerts] = useState([]);
  const creatingAlertRef = useRef(false);
  const [creatingAlert, setCreatingAlert] = useState(false);
  // The list as of the last render, so a save that awaits the network adds to
  // what's there now (a sync may have landed meanwhile), not a stale copy.
  const priceAlertsRef = useRef(priceAlerts);
  priceAlertsRef.current = priceAlerts;
  const [showAddAlertModal, setShowAddAlertModal] = useState(false);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [newAlert, setNewAlert] = useState({
    metal: 'silver',
    targetPrice: '',
    direction: 'above', // 'above' or 'below'
  });
  // TODO v2.1: Implement ATH alerts with backend tracking

  // Analytics State (Gold/Lifetime feature)
  const [analyticsSnapshots, setAnalyticsSnapshots] = useState([]);
  const [analyticsRange, setAnalyticsRange] = useState('1M');
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Spot Price History State — per-metal charts
  const [spotHistoryMetal, setSpotHistoryMetal] = useState({
    gold: { range: '1Y', data: null, loading: false, error: null },
    silver: { range: '1Y', data: null, loading: false, error: null },
    platinum: { range: '1Y', data: null, loading: false, error: null },
    palladium: { range: '1Y', data: null, loading: false, error: null },
  });

  // Sparkline data for Metal Movers + Portfolio Pulse (24-hour trend)
  const [sparklineData, setSparklineData] = useState(null); // { gold: [N numbers], silver: [...], timestamps: [...] }
  const sparklineFetchedRef = useRef(false);

  // Post-sign-in loading gate — show loading screen until Supabase sync completes after sign-in
  const [needsPostSignInSync, setNeedsPostSignInSync] = useState(false);
  // Holds the loading screen while a sign out runs, so the sign in screen
  // can't start a guest or another account before the old one is cleared
  const [signingOut, setSigningOut] = useState(false);

  // Share My Stack
  const shareViewRef = useRef(null);
  const [isGeneratingShare, setIsGeneratingShare] = useState(false);
  // Holds a second tap while the first capture runs, since state lags a tap
  const shareBusyRef = useRef(false);
  // 'values' shows dollars on the card, 'ounces' leaves them off
  const [shareMode, setShareMode] = useState('values');
  // The day on the card, refreshed right before each capture so a screen
  // left open past midnight doesn't share yesterday's date
  const [shareDate, setShareDate] = useState(() => new Date());
  useEffect(() => {
    AsyncStorage.getItem(SHARE_MODE_KEY)
      .then((v) => setShareMode(shareModeFrom(v)))
      .catch(() => {});
  }, []);
  const chooseShareMode = (mode) => {
    const next = shareModeFrom(mode);
    setShareMode(next);
    AsyncStorage.setItem(SHARE_MODE_KEY, next).catch(() => {});
  };

  // Today Tab - AI Daily Brief
  const [dailyBrief, setDailyBrief] = useState(null); // { brief_text, date }
  const [dailyBriefLoading, setDailyBriefLoading] = useState(false);
  const [briefExpanded, setBriefExpanded] = useState(false);

  // Analytics Tab - Stack Intelligence
  const [portfolioIntel, setPortfolioIntel] = useState(null); // { text, costBasis, purchaseStats, date, is_current }
  const [portfolioIntelLoading, setPortfolioIntelLoading] = useState(false);
  const [portfolioIntelExpanded, setPortfolioIntelExpanded] = useState(false);
  const [costBasisIntelExpanded, setCostBasisIntelExpanded] = useState(false);
  const [purchaseStatsIntelExpanded, setPurchaseStatsIntelExpanded] = useState(false);

  // Notification Preferences
  const [notifPrefs, setNotifPrefs] = useState({ daily_brief: true, price_alerts: true, comex_alerts: true });

  // Navigation (React Navigation drawer)
  const [drawerNavigation, setDrawerNavigation] = useState(null);
  const sectionOffsets = useRef({});

  // Today Tab - Intelligence Feed
  const [intelligenceBriefs, setIntelligenceBriefs] = useState([]);
  const [intelligenceLoading, setIntelligenceLoading] = useState(false);
  const [intelligenceLastFetched, setIntelligenceLastFetched] = useState(null);
  const [intelligenceExpanded, setIntelligenceExpanded] = useState(false);

  // Today Tab - Vault Watch (COMEX Warehouse Inventory)
  const [vaultData, setVaultData] = useState({ gold: [], silver: [], platinum: [], palladium: [] });
  const [vaultLoading, setVaultLoading] = useState(false);
  const [vaultLastFetched, setVaultLastFetched] = useState(null);
  const [vaultMetal, setVaultMetal] = useState('silver'); // Default to silver

  // Stack Signal
  const [showStackSignal, setShowStackSignal] = useState(false);
  const [stackSignalArticles, setStackSignalArticles] = useState([]);
  const [stackSignalDaily, setStackSignalDaily] = useState(null);
  const [stackSignalLoading, setStackSignalLoading] = useState(false);
  const [stackSignalRefreshing, setStackSignalRefreshing] = useState(false);
  const [expandedArticleId, setExpandedArticleId] = useState(null);
  const [expandedCommentary, setExpandedCommentary] = useState({});
  const [likedArticles, setLikedArticles] = useState({}); // { [articleId]: { liked: bool, count: number } }
  const viewedArticlesRef = useRef(new Set()); // session dedup for view tracking

  // Custom Milestone State
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [customSilverMilestone, setCustomSilverMilestone] = useState(null); // null means use default
  const [customGoldMilestone, setCustomGoldMilestone] = useState(null);
  const [tempSilverMilestone, setTempSilverMilestone] = useState('');
  const [tempGoldMilestone, setTempGoldMilestone] = useState('');
  const [lastReachedSilverMilestone, setLastReachedSilverMilestone] = useState(null);
  const [lastReachedGoldMilestone, setLastReachedGoldMilestone] = useState(null);

  // Analytics fetch abort controller - allows canceling in-progress fetches
  const analyticsAbortRef = useRef(null);

  // Historical price cache - avoids re-fetching same dates when switching time ranges
  // Format: { "2025-01-15": { gold: 2650, silver: 31.50 }, ... }
  const historicalPriceCache = useRef({});

  // Snapshots cache - stores ALL snapshots to avoid re-fetching on range change
  // We fetch once and filter client-side by range
  // primaryData = the chosen data source with best historical coverage
  const snapshotsCacheRef = useRef({ primaryData: null, fetched: false });

  // Spot price history cache - keyed by "metal-range" to avoid re-fetching
  const spotHistoryCacheRef = useRef({});

  // Scroll ref for scroll-to-top on tab re-tap
  const scrollRef = useRef(null);

  // Form State
  const [form, setForm] = useState({
    productName: '', source: '', datePurchased: '', timePurchased: '', ozt: '',
    quantity: '', unitPrice: '', taxes: '', shipping: '',
    spotPrice: '', premium: '0', costBasis: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [spotPriceSource, setSpotPriceSource] = useState(null); // Tracks data source for spot price warnings
  // Only the newest spot lookup on the add form may fill the spot
  const spotLookupGate = useRef(createLatestOnly());
  // Whether the spot field holds a price the user typed, as against one the
  // form filled itself, so leaving the form asks first only for a typed one
  const spotTypedRef = useRef(false);
  // Only the newest spot price fetch may change prices, the time, Live or
  // the price source, so an older one that lands or fails late can't
  // overwrite a newer one's reply.
  const spotFetchGate = useRef(createLatestOnly());
  const [historicalSpotSuggestion, setHistoricalSpotSuggestion] = useState(null); // Suggested historical spot price for comparison
  // The add form's match against holdings the stack already has, worked out
  // only when the name, weight, metal or stack changes, not on every keystroke
  // in another field. A new add only, never an edit.
  const addFormDup = useMemo(() => {
    if (!showAddModal || editingItem) return null;
    const metalItems = { silver: silverItems, gold: goldItems, platinum: platinumItems, palladium: palladiumItems }[metalTab];
    return duplicateHoldings({ productName: form.productName, ozt: form.ozt }, metalItems);
  }, [showAddModal, editingItem, form.productName, form.ozt, metalTab, silverItems, goldItems, platinumItems, palladiumItems]);
  // VoiceOver and TalkBack read the notice once when it appears, since it
  // shows up below the field being typed in and a screen reader won't land
  // on it by itself. It reads again only after the match has gone away.
  const addFormDupShown = !!addFormDup;
  useEffect(() => {
    if (!addFormDupShown || !addFormDup) return undefined;
    // A short wait lets a keystroke's echo or the sheet opening finish, which
    // would otherwise cut the reading off.
    const note = duplicateNote(addFormDup);
    const t = setTimeout(() => AccessibilityInfo.announceForAccessibility(note), 600);
    return () => clearTimeout(t);
    // Only the notice appearing reads it, not a change in its count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addFormDupShown]);

  // Speculation State
  const [specSilverPrice, setSpecSilverPrice] = useState('100');
  const [specGoldPrice, setSpecGoldPrice] = useState('5000');
  const [specPlatinumPrice, setSpecPlatinumPrice] = useState('2500');
  const [specPalladiumPrice, setSpecPalladiumPrice] = useState('2000');

  // Junk Silver Calculator State
  const [junkType, setJunkType] = useState('90');
  const [junkFaceValue, setJunkFaceValue] = useState('');

  // Screenshot mode triple-tap handler
  const handleVersionTap = () => {
    if (!__DEV__) return;
    const newCount = versionTapCount + 1;
    setVersionTapCount(newCount);
    clearTimeout(versionTapTimer.current);
    if (newCount >= 3) {
      setScreenshotMode(prev => !prev);
      setVersionTapCount(0);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (__DEV__) console.log('[Screenshot Mode]', !screenshotMode ? 'ACTIVATED' : 'DEACTIVATED');
    } else {
      versionTapTimer.current = setTimeout(() => setVersionTapCount(0), 600);
    }
  };

  // Generate natural-looking sparkline data for screenshot mode
  const generateDemoSparkline = (basePrice, count, uptrendPct) => {
    const points = [];
    for (let i = 0; i < count; i++) {
      const value = basePrice * (1 + (i / count) * uptrendPct + 0.003 * Math.sin(i * 0.5) + 0.002 * Math.sin(i * 1.3));
      points.push(value);
    }
    return points;
  };

  // Demo data for screenshot mode
  const demoData = screenshotMode ? {
    goldSpot: 5012,
    silverSpot: 78.40,
    platinumSpot: 2065,
    palladiumSpot: 1742,
    spotChange: {
      gold: { amount: 62, percent: 1.25 },
      silver: { amount: 1.85, percent: 2.42 },
      platinum: { amount: 28, percent: 1.37 },
      palladium: { amount: 18, percent: 1.04 },
    },
    totalMeltValue: 502847,
    dailyChange: 8241,
    dailyChangePct: 1.67,
    sparklineData: {
      gold: generateDemoSparkline(4950, 24, 0.012),
      silver: generateDemoSparkline(76.5, 24, 0.024),
      platinum: generateDemoSparkline(2037, 24, 0.014),
      palladium: generateDemoSparkline(1724, 24, 0.010),
      timestamps: Array.from({ length: 24 }, (_, i) => {
        const d = new Date();
        d.setHours(6 + Math.floor(i * 0.5), (i % 2) * 30, 0);
        return d.toISOString();
      }),
    },
    portfolioIntel: {
      text: 'Your stack is well-diversified across 4 metals with a strong gold core (68% allocation). Gold\'s sustained breakout above $5,000 positions your stack favorably. Consider your silver allocation — at 22%, it provides solid upside exposure to industrial demand catalysts. Your cost basis of $387,204 reflects disciplined accumulation, with an unrealized gain of $115,643 (+29.9%). The gold-to-silver ratio at 63.9 suggests silver remains relatively undervalued historically.',
      costBasis: 'Total cost basis: $387,204. Gold: $263,298 (68.0%), Silver: $85,185 (22.0%), Platinum: $28,933 (7.5%), Palladium: $9,788 (2.5%). Overall gain: +$115,643 (+29.9%).',
      purchaseStats: 'You\'ve made 47 purchases over 18 months. Average purchase: $8,238. Most active month: October 2025 (8 purchases). Preferred dealers: APMEX, JM Bullion, SD Bullion.',
      date: new Date().toDateString(),
      is_current: true,
    },
    analyticsSnapshots: (() => {
      const snaps = [];
      const baseValue = 380000;
      const days = 365;
      for (let i = 0; i < days; i++) {
        const d = new Date();
        d.setDate(d.getDate() - (days - i));
        const trend = baseValue * (1 + (i / days) * 0.32 + 0.015 * Math.sin(i * 0.05) + 0.008 * Math.sin(i * 0.13));
        snaps.push({
          date: d.toISOString().split('T')[0],
          total_value: Math.round(trend),
        });
      }
      return snaps;
    })(),
  } : null;

  // Colors - dynamic based on theme
  const colors = isDarkMode ? {
    // Dark mode colors
    silver: '#94a3b8',
    gold: '#fbbf24',
    platinum: '#7BB3D4',
    palladium: '#6BBF8A',
    success: '#22c55e',
    error: '#ef4444',
    text: '#e4e4e7',
    muted: '#71717a',
    background: '#09090b',
    cardBg: '#18181b',
    border: 'rgba(255,255,255,0.1)',
  } : {
    // Light mode colors
    silver: '#64748b',
    gold: '#fbbf24',
    platinum: '#7BB3D4',
    palladium: '#6BBF8A',
    success: '#16a34a',
    error: '#dc2626',
    text: '#18181b',
    muted: '#71717a',
    background: '#f4f4f5',
    cardBg: '#ffffff',
    border: 'rgba(0,0,0,0.1)',
  };

  // Change theme and save to AsyncStorage
  const changeTheme = async (newTheme) => {
    setThemePreference(newTheme);
    try {
      await AsyncStorage.setItem('stack_theme_preference', newTheme);
    } catch (error) {
      if (__DEV__) console.error('Failed to save theme preference:', error);
    }
  };

  // The second currency's choice and its last rate, read once at launch
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const [savedCode, savedRate] = await Promise.all([
          AsyncStorage.getItem(CURRENCY_KEY),
          AsyncStorage.getItem(RATE_KEY),
        ]);
        const code = readCurrency(savedCode);
        if (!live || !code || fxPickedRef.current) return;
        setDisplayCurrency(code);
        const held = readHeldRate(savedRate, code);
        if (held) setFxRate(held);
      } catch (error) {
        if (__DEV__) console.error('Failed to load display currency:', error);
      }
    })();
    return () => { live = false; };
  }, []);

  // Ask for the chosen currency's rate when none is held or it's due, checked
  // again each time spot prices come in. Only the currency code is sent.
  useEffect(() => {
    if (!displayCurrency || !rateDue(fxRate, displayCurrency, Date.now())) return;
    const ask = ++fxAskRef.current;
    const code = displayCurrency;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    (async () => {
      try {
        const res = await fetch(rateUrl(code), { signal: controller.signal });
        if (!res.ok) return;
        const held = readRateReply(await res.json(), code, Date.now());
        // A newer ask or another pick since this one started wins
        if (!held || ask !== fxAskRef.current) return;
        setFxRate(held);
        AsyncStorage.setItem(RATE_KEY, JSON.stringify(held)).catch(() => {});
      } catch (error) {
        if (__DEV__) console.log('Exchange rate fetch failed:', error?.message);
      } finally {
        clearTimeout(timer);
      }
    })();
    return () => { clearTimeout(timer); controller.abort(); };
  }, [displayCurrency, priceTimestamp]);

  const changeDisplayCurrency = (code) => {
    const next = readCurrency(code);
    fxPickedRef.current = true;
    // The same chip again changes nothing, and keeps an ask in flight
    if (next === displayCurrency) return;
    fxAskRef.current += 1;
    setDisplayCurrency(next);
    setFxRate((cur) => (cur && next && cur.code === next ? cur : null));
    (next ? AsyncStorage.setItem(CURRENCY_KEY, next) : AsyncStorage.multiRemove([CURRENCY_KEY, RATE_KEY]))
      .catch((error) => { if (__DEV__) console.error('Failed to save display currency:', error); });
  };

  // Toggle large text accessibility setting
  const toggleLargeText = async (enabled) => {
    setLargeText(enabled);
    try {
      await AsyncStorage.setItem('stack_large_text', enabled ? 'true' : 'false');
    } catch (error) {
      if (__DEV__) console.error('Failed to save large text preference:', error);
    }
  };

  // Reset all in-memory state to defaults (used by both clearAllData and performSignOut)
  // fullReset=true (default): resets everything including app preferences (for clearAllData)
  // fullReset=false: preserves theme, large text and tutorial flags (for sign-out)
  // dataLoaded stays true either way: the empty stack matches what's stored,
  // and saves and sign in's sync wait on it until the next launch otherwise
  // A signed-in add whose cloud write failed is on this phone only, and a
  // later sync sends up only marked holdings and then swaps in the cloud's
  // copy, so the holding takes a retry mark for its account. The mark names
  // that account, so it never sends the holding to another one, and it still
  // lands after the account changed, as when the add failed because the
  // session ended and the same account signs back in. A failure that lands
  // after a sign out's reset, a restore or a swap to another account's stack
  // marks nothing, since a holding with that local id now isn't the one the
  // write was for.
  const markForRetry = (metal, localId, userId, stackGen, kind = 'add') => {
    if (foreignSwapGenRef.current !== stackGen) return;
    retryMarksRef.current.set(localId, userId);
    const mark = new Map([[localId, userId]]);
    const setters = { silver: setSilverItems, gold: setGoldItems, platinum: setPlatinumItems, palladium: setPalladiumItems };
    (setters[metal] || setSilverItems)((prev) => withRetryMarks(prev, mark, userId));
    noteCloudMiss(kind, userId);
  };

  // An edit whose row lookup failed may or may not have a row, so it takes a
  // retry mark and a lookup mark. With no row the sync adds it, and with one
  // the sync updates that row, which a retry mark alone would skip.
  const markRowLookupForRetry = (metal, localId, userId, stackGen) => {
    if (foreignSwapGenRef.current !== stackGen) return;
    markForRetry(metal, localId, userId, stackGen, 'edit');
    rowLookupMarksRef.current.set(localId, userId);
    const mark = new Map([[localId, userId]]);
    const setters = { silver: setSilverItems, gold: setGoldItems, platinum: setPlatinumItems, palladium: setPalladiumItems };
    (setters[metal] || setSilverItems)((prev) => withRowLookups(prev, mark, userId));
  };

  // The user saw the save land, so a write that didn't reach the account
  // says so, once for a run of them. Only while that account is signed in,
  // since after a sign out or a switch the stack on the phone isn't theirs.
  const noteCloudMiss = (kind, userId) => {
    if (userIdRef.current !== userId) return;
    const now = Date.now();
    if (!cloudMissDue(cloudMissAtRef.current, now)) return;
    cloudMissAtRef.current = now;
    const { title, message } = cloudMissAlert(kind);
    Alert.alert(title, message);
  };

  // An edit of a holding with a row whose cloud update failed would be undone
  // the same way, by the cloud's copy at the next sync, so the holding takes
  // an edit mark naming its row and account, and the sync sends the edit
  // first. An edit that lands drops an older mark, since the cloud has it now.
  const markEditForRetry = (metal, localId, rowId, userId, stackGen) => {
    // Likewise a failure after a reset, a restore or another account's stack
    // marks nothing, or the mark could send an older copy over the row
    if (foreignSwapGenRef.current !== stackGen) return;
    const mark = { rowId, userId };
    editMarksRef.current.set(localId, mark);
    // A failure that lands after its account signed out or changed leaves
    // the stack now on the phone alone, which may be a guest's
    if (userIdRef.current !== userId) return;
    const setters = { silver: setSilverItems, gold: setGoldItems, platinum: setPlatinumItems, palladium: setPalladiumItems };
    (setters[metal] || setSilverItems)((prev) => withEditMarks(prev, new Map([[localId, mark]]), userId));
    noteCloudMiss('edit', userId);
  };

  const resetAllState = (fullReset = true) => {
    // Always reset user-specific data
    bumpStackGen();
    retryMarksRef.current.clear();
    setSilverItems([]);
    setGoldItems([]);
    setPlatinumItems([]);
    setPalladiumItems([]);
    editMarksRef.current.clear();
    rowLookupMarksRef.current.clear();
    knownRowsRef.current.clear();
    // Spot prices, their time, Live and the day's change belong to the
    // market, not the account, so they stay. Resetting them put placeholder
    // prices under the next account's stack until the next fetch landed.
    // The widget still waits for a reply this session before it syncs again,
    // so it stays locked after lockWidget until a reply lands.
    setSpotLandedOnce(false);
    setTroyMessages([]);
    setTroyInputText('');
    setTroyConversations([]);
    setActiveConversationId(null);
    setAdvisorQuestionsToday(0);
    setDailyBrief(null);
    lastBriefStateRef.current = null;
    setBriefExpanded(false);
    setPortfolioIntel(null);
    setPortfolioIntelExpanded(false);
    setCostBasisIntelExpanded(false);
    setPurchaseStatsIntelExpanded(false);
    setIntelligenceBriefs([]);
    lastIntelligenceFetchRef.current = { count: 0, fetchedAt: 0 };
    setPriceAlerts([]);
    alertsUnsavedRef.current = [];
    alertsOwnerRef.current = null;
    alertsDeletedRef.current = new Set();
    setAnalyticsSnapshots([]);
    setAnalyticsRange('1M');
    setSpotHistoryMetal({
      gold: { range: '1Y', data: null, loading: false, error: null },
      silver: { range: '1Y', data: null, loading: false, error: null },
      platinum: { range: '1Y', data: null, loading: false, error: null },
      palladium: { range: '1Y', data: null, loading: false, error: null },
    });
    setSparklineData(null);
    sparklineFetchedRef.current = false;
    setNotifPrefs({ daily_brief: true, price_alerts: true, breaking_news: true, comex_alerts: true, comex_gold: true, comex_silver: true, comex_platinum: true, comex_palladium: true });
    setCurrentScreen('Dashboard');
    setSettingsSubPage(null);
    setShowAccountScreen(false);
    setShowBenefitsScreen(false);
    setHasSyncedOnce(false);
    // Both clear paths remove the stored iCloud setting. Turning it off here
    // too stops the iCloud sync from writing the empty stack over a backup.
    setICloudSyncEnabled(false);
    setLastSyncTime(null);

    // Only reset app-level preferences on full reset (clearAllData from settings)
    if (fullReset) {
      setThemePreference('dark');
      setLargeText(false);
      setHideWidgetValues(false);
      fxAskRef.current += 1;
      setDisplayCurrency(null);
      setFxRate(null);
      setSpotChangeDisplayMode('percent');
    }
  };

  // Clear all app data and reset to fresh state (user-initiated from Settings)
  const clearAllData = async () => {
    try {
      // A signed-in account's holdings stay in the cloud. Sign it out first,
      // so the next sync doesn't bring them straight back onto a wiped phone.
      const signedIn = !!supabaseUser;
      // A sign out that failed has already said so and cleared nothing.
      // Wiping now would bring the cloud stack straight back under the same
      // account.
      if (signedIn && !(await performSignOut())) return;
      // The loading screen holds through the wipe too
      setSigningOut(true);
      accountGenRef.current += 1;
      accountChangedGenRef.current += 1;
      await AsyncStorage.clear();
      await clearPendingDeletes();
      accountGenRef.current += 1;
      // The home screen widget held this stack too
      lockWidget();
      resetAllState();
      // A guest stays a guest, as on a first launch
      if (!signedIn) {
        setGuestMode(true);
        AsyncStorage.multiSet([[GUEST_MODE_KEY, 'true'], [SEEN_FIRST_LAUNCH_KEY, 'true']]).catch((error) => {
          if (__DEV__) console.error('Failed to save guest mode:', error);
        });
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Data Cleared', clearDataDone(signedIn));
    } catch (error) {
      if (__DEV__) console.error('Failed to clear data:', error);
      Alert.alert('Error', 'Failed to clear data. Please try again.');
    } finally {
      setSigningOut(false);
    }
  };

  // Sign out clears the phone's stack, so a change the next sync would still
  // send to the account, an add or edit whose cloud write failed, a stack
  // whose first sync never finished or a write still on its way, would be
  // gone. Sign out asks first. The marks still in the refs count too, and the
  // owner and first sync are read as the sync reads them. A failed read
  // counts as a first sync, so it asks rather than wipes.
  const countUnsent = async (userId) => {
    let owner = null;
    let firstSync = true;
    // A delete still queued is cleared by a sign out too. A failed read
    // counts one, so it asks rather than drop them.
    let queuedDeletes = null;
    try {
      const [hasEverSynced, recordedOwner, storageKeys, deletes] = await Promise.all([
        AsyncStorage.getItem(`stack_synced_${userId}`),
        AsyncStorage.getItem(HOLDINGS_OWNER_KEY),
        AsyncStorage.getAllKeys(),
        pendingDeletes.read(),
      ]);
      owner = stackOwnerOf(recordedOwner, storageKeys, userId);
      firstSync = !hasEverSynced;
      queuedDeletes = deletes;
    } catch (e) {
      if (__DEV__) console.error('Unsent count read failed:', e);
    }
    // The stack, its marks and the writes on their way are read together
    // after the wait, since a write that fails marks its holding before it
    // stops being on its way, so one read can't miss it
    const lists = (committedStackRef.current || [])
      .map((items) => withRetryMarks(items, retryMarksRef.current, userId))
      .map((items) => withEditMarks(items, editMarksRef.current, userId));
    // A queued delete still on its way counts among the writes on their way
    // as does one with no row whose holding found none, which has nothing
    // left to send. A rowless mark is cleared by a sign out, by a later
    // list delete that queues, the only kind that adds queue entries, or by
    // a list delete that goes back on the queue unsent. A sync
    // marks only while it holds the delete gate shut, so no list delete can
    // start between its lookup and its mark.
    const deletesLeft = queuedDeletes
      ? queuedNotSending(queuedDeletes, deletesSendingRef.current, userId, deletesRowlessRef.current)
      : 1;
    return unsentCount(lists, userId, { owner, firstSync, inFlight: holdingWrites.countFor(userId) })
      + deletesLeft;
  };

  // Send Now runs My Stack's pull, which says if the sync failed. Otherwise,
  // once the sync's swap has rendered, it says everything reached the account
  // or asks again with what's left. An account just deleted signs out at once,
  // since there's no account left to send to. One ask at a time, and a tap on
  // an ask whose account has since changed does nothing.
  const confirmSignOut = async () => {
    const userId = supabaseUser?.id;
    // A session that ended while the screen was open has no account to send
    // to, so the tap signs out as it always did
    if (!userId || deletedAccountRef.current === userId) {
      performSignOut();
      return;
    }
    if (signOutAskRef.current) return;
    signOutAskRef.current = true;
    let count = 0;
    try {
      count = await countUnsent(userId);
    } finally {
      signOutAskRef.current = false;
    }
    if (userIdRef.current !== userId) return;
    if (!count) {
      performSignOut();
      return;
    }
    const sameAccount = () => userIdRef.current === userId;
    const { title, message } = unsentSignOutAlert(count);
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Send Now',
        onPress: async () => {
          if (!sameAccount() || signOutAskRef.current) return;
          // A Sign Out tap while this sends waits for its answer
          signOutAskRef.current = true;
          let left;
          try {
            const pull = await onRefreshDashboard();
            if (!sameAccount() || pull === 'failed') return;
            await new Promise((resolve) => setTimeout(resolve, 50));
            if (!sameAccount()) return;
            left = await countUnsent(userId);
          } finally {
            signOutAskRef.current = false;
          }
          if (!sameAccount()) return;
          if (left) {
            confirmSignOut();
            return;
          }
          Alert.alert('Saved to your account', 'Everything on this phone is in your account now.', [
            { text: 'Stay Signed In', style: 'cancel' },
            { text: 'Sign Out', onPress: () => confirmSignOut() },
          ]);
        },
      },
      { text: 'Sign Out Anyway', style: 'destructive', onPress: () => { if (sameAccount()) performSignOut(); } },
    ]);
  };

  // Sign out: clear user data, logout services, navigate to auth screen
  // Preserves app preferences (theme, large text, tutorial flags, etc.)
  // Returns whether the sign out took. A failed one clears nothing.
  const performSignOut = async () => {
    setSigningOut(true);
    try {
      const userId = supabaseUser?.id;
      // A holdings sync still running for this account writes nothing more
      accountGenRef.current += 1;
      // 1. Sign out from Supabase first. A failed sign out, offline say, keeps
      // the session and has said so. Nothing has changed yet, so the account
      // keeps its plan and its data on this phone.
      const { error: signOutError } = await supabaseSignOut();
      if (signOutError) return false;
      // A sync the auto sync started again while that ran stops here too
      accountGenRef.current += 1;
      accountChangedGenRef.current += 1;
      // 2. A web plan belongs to the account, not the phone
      webPlanGenRef.current += 1;
      rcPlanRef.current = { rcGold: false, rcLifetime: false, rcTier: 'free' };
      lastWebCheckRef.current = { at: 0, plan: undefined };
      setWebPlanForPrompts({ userId: null, plan: undefined });
      // So does the server's App Store answer, and one still on its way is dropped.
      storePlanRef.current = null;
      signedInIdRef.current = null;
      applyWebPlan(null);
      // A guest purchase or restore before the next sign-in moves to that
      // account at its login, so even the same account syncs again then.
      claimStoreSync.reset();
      // Logout from RevenueCat. One that hangs doesn't hold the loading screen.
      try { await withTimeout(logoutRevenueCat(), WEB_PLAN_TIMEOUT_MS); } catch (e) { if (__DEV__) console.error('RevenueCat logout failed:', e); }
      // 3. Selective clear — remove user data, preserve app preferences
      const userKeys = [
        'stack_silver', 'stack_gold', 'stack_platinum', 'stack_palladium',
        'stack_midnight_snapshot',
        WIDGET_PAYLOAD_KEY,
        'stack_advisor_count',
        'stack_price_alerts',
        ALERTS_OWNER_KEY,
        'stack_icloud_sync_enabled', 'stack_last_sync_time', 'stack_last_modified',
        'stack_silver_milestone', 'stack_gold_milestone',
        'stack_last_silver_milestone_reached', 'stack_last_gold_milestone_reached',
        'stack_review_prompts', 'stack_first_open_date',
        'stack_guest_mode',
        HOLDINGS_OWNER_KEY,
        PENDING_DELETES_KEY,
      ];
      if (userId) userKeys.push(`stack_synced_${userId}`, webPlanCacheKey(userId));
      // Every account's synced key goes with the stack, a key left by a
      // session that ended without a sign out included
      const allKeys = await AsyncStorage.getAllKeys().catch(() => []);
      // Every account's snapshot day, the old per phone key included
      userKeys.push(...snapshotDateKeys(allKeys));
      // An alert load or sync that started after the bump above could still
      // hold this account's alerts. Right before the removal, a write it already
      // sent goes ahead of it and gets wiped, and one it hasn't sent stops.
      accountChangedGenRef.current += 1;
      await AsyncStorage.multiRemove([...userKeys, ...syncedKeys(allKeys)]);
      // In turn with the queue's other changes, so a sync's update already
      // reading it can't write it back after the removal above
      await clearPendingDeletes();
      // The home screen widget showed this account's stack, so it locks
      lockWidget();
      // 4. Reset user state only (preserve theme, tutorial flags, large text, etc.)
      resetAllState(false);
      // 5. Navigate to auth screen (not guest mode)
      setGuestMode(false);
      return true;
    } catch (error) {
      if (__DEV__) console.error('Sign out failed:', error);
      Alert.alert('Error', 'Failed to sign out. Please try again.');
      return false;
    } finally {
      setSigningOut(false);
    }
  };

  // Helper function to format currency with commas (fixed decimals)
  const formatCurrency = (value, decimals = 2) => {
    return value.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };

  // Smart currency formatting: shows decimals only if meaningful
  // "$100" not "$100.00", but "$100.50" if cents exist (always 2 decimals when not whole number)
  const formatSmartCurrency = (value, maxDecimals = 2) => {
    const rounded = Math.round(value * Math.pow(10, maxDecimals)) / Math.pow(10, maxDecimals);
    if (rounded === Math.floor(rounded)) {
      return rounded.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    }
    // If there are cents, always show 2 decimal places (e.g., "$52,868.90" not "$52,868.9")
    return rounded.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: maxDecimals });
  };

  // Format quantity with smart decimals and commas
  const formatQuantity = (value) => {
    if (value === Math.floor(value)) {
      return value.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    }
    return value.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  };

  // Helper function to format ounces with smart decimals
  // Shows commas for thousands, removes trailing zeros
  // "12" not "12.000", "2,297" not "2297.00", but "12.5" or "2,297.25" if meaningful
  const formatOunces = (value, maxDecimals = 2) => {
    // Round to max decimals first
    const rounded = Math.round(value * Math.pow(10, maxDecimals)) / Math.pow(10, maxDecimals);
    // Check if it's a whole number
    if (rounded === Math.floor(rounded)) {
      return rounded.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    }
    // Otherwise, show decimals but strip trailing zeros
    return rounded.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: maxDecimals });
  };

  // Helper function to calculate premium percentage
  const calculatePremiumPercent = (premium, unitPrice) => {
    if (unitPrice <= 0) return 0;
    return (premium / unitPrice) * 100;
  };

  // Helper function to get cost basis for an item (uses custom if set, otherwise calculates)
  const getItemCostBasis = (item) => {
    if (item.costBasis && item.costBasis > 0) {
      return item.costBasis;
    }
    return (item.unitPrice * item.quantity) + item.taxes + item.shipping;
  };

  // Helper function to format date for display (YYYY-MM-DD -> MM-DD-YYYY)
  const formatDateDisplay = (dateStr) => {
    if (!dateStr || dateStr.length !== 10) return dateStr || '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    return `${parts[1]}-${parts[2]}-${parts[0]}`;
  };

  // Helper function to parse various date formats into YYYY-MM-DD
  // Handles: 2023-03-21, Mar 21 2023, 03/21/2023, 21/03/2023, March 21, 2023, Excel serial numbers, etc.
  const parseDate = (dateStr) => {
    if (dateStr === null || dateStr === undefined || dateStr === '') return '';

    // Handle numeric input directly (Excel serial numbers from XLSX)
    if (typeof dateStr === 'number') {
      const serial = Math.floor(dateStr); // Ignore time portion (decimal)
      if (serial >= 25000 && serial <= 55000) {
        // Convert Excel serial to JS date
        // Excel epoch is Jan 1, 1900, but has a bug counting Feb 29, 1900 (which didn't exist)
        const excelEpoch = new Date(1899, 11, 30); // Dec 30, 1899 (Excel's actual day 0)
        const jsDate = new Date(excelEpoch.getTime() + serial * 24 * 60 * 60 * 1000);
        const y = jsDate.getFullYear();
        const m = String(jsDate.getMonth() + 1).padStart(2, '0');
        const d = String(jsDate.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
      return ''; // Invalid serial number
    }

    const str = String(dateStr).trim();
    if (!str) return '';

    // Excel serial number as string (integer or float like "46035" or "46035.791666")
    // Range ~25000-55000 covers years 1968-2050
    const serialMatch = str.match(/^(\d{4,5})(\.\d+)?$/);
    if (serialMatch) {
      const serial = parseInt(serialMatch[1]);
      if (serial >= 25000 && serial <= 55000) {
        // Convert Excel serial to JS date
        const excelEpoch = new Date(1899, 11, 30); // Dec 30, 1899 (Excel's actual day 0)
        const jsDate = new Date(excelEpoch.getTime() + serial * 24 * 60 * 60 * 1000);
        const y = jsDate.getFullYear();
        const m = String(jsDate.getMonth() + 1).padStart(2, '0');
        const d = String(jsDate.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
    }

    // Month name mappings
    const months = {
      jan: '01', january: '01',
      feb: '02', february: '02',
      mar: '03', march: '03',
      apr: '04', april: '04',
      may: '05',
      jun: '06', june: '06',
      jul: '07', july: '07',
      aug: '08', august: '08',
      sep: '09', sept: '09', september: '09',
      oct: '10', october: '10',
      nov: '11', november: '11',
      dec: '12', december: '12',
    };

    // Already in YYYY-MM-DD format
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      return str;
    }

    // ISO format with time: 2023-03-21T... -> 2023-03-21
    if (/^\d{4}-\d{2}-\d{2}T/.test(str)) {
      return str.substring(0, 10);
    }

    // MM/DD/YYYY or MM-DD-YYYY (US format)
    let match = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (match) {
      const [, m, d, y] = match;
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }

    // DD/MM/YYYY or DD-MM-YYYY (European format) - check if day > 12
    match = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (match) {
      const [, first, second, y] = match;
      // If first number > 12, it must be day (European format)
      if (parseInt(first) > 12) {
        return `${y}-${second.padStart(2, '0')}-${first.padStart(2, '0')}`;
      }
    }

    // YYYY/MM/DD or YYYY.MM.DD
    match = str.match(/^(\d{4})[\/\.](\d{1,2})[\/\.](\d{1,2})$/);
    if (match) {
      const [, y, m, d] = match;
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }

    // Month DD, YYYY or Month DD YYYY (e.g., "March 21, 2023" or "Mar 21 2023")
    match = str.match(/^([a-zA-Z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
    if (match) {
      const [, monthStr, d, y] = match;
      const m = months[monthStr.toLowerCase()];
      if (m) {
        return `${y}-${m}-${d.padStart(2, '0')}`;
      }
    }

    // DD Month YYYY (e.g., "21 March 2023" or "21 Mar 2023")
    match = str.match(/^(\d{1,2})\s+([a-zA-Z]+),?\s+(\d{4})$/);
    if (match) {
      const [, d, monthStr, y] = match;
      const m = months[monthStr.toLowerCase()];
      if (m) {
        return `${y}-${m}-${d.padStart(2, '0')}`;
      }
    }

    // Month YYYY (assume day 1) - e.g., "March 2023"
    match = str.match(/^([a-zA-Z]+)\s+(\d{4})$/);
    if (match) {
      const [, monthStr, y] = match;
      const m = months[monthStr.toLowerCase()];
      if (m) {
        return `${y}-${m}-01`;
      }
    }

    // Try JavaScript's Date parser as last resort
    try {
      const parsed = new Date(str);
      if (!isNaN(parsed.getTime())) {
        const y = parsed.getFullYear();
        const m = String(parsed.getMonth() + 1).padStart(2, '0');
        const d = String(parsed.getDate()).padStart(2, '0');
        // Only accept if year is reasonable (1900-2100)
        if (y >= 1900 && y <= 2100) {
          return `${y}-${m}-${d}`;
        }
      }
    } catch (e) {
      // Ignore parse errors
    }

    // Return empty string if we couldn't parse it (prevents invalid data in Supabase)
    return '';
  };

  // ============================================
  // CALCULATIONS
  // ============================================

  const totalSilverOzt = silverItems.reduce((sum, i) => sum + (i.ozt * i.quantity), 0);
  const totalGoldOzt = goldItems.reduce((sum, i) => sum + (i.ozt * i.quantity), 0);
  const totalPlatinumOzt = platinumItems.reduce((sum, i) => sum + (i.ozt * i.quantity), 0);
  const totalPalladiumOzt = palladiumItems.reduce((sum, i) => sum + (i.ozt * i.quantity), 0);

  const silverMeltValue = totalSilverOzt * silverSpot;
  const goldMeltValue = totalGoldOzt * goldSpot;
  const platinumMeltValue = totalPlatinumOzt * platinumSpot;
  const palladiumMeltValue = totalPalladiumOzt * palladiumSpot;
  const totalMeltValue = silverMeltValue + goldMeltValue + platinumMeltValue + palladiumMeltValue;

  const silverCostBasis = silverItems.reduce((sum, i) => sum + (i.unitPrice * i.quantity) + i.taxes + i.shipping, 0);
  const goldCostBasis = goldItems.reduce((sum, i) => sum + (i.unitPrice * i.quantity) + i.taxes + i.shipping, 0);
  const platinumCostBasis = platinumItems.reduce((sum, i) => sum + (i.unitPrice * i.quantity) + i.taxes + i.shipping, 0);
  const palladiumCostBasis = palladiumItems.reduce((sum, i) => sum + (i.unitPrice * i.quantity) + i.taxes + i.shipping, 0);
  const totalCostBasis = silverCostBasis + goldCostBasis + platinumCostBasis + palladiumCostBasis;

  const silverPremiumsPaid = silverItems.reduce((sum, i) => sum + (i.premium * i.quantity), 0);
  const goldPremiumsPaid = goldItems.reduce((sum, i) => sum + (i.premium * i.quantity), 0);
  const platinumPremiumsPaid = platinumItems.reduce((sum, i) => sum + (i.premium * i.quantity), 0);
  const palladiumPremiumsPaid = palladiumItems.reduce((sum, i) => sum + (i.premium * i.quantity), 0);
  const totalPremiumsPaid = silverPremiumsPaid + goldPremiumsPaid + platinumPremiumsPaid + palladiumPremiumsPaid;
  const totalPremiumsPct = totalCostBasis > 0 ? ((totalPremiumsPaid / totalCostBasis) * 100) : 0;

  const totalGainLoss = totalMeltValue - totalCostBasis;
  const totalGainLossPct = totalCostBasis > 0 ? ((totalGainLoss / totalCostBasis) * 100) : 0;

  const silverGainLoss = silverMeltValue - silverCostBasis;
  const silverGainLossPct = silverCostBasis > 0 ? ((silverGainLoss / silverCostBasis) * 100) : 0;
  const goldGainLoss = goldMeltValue - goldCostBasis;
  const goldGainLossPct = goldCostBasis > 0 ? ((goldGainLoss / goldCostBasis) * 100) : 0;
  const platinumGainLoss = platinumMeltValue - platinumCostBasis;
  const platinumGainLossPct = platinumCostBasis > 0 ? ((platinumGainLoss / platinumCostBasis) * 100) : 0;
  const palladiumGainLoss = palladiumMeltValue - palladiumCostBasis;
  const palladiumGainLossPct = palladiumCostBasis > 0 ? ((palladiumGainLoss / palladiumCostBasis) * 100) : 0;

  const goldSilverRatio = silverSpot > 0 ? (goldSpot / silverSpot) : 0;

  const avgSilverCostPerOz = totalSilverOzt > 0 ? (silverCostBasis / totalSilverOzt) : 0;
  const avgGoldCostPerOz = totalGoldOzt > 0 ? (goldCostBasis / totalGoldOzt) : 0;
  const avgPlatinumCostPerOz = totalPlatinumOzt > 0 ? (platinumCostBasis / totalPlatinumOzt) : 0;
  const avgPalladiumCostPerOz = totalPalladiumOzt > 0 ? (palladiumCostBasis / totalPalladiumOzt) : 0;

  // Daily change calculation — uses holdings owned BEFORE today × spot moves vs. yesterday's close.
  // Holdings purchased today should NOT affect Today's Change (user didn't own them at yesterday's close).
  // Source of truth: spotChange.{metal}.percent from /v1/prices, computed server-side as
  // "current spot vs. last trading day's close" (calculateChanges in price-fetcher.js). The
  // previous-close per metal is derived from current spot and percent: prev = current / (1 + pct/100).
  // This shares one source of truth with the Live Spot cards and Troy's narrative — replacing
  // the prior persisted-baseline approach that drifted across calendar days.
  const todayStr = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format

  // Filter to holdings that existed before today (purchased before today or no date = assume pre-existing)
  const preTodaySilverOzt = silverItems
    .filter(i => !i.datePurchased || i.datePurchased < todayStr)
    .reduce((sum, i) => sum + (i.ozt * i.quantity), 0);
  const preTodayGoldOzt = goldItems
    .filter(i => !i.datePurchased || i.datePurchased < todayStr)
    .reduce((sum, i) => sum + (i.ozt * i.quantity), 0);
  const preTodayPlatinumOzt = platinumItems
    .filter(i => !i.datePurchased || i.datePurchased < todayStr)
    .reduce((sum, i) => sum + (i.ozt * i.quantity), 0);
  const preTodayPalladiumOzt = palladiumItems
    .filter(i => !i.datePurchased || i.datePurchased < todayStr)
    .reduce((sum, i) => sum + (i.ozt * i.quantity), 0);

  // Per-metal yesterday-close, derived from current spot and the percent move.
  // When percent is 0 (no change data yet, or genuinely flat), prevClose collapses
  // to current spot and that metal contributes 0 to today's change.
  const silverPctChange = spotChange?.silver?.percent || 0;
  const goldPctChange = spotChange?.gold?.percent || 0;
  const platinumPctChange = spotChange?.platinum?.percent || 0;
  const palladiumPctChange = spotChange?.palladium?.percent || 0;

  const silverPrevClose = silverPctChange !== 0 ? silverSpot / (1 + silverPctChange / 100) : silverSpot;
  const goldPrevClose = goldPctChange !== 0 ? goldSpot / (1 + goldPctChange / 100) : goldSpot;
  const platinumPrevClose = platinumPctChange !== 0 ? platinumSpot / (1 + platinumPctChange / 100) : platinumSpot;
  const palladiumPrevClose = palladiumPctChange !== 0 ? palladiumSpot / (1 + palladiumPctChange / 100) : palladiumSpot;

  const yesterdayStackValue =
    (preTodaySilverOzt * silverPrevClose) +
    (preTodayGoldOzt * goldPrevClose) +
    (preTodayPlatinumOzt * platinumPrevClose) +
    (preTodayPalladiumOzt * palladiumPrevClose);

  const preTodayCurrentValue =
    (preTodaySilverOzt * silverSpot) +
    (preTodayGoldOzt * goldSpot) +
    (preTodayPlatinumOzt * platinumSpot) +
    (preTodayPalladiumOzt * palladiumSpot);

  const dailyChange = preTodayCurrentValue - yesterdayStackValue;
  const dailyChangePct = yesterdayStackValue > 0 ? ((dailyChange / yesterdayStackValue) * 100) : 0;

  // Speculation
  const specSilverNum = parseFloat(specSilverPrice) || silverSpot;
  const specGoldNum = parseFloat(specGoldPrice) || goldSpot;
  const specPlatinumNum = parseFloat(specPlatinumPrice) || platinumSpot;
  const specPalladiumNum = parseFloat(specPalladiumPrice) || palladiumSpot;
  const specTotalValue = (totalSilverOzt * specSilverNum) + (totalGoldOzt * specGoldNum) + (totalPlatinumOzt * specPlatinumNum) + (totalPalladiumOzt * specPalladiumNum);
  const specGainLoss = specTotalValue - totalCostBasis;
  const specGainLossPct = totalCostBasis > 0 ? ((specGainLoss / totalCostBasis) * 100) : 0;

  // Junk Silver
  const junkMultipliers = { '90': 0.715, '40': 0.295, '35': 0.0563 };
  const junkFaceNum = parseFloat(junkFaceValue) || 0;
  const junkOzt = junkType === '35' ? (junkFaceNum / 0.05) * junkMultipliers['35'] : junkFaceNum * junkMultipliers[junkType];
  const junkMeltValue = junkOzt * silverSpot;

  // Break-even
  const silverBreakeven = totalSilverOzt > 0 ? (silverCostBasis / totalSilverOzt) : 0;
  const goldBreakeven = totalGoldOzt > 0 ? (goldCostBasis / totalGoldOzt) : 0;
  const platinumBreakeven = totalPlatinumOzt > 0 ? (platinumCostBasis / totalPlatinumOzt) : 0;
  const palladiumBreakeven = totalPalladiumOzt > 0 ? (palladiumCostBasis / totalPalladiumOzt) : 0;

  // Milestones - use custom if set, otherwise use defaults
  const defaultSilverMilestones = [10, 50, 100, 250, 500, 1000];
  const defaultGoldMilestones = [1, 5, 10, 25, 50, 100];

  // If custom milestone is set, use it; otherwise find next default milestone
  const nextSilverMilestone = customSilverMilestone
    ? customSilverMilestone
    : (defaultSilverMilestones.find(m => totalSilverOzt < m) || 1000);

  const nextGoldMilestone = customGoldMilestone
    ? customGoldMilestone
    : (defaultGoldMilestones.find(m => totalGoldOzt < m) || 100);

  // ============================================
  // AUTO-CALCULATE PREMIUM
  // ============================================

  // The premium is worked out from the unit price, spot and weight in spotSave.js,
  // and a cleared spot gives back the premium that will save, so the card matches it
  useEffect(() => {
    setForm(prev => formAfterPriceChange(prev));
  }, [form.unitPrice, form.spotPrice, form.ozt]);

  // Today's value fits only the metal and weight it was taken for and no date but today's, so a change clears it
  useEffect(() => {
    setForm(prev => formAfterTodaysValueChange(prev, metalTab, localDateString()));
  }, [metalTab, form.ozt, form.datePurchased]);

  // ============================================
  // AUTHENTICATION & DATA
  // ============================================

  const authenticate = async () => {
    logLifecycleEvent('app:authenticate_start');
    let _authMethod = 'skipped';
    let _authOk = false;
    let _authError;
    try {
      // Minimum version check runs beside launch so a slow network never holds the
      // loading screen. An enforced update still covers the app when it answers.
      checkMinVersion({ fetchFn: fetch, platform: Platform.OS, appVersion }).then((update) => {
        if (update) {
          setForceUpdate(update);
          logLifecycleEvent('app:force_update_required');
        }
      });

      // Wrap all authentication in defensive try-catch
      let shouldAuthenticate = false;

      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();

        if (hasHardware && isEnrolled) {
          const result = await LocalAuthentication.authenticateAsync({
            promptMessage: 'Unlock TroyStack',
            fallbackLabel: 'Use Passcode',
          });
          shouldAuthenticate = result?.success === true;
          _authMethod = 'biometric';
        } else {
          // No biometric hardware or not enrolled - allow access
          shouldAuthenticate = true;
          _authMethod = 'skipped';
        }
      } catch (authError) {
        if (__DEV__) console.error('Biometric auth error (non-fatal):', authError?.message || authError);
        // If biometric fails, allow access anyway
        shouldAuthenticate = true;
        _authMethod = 'failed';
        _authError = authError?.message || String(authError);
      }

      _authOk = shouldAuthenticate;
      logLifecycleEvent('app:authenticate_end', _authError ? { ok: _authOk, method: _authMethod, error: _authError } : { ok: _authOk, method: _authMethod });

      // Only update state and load data if authentication succeeded or was skipped
      if (shouldAuthenticate) {
        setIsAuthenticated(true);
        // loadData's first step is an await on storage, so the state update
        // above lands without a timer in front of it.
        loadData().catch(err => {
          if (__DEV__) console.error('loadData failed (non-fatal):', err?.message || err);
          setIsLoading(false); // Still hide loading even if data fails
        });
      }
    } catch (e) {
      if (__DEV__) console.error('authenticate outer catch:', e?.message || e);
      logLifecycleEvent('app:authenticate_end', { ok: false, method: 'failed', error: e?.message || String(e) });
      setIsAuthenticated(true);
      setIsLoading(false);
    }
  };

  const loadData = async () => {
    logLifecycleEvent('app:load_data_start');
    const _loadDataStart = Date.now();
    let _silverCount = 0, _goldCount = 0, _platinumCount = 0, _palladiumCount = 0;
    try {
      // One-shot cleanup: remove deprecated midnightSnapshot baseline (May 2026).
      // Safe to run repeatedly; can be removed in a future build once all clients have launched at least once.
      AsyncStorage.removeItem('stack_midnight_snapshot').catch(() => {});

      const [silver, gold, platinum, palladium, silverS, goldS, platinumS, palladiumS, timestamp, hasSeenTutorial, storedTheme, storedChangeDisplayMode, storedLargeText, storedSilverMilestone, storedGoldMilestone, storedLastSilverReached, storedLastGoldReached, storedGuestMode, storedHideWidgetValues, storedAdvisorCount, storedAiConsent] = await Promise.all([
        AsyncStorage.getItem('stack_silver'),
        AsyncStorage.getItem('stack_gold'),
        AsyncStorage.getItem('stack_platinum'),
        AsyncStorage.getItem('stack_palladium'),
        AsyncStorage.getItem('stack_silver_spot'),
        AsyncStorage.getItem('stack_gold_spot'),
        AsyncStorage.getItem('stack_platinum_spot'),
        AsyncStorage.getItem('stack_palladium_spot'),
        AsyncStorage.getItem('stack_price_timestamp'),
        AsyncStorage.getItem(SEEN_FIRST_LAUNCH_KEY),
        AsyncStorage.getItem('stack_theme_preference'),
        AsyncStorage.getItem('stack_spot_change_display_mode'),
        AsyncStorage.getItem('stack_large_text'),
        AsyncStorage.getItem('stack_silver_milestone'),
        AsyncStorage.getItem('stack_gold_milestone'),
        AsyncStorage.getItem('stack_last_silver_milestone_reached'),
        AsyncStorage.getItem('stack_last_gold_milestone_reached'),
        AsyncStorage.getItem('stack_guest_mode'),
        AsyncStorage.getItem('stack_hide_widget_values'),
        AsyncStorage.getItem('stack_advisor_count'),
        AsyncStorage.getItem('ai_consent'),
      ]);

      // Safely parse JSON data with fallbacks
      if (silver) {
        try { const arr = JSON.parse(silver); setSilverItems(arr); if (Array.isArray(arr)) _silverCount = arr.length; } catch (e) { if (__DEV__) console.error('Failed to parse silver data'); }
      }
      if (gold) {
        try { const arr = JSON.parse(gold); setGoldItems(arr); if (Array.isArray(arr)) _goldCount = arr.length; } catch (e) { if (__DEV__) console.error('Failed to parse gold data'); }
      }
      if (platinum) {
        try { const arr = JSON.parse(platinum); setPlatinumItems(arr); if (Array.isArray(arr)) _platinumCount = arr.length; } catch (e) { if (__DEV__) console.error('Failed to parse platinum data'); }
      }
      if (palladium) {
        try { const arr = JSON.parse(palladium); setPalladiumItems(arr); if (Array.isArray(arr)) _palladiumCount = arr.length; } catch (e) { if (__DEV__) console.error('Failed to parse palladium data'); }
      }
      if (silverS) setSilverSpot(parseFloat(silverS) || 30);
      if (goldS) setGoldSpot(parseFloat(goldS) || 2600);
      if (platinumS) setPlatinumSpot(parseFloat(platinumS) || 2100);
      if (palladiumS) setPalladiumSpot(parseFloat(palladiumS) || 1740);
      setKnownSpotMetals(prev => ({ ...savedSpotsKnown({ silver: silverS, gold: goldS, platinum: platinumS, palladium: palladiumS }), ...prev }));
      if (timestamp) setPriceTimestamp(timestamp);
      if (storedTheme && ['system', 'light', 'dark'].includes(storedTheme)) {
        setThemePreference(storedTheme);
      }
      if (storedChangeDisplayMode && ['percent', 'amount'].includes(storedChangeDisplayMode)) {
        setSpotChangeDisplayMode(storedChangeDisplayMode);
      }
      if (storedLargeText === 'true') {
        setLargeText(true);
      }

      // Load custom milestones
      if (storedSilverMilestone) {
        const parsed = parseFloat(storedSilverMilestone);
        if (!isNaN(parsed) && parsed > 0) setCustomSilverMilestone(parsed);
      }
      if (storedGoldMilestone) {
        const parsed = parseFloat(storedGoldMilestone);
        if (!isNaN(parsed) && parsed > 0) setCustomGoldMilestone(parsed);
      }
      if (storedLastSilverReached) {
        setLastReachedSilverMilestone(parseFloat(storedLastSilverReached));
      }
      if (storedLastGoldReached) {
        setLastReachedGoldMilestone(parseFloat(storedLastGoldReached));
      }

      // A guest stays a guest across launches, with their holdings saved on this phone.
      // A first launch opens as a guest on the Dashboard, with no sign-in and no tutorial
      const hasStoredHoldings = _silverCount + _goldCount + _platinumCount + _palladiumCount > 0;
      const firstLaunch = !supabaseUser && isFirstLaunch(storedGuestMode, hasSeenTutorial, hasStoredHoldings);
      setGuestMode(guestModeAtLaunch(storedGuestMode, !!supabaseUser, firstLaunch));
      if (firstLaunch) {
        AsyncStorage.multiSet([[GUEST_MODE_KEY, 'true'], [SEEN_FIRST_LAUNCH_KEY, 'true']]).catch((error) => {
          if (__DEV__) console.error('Failed to save first launch:', error);
        });
      }

      // Load hide widget values preference
      if (storedHideWidgetValues === 'true') {
        setHideWidgetValues(true);
      }

      // Load AI consent — treat as given only if the value exists AND version >= 1.
      if (storedAiConsent) {
        try {
          const consent = JSON.parse(storedAiConsent);
          if (consent && typeof consent.version === 'number' && consent.version >= 1) {
            aiConsentGivenRef.current = true;
            setAiConsentGiven(true);
          }
        } catch (e) { if (__DEV__) console.error('Failed to parse ai_consent'); }
      }

      // Show tutorial if user hasn't seen it, never on a first launch
      if (!hasSeenTutorial && !firstLaunch) {
        setShowTutorial(true);
      }

      // Load advisor daily question count (reset if from a different day)
      if (storedAdvisorCount) {
        try {
          const parsed = JSON.parse(storedAdvisorCount);
          const today = new Date().toDateString();
          if (parsed.date === today) {
            setAdvisorQuestionsToday(parsed.count || 0);
          }
        } catch (e) { /* ignore */ }
      }

      // Mark data as loaded BEFORE fetching prices - this prevents the save useEffect from overwriting
      setDataLoaded(true);

      logLifecycleEvent('app:load_data_end', {
        silverCount: _silverCount,
        goldCount: _goldCount,
        platinumCount: _platinumCount,
        palladiumCount: _palladiumCount,
        durationMs: Date.now() - _loadDataStart,
      });

      // Live prices start now. fetchSpotPrices is async and its first step is
      // the network call, so nothing here waits on it. It still starts after
      // the cached prices above are set, so a cached price never lands over a
      // live one.
      {
        logLifecycleEvent('app:initial_spot_fetch_start');
        const _spotStart = Date.now();
        // fetchSpotPrices resolves with its own outcome, so a launch fetch a
        // newer one overtook logs as stale rather than as a failure.
        fetchSpotPrices().then((outcome) => {
          logLifecycleEvent('app:initial_spot_fetch_end', {
            ok: outcome === 'applied',
            outcome,
            durationMs: Date.now() - _spotStart,
            priceSource: priceSourceRef.current,
          });
        }).catch(err => {
          // Defense in depth: unreachable in practice since fetchSpotPrices
          // catches its own errors, but kept in case that ever changes.
          logLifecycleEvent('app:initial_spot_fetch_end', { ok: false, durationMs: Date.now() - _spotStart, error: err?.message || String(err) });
          if (__DEV__ && err?.name !== 'AbortError') console.error('fetchSpotPrices failed:', err?.message);
        });
      }
    } catch (error) {
      if (__DEV__) console.error('Error loading data:', error?.message || error);
      logLifecycleEvent('app:load_data_end', {
        ok: false,
        silverCount: _silverCount,
        goldCount: _goldCount,
        platinumCount: _platinumCount,
        palladiumCount: _palladiumCount,
        durationMs: Date.now() - _loadDataStart,
        error: error?.message || String(error),
      });
      // Still mark as loaded on error to prevent infinite loop, but data won't be overwritten
      setDataLoaded(true);
    } finally {
      setIsLoading(false);
    }
  };

  const saveData = async (key, data) => {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      if (__DEV__) console.error('Error saving data:', error);
    }
  };

  // Save custom milestone goals
  const saveMilestones = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const silverVal = parseFloat(tempSilverMilestone);
      const goldVal = parseFloat(tempGoldMilestone);

      // Validate inputs
      if (tempSilverMilestone && (isNaN(silverVal) || silverVal <= 0)) {
        Alert.alert('Invalid Input', 'Please enter a valid silver milestone (positive number)');
        return;
      }
      if (tempGoldMilestone && (isNaN(goldVal) || goldVal <= 0)) {
        Alert.alert('Invalid Input', 'Please enter a valid gold milestone (positive number)');
        return;
      }

      // Save silver milestone
      if (tempSilverMilestone && silverVal > 0) {
        setCustomSilverMilestone(silverVal);
        await AsyncStorage.setItem('stack_silver_milestone', silverVal.toString());
        // Reset "reached" tracking if new goal is higher than current stack
        if (silverVal > totalSilverOzt) {
          setLastReachedSilverMilestone(null);
          await AsyncStorage.removeItem('stack_last_silver_milestone_reached');
        }
      } else {
        setCustomSilverMilestone(null);
        await AsyncStorage.removeItem('stack_silver_milestone');
      }

      // Save gold milestone
      if (tempGoldMilestone && goldVal > 0) {
        setCustomGoldMilestone(goldVal);
        await AsyncStorage.setItem('stack_gold_milestone', goldVal.toString());
        if (goldVal > totalGoldOzt) {
          setLastReachedGoldMilestone(null);
          await AsyncStorage.removeItem('stack_last_gold_milestone_reached');
        }
      } else {
        setCustomGoldMilestone(null);
        await AsyncStorage.removeItem('stack_gold_milestone');
      }

      setShowMilestoneModal(false);
    } catch (error) {
      if (__DEV__) console.error('Error saving milestones:', error);
      Alert.alert('Error', 'Failed to save milestones. Please try again.');
    }
  };

  // ============================================
  // ICLOUD SYNC FUNCTIONS
  // ============================================

  // Check if iCloud is available
  const checkiCloudAvailability = async () => {
    if (Platform.OS !== 'ios') {
      setICloudAvailable(false);
      return false;
    }
    try {
      const available = await CloudStorage.isCloudAvailable();
      setICloudAvailable(available);
      return available;
    } catch (error) {
      if (__DEV__) console.log('iCloud availability check failed:', error?.message);
      setICloudAvailable(false);
      return false;
    }
  };

  // Load iCloud sync preference
  const loadiCloudSyncPreference = async () => {
    try {
      const enabled = await AsyncStorage.getItem('stack_icloud_sync_enabled');
      const lastSync = await AsyncStorage.getItem('stack_last_sync_time');
      if (enabled === 'true') setICloudSyncEnabled(true);
      if (lastSync) setLastSyncTime(lastSync);
    } catch (error) {
      if (__DEV__) console.error('Failed to load iCloud preference:', error);
    }
  };

  // Check if user has Gold access (Gold, Silver grandfathered, or Lifetime)
  const hasGoldAccess = hasGold || hasLifetimeAccess;

  // hasPaidAccess is now identical to hasGoldAccess (Silver grandfathered to Gold)
  const hasPaidAccess = hasGoldAccess;

  // Troy daily question limits
  const TROY_FREE_LIMIT = TROY_FREE_DAILY_QUESTIONS;

  // Save holdings to iCloud
  const syncToCloud = async (silver = silverItems, gold = goldItems, platinum = platinumItems, palladium = palladiumItems) => {
    if (!hasGoldAccess || !iCloudSyncEnabled || !iCloudAvailable || Platform.OS !== 'ios') return;

    try {
      setICloudSyncing(true);
      const cloudData = {
        silverItems: silver,
        goldItems: gold,
        platinumItems: platinum,
        palladiumItems: palladium,
        lastModified: new Date().toISOString(),
        version: '1.1',
      };

      await CloudStorage.writeFile(
        ICLOUD_HOLDINGS_KEY,
        JSON.stringify(cloudData),
        CloudStorageScope.Documents
      );

      const syncTime = new Date().toISOString();
      setLastSyncTime(syncTime);
      await AsyncStorage.setItem('stack_last_sync_time', syncTime);
      if (__DEV__) console.log('Synced to iCloud successfully');
    } catch (error) {
      if (__DEV__) console.error('iCloud sync failed:', error?.message);
    } finally {
      setICloudSyncing(false);
    }
  };

  // Load holdings from iCloud
  const syncFromCloud = async () => {
    if (!iCloudAvailable || Platform.OS !== 'ios') return null;

    try {
      setICloudSyncing(true);
      const exists = await CloudStorage.exists(ICLOUD_HOLDINGS_KEY, CloudStorageScope.Documents);
      if (!exists) {
        if (__DEV__) console.log('No iCloud data found');
        return null;
      }

      const content = await CloudStorage.readFile(ICLOUD_HOLDINGS_KEY, CloudStorageScope.Documents);
      const cloudData = JSON.parse(content);

      return cloudData;
    } catch (error) {
      if (__DEV__) console.error('Failed to read from iCloud:', error?.message);
      return null;
    } finally {
      setICloudSyncing(false);
    }
  };

  // Toggle iCloud sync
  const toggleiCloudSync = async (enabled) => {
    if (enabled && !iCloudAvailable) {
      Alert.alert('iCloud Unavailable', 'Please sign in to iCloud in your device settings to enable sync.');
      return;
    }

    setICloudSyncEnabled(enabled);
    await AsyncStorage.setItem('stack_icloud_sync_enabled', enabled ? 'true' : 'false');

    if (enabled) {
      // Check for existing cloud data
      const cloudData = await syncFromCloud();
      if (cloudData && cloudData.lastModified) {
        const localTimestamp = await AsyncStorage.getItem('stack_last_modified');
        const cloudTime = new Date(cloudData.lastModified).getTime();
        const localTime = localTimestamp ? new Date(localTimestamp).getTime() : 0;

        if (cloudTime > localTime && (cloudData.silverItems?.length > 0 || cloudData.goldItems?.length > 0 || cloudData.platinumItems?.length > 0 || cloudData.palladiumItems?.length > 0)) {
          // Cloud data is newer - ask user or auto-apply
          Alert.alert(
            'iCloud Data Found',
            supabaseUser
              ? "Found newer data in iCloud. Would you like to use it? Its holdings are added to your account, except any you've deleted from it. Holdings already in your account stay."
              : 'Found newer data in iCloud. Would you like to use it?',
            [
              { text: 'Keep Local', style: 'cancel', onPress: () => syncToCloud() },
              {
                text: 'Use iCloud',
                onPress: () => {
                  // A restored holding can reuse a marked local id, and a mark left on
                  // it would send the backup's copy over the row the mark named
                  retryMarksRef.current.clear();
                  editMarksRef.current.clear();
                  rowLookupMarksRef.current.clear();
                  knownRowsRef.current.clear();
                  bumpStackGen();
                  if (cloudData.silverItems) setSilverItems(asRestoredBy(cloudData.silverItems, supabaseUser?.id || null));
                  if (cloudData.goldItems) setGoldItems(asRestoredBy(cloudData.goldItems, supabaseUser?.id || null));
                  if (cloudData.platinumItems) setPlatinumItems(asRestoredBy(cloudData.platinumItems, supabaseUser?.id || null));
                  if (cloudData.palladiumItems) setPalladiumItems(asRestoredBy(cloudData.palladiumItems, supabaseUser?.id || null));
                  setFirstHoldingAdded(false); // a restored stack isn't one the person just started
                  restoreCountRef.current += 1;
                  if (supabaseUser) {
                    // Send it up to the account now, even after a failed sync
                    setSyncError(null);
                    setHasSyncedOnce(false);
                  }
                  setLastSyncTime(cloudData.lastModified);
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                }
              },
            ]
          );
        } else {
          // Local is newer or same - sync to cloud
          await syncToCloud();
        }
      } else {
        // No cloud data - sync local to cloud
        await syncToCloud();
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  // Manual sync trigger
  const triggerManualSync = async () => {
    if (!iCloudAvailable) {
      Alert.alert('iCloud Unavailable', 'Please sign in to iCloud in your device settings.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await syncToCloud();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Synced', 'Your holdings have been synced to iCloud.');
  };

  // Update local timestamp when data changes
  const updateLocalTimestamp = async () => {
    await AsyncStorage.setItem('stack_last_modified', new Date().toISOString());
  };

  // Initialize iCloud on app start
  useEffect(() => {
    if (Platform.OS === 'ios') {
      checkiCloudAvailability();
      loadiCloudSyncPreference();
    }
  }, []);

  // Sync to cloud when holdings change (debounced) - Gold/Lifetime only
  useEffect(() => {
    if (!isAuthenticated || !dataLoaded || !iCloudSyncEnabled || !hasGoldAccess) return;

    updateLocalTimestamp();
    const timeout = setTimeout(() => {
      syncToCloud();
    }, 2000); // Debounce 2 seconds

    return () => clearTimeout(timeout);
  }, [silverItems, goldItems, platinumItems, palladiumItems, iCloudSyncEnabled, isAuthenticated, dataLoaded, hasGoldAccess]);

  useEffect(() => {
    // Only save after initial data has been loaded to prevent overwriting with empty arrays
    // A guest's holdings save on this phone too
    if (canSaveHoldings({ isAuthenticated, dataLoaded })) saveData('stack_silver', silverItems);
  }, [silverItems, isAuthenticated, dataLoaded]);

  useEffect(() => {
    // Only save after initial data has been loaded to prevent overwriting with empty arrays
    if (canSaveHoldings({ isAuthenticated, dataLoaded })) saveData('stack_gold', goldItems);
  }, [goldItems, isAuthenticated, dataLoaded]);

  useEffect(() => {
    if (canSaveHoldings({ isAuthenticated, dataLoaded })) saveData('stack_platinum', platinumItems);
  }, [platinumItems, isAuthenticated, dataLoaded]);

  useEffect(() => {
    if (canSaveHoldings({ isAuthenticated, dataLoaded })) saveData('stack_palladium', palladiumItems);
  }, [palladiumItems, isAuthenticated, dataLoaded]);

  // Manual sync function - can be called on pull-to-refresh or button press
  const syncHoldingsWithSupabase = async (force = false) => {
    // Only sync if user is signed in and data is loaded
    if (!supabaseUser || !dataLoaded) {
      if (__DEV__) console.log('Sync skipped: user not signed in or data not loaded');
      return false;
    }

    // Skip if already syncing. The ref, since two calls in one frame both
    // read the state as false.
    if (isSyncingRef.current) {
      if (__DEV__) console.log('Sync skipped: already syncing');
      return false;
    }

    // Skip if already synced (unless forced)
    if (hasSyncedOnce && !force) {
      if (__DEV__) console.log('Sync skipped: already synced this session (use force=true to override)');
      return false;
    }

    // The account this sync reads, kept for the snapshot gate
    const syncUserId = supabaseUser.id;
    // The ref closes the add, edit and delete gates now rather than at the
    // next render, so a tap in the frame between can't slip past the sync
    isSyncingRef.current = true;
    setIsSyncing(true);
    setSyncError(null);
    // Each sync's outcome is kept by its number, so a pull judges the sync it
    // waited on and not one that started or failed around it
    const seq = ++holdingsSyncSeqRef.current;
    let failed = false;
    // Edits it resent that still didn't reach the account
    let unsent = 0;
    let ended;
    syncEndRef.current = new Promise((resolve) => { ended = resolve; });
    const restoresAtStart = restoreCountRef.current;
    // A sign out, account change or wipe since this sync began makes the rest
    // of it moot, and checked after each wait it writes nothing more
    const accountGen = accountGenRef.current;
    const accountChanged = () => accountGenRef.current !== accountGen;

    try {
      // A write that started before the gates closed may not have landed, and
      // the cloud's copy fetched without it would drop it at the swap. A write
      // that hangs ends this sync instead of holding the gates shut. The first
      // sync of a session takes the spaced out retry, which waits for it again,
      // and a pull to refresh after that is tried again by the next pull, as
      // any failed pull is. Only this account's writes, since the cloud copy
      // it fetches holds no other account's rows. A sign out or account change
      // ends the wait at once, so this sync's gates don't hold the next
      // account's first sync behind a hung write.
      const writesLanded = await holdingWrites.settled(HOLDING_WRITES_WAIT_MS, supabaseUser.id, accountChanged);
      if (accountChanged()) return false;
      if (!writesLanded) {
        if (restoreCountRef.current === restoresAtStart) {
          failed = true;
          setSyncError('A change is still saving to the cloud');
        }
        return false;
      }
      // Check if this user has ever synced before (for first-time migration)
      const syncKey = `stack_synced_${supabaseUser.id}`;
      const [hasEverSynced, recordedOwner, storageKeys] = await Promise.all([
        AsyncStorage.getItem(syncKey),
        AsyncStorage.getItem(HOLDINGS_OWNER_KEY),
        // A failed listing fails the sync, since without the keys an older
        // build's stack would read as unowned and could go up to this account
        AsyncStorage.getAllKeys(),
      ]);
      // An older build left no owner, only stack_synced_<id> keys, so those
      // name the owner until one is recorded
      if (accountChanged()) return false;
      const stackOwner = stackOwnerOf(recordedOwner, storageKeys, supabaseUser.id);
      // On the first sync the phone's stack goes up whole if it's a guest's,
      // from before accounts, or this account's own. Of another account's
      // stack, and on any later sync, only what was added as a guest goes up.
      const isFirstSync = !hasEverSynced;
      const toSync = (items) => localHoldingsToSync(items, stackOwner, supabaseUser.id, isFirstSync);
      // Read after the waits, so a delete whose cloud write held the sync is
      // gone from it. Adds, edits and deletes have waited since the sync began.
      // A restore doesn't wait, and restoreCountRef covers it below.
      const [localSilver, localGold, localPlatinum, localPalladium] = committedStackRef.current
        .map((items) => withRetryMarks(items, retryMarksRef.current, supabaseUser.id))
        .map((items) => withRowLookups(items, rowLookupMarksRef.current, supabaseUser.id))
        .map((items) => withEditMarks(items, editMarksRef.current, supabaseUser.id));
      const toSyncLists = [localSilver, localGold, localPlatinum, localPalladium].map(toSync);
      // An unowned stack is this account's from here, before anything that can
      // fail, so a failed sync can't leave it for the next account to take.
      // Its guest marks come off too, or they'd let the next account take it,
      // and both are stored in one write so a kill between them can't split
      // them. On a later sync the marks stay until the cloud's copy replaces
      // them, so a failed upload is tried again.
      const claimWrites = stackOwner ? [] : [[HOLDINGS_OWNER_KEY, supabaseUser.id]];
      const claimsStack = isFirstSync && mayUploadLocalStack(stackOwner, supabaseUser.id);
      if (claimsStack) {
        [['stack_silver', localSilver], ['stack_gold', localGold], ['stack_platinum', localPlatinum], ['stack_palladium', localPalladium]]
          .forEach(([key, items]) => {
            const cleaned = withoutGuestMark(items);
            if (cleaned !== items) claimWrites.push([key, JSON.stringify(cleaned)]);
          });
      }
      if (claimWrites.length) await AsyncStorage.multiSet(claimWrites);
      // The marks come off in state even if the account changed meanwhile,
      // since storage already has them off and a marked copy left in state
      // could go up to the next account. Only the holdings the claim read lose
      // them, so one a guest added after a sign out keeps its mark.
      if (claimsStack) {
        const claimed = new Set([localSilver, localGold, localPlatinum, localPalladium].flat());
        const unmark = (items) => withoutGuestMarkOn(items, claimed);
        bumpStackGen(true);
        setSilverItems(unmark);
        setGoldItems(unmark);
        setPlatinumItems(unmark);
        setPalladiumItems(unmark);
      }
      if (accountChanged()) return false;

      if (__DEV__) console.log(`Starting Supabase holdings sync... (firstSync: ${isFirstSync})`);

      // An edit whose cloud update failed goes up before the cloud's copy is
      // fetched, or that copy would undo it at the swap. One that fails again
      // is put back over its row below, still marked.
      // Each resend is a tracked write, so the next sync waits for one still
      // in flight, and the sync waits for them only so long, one limit for
      // all of them: past it, or on an account change, it lets go and the
      // edits left stay marked for the next sync.
      const unsentEdits = [];
      const resendsBy = Date.now() + HOLDING_WRITES_WAIT_MS;
      let resendsLate = false;
      // A resend of a row is held where an edit of that row looks for it, so
      // the edit waits for the resend rather than land under it
      const trackRowResend = (rowId, run) => {
        const resend = trackHoldingWrite(run);
        rowResendsRef.current.set(rowId, resend);
        const forget = () => { if (rowResendsRef.current.get(rowId) === resend) rowResendsRef.current.delete(rowId); };
        resend.then(forget, forget);
        return resend;
      };
      for (const edit of pendingEdits([localSilver, localGold, localPlatinum, localPalladium], supabaseUser.id)) {
        if (resendsLate || Date.now() >= resendsBy) {
          unsentEdits.push(edit);
          continue;
        }
        const rowId = edit.item.supabase_id;
        const resend = trackRowResend(rowId, () => updateHolding(supabaseUser.id, rowId, edit.item, edit.metal));
        const sent = await settleWithin(resend, resendsBy - Date.now(), accountChanged);
        if (accountChanged()) return false;
        if (sent.late) resendsLate = true;
        if (!sent.value || sent.value.error) unsentEdits.push(edit);
      }
      unsent = unsentEdits.length;

      // A delete whose cloud write failed goes up before the cloud's copy is
      // fetched too, or that copy would bring the holding back. One with no
      // row is found by local id, now that the writes before it have landed.
      // A restore since doesn't undo it, as it doesn't an online delete: the
      // upload skips a restored copy of a deleted row. Each send is a tracked
      // write under the same limit as the resends, and one that fails or is
      // let go of stays queued.
      const queuedDeletes = await pendingDeletes.read();
      if (accountChanged()) return false;
      const toDelete = deletesFor(queuedDeletes, supabaseUser.id);
      // Each is marked on its way, as a delete from the list is, so a sign out
      // counts it once among the writes on their way and not again as queued
      // One that finds no row is noted, since its holding may still be in the
      // stack on disk. Only a lookup the sync still waits on marks it, since
      // the sync holds the delete gate shut only that long: one it let go of
      // could land past the sync's end and hide a later delete of the same
      // holding from the Sign Out count. Its delete stays queued as unsent,
      // so it's only asked about once more and the next sync finds no row again.
      const rowless = [];
      let deletesLetGo = false;
      let unsentDeletes;
      try {
        unsentDeletes = await sendAllWithin(toDelete, (entry) => trackHoldingWrite(async () => {
          const sending = deletesSendingRef.current;
          sending.add(entry);
          try {
            const row = entry.rowId ? { id: entry.rowId } : await findHoldingByLocalId(supabaseUser.id, entry.localId, entry.metal);
            if (!row) {
              rowless.push(entry);
              // A sign out since cleared the queue it came from
              if (!accountChanged() && !deletesLetGo) deletesRowlessRef.current.add(entry);
              return { error: null };
            }
            return await deleteHoldingFromSupabase(supabaseUser.id, row.id);
          } finally {
            sending.delete(entry);
          }
        }), resendsBy, accountChanged);
      } finally {
        // Let go of every lookup still running however the sends end, so
        // none marks once the sync stops waiting on it
        deletesLetGo = true;
      }
      if (accountChanged()) return false;
      const doneDeletes = toDelete.filter((entry) => !unsentDeletes.includes(entry));
      // A delete that found no row stays queued until the cloud's copy has
      // replaced the stack in storage, or a sync that fails before that would
      // leave the holding on disk with nothing holding it back from the next
      // upload
      const rowlessDone = doneDeletes.filter((entry) => rowless.includes(entry));
      const dropNow = doneDeletes.filter((entry) => !rowlessDone.includes(entry));
      // The queue as it stands after, whose deletes the cloud's copy is kept
      // clear of below
      const stillQueued = dropNow.length
        ? await pendingDeletes.update((queue) => withoutDeletes(queue, dropNow))
        : queuedDeletes;
      if (accountChanged()) return false;
      unsent += unsentDeletes.length;
      // A holding whose delete was queued never goes up, even once the delete
      // is done, or a kill between the delete and the stack's save would bring
      // it back: its delete finds no row, leaves the queue and the upload
      // makes one
      const toUpload = withoutQueuedDeletes(toSyncLists, queuedDeletes, supabaseUser.id);
      const uploadLocal = isFirstSync || toUpload.some((items) => items.length > 0);

      // fullSync uploads toUpload when uploadLocal is set, then fetches the
      // account's holdings from Supabase (source of truth)
      // The upload is a tracked write, so the next sync waits for one still
      // running, and this sync waits for it only so long or until the account
      // changes. Past that it fails as a hung write does, keeping the stack on
      // the phone and its marks, and the insert keeps running.
      // A sync that uploads nothing writes nothing, so it isn't tracked, and a
      // sign out during it doesn't count it as a change on its way.
      const runSync = () => fullSync(
        supabaseUser.id,
        toUpload[0],
        toUpload[1],
        uploadLocal,
        toUpload[2],
        toUpload[3],
        // An edit fullSync sends over a row found by local id is a resend
        // too, under the same limit
        { track: trackRowResend, by: resendsBy, stopped: accountChanged }
      );
      const syncRun = uploadLocal ? trackHoldingWrite(runSync) : runSync();
      const synced = await settleWithin(syncRun, SYNC_UPLOAD_WAIT_MS, accountChanged);
      if (accountChanged()) return false;
      if (synced.error) throw synced.error;
      if (!synced.value) {
        if (restoreCountRef.current === restoresAtStart) {
          failed = true;
          setSyncError('A change is still saving to the cloud');
        }
        return false;
      }
      const { silverItems: cloudSilver, goldItems: cloudGold, platinumItems: cloudPlatinum, palladiumItems: cloudPalladium, syncedToCloud, refusedCount, refusedNames, unsentRowEdits, error } = synced.value;
      // A row edit fullSync couldn't send is put back marked and counts as
      // unsent, like a resend above, not as a refusal
      if (!error) unsent += unsentRowEdits || 0;
      const [remoteSilver, remoteGold, remotePlatinum, remotePalladium] = error
        ? [cloudSilver, cloudGold, cloudPlatinum, cloudPalladium]
        : withPendingEdits(withoutQueuedDeletes([cloudSilver, cloudGold, cloudPlatinum, cloudPalladium], stillQueued, supabaseUser.id), unsentEdits);
      if (error) {
        if (__DEV__) console.error('Supabase sync error:', error);
        // A restore that landed while this sync ran is sent up by the next
        // auto sync, so its failure doesn't hold that one back
        if (restoreCountRef.current === restoresAtStart) {
          failed = true;
          setSyncError(error.message);
        }
        return false;
      } else {
        // A holding the database refused is on this phone only. If a restore
        // landed meanwhile the stack isn't replaced, so on a first sync the
        // refused holding would stay unmarked and the next sync, no longer a
        // first, would never send it. Leave this sync unmarked and the auto
        // sync tries again as a first sync.
        const restoreLanded = () => restoreCountRef.current !== restoresAtStart;
        // Edits put back are written with the stack below, which would land over
        // the restore in storage, so they wait too. The restore dropped their marks.
        // So are row edits fullSync couldn't send, put back marked the same way
        const putBack = refusedCount + (unsentRowEdits || 0) + unsentEdits.length;
        // A delete that found no row comes off the queue only once the stack
        // without its holding is stored, so that stack goes in the same write,
        // and waits for a restore the same way
        const holdsDeletes = rowlessDone.length > 0;
        if ((putBack > 0 || holdsDeletes) && restoreLanded()) return false;
        // Mark that this user has synced at least once, and that the stack on
        // this phone is now theirs. With refused holdings the stack carrying
        // their retry marks goes in the same write, so a kill before the save
        // effects run can't leave the phone marked synced over an unmarked one.
        const stackWrites = putBack > 0 || holdsDeletes
          ? [['stack_silver', remoteSilver], ['stack_gold', remoteGold], ['stack_platinum', remotePlatinum], ['stack_palladium', remotePalladium]]
            .map(([key, items]) => [key, JSON.stringify(items)])
          : [];
        await AsyncStorage.multiSet([...stackWrites, [syncKey, 'true'], [HOLDINGS_OWNER_KEY, supabaseUser.id]]);
        if (accountChanged()) return false;
        // Other accounts' synced keys named the owner only until one was
        // recorded, and the stack they named is gone from the phone now
        const staleSynced = syncedKeys(storageKeys, supabaseUser.id);
        if (staleSynced.length) await AsyncStorage.multiRemove(staleSynced).catch(() => {});
        if (accountChanged()) return false;

        // A restore that landed while this sync ran isn't in what it sent up,
        // so the cloud's copy would drop it. Leave the stack as it is and
        // hasSyncedOnce false, and the auto sync sends it up next. With refused
        // holdings the synced key comes back off, so that sync is a first one.
        if (restoreLanded()) {
          if (putBack > 0) await AsyncStorage.removeItem(syncKey).catch(() => {});
          return false;
        }

        // Replace local state with Supabase data (Supabase is source of truth).
        // Of a stack that's this account's or unowned it's the same holdings
        // back, so an open edit may land on them. Another account's isn't.
        bumpStackGen(mayUploadLocalStack(stackOwner, supabaseUser.id));
        setSilverItems(remoteSilver);
        setGoldItems(remoteGold);
        setPlatinumItems(remotePlatinum);
        setPalladiumItems(remotePalladium);
        // What the retry marks named went up with this sync, or came back
        // refused and marked again
        retryMarksRef.current.clear();
        editMarksRef.current.clear();
        rowLookupMarksRef.current.clear();
        // A delete that found no row comes off the queue only now, past the
        // restore check and with the cloud's copy in state, so a restored
        // copy of its holding stays deleted as the restore promises. One that
        // can't come off yet finds no row again at the next sync.
        // A restore that lands while the update waits its turn keeps them
        if (holdsDeletes) {
          await pendingDeletes.update((queue) => (restoreLanded() ? queue : withoutDeletes(queue, rowlessDone))).catch(() => {});
          if (accountChanged()) return false;
          // The restore wants its own sync, so this one doesn't mark the
          // session synced over it
          if (restoreLanded()) return false;
        }

        // A holding the database refused stays on this phone only, so say so
        // while there's still a chance to fix it before a sign out clears it
        if (refusedCount > 0) {
          const { title, message } = refusedHoldingsAlert(refusedNames);
          Alert.alert(title, message);
        }

        if (__DEV__) {
          if (__DEV__) console.log(`Supabase sync complete: ${syncedToCloud} items migrated, ${remoteSilver.length} silver, ${remoteGold.length} gold, ${remotePlatinum.length} platinum, ${remotePalladium.length} palladium from cloud`);
        }
      }

      setSyncedUserId(syncUserId);
      setHasSyncedOnce(true);
      return true;
    } catch (err) {
      if (__DEV__) console.error('Supabase sync failed:', err);
      if (!accountChanged() && restoreCountRef.current === restoresAtStart) {
        failed = true;
        setSyncError(err.message || 'Sync failed');
      }
      return false;
    } finally {
      recordSyncOutcome(syncOutcomesRef.current, seq, { failed, unsent });
      ended();
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  };

  // A change away from a signed-in account stops that account's sync. As a
  // layout effect it runs inside the commit that shows the new account, so
  // the old account's sync can't land a write between that commit and the
  // bump, and it runs before the auto sync, so a switch straight to another
  // account doesn't stop the new account's sync. Only a sync for an account
  // that was signed in can be running, so a sign in from no account leaves
  // the count alone.
  useLayoutEffect(() => {
    if (lastAccountIdRef.current) {
      accountGenRef.current += 1;
      accountChangedGenRef.current += 1;
    }
    const nextId = supabaseUser?.id || null;
    // Alerts on the screen from another account, left by a session that
    // expired without a sign out, go before this account can save them as its
    // own. The next load or sync reads this account's.
    if (nextId && alertsOwnerRef.current && alertsOwnerRef.current !== nextId) {
      priceAlertsRef.current = [];
      setPriceAlerts([]);
      alertsLoadedRef.current = false;
      alertsSurfacedRef.current = [];
      alertsUnsavedRef.current = [];
      alertsOwnerRef.current = null;
      // A load still out read the list that just went, so it stands down.
      alertsSyncGenRef.current += 1;
    }
    lastAccountIdRef.current = nextId;
    if (nextId) claimStoredAlerts(nextId);
  }, [supabaseUser?.id]);

  // Supabase Holdings Sync - sync on app load when user is already signed in
  useEffect(() => {
    // Only run auto-sync if:
    // 1. User is signed in with Supabase
    // 2. Data has been loaded from local storage
    // 3. Haven't synced yet this session
    // 4. The last try didn't fail. Pull to refresh and the spaced out retry
    //    below try again, so a failure doesn't retry in a loop each time
    //    isSyncing turns back to false.
    if (supabaseUser && dataLoaded && !hasSyncedOnce && !isSyncing && !syncError) {
      if (__DEV__) console.log('Auto-sync triggered: user signed in, data loaded');
      // A sync cut by a sign out or account change leaves the loading screen
      // alone, since it may belong to the next account's sign in. That
      // account's own sync takes it down.
      const accountGen = accountGenRef.current;
      syncHoldingsWithSupabase().finally(() => {
        if (accountGenRef.current === accountGen) setNeedsPostSignInSync(false);
      });
    }
  }, [supabaseUser, dataLoaded, hasSyncedOnce, isSyncing, syncError]);

  // Any sign in ends guest mode, not only one through AuthScreen. An email
  // sign up confirmed by its link, a password reset and a session restored at
  // launch never reach handleAuthSuccess, and a guest flag left behind would
  // open this account's stack as a guest's once its session ends. Waits for
  // the stored data, so it lands after a launch that wrote the flag before
  // the session had loaded.
  useEffect(() => {
    if (!supabaseUser?.id || !dataLoaded) return;
    setGuestMode(false);
    AsyncStorage.removeItem(GUEST_MODE_KEY).catch((error) => {
      if (__DEV__) console.error('Failed to remove guest mode:', error);
    });
  }, [supabaseUser?.id, dataLoaded]);

  // The loading screen after sign in waits for this sign-in's sync. A sync
  // that finished or failed before the screen came up won't run again, so
  // that screen comes down as soon as nothing is syncing.
  useEffect(() => {
    if (needsPostSignInSync && !isSyncing && (hasSyncedOnce || syncError)) setNeedsPostSignInSync(false);
  }, [needsPostSignInSync, isSyncing, hasSyncedOnce, syncError]);

  // Reset sync flag when the account changes, a sign out included. A session
  // that ends under the loading screen takes it down too, since the sync it
  // waited on was cut and won't. Only an end does: a sign in can put the
  // screen up a moment before its account arrives.
  useEffect(() => {
    setHasSyncedOnce(false);
    setSyncError(null);
    if (!supabaseUser?.id) setNeedsPostSignInSync(false);
  }, [supabaseUser?.id]);

  // Milestone Reached Detection
  useEffect(() => {
    const checkMilestoneReached = async () => {
      // Check silver milestone
      if (customSilverMilestone && totalSilverOzt >= customSilverMilestone) {
        if (lastReachedSilverMilestone !== customSilverMilestone) {
          // Milestone reached! Show congratulations alert
          setLastReachedSilverMilestone(customSilverMilestone);
          await AsyncStorage.setItem('stack_last_silver_milestone_reached', customSilverMilestone.toString());

          // Suggest next milestone (1.5x rounded up)
          const suggestedNext = Math.ceil(customSilverMilestone * 1.5 / 10) * 10;

          Alert.alert(
            'Silver Goal Reached!',
            `Congratulations! You've reached your silver goal of ${customSilverMilestone} oz!`,
            [
              { text: 'Keep Current Goal', style: 'cancel' },
              {
                text: 'Set New Goal',
                onPress: () => {
                  setTempSilverMilestone(suggestedNext.toString());
                  setTempGoldMilestone(customGoldMilestone?.toString() || '');
                  setShowMilestoneModal(true);
                }
              },
            ]
          );
        }
      }

      // Check gold milestone
      if (customGoldMilestone && totalGoldOzt >= customGoldMilestone) {
        if (lastReachedGoldMilestone !== customGoldMilestone) {
          setLastReachedGoldMilestone(customGoldMilestone);
          await AsyncStorage.setItem('stack_last_gold_milestone_reached', customGoldMilestone.toString());

          const suggestedNext = Math.ceil(customGoldMilestone * 1.5);

          Alert.alert(
            'Gold Goal Reached!',
            `Congratulations! You've reached your gold goal of ${customGoldMilestone} oz!`,
            [
              { text: 'Keep Current Goal', style: 'cancel' },
              {
                text: 'Set New Goal',
                onPress: () => {
                  setTempGoldMilestone(suggestedNext.toString());
                  setTempSilverMilestone(customSilverMilestone?.toString() || '');
                  setShowMilestoneModal(true);
                }
              },
            ]
          );
        }
      }
    };

    if (dataLoaded) {
      checkMilestoneReached();
    }
  }, [totalSilverOzt, totalGoldOzt, customSilverMilestone, customGoldMilestone, dataLoaded]);

  useEffect(() => { authenticate(); }, []);

  useEffect(() => {
    // Set audio mode at mount via expo-audio (session properties for the
    // expo-av subsystem: silent-mode playback, background audio, no ducking).
    //
    // allowsRecording is now `true` (was `false`). With Troy-voice playback
    // moved to react-native-track-player (which owns the iOS AVAudioSession
    // category as playAndRecord — see initTrackPlayer), a `false` here set a
    // playback-ONLY category at launch that would fight RNTP's playAndRecord.
    // `true` is record-compatible and agrees with RNTP, mirroring the
    // ef740da mount config (allowsRecordingIOS: true). RNTP remains the single
    // category owner; this call only carries the silent-mode / background flags.
    // Keys map: allowsRecordingIOS→allowsRecording, playsInSilentModeIOS→playsInSilentMode,
    // staysActiveInBackground→shouldPlayInBackground, interruptionModeIOS→interruptionMode (string union),
    // playThroughEarpieceAndroid→shouldRouteThroughEarpiece. shouldDuckAndroid folds into interruptionMode.
    setAudioModeAsyncV2({
      allowsRecording: true,
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
      shouldRouteThroughEarpiece: false,
    }).catch((e) => {
      console.log('[Audio] setAudioModeAsync (expo-audio) failed:', e?.message);
    });
  }, []);

  // Initialize TrackPlayer for Troy-voice TTS playback (lock screen + Control
  // Center + Dynamic Island). Restored from ef740da, which shipped in v3.0.x and
  // was deleted by the ae91c18 expo-av migration. TrackPlayer is the single iOS
  // AVAudioSession CATEGORY owner: playAndRecord + spokenAudio + allowBluetooth +
  // defaultToSpeaker (defaultToSpeaker is what routes Troy out the speaker, not
  // the earpiece — so we no longer depend on a playback-only category for that).
  // Called once at mount and re-entered at the top of playTroyVoice before each
  // play, matching ef740da. setupPlayer is a no-op (throws) after the first call;
  // remote handlers are registered exactly once via the guard ref.
  const initTrackPlayer = async () => {
    try {
      await TrackPlayer.setupPlayer({
        autoHandleInterruptions: true,
        iosCategory: 'playAndRecord',
        iosCategoryMode: 'spokenAudio',
        iosCategoryOptions: ['allowBluetooth', 'defaultToSpeaker'],
      });
    } catch (e) {
      // Already initialized (e.g. re-entry before a later play, or hot reload) — fine.
    }
    await TrackPlayer.updateOptions({
      capabilities: [Capability.Play, Capability.Pause, Capability.Stop],
      compactCapabilities: [Capability.Play, Capability.Pause],
      android: { appKilledPlaybackBehavior: 'StopPlaybackAndRemoveNotification' },
    });
    // Register remote (lock-screen / Control Center) command handlers exactly once.
    // ef740da re-registered these on every init; we guard so re-entry before each
    // play does not stack duplicate listeners. Behavior is otherwise identical.
    if (!trackPlayerHandlersRegisteredRef.current) {
      trackPlayerHandlersRegisteredRef.current = true;
      TrackPlayer.addEventListener(Event.PlaybackQueueEnded, async () => {
        // A stale end event for a finishing clip can arrive AFTER a newer clip
        // has already started (which performs its own TrackPlayer.reset()). If
        // we ran cleanup here it would kill the live clip and delete its file.
        // Gate on current playback state: if the player is in any active/loading
        // state, a newer clip has taken over and this end event is superseded.
        // Index off the event payload is unreliable post-reset, so we use state.
        // Biased toward NOT destroying — a mis-bail just leaves a file for the
        // next play to clean up, far cheaper than killing live playback.
        if (!livePlaybackStartedRef.current) return;   // newer clip mid-startup; this end is stale
        const playback = await TrackPlayer.getPlaybackState().catch(() => null);
        const s = playback?.state;
        if (s === State.Playing || s === State.Buffering || s === State.Loading || s === State.Ready || s === State.Paused) {
          return;
        }
        setPlayingMessageId(null);
        setIsPaused(false);
        await TrackPlayer.stop().catch(() => {});
        await TrackPlayer.reset().catch(() => {});
        // Clean up the finished clip's cache file to avoid disk bloat.
        const f = currentSoundFileRef.current;
        currentSoundFileRef.current = null;
        if (f) FileSystem.deleteAsync(f, { idempotent: true }).catch(() => {});
        console.log('[Audio] Playback ended, player reset');
      });
      TrackPlayer.addEventListener(Event.RemotePause, () => { TrackPlayer.pause(); setIsPaused(true); });
      TrackPlayer.addEventListener(Event.RemotePlay, () => { TrackPlayer.play(); setIsPaused(false); });
      TrackPlayer.addEventListener(Event.RemoteStop, async () => {
        await TrackPlayer.stop().catch(() => {});
        await TrackPlayer.reset().catch(() => {});
        setPlayingMessageId(null);
        setIsPaused(false);
        const f = currentSoundFileRef.current;
        currentSoundFileRef.current = null;
        if (f) FileSystem.deleteAsync(f, { idempotent: true }).catch(() => {});
      });
    }
    await TrackPlayer.setVolume(1.0);
    console.log('[Audio] TrackPlayer ready');
  };

  useEffect(() => {
    initTrackPlayer().catch((e) => console.log('[Audio] initTrackPlayer (mount) failed:', e?.message));
  }, []);

  // Warm up the iOS AVAudioSession at mount by loading (and immediately
  // unloading) a silent asset. The first call to Audio.Sound.createAsync
  // after app launch triggers synchronous session activation, AVPlayer
  // allocation, and decoder init — a documented expo-av cold-start cost
  // (expo/expo#5947). By the time the user navigates to Troy chat and
  // taps Listen, this warm-up has finished and the real playTroyVoice
  // call avoids that cost.
  //
  // We deliberately do NOT call playAsync. createAsync alone exercises
  // the cold-start paths we need; playing would request audio focus,
  // which (with our doNotMix interruptionMode) would pause users'
  // Spotify/Podcasts on every app launch and could interfere with a
  // concurrent recording. Load-only warm-up has zero downside risk: at
  // worst it doesn't fully warm the session and the first real play is
  // still slow (same as today), at best it eliminates the cold-start
  // cost without any side effects.
  //
  // Failure tolerance: any error here is swallowed silently. Warm-up is
  // best-effort — the app must never break because the silent asset is
  // missing or AVAudioSession transiently refuses activation.
  useEffect(() => {
    const warmUpAudioSession = async () => {
      logLifecycleEvent('app:audio_warmup_start');
      let sound = null;
      try {
        const result = await Audio.Sound.createAsync(
          require('./assets/silent.mp3'),
          { shouldPlay: false }
        );
        sound = result.sound;
        // Immediately unload — we don't need the Sound handle after the
        // cold-start paths are exercised.
        await sound.unloadAsync();
        logLifecycleEvent('app:audio_warmup_end', { ok: true });
      } catch (e) {
        // Silently swallow — warm-up failure must never affect the app.
        // If createAsync succeeded but unloadAsync rejected, still try
        // to free the Sound handle so it doesn't leak.
        if (sound) {
          sound.unloadAsync().catch(() => {});
        }
        logLifecycleEvent('app:audio_warmup_end', { ok: false, error: e?.message || String(e) });
      }
    };
    warmUpAudioSession();
  }, []);

  // Register for push notifications (for price alerts)
  const registerForPushNotifications = async () => {
    if (__DEV__) console.log('📱 [Push] registerForPushNotifications() called');
    if (__DEV__) console.log('📱 [Push] API_BASE_URL:', API_BASE_URL);
    try {
      // Android 13 and later shows the permission prompt only once a channel
      // exists, so the channel comes first.
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#fbbf24',
        });
      }

      // Check existing permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      if (__DEV__) console.log('📱 [Push] Current permission status:', existingStatus);
      let finalStatus = existingStatus;

      // Request permission if not granted
      if (existingStatus !== 'granted') {
        if (__DEV__) console.log('📱 [Notifications] Requesting permission...');
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
        if (__DEV__) console.log('📱 [Notifications] Permission result:', finalStatus);
      }

      if (finalStatus !== 'granted') {
        if (__DEV__) console.log('📱 [Notifications] Permission not granted, finalStatus:', finalStatus);
        return null;
      }

      // Get Expo push token
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      if (__DEV__) console.log('📱 [Notifications] Getting push token, projectId:', projectId);
      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId,
      });

      const token = tokenData.data;
      if (__DEV__) console.log('📱 [Notifications] Push Token:', token);

      // Sync token to backend for price alert notifications
      try {
        let deviceId = await AsyncStorage.getItem('device_id');
        if (!deviceId) {
          deviceId = Constants.deviceId || `anon-${Date.now()}`;
          await AsyncStorage.setItem('device_id', deviceId);
        }

        const response = await fetch(`${API_BASE_URL}/v1/push/register`, {
          method: 'POST',
          headers: await withSession({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            expo_push_token: token,
            platform: Platform.OS,
            app_version: Constants.expoConfig?.version,
            user_id: supabaseUser?.id || null,
            device_id: deviceId,
          }),
        });

        const result = await response.json();
        if (!response.ok) {
          if (__DEV__) console.error('❌ [Notifications] Backend rejected push token:', result);
          if (__DEV__) console.warn('Push notifications may not work for price alerts');
        } else {
          if (__DEV__) console.log('✅ [Notifications] Push token registered with backend:', result);
        }
      } catch (backendError) {
        if (__DEV__) console.error('❌ [Notifications] Failed to register token with backend:', backendError);
        if (__DEV__) console.warn('Push notifications for price alerts may not work — token sync failed');
      }

      return token;
    } catch (error) {
      if (__DEV__) console.error('❌ [Notifications] Registration error:', error);
      return null;
    }
  };

  // Register for push notifications after authentication AND user ID is available
  useEffect(() => {
    if (!isAuthenticated || !supabaseUser?.id) return;
    if (__DEV__) console.log('🔔 [Push] Authenticated with user_id — registering for push notifications...');
    registerForPushNotifications().then(token => {
      if (token) {
        if (__DEV__) console.log('🔔 [Push] Token obtained:', token);
        setExpoPushToken(token);
      } else {
        if (__DEV__) console.log('🔔 [Push] No token obtained (permission denied or error)');
      }
    });
  }, [isAuthenticated, supabaseUser?.id]);

  // Fetch notification preferences from backend
  const fetchNotifPrefs = async () => {
    if (!supabaseUser?.id) return;
    try {
      const response = await fetch(`${API_BASE_URL}/v1/push/notification-preferences?userId=${supabaseUser.id}`, {
        headers: await withSession(),
      });
      if (response.ok) {
        const data = await response.json();
        setNotifPrefs({
          daily_brief: data.daily_brief !== false,
          price_alerts: data.price_alerts !== false,
          comex_alerts: data.comex_alerts !== false,
        });
      }
    } catch (err) {
      if (__DEV__) console.log('🔔 [NotifPrefs] Fetch error:', err.message);
    }
  };

  // Save a single notification preference toggle
  const saveNotifPref = async (key, value) => {
    const updated = { ...notifPrefs, [key]: value };
    setNotifPrefs(updated);
    if (!supabaseUser?.id) return;
    try {
      await fetch(`${API_BASE_URL}/v1/push/notification-preferences`, {
        method: 'POST',
        headers: await withSession({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ userId: supabaseUser.id, ...updated }),
      });
    } catch (err) {
      if (__DEV__) console.log('🔔 [NotifPrefs] Save error:', err.message);
    }
  };

  // Fetch notification preferences after authentication
  useEffect(() => {
    if (isAuthenticated && supabaseUser?.id) {
      fetchNotifPrefs();
    }
  }, [isAuthenticated]);

  // Sync price alerts from backend on app load (works for anonymous + authenticated users),
  // and again when an account lands after that, so a session that lands
  // after the launch sync or a guest who signs in gets the account's alerts
  // now. See nextAlertSync in src/utils/alertSave.js.
  // It waits for the stored session to land, so a launch doesn't sync as a
  // guest an account's alerts that are about to be its own.
  useEffect(() => {
    if (!dataLoaded || authLoading) return;
    const next = nextAlertSync(alertSyncLastRef.current, supabaseUser?.id);
    alertSyncLastRef.current = next.last;
    if (!next.run) return;
    if (__DEV__) console.log('🔄 [Push] Syncing price alerts from backend');
    syncAlertsFromBackend();
  }, [dataLoaded, authLoading, supabaseUser?.id]);

  // Handle notification received in foreground (for logging)
  useEffect(() => {
    const receivedSub = Notifications.addNotificationReceivedListener(notification => {
      if (__DEV__) console.log('🔔 [Push] Notification RECEIVED in foreground:', JSON.stringify(notification.request.content));
    });

    return () => receivedSub.remove();
  }, []);

  // Handle notification taps (when user taps on a push notification)
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;
      if (__DEV__) console.log('🔔 [Push] Notification TAPPED:', JSON.stringify(data));

      if (data.type === 'price_alert') {
        // Show alert details
        Alert.alert(
          `${data.metal ? data.metal.toUpperCase() : 'Price'} Alert`,
          `Current price: $${data.current_price || 'N/A'}\nTarget: $${data.target_price || 'N/A'}`,
          [{ text: 'OK' }]
        );
      }
    });

    return () => subscription.remove();
  }, []);

  // Check entitlements function (can be called after purchase)
  const checkEntitlements = async () => {
    // The account this read is for. An answer still on its way when the
    // account changes (a reset link for another account, a sign-out) is
    // dropped, and so is one that lands while RevenueCat is on another
    // account, as the listener does. Otherwise the last account's Gold would
    // show on the next one, and stay if the next one's own read failed.
    const askedGen = webPlanGenRef.current;
    try {
      const customerInfo = await Purchases.getCustomerInfo();

      // Safety checks for customerInfo structure
      if (!customerInfo) {
        if (__DEV__) console.log('❌ No customer info returned from RevenueCat');
        return false;
      }

      let revenueCatUser = null;
      try { revenueCatUser = await Purchases.getAppUserID(); } catch (e) { revenueCatUser = null; }
      if (!revenueCatReadCounts({ askedGen, gen: webPlanGenRef.current, signedInId: signedInIdRef.current, rcUserId: revenueCatUser })) {
        if (__DEV__) console.log('[Entitlements] Dropped an answer for an account that is no longer signed in');
        return false;
      }

      const activeEntitlements = customerInfo?.entitlements?.active || {};
      const isGold = activeEntitlements['Gold'] !== undefined;
      const isSilver = activeEntitlements['Silver'] !== undefined; // Silver grandfathered to Gold
      const isLifetime = activeEntitlements['Lifetime'] !== undefined;
      const userId = customerInfo?.originalAppUserId || null;
      const tier = getUserTier(customerInfo);

      if (__DEV__) console.log('📋 RevenueCat User ID:', userId);
      if (__DEV__) console.log('🏆 Has Gold:', isGold, 'Has Silver (→Gold):', isSilver, 'Has Lifetime:', isLifetime, 'Tier:', tier);

      rcPlanRef.current = { rcGold: isGold || isSilver, rcLifetime: isLifetime, rcTier: tier };
      rcReadOkRef.current = true;
      const plan = mergePlans({ ...rcPlanRef.current, webPlan: strongerPlan(webPlanRef.current, storePlanRef.current) });
      setHasGold(__DEV__ ? true : plan.hasGold);
      setHasLifetimeAccess(__DEV__ ? true : plan.hasLifetime);
      setUserTier(__DEV__ ? 'gold' : plan.tier);
      setRevenueCatUserId(userId);

      return __DEV__ || isLifetime || plan.hasGold;
    } catch (error) {
      console.log('[Entitlements] Error checking:', error?.message);
      rcReadOkRef.current = false;
      return __DEV__ || false;
    }
  };

  // What plan Stripe holds for this account: 'gold', 'lifetime', null for
  // none, or undefined when it couldn't tell. See src/utils/webPlan.js. The
  // session read can refresh a token over the network, so it shares the
  // timeout, and a session for any other account can't answer for this one.
  const checkWebPlan = async (userId) => {
    try {
      const { data } = await withTimeout(supabase.auth.getSession(), WEB_PLAN_TIMEOUT_MS);
      const session = data?.session;
      // Signed in as someone else now, so this check is over for this account.
      if (session && session.user?.id !== userId) return WEB_PLAN_WRONG_ACCOUNT;
      // No session at all, a token refresh that failed offline say, can't
      // tell, so the cached answer still counts.
      if (!session) return undefined;
      return await fetchWebPlan({ apiBase: API_BASE_URL, token: session?.access_token, timeoutMs: WEB_PLAN_TIMEOUT_MS });
    } catch (e) {
      if (__DEV__) console.log('[WebPlan] Check failed:', e?.message);
      return undefined;
    }
  };

  // Gold from a web plan, merged again with RevenueCat's latest answer, so a
  // web plan that ended leaves whatever RevenueCat still has.
  const applyWebPlan = (plan) => {
    webPlanRef.current = plan;
    if (__DEV__) return;
    const merged = mergePlans({ ...rcPlanRef.current, webPlan: strongerPlan(plan, storePlanRef.current) });
    setHasGold(merged.hasGold);
    setHasLifetimeAccess(merged.hasLifetime);
    setUserTier(merged.tier);
  };

  // The plan the server just read from RevenueCat for this account, merged
  // with RevenueCat's and the web plan's answers the same way, so it adds Gold
  // and never takes any away. Only ever shown, never written to profiles.
  const applyStorePlan = (plan) => {
    storePlanRef.current = plan;
    if (__DEV__) return;
    const merged = mergePlans({ ...rcPlanRef.current, webPlan: strongerPlan(webPlanRef.current, plan) });
    setHasGold(merged.hasGold);
    setHasLifetimeAccess(merged.hasLifetime);
    setUserTier(merged.tier);
  };

  // Asks the server to read this account's App Store plan from RevenueCat and
  // write it to profiles, which the app can't do itself once migration 006 is
  // on, so a guest's purchase or one a restore moved here reaches the server.
  // In the background. See src/utils/storeSync.js for the answers.
  const syncStorePlan = (userId) => {
    syncStorePlanFor({
      userId,
      apiBase: API_BASE_URL,
      getSession: () => withTimeout(supabase.auth.getSession(), WEB_PLAN_TIMEOUT_MS),
      stillSignedIn: (id) => signedInIdRef.current === id,
    })
      .then((plan) => {
        if (__DEV__) console.log('[StoreSync] plan:', plan);
        if (plan !== undefined) applyStorePlan(plan);
      })
      .catch((e) => { if (__DEV__) console.log('[StoreSync] failed:', e?.message); });
  };

  // A restore can move a purchase onto this account, so the server reads the
  // plan again after every one.
  const syncStoreAfterRestore = () => {
    if (supabaseUser?.id) syncStorePlan(supabaseUser.id);
  };

  // Sync RevenueCat tier → Supabase profiles (fire-and-forget, never blocks UI).
  // With webOnly the web plan is checked and shown but nothing is written,
  // for when RevenueCat couldn't be read and its plan isn't known.
  const syncSubscriptionToSupabase = async (userId, tierOverride, { webOnly = false } = {}) => {
    // Every sync takes a number. One that finds a newer sync started, or the
    // account changed, while it waited for the web plan stops without
    // applying or writing. The number only decides whether a write starts,
    // so the writes themselves go through profileWrites, below, which keeps
    // them in order.
    const seq = ++syncSeqRef.current;
    const gen = webPlanGenRef.current;
    const stale = () => seq !== syncSeqRef.current || gen !== webPlanGenRef.current;
    try {
      const tier = tierOverride || userTier || 'free';
      if (tier === 'free') {
        // RevenueCat has nothing, but the account may have a plan from
        // troystack.ai. Stripe is the record for those, and its webhooks keep
        // the profile right, so free is only written when Stripe has nothing
        // either. If the check can't tell, the profile is left alone and the
        // last confirmed answer for this account still counts.
        const webPlan = await checkWebPlan(userId);
        if (webPlan === WEB_PLAN_WRONG_ACCOUNT) return;
        // A confirmed answer is kept for this account even when a newer check
        // has taken over, so that one can fall back to it if it fails, but
        // never over an answer from a check that started later.
        if (webPlan !== undefined && gen === webPlanGenRef.current && seq > webCachedSeqRef.current) {
          webCachedSeqRef.current = seq;
          cacheWebPlan(AsyncStorage, userId, webPlan);
        }
        if (stale()) return;
        // Only the check that's applied counts for when to ask again.
        lastWebCheckRef.current = { at: Date.now(), plan: webPlan };
        setWebPlanForPrompts({ userId, plan: webPlan });
        if (webPlan === undefined) {
          const cached = await readCachedWebPlan(AsyncStorage, userId);
          if (cached && !stale()) applyWebPlan(cached);
          return;
        }
        applyWebPlan(webPlan);
        if (webPlan || webOnly) return;
      }
      const tierMap = {
        'gold': { subscription_tier: 'gold', subscription_status: 'active' },
        'lifetime': { subscription_tier: 'lifetime', subscription_status: 'active' },
        'free': { subscription_tier: 'free', subscription_status: null },
      };
      const values = tierMap[tier] || tierMap['free'];
      // Writes reach the server in the order they arrive, so they go out one
      // at a time: this one waits for any write already on its way to settle,
      // and is skipped if a newer write was asked for meanwhile. A slow free
      // can't land after a newer Gold. At its turn it's also dropped if the
      // account changed, and a free is dropped if a web plan, or a plan the
      // server read from RevenueCat, has turned up since, so it never goes
      // over one.
      const outcome = await profileWrites.write(
        () => {
          let update = supabase.from('profiles').update(values).eq('id', userId);
          // A lifetime bought on the web outlasts an App Store subscription,
          // so Gold from the App Store never replaces it. A row with no tier
          // yet counts as not lifetime.
          if (tier === 'gold') update = update.or('subscription_tier.is.null,subscription_tier.neq.lifetime');
          return update;
        },
        {
          stillWanted: () => gen === webPlanGenRef.current
            && (tier !== 'free' || !strongerPlan(webPlanRef.current, storePlanRef.current)),
        },
      );
      if (__DEV__) {
        if (outcome.skipped) console.log(`[Sync] Skipped ${tier}: a newer write, an account change or a web plan came first`);
        else if (outcome.result?.error) console.log('[Sync] Failed to sync tier to Supabase:', outcome.result.error.message);
        else console.log(`[Sync] Synced tier to Supabase: ${tier}`);
      }
    } catch (e) {
      if (__DEV__) console.log('[Sync] Error syncing subscription:', e.message);
    }
  };

  // Restore purchases handler (used by inline upgrade bars)
  const handleRestore = async () => {
    try {
      const restored = await restorePurchases();
      syncStoreAfterRestore();
      if (restored.hasGold || restored.hasSilver || restored.hasLifetime) {
        await checkEntitlements(); // Re-check all entitlements to set correct tier
        Alert.alert('Purchases Restored!', 'Your subscription has been restored.');
      } else {
        Alert.alert('No Purchases Found', 'No active subscriptions were found to restore.');
      }
    } catch (error) {
      Alert.alert('Restore Failed', 'Could not restore purchases. Please try again.');
    }
  };

  useEffect(() => {
    if (!authLoading) setSessionRestored(true);
  }, [authLoading]);

  // Initialize RevenueCat (non-blocking, runs after authentication)
  // IMPORTANT: Uses setTimeout to ensure this doesn't block the main render
  useEffect(() => {
    if (!isAuthenticated) return; // Wait for auth to complete first
    if (!sessionRestored) return; // and for the saved session, so the account's own plan is read

    // Delay RevenueCat setup slightly to ensure UI renders first
    const timeoutId = setTimeout(() => {
      const setupRevenueCat = async () => {
        try {
          // Use the same API key for all builds - RevenueCat auto-detects sandbox vs production
          // based on the App Store receipt. EAS dev builds use release mode so __DEV__ is false.
          // Android takes the Google Play key, which RevenueCat issues once the Play app is
          // added to the project. Until it's here, setup stops and Android shows free.
          const apiKey = Platform.OS === 'android' ? REVENUECAT_GOOGLE_KEY : 'appl_WDKPrWsOHfWzfJhxOGluQYsniLW';

          if (__DEV__) console.log('🔧 Initializing RevenueCat...');

          // Pass Supabase user ID to tie subscriptions to user account (not device)
          // If guest mode, pass null (uses anonymous device ID)
          const appUserId = supabaseUser?.id || null;
          
          if (appUserId) {
            if (__DEV__) console.log('👤 RevenueCat: Tying subscription to user account:', appUserId.substring(0, 8) + '...');
          } else if (guestMode) {
            if (__DEV__) console.log('🕶️ RevenueCat: Guest mode - using anonymous device ID');
          }

          webPlanGenRef.current += 1; // a new account starts with no web plan
          webPlanRef.current = null;
          // Nor anything from RevenueCat until this setup reads it. A read for
          // the last account that landed after the account-change reset can't
          // carry over.
          rcPlanRef.current = { rcGold: false, rcLifetime: false, rcTier: 'free' };
          rcReadOkRef.current = false;
          const setupGen = webPlanGenRef.current;
          const initialized = await initializePurchases(apiKey, appUserId);
          if (initialized) {
            // Log in to RevenueCat to transfer anonymous purchases to authenticated user
            if (appUserId) {
              try {
                await loginRevenueCat(appUserId);
                // RevenueCat's app user id is the Supabase user id, so the
                // server can read this account's App Store plan, a guest's
                // purchase included, and write it to profiles. Once per
                // account per sign-in, in the background, and not for a setup
                // the account has already moved on from.
                if (setupGen === webPlanGenRef.current && claimStoreSync(appUserId)) syncStorePlan(appUserId);
              } catch (error) {
                if (__DEV__) console.error('RevenueCat login failed (non-fatal):', error?.message || error);
              }
            }
            // Additional delay before checking entitlements
            await new Promise(resolve => setTimeout(resolve, 100));
            await checkEntitlements();
            // Sync RevenueCat tier → Supabase. Only while this setup's account
            // is still the one signed in and RevenueCat is still on it: a
            // sign-out partway through switches RevenueCat to an anonymous
            // customer, whose empty plan must never be written over the
            // account that's leaving.
            let rcUser = null;
            try { rcUser = await Purchases.getAppUserID(); } catch (e) { rcUser = null; }
            if (appUserId && rcUser === appUserId && setupGen === webPlanGenRef.current && !rcReadOkRef.current) {
              // RevenueCat couldn't be read, so only the web plan is checked.
              await syncSubscriptionToSupabase(appUserId, 'free', { webOnly: true });
            } else if (appUserId && rcUser === appUserId && setupGen === webPlanGenRef.current) {
              const syncInfo = await Purchases.getCustomerInfo();
              const syncActive = syncInfo?.entitlements?.active || {};
              const goldEnt = syncActive['Gold'];
              const isLifetimeProduct = goldEnt?.productIdentifier?.toLowerCase().includes('lifetime');
              const syncTier = syncActive['Lifetime'] ? 'lifetime' : isLifetimeProduct ? 'lifetime' : (syncActive['Gold'] || syncActive['Silver']) ? 'gold' : 'free';
              // When RevenueCat has nothing this waits for the web plan check,
              // which gives up within twelve seconds, so subscriptionLoading
              // turns false once the plan is known.
              if (syncTier === 'free') await syncSubscriptionToSupabase(appUserId, syncTier);
              else syncSubscriptionToSupabase(appUserId, syncTier);
            }
            if (__DEV__) console.log('✅ RevenueCat setup complete');
          } else {
            if (__DEV__) console.log('⚠️ RevenueCat initialization returned false, skipping entitlements');
            // RevenueCat isn't there, Android before its Google key say, but
            // a plan from troystack.ai still counts. It's checked and shown
            // and nothing is written.
            if (appUserId && setupGen === webPlanGenRef.current) {
              await syncSubscriptionToSupabase(appUserId, 'free', { webOnly: true });
            }
          }
          setSubscriptionLoading(false); // Done checking subscription status
        } catch (error) {
          // Log but don't crash - RevenueCat is not critical for app function
          if (__DEV__) console.error('RevenueCat setup failed (non-fatal):', error?.message || error);
          setSubscriptionLoading(false); // Done even on error
        }
      };
      setupRevenueCat();
    }, 500); // 500ms delay to let UI settle

    return () => clearTimeout(timeoutId);
  }, [isAuthenticated, sessionRestored, supabaseUser?.id, guestMode]); // Re-run when user changes

  // RevenueCat real-time listener — updates tier immediately on purchase/restore/expiry
  useEffect(() => {
    const listener = async (customerInfo) => {
      if (!customerInfo) return;
      const activeEntitlements = customerInfo?.entitlements?.active || {};
      const isGold = activeEntitlements['Gold'] !== undefined;
      const isSilver = activeEntitlements['Silver'] !== undefined; // Silver grandfathered to Gold
      const isLifetime = activeEntitlements['Lifetime'] !== undefined;
      const tier = getUserTier(customerInfo);

      // Shown and synced only while RevenueCat is on the signed-in account.
      // After an account switch that skips sign-out it's still on the last
      // account for a moment, and that account's plan mustn't show for the
      // new one. At sign-out it moves to an anonymous customer first, whose
      // empty plan must never be written over the account that's leaving.
      // Signed out, the anonymous customer's answer is the one to show.
      // The account can also change while RevenueCat is asked for its user
      // id, so the account signed in after the wait has to be this one.
      let revenueCatUser = null;
      try { revenueCatUser = await Purchases.getAppUserID(); } catch (e) { revenueCatUser = null; }
      const signedInId = supabaseUser?.id || null;
      if (!revenueCatListenerCounts({ listenerId: signedInId, signedInId: signedInIdRef.current, rcUserId: revenueCatUser })) return;

      rcPlanRef.current = { rcGold: isGold || isSilver, rcLifetime: isLifetime, rcTier: tier };
      const plan = mergePlans({ ...rcPlanRef.current, webPlan: strongerPlan(webPlanRef.current, storePlanRef.current) });
      setHasGold(plan.hasGold);
      setHasLifetimeAccess(plan.hasLifetime);
      setUserTier(plan.tier);

      if (__DEV__) console.log('[RevenueCat Listener] Tier updated:', tier, 'web plan:', webPlanRef.current);

      // Sync to Supabase with the specific tier (lifetime or gold).
      if (signedInId) {
        // A real answer for this account, even if RevenueCat couldn't be read
        // when the app started.
        rcReadOkRef.current = true;
        const goldEntListener = activeEntitlements['Gold'];
        const isLifetimeProductListener = goldEntListener?.productIdentifier?.toLowerCase().includes('lifetime');
        const syncTier = isLifetime ? 'lifetime' : isLifetimeProductListener ? 'lifetime' : (isGold || isSilver) ? 'gold' : 'free';
        syncSubscriptionToSupabase(signedInId, syncTier);
      }
    };
    // The SDK returns nothing from add, so the same function is removed on
    // cleanup, or listeners would pile up with each account change.
    Purchases.addCustomerInfoUpdateListener(listener);
    return () => {
      try { Purchases.removeCustomerInfoUpdateListener(listener); } catch (e) { /* already gone */ }
    };
  }, [supabaseUser?.id]);

  // A change of account drops any web plan answer still on its way for the
  // last one, right away rather than when setup runs half a second later.
  useEffect(() => {
    webPlanGenRef.current += 1;
    lastWebCheckRef.current = { at: 0, plan: undefined };
    setWebPlanForPrompts({ userId: null, plan: undefined });
    // Some paths switch accounts without signing out, a password reset link
    // for another account say. The last account's plan goes with it.
    rcPlanRef.current = { rcGold: false, rcLifetime: false, rcTier: 'free' };
    // The server's App Store answer belongs to the account too, and one for
    // the last account that comes back after this is dropped.
    signedInIdRef.current = supabaseUser?.id || null;
    storePlanRef.current = null;
    applyWebPlan(null);
  }, [supabaseUser?.id]);

  // Back in the foreground with nothing from RevenueCat, the web plan is asked
  // about again, so a plan bought on troystack.ai while the app was in the
  // background, or a check that failed at launch, doesn't leave the account
  // on Free for the rest of the session.
  useEffect(() => {
    if (!supabaseUser?.id) return;
    const userId = supabaseUser.id;
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'active') return;
      if (webCheckInFlightRef.current === userId) return;
      const rc = rcPlanRef.current;
      const last = lastWebCheckRef.current;
      if (!shouldRecheckWebPlan({ now: Date.now(), lastAt: last.at, lastPlan: last.plan, rcHasPlan: rc.rcGold || rc.rcLifetime })) return;
      // It only reads the web plan and shows it. Launch and RevenueCat's
      // listener do the profile writes, so a foreground check never writes,
      // and it still runs while RevenueCat can't be read.
      webCheckInFlightRef.current = userId;
      syncSubscriptionToSupabase(userId, 'free', { webOnly: true }).finally(() => {
        if (webCheckInFlightRef.current === userId) webCheckInFlightRef.current = null;
      });
    });
    return () => sub.remove();
  }, [supabaseUser?.id]);

  // Look up the free trial for upgrade prompts once RevenueCat is set up, and
  // again whenever Gold access changes, since an Apple ID that has used its
  // trial can't get it again. Until it's known, prompts offer Gold plainly.
  useEffect(() => {
    if (subscriptionLoading || hasGoldAccess) return undefined;
    let cancelled = false;
    setGoldTrialLooked(false);
    loadGoldOffering()
      .then(({ trial }) => { if (!cancelled) { setGoldTrial(trial); setGoldTrialLooked(true); } })
      .catch(() => { if (!cancelled) { setGoldTrial(null); setGoldTrialLooked(true); } });
    return () => { cancelled = true; };
  }, [subscriptionLoading, hasGoldAccess]);

  // Opens the Gold screen from a prompt that may have promised a free trial,
  // on the plan that trial belongs to, so the promised trial is the button the
  // person sees first.
  const openGoldScreen = (cycle) => {
    setPaywallCycle(cycle || null);
    setShowPaywallModal(true);
  };

  // ============================================
  // ALREADY PAYING?
  // RevenueCat only knows App Store purchases. A web (Stripe) plan shows on
  // the account's profile row, so that's read for each signed-in account, and
  // every upgrade prompt checks upsellPlan before it pitches Gold or its free
  // trial (src/utils/goldOffer.js). An App Store trial started by someone
  // already paying on the web is billed by Apple on top of Stripe.
  // ============================================

  // The profile row as { userId, profile }. It's read at sign-in and again
  // each time the app comes to the front, at most once a minute, so a web
  // plan bought while the app sat in the background shows before a prompt
  // offers the App Store trial. Until a read works, prompts treat the account
  // as one they can't check.
  const [planProfile, setPlanProfile] = useState(null);
  useEffect(() => {
    const userId = supabaseUser?.id;
    if (!userId) return undefined;
    let cancelled = false;
    let reading = false;
    let readAt = 0;
    const readProfile = async () => {
      if (cancelled || reading || Date.now() - readAt < 60 * 1000) return;
      reading = true;
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('subscription_tier, stripe_customer_id')
          .eq('id', userId)
          .maybeSingle();
        if (cancelled || error) return;
        readAt = Date.now();
        setPlanProfile({ userId, profile: data || {} });
      } catch (e) {
        // Kept as it was until the next try.
      } finally {
        reading = false;
      }
    };
    readProfile();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') readProfile();
    });
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, [supabaseUser?.id]);
  const planProfileRead = !!supabaseUser && planProfile?.userId === supabaseUser.id;
  // 'paid', 'unknown' or 'free', and the trial a prompt may promise, which
  // only a 'free' account gets.
  const planForPrompts = upsellPlan({
    revenueCatGold: hasGold,
    lifetime: hasLifetimeAccess,
    userTier,
    signedIn: !!supabaseUser,
    profileRead: planProfileRead,
    profile: planProfileRead ? planProfile.profile : null,
    webPlan: supabaseUser && webPlanForPrompts.userId === supabaseUser.id ? webPlanForPrompts.plan : undefined,
  });
  const trialForPrompts = upsellTrial(planForPrompts, goldTrial);

  // Every Gold tap opens the Gold screen on the plan whose free trial this
  // account can get, so a promised trial is the first button seen. With no
  // trial to offer it opens on Yearly, as before.
  const openGold = () => openGoldScreen(trialForPrompts?.cycle);

  // ============================================
  // FREE WEEK OFFER
  // Once per device, right after someone adds their first holding (by hand,
  // from a receipt scan or from an import), the app offers Gold's free trial
  // when they're back on the dashboard looking at the stack's live value.
  // Someone who talks to Troy first gets it in the chat instead, once they've
  // had a moment with his answer. The rules and the words are in
  // src/utils/freeWeekOffer.js.
  // ============================================

  // Whether this device has shown the offer: null until the flag is read, and
  // true if reading it fails, so it can't show twice.
  const [freeWeekOfferShown, setFreeWeekOfferShown] = useState(null);
  // Set by an add that made the stack's first holding. Holdings that arrive
  // by sync, restore or a launch never set it.
  const [firstHoldingAdded, setFirstHoldingAdded] = useState(false);
  // Also set by that add, but kept for the session after the free week offer
  // shows, for the first price alert card (src/utils/firstAlertOffer.js).
  const [stackStartedThisSession, setStackStartedThisSession] = useState(false);
  // Whether this device has had the first price alert card: null until the
  // flag is read, and true if reading it fails, so it can't come back.
  const [firstAlertOfferDone, setFirstAlertOfferDone] = useState(null);
  // The update nudge (src/utils/updateNudge.js): the App Store's version
  // when it answered, the store version Not now was tapped for ('' when
  // never, null until read) and whether Update was tapped this session.
  const [storeVersion, setStoreVersion] = useState(null);
  const [updateNudgeDismissed, setUpdateNudgeDismissed] = useState(null);
  const [updateNudgeHidden, setUpdateNudgeHidden] = useState(false);
  // Set when Troy answers a question sent this session. Conversations loaded
  // from the server never set it.
  const [troyAnswered, setTroyAnswered] = useState(false);
  // The sheet, with the trial it offered and the moment it came up at.
  const [freeWeekOffer, setFreeWeekOffer] = useState({ visible: false, trial: null, guest: false, moment: 'holding' });
  const [alertOpen, setAlertOpen] = useState(() => alertWatch.isOpen());
  const [appActive, setAppActive] = useState(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
  const [drawerOpen, setDrawerOpen] = useState(false);
  // What was tapped on the sheet, and the plan to open the Gold screen on
  // once the sheet is gone after its start button.
  const freeWeekChoiceRef = useRef(null);
  const freeWeekGoldRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(FREE_WEEK_OFFER_KEY)
      .then((value) => { if (!cancelled) setFreeWeekOfferShown(value != null); })
      .catch(() => { if (!cancelled) setFreeWeekOfferShown(true); });
    AsyncStorage.getItem(FIRST_ALERT_OFFER_KEY)
      .then((value) => { if (!cancelled) setFirstAlertOfferDone(value != null); })
      .catch(() => { if (!cancelled) setFirstAlertOfferDone(true); });
    AsyncStorage.getItem(UPDATE_NUDGE_KEY)
      .then((value) => { if (!cancelled) setUpdateNudgeDismissed(value || ''); })
      .catch(() => {});
    // Only the App Store is looked up, and a failed lookup just leaves the card off
    if (Platform.OS === 'ios') {
      fetchStoreVersion({ fetchFn: fetch, bundleId: Constants.expoConfig?.ios?.bundleIdentifier || 'com.stacktrackerpro.app' })
        .then((found) => { if (!cancelled && found) setStoreVersion(found); });
    }
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    setAlertOpen(alertWatch.isOpen());
    return alertWatch.subscribe(setAlertOpen);
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setAppActive(state !== 'background' && state !== 'inactive');
    });
    return () => subscription.remove();
  }, []);

  // A failed holdings sync tries again on its own, a few times and spaced out,
  // by clearing the error the auto sync waits on. A new account, a good sync
  // or coming back to the app starts the count over, so a failure in the
  // background is tried again as soon as the app is open. See
  // src/utils/syncRetry.js.
  const syncTriesRef = useRef(0);
  useEffect(() => {
    syncTriesRef.current = 0;
  }, [supabaseUser?.id, hasSyncedOnce]);
  // Only coming back counts. A trip to inactive and back, for a Face ID
  // prompt or Control Center, doesn't buy another round of tries.
  const wasBackgroundRef = useRef(false);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') wasBackgroundRef.current = true;
      else if (state === 'active' && wasBackgroundRef.current) {
        wasBackgroundRef.current = false;
        syncTriesRef.current = 0;
      }
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!syncRetryDue({ signedIn: !!supabaseUser, syncError, hasSyncedOnce, appActive })) return;
    const delay = syncRetryDelay(syncTriesRef.current);
    if (delay == null) return;
    const timer = setTimeout(() => {
      syncTriesRef.current += 1;
      setSyncError(null);
    }, delay);
    return () => clearTimeout(timer);
  }, [supabaseUser?.id, syncError, hasSyncedOnce, appActive]);

  // Set once the Gold screen has opened this session, from any button. Someone
  // who has just looked at Gold and closed it doesn't get a second pitch.
  const [goldScreenSeen, setGoldScreenSeen] = useState(false);
  useEffect(() => {
    if (showPaywallModal) setGoldScreenSeen(true);
  }, [showPaywallModal]);

  // A first holding belongs to the account it was added under. Signing in to
  // another account brings that account's stack by sync, which never counts.
  // A sheet that's up closes for good too, and a Gold screen its start button
  // was about to open doesn't open: after a session ends or a reset link
  // switches accounts it mustn't come back on the next account, which may pay.
  useEffect(() => {
    setFirstHoldingAdded(false);
    setStackStartedThisSession(false);
    setTroyAnswered(false);
    freeWeekGoldRef.current = null;
    setFreeWeekOffer((offer) => (offer.visible ? { ...offer, visible: false } : offer));
  }, [supabaseUser?.id]);

  // Past the loading, sign-in, reset password and lock screens the main
  // render returns early for. The sheet lives only on the main screen it came
  // up on: if that goes, a reset password link for the same account say, the
  // sheet closes for good as well.
  const mainScreenShown = !showResetPasswordScreen
    && !(isLoading || authLoading || signingOut || guestMode === null || needsPostSignInSync)
    && (!!supabaseUser || !!guestMode)
    && isAuthenticated;
  useEffect(() => {
    if (mainScreenShown) return;
    freeWeekGoldRef.current = null;
    setFreeWeekOffer((offer) => (offer.visible ? { ...offer, visible: false } : offer));
  }, [mainScreenShown]);

  // Each way of adding holdings calls this with the stack's size just before
  // the add and how many holdings it added.
  const noteHoldingsAdded = (holdingsBefore, added) => {
    if (isFirstHolding({ holdingsBefore, added, signedIn: !!supabaseUser, cloudStackRead: hasSyncedOnce })) {
      setFirstHoldingAdded(true);
      setStackStartedThisSession(true);
    }
  };

  const freeWeekOfferBlock = freeWeekOfferBlocker({
    shownBefore: freeWeekOfferShown,
    firstHoldingAdded,
    troyAnswered,
    goldScreenSeen,
    planKnown: !subscriptionLoading && planForPrompts !== 'unknown',
    paid: planForPrompts === 'paid',
    trial: trialForPrompts,
    demo: !!demoData,
    mainScreen: mainScreenShown,
    screen: currentScreen,
    livePrices: spotPricesLive,
    stackValue: totalMeltValue,
    troyBusy: troyLoading || !!playingMessageId || isRecording || voiceState !== 'idle' || troyInputText.trim().length > 0,
    sheets: {
      gold: showPaywallModal,
      tutorial: showTutorial,
      aiConsent: showAiConsentModal,
      forceUpdate: !!forceUpdate,
      add: showAddModal,
      datePicker: showDatePicker,
      timePicker: showTimePicker,
      scanPreview: showScannedItemsPreview,
      importPreview: showImportPreview,
      dealerSelector: showDealerSelector,
      detail: showDetailView,
      sortMenu: showSortMenu,
      ledgerPin: showLedgerPinModal,
      privacy: showPrivacyModal,
      speculation: showSpeculationModal,
      junkCalc: showJunkCalcModal,
      premiumAnalysis: showPremiumAnalysisModal,
      help: showHelpModal,
      priceAlerts: showAddAlertModal,
      milestones: showMilestoneModal,
      benefits: showBenefitsScreen,
      account: showAccountScreen,
      stackSignal: showStackSignal,
      settings: settingsSubPage,
      preview: previewVisible,
      drawer: drawerOpen,
    },
    alertOpen,
    appActive,
  });

  // FIRST PRICE ALERT OFFER
  // A card on the dashboard, once per device, after someone starts their
  // stack: one alert on the metal they hold most of, at a round price a
  // little over spot. It waits while the free week offer may still come up.
  const firstAlertSuggestion = (() => {
    const metal = topMetal(
      { gold: totalGoldOzt, silver: totalSilverOzt, platinum: totalPlatinumOzt, palladium: totalPalladiumOzt },
      { gold: goldSpot, silver: silverSpot, platinum: platinumSpot, palladium: palladiumSpot },
      liveSpotMetals,
    );
    return metal ? suggestedAlert(metal, { gold: goldSpot, silver: silverSpot, platinum: platinumSpot, palladium: palladiumSpot }[metal]) : null;
  })();
  const firstAlertOfferShows = showFirstAlertOffer({
    done: firstAlertOfferDone,
    startedStack: stackStartedThisSession,
    platform: Platform.OS,
    alertCount: priceAlerts.length,
    alertsKnown: alertsLoadedRef.current,
    demo: !!demoData,
    livePrices: spotPricesLive,
    suggestion: firstAlertSuggestion,
    freeWeekPending: freeWeekOfferPending({ firstHoldingAdded, block: freeWeekOfferBlock, sheetUp: freeWeekOffer.visible, trialLooked: goldTrialLooked }),
  });
  // choice is 'set' or 'later'. Either way the card is done on this device.
  const closeFirstAlertOffer = (choice) => {
    if (!firstAlertOfferShows) return;
    setFirstAlertOfferDone(true);
    AsyncStorage.setItem(FIRST_ALERT_OFFER_KEY, new Date().toISOString()).catch(() => {});
    logLifecycleEvent(`first_alert_offer:${choice}`, { metal: firstAlertSuggestion?.metal || null });
    if (choice !== 'set') return;
    setNewAlert({ metal: firstAlertSuggestion.metal, targetPrice: firstAlertSuggestion.targetPrice, direction: firstAlertSuggestion.direction });
    setShowAddAlertModal(true);
  };

  // UPDATE NUDGE
  // A card on the dashboard when the App Store has a newer TroyStack. Not now
  // hides it until a newer version still, and Update hides it this session.
  const updateNudgeShows = showUpdateNudge({
    platform: Platform.OS,
    appVersion,
    osVersion: Platform.Version,
    store: storeVersion,
    dismissedVersion: updateNudgeDismissed,
    hiddenThisSession: updateNudgeHidden,
    forceUpdate: !!forceUpdate,
    demo: !!demoData,
    startedStack: stackStartedThisSession,
    otherCard: firstAlertOfferShows,
  });
  // choice is 'update' or 'later'
  const closeUpdateNudge = (choice) => {
    if (!updateNudgeShows) return;
    logLifecycleEvent(`update_nudge:${choice}`, { from: appVersion, to: storeVersion.version });
    if (choice === 'update') {
      setUpdateNudgeHidden(true);
      Linking.openURL(storeVersion.storeUrl).catch(() => {});
      return;
    }
    setUpdateNudgeDismissed(storeVersion.version);
    AsyncStorage.setItem(UPDATE_NUDGE_KEY, storeVersion.version).catch(() => {});
  };

  // Shows the sheet once the dashboard, or Troy's answer, has been on screen
  // for a moment, as long as nothing above changes first. It's marked shown
  // as it opens, so it never shows again whatever's tapped.
  const freeWeekMoment = freeWeekOfferMoment({ firstHoldingAdded, troyAnswered, screen: currentScreen });
  useEffect(() => {
    if (freeWeekOfferBlock !== null) return undefined;
    const moment = freeWeekMoment;
    const timer = setTimeout(() => {
      if (alertWatch.isOpen()) return; // an alert that came up since this render
      freeWeekChoiceRef.current = null;
      setFreeWeekOfferShown(true);
      setFirstHoldingAdded(false);
      setTroyAnswered(false);
      if (moment === 'troy') Keyboard.dismiss(); // the chat's input may still have it up
      setFreeWeekOffer({ visible: true, trial: trialForPrompts, guest: !supabaseUser, moment });
      AsyncStorage.setItem(FREE_WEEK_OFFER_KEY, new Date().toISOString()).catch(() => {});
      logLifecycleEvent('free_week_offer:shown', { cycle: trialForPrompts?.cycle || null, moment });
    }, moment === 'troy' ? FREE_WEEK_OFFER_TROY_DELAY_MS : FREE_WEEK_OFFER_DELAY_MS);
    return () => clearTimeout(timer);
  }, [freeWeekOfferBlock, freeWeekMoment, trialForPrompts, supabaseUser?.id]);

  // The start button opens the Gold screen on the plan whose trial the sheet
  // offered. On iOS that waits for the sheet to finish closing, since a new
  // sheet can't come up while another is still going away: the sheet's
  // onDismiss opens it, and the timer covers a dismissal that never reports.
  const openGoldAfterFreeWeekOffer = () => {
    const pending = freeWeekGoldRef.current;
    if (!pending) return;
    freeWeekGoldRef.current = null;
    openGoldScreen(pending.cycle);
  };

  // choice is 'start', 'restore', 'account' or 'later'. The first tap is the one that counts.
  const closeFreeWeekOffer = (choice) => {
    if (!freeWeekOffer.visible || freeWeekChoiceRef.current) return;
    freeWeekChoiceRef.current = choice;
    logLifecycleEvent(`free_week_offer:${choice}`);
    setFreeWeekOffer((offer) => ({ ...offer, visible: false }));
    if (choice === 'account') {
      // Sign up takes the screen once the sheet has gone, as the Gold screen waits
      if (Platform.OS === 'ios') setTimeout(openSignUp, 700);
      else openSignUp();
      return;
    }
    if (choice === 'restore') {
      // Its result alert waits for the sheet to go, like the Gold screen does
      if (Platform.OS === 'ios') setTimeout(handleRestore, 700);
      else handleRestore();
      return;
    }
    if (choice !== 'start') return;
    freeWeekGoldRef.current = { cycle: freeWeekOffer.trial?.cycle || null };
    if (Platform.OS === 'ios') setTimeout(openGoldAfterFreeWeekOffer, 700);
    else openGoldAfterFreeWeekOffer();
  };

  // Register background fetch for iOS (keeps widget data fresh when app is closed)
  useEffect(() => {
    if (Platform.OS === 'ios') {
      const setupBackgroundFetch = async () => {
        try {
          const registered = await registerBackgroundFetch();
          if (registered) {
            const status = await getBackgroundFetchStatus();
            if (__DEV__) console.log('📡 Background fetch status:', status);
          }
        } catch (error) {
          // Non-critical - log but don't crash
          if (__DEV__) console.log('Background fetch setup skipped:', error?.message);
        }
      };
      setupBackgroundFetch();
    }
  }, []); // Run once on mount

  // The deep link effect below runs once, so its handler would keep the
  // first render's performScan, with its Gold status, scan count and user id.
  // Reading performScan through this ref at tap time uses the current one.
  const performScanRef = useRef(null);
  const lastScanLinkAtRef = useRef(0);

  // Deep link handler for password reset
  useEffect(() => {
    const handleDeepLink = async (url) => {
      if (!url) return;

      // Handle troystack:// deep links (from widgets)
      if (url.includes('troystack://chat')) {
        setCurrentScreen('TroyChat');
        return;
      }
      if (url.includes('troystack://voice')) {
        setCurrentScreen('TroyChat');
        return;
      }
      if (url.includes('troystack://scan')) {
        // getInitialURL and the url event can both deliver one tap.
        const now = Date.now();
        if (now - lastScanLinkAtRef.current < 2000) return;
        lastScanLinkAtRef.current = now;
        setCurrentScreen('MyStack');
        // Small delay to let screen mount, then offer the camera or the
        // library and say where the photo goes, like every other scan entry
        // point.
        setTimeout(() => {
          const scanPicker = fitAlertButtons(
            scanPickerButtons((source) => performScanRef.current?.(source)),
            Platform.OS,
          );
          Alert.alert('Scan Receipt', SCAN_SOURCE_MESSAGE, scanPicker.buttons, scanPicker.options);
        }, 500);
        return;
      }

      if (!url.includes('auth/reset-password')) return;

      try {
        // Supabase appends tokens as hash fragments: #access_token=...&refresh_token=...
        const hashIndex = url.indexOf('#');
        if (hashIndex !== -1) {
          const hash = url.substring(hashIndex + 1);
          const params = {};
          hash.split('&').forEach(pair => {
            const [key, value] = pair.split('=');
            if (key && value) params[decodeURIComponent(key)] = decodeURIComponent(value);
          });

          if (params.access_token && params.refresh_token) {
            await supabase.auth.setSession({
              access_token: params.access_token,
              refresh_token: params.refresh_token,
            });
          }
        }
      } catch (err) {
        if (__DEV__) console.log('Failed to parse reset password deep link:', err?.message);
      }

      setShowResetPasswordScreen(true);
    };

    const subscription = Linking.addEventListener('url', ({ url }) => handleDeepLink(url));
    Linking.getInitialURL().then(url => {
      if (url) handleDeepLink(url);
    });

    return () => subscription.remove();
  }, []);

  // Fetch scan status when RevenueCat user ID is available
  useEffect(() => {
    if (revenueCatUserId && !hasGold && !hasLifetimeAccess) {
      fetchScanStatus();
    }
  }, [revenueCatUserId, hasGold, hasLifetimeAccess]);

  // Load price alerts from local storage
  useEffect(() => {
    if (hasGold || hasLifetimeAccess) {
      fetchPriceAlerts();
    }
  }, [hasGold, hasLifetimeAccess]);

  // (Daily snapshot effect removed May 2026 — Today's Change now derives from
  // spotChange.{metal}.percent on each render, sharing a single source of truth
  // with the Live Spot cards and Troy's narrative. See compute block above.)

  // Auto-refresh spot prices every 1 minute (when app is active)
  // Track previous app state to detect foreground transitions
  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    let priceRefreshInterval = null;

    const startPriceRefresh = () => {
      // Clear any existing interval
      if (priceRefreshInterval) {
        clearInterval(priceRefreshInterval);
      }

      // Fetch prices every 60 seconds (1 minute) when app is active
      priceRefreshInterval = setInterval(() => {
        if (__DEV__) console.log('🔄 Auto-refreshing spot prices (1-min interval)...');
        fetchSpotPrices(true); // silent = true (no loading indicator)
      }, 60000); // 60,000ms = 1 minute
    };

    const stopPriceRefresh = () => {
      if (priceRefreshInterval) {
        clearInterval(priceRefreshInterval);
        priceRefreshInterval = null;
        if (__DEV__) console.log('⏸️  Paused auto-refresh (app in background)');
      }
    };

    // Listen to app state changes
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      const previousState = appStateRef.current;
      appStateRef.current = nextAppState;

      // App came to foreground from background/inactive
      if (nextAppState === 'active' && previousState !== 'active') {
        if (__DEV__) console.log('▶️  App came to foreground - fetching fresh prices immediately');
        // Prices from before a long time in the background aren't Live while
        // this fetch is out, and a clock set back while away can hide how
        // long that was. The reply turns Live back on when it lands.
        dropStaleLive({ liveAtRef: spotLiveAtRef, now: Date.now(), setLive: setSpotPricesLive, setBackDrops: true });
        // ALWAYS fetch fresh prices when app comes to foreground
        fetchSpotPrices(true).catch(err => {
          // Ignore AbortError, only log actual errors
          if (err?.name !== 'AbortError' && __DEV__) {
            if (__DEV__) console.error('Foreground price fetch failed:', err?.message);
          }
        });
        startPriceRefresh();
      } else if (nextAppState !== 'active') {
        // App went to background - stop auto-refresh
        stopPriceRefresh();
      }
    });

    // Start auto-refresh when component mounts (app is active)
    if (AppState.currentState === 'active') {
      startPriceRefresh();
    }

    // Cleanup on unmount
    return () => {
      stopPriceRefresh();
      subscription.remove();
    };
  }, []); // Empty dependency - set up once on mount

  // Free tier limit check
  const handleAddPurchase = () => openAddForm(null);

  // Opens the add form, on a starter pick's metal with the pick applied when
  // one was tapped on the Start your stack card.
  const openAddForm = (starter) => {
    const totalItems = silverItems.length + goldItems.length + platinumItems.length + palladiumItems.length;

    if (!hasGoldAccess && totalItems >= FREE_HOLDINGS_LIMIT) {
      // The free stack is full. The prompt names Gold's free trial only when
      // this account can get one, and opens the Gold screen on its plan.
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const prompt = holdingsLimitPrompt({ limit: FREE_HOLDINGS_LIMIT, trial: trialForPrompts });
      Alert.alert(prompt.title, prompt.message, [
        { text: 'Not now', style: 'cancel' },
        { text: prompt.action, onPress: () => openGoldScreen(trialForPrompts?.cycle) },
      ]);
    } else {
      // User can add more items
      resetForm();
      if (starter) {
        setMetalTab(starter.metal);
        setForm(p => applyQuickPick(p, starter.pick));
      } else if (metalTab === 'both' || metalTab === 'all') {
        // Ensure a valid metal is selected (not 'both') when adding new items
        setMetalTab('silver'); // Default to silver when adding from "All" view
      }
      setShowAddModal(true);
    }
  };

  // Tutorial completion handler
  const handleTutorialComplete = async () => {
    try {
      await AsyncStorage.setItem(SEEN_FIRST_LAUNCH_KEY, 'true');
      setShowTutorial(false);
    } catch (error) {
      if (__DEV__) console.error('Error saving tutorial status:', error);
      setShowTutorial(false);
    }
  };

  // Troy — persistent conversation API helpers
  const troyAPI = {
    async createConversation() {
      const res = await fetch(`${API_BASE_URL}/v1/troy/conversations`, {
        method: 'POST',
        headers: await withSession({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ userId: supabaseUser?.id || null })
      });
      return res.json();
    },
    async listConversations() {
      const res = await fetch(`${API_BASE_URL}/v1/troy/conversations?userId=${supabaseUser?.id || null}`, {
        headers: await withSession(),
      });
      return res.json();
    },
    async getConversation(conversationId) {
      const res = await fetch(`${API_BASE_URL}/v1/troy/conversations/${conversationId}?userId=${supabaseUser?.id || null}`, {
        headers: await withSession(),
      });
      return res.json();
    },
    async deleteConversation(conversationId) {
      const res = await fetch(`${API_BASE_URL}/v1/troy/conversations/${conversationId}?userId=${supabaseUser?.id || null}`, {
        method: 'DELETE',
        headers: await withSession(),
      });
      return res.json();
    },
    async sendMessage(conversationId, message, signal) {
      const res = await fetch(`${API_BASE_URL}/v1/troy/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: await withSession({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ userId: supabaseUser?.id || null, message }),
        signal,
      });
      return res.json();
    },
    // A guest has no account, so Troy answers through the visitor route and
    // keeps nothing. The chat so far rides along for context.
    async ask(message, history, signal) {
      const res = await fetch(`${API_BASE_URL}/v1/troy/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(guestAskBody(message, history)),
        signal,
      });
      const body = await res.json().catch(() => null);
      return readGuestAsk(res.status, body);
    },
    async askStatus() {
      const res = await fetch(`${API_BASE_URL}/v1/troy/ask/status`);
      if (!res.ok) return null;
      return guestQuota(await res.json().catch(() => null));
    },
  };

  // Stack Signal API
  const stackSignalAPI = {
    async fetchArticles(offset = 0, limit = 20) {
      const res = await fetch(`${API_BASE_URL}/v1/stack-signal?limit=${limit}&offset=${offset}`);
      return res.json();
    },
    async fetchDaily() {
      const res = await fetch(`${API_BASE_URL}/v1/stack-signal/latest`);
      return res.json();
    },
    async fetchArticle(slug) {
      const res = await fetch(`${API_BASE_URL}/v1/stack-signal/${slug}`);
      return res.json();
    },
  };

  const openStackSignal = async () => {
    setShowStackSignal(true);
    setStackSignalLoading(true);
    try {
      const [articlesRes, dailyRes] = await Promise.all([
        stackSignalAPI.fetchArticles(0, 20),
        stackSignalAPI.fetchDaily(),
      ]);
      if (__DEV__) console.log('📡 Stack Signal articles response:', JSON.stringify(articlesRes).slice(0, 300));
      if (__DEV__) console.log('📡 Stack Signal daily response:', JSON.stringify(dailyRes).slice(0, 300));
      const articles = articlesRes?.articles || (Array.isArray(articlesRes) ? articlesRes : []);
      const daily = dailyRes?.signal || (dailyRes?.id ? dailyRes : null);
      setStackSignalArticles(articles);
      // A failed or empty answer keeps the Signal already held, so Today's card doesn't lose it
      if (daily) setStackSignalDaily(daily);
    } catch (err) {
      if (__DEV__) console.log('Stack Signal load error:', err.message);
    } finally {
      setStackSignalLoading(false);
    }
  };

  const fetchStackSignalData = async () => {
    try {
      const [articlesRes, dailyRes] = await Promise.all([
        stackSignalAPI.fetchArticles(0, 20),
        stackSignalAPI.fetchDaily(),
      ]);
      const articles = articlesRes?.articles || (Array.isArray(articlesRes) ? articlesRes : []);
      const daily = dailyRes?.signal || (dailyRes?.id ? dailyRes : null);
      setStackSignalArticles(articles);
      // A failed or empty answer keeps the Signal already held, so Today's card doesn't lose it
      if (daily) setStackSignalDaily(daily);
    } catch (err) {
      if (__DEV__) console.log('Stack Signal data fetch error:', err.message);
    }
  };

  const refreshStackSignal = async () => {
    setStackSignalRefreshing(true);
    try {
      const [articlesRes, dailyRes] = await Promise.all([
        stackSignalAPI.fetchArticles(0, 20),
        stackSignalAPI.fetchDaily(),
      ]);
      const articles = articlesRes?.articles || (Array.isArray(articlesRes) ? articlesRes : []);
      const daily = dailyRes?.signal || (dailyRes?.id ? dailyRes : null);
      setStackSignalArticles(articles);
      // A failed or empty answer keeps the Signal already held, so Today's card doesn't lose it
      if (daily) setStackSignalDaily(daily);
    } catch (err) {
      if (__DEV__) console.log('Stack Signal refresh error:', err.message);
    } finally {
      setStackSignalRefreshing(false);
    }
  };

  const loadMoreStackSignal = async () => {
    if (stackSignalLoading || stackSignalRefreshing) return;
    try {
      const moreRes = await stackSignalAPI.fetchArticles(stackSignalArticles.length, 20);
      const moreArticles = moreRes?.articles || (Array.isArray(moreRes) ? moreRes : []);
      if (moreArticles.length > 0) {
        setStackSignalArticles(prev => [...prev, ...moreArticles]);
      }
    } catch (err) {
      if (__DEV__) console.log('Stack Signal load more error:', err.message);
    }
  };

  // --- Signal social engagement helpers ---
  const recordArticleView = async (articleId) => {
    try {
      const body = supabaseUser?.id
        ? { userId: supabaseUser.id }
        : { deviceId: await getDeviceId() };
      const res = await fetch(`${API_BASE_URL}/v1/articles/${articleId}/view`, {
        method: 'POST',
        headers: await withSession({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.view_count !== undefined) {
        setStackSignalArticles(prev => prev.map(a =>
          a.id === articleId ? { ...a, view_count: data.view_count } : a
        ));
      }
    } catch (e) { /* silent */ }
  };

  const toggleArticleLike = async (articleId) => {
    if (!supabaseUser?.id) {
      setShowAuthScreen(true);
      return;
    }
    // Optimistic update
    setLikedArticles(prev => {
      const cur = prev[articleId] || { liked: false, count: 0 };
      return { ...prev, [articleId]: { liked: !cur.liked, count: cur.count + (cur.liked ? -1 : 1) } };
    });
    try {
      const res = await fetch(`${API_BASE_URL}/v1/articles/${articleId}/like`, {
        method: 'POST',
        headers: await withSession({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ userId: supabaseUser.id }),
      });
      const data = await res.json();
      if (data.like_count !== undefined) {
        setLikedArticles(prev => ({ ...prev, [articleId]: { liked: data.liked, count: data.like_count } }));
      }
    } catch (e) {
      // Revert optimistic update
      setLikedArticles(prev => {
        const cur = prev[articleId] || { liked: false, count: 0 };
        return { ...prev, [articleId]: { liked: !cur.liked, count: cur.count + (cur.liked ? -1 : 1) } };
      });
    }
  };

  const fetchArticleLikeStatus = async (articleId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/v1/articles/${articleId}/likes?userId=${supabaseUser?.id || ''}`, {
        headers: await withSession(),
      });
      const data = await res.json();
      if (data.like_count !== undefined) {
        setLikedArticles(prev => ({ ...prev, [articleId]: { liked: !!data.user_liked, count: data.like_count } }));
      }
    } catch (e) { /* silent */ }
  };

  const handleShareArticle = async (article) => {
    try {
      const commentary = article.troy_commentary || article.troy_one_liner || article.summary || '';
      const preview = commentary.length > 200 ? commentary.substring(0, 200).replace(/\s+\S*$/, '') + '...' : commentary;
      const shareMessage = `${article.title}\n\n${preview}\n\nPowered by Troy \u2014 TroyStack\nhttps://www.troystack.com`;
      await Share.share({
        message: shareMessage,
        ...(Platform.OS === 'ios' && { url: 'https://www.troystack.com' }),
      });
    } catch (error) {
      if (__DEV__) console.log('Share error:', error);
    }
  };

  const openTroyChat = async () => {
    setTroyLoading(true);
    try {
      const result = await troyAPI.listConversations();
      const conversations = result?.conversations || (Array.isArray(result) ? result : []);
      setTroyConversations(conversations);
      if (conversations.length > 0) {
        await loadConversation(conversations[0].id);
      } else {
        setActiveConversationId(null);
        setTroyMessages([]);
      }
    } catch (e) {
      console.error('Failed to load Troy conversations:', e);
      setTroyConversations([]);
      setActiveConversationId(null);
      setTroyMessages([]);
    }
    setTroyLoading(false);
  };

  const loadConversation = async (conversationId) => {
    const session = ++troySessionRef.current;
    // Another chat doesn't hold the answer the free week offer was waiting on.
    setTroyAnswered(false);
    setTroyLoading(true);
    try {
      const data = await troyAPI.getConversation(conversationId);
      if (troySessionRef.current !== session) return;
      setActiveConversationId(conversationId);
      setTroyMessages(data.messages || []);
    } catch (e) {
      console.error('Failed to load conversation:', e);
    }
    if (troySessionRef.current === session) setTroyLoading(false);
  };

  // Troy's questions for the day are used up. Said the way troystack.ai's
  // limit card says it, and only an account known to be free is pitched Gold.
  const showTroyLimit = (quota) => {
    const prompt = troyLimitPrompt({ quota, plan: planForPrompts, trial: trialForPrompts });
    Alert.alert(prompt.title, prompt.message, prompt.action ? [
      { text: 'Not now', style: 'cancel' },
      { text: prompt.action, onPress: () => openGoldScreen(trialForPrompts?.cycle) },
    ] : undefined);
  };

  // A guest's questions are used up. The way on is a free account.
  const showGuestTroyLimit = (quota) => {
    const prompt = guestLimitPrompt(quota);
    Alert.alert(prompt.title, prompt.message, [
      { text: 'Not now', style: 'cancel' },
      { text: prompt.action, onPress: () => disableGuestMode() },
    ]);
  };

  const startNewConversation = () => {
    // Drop any send or load still in flight so it can't refill this chat.
    troySessionRef.current += 1;
    // The free week offer waits on an answer on screen, and a new chat has none.
    setTroyAnswered(false);
    if (troyAbortRef.current) {
      troyAbortRef.current.abort();
      troyAbortRef.current = null;
    }
    autoPlayNextResponseRef.current = false;
    setTroyLoading(false);
    setActiveConversationId(null);
    setTroyMessages([]);
  };

  // Home entry into Troy. Starts a fresh conversation and switches to the chat;
  // the effect below sends once that state has rendered. Sending in the same
  // tick would reuse the previous conversation id captured by this closure.
  const [pendingTroyPrompt, setPendingTroyPrompt] = useState(null);
  const askTroyFromHome = (text) => {
    startNewConversation();
    setPendingTroyPrompt(text || null);
    setCurrentScreen('TroyChat');
  };

  const deleteConversation = async (conversationId) => {
    try {
      await troyAPI.deleteConversation(conversationId);
      setTroyConversations(prev => prev.filter(c => c.id !== conversationId));
      if (activeConversationId === conversationId) {
        setActiveConversationId(null);
        setTroyMessages([]);
        setTroyAnswered(false);
      }
    } catch (e) {
      console.error('Failed to delete conversation:', e);
    }
  };

  // resetAudioMode removed — playAndRecord category handles both, no toggling needed

  // Tear down the current Troy-voice playback (TrackPlayer) and clean its cache
  // file. Called from playTroyVoice (when starting a new playback), from
  // stopTroyAudio (when user explicitly stops), and from startVoiceRecording
  // (which stops playback before recording). Function name kept stable to avoid
  // churn at its call sites — including the untouched recording path.
  const unloadCurrentTroySound = async () => {
    const fileUri = currentSoundFileRef.current;
    currentSoundFileRef.current = null;
    try {
      await TrackPlayer.stop();
      await TrackPlayer.reset();
    } catch {}
    if (fileUri) {
      FileSystem.deleteAsync(fileUri, { idempotent: true }).catch(() => {});
    }
  };

  // Stop Troy's TTS playback
  const stopTroyAudio = async () => {
    await unloadCurrentTroySound();
    setPlayingMessageId(null);
    setIsPaused(false);
  };

  // Sets voiceState ('idle' | 'recording' | 'transcribing', declared with the
  // Troy state above) and logs the change
  const setVoiceStateLog = (newState) => {
    console.log('[Voice] voiceState →', newState);
    setVoiceState(newState);
  };

  const startVoiceRecording = async () => {
    // AI consent gate — first time the user initiates a Troy interaction. Stash the intended
    // recording start and open the blocking consent modal instead of recording.
    if (!aiConsentGivenRef.current) {
      pendingTroyActionRef.current = () => startVoiceRecording();
      setShowAiConsentModal(true);
      return;
    }
    // Speech to text needs an account on the server, so a guest types instead.
    if (!supabaseUser) {
      Alert.alert('Troy', 'Asking Troy out loud needs a free account. You can still type your question.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Create a free account', onPress: () => disableGuestMode() },
      ]);
      return;
    }
    // In-flight start lock: prevent concurrent starts from a fast double-tap.
    // Without this, a second tap can throw on Audio.Recording creation while
    // the first recording is still active, and the catch block would flip
    // allowsRecordingIOS back to false mid-recording — truncating the capture.
    if (recordingStartInFlightRef.current) {
      console.log('[Voice] START: ignored — start already in flight');
      return;
    }
    recordingStartInFlightRef.current = true;
    try {
    if (voiceState !== 'idle') return;
    try {
      console.log('[Voice] START: Requesting permission');
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Allow microphone access to talk to Troy.');
        return;
      }

      // Stop any active playback before recording
      console.log('[Voice] START: Stopping playback');
      await unloadCurrentTroySound();
      setPlayingMessageId(null);
      setIsPaused(false);

      // Flip session into recording mode. allowsRecordingIOS true is REQUIRED for Audio.Recording to capture input.
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        interruptionModeIOS: InterruptionModeIOS.DoNotMix,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      }).catch((e) => { console.log('[Voice] setAudioModeAsync (record) failed:', e?.message); });

      console.log('[Voice] START: Creating recording');
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync({
        android: Audio.RecordingOptionsPresets.HIGH_QUALITY.android,
        ios: {
          ...Audio.RecordingOptionsPresets.HIGH_QUALITY.ios,
          extension: '.m4a',
          outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
          audioQuality: Audio.IOSAudioQuality.HIGH,
          sampleRate: 44100,
          numberOfChannels: 1,
          bitRate: 128000,
        },
        web: {},
        isMeteringEnabled: true,
      });
      await recording.startAsync();

      currentRecordingRef.current = recording;
      recordingStartTimeRef.current = Date.now();
      silenceStartRef.current = null;
      setIsRecording(true);
      setVoiceStateLog('recording');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      console.log('[Voice] START: Recording active');

      // Silence detection — auto-stop after 2s of silence (skip first 500ms)
      console.log('[Voice] Silence timer started');
      silenceTimerRef.current = setInterval(async () => {
        if (!currentRecordingRef.current) { clearInterval(silenceTimerRef.current); silenceTimerRef.current = null; return; }
        const elapsed = Date.now() - recordingStartTimeRef.current;
        if (elapsed < 500) return;
        try {
          const status = await currentRecordingRef.current.getStatusAsync();
          if (!status.isRecording) { clearInterval(silenceTimerRef.current); silenceTimerRef.current = null; return; }
          console.log('[Voice] Silence poll - metering:', status.metering, 'elapsed:', elapsed);
          if (status.metering !== undefined && status.metering < -40) {
            if (!silenceStartRef.current) {
              silenceStartRef.current = Date.now();
            } else if (Date.now() - silenceStartRef.current > 2000) {
              console.log('[Voice] AUTO-STOP: Silence detected');
              stopVoiceRecording();
            }
          } else {
            silenceStartRef.current = null;
          }
        } catch (e) { console.log('[Voice] Silence poll error:', e.message); }
      }, 300);

      // 15-second max safety net
      maxRecordTimerRef.current = setTimeout(() => {
        console.log('[Voice] AUTO-STOP: Max duration (15s)');
        stopVoiceRecording();
      }, 15000);

    } catch (error) {
      // Only restore playback mode if there's no active recording. With the
      // start lock above, this is defense-in-depth — covers any future code
      // path that could throw mid-recording without going through stopVoiceRecording.
      if (!currentRecordingRef.current) {
        // Settle the session back to playAndRecord (allowsRecordingIOS: true) so it
        // AGREES with TrackPlayer's category and never thrashes to a playback-only
        // category. Speaker routing now comes from RNTP's defaultToSpeaker, not from
        // this call. (Was allowsRecordingIOS: false, needed only by the retired
        // expo-av Audio.Sound playback path.)
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
          staysActiveInBackground: true,
          interruptionModeIOS: InterruptionModeIOS.DoNotMix,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        }).catch((e) => { console.log('[Voice] setAudioModeAsync (session settle) failed:', e?.message); });
      } else {
        console.log('[Voice] START ERROR but recording is active — leaving session in record mode');
      }
      console.log('[Voice] START ERROR:', error.message, error.stack);
      Alert.alert('Recording Error', error.message || 'Could not start recording');
      setIsRecording(false);
      setVoiceStateLog('idle');
      currentRecordingRef.current = null;
      recordingStartTimeRef.current = null;
    }
    } finally {
      recordingStartInFlightRef.current = false;
    }
  };

  const stopVoiceRecording = async () => {
    console.log('[Voice] STOP: Entered');

    // Clean up all timers first
    if (silenceTimerRef.current) { clearInterval(silenceTimerRef.current); silenceTimerRef.current = null; }
    silenceStartRef.current = null;
    if (maxRecordTimerRef.current) { clearTimeout(maxRecordTimerRef.current); maxRecordTimerRef.current = null; }

    const recording = currentRecordingRef.current;
    currentRecordingRef.current = null;

    if (!recording) {
      console.log('[Voice] STOP: No recording');
      setIsRecording(false);
      setVoiceStateLog('idle');
      return;
    }

    // Check minimum hold duration — discard accidental taps
    const holdDuration = Date.now() - (recordingStartTimeRef.current || 0);
    recordingStartTimeRef.current = null;

    if (holdDuration < 500) {
      console.log('[Voice] STOP: Too short (' + holdDuration + 'ms), discarding');
      try { await recording.stopAndUnloadAsync(); } catch {}
      // Settle the session back to playAndRecord (allowsRecordingIOS: true) so it
      // AGREES with TrackPlayer's category and never thrashes to a playback-only
      // category. Speaker routing now comes from RNTP's defaultToSpeaker, not from
      // this call. (Was allowsRecordingIOS: false, needed only by the retired
      // expo-av Audio.Sound playback path.)
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        interruptionModeIOS: InterruptionModeIOS.DoNotMix,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      }).catch((e) => { console.log('[Voice] setAudioModeAsync (session settle) failed:', e?.message); });
      setIsRecording(false);
      setVoiceStateLog('idle');
      return;
    }

    // Transition to transcribing
    setIsRecording(false);
    setVoiceStateLog('transcribing');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      await recording.stopAndUnloadAsync();
      // Settle the session back to playAndRecord (allowsRecordingIOS: true) so it
      // AGREES with TrackPlayer's category and never thrashes to a playback-only
      // category. Speaker routing now comes from RNTP's defaultToSpeaker, not from
      // this call. (Was allowsRecordingIOS: false, needed only by the retired
      // expo-av Audio.Sound playback path.)
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        interruptionModeIOS: InterruptionModeIOS.DoNotMix,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      }).catch((e) => { console.log('[Voice] setAudioModeAsync (session settle) failed:', e?.message); });
      const uri = recording.getURI();
      console.log('[Voice] STOP: URI:', uri);

      const formData = new FormData();
      formData.append('audio', { uri, type: 'audio/m4a', name: 'recording.m4a' });
      formData.append('userId', supabaseUser?.id || 'anonymous');
      console.log('[Voice] STOP: Sending to transcribe');

      const response = await fetch(`${API_BASE_URL}/v1/troy/transcribe`, {
        method: 'POST',
        headers: await withSession(),
        body: formData,
      });
      console.log('[Voice] STOP: Transcribe status:', response.status);

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        setVoiceStateLog('idle');
        if (response.status === 429) {
          Alert.alert('Voice Limit', error.message || 'Daily voice limit reached. Upgrade to Gold for more.');
          return;
        }
        throw new Error(error.error || 'Transcription failed');
      }

      const { text } = await response.json();
      console.log('[Voice] STOP: Transcribed:', text);

      setVoiceStateLog('idle');

      if (text && text.trim()) {
        setTroyInputText(text.trim());
        setTimeout(() => {
          setTroyInputText('');
          autoPlayNextResponseRef.current = true;
          sendTroyMessage(text.trim());
        }, 300);
      } else {
        Alert.alert('Could not hear you', 'Try speaking again, closer to the mic.');
      }
    } catch (error) {
      // Settle the session back to playAndRecord (allowsRecordingIOS: true) so it
      // AGREES with TrackPlayer's category and never thrashes to a playback-only
      // category. Speaker routing now comes from RNTP's defaultToSpeaker, not from
      // this call. (Was allowsRecordingIOS: false, needed only by the retired
      // expo-av Audio.Sound playback path.)
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        interruptionModeIOS: InterruptionModeIOS.DoNotMix,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      }).catch((e) => { console.log('[Voice] setAudioModeAsync (session settle) failed:', e?.message); });
      console.log('[Voice] STOP ERROR:', error.message, error.stack);
      setIsRecording(false);
      setVoiceStateLog('idle');
      currentRecordingRef.current = null;
      Alert.alert('Error', 'Voice transcription failed. Try again.');
    }
  };

  // auto is true when the answer plays by itself after a voice question, so a
  // free account isn't shown a Gold prompt it didn't ask for.
  const playTroyVoice = async (text, messageId, { auto = false } = {}) => {
    // Stop if already playing this message
    if (playingMessageId === messageId) {
      await stopTroyAudio();
      return;
    }

    // Troy's voice needs an account on the server, Gold or not, so a guest is
    // asked for a free account instead of being offered Gold's trial, whatever
    // the reply's length
    if (!supabaseUser) {
      if (!auto) {
        Alert.alert('Troy', "Hearing Troy's answers out loud needs a free account.", [
          { text: 'Not now', style: 'cancel' },
          { text: 'Create a free account', onPress: () => disableGuestMode() },
        ]);
      }
      return;
    }

    // Skip TTS for empty, error, or very short responses
    if (!text || text.length < 20 || text === 'No response') {
      return;
    }

    // Unload any existing sound + clean its cache file before starting a new one
    await unloadCurrentTroySound();

    // Track this invocation's cache file URI in a function-local variable so the
    // catch block cleans up THIS invocation's file specifically — never reads
    // currentSoundFileRef, which may have been replaced by a newer overlapping
    // playTroyVoice call by the time this function's catch runs.
    let invocationFileUri = null;

    // [voice] diagnostic timing instrumentation (chore PR; remove after the
    // bottleneck is identified). Manual Date.now() deltas — no console.time.
    // Declared outside the try block so the catch path can log partial
    // timings; null entries indicate which step threw.
    const t0 = Date.now();
    let tFetch = null;
    let tArrayBuffer = null;
    let tWrite = null;
    let tCreateAsync = null;

    try {
      let truncatedText = text.substring(0, 4000);
      // If the slice split a surrogate pair, drop the unpaired high surrogate —
      // encodeURIComponent throws URIError on lone surrogates.
      const lastCode = truncatedText.charCodeAt(truncatedText.length - 1);
      if (lastCode >= 0xD800 && lastCode <= 0xDBFF) {
        truncatedText = truncatedText.substring(0, truncatedText.length - 1);
      }
      const userId = supabaseUser?.id || 'anonymous';

      console.log(`[Audio] Fetching TTS bytes... (text length: ${truncatedText.length})`);
      setPlayingMessageId(messageId);
      setIsPaused(false);

      // Fetch the audio bytes and write to a local file. AVPlayer (iOS's
      // streaming backend) loads remote URIs but does not reliably render
      // them to any output route — symptom: pill timer ticks, didJustFinish
      // fires, no audio heard. AVAudioPlayer (iOS's local-file backend)
      // does not have this failure mode. v3.0.0 used this pattern; the
      // Audio.Sound migration switched to streaming and broke voice.
      const response = await fetch(`${API_BASE_URL}/v1/troy/speak`, {
        method: 'POST',
        headers: await withSession({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ text: truncatedText, userId }),
      });
      tFetch = Date.now();
      if (!response.ok) {
        // A 403 means the server's record has no Gold for the account and a
        // 429 Voice limit reached means the day's voice uses, spoken questions
        // and answers together, are used up. Neither is a connection problem,
        // so each gets its own message. Anything else keeps the error below.
        const body = await response.json().catch(() => ({}));
        const failure = speakFailure(response.status, body);
        if (failure !== 'error') {
          setPlayingMessageId(null);
          setIsPaused(false);
          if (failure === 'limit') {
            const limitPrompt = listenLimitPrompt(body?.limit);
            Alert.alert(limitPrompt.title, limitPrompt.message);
          } else {
            // Only an account known to be free is pitched Gold. One that pays,
            // here or on the web, or can't be checked yet gets a plain note:
            // the server may not have caught up with a plan the app can see.
            const prompt = listenRefusedPrompt(planForPrompts, trialForPrompts, { auto });
            if (prompt?.action) {
              Alert.alert(prompt.title, prompt.message, [
                { text: 'Not now', style: 'cancel' },
                { text: prompt.action, onPress: () => openGoldScreen(trialForPrompts?.cycle) },
              ]);
            } else if (prompt) {
              Alert.alert(prompt.title, prompt.message);
            }
          }
          return;
        }
        throw new Error(`TTS fetch failed: ${response.status}`);
      }
      const arrayBuffer = await response.arrayBuffer();
      tArrayBuffer = Date.now();

      // Direct binary write via expo-file-system's modern File/Paths API.
      // Replaces a base64 round-trip that was the dominant mobile-side latency:
      // a 200KB JS-side encode (Hermes string concat is O(n²)-ish) followed by
      // a 270KB bridge text serialization that the native side base64-decoded
      // back to bytes before writing. file.write(Uint8Array) ships bytes
      // straight to disk — no encoding, no bridge text round-trip.
      // See mobile-app/voice-latency-analysis-recon.md §3-§4.
      const file = new File(Paths.cache, `troy-voice-${messageId}-${Date.now()}.mp3`);
      file.write(new Uint8Array(arrayBuffer));
      invocationFileUri = file.uri;
      currentSoundFileRef.current = invocationFileUri;
      livePlaybackStartedRef.current = false;
      tWrite = Date.now();

      console.log('[Audio] Loading local file via TrackPlayer:', invocationFileUri);

      // Play the LOCAL file via TrackPlayer (enables lock-screen / Control Center
      // / Dynamic Island controls + Now Playing metadata). HARD RULE: TrackPlayer
      // is given the local fileUri, NEVER the remote /v1/troy/speak URL — a remote
      // URL puts iOS on the AVPlayer streaming path, which reproduces the PR #17
      // "timer ticks, didJustFinish fires, but no audio" silence bug. The local
      // file uses AVAudioPlayer, which renders reliably.
      await initTrackPlayer();          // re-assert RNTP session/options before play (matches ef740da)
      await TrackPlayer.reset();
      await TrackPlayer.add({
        id: String(messageId),
        url: invocationFileUri,
        title: 'Troy',
        artist: 'TroyStack',
        artwork: Image.resolveAssetSource(require('./assets/icon.png')).uri,
      });
      await TrackPlayer.setVolume(1.0);
      await TrackPlayer.play();
      livePlaybackStartedRef.current = true;
      tCreateAsync = Date.now();
      // End-of-playback cleanup (clear playing state + delete the cache file) is
      // handled by the Event.PlaybackQueueEnded listener registered in initTrackPlayer.
      console.log('[Audio] Playing local file via TrackPlayer');

      // [voice] diagnostic timing summary — remove after the bottleneck is identified.
      const successTimings = {
        'voice:fetch': tFetch - t0,
        'voice:arrayBuffer': tArrayBuffer - tFetch,
        'voice:write': tWrite - tArrayBuffer,
        'voice:createAsync': tCreateAsync - tWrite,
        'voice:total': tCreateAsync - t0,
      };
      console.log('[voice] timings:', successTimings);
      recordVoiceTiming(successTimings);

    } catch (error) {
      // [voice] diagnostic timing summary on the error path — null entries
      // indicate which step threw. Logged FIRST so a thrown cleanup-handler
      // doesn't lose the timing signal.
      const errorTimings = {
        'voice:fetch': tFetch !== null ? tFetch - t0 : null,
        'voice:arrayBuffer': (tFetch !== null && tArrayBuffer !== null) ? tArrayBuffer - tFetch : null,
        'voice:write': (tArrayBuffer !== null && tWrite !== null) ? tWrite - tArrayBuffer : null,
        'voice:createAsync': (tWrite !== null && tCreateAsync !== null) ? tCreateAsync - tWrite : null,
        'voice:elapsed': Date.now() - t0,
      };
      console.log('[voice] timings (error path):', errorTimings);
      recordVoiceTiming(errorTimings);

      // Clean up THIS invocation's cache file (if we got far enough to write one).
      // Use the function-local invocationFileUri — never read currentSoundFileRef
      // here, because an overlapping newer playTroyVoice call may have updated
      // the global ref to point at a different (active) playback's file.
      if (invocationFileUri) {
        FileSystem.deleteAsync(invocationFileUri, { idempotent: true }).catch(() => {});
        // Only clear the global ref if it still points at OUR file. If a newer
        // playback has taken over, leave the global ref alone — it correctly
        // points at the active playback.
        if (currentSoundFileRef.current === invocationFileUri) {
          currentSoundFileRef.current = null;
        }
      }
      const msg = error?.message || String(error);
      console.log('[Audio] TTS error for message', messageId, ':', msg);
      setPlayingMessageId(null);
      setIsPaused(false);
      // The next playTroyVoice or stopTroyAudio call resets TrackPlayer and clears
      // any lingering file ref via unloadCurrentTroySound, so we don't force it here.
      const isNetwork = /network|fetch|connection|timeout|unreachable|load/i.test(msg);
      if (isNetwork) {
        Alert.alert('Voice Unavailable', 'Could not reach the voice service. Check your connection and try again.');
      }
    }
  };

  const stopTroyGeneration = () => {
    if (troyAbortRef.current) {
      troyAbortRef.current.abort();
      troyAbortRef.current = null;
    }
    setTroyLoading(false);
    console.log('[Troy] Generation stopped by user');
  };

  // Persist AI consent, update gate, close the modal, then replay the stashed action
  // exactly as the user originally intended (send the typed/chip text, or start recording).
  const acceptAiConsent = async () => {
    const consent = { version: 1, acceptedAt: new Date().toISOString() };
    try {
      await AsyncStorage.setItem('ai_consent', JSON.stringify(consent));
    } catch (e) {
      if (__DEV__) console.error('Failed to persist ai_consent:', e?.message || e);
    }
    // Update the ref synchronously so the replayed handler's guard sees consent as given
    // (state updates are async and the replayed closure would otherwise read the old value).
    aiConsentGivenRef.current = true;
    setAiConsentGiven(true);
    setShowAiConsentModal(false);
    const pending = pendingTroyActionRef.current;
    pendingTroyActionRef.current = null;
    if (pending) {
      try { pending(); } catch (e) { if (__DEV__) console.error('Pending Troy action failed:', e?.message || e); }
    }
  };

  // Report one of Troy's replies. Google Play asks generative AI apps for a
  // way to flag offensive content without leaving the app (src/utils/troyReport.js).
  const reportTroyReply = (message) => {
    Alert.alert(
      'Report this reply',
      "What's wrong with it? We review every report.",
      [
        ...REPORT_REASONS.map(({ key, label }) => ({
          text: label,
          onPress: async () => {
            let token = null;
            try {
              const { data } = await supabase.auth.getSession();
              token = data?.session?.access_token || null;
            } catch {}
            const result = await sendTroyReport({
              apiBase: API_BASE_URL,
              token,
              userId: supabaseUser?.id,
              conversationId: activeConversationId,
              message,
              reason: key,
            });
            if (result === 'sent') {
              Alert.alert('Thanks', 'We got your report and will review this reply.');
            } else {
              Alert.alert(
                'Report by email',
                "We couldn't send the report from here. Your email app can send it to support with the reply attached.",
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Open Email',
                    onPress: () => {
                      const report = { message, reason: key, conversationId: activeConversationId };
                      Linking.openURL(reportEmailUrl(report)).catch(() => {
                        // No email app opened, so the report is copied and
                        // the address shown, and it isn't lost.
                        Clipboard.setString(reportText(report));
                        Alert.alert('Report copied', `No email app opened. The report is copied, so you can paste it in an email to ${SUPPORT_EMAIL}.`);
                      });
                    },
                  },
                ]
              );
            }
          },
        })),
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const sendTroyMessage = async (messageText) => {
    if (__DEV__) console.log('💬 [Troy] sendTroyMessage called, messageText:', messageText ? messageText.substring(0, 50) : '(from input)', 'troyLoading:', troyLoading, 'activeConversationId:', activeConversationId);
    const text = (messageText || troyInputText).trim();
    if (!text || troyLoading) {
      if (__DEV__) console.log('💬 [Troy] Early exit: text empty?', !text, 'troyLoading?', troyLoading);
      return;
    }

    // AI consent gate — first time the user initiates a Troy interaction. Stash the intended
    // send (preserving the original argument so input-clearing behavior is identical on replay)
    // and open the blocking consent modal instead of sending.
    if (!aiConsentGivenRef.current) {
      pendingTroyActionRef.current = () => sendTroyMessage(messageText);
      setShowAiConsentModal(true);
      return;
    }

    if (!supabaseUser) {
      await sendGuestTroyMessage(text, !messageText);
      return;
    }

    // Daily limit check. Free gets 3 a day here. Gold and Lifetime aren't
    // capped in the app, but the server stops them at 30 a day
    // (GOLD_DAILY_LIMIT in the API's troy-chat.js).
    // Check both RevenueCat state (hasGoldAccess) and Supabase tier (userTier) as backup
    const isPaidUser = hasGoldAccess || userTier === 'gold' || userTier === 'lifetime' || hasLifetimeAccess;
    console.log('[Troy] Tier check:', { hasGold, hasLifetimeAccess, hasGoldAccess, userTier, isPaidUser, questions: advisorQuestionsToday });
    if (!isPaidUser && advisorQuestionsToday >= TROY_FREE_LIMIT) {
      showTroyLimit({ questionsLimit: TROY_FREE_LIMIT });
      return;
    }

    if (!messageText) setTroyInputText('');

    const session = troySessionRef.current;
    let convId = activeConversationId;

    // If no active conversation, create one first
    if (!convId) {
      if (__DEV__) console.log('💬 [Troy] No active conversation, creating one...');
      try {
        const newConv = await troyAPI.createConversation();
        if (troySessionRef.current !== session) return;
        if (__DEV__) console.log('💬 [Troy] Created conversation:', newConv?.id, 'error:', newConv?.error);
        // No id means the server refused or failed, so don't post to /conversations/undefined
        if (!newConv?.id) {
          if (!messageText) setTroyInputText(text);
          Alert.alert('Troy', typeof newConv?.error === 'string' && newConv.error ? newConv.error : "Couldn't start a conversation. Try again.");
          return;
        }
        convId = newConv.id;
        setActiveConversationId(convId);
        setTroyConversations(prev => [newConv, ...prev]);
      } catch (e) {
        console.error('💬 [Troy] Failed to create conversation:', e);
        return;
      }
    }

    if (__DEV__) console.log('💬 [Troy] Sending to convId:', convId, 'API:', `${API_BASE_URL}/v1/troy/conversations/${convId}/messages`);

    // Optimistically add user message to the UI
    const tempUserMsg = { id: 'temp-' + Date.now(), role: 'user', content: text, created_at: new Date().toISOString() };
    // Animate the new message in
    const userAnim = new Animated.Value(0);
    messageAnimsRef.current.set(tempUserMsg.id, userAnim);
    setTroyMessages(prev => [...prev, tempUserMsg]);
    Animated.spring(userAnim, { toValue: 1, damping: 15, stiffness: 200, useNativeDriver: true }).start();

    // Show typing indicator
    setTroyLoading(true);

    // Update daily count (Gold/Lifetime: soft cap at 200 for logging only)
    const newCount = advisorQuestionsToday + 1;
    setAdvisorQuestionsToday(newCount);
    if (hasGoldAccess && newCount >= 200) {
      console.log(`⚠️ [Troy] Gold user hit soft cap: ${newCount} messages today`);
    }
    AsyncStorage.setItem('stack_advisor_count', JSON.stringify({ date: new Date().toDateString(), count: newCount }));

    try {
      troyAbortRef.current = new AbortController();
      const response = await troyAPI.sendMessage(convId, text, troyAbortRef.current.signal);
      if (troySessionRef.current !== session) return;
      troyAbortRef.current = null;
      if (__DEV__) console.log('🧠 [Troy] Response keys:', Object.keys(response), 'preview:', response.preview, 'message?.id:', response.message?.id, 'error:', response.error);

      // The day's questions are used up on the server's count, which the
      // webapp shares, so it can come before the phone's own count does.
      if (isQuotaRefusal(response)) {
        setTroyMessages(prev => prev.filter(m => m.id !== tempUserMsg.id));
        setTroyLoading(false);
        // No answer is coming, so a spoken question's autoplay is dropped, and
        // the question, typed or spoken, goes back in the box to ask again.
        autoPlayNextResponseRef.current = false;
        setTroyInputText(text);
        showTroyLimit(response);
        return;
      }

      // Handle API error responses (e.g. profanity filter, server error)
      if (response.error && !response.message?.content) {
        console.log('[Troy] API returned error:', response.error);
        setTroyMessages(prev => prev.filter(m => m.id !== tempUserMsg.id));
        Alert.alert('Troy', response.error || "Couldn't respond. Try again.");
        setTroyLoading(false);
        troyAbortRef.current = null;
        return;
      }

      // Replace temp message with real one and add Troy's response
      const responseContent = response.message?.content || response.response || '';
      if (!responseContent.trim()) {
        console.log('[Troy] Empty response');
        setTroyMessages(prev => prev.filter(m => m.id !== tempUserMsg.id));
        Alert.alert('Troy', "Couldn't respond. Try again.");
        setTroyLoading(false);
        troyAbortRef.current = null;
        return;
      }

      const assistantMsg = {
        ...(response.message || { id: 'fallback-' + Date.now(), role: 'assistant', content: responseContent, created_at: new Date().toISOString() }),
        preview: response.preview || null,
      };
      const realUserId = 'user-' + Date.now();
      // Animate assistant message in
      const assistAnim = new Animated.Value(0);
      messageAnimsRef.current.set(assistantMsg.id, assistAnim);
      // Transfer user message animation from temp to real id
      messageAnimsRef.current.set(realUserId, messageAnimsRef.current.get(tempUserMsg.id));
      messageAnimsRef.current.delete(tempUserMsg.id);

      setTroyMessages(prev => {
        const withoutTemp = prev.filter(m => m.id !== tempUserMsg.id);
        return [...withoutTemp,
          { id: realUserId, role: 'user', content: text, created_at: tempUserMsg.created_at },
          assistantMsg
        ];
      });
      Animated.spring(assistAnim, { toValue: 1, damping: 15, stiffness: 200, useNativeDriver: true }).start();
      setTroyAnswered(true);

      // Update conversation title if it changed (first message auto-titles)
      if (response.title) {
        setTroyConversations(prev => prev.map(c =>
          c.id === convId ? { ...c, title: response.title, updated_at: new Date().toISOString() } : c
        ));
      }

      // Auto-play Troy's voice response after voice input — immediate, no delay
      if (autoPlayNextResponseRef.current && assistantMsg.content && assistantMsg.id) {
        autoPlayNextResponseRef.current = false;
        playTroyVoice(assistantMsg.content, assistantMsg.id, { auto: true });
      }
    } catch (e) {
      if (troySessionRef.current !== session) return;
      troyAbortRef.current = null;
      autoPlayNextResponseRef.current = false;
      if (e.name === 'AbortError') {
        console.log('[Troy] Generation stopped by user');
        return;
      }
      console.error('Failed to send message:', e);
      setTroyMessages(prev => prev.filter(m => m.id !== tempUserMsg.id));
      Alert.alert('Error', 'Failed to send message. Please try again.');
    }

    setTroyLoading(false);
  };

  // A guest's question goes to /v1/troy/ask with the answered turns so far,
  // and the chat stays on this phone. fromInput is whether it came from the box.
  const sendGuestTroyMessage = async (text, fromInput) => {
    const left = guestQuestionsLeft(guestTroyQuota);
    if (left === 0) {
      if (!fromInput) setTroyInputText(text);
      autoPlayNextResponseRef.current = false;
      showGuestTroyLimit(guestTroyQuota);
      return;
    }
    if (text.length > GUEST_MESSAGE_MAX) {
      // A spoken or handed-over question waits in the box to be cut down.
      if (!fromInput) setTroyInputText(text);
      autoPlayNextResponseRef.current = false;
      Alert.alert('Troy', `Keep it under ${GUEST_MESSAGE_MAX} characters, or create a free account for longer questions.`);
      return;
    }
    if (fromInput) setTroyInputText('');

    const session = troySessionRef.current;
    const history = answeredTurns(troyMessages);
    const userMsg = { id: 'guest-user-' + Date.now(), role: 'user', content: text, created_at: new Date().toISOString() };
    const userAnim = new Animated.Value(0);
    messageAnimsRef.current.set(userMsg.id, userAnim);
    setTroyMessages(prev => [...prev, userMsg]);
    Animated.spring(userAnim, { toValue: 1, damping: 15, stiffness: 200, useNativeDriver: true }).start();
    setTroyLoading(true);

    // No answer is coming, so the question comes off the chat, a spoken
    // question's autoplay is dropped and the question goes back in the box,
    // unless something new was typed there meanwhile.
    const giveBack = () => {
      setTroyMessages(prev => prev.filter(m => m.id !== userMsg.id));
      autoPlayNextResponseRef.current = false;
      setTroyInputText(prev => prev || text);
      setTroyLoading(false);
    };

    let result;
    try {
      troyAbortRef.current = new AbortController();
      result = await troyAPI.ask(text, history, troyAbortRef.current.signal);
    } catch (e) {
      if (troySessionRef.current !== session) return;
      troyAbortRef.current = null;
      // Stop means no answer is coming either, so the question comes back
      // without an alert
      if (e.name === 'AbortError') {
        giveBack();
        return;
      }
      giveBack();
      Alert.alert('Troy', "Troy couldn't answer that just now. Try again in a moment.");
      return;
    }
    if (troySessionRef.current !== session) return;
    troyAbortRef.current = null;

    if (result.kind === 'limit') {
      giveBack();
      setGuestTroyQuota(result.quota);
      showGuestTroyLimit(result.quota);
      return;
    }
    if (result.kind === 'unavailable') {
      giveBack();
      Alert.alert('Troy', 'Create a free account to ask Troy.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Create a free account', onPress: () => disableGuestMode() },
      ]);
      return;
    }
    if (result.kind !== 'reply') {
      giveBack();
      Alert.alert('Troy', result.error || "Troy couldn't answer that just now. Try again in a moment.");
      return;
    }

    if (result.quota) setGuestTroyQuota(result.quota);
    const assistantMsg = { id: 'guest-troy-' + Date.now(), role: 'assistant', content: result.reply, created_at: new Date().toISOString(), preview: null };
    const assistAnim = new Animated.Value(0);
    messageAnimsRef.current.set(assistantMsg.id, assistAnim);
    setTroyMessages(prev => [...prev, assistantMsg]);
    Animated.spring(assistAnim, { toValue: 1, damping: 15, stiffness: 200, useNativeDriver: true }).start();
    setTroyAnswered(true);
    setTroyLoading(false);

    if (autoPlayNextResponseRef.current) {
      autoPlayNextResponseRef.current = false;
      playTroyVoice(assistantMsg.content, assistantMsg.id, { auto: true });
    }
  };

  // A guest's questions left, read each time the chat opens.
  useEffect(() => {
    if (currentScreen !== 'TroyChat' || supabaseUser) return undefined;
    let cancelled = false;
    troyAPI.askStatus()
      .then(quota => { if (!cancelled && quota) setGuestTroyQuota(quota); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [currentScreen, supabaseUser?.id]);

  // A guest's chat is on this phone only, and an account's chat is that
  // account's. When someone signs in or out the chat on screen goes, along
  // with any answer still on its way.
  const troyAccountRef = useRef(supabaseUser?.id || null);
  useEffect(() => {
    const id = supabaseUser?.id || null;
    if (troyAccountRef.current === id) return;
    troyAccountRef.current = id;
    startNewConversation();
    setTroyConversations([]);
    setGuestTroyQuota(null);
  }, [supabaseUser?.id]);

  useEffect(() => {
    if (currentScreen !== 'TroyChat' || !pendingTroyPrompt || activeConversationId || troyLoading) return;
    const text = pendingTroyPrompt;
    setPendingTroyPrompt(null);
    sendTroyMessage(text);
  }, [currentScreen, pendingTroyPrompt, activeConversationId, troyLoading]);

  // closeTroyChat removed — Troy is always available as home screen

  // Server-side scan tracking functions
  const fetchScanStatus = async () => {
    if (!revenueCatUserId) {
      if (__DEV__) console.log('⚠️ No RevenueCat user ID yet, skipping scan status fetch');
      return;
    }

    // Skip for premium users - they have unlimited scans
    if (hasGold || hasLifetimeAccess) {
      setScanUsage(prev => ({ ...prev, loading: false }));
      return;
    }

    try {
      if (__DEV__) console.log(`📊 Fetching scan status for user: ${revenueCatUserId.substring(0, 8)}...`);
      const response = await fetch(`${API_BASE_URL}/v1/scan-status?rcUserId=${encodeURIComponent(revenueCatUserId)}`);
      const data = await response.json();

      if (data.success) {
        setScanUsage({
          scansUsed: data.scansUsed,
          scansLimit: data.scansLimit,
          resetsAt: data.resetsAt,
          loading: false
        });
        if (__DEV__) console.log(`📊 Scan status: ${data.scansUsed}/${data.scansLimit}, resets at ${data.resetsAt}`);
      } else {
        if (__DEV__) console.log('⚠️ Failed to fetch scan status:', data.error);
        setScanUsage(prev => ({ ...prev, loading: false }));
      }
    } catch (error) {
      if (__DEV__) console.log('❌ Error fetching scan status:', error.message);
      // Fail open - allow scanning if server is unreachable
      setScanUsage(prev => ({ ...prev, loading: false }));
    }
  };

  const incrementScanCount = async () => {
    if (!revenueCatUserId) {
      if (__DEV__) console.log('⚠️ No RevenueCat user ID, cannot increment scan count');
      return;
    }

    try {
      if (__DEV__) console.log(`📊 Incrementing scan count for user: ${revenueCatUserId.substring(0, 8)}...`);
      const response = await fetch(`${API_BASE_URL}/v1/increment-scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rcUserId: revenueCatUserId })
      });
      const data = await response.json();

      if (data.success) {
        setScanUsage({
          scansUsed: data.scansUsed,
          scansLimit: data.scansLimit,
          resetsAt: data.resetsAt,
          loading: false
        });
        if (__DEV__) console.log(`📊 New scan count: ${data.scansUsed}/${data.scansLimit}`);
      }
    } catch (error) {
      if (__DEV__) console.log('❌ Error incrementing scan count:', error.message);
      // Still update local state optimistically
      setScanUsage(prev => ({ ...prev, scansUsed: prev.scansUsed + 1 }));
    }
  };

  const canScan = () => {
    if (hasGoldAccess) return true; // Gold tier or lifetime access has unlimited scans
    return scanUsage.scansUsed < scanUsage.scansLimit;
  };

  const checkScanLimit = () => {
    if (hasGoldAccess) return true; // Gold tier or lifetime access bypass

    if (scanUsage.scansUsed >= scanUsage.scansLimit) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      // Said the way Troy's daily limit is, free trial named only when this
      // account can get one, and the Gold screen opens on its plan.
      const prompt = scanLimitPrompt({ limit: scanUsage.scansLimit, resetsAt: scanUsage.resetsAt, trial: trialForPrompts });
      Alert.alert(prompt.title, prompt.message, [
        { text: 'Not now', style: 'cancel' },
        { text: prompt.action, onPress: () => openGoldScreen(trialForPrompts?.cycle) },
      ]);
      return false;
    }
    return true;
  };

  // ============================================
  // PRICE ALERTS (Free Feature)
  // Alerts synced to Supabase price_alerts table via REST API. Backend checker sends push notifications.
  // Backend priceAlertChecker runs every 5 min, sends push via Expo when triggered.
  // TODO v2.1: Implement ATH alerts with backend tracking
  // ============================================

  // Load price alerts from AsyncStorage
  // Get device_id for alert identification (works for anonymous + authenticated users)
  const getDeviceId = async () => {
    let deviceId = await AsyncStorage.getItem('device_id');
    if (!deviceId) {
      deviceId = Constants.deviceId || `anon-${Date.now()}`;
      await AsyncStorage.setItem('device_id', deviceId);
    }
    return deviceId;
  };

  // Load price alerts from local storage
  const fetchPriceAlerts = async () => {
    const accountGen = accountChangedGenRef.current;
    const syncGen = alertsSyncGenRef.current;
    const atStart = priceAlertsRef.current;
    try {
      const [val, valOwner] = await readStoredAlerts();
      if (accountChangedGenRef.current !== accountGen) return;
      // A sync that landed while this read ran already has the stored alerts
      // and dropped the ones the server no longer keeps, so its list stands.
      if (alertsSyncGenRef.current !== syncGen) return;
      alertsLoadedRef.current = true;
      // The screen list is whole from here on, so later saves carry them.
      const unsaved = alertsUnsavedRef.current;
      alertsUnsavedRef.current = [];
      // A load already out read the same stored list, so once this one has
      // put it on the screen that one stands down rather than bring back an
      // alert deleted after this one landed.
      alertsSyncGenRef.current += 1;
      if (val) {
        // An alert made while the stored list was loading stays, along with
        // the stored ones, and the ref moves with the list so the next toggle,
        // delete or sync reads it.
        const stored = JSON.parse(val);
        const parsed = loadedAlerts(stored, atStart, priceAlertsRef.current, alertsSurfacedRef.current, unsaved, alertsDeletedRef.current);
        notedAlertsOwner(valOwner);
        priceAlertsRef.current = parsed;
        setPriceAlerts(parsed);
        // A change made while it loaded saved a list without the stored
        // alerts, so the merged list goes back to storage.
        if (parsed !== stored) await savePriceAlerts(parsed);
        if (__DEV__) console.log(`🔔 Loaded ${parsed.length} price alerts from local storage`);
      }
    } catch (error) {
      if (__DEV__) console.error('❌ Error loading price alerts:', error);
    }
  };

  // The stored alerts as raw JSON, or null when there are none this account
  // may read in, and their owner. Another account's, left by a session that
  // expired without a sign out, are on the server under that account, so they
  // read as none.
  const readStoredAlerts = async () => {
    const [[, val], [, owner]] = await AsyncStorage.multiGet(['stack_price_alerts', ALERTS_OWNER_KEY]);
    const mine = storedAlertsFor(val, owner, lastAccountIdRef.current || null);
    return [mine, mine ? (owner || null) : null];
  };

  // Marks stored alerts with no owner, a guest's or an older build's, as the
  // account that just landed. That account's sync sends them up as its own,
  // and a sync that fails or never commits would leave them unmarked, so after
  // a session that expires without a sign out the next account would send
  // them up too. Nothing is written once the account has changed since.
  const claimStoredAlerts = async (accountId) => {
    const accountGen = accountChangedGenRef.current;
    try {
      const [[, val], [, owner]] = await AsyncStorage.multiGet(['stack_price_alerts', ALERTS_OWNER_KEY]);
      if (accountChangedGenRef.current !== accountGen || lastAccountIdRef.current !== accountId) return;
      if (!claimsStoredAlerts(val, owner, accountId)) return;
      // The screen carries the owner too, or a guest's save after this
      // session expires would find none and drop the owner key again. It
      // takes it before the write, while the account is still checked, so a
      // session that expires while the write is out can't skip it.
      if (!alertsOwnerRef.current) alertsOwnerRef.current = accountId;
      await AsyncStorage.setItem(ALERTS_OWNER_KEY, accountId);
    } catch (error) {
      if (__DEV__) console.error('❌ Error claiming stored price alerts:', error);
    }
  };

  // Once stored alerts are on the screen, the screen carries their owner.
  const notedAlertsOwner = (owner) => {
    if (owner) alertsOwnerRef.current = owner;
  };

  // Save price alerts to AsyncStorage, under the account signed in now. A
  // guest's own list has no owner. A guest still showing an account's list,
  // a launch before the stored session lands say, leaves its owner as is.
  const savePriceAlerts = async (alerts) => {
    try {
      const owner = lastAccountIdRef.current || null;
      const json = JSON.stringify(alerts);
      if (owner) {
        alertsOwnerRef.current = owner;
        await AsyncStorage.multiSet([['stack_price_alerts', json], [ALERTS_OWNER_KEY, owner]]);
      } else {
        await AsyncStorage.setItem('stack_price_alerts', json);
        if (!alertsOwnerRef.current) await AsyncStorage.removeItem(ALERTS_OWNER_KEY);
      }
    } catch (error) {
      if (__DEV__) console.error('❌ Error saving price alerts:', error);
    }
  };

  // Saves the list after a toggle or a delete. Before any load or sync the
  // screen list is missing the stored alerts, and saving it alone would write
  // over them, so it reads them in first, the way Create Alert does, and puts
  // them on the screen too. A read that threw leaves the store unknown, so
  // nothing is written then and the next load merges the screen list in.
  const saveAlertsAfterChange = async (updated, removedIds = []) => {
    if (alertsLoadedRef.current) {
      await savePriceAlerts(updated);
      return;
    }
    const accountGen = accountChangedGenRef.current;
    let stored = [];
    let storedOwner = null;
    try {
      const [val, valOwner] = await readStoredAlerts();
      storedOwner = valOwner;
      // Corrupt JSON holds nothing to keep.
      try { stored = val ? JSON.parse(val) : []; } catch (e) { stored = []; }
    } catch (e) {
      return;
    }
    if (accountChangedGenRef.current !== accountGen) return;
    // A load or a sync that landed while it read put the stored list on the
    // screen, so the screen list is whole now.
    if (alertsLoadedRef.current) {
      await savePriceAlerts(priceAlertsRef.current);
      return;
    }
    const current = priceAlertsRef.current;
    const merged = withStoredAlerts(current, stored, removedIds);
    const onScreen = new Set(current.map(a => a && a.id));
    // A load or sync already running counts these as on the screen at its
    // start, so one deleted from here on stays gone.
    alertsSurfacedRef.current = [
      ...alertsSurfacedRef.current,
      ...merged.filter(a => !onScreen.has(a.id)),
    ];
    alertsLoadedRef.current = true;
    notedAlertsOwner(storedOwner);
    priceAlertsRef.current = merged;
    setPriceAlerts(merged);
    await savePriceAlerts(merged);
  };

  // Fetch alerts from backend — backend is source of truth, discard orphaned local alerts
  const syncAlertsFromBackend = async () => {
    // A sign out, account switch or wipe while this runs means the lists it
    // read belong to the account that's gone, so it writes nothing then.
    const accountGen = accountChangedGenRef.current;
    // What was on the screen when the sync started, so a delete or a toggle
    // made while it runs isn't undone by the server copy it reads.
    const atStart = priceAlertsRef.current;
    const clearedGen = alertsClearedRef.current;
    // A clear all since the GET, or one still out, means the server copy it
    // read may hold the cleared alerts.
    const clearedSinceStart = () => alertsClearingRef.current > 0 || alertsClearedRef.current !== clearedGen;
    try {
      const deviceId = await getDeviceId();
      const userId = supabaseUser?.id || null;
      const params = userId ? `user_id=${userId}&device_id=${deviceId}` : `device_id=${deviceId}`;
      const response = await fetch(`${API_BASE_URL}/v1/push/price-alerts?${params}`, {
        headers: await withSession(),
      });
      const result = await response.json();

      if (result.success && result.alerts) {
        const backendAlerts = result.alerts
          .filter(a => !a.triggered && a.enabled !== false)
          .map(a => ({
            id: a.id,
            metal: a.metal,
            direction: a.direction,
            targetPrice: parseFloat(a.target_price),
            enabled: a.enabled,
            createdAt: a.created_at,
          }));

        // Try to push any local-only alerts to backend, keep only those that succeed
        const [[, storedVal], [, storedOwner]] = await AsyncStorage.multiGet(['stack_price_alerts', ALERTS_OWNER_KEY]);
        // Another account's alerts, left by a session that expired without a
        // sign out, are on the server under that account. The sync waits for
        // the stored session to land, so whoever is here now sends none of
        // them up and drops them from the list, the screen's copy included.
        const foreign = alertsOwnedElsewhere(storedOwner, userId);
        const localAlerts = foreign ? null : storedVal;
        const localParsed = localAlerts ? JSON.parse(localAlerts) : [];
        let foreignIds = [];
        if (foreign) {
          try { foreignIds = (JSON.parse(storedVal) || []).map(a => a && a.id).filter(Boolean); } catch (e) { foreignIds = []; }
        }
        const backendIds = new Set(backendAlerts.map(a => a.id));
        const localOnly = localParsed.filter(a => !backendIds.has(a.id));
        const syncedLocal = [];

        for (const alert of localOnly) {
          if (deletedSinceStart(alert.id, [...alertsSurfacedRef.current, ...atStart], priceAlertsRef.current, alertsDeletedRef.current)) continue;
          try {
            // A sign out, switch or wipe means this POST would go up under the
            // next session, so check after reading it, right before sending.
            const postHeaders = await withSession({ 'Content-Type': 'application/json' });
            if (accountChangedGenRef.current !== accountGen) break;
            // A clear all since the GET means the server copy it read is gone
            // and nothing it holds should go back up.
            if (clearedSinceStart()) return;
            // An account with no session token is a sign out still under way
            // (it moves the count only once it's done), so write nothing.
            if (userId && !postHeaders.Authorization) return;
            // A sync that started as a guest or as another account holds
            // alerts that aren't this account's to send. That's a launch sync
            // the session landed under, or one still out while a sign out
            // waits on the server. Nothing is written, so the next launch's
            // sync sends them.
            if (userId !== (lastAccountIdRef.current || null)) return;
            // A toggle made since the sync read storage sends the switch the user set.
            const onScreen = priceAlertsRef.current.find(a => a.id === alert.id);
            const enabled = (onScreen || alert).enabled !== false;
            const res = await fetch(`${API_BASE_URL}/v1/push/price-alerts`, {
              method: 'POST',
              headers: postHeaders,
              body: JSON.stringify({
                id: alert.id,
                userId: userId,
                device_id: deviceId,
                metal: alert.metal,
                targetPrice: alert.targetPrice,
                direction: alert.direction,
                enabled,
              }),
            });
            const r = await res.json();
            if (r.success) {
              // Deleted while this POST was out, so the user's DELETE may have
              // landed first. Delete it again so it can't come back or fire.
              // A sign out, switch or wipe also empties the screen, and that
              // alert still belongs to the old account, so leave it alone then.
              if (accountChangedGenRef.current !== accountGen) break;
              // A clear all while this POST was out may have reached the
              // server first, so a cleared alert goes again like a single
              // delete. One on the screen now was made after the clear, so it stays.
              const cleared = clearedSinceStart() && !priceAlertsRef.current.some(a => a.id === alert.id);
              if (cleared || deletedSinceStart(alert.id, [...alertsSurfacedRef.current, ...atStart], priceAlertsRef.current, alertsDeletedRef.current)) {
                const delHeaders = await withSession();
                if (accountChangedGenRef.current !== accountGen) break;
                // As for the POST, no token on an account is a sign out still
                // under way, and a guest who signed in since isn't who sent it.
                if (userId && !delHeaders.Authorization) return;
                if (userId !== (lastAccountIdRef.current || null)) return;
                fetch(`${API_BASE_URL}/v1/push/price-alerts/${alert.id}`, {
                  method: 'DELETE',
                  headers: delHeaders,
                }).catch(() => {});
              } else {
                syncedLocal.push({ ...alert, enabled });
              }
            }
          } catch (e) { /* discard orphan */ }
        }

        // A clear all since the GET, or one still out, leaves the empty list standing.
        if (clearedSinceStart()) return;
        if (accountChangedGenRef.current !== accountGen) return;
        // A sign in from a guest leaves the count alone, so a guest sync that
        // sent nothing would still lay the device's list over the account's.
        if (userId !== (lastAccountIdRef.current || null)) return;

        // Keep backend alerts, the local ones that synced and any alert created
        // while the re-POSTs were out.
        const seenIds = new Set([...backendIds, ...localParsed.map(a => a.id), ...foreignIds]);
        const final = mergeSyncedAlerts({ backendAlerts, syncedLocal, seenIds, current: priceAlertsRef.current, atStart: [...alertsSurfacedRef.current, ...atStart], deleted: alertsDeletedRef.current });
        priceAlertsRef.current = final;
        alertsSyncGenRef.current += 1;
        alertsLoadedRef.current = true;
        // The list is whoever is here now's, so a guest's save drops the owner.
        alertsOwnerRef.current = userId;
        setPriceAlerts(final);
        await savePriceAlerts(final);

        // A server copy of an alert the user deleted this session is one whose
        // DELETE failed, or landed after this GET. The merge kept it off the
        // screen, so it goes again here or it would still fire unseen.
        const stillOnServer = deletedOnServer(backendAlerts, alertsDeletedRef.current);
        if (stillOnServer.length) {
          const delHeaders = await withSession();
          if (accountChangedGenRef.current !== accountGen) return;
          // A sign out still under way leaves an account with no token, and a
          // guest who signed in since the commit would send it as the account.
          if (userId && !delHeaders.Authorization) return;
          if (userId !== (lastAccountIdRef.current || null)) return;
          for (const id of stillOnServer) {
            fetch(`${API_BASE_URL}/v1/push/price-alerts/${id}`, {
              method: 'DELETE',
              headers: delHeaders,
            }).catch(() => {});
          }
        }
        if (__DEV__) console.log(`🔔 [Push] Synced: ${backendAlerts.length} from backend, ${syncedLocal.length} local pushed, ${localOnly.length - syncedLocal.length} orphans discarded`);
      }
    } catch (error) {
      if (__DEV__) console.error('❌ [Push] Failed to sync alerts from backend:', error);
    }
  };

  // Create a new custom price alert (saves to backend + local)
  const createPriceAlert = async () => {
    const targetPrice = parseFloat(newAlert.targetPrice);
    if (isNaN(targetPrice) || targetPrice <= 0) {
      Alert.alert('Invalid Price', 'Please enter a valid target price.');
      return;
    }

    // A second tap while the first save is still out would create a duplicate.
    if (creatingAlertRef.current) return;
    creatingAlertRef.current = true;
    setCreatingAlert(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const alertId = generateUUID();
      // A sign out, account switch or wipe while the save is out moves the
      // count, and the alert then belongs to the account that's gone. A sign
      // out that failed leaves it, so that save still lands here.
      const accountGen = accountChangedGenRef.current;
      const deviceId = await getDeviceId();

      // Alerts fire from the server, so it has to save there to count.
      let saved = false;
      let response = null;
      try {
        response = await fetch(`${API_BASE_URL}/v1/push/price-alerts`, {
          method: 'POST',
          headers: await withSession({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            id: alertId,
            userId: supabaseUser?.id || null,
            device_id: deviceId,
            metal: newAlert.metal,
            targetPrice: targetPrice,
            direction: newAlert.direction,
            enabled: true,
          }),
        });
        const result = await response.json().catch(() => null);
        saved = alertSaved(response, result);
        if (__DEV__) console.log('🔔 [Push] Backend create response:', response.status, JSON.stringify(result));
      } catch (error) {
        if (__DEV__) console.error('❌ [Push] Failed to create alert on backend:', error);
      }

      // It stays on the server under the old account or device. Writing it here would put it in the next account's list and
      // storage, and that account's sync would post it again as its own.
      if (accountChangedGenRef.current !== accountGen) return;

      if (!saved) {
        // The form keeps what they typed so they can try again.
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        const words = alertNotSavedCopy(response);
        Alert.alert(words.title, words.message);
        return;
      }

      // Also save locally
      const alert = {
        id: alertId,
        metal: newAlert.metal,
        direction: newAlert.direction,
        targetPrice: targetPrice,
        enabled: true,
        createdAt: new Date().toISOString(),
      };

      // Before any load or sync the screen list is missing the stored alerts,
      // and saving it alone would write over them, a switched off one the
      // server no longer lists included. Read them in first.
      let stored = null;
      let readStored = false;
      // A read that threw leaves the stored list unknown, so writing the
      // screen list would wipe it. Corrupt JSON holds nothing to keep.
      let readThrew = false;
      let storedOwner = null;
      if (!alertsLoadedRef.current) {
        try {
          readThrew = true;
          const [val, valOwner] = await readStoredAlerts();
          readThrew = false;
          stored = val ? JSON.parse(val) : null;
          storedOwner = valOwner;
          readStored = true;
        } catch (e) { stored = null; }
        if (accountChangedGenRef.current !== accountGen) return;
        // A load or a sync that landed while it read has the stored list now.
        if (alertsLoadedRef.current) stored = null;
      }
      if (stored) notedAlertsOwner(storedOwner);
      // It's saved on the server, so the next load and sync bring it back.
      const skipLocalSave = readThrew && !alertsLoadedRef.current;
      const updated = withCreatedAlert(alert, priceAlertsRef.current, stored);
      if (stored) {
        const onScreen = new Set(priceAlertsRef.current.map(a => a && a.id));
        alertsSurfacedRef.current = [
          ...alertsSurfacedRef.current,
          ...updated.filter(a => a.id !== alertId && !onScreen.has(a.id)),
        ];
      }
      // The screen now carries everything stored, an empty store included,
      // so later creates don't read storage again and bring back an alert
      // deleted since.
      if (readStored) alertsLoadedRef.current = true;
      priceAlertsRef.current = updated;
      setPriceAlerts(updated);
      if (skipLocalSave) alertsUnsavedRef.current = [...alertsUnsavedRef.current, alertId];
      else await savePriceAlerts(updated);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setNewAlert({ metal: 'silver', targetPrice: '', direction: 'above' });

      Alert.alert(
        'Alert Created',
        alertCreatedMessage({ platform: Platform.OS, metal: newAlert.metal, direction: newAlert.direction, targetPrice })
      );
    } finally {
      creatingAlertRef.current = false;
      setCreatingAlert(false);
    }
  };

  // Toggle a price alert enabled/disabled (local + backend PATCH)
  const togglePriceAlert = async (alertId, enabled) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const updated = priceAlertsRef.current.map(a => a.id === alertId ? { ...a, enabled } : a);
    priceAlertsRef.current = updated;
    setPriceAlerts(updated);
    await saveAlertsAfterChange(updated);
    try {
      await fetch(`${API_BASE_URL}/v1/push/price-alerts/${alertId}`, {
        method: 'PATCH',
        headers: await withSession({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ enabled }),
      });
    } catch (e) { /* silent */ }
  };

  // Sends one deleted alert's DELETE, and again after a wait if it didn't
  // reach the server, so a delete made after the launch sync still leaves the
  // server this session rather than fire unseen until the next launch. It
  // stops once the account changes, since the alert is the old account's and
  // the next session's token would carry the DELETE.
  // The account, the count and the deleted ids come from the moment of the
  // delete, before its save, since a save that reads storage first can
  // outlast an account change.
  const alertDeleteScope = () => ({
    accountGen: accountChangedGenRef.current,
    deleted: alertsDeletedRef.current,
    userId: lastAccountIdRef.current || null,
  });

  const sendAlertDelete = async (alertId, scope = alertDeleteScope()) => {
    const { accountGen, deleted, userId } = scope;
    const gone = () => accountChangedGenRef.current !== accountGen
      || alertsDeletedRef.current !== deleted
      || (lastAccountIdRef.current || null) !== userId;
    const result = await runAlertDelete({
      gone,
      getHeaders: () => withSession(),
      send: headers => fetch(`${API_BASE_URL}/v1/push/price-alerts/${alertId}`, {
        method: 'DELETE',
        headers,
      }),
      wait: ms => new Promise(resolve => setTimeout(resolve, ms)),
      needsToken: !!userId,
      onError: error => {
        if (__DEV__) console.error('❌ [Push] Failed to delete alert from backend:', error);
      },
    });
    // Every try on this account found no session token, so no DELETE went
    // out. The next sync's re-DELETE takes it, and the log shows why it waited.
    if (result === 'no-session') logLifecycleEvent('alerts:delete_no_session');
  };

  // Delete a price alert (local + backend)
  const deletePriceAlert = async (alertId) => {
    Alert.alert(
      'Delete Alert',
      'Are you sure you want to delete this price alert?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            if (__DEV__) console.log('🗑️ [Push] Deleting price alert:', alertId);
            alertsDeletedRef.current.add(alertId);
            const scope = alertDeleteScope();
            const updated = priceAlertsRef.current.filter(a => a.id !== alertId);
            priceAlertsRef.current = updated;
            setPriceAlerts(updated);
            await saveAlertsAfterChange(updated, [alertId]);

            // Delete from backend. Its retries run on their own, so the
            // haptic doesn't wait on them.
            sendAlertDelete(alertId, scope);

            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  };

  // Direct delete (no confirmation — used by swipe gesture)
  const deletePriceAlertDirect = async (alertId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    alertsDeletedRef.current.add(alertId);
    const scope = alertDeleteScope();
    const updated = priceAlertsRef.current.filter(a => a.id !== alertId);
    priceAlertsRef.current = updated;
    setPriceAlerts(updated);
    await saveAlertsAfterChange(updated, [alertId]);
    sendAlertDelete(alertId, scope);
  };

  // Clear all price alerts (local + backend batch delete)
  const clearAllAlerts = () => {
    if (priceAlerts.length === 0) return;
    Alert.alert('Delete All Alerts', `Delete all ${priceAlerts.length} price alert${priceAlerts.length > 1 ? 's' : ''}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete All', style: 'destructive', onPress: async () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          // The server deletes every alert for this account and device, so
          // writing an empty list over the stored ones is right even before a
          // load has read them, or the next sync would post them again.
          // The empty list is the whole list now, so a toggle, delete or Create
          // whose storage read is still out saves it rather than merge the
          // stored alerts it read back in, and a load still out stands down.
          alertsLoadedRef.current = true;
          alertsSyncGenRef.current += 1;
          // A sync already out, or one that starts before the server DELETE
          // settles, stops before its next POST and its commit.
          alertsClearedRef.current += 1;
          alertsClearingRef.current += 1;
          priceAlertsRef.current = [];
          setPriceAlerts([]);
          try {
            await savePriceAlerts([]);
            const deviceId = await getDeviceId();
            const params = new URLSearchParams();
            if (supabaseUser?.id) params.append('user_id', supabaseUser.id);
            if (deviceId) params.append('device_id', deviceId);
            await fetch(`${API_BASE_URL}/v1/push/price-alerts?${params.toString()}`, {
              method: 'DELETE',
              headers: await withSession(),
            });
          } catch (e) { /* silent */ } finally {
            // A sync that started while this was out may have read the cleared
            // alerts, so move again before it's no longer counted as out.
            alertsClearedRef.current += 1;
            alertsClearingRef.current -= 1;
          }
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  // ============================================
  // HOME SCREEN WIDGET (Gold/Lifetime Feature)
  // ============================================

  /**
   * Sync portfolio data to iOS home screen widget
   * Called when prices update or portfolio changes
   */
  // The widget's locked picture, with nothing of the stack in it, and no saved
  // picture left for the background fetch to refresh.
  const lockWidget = () => {
    widgetGenRef.current += 1; // a sync already going out doesn't save its picture after this
    AsyncStorage.removeItem(WIDGET_PAYLOAD_KEY).catch(() => {});
    if (Platform.OS !== 'ios' || !isWidgetKitAvailable()) return;
    syncWidgetData(LOCKED_WIDGET).catch(() => {});
  };

  const syncWidget = async () => {
    // Debug logging for subscription state
    if (__DEV__) console.log('📱 [syncWidget] Called with state:', {
      hasGold,
      hasLifetimeAccess,
      combinedSubscription: hasGold || hasLifetimeAccess,
      platform: Platform.OS,
      widgetKitAvailable: isWidgetKitAvailable(),
    });

    // Only sync for Gold/Lifetime subscribers
    if (!hasGold && !hasLifetimeAccess) {
      if (__DEV__) console.log('📱 [syncWidget] Skipping - no subscription');
      return;
    }

    // Only sync on iOS with WidgetKit available
    if (Platform.OS !== 'ios' || !isWidgetKitAvailable()) {
      if (__DEV__) console.log('📱 [syncWidget] Skipping - not iOS or WidgetKit unavailable');
      return;
    }

    try {
      // Daily change for the widget mirrors the Dashboard "Today's change" headline.
      // Top-level dailyChange / dailyChangePct are computed from spotChange.{metal}.percent
      // on a yesterday-close basis (see compute block earlier in AppContent). A metal's
      // change goes out only while its price is live, and the stack's only while every
      // held metal is live, as the Dashboard does.
      const changes = widgetChanges({
        live: spotPricesLive,
        liveMetals: liveSpotMetals,
        held: { silver: totalSilverOzt, gold: totalGoldOzt, platinum: totalPlatinumOzt, palladium: totalPalladiumOzt },
        dailyChange,
        dailyChangePct,
        spotChange,
      });
      const widgetPayload = {
        portfolioValue: totalMeltValue,
        dailyChangeAmount: changes.dailyChangeAmount,
        dailyChangePercent: changes.dailyChangePercent,
        goldSpot: goldSpot,
        silverSpot: silverSpot,
        goldChangeAmount: changes.goldChangeAmount,
        goldChangePercent: changes.goldChangePercent,
        silverChangeAmount: changes.silverChangeAmount,
        silverChangePercent: changes.silverChangePercent,
        goldValue: totalGoldOzt * goldSpot,
        silverValue: totalSilverOzt * silverSpot,
        platinumValue: totalPlatinumOzt * platinumSpot,
        palladiumValue: totalPalladiumOzt * palladiumSpot,
        goldOzt: totalGoldOzt,
        silverOzt: totalSilverOzt,
        platinumOzt: totalPlatinumOzt,
        palladiumOzt: totalPalladiumOzt,
        platinumSpot: platinumSpot,
        palladiumSpot: palladiumSpot,
        platinumChangeAmount: changes.platinumChangeAmount,
        platinumChangePercent: changes.platinumChangePercent,
        palladiumChangeAmount: changes.palladiumChangeAmount,
        palladiumChangePercent: changes.palladiumChangePercent,
        hasSubscription: hasGold || hasLifetimeAccess,
        hideValues: hideWidgetValues,
        goldSparkline: sparklineData?.gold || [],
        silverSparkline: sparklineData?.silver || [],
        platinumSparkline: sparklineData?.platinum || [],
        palladiumSparkline: sparklineData?.palladium || [],
        marketsClosed: marketsClosed,
      };

      if (__DEV__) console.log('📱 [syncWidget] Sending payload:', widgetPayload);

      const gen = accountGenRef.current;
      const widgetGen = widgetGenRef.current;
      const synced = await syncWidgetData(widgetPayload);
      // The background fetch refreshes prices on top of this picture, unless
      // a sign out, a wipe or a lock came in while it was going out
      if (synced && gen === accountGenRef.current && widgetGen === widgetGenRef.current) await AsyncStorage.setItem(WIDGET_PAYLOAD_KEY, JSON.stringify(widgetPayload));

      if (__DEV__) console.log('✅ [syncWidget] Widget data synced successfully');
    } catch (error) {
      if (__DEV__) console.error('❌ [syncWidget] Failed:', error.message);
    }
  };

  // Sync widget when prices or portfolio changes, once a reply has landed this
  // session. It keeps syncing while Live is off after missed fetches, so Hide
  // Values and holdings changes still reach the widget, and syncWidget passes
  // spotPricesLive so the day's changes stay out then.
  useEffect(() => {
    if (dataLoaded && spotLandedOnce && (hasGold || hasLifetimeAccess)) {
      syncWidget();
    }
  }, [totalMeltValue, totalGoldOzt, totalSilverOzt, totalPlatinumOzt, totalPalladiumOzt, silverSpot, goldSpot, platinumSpot, palladiumSpot, spotChange, dataLoaded, spotPricesLive, spotLandedOnce, liveSpotMetals, hasGold, hasLifetimeAccess, hideWidgetValues, sparklineData]);

  // Once the plan is known to be free, a lapsed plan's widget locks and the
  // background fetch has no saved picture to refresh. Not while the plan is
  // still loading or RevenueCat couldn't be read, since Gold starts false on
  // every launch until those answer.
  useEffect(() => {
    if (!widgetPlanKnownFree({ loading: subscriptionLoading, readOk: rcReadOkRef.current, hasGold, hasLifetime: hasLifetimeAccess })) return;
    lockWidget();
  }, [hasGold, hasLifetimeAccess, subscriptionLoading]);

  // Sync widget when app comes to foreground, through a ref so it sends this
  // render's Hide Values, ounces and prices, not the ones from when the plan
  // last changed
  syncWidgetRef.current = syncWidget;
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active' && (hasGold || hasLifetimeAccess)) {
        syncWidgetRef.current();
      }
    });

    return () => subscription.remove();
  }, [hasGold, hasLifetimeAccess]);

  // ============================================
  // ANALYTICS (Gold/Lifetime Feature)
  // ============================================

  /**
   * Save daily portfolio snapshot for analytics
   * Only saves once per day per account (its own day key in AsyncStorage)
   */
  const saveDailySnapshot = async () => {
    // Gold or Lifetime, live prices, and this account's own cloud stack read,
    // so it never posts the last account's totals under this one's id
    if (!shouldSnapshot({
      dataLoaded, spotPricesLive, hasSyncedOnce, syncedUserId,
      userId: supabaseUser?.id, hasGold: hasGold || hasLifetimeAccess,
    })) return;
    const userId = supabaseUser.id;
    // A switch away and back bumps the generation, so a save left over from
    // before it never posts and never holds up this account's new one
    const accountGen = accountGenRef.current;
    const saveKey = `${userId}#${accountGen}`;
    // The save effect and the analytics fetch can both get here at once, and
    // both would read the day key before either wrote it
    if (!snapshotSaveLatch.claim(saveKey)) return;

    try {
      const today = new Date().toISOString().split('T')[0];
      const dateKey = snapshotDateKey(userId);
      const lastSnapshot = await AsyncStorage.getItem(dateKey);

      // Only save one snapshot per day
      if (lastSnapshot === today) {
        if (__DEV__) console.log('📊 Snapshot already saved today');
        return;
      }

      // Calculate portfolio values
      const goldValue = totalGoldOzt * goldSpot;
      const silverValue = totalSilverOzt * silverSpot;
      const platinumValue = totalPlatinumOzt * platinumSpot;
      const palladiumValue = totalPalladiumOzt * palladiumSpot;
      const totalValue = goldValue + silverValue + platinumValue + palladiumValue;

      // The session's token is read first, so an account change while the day
      // key or the token was read drops this save. A change after this point
      // still posts, but it's this account's totals under its own token.
      const headers = await withSession({ 'Content-Type': 'application/json' });
      if (lastAccountIdRef.current !== userId || accountGenRef.current !== accountGen) return;

      const response = await fetch(`${API_BASE_URL}/v1/snapshots`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          userId,
          totalValue,
          goldValue,
          silverValue,
          platinumValue,
          palladiumValue,
          goldOz: totalGoldOzt,
          silverOz: totalSilverOzt,
          platinumOz: totalPlatinumOzt,
          palladiumOz: totalPalladiumOzt,
          goldSpot,
          silverSpot,
          platinumSpot,
          palladiumSpot,
        }),
      });

      const data = await response.json();

      // A sign out or a wipe while this posted already removed the day key,
      // so it isn't written back onto a phone that no longer holds the account
      if (data.success && accountGenRef.current === accountGen) {
        await AsyncStorage.setItem(dateKey, today);
        if (__DEV__) console.log('📊 Daily snapshot saved:', data.snapshot?.date);
      }
    } catch (error) {
      if (__DEV__) console.error('❌ Error saving daily snapshot:', error.message);
    } finally {
      snapshotSaveLatch.release(saveKey);
    }
  };

  /**
   * Calculate historical portfolio values from holdings + historical spot prices
   * This generates chart data client-side without needing to persist every historical snapshot
   */
  const calculateHistoricalPortfolioData = async (range = '1M') => {
    const allItems = [...silverItems, ...goldItems, ...platinumItems, ...palladiumItems];
    if (allItems.length === 0) return [];

    // Determine date range
    const now = new Date();
    let startDate = new Date();
    switch (range.toUpperCase()) {
      case '1W': startDate.setDate(now.getDate() - 7); break;
      case '1M': startDate.setMonth(now.getMonth() - 1); break;
      case '3M': startDate.setMonth(now.getMonth() - 3); break;
      case '6M': startDate.setMonth(now.getMonth() - 6); break;
      case '1Y': startDate.setFullYear(now.getFullYear() - 1); break;
      case 'ALL':
        // Find oldest purchase date
        const oldestPurchase = allItems.reduce((oldest, item) => {
          if (item.datePurchased && item.datePurchased < oldest) return item.datePurchased;
          return oldest;
        }, now.toISOString().split('T')[0]);
        startDate = new Date(oldestPurchase);
        break;
    }

    // Generate dates with tiered density to ensure enough points for each time range:
    // - Last 7 days: every day (for 1W filter)
    // - Days 8-30: every 3 days (for 1M filter)
    // - Days 31-90: every 7 days (for 3M filter)
    // - Days 91-365: every 14 days (for 6M/1Y filter)
    // - Older than 1 year: every 30 days (for ALL filter)
    const dates = new Set(); // Use Set to avoid duplicates
    const totalDays = Math.ceil((now - startDate) / (1000 * 60 * 60 * 24));

    // Helper to add date if within range
    const addDate = (daysAgo) => {
      if (daysAgo <= totalDays) {
        const d = new Date(now);
        d.setDate(d.getDate() - daysAgo);
        dates.add(d.toISOString().split('T')[0]);
      }
    };

    // Last 7 days: every day (7 points)
    for (let i = 0; i <= 7; i++) {
      addDate(i);
    }

    // Days 8-30: every 3 days (~8 points)
    for (let i = 9; i <= 30; i += 3) {
      addDate(i);
    }

    // Days 31-90: every 7 days (~9 points)
    for (let i = 35; i <= 90; i += 7) {
      addDate(i);
    }

    // Days 91-365: every 14 days (~20 points)
    for (let i = 98; i <= 365; i += 14) {
      addDate(i);
    }

    // Older than 1 year: every 30 days
    for (let i = 395; i <= totalDays; i += 30) {
      addDate(i);
    }

    // Also add the start date if we have one
    if (totalDays > 0) {
      dates.add(startDate.toISOString().split('T')[0]);
    }

    // Convert to sorted array (today is already included via addDate(0))
    const sortedDates = Array.from(dates).sort();
    const today = now.toISOString().split('T')[0];
    if (__DEV__) console.log(`📊 Generated ${sortedDates.length} date points for historical calculation`);
    if (__DEV__) console.log(`   First: ${sortedDates[0]}, Last: ${sortedDates[sortedDates.length - 1]}`);

    // Pre-cache today's prices from live spot data (avoids an API call)
    if (goldSpot > 0 && silverSpot > 0 && !historicalPriceCache.current[today]) {
      historicalPriceCache.current[today] = {
        gold: goldSpot,
        silver: silverSpot,
        platinum: platinumSpot,
        palladium: palladiumSpot,
      };
      if (__DEV__) console.log(`   📦 Pre-cached today's prices from live spot: Gold $${goldSpot}, Silver $${silverSpot}`);
    }

    // Check how many dates we need to fetch (not in cache)
    const uncachedDates = sortedDates.filter(d => !historicalPriceCache.current[d]);
    const cachedCount = sortedDates.length - uncachedDates.length;

    if (__DEV__) console.log(`📊 Calculating ${sortedDates.length} data points for range ${range}`);
    if (__DEV__) console.log(`   📦 ${cachedCount} cached, ${uncachedDates.length} need fetching`);

    // Fetch historical prices from v1/prices/history per metal (batch endpoint doesn't exist on v1)
    if (uncachedDates.length > 0) {
      try {
        if (__DEV__) console.log(`   🚀 Fetching price history for portfolio calculation...`);
        const metals = ['gold', 'silver', 'platinum', 'palladium'];
        const histResults = await Promise.all(
          metals.map(async (metal) => {
            try {
              const yearsBack = (now - startDate) / (365.25 * 24 * 60 * 60 * 1000);
              const apiRange = yearsBack <= 0.25 ? '3M' : yearsBack <= 0.5 ? '6M' : yearsBack <= 1 ? '1Y' : yearsBack <= 5 ? '5Y' : 'ALL';
              const res = await fetch(`${API_BASE_URL}/v1/prices/history?range=${apiRange}&metal=${metal}&maxPoints=1000`);
              if (!res.ok) return [];
              const data = await res.json();
              return (data.prices || []).map(p => ({
                date: p.date.split('T')[0],
                price: p.price,
              }));
            } catch { return []; }
          })
        );

        // Build date→prices map, keeping the last price for each date per metal
        const dateMap = {};
        metals.forEach((metal, idx) => {
          for (const pt of histResults[idx]) {
            if (!pt.price || pt.price <= 0) continue;
            if (!dateMap[pt.date]) dateMap[pt.date] = {};
            dateMap[pt.date][metal] = pt.price;
          }
        });

        // Populate cache with entries that have at least gold and silver
        let fetchedCount = 0;
        for (const [date, prices] of Object.entries(dateMap)) {
          if (prices.gold && prices.silver && !historicalPriceCache.current[date]) {
            historicalPriceCache.current[date] = prices;
            fetchedCount++;
          }
        }

        // For dates not in the history data, interpolate from nearest available
        if (fetchedCount > 0) {
          const availDates = Object.keys(dateMap).filter(d => dateMap[d].gold && dateMap[d].silver).sort();
          for (const targetDate of uncachedDates) {
            if (historicalPriceCache.current[targetDate]) continue;
            // Find nearest available date
            let nearest = null;
            let minDist = Infinity;
            for (const d of availDates) {
              const dist = Math.abs(new Date(targetDate) - new Date(d));
              if (dist < minDist) { minDist = dist; nearest = d; }
            }
            if (nearest && minDist < 35 * 24 * 60 * 60 * 1000) { // within 35 days
              historicalPriceCache.current[targetDate] = dateMap[nearest];
              fetchedCount++;
            }
          }
        }

        if (__DEV__) console.log(`   ✅ History fetch complete: ${fetchedCount} date/prices cached`);
      } catch (error) {
        if (__DEV__) console.log('⚠️ Historical price fetch error:', error.message);
      }
    }

    const finalCachedCount = Object.keys(historicalPriceCache.current).length;
    if (__DEV__) console.log(`📊 Fetch phase complete: ${finalCachedCount} total prices cached`);

    // Now calculate portfolio values using cached prices
    const historicalData = [];

    for (const date of sortedDates) {
      const cached = historicalPriceCache.current[date];
      if (!cached) continue; // Skip dates we couldn't fetch

      // Get items owned on this date (purchased on or before this date)
      // Items WITHOUT a purchase date are included at all dates (assumed always owned)
      const ownedItems = allItems.filter(item => !item.datePurchased || item.datePurchased <= date);
      if (ownedItems.length === 0) continue;

      // Calculate oz owned
      const silverOz = ownedItems
        .filter(i => silverItems.includes(i))
        .reduce((sum, i) => sum + (i.ozt * i.quantity), 0);
      const goldOz = ownedItems
        .filter(i => goldItems.includes(i))
        .reduce((sum, i) => sum + (i.ozt * i.quantity), 0);
      const platinumOz = ownedItems
        .filter(i => platinumItems.includes(i))
        .reduce((sum, i) => sum + (i.ozt * i.quantity), 0);
      const palladiumOz = ownedItems
        .filter(i => palladiumItems.includes(i))
        .reduce((sum, i) => sum + (i.ozt * i.quantity), 0);

      const silverSpotHist = cached.silver || silverSpot;
      const goldSpotHist = cached.gold || goldSpot;
      const platinumSpotHist = cached.platinum || platinumSpot;
      const palladiumSpotHist = cached.palladium || palladiumSpot;
      const totalValue = (silverOz * silverSpotHist) + (goldOz * goldSpotHist) + (platinumOz * platinumSpotHist) + (palladiumOz * palladiumSpotHist);

      historicalData.push({
        date,
        total_value: totalValue,
        gold_value: goldOz * goldSpotHist,
        silver_value: silverOz * silverSpotHist,
        platinum_value: platinumOz * platinumSpotHist,
        palladium_value: palladiumOz * palladiumSpotHist,
        gold_oz: goldOz,
        silver_oz: silverOz,
        platinum_oz: platinumOz,
        palladium_oz: palladiumOz,
        gold_spot: goldSpotHist,
        silver_spot: silverSpotHist,
        platinum_spot: platinumSpotHist,
        palladium_spot: palladiumSpotHist,
      });
    }

    if (__DEV__) console.log(`📊 Historical calculation complete: ${historicalData.length} data points`);

    return historicalData;
  };

  /**
   * Filter snapshots array by time range (client-side filtering)
   */
  // Get today's date string in Eastern Time (Hermes-safe, no toLocaleString)
  const getEasternDateString = () => {
    const now = new Date();
    const jan = new Date(now.getFullYear(), 0, 1);
    const jul = new Date(now.getFullYear(), 6, 1);
    const stdOffset = Math.max(jan.getTimezoneOffset(), jul.getTimezoneOffset());
    const isDST = now.getTimezoneOffset() < stdOffset;
    const etOffsetHours = isDST ? -4 : -5;
    const etMs = now.getTime() + (etOffsetHours * 60 + now.getTimezoneOffset()) * 60000;
    const etDate = new Date(etMs);
    return etDate.getFullYear() + '-' + String(etDate.getMonth() + 1).padStart(2, '0') + '-' + String(etDate.getDate()).padStart(2, '0');
  };

  const filterSnapshotsByRange = (snapshots, range) => {
    if (!snapshots || snapshots.length === 0) return [];
    if (range === 'ALL') return snapshots;

    const todayStr = getEasternDateString();
    const cutoff = new Date(todayStr + 'T00:00:00');

    switch (range) {
      case '1M': cutoff.setMonth(cutoff.getMonth() - 1); break;
      case '3M': cutoff.setMonth(cutoff.getMonth() - 3); break;
      case '6M': cutoff.setMonth(cutoff.getMonth() - 6); break;
      case '1Y': cutoff.setFullYear(cutoff.getFullYear() - 1); break;
      case '5Y': cutoff.setFullYear(cutoff.getFullYear() - 5); break;
      default: return snapshots;
    }

    const cutoffStr = cutoff.toISOString().split('T')[0];
    const filtered = snapshots.filter(s => s.date >= cutoffStr && s.date <= todayStr);

    // If no data in range, return all data (don't show empty chart)
    return filtered.length > 0 ? filtered : snapshots;
  };

  /**
   * Apply the selected range filter to cached snapshots and update state
   */
  const applyRangeFilter = (range) => {
    const cache = snapshotsCacheRef.current;
    if (cache.primaryData && cache.primaryData.length > 0) {
      const filtered = filterSnapshotsByRange(cache.primaryData, range);
      // If filter returned empty but we have data, use all cached data as fallback
      if (filtered.length === 0 && range !== '1D') {
        if (__DEV__) console.log(`📊 Range ${range}: 0 points after filter, using all ${cache.primaryData.length} points`);
        setAnalyticsSnapshots(cache.primaryData);
      } else {
        setAnalyticsSnapshots(filtered);
      }
      if (__DEV__) console.log(`📊 Range ${range}: ${filtered.length} points`);
    }
  };

  /**
   * Fetch spot price history for a single metal chart.
   * Uses cache to avoid re-fetching when switching between ranges.
   */
  const fetchSpotPriceHistoryForMetal = async (metal, range) => {
    const cacheKey = `${metal}-${range}`;
    const cached = spotHistoryCacheRef.current[cacheKey];
    const cacheMaxAge = ['1M', '3M'].includes(range) ? 15 * 60 * 1000 : 60 * 60 * 1000;

    if (cached && (Date.now() - cached.fetchedAt) < cacheMaxAge) {
      setSpotHistoryMetal(prev => ({ ...prev, [metal]: { ...prev[metal], data: cached.data, loading: false, error: null } }));
      return;
    }

    setSpotHistoryMetal(prev => ({ ...prev, [metal]: { ...prev[metal], loading: true, error: null } }));

    try {
      const response = await fetch(
        `${API_BASE_URL}/v1/prices/history?range=${range}&metal=${metal}&maxPoints=500`
      );
      const result = await response.json();

      if (result.prices && result.prices.length > 0) {
        const minDate = (range === 'ALL' && (metal === 'platinum' || metal === 'palladium')) ? '2010-01-01' : null;
        const metalData = result.prices.map(pt => ({ date: pt.date, value: pt.price || 0 })).filter(pt => pt.value > 0 && (!minDate || pt.date >= minDate));
        if (metalData.length > 1) {
          spotHistoryCacheRef.current[cacheKey] = { data: metalData, fetchedAt: Date.now() };
          setSpotHistoryMetal(prev => ({ ...prev, [metal]: { ...prev[metal], data: metalData, loading: false, error: null } }));
        } else {
          setSpotHistoryMetal(prev => ({ ...prev, [metal]: { ...prev[metal], data: null, loading: false, error: 'no_data' } }));
        }
      } else {
        setSpotHistoryMetal(prev => ({ ...prev, [metal]: { ...prev[metal], data: null, loading: false, error: 'Historical data not available' } }));
      }
    } catch (error) {
      if (__DEV__) console.log(`Spot price history fetch error (${metal}):`, error.message);
      setSpotHistoryMetal(prev => ({ ...prev, [metal]: { ...prev[metal], data: null, loading: false, error: 'Failed to load' } }));
    }
  };

  /** Change range for a single metal chart */
  const setMetalRange = (metal, range) => {
    setSpotHistoryMetal(prev => ({ ...prev, [metal]: { ...prev[metal], range } }));
  };

  /** Fetch sparkline data — backend returns last 24 trading hours (weekend gaps filtered out) */
  const fetchSparklineData = async () => {
    if (sparklineFetchedRef.current) return;
    try {
      const res = await fetch(`${API_BASE_URL}/v1/sparkline-24h`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && data.sparklines && data.sparklines.gold?.length >= 2) {
        setSparklineData({
          gold: data.sparklines.gold,
          silver: data.sparklines.silver,
          platinum: data.sparklines.platinum,
          palladium: data.sparklines.palladium,
          timestamps: data.timestamps || [],
        });
        sparklineFetchedRef.current = true;
      }
    } catch (e) {
      if (__DEV__) console.log('Sparkline fetch error:', e.message);
    }
  };

  /**
   * Fetch portfolio snapshots for analytics charts
   * Fetches ALL data once and caches it - subsequent range changes filter client-side
   * If user has holdings but no snapshots, calculates historical data
   * Uses AsyncStorage cache for instant render on app load
   */
  const fetchAnalyticsSnapshots = async (forceRefresh = false) => {
    if (!hasGold && !hasLifetimeAccess) return;

    const cache = snapshotsCacheRef.current;

    // If we have in-memory cached data and not forcing refresh, just apply the filter
    if (!forceRefresh && cache.fetched && cache.primaryData) {
      if (__DEV__) console.log('📊 Using in-memory cached snapshots data');
      applyRangeFilter(analyticsRange);
      return;
    }

    // Try to load from AsyncStorage for instant render (before network)
    const diskCacheKey = 'portfolio_chart_cache';
    let showedCachedData = false;
    if (!forceRefresh && !cache.fetched) {
      try {
        const diskRaw = await AsyncStorage.getItem(diskCacheKey);
        if (diskRaw) {
          const diskCache = JSON.parse(diskRaw);
          const cacheAge = Date.now() - (diskCache.timestamp || 0);
          const fifteenMin = 15 * 60 * 1000;
          if (diskCache.data && diskCache.data.length > 0) {
            // Show cached data immediately
            cache.primaryData = diskCache.data;
            cache.fetched = true;
            const filtered = filterSnapshotsByRange(diskCache.data, analyticsRange);
            if (filtered.length === 0 && analyticsRange !== '1D' && diskCache.data.length > 0) {
              setAnalyticsSnapshots(diskCache.data);
            } else {
              setAnalyticsSnapshots(filtered);
            }
            showedCachedData = true;
            if (__DEV__) console.log(`📊 Loaded ${diskCache.data.length} points from disk cache (${Math.round(cacheAge / 1000)}s old)`);

            // If cache is fresh (<15 min) and it's outside market hours, skip network fetch
            if (cacheAge < fifteenMin) {
              const now = new Date();
              const hour = now.getUTCHours();
              const day = now.getUTCDay();
              const isWeekend = day === 0 || day === 6;
              const isAfterHours = hour < 13 || hour > 22; // rough market hours UTC
              if (isWeekend || isAfterHours) {
                if (__DEV__) console.log('📊 Disk cache is fresh and markets closed — skipping fetch');
                return;
              }
            }
          }
        }
      } catch (e) {
        // Disk cache read failed, proceed normally
      }
    }

    // Cancel any in-progress fetch
    if (analyticsAbortRef.current) {
      analyticsAbortRef.current.abort();
    }

    // Create new abort controller for this fetch
    const controller = new AbortController();
    analyticsAbortRef.current = controller;

    // Only show loading spinner if we don't have cached data to display
    if (!showedCachedData) setAnalyticsLoading(true);
    const hasHoldings = silverItems.length > 0 || goldItems.length > 0 || platinumItems.length > 0 || palladiumItems.length > 0;

    try {
      let apiSnapshots = [];

      // Only fetch from API if we have a userId
      if (supabaseUser?.id) {
        try {
          // Add timeout
          const timeoutId = setTimeout(() => controller.abort(), 10000);

          // Always fetch ALL data - we filter client-side
          const response = await fetch(
            `${API_BASE_URL}/v1/snapshots/${encodeURIComponent(supabaseUser.id)}?range=ALL`,
            { signal: controller.signal, headers: await withSession() }
          );
          clearTimeout(timeoutId);

          if (controller.signal.aborted) return;

          const data = await response.json();
          if (controller.signal.aborted) return;

          if (data.success) {
            apiSnapshots = data.snapshots || [];
            // Save current snapshot if user has holdings (don't await)
            if (hasHoldings) {
              saveDailySnapshot().catch(err => { if (__DEV__) console.log('Snapshot save error:', err.message); });
            }
          }
        } catch (apiError) {
          if (apiError.name === 'AbortError' || controller.signal.aborted) return;
          if (__DEV__) console.log('⚠️ API snapshot fetch failed:', apiError.message);
        }
      } else {
        if (__DEV__) console.log('📊 No supabaseUser, skipping API fetch - using local calculation');
      }

      // Calculate historical data from holdings + historical spot prices
      let calculatedData = null;
      if (hasHoldings) {
        try {
          if (__DEV__) console.log('📊 Calculating historical data from holdings...');
          calculatedData = await calculateHistoricalPortfolioData('ALL');
          if (controller.signal.aborted) return;
          if (__DEV__) console.log(`📊 Calculated ${calculatedData?.length || 0} historical points`);
        } catch (histError) {
          if (controller.signal.aborted) return;
          if (__DEV__) console.log('⚠️ Historical calculation failed:', histError.message);
        }
      }

      // Determine best data source
      let finalData = [];
      const apiOldestDate = apiSnapshots.length > 0 ? apiSnapshots[0]?.date : null;
      const calcOldestDate = calculatedData?.length > 0 ? calculatedData[0]?.date : null;

      if (calculatedData && calculatedData.length > 0) {
        if (!apiOldestDate || (calcOldestDate && calcOldestDate < apiOldestDate)) {
          finalData = calculatedData;
          if (__DEV__) console.log(`📊 Using calculated data (oldest: ${calcOldestDate}) over API (oldest: ${apiOldestDate})`);
        } else {
          finalData = apiSnapshots;
          if (__DEV__) console.log(`📊 Using API snapshots (oldest: ${apiOldestDate})`);
        }
      } else if (apiSnapshots.length > 0) {
        finalData = apiSnapshots;
        if (__DEV__) console.log(`📊 Using API snapshots only (${apiSnapshots.length} points)`);
      } else if (hasHoldings) {
        // Fallback: show today's data only
        finalData = [{
          date: new Date().toISOString().split('T')[0],
          total_value: totalMeltValue,
          gold_value: totalGoldOzt * goldSpot,
          silver_value: totalSilverOzt * silverSpot,
          gold_oz: totalGoldOzt,
          silver_oz: totalSilverOzt,
          gold_spot: goldSpot,
          silver_spot: silverSpot,
        }];
        if (__DEV__) console.log('📊 Using today-only fallback');
      }

      // Only update UI if data actually changed from what we're showing
      const prevJson = showedCachedData ? JSON.stringify(cache.primaryData) : '';
      const newJson = JSON.stringify(finalData);
      const dataChanged = prevJson !== newJson;

      // Store and apply
      cache.primaryData = finalData;
      cache.fetched = true;

      if (dataChanged || !showedCachedData) {
        const filtered = filterSnapshotsByRange(finalData, analyticsRange);
        if (filtered.length === 0 && analyticsRange !== '1D' && finalData.length > 0) {
          setAnalyticsSnapshots(finalData);
        } else {
          setAnalyticsSnapshots(filtered);
        }
      }
      if (__DEV__) console.log(`📊 Final: ${finalData.length} total points, dataChanged=${dataChanged}`);

      // Persist to AsyncStorage for next app launch
      AsyncStorage.setItem(diskCacheKey, JSON.stringify({
        data: finalData,
        timestamp: Date.now(),
      })).catch(() => {});
    } catch (error) {
      if (error.name === 'AbortError' || controller.signal.aborted) return;
      if (__DEV__) console.error('❌ Error in analytics fetch:', error.message);
      cache.fetched = true;
      if (!showedCachedData) setAnalyticsSnapshots([]);
    } finally {
      if (!controller.signal.aborted) {
        setAnalyticsLoading(false);
      }
    }
  };

  // Save snapshot when data is loaded, prices are live and this account's
  // cloud stack has been read, so a sign in never snapshots the empty stack
  // the reset left before its holdings arrive
  useEffect(() => {
    if (shouldSnapshot({
      dataLoaded, spotPricesLive, hasSyncedOnce, syncedUserId,
      userId: supabaseUser?.id, hasGold: hasGold || hasLifetimeAccess,
    })) {
      saveDailySnapshot();
    }
  }, [dataLoaded, spotPricesLive, hasSyncedOnce, syncedUserId, supabaseUser?.id, hasGold, hasLifetimeAccess]);

  // Fetch analytics when tab opens (data is cached, so only fetches once per session)
  // This effect triggers when: user navigates to Analytics tab, OR RevenueCat values become available while on Analytics
  useEffect(() => {
    // Early exit if not on analytics tab
    if (currentScreen !== 'Analytics') return;

    // Need subscription access (but NOT revenueCatUserId - we can calculate locally without it)
    if (!hasGold && !hasLifetimeAccess) {
      if (__DEV__) console.log('📊 Analytics: waiting for subscription info...', { supabaseUser: !!supabaseUser?.id, hasGold, hasLifetimeAccess });
      return;
    }

    // Fetch portfolio intelligence if not already loaded
    if (!portfolioIntel && supabaseUser) fetchPortfolioIntelligence();

    // Check if we already have cached data
    const cache = snapshotsCacheRef.current;
    if (cache.fetched && cache.primaryData && cache.primaryData.length > 0) {
      if (__DEV__) console.log('📊 Analytics: using cached data');
      applyRangeFilter(analyticsRange);
      return;
    }

    // Trigger fetch - use small delay to ensure state is settled after React batch updates
    if (__DEV__) console.log('📊 Analytics: triggering fetch...');
    const fetchTimeout = setTimeout(() => {
      fetchAnalyticsSnapshots();
    }, 100);

    // Cleanup: cancel timeout and any in-progress fetch
    return () => {
      clearTimeout(fetchTimeout);
      if (analyticsAbortRef.current) {
        analyticsAbortRef.current.abort();
      }
    };
  }, [currentScreen, supabaseUser?.id, hasGold, hasLifetimeAccess]);

  // Apply filter when range changes (instant, no API call)
  useEffect(() => {
    const cache = snapshotsCacheRef.current;
    if (currentScreen === 'Analytics' && cache.fetched && cache.primaryData) {
      applyRangeFilter(analyticsRange);
    }
  }, [analyticsRange]);

  // Fetch spot price history for all metals when analytics tab becomes active or ranges change
  useEffect(() => {
    if (currentScreen === 'Analytics' && hasGoldAccess) {
      ['gold', 'silver', 'platinum', 'palladium'].forEach(metal => {
        fetchSpotPriceHistoryForMetal(metal, spotHistoryMetal[metal].range);
      });
    }
  }, [currentScreen, hasGoldAccess, spotHistoryMetal.gold.range, spotHistoryMetal.silver.range, spotHistoryMetal.platinum.range, spotHistoryMetal.palladium.range]);

  // Fetch sparkline data when Today tab loads OR when app finishes loading (for widgets)
  useEffect(() => {
    if (currentScreen === 'Dashboard') fetchSparklineData();
  }, [currentScreen]);

  // Again once a reply lands after a reset, which keeps Live but clears the
  // sparklines
  useEffect(() => {
    if (dataLoaded && spotPricesLive && spotLandedOnce) fetchSparklineData();
  }, [dataLoaded, spotPricesLive, spotLandedOnce]);


  // ============================================
  // CLOUD BACKUP
  // ============================================

  const createBackup = async () => {
    try {
      const backup = {
        version: '1.1',
        timestamp: new Date().toISOString(),
        data: { silverItems, goldItems, platinumItems, palladiumItems }
      };

      const json = JSON.stringify(backup, null, 2);
      const filename = `stack-tracker-backup-${new Date().toISOString().split('T')[0]}.json`;
      const filepath = `${FileSystem.documentDirectory}${filename}`;

      await FileSystem.writeAsStringAsync(filepath, json);
      await Sharing.shareAsync(filepath, {
        mimeType: 'application/json',
        dialogTitle: 'Save Backup to Cloud',
        UTI: 'public.json'
      });

      Alert.alert('Backup Created', 'Save to iCloud Drive, Google Drive, or your preferred storage.');
    } catch (error) {
      Alert.alert('Error', 'Failed to create backup: ' + error.message);
    }
  };

  const restoreBackup = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      // Safety check for assets array
      if (!result.assets || result.assets.length === 0) {
        Alert.alert('Error', 'No file selected');
        return;
      }

      const file = result.assets[0];
      const content = await FileSystem.readAsStringAsync(file.uri);
      const backup = JSON.parse(content);

      if (!backup.data || !backup.version) {
        Alert.alert('Invalid Backup', 'This file is not a valid TroyStack backup.');
        return;
      }

      Alert.alert(
        'Restore Backup',
        supabaseUser
          ? `Restore the backup from ${backup.timestamp}? Its holdings are added to your account, except any you've deleted from it. Holdings already in your account stay.`
          : `Replace current data with backup from ${backup.timestamp}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Restore',
            onPress: async () => {
              // A restored holding can reuse a marked local id, and a mark left on
              // it would send the backup's copy over the row the mark named
              retryMarksRef.current.clear();
              editMarksRef.current.clear();
              rowLookupMarksRef.current.clear();
              knownRowsRef.current.clear();
              bumpStackGen();
              if (backup.data.silverItems) setSilverItems(asRestoredBy(backup.data.silverItems, supabaseUser?.id || null));
              if (backup.data.goldItems) setGoldItems(asRestoredBy(backup.data.goldItems, supabaseUser?.id || null));
              if (backup.data.platinumItems) setPlatinumItems(asRestoredBy(backup.data.platinumItems, supabaseUser?.id || null));
              if (backup.data.palladiumItems) setPalladiumItems(asRestoredBy(backup.data.palladiumItems, supabaseUser?.id || null));
              setFirstHoldingAdded(false); // a restored stack isn't one the person just started
              restoreCountRef.current += 1;
              if (supabaseUser) {
                // Send it up to the account now, even after a failed sync
                setSyncError(null);
                setHasSyncedOnce(false);
              }
              Alert.alert('Success', 'Backup restored!');
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to restore: ' + error.message);
    }
  };

  // ============================================
  // IN-APP REVIEW PROMPT
  // ============================================

  /**
   * Check if we should show the review prompt
   * Conditions:
   * - Max 3 prompts per year
   * - At least 30 days between prompts
   * - Triggered after 3rd holding OR 7 days of use
   */
  // holdingsCount: the count after the add that triggered this. The caller
  // runs in the same render as the add, so state here still has the old count.
  const checkAndRequestReview = async (trigger = 'holdings', holdingsCount = null) => {
    try {
      // Check if store review is available
      const isAvailable = await StoreReview.isAvailableAsync();
      if (!isAvailable) {
        if (__DEV__) console.log('📱 Store review not available on this device');
        return;
      }

      // Get review prompt history
      const reviewHistoryStr = await AsyncStorage.getItem('stack_review_prompts');
      const reviewHistory = reviewHistoryStr ? JSON.parse(reviewHistoryStr) : [];
      const now = Date.now();
      const oneYear = 365 * 24 * 60 * 60 * 1000;
      const thirtyDays = 30 * 24 * 60 * 60 * 1000;

      // Filter to prompts within the last year
      const promptsThisYear = reviewHistory.filter(ts => now - ts < oneYear);

      // Check if we've hit max prompts (3 per year)
      if (promptsThisYear.length >= 3) {
        if (__DEV__) console.log('📱 Max review prompts reached this year');
        return;
      }

      // Check if at least 30 days since last prompt
      const lastPrompt = promptsThisYear.length > 0 ? Math.max(...promptsThisYear) : 0;
      if (lastPrompt && now - lastPrompt < thirtyDays) {
        if (__DEV__) console.log('📱 Too soon since last review prompt');
        return;
      }

      // Check trigger conditions
      if (trigger === 'holdings') {
        const totalHoldings = holdingsCount ?? (silverItems.length + goldItems.length + platinumItems.length + palladiumItems.length);
        if (totalHoldings < 3) {
          return; // Not enough holdings yet
        }
        if (__DEV__) console.log(`📱 Triggering review prompt: ${totalHoldings} holdings`);
      } else if (trigger === 'days') {
        const firstOpenStr = await AsyncStorage.getItem('stack_first_open_date');
        if (!firstOpenStr) {
          // First time opening, save the date
          await AsyncStorage.setItem('stack_first_open_date', new Date().toISOString());
          return;
        }
        const firstOpen = new Date(firstOpenStr).getTime();
        const sevenDays = 7 * 24 * 60 * 60 * 1000;
        if (now - firstOpen < sevenDays) {
          return; // Not 7 days yet
        }
        if (__DEV__) console.log('📱 Triggering review prompt: 7+ days of use');
      }

      // Request the review
      await StoreReview.requestReview();

      // Save the prompt timestamp
      promptsThisYear.push(now);
      await AsyncStorage.setItem('stack_review_prompts', JSON.stringify(promptsThisYear));
      if (__DEV__) console.log('📱 Review prompt shown successfully');

    } catch (error) {
      if (__DEV__) console.error('❌ Error with review prompt:', error.message);
    }
  };

  // Check for 7-day review trigger on app load
  useEffect(() => {
    if (dataLoaded && isAuthenticated) {
      // Small delay to not interfere with initial load
      const timer = setTimeout(() => {
        checkAndRequestReview('days');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [dataLoaded, isAuthenticated]);

  // ============================================
  // SPOT PRICE CHANGE DISPLAY TOGGLE
  // ============================================

  const toggleSpotChangeDisplayMode = async () => {
    const newMode = spotChangeDisplayMode === 'percent' ? 'amount' : 'percent';
    setSpotChangeDisplayMode(newMode);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await AsyncStorage.setItem('stack_spot_change_display_mode', newMode);
    } catch (error) {
      if (__DEV__) console.error('Failed to save spot change display mode:', error);
    }
  };

  // ============================================
  // API CALLS
  // ============================================

  // Resolves with what happened ('applied', 'stale', 'empty', 'timeout' or
  // 'failed') and never rejects. The steps and the latest-only rules live in
  // runSpotFetch, so tests can drive overlapping calls.
  const fetchSpotPrices = (silent = false) => runSpotFetch({
    gate: spotFetchGate.current,
    silent,
    // Timed from the request through the body read, so a reply whose body
    // stalls can't leave the price source on loading or hold a pull to
    // refresh open.
    fetchRaw: () => {
      if (__DEV__) console.log('📡 Fetching spot prices from:', `${API_BASE_URL}/v1/prices`);
      return fetchSpotRaw(fetch, `${API_BASE_URL}/v1/prices`, FOREGROUND_PRICE_FETCH_TIMEOUT_MS);
    },
    // Saved the way the background fetch saves them: every live spot, then
    // the reply's time once the spots have landed.
    save: (reply, savedAt) => saveSpotReply(AsyncStorage, reply, savedAt),
    onSaveError: (saveError) => {
      if (__DEV__) console.error('❌ Failed to save spot prices:', saveError?.message);
    },
    // Once no reply has landed for LIVE_GRACE_MS the header drops Live and
    // the note says when the prices on screen were fetched. The next reply
    // that lands turns Live back on.
    onMiss: () => {
      dropStaleLive({ liveAtRef: spotLiveAtRef, now: Date.now(), setLive: setSpotPricesLive });
    },
    getSource: () => priceSourceRef.current,
    setSource: (source) => {
      setPriceSource(source);
      priceSourceRef.current = source;
    },
    apply: ({ reply, savedAt, source, quotedAt, landedAt }) => {
      const { spots, liveMetals, change } = reply;
      if (liveMetals.silver) setSilverSpot(spots.silver);
      if (liveMetals.gold) setGoldSpot(spots.gold);
      if (liveMetals.platinum) setPlatinumSpot(spots.platinum);
      if (liveMetals.palladium) setPalladiumSpot(spots.palladium);
      setPriceSource(source);
      priceSourceRef.current = source;
      setPriceTimestamp(savedAt);
      setPriceQuote({ source, quotedAt: quotedAt || null });
      setLiveSpotMetals(liveMetals);
      setKnownSpotMetals(prev => mergeKnownSpots(prev, liveMetals));
      // Stamped from when the reply landed, so a reply held behind a newer
      // fetch that missed keeps only the grace it had left. A clock set back
      // since the landing reads not live, as the held slot does, and leaves
      // the stamp empty until a reply lands Live.
      stampLive({ liveAtRef: spotLiveAtRef, landedAt, now: Date.now(), setLive: setSpotPricesLive });
      setSpotLandedOnce(true);
      // Day change from change_pct, and none for a metal whose price was thrown out
      setSpotChange(change);
      // Markets closed status (client-side fallback since v1 doesn't send marketsClosed)
      setMarketsClosed(isMarketClosedClientSide());
      if (__DEV__) console.log(`💰 Prices updated: Gold $${spots.gold}, Silver $${spots.silver} (Source: ${source})`);
    },
  });

  // Pull-to-refresh handler for dashboard
  const onRefreshDashboard = async () => {
    setIsRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Fetch spot prices and sync holdings in parallel
    const promises = [fetchSpotPrices()];

    // Also sync holdings if user is signed in
    // A sync already running stands in for the pull's, which it skips, so the
    // pull waits for it and judges it. Otherwise it judges the one it starts.
    const signedIn = !!supabaseUser;
    const userIdAtPull = supabaseUser?.id;
    const accountGenAtPull = accountGenRef.current;
    const firstSeq = holdingsSyncSeqRef.current + (isSyncingRef.current ? 0 : 1);
    if (supabaseUser) {
      promises.push(syncHoldingsWithSupabase(true)); // force=true to re-sync
    }

    await Promise.all(promises);
    if (signedIn && isSyncingRef.current && holdingsSyncSeqRef.current === firstSeq) await syncEndRef.current;
    setIsRefreshing(false);
    // A pull whose sync failed says so, or the spinner just stops and the
    // stack reads as checked against the account when it wasn't
    const outcome = syncOutcomesRef.current.get(firstSeq) || { failed: false, unsent: 0 };
    const judged = { signedIn, sameAccount: accountGenRef.current === accountGenAtPull };
    if (pullFailedDue({ ...judged, failed: outcome.failed })) {
      const { title, message } = pullFailedAlert();
      Alert.alert(title, message);
      return 'failed';
    } else if (pullUnsentDue({ ...judged, unsent: outcome.unsent })) {
      // The sync worked but an edit it resent still didn't land, so the
      // save notice says so again, sharing its gap so the two never stack
      noteCloudMiss('edit', userIdAtPull);
      return 'unsent';
    }
    return 'ok';
  };

  const onRefreshAnalytics = async () => {
    setIsRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Clear cache and force refresh
    snapshotsCacheRef.current = { primaryData: null, fetched: false };
    await Promise.all([
      fetchAnalyticsSnapshots(true),
      fetchPortfolioIntelligence(),
    ]);
    setIsRefreshing(false);
  };

  // ============================================
  // TODAY TAB - INTELLIGENCE FEED
  // ============================================

  // Resolves true only when this call returned a brief. A refused or failed
  // call keeps the brief on screen but still resolves false.
  const fetchDailyBrief = async () => {
    if (!supabaseUser) {
      if (__DEV__) console.log(`📰 [Brief] Skipped: supabaseUser=${!!supabaseUser}`);
      return false;
    }
    try {
      setDailyBriefLoading(true);
      // Use EST date to match backend
      const todayEST = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
      const url = `${API_BASE_URL}/v1/daily-brief?userId=${supabaseUser.id}&date=${todayEST}`;
      if (__DEV__) console.log(`📰 [Brief] Fetching: ${url}`);
      const response = await fetch(url);
      if (__DEV__) console.log(`📰 [Brief] HTTP ${response.status}`);
      const data = await response.json();
      if (__DEV__) console.log(`📰 [Brief] Response:`, JSON.stringify(data).slice(0, 200));
      if (data.brief) {
        setDailyBrief(data.brief);
        lastBriefStateRef.current = data.brief;
        return true;
      } else if (response.ok) {
        if (__DEV__) console.log(`📰 [Brief] No brief returned (brief=${!!data.brief}, error=${data.error})`);
        setDailyBrief(null);
        lastBriefStateRef.current = null;
      } else if (__DEV__) {
        // Refused or failed (429, 500): keep whatever brief is showing.
        console.log(`📰 [Brief] HTTP ${response.status}, keeping the current brief`);
      }
      return false;
    } catch (error) {
      if (__DEV__) console.error('📰 [Brief] Fetch error:', error.message);
      return false;
    } finally {
      setDailyBriefLoading(false);
    }
  };

  const fetchPortfolioIntelligence = async () => {
    if (!supabaseUser) return;
    try {
      setPortfolioIntelLoading(true);
      const response = await fetch(`${API_BASE_URL}/v1/portfolio-intelligence?userId=${supabaseUser.id}`);
      const data = await response.json();
      if (__DEV__) console.log('🧠 [Portfolio Intel] Response:', JSON.stringify(data).slice(0, 300));

      // Helper: extract the first string value from an object (any key)
      const extractString = (obj) => {
        if (!obj || typeof obj !== 'object') return null;
        for (const val of Object.values(obj)) {
          if (typeof val === 'string' && val.length > 20) return val;
        }
        return null;
      };

      // v1 returns intelligence.text as a JSON string like {"portfolio":"actual text..."}
      // The JSON may be truncated/malformed. Extract the text content robustly.
      let text = null;
      const intel = data.intelligence || data;

      // Helper: strip JSON wrapper from a string like {"key":"value..."} → value...
      const stripJsonWrapper = (str) => {
        if (!str || typeof str !== 'string') return str;
        // If it starts with { it's likely a JSON wrapper — extract the first string value
        if (str.trimStart().startsWith('{')) {
          const match = str.match(/:\s*"([\s\S]+)/);
          if (match) {
            // Remove trailing ", } and whitespace
            return match[1].replace(/"\s*\}?\s*$/, '').replace(/\\n/g, '\n').replace(/\\"/g, '"');
          }
        }
        return str;
      };

      if (typeof intel === 'string' && intel.length > 20) {
        text = stripJsonWrapper(intel);
      } else if (intel && typeof intel === 'object') {
        if (typeof intel.text === 'string' && intel.text.length > 20) {
          // Try JSON.parse first for well-formed JSON
          try {
            const parsed = JSON.parse(intel.text);
            text = extractString(parsed);
          } catch {
            // JSON is malformed/truncated — strip the wrapper with regex
          }
          if (!text) text = stripJsonWrapper(intel.text);
        } else if (typeof intel.text === 'object' && intel.text) {
          text = extractString(intel.text);
        }
        if (!text) text = extractString(intel);
      }

      if (text) {
        setPortfolioIntel({
          text,
          costBasis: intel?.costBasis || intel?.cost_basis || null,
          purchaseStats: intel?.purchaseStats || intel?.purchase_stats || null,
          date: intel?.date || new Date().toISOString().split('T')[0],
          is_current: intel?.is_current ?? true,
        });
      } else {
        setPortfolioIntel(null);
      }
    } catch (error) {
      if (__DEV__) console.error('🧠 [Portfolio Intel] Fetch error:', error.message);
    } finally {
      setPortfolioIntelLoading(false);
    }
  };

  const fetchIntelligenceBriefs = async () => {
    let _recordCount = 0;
    try {
      setIntelligenceLoading(true);
      const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
      const response = await fetch(`${API_BASE_URL}/v1/market-intel?date=${today}`);
      const raw = await response.json();
      // Transform v1 articles → briefs format
      const severityToScore = { high: 9, medium: 5, info: 2, low: 1 };
      if (raw.articles && raw.articles.length > 0) {
        const briefs = raw.articles.map(a => ({
          id: a.id,
          date: a.published_at?.split('T')[0] || today,
          category: a.category || 'general',
          title: a.title,
          summary: a.summary,
          source: a.source ? [...new Set(a.source.split(/,\s*/).map(s => s.trim()).filter(Boolean))].join(', ') : '',
          source_url: a.source_url || '',
          relevance_score: severityToScore[a.severity] || 5,
          created_at: a.published_at || '',
        }));
        // Filter out test/placeholder briefs
        const filtered = briefs.filter(b =>
          !b.title?.toLowerCase().includes('test alert') &&
          !b.summary?.toLowerCase().includes('this is a test')
        );
        setIntelligenceBriefs(filtered);
        _recordCount = filtered.length;
      }
      setIntelligenceLastFetched(new Date());
      lastIntelligenceFetchRef.current = { count: _recordCount, fetchedAt: Date.now() };
    } catch (error) {
      if (__DEV__) console.error('Intelligence fetch error:', error);
    } finally {
      setIntelligenceLoading(false);
    }
  };

  // Fetch vault data (COMEX warehouse inventory) — v1 returns per-metal snapshots
  const fetchVaultData = async () => {
    try {
      setVaultLoading(true);
      const metals = ['gold', 'silver', 'platinum', 'palladium'];
      // Fetch both latest snapshot and 30-day history for each metal
      const [latestResults, historyResults] = await Promise.all([
        Promise.all(metals.map(async (metal) => {
          try {
            const res = await fetch(`${API_BASE_URL}/v1/vault-watch?metal=${metal}`);
            if (!res.ok) return null;
            return res.json();
          } catch { return null; }
        })),
        Promise.all(metals.map(async (metal) => {
          try {
            const res = await fetch(`${API_BASE_URL}/v1/vault-watch?metal=${metal}&days=30`);
            if (!res.ok) return null;
            return res.json();
          } catch { return null; }
        })),
      ]);
      const data = {};
      for (let i = 0; i < metals.length; i++) {
        const latest = latestResults[i];
        const histRaw = historyResults[i];
        const historyArr = (histRaw?.data?.[metals[i]] || histRaw?.history || []).map(h => ({
          date: h.date,
          registered_oz: h.registered_oz || 0,
          eligible_oz: h.eligible_oz || 0,
          combined_oz: h.combined_oz || 0,
          registered_change_oz: h.registered_change_oz || 0,
          eligible_change_oz: h.eligible_change_oz || 0,
          oversubscribed_ratio: h.oversubscribed_ratio || 0,
        }));
        // Append latest if not already in history
        if (latest) {
          const latestDate = latest.date || new Date().toISOString().split('T')[0];
          const latestEntry = {
            date: latestDate,
            registered_oz: latest.registered_oz || 0,
            eligible_oz: latest.eligible_oz || 0,
            combined_oz: latest.combined_oz || 0,
            registered_change_oz: latest.registered_change_oz || 0,
            eligible_change_oz: latest.eligible_change_oz || 0,
            oversubscribed_ratio: latest.oversubscribed_ratio || 0,
          };
          if (!historyArr.some(h => h.date === latestDate)) {
            historyArr.push(latestEntry);
          }
        }
        // Sort by date ascending
        historyArr.sort((a, b) => a.date.localeCompare(b.date));
        data[metals[i]] = historyArr.length > 0 ? historyArr : (latest ? [{
          date: latest.date || new Date().toISOString().split('T')[0],
          registered_oz: latest.registered_oz || 0,
          eligible_oz: latest.eligible_oz || 0,
          combined_oz: latest.combined_oz || 0,
          registered_change_oz: latest.registered_change_oz || 0,
          eligible_change_oz: latest.eligible_change_oz || 0,
          oversubscribed_ratio: latest.oversubscribed_ratio || 0,
        }] : []);
      }
      setVaultData(data);
      setVaultLastFetched(new Date());
    } catch (error) {
      if (__DEV__) console.error('Vault data fetch error:', error);
    } finally {
      setVaultLoading(false);
    }
  };

  // Fetch intelligence + vault data when switching to Today tab
  useEffect(() => {
    if (currentScreen === 'Dashboard') {
      if (!dashboardMountedRef.current) {
        dashboardMountedRef.current = true;
        logLifecycleEvent('app:dashboard_mount');
      }
      if (!intelligenceLastFetched) {
        logLifecycleEvent('app:dashboard_fetch_intelligence_start');
        const _t = Date.now();
        // fetchIntelligenceBriefs swallows errors internally. Derive ok from
        // the post-call ref: a fresher fetchedAt (> _t) proves the success
        // path ran. recordCount is reported for visibility but does NOT gate
        // ok — a successful empty response (quiet news day, all articles
        // filtered as test placeholders) is still a successful fetch, and
        // conflating it with a network failure would mask real failures
        // behind data-availability noise.
        fetchIntelligenceBriefs().then(() => {
          const post = lastIntelligenceFetchRef.current;
          const ok = post.fetchedAt > _t;
          logLifecycleEvent('app:dashboard_fetch_intelligence_end', {
            ok,
            durationMs: Date.now() - _t,
            recordCount: post.count,
          });
        }).catch((err) => {
          // Defense in depth: helper currently catches its own errors.
          logLifecycleEvent('app:dashboard_fetch_intelligence_end', { ok: false, durationMs: Date.now() - _t, error: err?.message || String(err) });
        });
      }
      if (!vaultLastFetched) fetchVaultData();
    }
  }, [currentScreen]);

  // Fetch daily brief when tab or user changes
  useEffect(() => {
    if (currentScreen === 'Dashboard' && supabaseUser && (!dailyBrief || !dailyBrief.is_current)) {
      logLifecycleEvent('app:dashboard_fetch_brief_start');
      const _t = Date.now();
      // fetchDailyBrief swallows errors internally and resolves true only
      // when this call returned a brief. false can mean "API said no brief
      // today" or a refused or failed call; a failed call keeps the older
      // brief on screen, so read its metadata only on a true.
      fetchDailyBrief().then((gotBrief) => {
        const briefState = gotBrief ? lastBriefStateRef.current : null;
        logLifecycleEvent('app:dashboard_fetch_brief_end', {
          ok: gotBrief === true,
          durationMs: Date.now() - _t,
          isCurrent: briefState?.is_current ?? null,
          briefDate: briefState?.date ?? null,
        });
      }).catch((err) => {
        // Defense in depth: helper currently catches its own errors.
        logLifecycleEvent('app:dashboard_fetch_brief_end', { ok: false, durationMs: Date.now() - _t, error: err?.message || String(err) });
      });
    }
  }, [currentScreen, supabaseUser]);

  // Fetch the Stack Signal for Today's brief card and teaser. A Today visit
  // asks at most every 15 minutes, so an app left open overnight picks up the
  // new Signal. A pull to refresh always asks. A failed ask doesn't start the
  // wait, so the next visit tries again.
  const lastSignalAskRef = useRef(0);
  const refreshTodaySignal = (force = false) => {
    const now = Date.now();
    if (!signalFetchDue(lastSignalAskRef.current, now, force)) return Promise.resolve();
    lastSignalAskRef.current = now;
    logLifecycleEvent('app:dashboard_fetch_signal_start');
    const _t = Date.now();
    return stackSignalAPI.fetchDaily().then(res => {
      // Match the daily-shape predicate used by openStackSignal and
      // fetchStackSignalData: a real signal arrives either as { signal: {...} }
      // or as a flat object with an .id. Anything else, including HTTP error
      // envelopes like { error: ... }, fails this test and counts as not-ok.
      // stackSignalAPI.fetchDaily does not check res.ok, so we cannot rely on
      // promise rejection alone to surface backend failures here.
      const daily = res?.signal || (res?.id ? res : null);
      if (daily) setStackSignalDaily(daily);
      const ok = daily !== null;
      if (!ok) lastSignalAskRef.current = 0;
      logLifecycleEvent('app:dashboard_fetch_signal_end', { ok, durationMs: Date.now() - _t, recordCount: ok ? 1 : 0 });
    }).catch((err) => {
      lastSignalAskRef.current = 0;
      logLifecycleEvent('app:dashboard_fetch_signal_end', { ok: false, durationMs: Date.now() - _t, error: err?.message || String(err) });
    });
  };
  useEffect(() => {
    if (currentScreen === 'Dashboard') refreshTodaySignal();
  }, [currentScreen]);

  // Fetch Stack Signal data when switching to Signal tab
  useEffect(() => {
    if (currentScreen === 'StackSignal') {
      if (!stackSignalDaily) {
        stackSignalAPI.fetchDaily().then(res => {
          const daily = res?.signal || (res?.id ? res : null);
          if (daily) setStackSignalDaily(daily);
        }).catch(() => {});
      }
      if (stackSignalArticles.length === 0) {
        fetchStackSignalData();
      }
    }
  }, [currentScreen]);

  // Load Troy Chat conversations on auth and when Troy tab opens
  useEffect(() => {
    if (supabaseUser) {
      console.log('[Troy] Fetching conversations...');
      troyAPI.listConversations().then(result => {
        // A refused or failed call comes back as { error }. Keep the list on
        // screen rather than showing "No conversations yet".
        const convos = Array.isArray(result?.conversations) ? result.conversations : (Array.isArray(result) ? result : null);
        if (!convos) return;
        console.log('[Troy] Fetched conversations:', convos.length);
        setTroyConversations(convos);
      }).catch(() => {});
    }
  }, [supabaseUser?.id, currentScreen]);

  // Fetch and display daily brief when user taps the suggestion chip
  const fetchAndShowDailyBrief = async () => {
    if (!supabaseUser) return;
    setTroyLoading(true);
    try {
      const todayEST = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
      const res = await fetch(`${API_BASE_URL}/v1/daily-brief?userId=${supabaseUser.id}&date=${todayEST}`);
      const data = await res.json();

      if (data.brief && data.brief.brief_text) {
        const brief = data.brief;
        const goldDir = spotChange?.gold?.percent >= 0 ? 'up' : 'down';
        const goldPct = Math.abs(spotChange?.gold?.percent || 0).toFixed(1);
        const greeting = `Good morning. **Gold at $${goldSpot?.toLocaleString()}**, ${goldDir} ${goldPct}%. **Silver at $${silverSpot?.toFixed(2)}**.\n\n${brief.brief_text}`;

        const briefMessage = {
          id: `brief-${Date.now()}`,
          role: 'assistant',
          content: greeting,
          created_at: new Date().toISOString(),
          preview: { type: 'daily_brief', data: brief },
        };
        setTroyMessages(prev => [...prev, briefMessage]);
      } else {
        setTroyMessages(prev => [...prev, {
          id: `brief-empty-${Date.now()}`,
          role: 'assistant',
          content: "No daily brief available yet. Markets may be closed, or the brief hasn't been generated. Check back later.",
          created_at: new Date().toISOString(),
        }]);
      }
    } catch (e) {
      if (__DEV__) console.log('Daily brief fetch failed:', e.message);
      setTroyMessages(prev => [...prev, {
        id: `brief-err-${Date.now()}`,
        role: 'assistant',
        content: "Couldn't load today's brief right now. Try again in a moment.",
        created_at: new Date().toISOString(),
      }]);
    }
    setTroyLoading(false);
  };

  const onRefreshToday = async () => {
    setIsRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await Promise.all([
      fetchIntelligenceBriefs(),
      fetchVaultData(),
      fetchSpotPrices(true),
      fetchDailyBrief(),
      refreshTodaySignal(true),
    ]);
    setIsRefreshing(false);
  };

  const onRefreshSignal = async () => {
    setIsRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await fetchStackSignalData();
    setIsRefreshing(false);
  };

  /**
   * Fetch historical spot price for a given date
   *
   * The API returns a three-tier response:
   * - Pre-2006: Monthly averages (granularity: 'monthly')
   * - 2006+: ETF-derived daily prices (granularity: 'daily' or 'estimated_intraday')
   * - Recent: Minute-level from our database (granularity: 'minute')
   *
   * @param {string} date - Date in YYYY-MM-DD format
   * @param {string} metal - 'gold' or 'silver'
   * @param {string} time - Optional time in HH:MM format for intraday estimation
   * @returns {Object} { price, source, granularity, dailyRange, note }
   */
  const fetchHistoricalSpot = async (date, metal, time = null) => {
    if (!date || date.length < 10) return { price: null, source: null };
    try {
      let url = `${API_BASE_URL}/v1/historical-spot?date=${date}`;
      if (metal) url += `&metal=${metal}`;
      if (time) url += `&time=${time}`;

      if (__DEV__) console.log(`📅 Fetching historical spot: ${url}`);
      const response = await fetch(url);
      const data = await response.json();

      if (__DEV__) {
        if (__DEV__) console.log('📅 Historical spot API response:', JSON.stringify(data, null, 2));

        // Log granularity-based warnings
        if (data.granularity === 'monthly' || data.granularity === 'monthly_fallback') {
          if (__DEV__) console.log('⚠️ Using monthly average (pre-2006 or fallback)');
        } else if (data.granularity === 'estimated_intraday') {
          if (__DEV__) console.log('📊 Using time-weighted intraday estimate');
        } else if (data.granularity === 'minute') {
          if (__DEV__) console.log('✅ Using exact minute-level price from our records');
        }

        if (data.note) {
          if (__DEV__) console.log(`📝 Note: ${data.note}`);
        }
      }

      if (data.success) {
        // Get the price for the requested metal (or default to the response format)
        const metalKey = metal || metalTab;
        const price = data.price || data[metalKey];

        return {
          price: price,
          source: data.source,
          granularity: data.granularity,
          dailyRange: data.dailyRange ? data.dailyRange[metalKey] : null,
          note: data.note,
          // Also return full response for all metals if needed
          gold: data.gold,
          silver: data.silver,
          platinum: data.platinum,
          palladium: data.palladium,
        };
      }
    } catch (error) {
      if (__DEV__) console.log('❌ Could not fetch historical spot:', error.message);
    }
    // No historical data available - return null instead of current spot
    // to prevent contaminating saved spotPrice with today's price
    return {
      price: null,
      source: 'unavailable',
      granularity: null
    };
  };

  const handleDateChange = async (date) => {
    const ticket = spotLookupGate.current.begin();
    setForm(prev => ({ ...prev, datePurchased: date }));
    setSpotPriceSource(null);
    setHistoricalSpotSuggestion(null);

    if (date.length === 10) {
      const result = await fetchHistoricalSpot(date, metalTab, form.timePurchased || null);
      if (!spotLookupGate.current.isCurrent(ticket)) return;
      if (result.price) {
        setHistoricalSpotSuggestion({ price: result.price, source: result.source, date });
        if (spotLookupGate.current.mayFill(ticket)) {
          spotTypedRef.current = false;
          setForm(prev => ({ ...prev, spotPrice: result.price.toString() }));
          setSpotPriceSource(result.source);
        }
      }
    }
  };

  // Handle time change - refetch historical spot with time for minute-level precision
  const handleTimeChange = async (time) => {
    const ticket = spotLookupGate.current.begin();
    setForm(prev => ({ ...prev, timePurchased: time }));

    const timeValid = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(time);
    const hasDate = form.datePurchased && form.datePurchased.length === 10;

    if (timeValid && hasDate) {
      setSpotPriceSource(null);
      setHistoricalSpotSuggestion(null);

      const result = await fetchHistoricalSpot(form.datePurchased, metalTab, time);
      if (!spotLookupGate.current.isCurrent(ticket)) return;
      if (result.price) {
        setHistoricalSpotSuggestion({ price: result.price, source: result.source, date: form.datePurchased });
        if (spotLookupGate.current.mayFill(ticket)) {
          spotTypedRef.current = false;
          setForm(prev => ({ ...prev, spotPrice: result.price.toString() }));
          setSpotPriceSource(result.source);
        }
      }
    }
  };

  // Handle metal tab change — auto-update spot price for the new metal
  const handleMetalTabChange = async (newMetal) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const ticket = spotLookupGate.current.begin();
    // A quick pick from the old metal would save under the new one, so it clears
    if (!editingItem && newMetal !== metalTab) setForm(prev => formAfterMetalChange(prev, metalTab));
    setMetalTab(newMetal);

    // Map metal keys to current live spot prices
    const liveSpots = { gold: goldSpot, silver: silverSpot, platinum: platinumSpot, palladium: palladiumSpot };

    if (form.datePurchased && form.datePurchased.length === 10) {
      // Date is set — fetch historical spot for the new metal
      setSpotPriceSource(null);
      setHistoricalSpotSuggestion(null);
      const result = await fetchHistoricalSpot(form.datePurchased, newMetal, form.timePurchased || null);
      if (!spotLookupGate.current.isCurrent(ticket)) return;
      if (result.price) {
        setHistoricalSpotSuggestion({ price: result.price, source: result.source, date: form.datePurchased });
        if (spotLookupGate.current.mayFill(ticket)) {
          spotTypedRef.current = false;
          setForm(prev => ({ ...prev, spotPrice: result.price.toString() }));
          setSpotPriceSource(result.source);
        }
      } else if (spotLookupGate.current.mayFill(ticket)) {
        // Fallback to current live spot
        spotTypedRef.current = false;
        setForm(prev => ({ ...prev, spotPrice: String(liveSpots[newMetal] || 0) }));
        setSpotPriceSource('current-fallback');
      }
    } else {
      // No date — use current live spot price for the new metal
      spotTypedRef.current = false;
      setForm(prev => ({ ...prev, spotPrice: String(liveSpots[newMetal] || 0) }));
      setSpotPriceSource('current-spot');
    }
  };

  // ============================================
  // RECEIPT SCANNING
  // ============================================


  // Process a single image and return items
  const processImage = async (asset, imageIndex, totalImages) => {
    if (__DEV__) console.log(`📷 Processing image ${imageIndex + 1}/${totalImages}`);
    if (__DEV__) console.log(`   URI: ${asset.uri}`);
    if (__DEV__) console.log(`   Width: ${asset.width}px, Height: ${asset.height}px`);

    // Read file as base64
    const fileInfo = await FileSystem.getInfoAsync(asset.uri, { size: true });
    const fileSizeKB = fileInfo.size ? (fileInfo.size / 1024).toFixed(0) : '?';
    const fileSizeMB = fileInfo.size ? (fileInfo.size / (1024 * 1024)).toFixed(1) : '?';

    const fullBase64 = await FileSystem.readAsStringAsync(asset.uri, {
      encoding: FileSystem.EncodingType.Base64
    });

    if (__DEV__) console.log(`   File size: ${fileSizeKB} KB`);
    if (__DEV__) console.log(`   Base64 length: ${fullBase64.length} characters`);

    const mimeType = asset.mimeType || asset.type || 'image/jpeg';
    const payloadSizeMB = (JSON.stringify({ image: fullBase64, mimeType, originalSize: fileInfo.size }).length / (1024 * 1024)).toFixed(1);

    if (__DEV__) console.log(`   Payload size: ~${payloadSizeMB} MB`);

    // Fetch with 60-second timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    try {
      const response = await fetch(`${API_BASE_URL}/v1/scan-receipt`, {
        method: 'POST',
        body: JSON.stringify({
          image: fullBase64,
          mimeType: mimeType,
          originalSize: fileInfo.size
        }),
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorBody = await response.text().catch(() => '(could not read body)');
        const errMsg = `Server returned ${response.status}: ${errorBody.substring(0, 200)}`;
        console.error(`❌ Scan API error: ${errMsg}`);
        throw new Error(errMsg);
      }

      const raw = await response.json();
      // Normalize: stg-api nests results under `data`, old Railway backend was flat
      if (raw.data && typeof raw.data === 'object') {
        return { success: raw.success, ...raw.data };
      }
      return raw;
    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError.name === 'AbortError') {
        throw new Error(`Scan timed out after 60s (image ${fileSizeMB} MB, payload ~${payloadSizeMB} MB)`);
      }
      throw fetchError;
    }
  };

  // Perform the actual scan after tips
  const performScan = async (source) => {
    // Check scan limit first
    if (!checkScanLimit()) return;

    let result;

    if (source === 'camera') {
      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Please allow access to your camera to take photos of receipts.');
        return;
      }
      result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
    } else {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Please allow access to your photos.');
        return;
      }
      // Allow multiple selection for gallery (up to 5 images)
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
        allowsMultipleSelection: true,
        selectionLimit: 5
      });
    }

    if (result.canceled) return;

    if (!result.assets || result.assets.length === 0) {
      Alert.alert('Error', 'No image selected');
      return;
    }

    const totalImages = result.assets.length;
    setScanStatus('scanning');
    setScanMessage(`Analyzing ${totalImages} image${totalImages > 1 ? 's' : ''}...`);

    try {
      // Process all images and combine results
      let allItems = [];
      let dealer = '';
      let purchaseDate = '';
      let purchaseTime = '';
      let successCount = 0;

      for (let i = 0; i < result.assets.length; i++) {
        const asset = result.assets[i];
        setScanMessage(`Analyzing image ${i + 1} of ${totalImages}...`);

        try {
          const data = await processImage(asset, i, totalImages);

          if (data.success && data.items && data.items.length > 0) {
            allItems = [...allItems, ...data.items];
            // Use first found dealer/date/time
            if (!dealer && data.dealer) dealer = data.dealer;
            if (!purchaseDate && data.purchaseDate) purchaseDate = parseDate(data.purchaseDate);
            if (!purchaseTime && data.purchaseTime) purchaseTime = data.purchaseTime;
            successCount++;
            console.log(`✅ Image ${i + 1}: Found ${data.items.length} items`);
          } else {
            console.log(`⚠️ Image ${i + 1}: No items found. Response:`, JSON.stringify(data).substring(0, 300));
          }
        } catch (imgError) {
          console.error(`❌ Image ${i + 1} failed:`, imgError.message);
          // Surface error visibly in TestFlight
          if (totalImages === 1) {
            // Single image — show error immediately (outer catch won't help since we swallowed it)
            setScanStatus('error');
            setScanMessage(`Scan failed: ${imgError.message.substring(0, 100)}`);
            setTimeout(() => { setScanStatus(null); setScanMessage(''); }, 8000);
            return;
          }
        }
      }

      // Only increment scan count once for the batch
      if (allItems.length > 0) {
        await incrementScanCount();
      }

      // Deduplicate items (same description, quantity, and unit price)
      const uniqueItems = [];
      const seen = new Set();
      for (const item of allItems) {
        const key = `${item.description}|${item.quantity}|${item.unitPrice}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueItems.push(item);
        }
      }
      const duplicatesRemoved = allItems.length - uniqueItems.length;
      if (duplicatesRemoved > 0 && __DEV__) {
        if (__DEV__) console.log(`🔄 Removed ${duplicatesRemoved} duplicate item(s)`);
      }

      const data = { success: uniqueItems.length > 0, items: uniqueItems, dealer, purchaseDate, purchaseTime };
      if (__DEV__) console.log(`📄 Combined results: ${uniqueItems.length} unique items from ${successCount}/${totalImages} images`);

      // Handle multi-item receipt response
      if (data.success && data.items && data.items.length > 0) {
        const items = data.items;

        if (__DEV__) console.log(`✅ Found ${items.length} item(s) on receipt`);

        // Count items by metal type
        const silverCount = items.filter(item => item.metal === 'silver').length;
        const goldCount = items.filter(item => item.metal === 'gold').length;
        const otherCount = items.length - silverCount - goldCount;

        // Build summary message
        let summary = `Found ${items.length} item${items.length > 1 ? 's' : ''}`;
        if (silverCount > 0 || goldCount > 0) {
          const parts = [];
          if (silverCount > 0) parts.push(`${silverCount} Silver`);
          if (goldCount > 0) parts.push(`${goldCount} Gold`);
          if (otherCount > 0) parts.push(`${otherCount} Other`);
          summary += `: ${parts.join(', ')}`;
        }

        // Process ALL items and prepare them for preview
        const processedItems = [];
        for (const item of items) {
          const extractedMetal = holdingMetal(item.metal);

          // Get historical spot price for this item (with time if available)
          let spotPrice = '';
          if (purchaseDate.length === 10) {
            const result = await fetchHistoricalSpot(purchaseDate, extractedMetal, purchaseTime || null);
            if (result.price) spotPrice = result.price.toString();
          }

          let unitPrice = parseFloat(item.unitPrice) || 0;
          const ozt = parseFloat(item.ozt) || 0;
          const spotNum = parseFloat(spotPrice) || 0;
          const qty = parseInt(item.quantity) || 1;
          const parsedExtPrice = parseFloat(item.extPrice);
          let extPrice = parsedExtPrice > 0 ? parsedExtPrice : unitPrice * qty;

          // Spot price sanity check - precious metals almost never sell below spot
          let priceWarning = null;
          if (spotNum > 0 && ozt > 0) {
            const minExpectedPrice = spotNum * ozt;

            if (unitPrice < minExpectedPrice) {
              // Price is suspiciously low - try recalculating from ext price
              if (__DEV__) console.log(`⚠️ Price sanity check: $${unitPrice} < spot value $${minExpectedPrice.toFixed(2)}`);

              if (extPrice > 0 && qty > 0) {
                const recalculatedPrice = Math.round((extPrice / qty) * 100) / 100;
                if (__DEV__) console.log(`   Trying extPrice/qty: $${extPrice} / ${qty} = $${recalculatedPrice}`);

                if (recalculatedPrice >= minExpectedPrice) {
                  // Recalculated price makes sense, use it
                  if (__DEV__) console.log(`   ✓ Using recalculated price: $${recalculatedPrice}`);
                  unitPrice = recalculatedPrice;
                } else {
                  // Still below spot - flag for manual review
                  priceWarning = `Price $${unitPrice.toFixed(2)} is below spot value ($${minExpectedPrice.toFixed(2)}) - please verify`;
                  if (__DEV__) console.log(`   ⚠️ Still below spot, adding warning`);
                }
              } else {
                // No ext price to verify with - flag for manual review
                priceWarning = `Price $${unitPrice.toFixed(2)} is below spot value ($${minExpectedPrice.toFixed(2)}) - please verify`;
                if (__DEV__) console.log(`   ⚠️ No ext price to verify, adding warning`);
              }
            }
          }

          // Recalculate extPrice from final unitPrice (may have been corrected by sanity check)
          extPrice = Math.round(unitPrice * qty * 100) / 100;

          let premium = '0';
          if (unitPrice > 0 && spotNum > 0 && ozt > 0) {
            premium = (unitPrice - (spotNum * ozt)).toFixed(2);
          }

          processedItems.push({
            metal: extractedMetal,
            productName: item.description || '',
            source: dealer,
            datePurchased: purchaseDate,
            timePurchased: purchaseTime || undefined,
            ozt: parseFloat(item.ozt) || 0,
            quantity: qty,
            unitPrice: unitPrice,
            extPrice: extPrice,
            taxes: 0,
            shipping: 0,
            spotPrice: parseFloat(spotPrice) || 0,
            premium: parseFloat(premium) || 0,
            priceWarning: priceWarning,
          });
        }

        // Store scanned items and metadata
        setScannedItems(processedItems);
        setScannedMetadata({ purchaseDate, purchaseTime, dealer });

        // Show success message with haptic feedback
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setScanStatus('success');
        setScanMessage(summary);

        // Close the add modal and show preview modal
        setShowAddModal(false);
        setShowScannedItemsPreview(true);

        if (__DEV__) console.log(`✅ Processed ${processedItems.length} items for preview`);
      } else {
        console.log('⚠️ Server returned success=false or no items found');
        setScanStatus('error');
        setScanMessage("Couldn't read receipt. This scan didn't count against your limit.");
      }
    } catch (error) {
      console.error('❌ Scan receipt error:', error.message);
      setScanStatus('error');
      setScanMessage(`Scan failed: ${error.message.substring(0, 120)}`);
    }

    setTimeout(() => { setScanStatus(null); setScanMessage(''); }, 5000);
  };
  performScanRef.current = performScan;

  // ============================================
  // SPREADSHEET IMPORT (with Dealer Templates)
  // ============================================

  const importSpreadsheet = async () => {
    // Check scan limit first
    if (!checkScanLimit()) return;

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      // Safety check for assets array
      if (!result.assets || result.assets.length === 0) {
        Alert.alert('Error', 'No file selected');
        setScanStatus(null);
        return;
      }

      const file = result.assets[0];
      if (__DEV__) console.log('📊 Spreadsheet selected:', file.name);

      // Read file content
      const fileContent = await FileSystem.readAsStringAsync(file.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // Convert base64 to binary
      const binaryString = atob(fileContent);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      // Parse with XLSX - use raw:true to prevent date conversion to serial numbers
      // Loaded on first import so the spreadsheet parser stays out of cold start
      const XLSX = require('xlsx');
      const workbook = XLSX.read(bytes, { type: 'array', cellDates: true, raw: false });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, raw: false, dateNF: 'yyyy-mm-dd' });

      if (rows.length < 2) {
        Alert.alert('Invalid Spreadsheet', "Spreadsheet must have at least a header row and one data row. This didn't count against your scan limit.");
        return;
      }

      // Get headers for detection
      const headers = rows[0].map(h => String(h || '').toLowerCase().trim());

      // Try to auto-detect format from headers and filename
      const detectedDealer = detectDealerFromHeaders(headers, file.name);

      if (detectedDealer) {
        // Auto-detected format - process immediately
        if (__DEV__) console.log(`🏪 Auto-detected format: ${DEALER_TEMPLATES[detectedDealer].name}`);
        await processSpreadsheetWithDealer(rows, headers, detectedDealer);
      } else {
        // Unrecognized format - show dealer selector
        setPendingImportFile({ rows, headers, fileName: file.name });
        setShowDealerSelector(true);
      }

    } catch (error) {
      if (__DEV__) console.error('❌ Import error:', error);
      Alert.alert('Import Failed', `Could not import spreadsheet. This didn't count against your scan limit.\n\n${error.message}`);
    }
  };

  // Process spreadsheet with selected dealer template
  const processSpreadsheetWithDealer = async (rows, headers, dealerKey) => {
    try {
      const template = DEALER_TEMPLATES[dealerKey];
      if (__DEV__) console.log(`📊 Processing with template: ${template.name}`);

      // Build column finder for this template
      const findColumn = (possibleNames) => {
        if (!possibleNames) return -1;
        for (const name of possibleNames) {
          const index = headers.findIndex(h => h.includes(name.toLowerCase()));
          if (index !== -1) return index;
        }
        return -1;
      };

      // Map columns based on template
      const colMap = {
        productName: findColumn(template.columnMap.product),
        metal: findColumn(template.columnMap.metal || []),
        quantity: findColumn(template.columnMap.quantity),
        unitPrice: findColumn(template.columnMap.unitPrice),
        date: findColumn(template.columnMap.date),
        time: findColumn(template.columnMap.time || []),
        dealer: findColumn(template.columnMap.dealer || []),
        ozt: findColumn(template.columnMap.ozt || []),
        taxes: findColumn(template.columnMap.taxes || []),
        shipping: findColumn(template.columnMap.shipping || []),
        spotPrice: findColumn(template.columnMap.spotPrice || []),
        premium: findColumn(template.columnMap.premium || []),
      };

      // For dealer-specific templates, also check generic column names as fallback
      if (dealerKey !== 'generic' && dealerKey !== 'stacktracker') {
        const genericTemplate = DEALER_TEMPLATES['generic'];
        if (colMap.productName === -1) colMap.productName = findColumn(genericTemplate.columnMap.product);
        if (colMap.metal === -1) colMap.metal = findColumn(genericTemplate.columnMap.metal);
        if (colMap.quantity === -1) colMap.quantity = findColumn(genericTemplate.columnMap.quantity);
        if (colMap.unitPrice === -1) colMap.unitPrice = findColumn(genericTemplate.columnMap.unitPrice);
        if (colMap.date === -1) colMap.date = findColumn(genericTemplate.columnMap.date);
        if (colMap.ozt === -1) colMap.ozt = findColumn(genericTemplate.columnMap.ozt);
      }

      // Check if we have at least a product name column
      if (colMap.productName === -1) {
        Alert.alert(
          'Missing Columns',
          `Couldn't find a product name column in this ${template.name} export. This didn't count against your scan limit.\n\nExpected columns: ${template.columnMap.product?.join(', ')}`
        );
        return;
      }

      // Parse data rows
      const parsedData = [];
      let skippedCount = 0;

      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (!row || row.length === 0) continue;

        const productName = String(row[colMap.productName] || '').trim();
        if (!productName) continue;

        // Get metal from column or auto-detect from product name
        let metal = null;
        if (colMap.metal !== -1) {
          const metalRaw = String(row[colMap.metal] || '').toLowerCase().trim();
          metal = metalRaw.includes('gold') ? 'gold'
            : metalRaw.includes('silver') ? 'silver'
            : metalRaw.includes('platinum') ? 'platinum'
            : metalRaw.includes('palladium') ? 'palladium'
            : null;
        }
        if (!metal) {
          metal = detectMetalFromName(productName);
        }

        // Skip if we still can't determine the metal
        if (!metal) {
          if (__DEV__) console.log(`⏭️ Skipping (no metal detected): ${productName}`);
          skippedCount++;
          continue;
        }

        // Get OZT from column or auto-detect from product name
        let ozt = colMap.ozt !== -1 ? parseFloat(row[colMap.ozt]) : null;
        if (!ozt || ozt <= 0) {
          ozt = detectOztFromName(productName);
        }
        if (!ozt || ozt <= 0) {
          ozt = 1; // Default to 1 oz if can't detect
        }

        // Get dealer from column or use template's auto-dealer
        let source = '';
        if (colMap.dealer !== -1 && row[colMap.dealer]) {
          source = String(row[colMap.dealer]);
        } else if (template.autoDealer) {
          source = template.autoDealer;
        }

        // Parse other fields
        const quantity = colMap.quantity !== -1 ? (parseInt(row[colMap.quantity]) || 1) : 1;
        const unitPrice = colMap.unitPrice !== -1 ? (parseFloat(row[colMap.unitPrice]) || 0) : 0;
        const dateRaw = colMap.date !== -1 ? row[colMap.date] : null;
        const datePurchased = dateRaw ? parseDate(String(dateRaw)) : '';
        const timeRaw = colMap.time !== -1 ? row[colMap.time] : null;
        const timePurchased = timeRaw ? String(timeRaw).trim() : '';

        // Parse optional extra fields (Stack Tracker export has these)
        const taxes = colMap.taxes !== -1 ? (parseFloat(row[colMap.taxes]) || 0) : 0;
        const shipping = colMap.shipping !== -1 ? (parseFloat(row[colMap.shipping]) || 0) : 0;
        const spotPrice = colMap.spotPrice !== -1 ? (parseFloat(row[colMap.spotPrice]) || 0) : 0;
        const premium = colMap.premium !== -1 ? (parseFloat(row[colMap.premium]) || 0) : 0;

        parsedData.push({
          productName,
          metal,
          quantity,
          unitPrice,
          datePurchased,
          timePurchased,
          source,
          ozt,
          taxes,
          shipping,
          spotPrice,
          premium,
          autoDetected: {
            metal: colMap.metal === -1 || !row[colMap.metal],
            ozt: colMap.ozt === -1 || !row[colMap.ozt] || parseFloat(row[colMap.ozt]) <= 0,
          },
        });
      }

      if (parsedData.length === 0) {
        Alert.alert(
          'No Data Found',
          `No valid items found in spreadsheet.${skippedCount > 0 ? ` ${skippedCount} items skipped (couldn't detect metal type).` : ''}\n\nThis didn't count against your scan limit.`
        );
        return;
      }

      // Deduplicate within the CSV (same product name, quantity, unit price, date)
      const uniqueParsedData = [];
      const seenItems = new Set();
      let duplicatesInFile = 0;
      for (const item of parsedData) {
        const key = `${item.productName}|${item.quantity}|${item.unitPrice}|${item.datePurchased}`;
        if (!seenItems.has(key)) {
          seenItems.add(key);
          uniqueParsedData.push(item);
        } else {
          duplicatesInFile++;
        }
      }
      if (duplicatesInFile > 0 && __DEV__) {
        if (__DEV__) console.log(`🔄 Removed ${duplicatesInFile} duplicate rows from CSV`);
      }

      // Only increment scan count on successful parsing
      await incrementScanCount();

      // Clear pending file and dealer selector
      setPendingImportFile(null);
      setShowDealerSelector(false);
      setSelectedDealer(null);

      // Show preview
      setImportData(uniqueParsedData);
      setShowImportPreview(true);

      const message = skippedCount > 0
        ? `📊 Parsed ${uniqueParsedData.length} items from ${template.name} (${skippedCount} skipped${duplicatesInFile > 0 ? `, ${duplicatesInFile} duplicates removed` : ''})`
        : `📊 Parsed ${uniqueParsedData.length} items from ${template.name}${duplicatesInFile > 0 ? ` (${duplicatesInFile} duplicates removed)` : ''}`;
      if (__DEV__) console.log(message);

    } catch (error) {
      if (__DEV__) console.error('❌ Process spreadsheet error:', error);
      Alert.alert('Import Failed', `Could not process spreadsheet. This didn't count against your scan limit.\n\n${error.message}`);
    }
  };

  // Handle dealer selection from modal
  const handleDealerSelected = async (dealerKey) => {
    if (!pendingImportFile) return;
    await processSpreadsheetWithDealer(pendingImportFile.rows, pendingImportFile.headers, dealerKey);
  };

  // A sync uploads the stack it read and then swaps in the cloud's copy, so
  // holdings added while it runs can land in the cloud after it read and drop
  // off the phone at the swap. Every add waits for it, with nothing cleared.
  const addWaitsForSync = () => {
    if (!supabaseUser || !isSyncingRef.current) return false;
    Alert.alert('Syncing', 'Your stack is syncing. Please try again in a moment.');
    return true;
  };

  const confirmImport = () => {
    if (addWaitsForSync()) return;
    try {
      let silverCount = 0;
      let goldCount = 0;
      let skippedDuplicates = 0;
      const newItems = [];

      // Build a set of existing items for duplicate detection
      const existingKeys = new Set();
      silverItems.forEach(item => {
        existingKeys.add(`silver|${item.productName}|${item.quantity}|${item.unitPrice}|${item.datePurchased || ''}`);
      });
      goldItems.forEach(item => {
        existingKeys.add(`gold|${item.productName}|${item.quantity}|${item.unitPrice}|${item.datePurchased || ''}`);
      });

      importData.forEach((item, index) => {
        // Check for duplicate against existing holdings
        const itemKey = `${item.metal}|${item.productName}|${item.quantity}|${item.unitPrice}|${item.datePurchased || ''}`;
        if (existingKeys.has(itemKey)) {
          skippedDuplicates++;
          if (__DEV__) console.log(`⏭️ Skipping duplicate: ${item.productName}`);
          return; // Skip this item
        }
        existingKeys.add(itemKey); // Prevent duplicates within the same import batch

        const newItem = asAddedBy({
          id: Date.now() + index,
          productName: item.productName,
          source: item.source,
          datePurchased: item.datePurchased,
          timePurchased: item.timePurchased || undefined,
          ozt: item.ozt,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          taxes: item.taxes || 0,
          shipping: item.shipping || 0,
          spotPrice: item.spotPrice || 0,
          premium: item.premium || 0,
        }, !!supabaseUser);

        const importSetters = { silver: setSilverItems, gold: setGoldItems, platinum: setPlatinumItems, palladium: setPalladiumItems };
        const metalKey = (item.metal || 'silver').toLowerCase();
        const setter = importSetters[metalKey] || setSilverItems;
        setter(prev => [...prev, newItem]);
        if (metalKey === 'silver') silverCount++;
        else if (metalKey === 'gold') goldCount++;
        newItems.push({ ...newItem, metal: metalKey });
      });

      noteHoldingsAdded(silverItems.length + goldItems.length + platinumItems.length + palladiumItems.length, newItems.length);

      // Sync to Supabase if signed in
      if (supabaseUser && newItems.length > 0) {
        const userId = supabaseUser.id;
        // A reset, restore or another account's stack since the write began drops its mark
        const stackGen = foreignSwapGenRef.current;
        trackHoldingWrite(async () => {
          for (const item of newItems) {
            const { data, error } = await addHolding(userId, item, item.metal);
            if (error) markForRetry(item.metal, item.id, userId, stackGen);
            else knownRowsRef.current.note(item.id, data?.id, userId);
          }
          if (__DEV__) console.log(`Synced ${newItems.length} imported items to Supabase`);
        });
      }

      // Haptic feedback
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      const totalImported = newItems.length;
      const duplicateMsg = skippedDuplicates > 0 ? `\n(${skippedDuplicates} duplicate${skippedDuplicates > 1 ? 's' : ''} skipped)` : '';

      Alert.alert(
        'Import Successful',
        `Imported ${totalImported} items${duplicateMsg}`,
        [{ text: 'Great!', onPress: () => {
          setShowImportPreview(false);
          setImportData([]);
          setMetalTab('both');
        }}]
      );
    } catch (error) {
      if (__DEV__) console.error('❌ Confirm import error:', error);
      Alert.alert('Import Failed', error.message);
    }
  };

  // Add all scanned items at once
  const confirmScannedItems = () => {
    if (addWaitsForSync()) return;
    try {
      let silverCount = 0;
      let goldCount = 0;
      const newItems = [];

      scannedItems.forEach((item, index) => {
        const newItem = asAddedBy({
          id: Date.now() + index,
          productName: item.productName,
          source: item.source,
          datePurchased: item.datePurchased,
          timePurchased: item.timePurchased || undefined,
          ozt: item.ozt,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          taxes: item.taxes,
          shipping: item.shipping,
          spotPrice: item.spotPrice,
          premium: item.premium,
        }, !!supabaseUser);

        const scanSetters = { silver: setSilverItems, gold: setGoldItems, platinum: setPlatinumItems, palladium: setPalladiumItems };
        const metalKey = holdingMetal(item.metal);
        scanSetters[metalKey](prev => [...prev, newItem]);
        if (metalKey === 'silver') silverCount++;
        else if (metalKey === 'gold') goldCount++;
        newItems.push({ ...newItem, metal: metalKey });
      });

      noteHoldingsAdded(silverItems.length + goldItems.length + platinumItems.length + palladiumItems.length, newItems.length);

      // Sync to Supabase if signed in
      if (supabaseUser && newItems.length > 0) {
        const userId = supabaseUser.id;
        // A reset, restore or another account's stack since the write began drops its mark
        const stackGen = foreignSwapGenRef.current;
        trackHoldingWrite(async () => {
          for (const item of newItems) {
            const { data, error } = await addHolding(userId, item, item.metal);
            if (error) markForRetry(item.metal, item.id, userId, stackGen);
            else knownRowsRef.current.note(item.id, data?.id, userId);
          }
          if (__DEV__) console.log(`Synced ${newItems.length} scanned items to Supabase`);
        });
      }

      // Haptic feedback
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      Alert.alert(
        'Items Added Successfully',
        `Added ${scannedItems.length} item${scannedItems.length > 1 ? 's' : ''} from receipt`,
        [{ text: 'Great!', onPress: () => {
          setShowScannedItemsPreview(false);
          setScannedItems([]);
          setScannedMetadata({ purchaseDate: '', purchaseTime: '', dealer: '' });
          setMetalTab('both');
          setCurrentScreen('MyStack');
        }}]
      );
    } catch (error) {
      if (__DEV__) console.error('❌ Add scanned items error:', error);
      Alert.alert('Add Failed', error.message);
    }
  };

  // Add a single scanned item and go to next or close
  const addScannedItemIndividually = (index) => {
    if (addWaitsForSync()) return;
    const item = scannedItems[index];
    const newItem = asAddedBy({
      id: Date.now(),
      productName: item.productName,
      source: item.source,
      datePurchased: item.datePurchased,
      timePurchased: item.timePurchased || undefined,
      ozt: item.ozt,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      taxes: item.taxes,
      shipping: item.shipping,
      spotPrice: item.spotPrice,
      premium: item.premium,
    }, !!supabaseUser);

    const scanSetters = { silver: setSilverItems, gold: setGoldItems, platinum: setPlatinumItems, palladium: setPalladiumItems };
    const metalKey = holdingMetal(item.metal);
    scanSetters[metalKey](prev => [...prev, newItem]);
    noteHoldingsAdded(silverItems.length + goldItems.length + platinumItems.length + palladiumItems.length, 1);

    // Sync to Supabase if signed in
    if (supabaseUser) {
      const userId = supabaseUser.id;
      // A reset, restore or another account's stack since the write began drops its mark
      const stackGen = foreignSwapGenRef.current;
      trackHoldingWrite(async () => {
        const { data, error } = await addHolding(userId, newItem, metalKey);
        if (error) markForRetry(metalKey, newItem.id, userId, stackGen);
        else {
          knownRowsRef.current.note(newItem.id, data?.id, userId);
          if (__DEV__) console.log('Synced scanned item to Supabase');
        }
      });
    }

    // Remove this item from scannedItems
    const remainingItems = scannedItems.filter((_, i) => i !== index);
    setScannedItems(remainingItems);

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // If no more items, close the modal
    if (remainingItems.length === 0) {
      Alert.alert('All Items Added', 'All scanned items have been added to your holdings!', [
        { text: 'View Holdings', onPress: () => {
          setShowScannedItemsPreview(false);
          setCurrentScreen('MyStack');
        }}
      ]);
    }
  };

  // Update scanned item price inline (with auto-recalculation)
  const updateScannedItemPrice = (index, field, value) => {
    const updatedItems = [...scannedItems];
    const item = updatedItems[index];
    const numValue = parseFloat(value) || 0;
    const qty = item.quantity || 1;

    if (field === 'unitPrice') {
      // User edited unit price - recalculate ext price
      item.unitPrice = numValue;
      item.extPrice = Math.round(numValue * qty * 100) / 100;
    } else if (field === 'extPrice') {
      // User edited ext price - recalculate unit price
      item.extPrice = numValue;
      item.unitPrice = Math.round((numValue / qty) * 100) / 100;
    }

    // Recalculate premium
    if (item.unitPrice > 0 && item.spotPrice > 0 && item.ozt > 0) {
      item.premium = Math.round((item.unitPrice - (item.spotPrice * item.ozt)) * 100) / 100;

      // Clear warning if price is now valid (at or above spot value)
      const minExpectedPrice = item.spotPrice * item.ozt;
      if (item.unitPrice >= minExpectedPrice) {
        item.priceWarning = null;
      }
    }

    setScannedItems(updatedItems);
  };

  // Edit a scanned item before adding
  const editScannedItem = (index) => {
    const item = scannedItems[index];

    // Calculate default cost basis
    const defaultCostBasis = (item.unitPrice * item.quantity) + item.taxes + item.shipping;

    // Pre-fill form with scanned item data
    spotTypedRef.current = false;
    setForm({
      productName: item.productName,
      source: item.source,
      datePurchased: item.datePurchased,
      ozt: item.ozt.toString(),
      quantity: item.quantity.toString(),
      unitPrice: item.unitPrice.toString(),
      taxes: item.taxes.toString(),
      shipping: item.shipping.toString(),
      spotPrice: item.spotPrice.toString(),
      ...openedPremium(item.spotPrice, item.premium, item.unitPrice, item.ozt),
      costBasis: item.costBasis ? item.costBasis.toString() : defaultCostBasis.toString(),
    });
    spotLookupGate.current.begin();
    setSpotPriceSource(null); // Clear source warning when editing

    // Set metal tab
    setMetalTab(item.metal);

    // Store the index so we can update it after editing
    setEditingItem({ ...item, scannedIndex: index });
    setFormErrors({});

    // Close preview modal and open edit modal
    setShowScannedItemsPreview(false);
    setShowAddModal(true);
  };

  // Edit an imported item before confirming import
  const editImportedItem = (index) => {
    const item = importData[index];

    // Calculate default cost basis
    const unitPrice = item.unitPrice || 0;
    const quantity = item.quantity || 1;
    const defaultCostBasis = unitPrice * quantity;

    // Pre-fill form with imported item data
    spotTypedRef.current = false;
    setForm({
      productName: item.productName || '',
      source: item.source || '',
      datePurchased: item.datePurchased || '',
      ozt: item.ozt ? item.ozt.toString() : '',
      quantity: item.quantity ? item.quantity.toString() : '',
      unitPrice: item.unitPrice ? item.unitPrice.toString() : '',
      taxes: '',
      shipping: '',
      spotPrice: '0',
      premium: '0',
      costBasis: defaultCostBasis.toString(),
    });
    spotLookupGate.current.begin();
    setSpotPriceSource(null); // Clear source warning when editing

    // Set metal tab
    setMetalTab(item.metal || 'silver');

    // Store the index so we can update it after editing
    setEditingItem({ ...item, importIndex: index });
    setFormErrors({});

    // Close preview modal and open edit modal
    setShowImportPreview(false);
    setShowAddModal(true);
  };

  // ============================================
  // CRUD OPERATIONS
  // ============================================

  const savePurchase = () => {
    Keyboard.dismiss();

    const errors = {};
    if (!form.productName) errors.productName = true;
    if (!form.ozt || parseFloat(form.ozt) <= 0) errors.ozt = true;
    if (!form.quantity || parseInt(form.quantity) <= 0) errors.quantity = true;
    if (!form.unitPrice || parseFloat(form.unitPrice) <= 0) errors.unitPrice = true;
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) {
      const names = [];
      if (errors.productName) names.push('Product Name');
      if (errors.ozt) names.push('OZT per unit');
      if (errors.quantity) names.push('Quantity');
      if (errors.unitPrice) names.push('Unit Price');
      Alert.alert('Required Fields', `Please fill in: ${names.join(', ')}`);
      return;
    }

    // An edit of a holding must still find it in the list of the metal it
    // opened in, whatever metal the sheet picks now. After a sync it saves
    // onto the copy there, which carries the cloud's row, local id and marks
    // rather than those from when the sheet opened. Scanned and imported
    // items aren't in the stack.
    const editsHolding = !!editingItem && editingItem.scannedIndex === undefined && editingItem.importIndex === undefined;
    const openedMetalItems = { silver: silverItems, gold: goldItems, platinum: platinumItems, palladium: palladiumItems }[editOpenedRef.current?.metal];
    const holdingNow = editsHolding ? holdingInStack(openedMetalItems, editingItem) : null;
    const swappedSinceOpen = !!editOpenedRef.current && editOpenedRef.current.gen !== stackGenRef.current;
    const base = (swappedSinceOpen && holdingNow) || editingItem;

    const item = asAddedBy({
      id: base?.id || Date.now(),
      productName: form.productName, source: form.source, datePurchased: form.datePurchased,
      timePurchased: form.timePurchased || undefined, // Optional time field
      ozt: parseFloat(form.ozt) || 0, quantity: parseInt(form.quantity) || 1,
      unitPrice: parseFloat(form.unitPrice) || 0, taxes: parseFloat(form.taxes) || 0,
      shipping: parseFloat(form.shipping) || 0, spotPrice: spotForSave(form.spotPrice),
      premium: premiumForSave(form),
      costBasis: form.costBasis ? parseFloat(form.costBasis) : undefined,
      // An account's holding keeps its cloud row through an edit, so the next
      // edit updates that row, and one that fails takes an edit mark rather
      // than a lookup the sync's swap would undo. A guest's holding may carry
      // a row from a backup it restored, which needn't be this account's, so
      // it keeps none. A restored holding keeps its restore mark and row, so
      // the next sync still sends it up to the account that restored it.
      ...((base?.supabase_id && !base.addedAsGuest) || base?.restoredFor ? { supabase_id: base.supabase_id } : {}),
      ...(base?.restoredFor ? { restoredFor: base.restoredFor } : {}),
      // And its lookup mark, so the sync still sends the edit over its row
      // after a restart or a failed send cleared the marks kept in memory
      ...(base?.restoredFor && base.rowLookupFor ? { rowLookupFor: base.rowLookupFor } : {}),
      // An edit of this account's row is marked from the save on, so an app
      // killed while its update is out still sends it at the next sync. The
      // mark comes off this copy once the update lands. One whose add landed
      // this session takes that add's row with the mark.
      ...(editsHolding ? editMarkAhead(base, supabaseUser?.id, supabaseUser && base ? knownRowsRef.current.rowFor(base.id, supabaseUser.id) : null) : {}),
    }, base ? !base.addedAsGuest : !!supabaseUser); // an edit keeps who added it

    // Check if editing a scanned item
    if (editingItem && editingItem.scannedIndex !== undefined) {
      // Update the scanned item and return to preview
      const updatedItem = {
        ...item,
        metal: metalTab,
      };

      const updatedScannedItems = [...scannedItems];
      updatedScannedItems[editingItem.scannedIndex] = updatedItem;
      setScannedItems(updatedScannedItems);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      resetForm();
      setShowAddModal(false);
      setShowScannedItemsPreview(true);
      return;
    }

    // Check if editing an imported item
    if (editingItem && editingItem.importIndex !== undefined) {
      // Update the imported item and return to preview
      const updatedItem = {
        productName: form.productName,
        source: form.source,
        datePurchased: form.datePurchased,
        ozt: parseFloat(form.ozt) || 0,
        quantity: parseInt(form.quantity) || 1,
        unitPrice: parseFloat(form.unitPrice) || 0,
        metal: metalTab,
      };

      const updatedImportData = [...importData];
      updatedImportData[editingItem.importIndex] = updatedItem;
      setImportData(updatedImportData);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      resetForm();
      setShowAddModal(false);
      setShowImportPreview(true);
      return;
    }

    // Normal add/edit flow for holdings
    // A running sync uploads the stack as it read it and then swaps in the
    // cloud's copy, which would roll an add or an edit back, so both wait for
    // it with the sheet left open and nothing typed lost. Save again after it
    // lands the edit on the cloud's copy, checked below.
    if (addWaitsForSync()) return;
    // A restore, a reset, an account change or a sync that replaced another
    // account's stack while the sheet was open can leave another account's
    // holding under the same local id, or none at all. The edit then belongs
    // to a stack that's gone, and must not land on the one now on the phone
    // or go up to its account. A sync of this account's own stack only swaps
    // in the same holdings, so the edit carries across it.
    const opened = editOpenedRef.current;
    if (editingItem && (!holdingNow || !editOutlivesSwaps(opened, {
      gen: stackGenRef.current,
      foreignGen: foreignSwapGenRef.current,
      userId: supabaseUser?.id,
    }))) {
      resetForm();
      setShowAddModal(false);
      Alert.alert('Holding Changed', 'This holding changed while you were editing it. Please open it again.');
      return;
    }
    // IMPORTANT: metalTab can be 'silver', 'gold', 'platinum', 'palladium', or 'both' - we must check explicitly
    const targetMetal = metalTab === 'both' ? 'silver' : metalTab; // Default to silver if 'both' (shouldn't happen but safety)

    const settersMap = {
      silver: setSilverItems,
      gold: setGoldItems,
      platinum: setPlatinumItems,
      palladium: setPalladiumItems,
    };
    const setter = settersMap[targetMetal] || setSilverItems;

    // An edit that picks another metal moves the holding out of the list it
    // opened in, and the cloud finds its row under that metal too
    const openedMetal = editsHolding ? opened?.metal : null;
    const lookupMetal = openedMetal || targetMetal;
    if (editingItem) {
      // The same holding the cloud write targets, by its row if it has one
      const isBase = i => (base.supabase_id ? i.supabase_id === base.supabase_id : i.id === base.id);
      if (openedMetal && openedMetal !== targetMetal && settersMap[openedMetal]) {
        settersMap[openedMetal](prev => prev.filter(i => !isBase(i)));
        setter(prev => [...prev.filter(i => !isBase(i)), item]);
      } else {
        setter(prev => prev.map(i => isBase(i) ? item : i));
      }
    } else {
      setter(prev => [...prev, item]);
      checkAndRequestReview('holdings', silverItems.length + goldItems.length + platinumItems.length + palladiumItems.length + 1);
      noteHoldingsAdded(silverItems.length + goldItems.length + platinumItems.length + palladiumItems.length, 1);
    }

    // Sync to Supabase if signed in
    if (supabaseUser) {
      const userId = supabaseUser.id;
      // A reset, restore or another account's stack since the write began drops its mark
      const stackGen = foreignSwapGenRef.current;
      // Whether the holding may go up to this account as a new row, so a
      // failed add or lookup leaves it marked for the next sync to send
      let addsRow = !editingItem;
      // An add still in flight hasn't made its row, and a successful add
      // never writes its row id back, so an edit right after it would miss the
      // row in the lookup below and add a second one. The lookup waits for the
      // writes started before this one, taken here before this one is tracked
      // so it never waits on itself.
      // Any metal's list, since a metal move may not have committed yet
      const stillOnPhone = (localId) => {
        const lists = committedStackRef.current;
        return !lists || lists.some(list => (list || []).some(i => i.id === localId));
      };
      // A resend of this row the last sync let go of may still land with the
      // older copy, so the edit goes after it, or stays marked for the next
      // sync, which waits for it, if it's still out
      const updateAfterResend = async (rowId, metal) => {
        const resend = rowResendsRef.current.get(rowId);
        if (resend) {
          const settled = await settleWithin(resend, HOLDING_WRITES_WAIT_MS, () => userIdRef.current !== userId);
          if (settled.late || settled.stopped) return { error: 'An earlier change to this holding is still saving' };
        }
        return updateHolding(supabaseUser.id, rowId, item, metal);
      };
      // Whether an edit's row lookup ran, so a failure before it lands is
      // one of the lookup and may leave a row the sync must update
      let lookedUp = false;
      // A failed update takes an edit mark, which a sync never sends for a
      // holding still marked to go up, so one restored or retried for this
      // account takes the lookup mark instead, and the sync finds its row by
      // local id
      const markFailedEdit = (rowId) => (item.restoredFor === userId
        ? markRowLookupForRetry(targetMetal, item.id, userId, stackGen)
        : markEditForRetry(targetMetal, item.id, rowId, userId, stackGen));
      const earlierWrites = editingItem && !item.supabase_id
        ? holdingWrites.settled(HOLDING_WRITES_WAIT_MS, userId, () => userIdRef.current !== userId)
        : null;
      // The last edit of this holding still out, taken before this one is
      // chained after it
      const chainKey = `${userId}:${item.id}`;
      const priorEdit = editingItem ? holdingEditsRef.current.get(chainKey) : null;
      const write = trackHoldingWrite(async () => {
        try {
          if (editingItem && item.supabase_id) {
            // Update existing item in Supabase. Only a row the holding kept is
            // updated: a guest's holding may carry another account's row from
            // a backup it restored, so it finds its row in this account by
            // local id below, or goes up as new. An earlier edit of this
            // holding still out could land after it and win, so it goes after
            // that one, or stays marked for the next sync if it's still out.
            if (priorEdit) {
              const settled = await settleWithin(priorEdit, HOLDING_WRITES_WAIT_MS, () => userIdRef.current !== userId);
              if (settled.late || settled.stopped) {
                markFailedEdit(item.supabase_id);
                return;
              }
            }
            const { error } = await updateAfterResend(item.supabase_id, targetMetal);
            if (error) markFailedEdit(item.supabase_id);
            else {
              editMarksRef.current.delete(item.id);
              setter(prev => withoutSentEditMark(prev, item));
              if (__DEV__) console.log('Updated holding in Supabase');
            }
          } else if (editingItem) {
            const landed = await earlierWrites;
            // Who owns the phone's stack, read before the lookup so a sync that
            // finishes during it can't make another account's holding read as ours.
            // A failed read only holds back the add, never the update of a row.
            const ownerRead = await Promise.all([
              AsyncStorage.getItem(HOLDINGS_OWNER_KEY),
              AsyncStorage.getAllKeys(),
            ]).catch(() => null);
            // Not in Supabase yet, it's added if it's this account's to take,
            // never a holding of another account's stack left on the phone
            addsRow = !!ownerRead && mayAddEditedHolding(item, stackOwnerOf(ownerRead[0], ownerRead[1], supabaseUser.id), supabaseUser.id);
            // A write before it still out, an upload the sync let go of say,
            // may yet make this holding's row, so a lookup now could miss it
            // and add a second. The edit is marked as a failed lookup is, and
            // the next sync, which waits for that write, sends it over its row.
            // A holding whose add landed this session has its row already.
            // Only an edit that could add a row is held back, since one that
            // can't never makes a second.
            if (!landed && addsRow && !knownRowsRef.current.rowFor(item.id, userId)) throw new Error('An earlier write is still saving');
            // Editing a local item that might exist in Supabase - find it first,
            // by the row its add went to if it landed this session
            const knownRow = knownRowsRef.current.rowFor(item.id, userId);
            const existingHolding = knownRow ? { id: knownRow } : await findHoldingByLocalId(supabaseUser.id, item.id, lookupMetal);
            lookedUp = true;
            if (existingHolding) {
              addsRow = false;
              knownRowsRef.current.note(item.id, existingHolding.id, userId);
              const { error } = await updateAfterResend(existingHolding.id, targetMetal);
              if (error) markFailedEdit(existingHolding.id);
              else {
                editMarksRef.current.delete(item.id);
                if (__DEV__) console.log('Updated existing holding in Supabase');
              }
            } else if (addsRow && !stillOnPhone(item.id)) {
              // Deleted on the phone while the edit waited for the writes
              // before it, so the delete's own lookup had its row. It never
              // goes back up as a new one.
              addsRow = false;
            } else if (addsRow) {
              const { data, error } = await addHolding(supabaseUser.id, item, targetMetal);
              if (error) markForRetry(targetMetal, item.id, userId, stackGen);
              else {
                knownRowsRef.current.note(item.id, data?.id, userId);
                if (data && __DEV__) console.log('Added holding to Supabase (was local only)');
              }
            }
          } else {
            // New item - add to Supabase
            const { data, error } = await addHolding(supabaseUser.id, item, targetMetal);
            if (error) markForRetry(targetMetal, item.id, userId, stackGen);
            else {
              knownRowsRef.current.note(item.id, data?.id, userId);
              if (data && __DEV__) console.log('Added new holding to Supabase');
            }
          }
        } catch (err) {
          if (__DEV__) console.error('Failed to sync holding to Supabase:', err);
          // Don't block the user - local save already succeeded
          if (addsRow && editingItem && !lookedUp) markRowLookupForRetry(targetMetal, item.id, userId, stackGen);
          else if (addsRow) markForRetry(targetMetal, item.id, userId, stackGen);
        }
      });
      if (editingItem) {
        // An edit that gave up on the one before it settles first, so the
        // chain holds both until each has, and the next edit waits for them
        const entry = priorEdit
          ? Promise.all([priorEdit, write].map(p => p.then(() => {}, () => {})))
          : write;
        holdingEditsRef.current.set(chainKey, entry);
        const clear = () => {
          if (holdingEditsRef.current.get(chainKey) === entry) holdingEditsRef.current.delete(chainKey);
        };
        entry.then(clear, clear);
      }
    }

    // Haptic feedback on successful add
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    resetForm();
    setShowAddModal(false);
  };

  const resetForm = () => {
    spotTypedRef.current = false;
    setForm({
      productName: '', source: '', datePurchased: '', timePurchased: '', ozt: '',
      quantity: '', unitPrice: '', taxes: '', shipping: '',
      spotPrice: '', premium: '0', costBasis: '',
    });
    spotLookupGate.current.begin();
    setEditingItem(null);
    setSpotPriceSource(null);
    setHistoricalSpotSuggestion(null);
    setFormErrors({});
  };

  const deleteItem = (id, metal) => {
    // Haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Find the item to get its supabase_id if it exists
    const itemsMap = { silver: silverItems, gold: goldItems, platinum: platinumItems, palladium: palladiumItems };
    const items = itemsMap[metal] || silverItems;
    const itemToDelete = items.find(i => i.id === id);
    // Delete opens from the detail view, whose holding is a copy from when it
    // opened. Across a swap or an account change the same id can be another
    // account's holding, so the delete is refused, here and at the confirm.
    // A running sync swaps the cloud's copy in at its end, which would bring
    // a holding deleted during it back, so a delete waits for the sync too.
    const opened = detailOpenedRef.current;
    const stale = () => !opened
      || opened.gen !== stackGenRef.current
      || opened.userId !== userIdRef.current
      || !itemToDelete;
    const syncing = () => {
      if (!userIdRef.current || !isSyncingRef.current) return false;
      Alert.alert('Syncing', 'Your stack is syncing. Please try the delete again in a moment.');
      return true;
    };
    const refuse = () => {
      setShowDetailView(false);
      setDetailItem(null);
      setDetailMetal(null);
      Alert.alert('Holding Changed', 'This holding changed while it was open. Please open it again.');
    };
    if (stale()) {
      refuse();
      return;
    }
    if (syncing()) return;

    Alert.alert(
      'Delete Item',
      'Are you sure you want to delete this item? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (stale()) {
              refuse();
              return;
            }
            if (syncing()) return;
            // Haptic feedback on delete
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

            const settersMap = { silver: setSilverItems, gold: setGoldItems, platinum: setPlatinumItems, palladium: setPalladiumItems };
            const setter = settersMap[metal] || setSilverItems;
            // The holding as committed and its place, to put it back if the
            // cloud delete fails
            const metalIndex = { silver: 0, gold: 1, platinum: 2, palladium: 3 }[metal] ?? 0;
            const committed = committedStackRef.current?.[metalIndex] || items;
            const removedIndex = committed.findIndex(i => i.id === id);
            const removed = removedIndex >= 0 ? committed[removedIndex] : itemToDelete;
            const deleteGen = stackGenRef.current;
            const deleteTurn = deleteTurnsRef.current.start(supabaseUser?.id, metal, id);
            // The queue as the delete starts. A sign out clears it even when
            // the same account signs back in, so a delete from before never
            // lands in the queue that sign out cleared. A sign out that failed
            // cleared nothing, so the delete still queues.
            const deleteQueueClears = pendingDeletes.clears();
            const sameAccount = () => userIdRef.current === supabaseUser?.id && pendingDeletes.clears() === deleteQueueClears;
            setter(prev => prev.filter(i => i.id !== id));

            // Delete from Supabase if signed in
            if (supabaseUser && itemToDelete) {
              // An add still in flight hasn't made its row, so a delete of a
              // holding with no row waits for the writes started before it,
              // taken here so it never waits on itself, as an edit does
              const earlierWrites = itemToDelete.supabase_id
                ? null
                : holdingWrites.settled(HOLDING_WRITES_WAIT_MS, supabaseUser.id, () => userIdRef.current !== supabaseUser.id);
              await trackHoldingWrite(() => sendListDelete({
                entry: { userId: supabaseUser.id, rowId: itemToDelete.supabase_id || null, localId: id, metal },
                pendingDeletes,
                sendingSet: () => deletesSendingRef.current,
                rowlessSet: () => deletesRowlessRef.current,
                sameAccount,
                isLatest: () => deleteTurnsRef.current.isLatest(supabaseUser.id, metal, id, deleteTurn),
                earlierWrites,
                knownRow: () => knownRowsRef.current.rowFor(id, supabaseUser.id),
                findRow: (localId, rowMetal) => findHoldingByLocalId(supabaseUser.id, localId, rowMetal),
                deleteRow: (rowId) => deleteHoldingFromSupabase(supabaseUser.id, rowId),
                noteQueued: () => noteCloudMiss('edit', supabaseUser.id),
                // After a swap the stack came from the cloud, which still has it
                putBack: () => {
                  if (stackGenRef.current !== deleteGen) return;
                  setter(prev => withHoldingRestored(prev, removed, removedIndex));
                  const { title, message } = deleteMissAlert(removed?.productName);
                  Alert.alert(title, message);
                },
                warn: (...args) => { if (__DEV__) console.error(...args); },
              }));
            }

            // Close detail view if open
            if (showDetailView) {
              setShowDetailView(false);
              setDetailItem(null);
              setDetailMetal(null);
            }
          },
        },
      ]
    );
  };

  const viewItemDetail = (item, metal) => {
    detailOpenedRef.current = { gen: stackGenRef.current, userId: supabaseUser?.id || null };
    setDetailItem(item);
    setDetailMetal(metal);
    setShowDetailView(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const sortItems = (items, metal) => {
    const itemsWithMetal = items.map(item => ({ ...item, metal }));
    const spotMap = { silver: silverSpot, gold: goldSpot, platinum: platinumSpot, palladium: palladiumSpot };
    const spot = spotMap[metal] || silverSpot;

    switch (sortBy) {
      case 'date-newest':
        return [...itemsWithMetal].sort((a, b) => {
          if (!a.datePurchased) return 1;
          if (!b.datePurchased) return -1;
          return new Date(b.datePurchased) - new Date(a.datePurchased);
        });
      case 'date-oldest':
        return [...itemsWithMetal].sort((a, b) => {
          if (!a.datePurchased) return 1;
          if (!b.datePurchased) return -1;
          return new Date(a.datePurchased) - new Date(b.datePurchased);
        });
      case 'value-high':
        return [...itemsWithMetal].sort((a, b) => (b.ozt * b.quantity * spot) - (a.ozt * a.quantity * spot));
      case 'value-low':
        return [...itemsWithMetal].sort((a, b) => (a.ozt * a.quantity * spot) - (b.ozt * b.quantity * spot));
      case 'name':
        return [...itemsWithMetal].sort((a, b) => a.productName.localeCompare(b.productName));
      case 'metal':
        // Already filtered by metal in most cases
        return itemsWithMetal;
      default:
        return itemsWithMetal;
    }
  };

  const editItem = async (item, metal) => {
    setMetalTab(metal);
    // Calculate default cost basis if not set
    const defaultCostBasis = (item.unitPrice * item.quantity) + item.taxes + item.shipping;
    spotTypedRef.current = false;
    setForm({
      productName: item.productName, source: item.source, datePurchased: item.datePurchased,
      timePurchased: item.timePurchased || '',
      ozt: item.ozt.toString(), quantity: item.quantity.toString(), unitPrice: item.unitPrice.toString(),
      taxes: item.taxes.toString(), shipping: item.shipping.toString(), spotPrice: item.spotPrice.toString(),
      ...openedPremium(item.spotPrice, item.premium, item.unitPrice, item.ozt),
      costBasis: item.costBasis ? item.costBasis.toString() : defaultCostBasis.toString(),
    });
    // The holding comes from the detail view, so it counts from when that
    // opened, not from this tap
    // with the metal it opened in, whose list Save finds it in
    editOpenedRef.current = detailOpenedRef.current && { ...detailOpenedRef.current, metal };
    setEditingItem(item);
    setSpotPriceSource(null); // Clear source warning when editing existing item
    setHistoricalSpotSuggestion(null); // Clear any previous suggestion
    setFormErrors({});
    setShowAddModal(true);

    // Always fetch historical spot price if date is present (for comparison/auto-fill)
    const spotPrice = item.spotPrice || 0;
    const hasDate = item.datePurchased && item.datePurchased.length === 10;

    if (hasDate) {
      const ticket = spotLookupGate.current.begin();
      const result = await fetchHistoricalSpot(item.datePurchased, metal, item.timePurchased);
      if (!spotLookupGate.current.isCurrent(ticket)) return;
      if (result.price) {
        // Always store suggestion for comparison (enables warning display)
        setHistoricalSpotSuggestion({
          price: result.price,
          source: result.source,
          date: item.datePurchased,
        });

        // Auto-fill only if no spot price recorded and none typed meanwhile
        if (spotPrice === 0 && spotLookupGate.current.mayFill(ticket)) {
          spotTypedRef.current = false;
          setForm(prev => ({ ...prev, spotPrice: result.price.toString() }));
          setSpotPriceSource(result.source);
        }
        // If spotPrice exists, the warning will auto-show if difference > 10%
      }
    }
  };

  // PDF Stack Ledger Export — Gold/Lifetime only
  const requestLedgerExport = () => {
    if (!hasGoldAccess) {
      openGold();
      return;
    }
    const total = silverItems.length + goldItems.length + platinumItems.length + palladiumItems.length;
    if (total === 0) {
      Alert.alert('No Holdings', 'Add holdings first, then export your ledger.');
      return;
    }
    const ledgerItems = { gold: goldItems, silver: silverItems, platinum: platinumItems, palladium: palladiumItems };
    if (!reportReady({ items: ledgerItems, knownMetals: knownSpotMetals })) {
      Alert.alert('Prices Loading', reportWaiting({ items: ledgerItems, knownMetals: knownSpotMetals }));
      return;
    }
    setLedgerPinDigits(['', '', '', '']);
    setShowLedgerPinModal(true);
    setTimeout(() => ledgerPinRefs.current[0]?.focus(), 200);
  };

  const generateStackLedger = async (pin) => {
    setLedgerGenerating(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

      const spotsUsed = { gold: goldSpot, silver: silverSpot, platinum: platinumSpot, palladium: palladiumSpot };
      const itemsByMetal = { gold: goldItems, silver: silverItems, platinum: platinumItems, palladium: palladiumItems };
      const { rows: allHoldings, totalCost, totalValue, totalPL, plPct } = reportRows(itemsByMetal, spotsUsed);
      const priceLines = reportPriceLines({ items: itemsByMetal, spots: spotsUsed, live: spotPricesLive, liveMetals: liveSpotMetals, timestamp: priceTimestamp });

      const pdfDoc = await PDFDocument.create();
      pdfDoc.setTitle('TroyStack Stack Ledger');
      pdfDoc.setAuthor('TroyStack');
      pdfDoc.setSubject(`Stack ledger (Ref: ${pin})`);
      pdfDoc.setCreator(`TroyStack v${appVersion}`);
      pdfDoc.setKeywords(['troystack', 'ledger', `ref-${pin}`]);

      const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      const gold = rgb(0.788, 0.659, 0.298); // #C9A84C
      const dark = rgb(0.1, 0.1, 0.1);
      const muted = rgb(0.45, 0.45, 0.45);
      const lightGray = rgb(0.96, 0.96, 0.96);
      const green = rgb(0.16, 0.65, 0.27);
      const red = rgb(0.85, 0.18, 0.18);

      const today = new Date();
      const dateStr = today.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      const fileDate = today.toISOString().split('T')[0];

      const PAGE_W = 612, PAGE_H = 792, MARGIN = 50;
      let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      let y = PAGE_H - MARGIN;

      // Header
      page.drawText('TroyStack', { x: MARGIN, y, size: 24, font: helveticaBold, color: gold });
      page.drawText('Stack Ledger', { x: MARGIN + 110, y: y + 2, size: 18, font: helvetica, color: dark });
      y -= 20;
      page.drawText(`Generated ${dateStr}`, { x: MARGIN, y, size: 10, font: helvetica, color: muted });
      y -= 30;

      // Summary box
      page.drawRectangle({ x: MARGIN, y: y - 90, width: PAGE_W - MARGIN * 2, height: 90, color: lightGray, borderColor: gold, borderWidth: 1 });
      page.drawText('Portfolio Summary', { x: MARGIN + 12, y: y - 18, size: 12, font: helveticaBold, color: dark });

      const summaryItems = [
        { label: 'Total Value', value: reportMoney(totalValue, { cents: true }) },
        { label: 'Cost Basis', value: reportMoney(totalCost, { cents: true }) },
        { label: 'Unrealized P/L', value: `${reportMoney(totalPL, { cents: true, signed: true })} (${reportPct(plPct)})`, color: plColor(totalPL, 2) === 'loss' ? red : plColor(totalPL, 2) === 'gain' ? green : dark },
        { label: 'Holdings', value: `${allHoldings.length} item${allHoldings.length === 1 ? '' : 's'}` },
      ];
      let sy = y - 38;
      summaryItems.forEach(item => {
        page.drawText(item.label + ':', { x: MARGIN + 12, y: sy, size: 10, font: helvetica, color: muted });
        page.drawText(item.value, { x: MARGIN + 110, y: sy, size: 10, font: helveticaBold, color: item.color || dark });
        sy -= 14;
      });
      y -= 104;

      // Which spot prices valued the stack, and when
      priceLines.forEach(line => {
        page.drawText(pdfSafe(line), { x: MARGIN, y, size: 9, font: helvetica, color: muted });
        y -= 13;
      });
      y -= 10;

      // Holdings table
      page.drawText('Holdings', { x: MARGIN, y, size: 14, font: helveticaBold, color: dark });
      y -= 18;

      // Table headers
      const colX = { metal: MARGIN, product: MARGIN + 60, oz: MARGIN + 260, qty: MARGIN + 310, cost: MARGIN + 350, value: MARGIN + 420, pl: MARGIN + 490 };
      page.drawRectangle({ x: MARGIN, y: y - 4, width: PAGE_W - MARGIN * 2, height: 16, color: gold });
      const hdrColor = rgb(1, 1, 1);
      page.drawText('Metal', { x: colX.metal + 4, y: y, size: 9, font: helveticaBold, color: hdrColor });
      page.drawText('Product', { x: colX.product + 4, y: y, size: 9, font: helveticaBold, color: hdrColor });
      page.drawText('Oz', { x: colX.oz + 4, y: y, size: 9, font: helveticaBold, color: hdrColor });
      page.drawText('Qty', { x: colX.qty + 4, y: y, size: 9, font: helveticaBold, color: hdrColor });
      page.drawText('Cost', { x: colX.cost + 4, y: y, size: 9, font: helveticaBold, color: hdrColor });
      page.drawText('Value', { x: colX.value + 4, y: y, size: 9, font: helveticaBold, color: hdrColor });
      page.drawText('P/L', { x: colX.pl + 4, y: y, size: 9, font: helveticaBold, color: hdrColor });
      y -= 18;

      // Table rows
      for (let i = 0; i < allHoldings.length; i++) {
        if (y < MARGIN + 60) {
          page = pdfDoc.addPage([PAGE_W, PAGE_H]);
          y = PAGE_H - MARGIN;
        }
        const h = allHoldings[i];
        const { qty, totalOz, cost, value, pl } = h;

        if (i % 2 === 0) {
          page.drawRectangle({ x: MARGIN, y: y - 3, width: PAGE_W - MARGIN * 2, height: 14, color: lightGray });
        }
        const productName = Array.from(pdfSafe(h.productName)).slice(0, 32).join('');
        page.drawText(h.metal, { x: colX.metal + 4, y, size: 8, font: helvetica, color: dark });
        page.drawText(productName, { x: colX.product + 4, y, size: 8, font: helvetica, color: dark });
        page.drawText(totalOz.toFixed(2), { x: colX.oz + 4, y, size: 8, font: helvetica, color: dark });
        page.drawText(String(qty), { x: colX.qty + 4, y, size: 8, font: helvetica, color: dark });
        page.drawText(reportMoney(cost), { x: colX.cost + 4, y, size: 8, font: helvetica, color: dark });
        page.drawText(reportMoney(value), { x: colX.value + 4, y, size: 8, font: helvetica, color: dark });
        page.drawText(reportMoney(pl, { signed: true }), { x: colX.pl + 4, y, size: 8, font: helvetica, color: plColor(pl, 0) === 'loss' ? red : plColor(pl, 0) === 'gain' ? green : dark });
        y -= 14;
      }

      // Footer on last page
      const footerY = MARGIN - 20;
      page.drawText(REPORT_FOOTER, { x: MARGIN, y: footerY, size: 8, font: helvetica, color: muted });

      const pdfBytes = await pdfDoc.save();

      // Convert Uint8Array to base64
      let binary = '';
      const chunkSize = 8192;
      for (let i = 0; i < pdfBytes.length; i += chunkSize) {
        binary += String.fromCharCode.apply(null, pdfBytes.subarray(i, i + chunkSize));
      }
      const base64 = btoa(binary);

      const fileUri = `${FileSystem.documentDirectory}TroyStack_Ledger_${fileDate}.pdf`;
      await FileSystem.writeAsStringAsync(fileUri, base64, { encoding: FileSystem.EncodingType.Base64 });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowLedgerPinModal(false);
      setLedgerGenerating(false);

      await Sharing.shareAsync(fileUri, { mimeType: 'application/pdf', dialogTitle: 'Save TroyStack Ledger' });
    } catch (error) {
      console.error('Ledger export error:', error);
      setLedgerGenerating(false);
      Alert.alert('Export Failed', error.message || 'Could not generate ledger.');
    }
  };

  const exportCSV = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const all = [
        ...silverItems.map(i => ({ ...i, metal: 'Silver' })),
        ...goldItems.map(i => ({ ...i, metal: 'Gold' })),
        ...platinumItems.map(i => ({ ...i, metal: 'Platinum' })),
        ...palladiumItems.map(i => ({ ...i, metal: 'Palladium' })),
      ];

      if (all.length === 0) {
        Alert.alert('No Data', 'You have no holdings to export.');
        return;
      }

      const headers = 'Metal,Product,Source,Date,Time,OZT,Qty,Unit Price,Taxes,Shipping,Spot,Premium,Total Premium\n';
      const rows = all.map(i =>
        `${i.metal},"${i.productName}","${i.source}",${i.datePurchased},${i.timePurchased || ''},${i.ozt},${i.quantity},${i.unitPrice},${i.taxes},${i.shipping},${i.spotPrice},${i.premium},${i.premium * i.quantity}`
      ).join('\n');

      const filepath = `${FileSystem.documentDirectory}stack-export-${Date.now()}.csv`;
      await FileSystem.writeAsStringAsync(filepath, headers + rows);
      await Sharing.shareAsync(filepath);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      if (__DEV__) console.error('Export CSV error:', error);
      Alert.alert('Export Failed', error.message || 'Could not export CSV file.');
    }
  };

  // ============================================
  // SHARE MY STACK
  // ============================================
  const shareMyStack = async () => {
    if (shareBusyRef.current) return;
    const shareItems = { gold: goldItems, silver: silverItems, platinum: platinumItems, palladium: palladiumItems };
    if (!reportReady({ items: shareItems, knownMetals: knownSpotMetals })) {
      Alert.alert('Prices Loading', reportWaiting({ items: shareItems, knownMetals: knownSpotMetals, subject: 'the card' }));
      return;
    }
    shareBusyRef.current = true;
    try {
      if (!shareViewRef.current) {
        Alert.alert('Error', 'Unable to generate share image');
        return;
      }

      setIsGeneratingShare(true);
      setShareDate(new Date());
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      // Brief delay to ensure view is rendered
      await new Promise(resolve => setTimeout(resolve, 100));

      // Capture the view as an image
      const uri = await shareViewRef.current.capture();

      // Share the image
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: 'Share My Stack',
        UTI: 'public.png',
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      if (__DEV__) console.error('Share My Stack error:', error);
      Alert.alert('Share Failed', error.message || 'Could not generate share image.');
    } finally {
      shareBusyRef.current = false;
      setIsGeneratingShare(false);
    }
  };

  // ============================================
  // LOADING & AUTH SCREENS
  // ============================================

  // Helper to enable guest mode, kept across launches until sign in or sign out
  const enableGuestMode = () => {
    setGuestMode(true);
    AsyncStorage.setItem(GUEST_MODE_KEY, 'true').catch((error) => {
      if (__DEV__) console.error('Failed to save guest mode:', error);
    });
  };

  // Helper to show the sign-in screen from guest mode. The stored flag stays
  // until sign-in succeeds, so backing out keeps the guest stack next launch
  const disableGuestMode = () => {
    setAuthStartMode('signIn');
    setGuestMode(false);
  };

  // The same, opened on the sign up tab for a guest who asked to make an account
  const openSignUp = () => {
    setAuthStartMode('signUp');
    setGuestMode(false);
  };

  // Handle successful auth from AuthScreen
  // A new account's first sync moves the guest's holdings to the cloud
  const handleAuthSuccess = () => {
    setShowAuthScreen(false);
    disableGuestMode();
    AsyncStorage.removeItem(GUEST_MODE_KEY).catch((error) => {
      if (__DEV__) console.error('Failed to remove guest mode:', error);
    });
    setNeedsPostSignInSync(true); // Show loading until sync completes
  };

  // Show reset password screen when opened via deep link
  // ============================================
  // DRAWER SIDEBAR
  // ============================================

  // Sidebar nav items with custom icon components
  const sidebarNavItems = [
    { key: 'Dashboard', label: 'Dashboard', subtitle: 'Home', iconType: 'today' },
    { key: 'TroyChat', label: 'Troy', subtitle: 'Ask anything', iconType: 'troy' },
    { key: 'MyStack', label: 'My Stack', iconType: 'holdings' },
    { key: 'Analytics', label: 'Analytics', iconType: 'analytics' },
    { key: 'StackSignal', label: 'Stack Signal', iconType: 'signal' },
    { key: 'VaultWatch', label: 'Vault Watch', iconType: 'trending' },
    { key: 'CompareDealers', label: 'Compare Dealers', iconType: 'calculator' },
  ];

  // Helper: navigate to a screen from the sidebar
  const sidebarNavigate = (screenKey) => {
    if (screenKey === 'VaultWatch') {
      // Vault Watch is a section within Dashboard — navigate there and scroll
      setCurrentScreen('Dashboard');
      drawerNavigation?.dispatch(DrawerActions.closeDrawer());
      setTimeout(() => {
        const y = sectionOffsets.current['vaultWatch'];
        if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - 10), animated: true });
      }, 200);
      return;
    }
    if (screenKey === 'CompareDealers') {
      setShowDealerPrices(false); // Close overlay if it was open
      setCurrentScreen('CompareDealers');
      drawerNavigation?.dispatch(DrawerActions.closeDrawer());
      return;
    }
    setCurrentScreen(screenKey);
    drawerNavigation?.dispatch(DrawerActions.closeDrawer());
    setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: false }), 50);
  };

  // CustomSidebar — rendered by React Navigation drawer
  const renderCustomSidebar = useCallback((drawerProps) => {
    // Store drawer navigation for use in header ☰ button
    if (drawerProps.navigation && !drawerNavigation) {
      setDrawerNavigation(drawerProps.navigation);
    }

    console.log('[Troy] Sidebar rendering, conversations:', troyConversations.length);
    const isGoldUser = hasGoldAccess;
    // A free account sees its newest few chats, as on troystack.ai. One whose
    // plan isn't known yet may have Gold, so nothing is held back until it is.
    const shownChats = planForPrompts !== 'free' ? troyConversations : groupConversations(troyConversations).flatMap((g) => g.items).slice(0, FREE_CHAT_HISTORY);
    const hiddenChats = troyConversations.length - shownChats.length;
    const conversationGroups = groupConversations(shownChats);

    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#0A0A0E' }}>
        {/* Section A — New Chat */}
        <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12 }}>
          <TouchableOpacity
            onPress={() => {
              startNewConversation();
              setCurrentScreen('TroyChat');
              drawerProps.navigation.closeDrawer();
            }}
            style={{ backgroundColor: '#C9A84C', borderRadius: 10, paddingVertical: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 }}
          >
            <Text style={{ color: '#000', fontSize: 18, fontWeight: '700' }}>+</Text>
            <Text style={{ color: '#000', fontWeight: '700', fontSize: 15 }}>New Chat</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 0.5, backgroundColor: 'rgba(255,255,255,0.1)', marginHorizontal: 16 }} />

        {/* Section B — Navigation */}
        <View style={{ paddingVertical: 8 }}>
          {sidebarNavItems.map((item) => {
            const isActive = currentScreen === item.key;
            const iconColor = isActive ? '#C9A84C' : '#9ca3af';
            const renderIcon = () => {
              switch (item.iconType) {
                case 'troy': return <Image source={TROY_AVATAR} style={{ width: 22, height: 22, borderRadius: 11, opacity: isActive ? 1 : 0.7 }} />;
                case 'today': return <TodayIcon size={20} color={iconColor} />;
                case 'holdings': return <HoldingsIcon size={20} color={iconColor} />;
                case 'analytics': return <DashboardIcon size={20} color={iconColor} />;
                case 'signal': return <StackSignalIcon size={16} color={iconColor} />;
                case 'trending': return <TrendingUpIcon size={20} color={iconColor} />;
                case 'calculator': return <CalculatorIcon size={20} color={iconColor} />;
                default: return <View style={{ width: 20 }} />;
              }
            };
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  sidebarNavigate(item.key);
                }}
                style={{
                  flexDirection: 'row', alignItems: 'center', gap: 12,
                  paddingHorizontal: 16, height: 44,
                  backgroundColor: isActive ? 'rgba(201,168,76,0.1)' : 'transparent',
                }}
              >
                <View style={{ width: 24, alignItems: 'center' }}>{renderIcon()}</View>
                <View>
                  <Text style={{ color: isActive ? '#C9A84C' : '#d4d4d8', fontSize: 15, fontWeight: isActive ? '600' : '400' }}>{item.label}</Text>
                  {item.subtitle && <Text style={{ color: isActive ? 'rgba(201,168,76,0.6)' : '#52525b', fontSize: 11 }}>{item.subtitle}</Text>}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ height: 0.5, backgroundColor: 'rgba(255,255,255,0.1)', marginHorizontal: 16 }} />

        {/* Section C — Recent Conversations */}
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#71717a', fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 }}>Recents</Text>
          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
            {troyConversations.length === 0 ? (
              <Text style={{ color: '#52525b', fontSize: 13, textAlign: 'center', marginTop: 20, paddingHorizontal: 16 }}>{supabaseUser ? 'Your chats with Troy show up here, on the web and in the app.' : 'No conversations yet. Tap + to start.'}</Text>
            ) : (
              <>
                {conversationGroups.map((group) => (
                  <View key={group.label}>
                    <Text style={{ color: '#52525b', fontSize: 11, fontWeight: '600', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 4 }}>{group.label}</Text>
                    {group.items.map((conv) => (
                      <TouchableOpacity
                        key={conv.id}
                        onPress={() => {
                          loadConversation(conv.id);
                          setCurrentScreen('TroyChat');
                          drawerProps.navigation.closeDrawer();
                        }}
                        onLongPress={isGoldUser ? () => {
                          Alert.alert('Delete Conversation', 'Are you sure?', [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Delete', style: 'destructive', onPress: () => deleteConversation(conv.id) },
                          ]);
                        } : undefined}
                        style={{
                          flexDirection: 'row', alignItems: 'center', gap: 10,
                          paddingHorizontal: 16, paddingVertical: 10,
                          backgroundColor: conv.id === activeConversationId ? 'rgba(201,168,76,0.08)' : 'transparent',
                        }}
                      >
                        <Image source={TROY_AVATAR} style={{ width: 20, height: 20, borderRadius: 10 }} />
                        <Text style={{ color: conv.id === activeConversationId ? '#C9A84C' : '#a1a1aa', fontSize: 14, flex: 1 }} numberOfLines={1}>
                          {conv.title || 'New chat'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ))}
                {hiddenChats > 0 && (
                  <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
                    <Text style={{ color: '#71717a', fontSize: 13, lineHeight: 18 }}>{chatHistoryNote(troyConversations.length)}</Text>
                    <TouchableOpacity
                      onPress={() => { drawerProps.navigation.closeDrawer(); openGold(); }}
                      style={{ marginTop: 8, backgroundColor: '#C9A84C', borderRadius: 8, paddingVertical: 10, alignItems: 'center' }}
                    >
                      <Text style={{ color: '#000', fontWeight: '700', fontSize: 14 }}>See Gold</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}
          </ScrollView>
        </View>

        {/* Section D — Bottom */}
        <View style={{ borderTopWidth: 0.5, borderTopColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 16, paddingVertical: 12 }}>
          <TouchableOpacity
            onPress={() => sidebarNavigate('Settings')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}
          >
            <SettingsIcon size={18} color="#71717a" />
            <Text style={{ color: '#a1a1aa', fontSize: 14 }}>Settings</Text>
          </TouchableOpacity>

          {/* Debug panels, only with diagnostics on (long press Settings > Version) */}
          {showDiagnostics && (
            <>
              {/* Debug: voice timing panel (reads PR #22 instrumentation in-app) */}
              <TouchableOpacity
                onPress={() => sidebarNavigate('VoiceTimings')}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}
              >
                <View style={{ width: 18, alignItems: 'center' }}>
                  <Text style={{ color: '#71717a', fontSize: 14 }}>⏱</Text>
                </View>
                <Text style={{ color: '#a1a1aa', fontSize: 14 }}>Voice Timings</Text>
              </TouchableOpacity>

              {/* Debug: lifecycle log (rapid-relaunch zero-state diagnostic) */}
              <TouchableOpacity
                onPress={() => sidebarNavigate('LifecycleLog')}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}
              >
                <View style={{ width: 18, alignItems: 'center' }}>
                  <Text style={{ color: '#71717a', fontSize: 14 }}>📋</Text>
                </View>
                <Text style={{ color: '#a1a1aa', fontSize: 14 }}>Lifecycle Log</Text>
              </TouchableOpacity>
            </>
          )}

          {/* Subscription badge */}
          <View style={{
            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <View style={{
              borderWidth: 1,
              borderColor: hasGoldAccess ? '#C9A84C' : '#52525b',
              borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4,
            }}>
              <Text style={{ color: hasGoldAccess ? '#C9A84C' : '#71717a', fontSize: 12, fontWeight: '600' }}>
                {hasLifetimeAccess ? 'Lifetime' : hasGold ? 'Gold' : 'Free'}
              </Text>
            </View>
            {!hasGoldAccess && (
              <TouchableOpacity onPress={() => { drawerProps.navigation.closeDrawer(); openGold(); }}>
                <Text style={{ color: '#C9A84C', fontSize: 13, fontWeight: '600' }}>Upgrade</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </SafeAreaView>
    );
  }, [currentScreen, troyConversations, activeConversationId, hasGoldAccess, hasGold, hasLifetimeAccess, drawerNavigation, showDiagnostics, supabaseUser, planForPrompts]);
  // An enforced update covers every screen, the loading screen included
  if (forceUpdate) {
    return (
      <View style={[styles.container, { backgroundColor: '#0A0A0E' }]}>
        <StatusBar barStyle="light-content" />
        <Modal
          visible={true}
          transparent={true}
          animationType="fade"
          onRequestClose={() => {}}
        >
          <View style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.95)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 32,
          }}>
            <View style={{
              backgroundColor: '#1a1a1a',
              borderRadius: 16,
              padding: 32,
              width: '100%',
              maxWidth: 340,
              alignItems: 'center',
            }}>
              <Text style={{
                color: '#C9A84C',
                fontSize: 22,
                fontWeight: '700',
                marginBottom: 16,
                textAlign: 'center',
              }}>
                Update Required
              </Text>
              <Text style={{
                color: '#ccc',
                fontSize: 15,
                lineHeight: 22,
                textAlign: 'center',
                marginBottom: 28,
              }}>
                {forceUpdate.message}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  if (forceUpdate.storeUrl) {
                    Linking.openURL(forceUpdate.storeUrl);
                  }
                }}
                style={{
                  backgroundColor: '#C9A84C',
                  borderRadius: 8,
                  paddingVertical: 14,
                  paddingHorizontal: 40,
                  width: '100%',
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  color: '#000',
                  fontSize: 16,
                  fontWeight: '700',
                }}>
                  Update Now
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  if (showResetPasswordScreen) {
    return (
      <View style={[styles.container, { backgroundColor: '#09090b' }]}>
        <StatusBar barStyle="light-content" />
        <ResetPasswordScreen onComplete={() => setShowResetPasswordScreen(false)} />
      </View>
    );
  }

  if (isLoading || authLoading || signingOut || guestMode === null || needsPostSignInSync) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#0A0A0E' }]}>
        <Image source={TROY_AVATAR} style={{ width: 72, height: 72, borderRadius: 36, marginBottom: 16 }} />
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '700', marginBottom: 4 }}>TroyStack</Text>
        <ActivityIndicator size="small" color="#DAA520" style={{ marginTop: 12 }} />
      </View>
    );
  }

  // Show AuthScreen if user is not signed in with Supabase AND not in guest mode
  if (!supabaseUser && !guestMode) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <AuthScreen initialMode={authStartMode} onAuthSuccess={handleAuthSuccess} />
        {/* Skip for now button */}
        <View style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          paddingHorizontal: 24,
          paddingBottom: Platform.OS === 'ios' ? 50 : 30,
          backgroundColor: colors.background,
        }}>
          {/* Held while a sign in is in flight, so it can't land on a guest */}
          <TouchableOpacity
            style={{
              paddingVertical: 16,
              alignItems: 'center',
              opacity: authBusy ? 0.5 : 1,
            }}
            onPress={enableGuestMode}
            disabled={authBusy}
          >
            <Text style={{ color: colors.gold, fontSize: scaledFonts.medium, fontWeight: '600' }}>
              {GUEST_CONTINUE}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Show biometric auth screen (Face ID / Touch ID)
  if (!isAuthenticated) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Image source={require('./assets/troy-coin.png')} style={{ width: 80, height: 80, marginBottom: 16 }} />
        <Text style={{ color: colors.text, fontSize: scaledFonts.xlarge, fontWeight: '700', marginBottom: 8 }}>TroyStack</Text>
        <Text style={{ color: colors.muted, marginBottom: 32 }}>Authenticate to continue</Text>
        <TouchableOpacity style={[styles.button, { backgroundColor: colors.silver }]} onPress={authenticate}>
          <Text style={{ color: '#000', fontWeight: '600' }}>Unlock</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const metalColorMap = { silver: colors.silver, gold: colors.gold, platinum: colors.platinum, palladium: colors.palladium };
  const currentColor = metalColorMap[metalTab] || colors.gold;
  const metalItemsMap = { silver: silverItems, gold: goldItems, platinum: platinumItems, palladium: palladiumItems };
  const items = metalItemsMap[metalTab] || [];
  const metalSpotMap = { silver: silverSpot, gold: goldSpot, platinum: platinumSpot, palladium: palladiumSpot };
  const spot = metalSpotMap[metalTab] || goldSpot;


  // ============================================
  // MAIN RENDER
  // ============================================

  return (
    <Drawer.Navigator
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        drawerStyle: { width: '75%', backgroundColor: '#0A0A0E' },
        overlayColor: 'rgba(0,0,0,0.5)',
        swipeEnabled: true,
        swipeEdgeWidth: 50,
      }}
      drawerContent={renderCustomSidebar}
    >
      <Drawer.Screen name="MainScreen">
        {() => (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <DrawerNavCapture onCapture={(nav) => { if (nav && !drawerNavigation) setDrawerNavigation(nav); }} />
      <DrawerStatusCapture onChange={setDrawerOpen} />
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: currentScreen === 'TroyChat' ? '#000' : (isDarkMode ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.8)'), borderBottomColor: currentScreen === 'TroyChat' ? '#1a1a1a' : colors.border }]}>
        <View style={styles.headerContent}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {currentScreen === 'TroyChat' ? (
            <>
              <TouchableOpacity onPress={() => setCurrentScreen(HOME_SCREEN)} activeOpacity={0.7} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} style={{ paddingRight: 8 }}>
                <Text style={{ color: '#D4A843', fontSize: 22, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => drawerNavigation?.dispatch(DrawerActions.openDrawer())} activeOpacity={0.7} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} style={{ paddingRight: 6 }}>
                <Text style={{ color: '#D4A843', fontSize: 22, fontWeight: '300' }}>{'\u2630'}</Text>
              </TouchableOpacity>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Image source={TROY_AVATAR} style={{ width: 32, height: 32, borderRadius: 16 }} />
                <View style={{ marginLeft: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700' }}>Troy</Text>
                    {playingMessageId && (
                      <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" style={{ marginLeft: 4 }}>
                        <Path d="M11 5L6 9H2v6h4l5 4V5z" stroke="#DAA520" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        <Path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07" stroke="#DAA520" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </Svg>
                    )}
                    {voiceState === 'recording' && (
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444', marginLeft: 6 }} />
                    )}
                  </View>
                  {/* A free account sees its plan as troystack.ai shows it, and a tap opens Gold. */}
                  {voiceState === 'idle' && supabaseUser && planForPrompts === 'free' ? (
                    <TouchableOpacity onPress={() => openGold()} activeOpacity={0.7} accessibilityRole="button">
                      <Text style={{ color: '#D4A843', fontSize: 12, fontWeight: '600' }}>{FREE_PLAN_LINE}</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={{ color: voiceState === 'transcribing' ? '#DAA520' : '#999', fontSize: 12 }}>{voiceState === 'recording' ? 'Listening...' : voiceState === 'transcribing' ? 'Transcribing...' : (!supabaseUser && guestQuestionsLine(guestTroyQuota)) || 'Your Stack Analyst'}</Text>
                  )}
                </View>
              </View>
            </>
          ) : (
            <>
              {currentScreen === HOME_SCREEN ? (
                <TouchableOpacity onPress={() => drawerNavigation?.dispatch(DrawerActions.openDrawer())} activeOpacity={0.7} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} style={{ paddingRight: 6 }}>
                  <Text style={{ color: '#D4A843', fontSize: 22, fontWeight: '300' }}>{'\u2630'}</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity onPress={() => setCurrentScreen(HOME_SCREEN)} activeOpacity={0.7} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} style={{ paddingRight: 6 }}>
                  <Text style={{ color: '#D4A843', fontSize: 22, fontWeight: '300' }}>{'\u2039'}</Text>
                </TouchableOpacity>
              )}
              <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>
                {currentScreen === HOME_SCREEN ? 'TroyStack' : currentScreen === 'Dashboard' ? 'Dashboard' : currentScreen === 'MyStack' ? 'My Stack' : currentScreen === 'Analytics' ? 'Analytics' : currentScreen === 'StackSignal' ? 'Stack Signal' : currentScreen === 'Settings' ? 'Settings' : currentScreen === 'CompareDealers' ? 'Compare Dealers' : currentScreen}
              </Text>
            </>
          )}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {supabaseUser ? (
              // Signed in - show profile icon that goes to account
              <TouchableOpacity
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: isDarkMode ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)',
                }}
                onPress={() => {
                  setPreviousScreen(currentScreen);
                  setCurrentScreen('Settings');
                }}
              >
                <ProfileIcon size={20} color={colors.gold} />
              </TouchableOpacity>
            ) : (
              // Not signed in - show Sign In button
              <TouchableOpacity
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  backgroundColor: colors.gold,
                  borderRadius: 20,
                }}
                onPress={() => disableGuestMode()}
              >
                <Text style={{ color: '#18181b', fontSize: scaledFonts.small, fontWeight: '600' }}>Sign In</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* Guest Mode Banner, once there's a stack worth backing up */}
      {guestMode && !supabaseUser && (silverItems.length + goldItems.length + platinumItems.length + palladiumItems.length) > 0 && (
        <TouchableOpacity
          onPress={() => disableGuestMode()}
          style={{
            backgroundColor: isDarkMode ? 'rgba(251,191,36,0.12)' : 'rgba(251,191,36,0.15)',
            paddingVertical: 8,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            borderBottomWidth: 0.5,
            borderBottomColor: isDarkMode ? 'rgba(251,191,36,0.2)' : 'rgba(251,191,36,0.3)',
          }}
        >
          <Text style={{ color: colors.gold, fontSize: scaledFonts.small, fontWeight: '600' }}>
            {GUEST_BANNER}
          </Text>
          <Text style={{ color: colors.gold, fontSize: scaledFonts.tiny }}>→</Text>
        </TouchableOpacity>
      )}

      {/* Main Content — ScrollView excluded on Troy tab (Troy uses FlatList) */}
      {currentScreen !== 'TroyChat' && currentScreen !== 'VoiceTimings' && currentScreen !== 'LifecycleLog' && (
      <ScrollView
        ref={scrollRef}
        style={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          (currentScreen === 'MyStack' || currentScreen === 'Analytics' || currentScreen === 'Dashboard' || currentScreen === 'StackSignal') ? (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={
                currentScreen === 'MyStack' ? onRefreshDashboard :
                currentScreen === 'Dashboard' ? onRefreshToday :
                currentScreen === 'StackSignal' ? onRefreshSignal :
                onRefreshAnalytics
              }
              tintColor={colors.gold}
              colors={[colors.gold]}
            />
          ) : undefined
        }
      >

        {/* TODAY TAB */}
        {currentScreen === 'Dashboard' && (() => {
          const todayDate = new Date();
          const dateStr = todayDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

          // Screenshot mode overrides
          const effGoldSpot = demoData ? demoData.goldSpot : goldSpot;
          const effSilverSpot = demoData ? demoData.silverSpot : silverSpot;
          const effPlatinumSpot = demoData ? demoData.platinumSpot : platinumSpot;
          const effPalladiumSpot = demoData ? demoData.palladiumSpot : palladiumSpot;
          const effSpotChange = demoData ? demoData.spotChange : spotChange;
          const effTotalMeltValue = demoData ? demoData.totalMeltValue : totalMeltValue;
          const effMarketsClosed = demoData ? false : marketsClosed;

          const effSparklineData = demoData ? demoData.sparklineData : sparklineData;
          const effHasGoldAccess = demoData ? true : hasGoldAccess;
          const effHasPaidAccess = demoData ? true : hasPaidAccess;
          // Until a live fetch lands this session, the prices on screen are saved or placeholders, and the note says so
          const effSpotLive = demoData ? true : spotPricesLive;
          const effSpotNote = spotNote({ live: effSpotLive, timestamp: priceTimestamp, now: todayDate });
          // Once live prices land, one line names the feed and when it answered, as troystack.com does
          const effSourceLine = demoData ? null : priceSourceLine({ live: effSpotLive, source: priceQuote.source, quotedAt: priceQuote.quotedAt, now: todayDate });

          // Metal movers data (fixed grid: Ag top-left, Au top-right, Pt bottom-left, Pd bottom-right)
          const metalMovers = [
            { symbol: 'Ag', key: 'silver', label: 'Silver', spot: effSilverSpot, change: effSpotChange?.silver?.amount || 0, pct: effSpotChange?.silver?.percent || 0, color: '#9ca3af' },
            { symbol: 'Au', key: 'gold', label: 'Gold', spot: effGoldSpot, change: effSpotChange?.gold?.amount || 0, pct: effSpotChange?.gold?.percent || 0, color: '#D4A843' },
            { symbol: 'Pt', key: 'platinum', label: 'Platinum', spot: effPlatinumSpot, change: effSpotChange?.platinum?.amount || 0, pct: effSpotChange?.platinum?.percent || 0, color: '#7BB3D4' },
            { symbol: 'Pd', key: 'palladium', label: 'Palladium', spot: effPalladiumSpot, change: effSpotChange?.palladium?.amount || 0, pct: effSpotChange?.palladium?.percent || 0, color: '#6BBF8A' },
          ];
          // Troy and the mover glow only talk about metals with a live price this session
          const effLiveMovers = demoData ? metalMovers : liveMovers({ live: effSpotLive, liveMetals: liveSpotMetals, movers: metalMovers });
          const biggestMover = effLiveMovers.length > 0 ? effLiveMovers.reduce((best, m) => Math.abs(m.pct) > Math.abs(best.pct) ? m : best, effLiveMovers[0]) : null;
          const biggestMoverSymbol = biggestMover ? biggestMover.symbol : null;
          // A held metal the live fetch left out keeps its saved price, so the stack's value says so and its day's change stays hidden
          const effHeldNotLive = demoData ? [] : heldNotLive({ live: effSpotLive, liveMetals: liveSpotMetals, held: { silver: totalSilverOzt, gold: totalGoldOzt, platinum: totalPlatinumOzt, palladium: totalPalladiumOzt } });
          const effValueNote = effSpotNote || partialNote(effHeldNotLive);
          const effStackChangeLive = effSpotLive && effHeldNotLive.length === 0;

          // Portfolio impact per metal (only metals held)
          const holdingsImpact = demoData ? [
            { label: 'Gold', ozt: 68.2, spot: effGoldSpot, pct: effSpotChange?.gold?.percent || 0, color: '#D4A843' },
            { label: 'Silver', ozt: 1420, spot: effSilverSpot, pct: effSpotChange?.silver?.percent || 0, color: '#9ca3af' },
            { label: 'Platinum', ozt: 7.5, spot: effPlatinumSpot, pct: effSpotChange?.platinum?.percent || 0, color: '#7BB3D4' },
            { label: 'Palladium', ozt: 3.0, spot: effPalladiumSpot, pct: effSpotChange?.palladium?.percent || 0, color: '#6BBF8A' },
          ].map(m => {
            const currentValue = m.ozt * m.spot;
            const prevValue = m.pct !== 0 ? currentValue / (1 + m.pct / 100) : currentValue;
            const dollarChange = currentValue - prevValue;
            return { ...m, currentValue, dollarChange };
          }).sort((a, b) => Math.abs(b.dollarChange) - Math.abs(a.dollarChange)) : [
            { label: 'Gold', ozt: totalGoldOzt, spot: goldSpot, pct: spotChange?.gold?.percent || 0, color: '#D4A843' },
            { label: 'Silver', ozt: totalSilverOzt, spot: silverSpot, pct: spotChange?.silver?.percent || 0, color: '#9ca3af' },
            { label: 'Platinum', ozt: totalPlatinumOzt, spot: platinumSpot, pct: spotChange?.platinum?.percent || 0, color: '#7BB3D4' },
            { label: 'Palladium', ozt: totalPalladiumOzt, spot: palladiumSpot, pct: spotChange?.palladium?.percent || 0, color: '#6BBF8A' },
          ].filter(m => m.ozt > 0).map(m => {
            const currentValue = m.ozt * m.spot;
            const prevValue = m.pct !== 0 ? currentValue / (1 + m.pct / 100) : currentValue;
            const dollarChange = currentValue - prevValue;
            return { ...m, currentValue, dollarChange };
          }).sort((a, b) => Math.abs(b.dollarChange) - Math.abs(a.dollarChange));

          // AI summary generation (client-side)
          const effDailyChange = demoData ? demoData.dailyChange : dailyChange;
          const gainedLost = effDailyChange >= 0 ? 'gained' : 'lost';
          const rallyDecline = biggestMover?.pct >= 0 ? 'rally' : 'decline';
          // No line about today's move until live prices land, since the change is unknown
          const aiSummary = !effSpotLive
            ? null
            : effMarketsClosed
            ? 'Markets are closed. Prices reflect Friday\u2019s close.'
            : !effStackChangeLive
            ? null
            : effTotalMeltValue > 0 && effDailyChange !== 0
            ? (biggestMover
              ? `Your stack ${gainedLost} $${formatCurrency(Math.abs(effDailyChange), 0)} today, driven by ${biggestMover.label}'s ${Math.abs(biggestMover.pct || 0).toFixed(1)}% ${rallyDecline}.`
              : `Your stack ${gainedLost} $${formatCurrency(Math.abs(effDailyChange), 0)} today.`)
            : effTotalMeltValue > 0
            ? 'Markets are steady today. Your stack value is unchanged.'
            : 'Add holdings to see your daily stack changes.';

          // Display values (zeroed when markets closed, or demo values in screenshot mode)
          const displayDailyChange = demoData ? demoData.dailyChange : (marketsClosed ? 0 : dailyChange);
          const displayDailyChangePct = demoData ? demoData.dailyChangePct : (marketsClosed ? 0 : dailyChangePct);

          const categoryColors = {
            market_brief: '#D4A843',
            breaking_news: '#F87171',
            policy: '#60A5FA',
            supply_demand: '#6BBF8A',
            analysis: '#C084FC',
            gold: '#D4A843',
            silver: '#A8B5C8',
            platinum: '#7BB3D4',
            palladium: '#6BBF8A',
            general: '#A1A1AA',
          };

          const categoryLabels = {
            market_brief: 'Market Brief',
            breaking_news: 'Breaking',
            policy: 'Policy',
            supply_demand: 'Supply & Demand',
            analysis: 'Analysis',
            gold: 'Gold',
            silver: 'Silver',
            platinum: 'Platinum',
            palladium: 'Palladium',
            general: 'Market',
          };

          const holdingsCount = silverItems.length + goldItems.length + platinumItems.length + palladiumItems.length;
          const isEmptyStack = !demoData && holdingsCount === 0;

          const todayCardBg = isDarkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
          const todayCardBorder = isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';

          // Today's Stack Signal rides Troy's brief card while it's fresh, and
          // the teaser at the foot of Today steps aside so it isn't shown twice.
          const todaySignal = briefSignal(stackSignalDaily);
          const openSignalTab = () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setCurrentScreen('StackSignal');
            setTimeout(() => { scrollRef.current?.scrollTo({ y: 0, animated: false }); }, 100);
          };
          const briefSignalRow = todaySignal ? (
            <TouchableOpacity
              onPress={openSignalTab}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`${todaySignal.label}. ${todaySignal.title}. Opens the Stack Signal.`}
              style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(212,168,67,0.2)', flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                  <StackSignalIcon size={12} color={colors.gold} />
                  <Text style={{ color: colors.gold, fontSize: scaledFonts.tiny, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' }}>{todaySignal.label}</Text>
                </View>
                <Text style={{ color: colors.text, fontSize: scaledFonts.normal, fontWeight: '600', lineHeight: scaledFonts.normal * 1.35 }} numberOfLines={2}>{todaySignal.title}</Text>
                {todaySignal.line ? (
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.small, fontStyle: 'italic', marginTop: 3, lineHeight: scaledFonts.small * 1.4 }} numberOfLines={2}>{todaySignal.line}</Text>
                ) : null}
              </View>
              <Text style={{ color: colors.gold, fontSize: 18 }}>{'\u203A'}</Text>
            </TouchableOpacity>
          ) : null;

          return (
            <View style={{ backgroundColor: isDarkMode ? '#0d0d0d' : colors.bg, marginHorizontal: -20, paddingHorizontal: 16, paddingTop: 4, minHeight: Dimensions.get('window').height - 200 }}>

              {/* ===== SECTION 1: STACK PULSE ===== */}
              <View onLayout={(e) => { sectionOffsets.current['portfolioPulse'] = e.nativeEvent.layout.y; }} style={{
                backgroundColor: todayCardBg,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: todayCardBorder,
                padding: 20,
                marginBottom: 16,
              }}>
                {/* Gold accent line */}
                <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, backgroundColor: '#D4A843', borderTopLeftRadius: 16, borderTopRightRadius: 16 }} />

                <Text style={{ color: colors.muted, fontSize: scaledFonts.small, fontWeight: '500', marginBottom: 4, marginTop: 4 }}>Today, {dateStr}</Text>

                {isEmptyStack ? (
                  <View style={{ marginTop: 4 }}>
                    <Text style={{ color: colors.text, fontSize: scaledFonts.xlarge, fontWeight: '700', marginBottom: 6 }}>Start your stack</Text>
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.normal, lineHeight: scaledFonts.normal * 1.45, marginBottom: 16 }}>
                      Add what you own and TroyStack values it at live spot prices.
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <TouchableOpacity
                        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); handleAddPurchase(); }}
                        style={{ flex: 1, backgroundColor: '#D4A843', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
                      >
                        <Text style={{ color: '#000', fontWeight: '700', fontSize: scaledFonts.normal }}>Add a holding</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          const scanPicker = fitAlertButtons(scanPickerButtons(performScan), Platform.OS);
                          Alert.alert('Scan Receipt', SCAN_SOURCE_MESSAGE, scanPicker.buttons, scanPicker.options);
                        }}
                        style={{ flex: 1, borderWidth: 1, borderColor: 'rgba(212,168,67,0.5)', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
                      >
                        <Text style={{ color: '#D4A843', fontWeight: '700', fontSize: scaledFonts.normal }}>Scan a receipt</Text>
                      </TouchableOpacity>
                    </View>
                    {/* One tap on a common coin or bar opens the add form with its name, weight and a quantity of 1, so the price is all that's left */}
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginTop: 16, marginBottom: 8 }}>Or tap one you own</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {starterPicks().map(starter => (
                        <TouchableOpacity
                          key={starter.label}
                          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openAddForm(starter); }}
                          style={{ borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: 'rgba(212,168,67,0.3)', backgroundColor: 'rgba(212,168,67,0.06)' }}
                        >
                          <Text style={{ color: '#D4A843', fontSize: scaledFonts.small, fontWeight: '500' }}>{starter.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                ) : (
                <>
                <Text style={{ color: colors.text, fontSize: scaledFonts.huge, fontWeight: '700', marginBottom: 2 }}>${formatCurrency(effTotalMeltValue, 0)}</Text>
                {(() => {
                  // The total in the stacker's second currency, never on
                  // screenshot mode's sample stack
                  const line = demoData ? null : convertedLine(effTotalMeltValue, fxRate, Date.now());
                  return line ? (
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginBottom: 4 }}>{line}</Text>
                  ) : null;
                })()}
                {effValueNote && (
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginBottom: 6 }}>{effValueNote}</Text>
                )}

                {effSparklineData && effSparklineData.gold.length >= 2 && effTotalMeltValue > 0 && (() => {
                  const goldPts = effSparklineData.gold;
                  const silverPts = effSparklineData.silver;
                  const effGoldOzt = demoData ? 68.2 : totalGoldOzt;
                  const effSilverOzt = demoData ? 1420 : totalSilverOzt;
                  const effPlatinumOzt = demoData ? 7.5 : totalPlatinumOzt;
                  const effPalladiumOzt = demoData ? 3.0 : totalPalladiumOzt;
                  const portfolioPoints = goldPts.map((g, i) => (effGoldOzt * g) + (effSilverOzt * (silverPts[i] || 0)) + (effPlatinumOzt * (effSparklineData.platinum[i] || 0)) + (effPalladiumOzt * (effSparklineData.palladium[i] || 0)));

                  // When closed, derive color from frozen data trend; when open, use live daily change
                  const isUp = effMarketsClosed
                    ? portfolioPoints[portfolioPoints.length - 1] >= portfolioPoints[0]
                    : displayDailyChangePct >= 0;
                  const sparkColor = isUp ? '#4CAF50' : '#F44336';
                  return (
                    <ScrubSparkline
                      dataPoints={portfolioPoints}
                      timestamps={effSparklineData.timestamps}
                      svgW={300}
                      svgH={60}
                      strokeColor={sparkColor}
                      gradientId="portfolioGrad"
                      formatValue={(v) => `$${formatCurrency(v, 0)}`}
                      label="Stack"
                      baselineValue={portfolioPoints[0]}
                      style={{ marginBottom: 4 }}
                    />
                  );
                })()}

                {!effSpotLive ? (
                  <View style={{ marginBottom: 6 }} />
                ) : effMarketsClosed ? (
                  <View style={{ marginBottom: 12 }}>
                    <Text style={{ color: '#71717a', fontSize: scaledFonts.small, fontWeight: '500' }}>Markets Closed</Text>
                  </View>
                ) : !effStackChangeLive ? (
                  <View style={{ marginBottom: 6 }} />
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                    <Text style={{ color: displayDailyChange >= 0 ? '#4CAF50' : '#F44336', fontSize: scaledFonts.medium, fontWeight: '600' }}>
                      {displayDailyChange >= 0 ? '▲' : '▼'} ${formatCurrency(Math.abs(displayDailyChange), 0)}
                    </Text>
                    <Text style={{ color: displayDailyChange >= 0 ? '#4CAF50' : '#F44336', fontSize: scaledFonts.small }}>
                      ({displayDailyChangePct >= 0 ? '+' : ''}{displayDailyChangePct.toFixed(2)}%)
                    </Text>
                  </View>
                )}

                {aiSummary && (
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
                  <Image source={TROY_AVATAR} style={{ width: 14, height: 14, borderRadius: 7 }} />
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>{aiSummary}</Text>
                </View>
                )}
                </>
                )}
              </View>

              {/* ===== ASK TROY ===== */}
              <View style={{
                backgroundColor: todayCardBg,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: todayCardBorder,
                padding: 16,
                marginBottom: 16,
              }}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); askTroyFromHome(null); }}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 12 }}
                >
                  <Image source={TROY_AVATAR} style={{ width: 24, height: 24, borderRadius: 12 }} />
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.normal, flex: 1 }}>Ask Troy about your stack or the market</Text>
                </TouchableOpacity>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                  {(isEmptyStack ? [
                    { label: 'What moved metals today?', text: 'What moved gold and silver today?' },
                    { label: 'Gold/silver ratio', text: 'What is the gold to silver ratio telling us right now?' },
                    { label: 'Junk silver value', text: "What is pre-1965 junk silver worth at today's spot price?" },
                  ] : [
                    { label: "How's my stack?", text: "How's my stack performing?" },
                    { label: 'Gold/silver ratio', text: 'Analyze my gold-to-silver ratio' },
                    { label: 'Purchasing power', text: 'What can my stack buy in real terms? Show me purchasing power.' },
                  ]).map((chip) => (
                    <TouchableOpacity
                      key={chip.label}
                      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); askTroyFromHome(chip.text); }}
                      style={{ backgroundColor: 'rgba(212,168,67,0.08)', borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: 'rgba(212,168,67,0.2)' }}
                    >
                      <Text style={{ color: '#D4A843', fontSize: scaledFonts.small }}>{chip.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* ===== DAILY BRIEF (Troy's Take) ===== */}
              <View onLayout={(e) => { sectionOffsets.current['morningBrief'] = e.nativeEvent.layout.y; }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 8 }}>
                  <Image source={TROY_AVATAR} style={{ width: 20, height: 20, borderRadius: 10 }} />
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, fontWeight: '600', letterSpacing: 1.2, textTransform: 'uppercase' }}>Troy's Take</Text>
                  <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(212,168,67,0.2)' }} />
                </View>

                {effHasPaidAccess ? (
                  <View style={{
                    backgroundColor: todayCardBg,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: todayCardBorder,
                    borderLeftWidth: 3,
                    borderLeftColor: '#D4A843',
                    padding: 16,
                    marginBottom: 16,
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                      <Image source={TROY_AVATAR} style={{ width: 20, height: 20, borderRadius: 10 }} />
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.small, fontWeight: '600' }}>
                        Your Daily Brief · {dailyBrief && dailyBrief.date && !dailyBrief.is_current
                          ? new Date(dailyBrief.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
                          : new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}{formatBriefGeneratedAt(dailyBrief?.generated_at) ? ` · as of ${formatBriefGeneratedAt(dailyBrief?.generated_at)}` : ''}
                      </Text>
                    </View>
                    {dailyBriefLoading ? (
                      <ActivityIndicator size="small" color="#D4A843" style={{ paddingVertical: 8 }} />
                    ) : dailyBrief && dailyBrief.brief_text ? (
                      <>
                        {!dailyBrief.is_current && (
                          <Text style={{ color: colors.gold, fontSize: scaledFonts.tiny, fontStyle: 'italic', marginBottom: 6 }}>
                            Today's brief will be available after 6:30 AM EST. Showing the most recent.
                          </Text>
                        )}
                        <Text style={{ color: colors.text, fontSize: scaledFonts.normal, lineHeight: scaledFonts.normal * 1.5 }} numberOfLines={briefExpanded ? undefined : 2}>{dailyBrief.brief_text}</Text>
                        <TouchableOpacity onPress={() => setBriefExpanded(!briefExpanded)} style={{ marginTop: 4, paddingVertical: 12 }}>
                          <Text style={{ color: '#D4A843', fontSize: scaledFonts.medium, fontWeight: '700' }}>{briefExpanded ? 'See less' : 'See more'}</Text>
                        </TouchableOpacity>
                        {briefExpanded && <Text style={{ color: '#666', fontSize: scaledFonts.tiny, fontStyle: 'italic' }}>AI-generated analysis. Not financial advice.</Text>}
                      </>
                    ) : (
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.small, fontStyle: 'italic' }}>
                        Your first daily brief will be available after 6:30 AM EST.
                      </Text>
                    )}
                    {briefSignalRow}
                  </View>
                ) : dailyBrief && dailyBrief.brief_text ? (
                  <View style={{
                    backgroundColor: todayCardBg,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: todayCardBorder,
                    borderLeftWidth: 3,
                    borderLeftColor: '#D4A843',
                    padding: 16,
                    marginBottom: 16,
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                      <Image source={TROY_AVATAR} style={{ width: 20, height: 20, borderRadius: 10 }} />
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.small, fontWeight: '600' }}>Your Daily Brief</Text>
                    </View>
                    <View style={{ maxHeight: 60, overflow: 'hidden' }}>
                      <Text style={{ color: colors.text, fontSize: scaledFonts.normal, lineHeight: scaledFonts.normal * 1.5 }}>{dailyBrief.brief_text}</Text>
                    </View>
                    <View style={{ height: 40, marginTop: -40 }}>
                      <View style={{ flex: 1, backgroundColor: todayCardBg, opacity: 0 }} />
                      <View style={{ flex: 1, backgroundColor: todayCardBg, opacity: 0.4 }} />
                      <View style={{ flex: 1, backgroundColor: todayCardBg, opacity: 0.7 }} />
                      <View style={{ flex: 1, backgroundColor: todayCardBg, opacity: 0.95 }} />
                    </View>
                    <TouchableOpacity onPress={() => openGold()} style={{ marginTop: 4 }}>
                      <Text style={{ color: '#D4A843', fontSize: scaledFonts.small, fontWeight: '600' }}>Unlock your daily brief with Gold →</Text>
                    </TouchableOpacity>
                    {briefSignalRow}
                  </View>
                ) : (
                  <View style={{
                    backgroundColor: todayCardBg,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: todayCardBorder,
                    borderLeftWidth: 3,
                    borderLeftColor: '#D4A843',
                    padding: 16,
                    marginBottom: 16,
                  }}>
                    {/* The paywall tap covers the brief half only, so the Signal row below stays its own button for taps and VoiceOver */}
                    <TouchableOpacity
                      onPress={() => openGold()}
                      accessibilityRole="button"
                      accessibilityLabel="Get your daily brief with Gold"
                    >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <Image source={TROY_AVATAR} style={{ width: 20, height: 20, borderRadius: 10 }} />
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.small, fontWeight: '600' }}>Your Daily Brief</Text>
                    </View>
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.small }}>
                      Get your daily brief with Gold
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, backgroundColor: 'rgba(251,191,36,0.15)', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 }}>
                      <Text style={{ color: colors.gold, fontSize: scaledFonts.tiny, fontWeight: '600' }}>UPGRADE</Text>
                    </View>
                    </TouchableOpacity>
                    {briefSignalRow}
                  </View>
                )}
              </View>

              {/* One price alert, offered once after a first holding, filled in so Create Alert is all that's left */}
              {firstAlertOfferShows && !isEmptyStack && (() => {
                const copy = firstAlertOfferCopy(firstAlertSuggestion);
                return (
                  <View style={{ backgroundColor: todayCardBg, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(212,168,67,0.3)', padding: 16, marginBottom: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <BellIcon size={18} color={colors.gold} />
                      <Text style={{ color: colors.text, fontSize: scaledFonts.medium, fontWeight: '700', flex: 1 }}>{copy.title}</Text>
                    </View>
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.45, marginBottom: 12 }}>{copy.body}</Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <TouchableOpacity
                        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); closeFirstAlertOffer('set'); }}
                        style={{ flex: 1, backgroundColor: '#D4A843', borderRadius: 12, paddingVertical: 10, alignItems: 'center' }}
                        accessibilityRole="button"
                      >
                        <Text style={{ color: '#000', fontWeight: '700', fontSize: scaledFonts.normal }}>{copy.set}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => closeFirstAlertOffer('later')}
                        style={{ flex: 1, borderWidth: 1, borderColor: 'rgba(212,168,67,0.5)', borderRadius: 12, paddingVertical: 10, alignItems: 'center' }}
                        accessibilityRole="button"
                      >
                        <Text style={{ color: '#D4A843', fontWeight: '700', fontSize: scaledFonts.normal }}>{copy.later}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })()}

              {/* A newer TroyStack is in the App Store. One card, never a sheet */}
              {updateNudgeShows && !isEmptyStack && (() => {
                const copy = updateNudgeCopy(storeVersion);
                return (
                  <View style={{ backgroundColor: todayCardBg, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(212,168,67,0.3)', padding: 16, marginBottom: 16 }}>
                    <Text style={{ color: colors.text, fontSize: scaledFonts.medium, fontWeight: '700', marginBottom: 6 }}>{copy.title}</Text>
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.45, marginBottom: 12 }}>{copy.body}</Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <TouchableOpacity
                        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); closeUpdateNudge('update'); }}
                        style={{ flex: 1, backgroundColor: '#D4A843', borderRadius: 12, paddingVertical: 10, alignItems: 'center' }}
                        accessibilityRole="button"
                      >
                        <Text style={{ color: '#000', fontWeight: '700', fontSize: scaledFonts.normal }}>{copy.update}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => closeUpdateNudge('later')}
                        style={{ flex: 1, borderWidth: 1, borderColor: 'rgba(212,168,67,0.5)', borderRadius: 12, paddingVertical: 10, alignItems: 'center' }}
                        accessibilityRole="button"
                      >
                        <Text style={{ color: '#D4A843', fontWeight: '700', fontSize: scaledFonts.normal }}>{copy.later}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })()}

              {/* ===== SECTION 2: LIVE SPOT (2x2 Grid) ===== */}
              <View onLayout={(e) => { sectionOffsets.current['metalMovers'] = e.nativeEvent.layout.y; }} style={{ marginBottom: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', marginBottom: effSpotNote ? 2 : 10, marginHorizontal: 4 }}>
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, fontWeight: '600', letterSpacing: 1.2, textTransform: 'uppercase' }}>{spotHeader(effSpotLive)}</Text>
                  {!demoData && (() => {
                    const line = marketLine(todayDate);
                    return line ? <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny }}>{line}</Text> : null;
                  })()}
                </View>
                {effSpotNote && (
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginBottom: 10, marginLeft: 4 }}>{effSpotNote}</Text>
                )}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {metalMovers.map((m, idx) => {
                    const metalKey = m.label.toLowerCase();
                    const points = effSparklineData?.[metalKey] || [];
                    // When closed, derive color from frozen data trend; when open, use live change %
                    const isUp = effMarketsClosed
                      ? (points.length >= 2 ? points[points.length - 1] >= points[0] : true)
                      : m.pct >= 0;
                    const sparkColor = isUp ? '#4CAF50' : '#F44336';
                    const isBiggestMover = m.symbol === biggestMoverSymbol && !effMarketsClosed && Math.abs(m.pct) > 0.1;
                    const glowColor = isBiggestMover ? (m.pct >= 0 ? '#4CAF50' : '#F44336') : 'transparent';
                    return (
                      <View key={m.symbol} style={{
                        backgroundColor: todayCardBg,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: isBiggestMover ? glowColor + '40' : todayCardBorder,
                        padding: 14,
                        width: (SCREEN_WIDTH - 32 - 10) / 2,
                        zIndex: 1,
                        ...(isBiggestMover ? {
                          shadowColor: glowColor,
                          shadowOffset: { width: 0, height: 0 },
                          shadowOpacity: 0.5,
                          shadowRadius: 8,
                          elevation: 6,
                        } : {}),
                      }}>
                        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, backgroundColor: m.color, borderTopLeftRadius: 12, borderTopRightRadius: 12 }} />

                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: m.color }} />
                          <Text style={{ color: m.color, fontSize: scaledFonts.small, fontWeight: '700' }}>{m.label}</Text>
                        </View>

                        {points.length >= 2 && (
                          <ScrubSparkline
                            dataPoints={points}
                            timestamps={effSparklineData?.timestamps}
                            svgW={120}
                            svgH={32}
                            strokeColor={sparkColor}
                            gradientId={`metalGrad_${m.symbol}`}
                            formatValue={(v) => `$${m.symbol === 'Ag' ? v.toFixed(2) : formatCurrency(v, 0)}`}
                            label={m.label}
                            baselineValue={points[0]}
                            style={{ alignItems: 'center', marginBottom: 6 }}
                          />
                        )}

                        <Text style={{ color: colors.text, fontSize: scaledFonts.large, fontWeight: '700', marginBottom: 4 }}>
                          ${m.symbol === 'Ag' ? m.spot.toFixed(2) : formatCurrency(m.spot, 0)}
                        </Text>

                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          {!demoData && metalNotLive({ live: effSpotLive, liveMetals: liveSpotMetals, metal: m.key }) ? (
                            <Text style={{ color: '#71717a', fontSize: scaledFonts.small, fontWeight: '500' }}>Not live</Text>
                          ) : effMarketsClosed ? (
                            <Text style={{ color: '#71717a', fontSize: scaledFonts.small, fontWeight: '500' }}>Closed</Text>
                          ) : (
                            <>
                              <Text style={{ color: m.change >= 0 ? '#4CAF50' : '#F44336', fontSize: scaledFonts.small, fontWeight: '600' }}>
                                {m.change >= 0 ? '+' : ''}{m.symbol === 'Ag' ? m.change.toFixed(2) : m.change.toFixed(0)}
                              </Text>
                              <Text style={{ color: m.pct >= 0 ? '#4CAF50' : '#F44336', fontSize: scaledFonts.tiny }}>
                                ({m.pct >= 0 ? '+' : ''}{m.pct.toFixed(1)}%)
                              </Text>
                            </>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
                {effSourceLine && (
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginTop: 8, marginLeft: 4 }}>{effSourceLine}</Text>
                )}
                {/* Troy one-liner — Live Spot */}
                {effLiveMovers.length > 0 && !effMarketsClosed && effSpotLive && (() => {
                  const sorted = [...effLiveMovers].sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct));
                  const best = sorted[0];
                  const worst = sorted[sorted.length - 1];
                  const ratioLive = effLiveMovers.some(m => m.key === 'gold') && effLiveMovers.some(m => m.key === 'silver');
                  const gsRatio = ratioLive && effSilverSpot > 0 ? effGoldSpot / effSilverSpot : 0;
                  let liner;
                  if (sorted.length === 1 && gsRatio === 0) {
                    liner = <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>{best.label} {best.pct >= 0 ? 'up' : 'down'} <Text style={{ fontWeight: '700' }}>{Math.abs(best.pct).toFixed(1)}%</Text> today.</Text>;
                  } else if (Math.abs(best.pct) > 2) {
                    liner = <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>{best.label} {best.pct >= 0 ? 'up' : 'down'} <Text style={{ fontWeight: '700' }}>{Math.abs(best.pct).toFixed(1)}%</Text> today{effLiveMovers.length === metalMovers.length ? ' — biggest mover across the board' : ''}.</Text>;
                  } else if (gsRatio > 0) {
                    const ctx = gsRatio > 80 ? 'historically stretched — silver tends to catch up' : gsRatio >= 65 ? 'elevated range' : 'tightening — silver gaining ground';
                    liner = <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>Gold-silver ratio at <Text style={{ fontWeight: '700' }}>{gsRatio.toFixed(1)}:1</Text> — {ctx}.</Text>;
                  } else {
                    liner = <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>{best.label} leading at <Text style={{ fontWeight: '700' }}>{best.pct >= 0 ? '+' : ''}{best.pct.toFixed(1)}%</Text>, {worst.label.toLowerCase()} lagging at <Text style={{ fontWeight: '700' }}>{worst.pct >= 0 ? '+' : ''}{worst.pct.toFixed(1)}%</Text>.</Text>;
                  }
                  return (
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 10 }}>
                      <Image source={TROY_AVATAR} style={{ width: 14, height: 14, borderRadius: 7 }} />
                      {liner}
                    </View>
                  );
                })()}
              </View>

              {/* ===== SECTION 3: METAL MOVERS ===== */}
              <View onLayout={(e) => { sectionOffsets.current['whatChanged'] = e.nativeEvent.layout.y; }} style={{ marginBottom: 16 }}>
                  {holdingsImpact.length > 0 && (
                    <View>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, fontWeight: '600', letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 10, marginLeft: 4 }}>Metal Movers</Text>
                      <View style={{
                        backgroundColor: todayCardBg,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: todayCardBorder,
                        overflow: 'hidden',
                      }}>
                        {holdingsImpact.map((m, i) => (
                          <View key={m.label} style={{
                            paddingVertical: 14,
                            paddingHorizontal: 16,
                            borderBottomWidth: i < holdingsImpact.length - 1 ? 1 : 0,
                            borderBottomColor: todayCardBorder,
                          }}>
                            {effHasPaidAccess || i === 0 ? (
                              <>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: m.color }} />
                                  <Text style={{ color: colors.text, fontSize: scaledFonts.normal, flex: 1 }}>
                                    Your {m.label.toLowerCase()} ({formatOunces(m.ozt, m.label === 'Silver' ? 0 : 2)} oz)
                                  </Text>
                                </View>
                                {!demoData && metalNotLive({ live: effSpotLive, liveMetals: liveSpotMetals, metal: m.label.toLowerCase() }) ? (
                                  <Text style={{ color: colors.muted, fontSize: scaledFonts.normal, fontWeight: '600', marginLeft: 16, marginTop: 4 }}>
                                    No live price yet
                                  </Text>
                                ) : marketsClosed ? (
                                  <Text style={{ color: colors.muted, fontSize: scaledFonts.normal, fontWeight: '600', marginLeft: 16, marginTop: 4 }}>
                                    No change (markets closed)
                                  </Text>
                                ) : (
                                  <Text style={{ color: m.dollarChange >= 0 ? '#4CAF50' : '#F44336', fontSize: scaledFonts.normal, fontWeight: '600', marginLeft: 16, marginTop: 4 }}>
                                    {m.dollarChange >= 0 ? 'gained' : 'lost'} ${formatCurrency(Math.abs(m.dollarChange), 0)} ({m.pct >= 0 ? '+' : ''}{m.pct.toFixed(1)}%)
                                  </Text>
                                )}
                              </>
                            ) : (
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: m.color }} />
                                <Text style={{ color: colors.text, fontSize: scaledFonts.normal, flex: 1 }}>{m.label}</Text>
                                <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>{'\u2022\u2022\u2022\u2022\u2022\u2022'}</Text>
                              </View>
                            )}
                          </View>
                        ))}
                      </View>
                    </View>
                  )}
                  {holdingsImpact.length === 0 && (
                    <View style={{
                      backgroundColor: todayCardBg,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: todayCardBorder,
                      padding: 20,
                      alignItems: 'center',
                    }}>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Add holdings to see daily impact</Text>
                    </View>
                  )}
                {!effHasPaidAccess && holdingsImpact.length > 1 && (
                  <>
                    <TouchableOpacity
                      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openGoldScreen(trialForPrompts?.cycle); }}
                      style={{ marginTop: 10, borderWidth: 1, borderColor: 'rgba(212, 168, 67, 0.3)', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center' }}
                    >
                      <Text style={{ color: colors.gold, fontSize: scaledFonts.small, fontWeight: '600' }}>{unlockLine('full insights', trialForPrompts)}</Text>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginTop: 2 }}>Plans from $4.99/mo · Cancel anytime</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleRestore} style={{ marginTop: 6, alignItems: 'center' }}>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, textDecorationLine: 'underline' }}>Restore Purchases</Text>
                    </TouchableOpacity>
                  </>
                )}
                {/* Troy one-liner — Metal Movers */}
                {holdingsImpact.length > 0 && !effMarketsClosed && (demoData || holdingsImpact.every(m => !metalNotLive({ live: effSpotLive, liveMetals: liveSpotMetals, metal: m.label.toLowerCase() }))) && (() => {
                  const totalChange = holdingsImpact.reduce((s, m) => s + m.dollarChange, 0);
                  const allGreen = holdingsImpact.every(m => m.dollarChange >= 0);
                  const allRed = holdingsImpact.every(m => m.dollarChange <= 0);
                  const best = holdingsImpact[0]; // already sorted by abs dollarChange
                  const worst = [...holdingsImpact].sort((a, b) => a.dollarChange - b.dollarChange)[0];
                  let liner;
                  if (Math.abs(best.dollarChange) > 0 && totalChange !== 0) {
                    const pctOfMove = Math.round(Math.abs(best.dollarChange) / Math.abs(totalChange) * 100);
                    const ozStr = best.label === 'Silver' ? formatOunces(best.ozt, 0) : formatOunces(best.ozt, 2);
                    liner = <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>Your {best.label.toLowerCase()} ({ozStr} oz) {best.dollarChange >= 0 ? 'gained' : 'lost'} <Text style={{ fontWeight: '700' }}>${formatCurrency(Math.abs(best.dollarChange), 0)}</Text> — driving {pctOfMove}% of today's move.</Text>;
                  } else if (allGreen) {
                    liner = <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>All four metals green today — your stack is working.</Text>;
                  } else if (!allRed) {
                    liner = <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>{best.label} carrying the load while {worst.label.toLowerCase()} drags.</Text>;
                  } else {
                    liner = <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>Rough day — {worst.label.toLowerCase()} taking the biggest hit.</Text>;
                  }
                  return (
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 10 }}>
                      <Image source={TROY_AVATAR} style={{ width: 14, height: 14, borderRadius: 7 }} />
                      {liner}
                    </View>
                  );
                })()}
              </View>

              {/* ===== VAULT WATCH (Full) ===== */}
              <View onLayout={(e) => { sectionOffsets.current['vaultWatch'] = e.nativeEvent.layout.y; }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4, gap: 8 }}>
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, fontWeight: '600', letterSpacing: 1.2, textTransform: 'uppercase', marginLeft: 4 }}>
                    {'🏦'} Vault Watch
                  </Text>
                  <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(212,168,67,0.2)' }} />
                </View>
                <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginBottom: 10, marginLeft: 4 }}>COMEX Inventory Tracking</Text>

              {(() => {
                const vaultMetalsAll = [
                  { key: 'silver', label: 'Ag', color: '#C0C0C0' },
                  { key: 'gold', label: 'Au', color: '#D4A843' },
                  { key: 'platinum', label: 'Pt', color: '#A8D8EA' },
                  { key: 'palladium', label: 'Pd', color: '#4CAF50' },
                ];
                const vaultMetals = vaultMetalsAll.filter(m => {
                  const data = vaultData[m.key] || [];
                  return data.length > 0 && data.some(d => (d.registered_oz || 0) > 0);
                });

                const activeMetal = vaultMetals.some(m => m.key === vaultMetal) ? vaultMetal : (vaultMetals[0]?.key || 'silver');
                if (activeMetal !== vaultMetal) {
                  setTimeout(() => setVaultMetal(activeMetal), 0);
                }

                const currentVaultData = vaultData[activeMetal] || [];
                const latestVault = currentVaultData.length > 0 ? currentVaultData[currentVaultData.length - 1] : null;
                const currentVaultColor = (vaultMetalsAll.find(m => m.key === activeMetal) || {}).color || '#D4A843';

                const formatOzCompact = (val) => {
                  if (!val && val !== 0) return '—';
                  const abs = Math.abs(val);
                  if (abs >= 1e9) return `${(val / 1e9).toFixed(1)}B`;
                  if (abs >= 1e6) return `${(val / 1e6).toFixed(1)}M`;
                  if (abs >= 1e3) return `${(val / 1e3).toFixed(0)}K`;
                  return val.toLocaleString();
                };

                const formatChangeOz = (val) => {
                  if (!val && val !== 0) return '—';
                  const sign = val > 0 ? '+' : '';
                  return `${sign}${Math.round(val).toLocaleString()} oz`;
                };

                const chartDataPoints = currentVaultData.map(d => d.registered_oz).filter(v => v > 0);

                const ratio = latestVault?.oversubscribed_ratio || 0;
                const ratioWarning = ratio > 3.0 ? { icon: '🔥', label: 'Supply squeeze territory', color: '#F87171' }
                  : ratio > 2.0 ? { icon: '⚠️', label: 'Elevated', color: '#FBBF24' }
                  : null;

                const bullishColor = '#D4A843';
                const bearishColor = colors.muted;
                const getChangeColor = (val) => val < 0 ? bullishColor : val > 0 ? bearishColor : colors.muted;
                const getChangeArrow = (val) => val < 0 ? '▼' : val > 0 ? '▲' : '';

                return (
                  <View style={{ marginBottom: 16 }}>
                      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                        {vaultMetals.map(m => (
                          <TouchableOpacity
                            key={m.key}
                            style={{
                              paddingVertical: 6,
                              paddingHorizontal: 14,
                              borderRadius: 16,
                              backgroundColor: activeMetal === m.key ? `${m.color}20` : 'transparent',
                              borderWidth: 1,
                              borderColor: activeMetal === m.key ? m.color : isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
                            }}
                            onPress={() => {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                              setVaultMetal(m.key);
                            }}
                          >
                            <Text style={{ color: activeMetal === m.key ? m.color : colors.muted, fontSize: scaledFonts.small, fontWeight: '700' }}>{m.label}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      {vaultLoading && !latestVault ? (
                        <View style={{
                          backgroundColor: todayCardBg,
                          borderRadius: 12,
                          borderWidth: 1,
                          borderColor: todayCardBorder,
                          padding: 20,
                        }}>
                          <View style={{ width: '60%', height: 14, backgroundColor: isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)', borderRadius: 4, marginBottom: 12 }} />
                          <View style={{ width: '40%', height: 24, backgroundColor: isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)', borderRadius: 4, marginBottom: 8 }} />
                          <View style={{ width: '80%', height: 10, backgroundColor: isDarkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)', borderRadius: 4 }} />
                        </View>
                      ) : latestVault ? (
                        <View style={{
                          backgroundColor: todayCardBg,
                          borderRadius: 12,
                          borderWidth: 1,
                          borderColor: todayCardBorder,
                          overflow: 'hidden',
                        }}>
                          <View style={{ padding: 16 }}>
                            <View style={{ marginBottom: 14 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 }}>Registered</Text>
                              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
                                <Text style={{ color: colors.text, fontSize: scaledFonts.xlarge, fontWeight: '700' }}>{formatOzCompact(latestVault.registered_oz)} oz</Text>
                                {latestVault.registered_change_oz !== 0 && (
                                  <Text style={{ color: getChangeColor(latestVault.registered_change_oz), fontSize: scaledFonts.small, fontWeight: '600' }}>
                                    {getChangeArrow(latestVault.registered_change_oz)} {formatChangeOz(latestVault.registered_change_oz)}
                                  </Text>
                                )}
                              </View>
                            </View>

                            {effHasGoldAccess ? (
                              <>
                                <View style={{ marginBottom: 14 }}>
                                  <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 }}>Eligible</Text>
                                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
                                    <Text style={{ color: latestVault.eligible_oz ? colors.text : colors.muted, fontSize: scaledFonts.large, fontWeight: '600' }}>{latestVault.eligible_oz ? `${formatOzCompact(latestVault.eligible_oz)} oz` : 'N/A'}</Text>
                                    {latestVault.eligible_oz > 0 && latestVault.eligible_change_oz !== 0 && (
                                      <Text style={{ color: getChangeColor(latestVault.eligible_change_oz), fontSize: scaledFonts.small, fontWeight: '600' }}>
                                        {getChangeArrow(latestVault.eligible_change_oz)} {formatChangeOz(latestVault.eligible_change_oz)}
                                      </Text>
                                    )}
                                  </View>
                                </View>

                                <View style={{ marginBottom: 14 }}>
                                  <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 }}>Combined</Text>
                                  <Text style={{ color: colors.text, fontSize: scaledFonts.large, fontWeight: '600' }}>{formatOzCompact(latestVault.combined_oz)} oz</Text>
                                </View>

                                <View style={{ marginBottom: 4 }}>
                                  <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 }}>Oversubscribed Ratio</Text>
                                  {ratio > 0 ? (
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                      <Text style={{ color: ratio > 2 ? '#FBBF24' : colors.text, fontSize: scaledFonts.xlarge, fontWeight: '700' }}>{ratio.toFixed(1)}x</Text>
                                      {ratioWarning && (
                                        <View style={{
                                          flexDirection: 'row',
                                          alignItems: 'center',
                                          gap: 4,
                                          backgroundColor: `${ratioWarning.color}15`,
                                          borderRadius: 6,
                                          paddingHorizontal: 8,
                                          paddingVertical: 3,
                                        }}>
                                          <Text style={{ fontSize: scaledFonts.small }}>{ratioWarning.icon}</Text>
                                          <Text style={{ color: ratioWarning.color, fontSize: scaledFonts.tiny, fontWeight: '600' }}>{ratioWarning.label}</Text>
                                        </View>
                                      )}
                                    </View>
                                  ) : (
                                    <Text style={{ color: colors.muted, fontSize: scaledFonts.xlarge, fontWeight: '700' }}>N/A</Text>
                                  )}
                                </View>
                              </>
                            ) : (
                              <>
                                <View style={{ marginBottom: 14 }}>
                                  <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 }}>Eligible</Text>
                                  <Text style={{ color: colors.muted, fontSize: scaledFonts.large, fontWeight: '600' }}>{'••••••'} oz</Text>
                                </View>
                                <View style={{ marginBottom: 14 }}>
                                  <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 }}>Combined</Text>
                                  <Text style={{ color: colors.muted, fontSize: scaledFonts.large, fontWeight: '600' }}>{'••••••'} oz</Text>
                                </View>
                                <View style={{ marginBottom: 4 }}>
                                  <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 }}>Oversubscribed Ratio</Text>
                                  <Text style={{ color: colors.muted, fontSize: scaledFonts.xlarge, fontWeight: '700' }}>{'•••'}x</Text>
                                </View>
                              </>
                            )}
                          </View>

                          <View style={{ height: 1, backgroundColor: 'rgba(212,168,67,0.15)', marginHorizontal: 16 }} />

                          {chartDataPoints.length >= 2 ? (
                            effHasGoldAccess ? (
                              <View style={{ paddingVertical: 12, paddingHorizontal: 4 }}>
                                <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8, marginLeft: 12 }}>Registered Inventory (30d)</Text>
                                <ScrubChart
                                  data={currentVaultData.filter(d => d.registered_oz > 0).map(d => ({ date: d.date, value: d.registered_oz }))}
                                  color={currentVaultColor}
                                  width={SCREEN_WIDTH - 56}
                                  height={160}
                                  range="1M"
                                  chartId="vaultWatchToday"
                                  yFormat={(v) => {
                                    if (v >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
                                    if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
                                    if (v >= 1e3) return `${(v / 1e3).toFixed(0)}K`;
                                    return v.toLocaleString();
                                  }}
                                  tooltipFormat={(v) => `${Math.round(v).toLocaleString()} oz`}
                                />
                              </View>
                            ) : (
                              <TouchableOpacity
                                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openGold(); }}
                                style={{ margin: 12, height: 200, borderWidth: 1.5, borderColor: 'rgba(212, 168, 67, 0.3)', borderStyle: 'dashed', borderRadius: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: isDarkMode ? 'rgba(212, 168, 67, 0.03)' : 'rgba(212, 168, 67, 0.05)' }}
                              >
                                <Text style={{ fontSize: scaledFonts.tiny, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8, color: colors.muted, marginBottom: 12 }}>30-day inventory trend</Text>
                                <Text style={{ fontSize: 28, marginBottom: 8 }}>{'🔒'}</Text>
                                <Text style={{ color: colors.gold, fontSize: scaledFonts.small, fontWeight: '600' }}>Available with Gold</Text>
                              </TouchableOpacity>
                            )
                          ) : chartDataPoints.length > 0 ? (
                            <View style={{ paddingVertical: 16, paddingHorizontal: 16 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.small, textAlign: 'center', fontStyle: 'italic' }}>Chart available after 2+ days of data collection</Text>
                            </View>
                          ) : null}

                          <View style={{ paddingHorizontal: 16, paddingBottom: 12, paddingTop: 4 }}>
                            <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, opacity: 0.6 }}>Source: CME Group {'\u00B7'} Updated daily</Text>
                          </View>
                        </View>
                      ) : (
                        <View style={{
                          backgroundColor: todayCardBg,
                          borderRadius: 12,
                          borderWidth: 1,
                          borderColor: todayCardBorder,
                          padding: 24,
                          alignItems: 'center',
                        }}>
                          <Text style={{ color: colors.muted, fontSize: scaledFonts.normal, textAlign: 'center' }}>Vault data updating...</Text>
                          <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginTop: 4, textAlign: 'center' }}>Check back soon for COMEX inventory data</Text>
                        </View>
                      )}

                    {!effHasGoldAccess && (
                      <>
                        <TouchableOpacity
                          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openGold(); }}
                          style={{ marginTop: 10, borderWidth: 1, borderColor: 'rgba(212, 168, 67, 0.3)', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center' }}
                        >
                          <Text style={{ color: colors.gold, fontSize: scaledFonts.small, fontWeight: '600' }}>{unlockLine('vault data', trialForPrompts)}</Text>
                          <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginTop: 2 }}>Plans from $4.99/mo · Cancel anytime</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={handleRestore} style={{ marginTop: 6, alignItems: 'center' }}>
                          <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, textDecorationLine: 'underline' }}>Restore Purchases</Text>
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                );
              })()}
              {/* Troy one-liner — Vault Watch */}
              {(() => {
                const vd = vaultData[vaultMetal] || [];
                const latest = vd.length > 0 ? vd[vd.length - 1] : null;
                if (!latest) return null;
                const regChange = latest.registered_change_oz || 0;
                const metalLabel = vaultMetal === 'gold' ? 'gold' : vaultMetal === 'silver' ? 'silver' : vaultMetal === 'platinum' ? 'platinum' : 'palladium';
                const absChange = Math.abs(regChange);
                let liner;
                if (regChange < 0) {
                  const ctx = absChange > 1e6 ? 'significant drawdown' : absChange > 500000 ? 'drawdowns continue' : absChange > 100000 ? 'steady bleed' : 'minor movement';
                  liner = <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>COMEX {metalLabel} registered down <Text style={{ fontWeight: '700' }}>{Math.round(absChange).toLocaleString()} oz</Text> — {ctx}.</Text>;
                } else if (regChange > 0) {
                  const ctx = absChange > 1e6 ? 'notable restocking' : absChange > 500000 ? 'some restocking' : 'minor addition';
                  liner = <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>COMEX {metalLabel} registered added <Text style={{ fontWeight: '700' }}>{Math.round(absChange).toLocaleString()} oz</Text> — {ctx}.</Text>;
                } else {
                  liner = <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>COMEX {metalLabel} inventories holding steady.</Text>;
                }
                return (
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 10 }}>
                    <Image source={TROY_AVATAR} style={{ width: 14, height: 14, borderRadius: 7 }} />
                    {liner}
                  </View>
                );
              })()}
              </View>

              {/* ===== STACK SIGNAL TEASER, when no fresh Signal rides the brief card ===== */}
              {!todaySignal && (
              <TouchableOpacity
                onPress={openSignalTab}
                activeOpacity={0.7}
                style={{
                  backgroundColor: todayCardBg,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: todayCardBorder,
                  padding: 16,
                  marginBottom: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: 'rgba(212,168,67,0.12)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <StackSignalIcon size={24} color={colors.gold} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontSize: scaledFonts.medium, fontWeight: '600' }}>The Stack Signal</Text>
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginTop: 2 }}>
                    {'Daily market synthesis & curated articles'}
                  </Text>
                </View>
                <Text style={{ color: colors.gold, fontSize: 18 }}>{'\u203A'}</Text>
              </TouchableOpacity>
              )}

              {/* ===== FOOTER ===== */}
              <View style={{ alignItems: 'center', paddingVertical: 24, marginBottom: 20 }}>
                <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, opacity: 0.6 }}>Powered by TroyStack</Text>
              </View>

            </View>
          );
        })()}



        {/* PORTFOLIO TAB */}
        {currentScreen === 'MyStack' && (() => {
          // Compile all items with metal tag
          const allItemsRaw = [
            ...silverItems.map(i => ({ ...i, metal: 'silver' })),
            ...goldItems.map(i => ({ ...i, metal: 'gold' })),
            ...platinumItems.map(i => ({ ...i, metal: 'platinum' })),
            ...palladiumItems.map(i => ({ ...i, metal: 'palladium' })),
          ];

          // Metal pill filter
          const metalFiltered = metalTab === 'both' ? allItemsRaw : allItemsRaw.filter(i => i.metal === metalTab);

          // Search filter
          const searchFiltered = stackSearchQuery.trim()
            ? metalFiltered.filter(item =>
                (item.productName && item.productName.toLowerCase().includes(stackSearchQuery.toLowerCase().trim())) ||
                (item.source && item.source.toLowerCase().includes(stackSearchQuery.toLowerCase().trim()))
              )
            : metalFiltered;

          // Sort
          const spotMapLocal = { silver: silverSpot, gold: goldSpot, platinum: platinumSpot, palladium: palladiumSpot };
          const sorted = [...searchFiltered].sort((a, b) => {
            switch (sortBy) {
              case 'date-newest':
                if (!a.datePurchased) return 1;
                if (!b.datePurchased) return -1;
                return new Date(b.datePurchased) - new Date(a.datePurchased);
              case 'date-oldest':
                if (!a.datePurchased) return 1;
                if (!b.datePurchased) return -1;
                return new Date(a.datePurchased) - new Date(b.datePurchased);
              case 'value-high':
                return (b.ozt * b.quantity * (spotMapLocal[b.metal] || 0)) - (a.ozt * a.quantity * (spotMapLocal[a.metal] || 0));
              case 'value-low':
                return (a.ozt * a.quantity * (spotMapLocal[a.metal] || 0)) - (b.ozt * b.quantity * (spotMapLocal[b.metal] || 0));
              case 'name':
                return (a.productName || '').localeCompare(b.productName || '');
              default:
                return 0;
            }
          });

          // Infer item type from product name
          const inferType = (name) => {
            if (!name) return 'Other';
            const n = name.toLowerCase();
            if (n.includes('bar') || n.includes('kilo')) return 'Bar';
            if (n.includes('round')) return 'Round';
            if (n.includes('constitutional') || n.includes('junk') || n.includes('90%') || n.includes('40%')) return 'Constitutional';
            if (n.includes('proof')) return 'Proof';
            if (n.includes('coin') || n.includes('eagle') || n.includes('maple') || n.includes('krugerrand') || n.includes('buffalo') || n.includes('philharmonic') || n.includes('britannia') || n.includes('panda') || n.includes('kangaroo') || n.includes('libertad') || n.includes('sovereign')) return 'Coin';
            return 'Other';
          };

          const metalLabels = { silver: 'Silver', gold: 'Gold', platinum: 'Platinum', palladium: 'Palladium' };
          const metalDots = { silver: '#C0C0C0', gold: '#D4A843', platinum: '#7BB3D4', palladium: '#6BBF8A' };

          // Group items into sections
          let sections = [];
          if (stackGroupBy === 'metal') {
            const groups = {};
            sorted.forEach(item => {
              const key = item.metal;
              if (!groups[key]) groups[key] = [];
              groups[key].push(item);
            });
            ['gold', 'silver', 'platinum', 'palladium'].forEach(m => {
              if (groups[m]) sections.push({ key: m, label: metalLabels[m], color: metalDots[m], items: groups[m] });
            });
          } else if (stackGroupBy === 'type') {
            const groups = {};
            sorted.forEach(item => {
              const key = inferType(item.productName);
              if (!groups[key]) groups[key] = [];
              groups[key].push(item);
            });
            ['Coin', 'Bar', 'Round', 'Constitutional', 'Proof', 'Other'].forEach(t => {
              if (groups[t]) sections.push({ key: t, label: t, color: colors.gold, items: groups[t] });
            });
          } else if (stackGroupBy === 'dealer') {
            const groups = {};
            sorted.forEach(item => {
              const key = item.source || 'Unknown';
              if (!groups[key]) groups[key] = [];
              groups[key].push(item);
            });
            Object.keys(groups).sort().forEach(d => {
              sections.push({ key: d, label: d, color: colors.gold, items: groups[d] });
            });
          }

          // Key metrics
          const totalItems = silverItems.length + goldItems.length + platinumItems.length + palladiumItems.length;
          const totalPieces = allItemsRaw.reduce((sum, i) => sum + (i.quantity || 1), 0);
          const primaryMetal = totalSilverOzt >= totalGoldOzt && totalSilverOzt >= totalPlatinumOzt && totalSilverOzt >= totalPalladiumOzt ? 'silver'
            : totalGoldOzt >= totalPlatinumOzt && totalGoldOzt >= totalPalladiumOzt ? 'gold'
            : totalPlatinumOzt >= totalPalladiumOzt ? 'platinum' : 'palladium';
          const primaryDCA = { silver: avgSilverCostPerOz, gold: avgGoldCostPerOz, platinum: avgPlatinumCostPerOz, palladium: avgPalladiumCostPerOz }[primaryMetal];

          // Avg premium/oz for primary metal
          const primaryItems = { silver: silverItems, gold: goldItems, platinum: platinumItems, palladium: palladiumItems }[primaryMetal];
          const itemsWithSpot = primaryItems.filter(i => i.spotPrice > 0);
          const avgPremPerOz = itemsWithSpot.length > 0
            ? itemsWithSpot.reduce((sum, i) => sum + ((i.unitPrice - i.spotPrice) * i.quantity), 0) / itemsWithSpot.reduce((sum, i) => sum + i.quantity, 0)
            : null;

          const isGainTotal = totalGainLoss >= 0;

          // Toggle section collapse
          const toggleSection = (key) => {
            setCollapsedSections(prev => {
              const next = new Set(prev);
              if (next.has(key)) next.delete(key);
              else next.add(key);
              return next;
            });
          };

          // Render a holding card
          const renderHoldingCard = (item, index) => {
            const itemSpot = spotMapLocal[item.metal] || 0;
            const meltValue = item.ozt * item.quantity * itemSpot;
            const costBasis = getItemCostBasis(item);
            const gainLoss = meltValue - costBasis;
            const gainLossPct = costBasis > 0 ? (gainLoss / costBasis) * 100 : 0;
            const isGain = gainLoss >= 0;
            const costPerOz = (item.ozt * item.quantity) > 0 ? costBasis / (item.ozt * item.quantity) : 0;
            const itemType = inferType(item.productName);
            const dotColor = metalDots[item.metal] || '#888';

            return (
              <TouchableOpacity
                key={item.supabase_id || `${item.metal}-${item.id}-${index}`}
                style={{
                  backgroundColor: '#141414',
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 8,
                  borderWidth: 1,
                  borderColor: '#222',
                  borderLeftWidth: 3,
                  borderLeftColor: dotColor,
                }}
                onPress={() => viewItemDetail(item, item.metal)}
                activeOpacity={0.7}
              >
                {/* Top line: metadata badges */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dotColor }} />
                    <Text style={{ color: '#888', fontSize: scaledFonts.tiny }}>{metalLabels[item.metal]}</Text>
                  </View>
                  {itemType !== 'Other' && (
                    <>
                      <Text style={{ color: '#555', fontSize: scaledFonts.tiny }}>·</Text>
                      <Text style={{ color: '#888', fontSize: scaledFonts.tiny }}>{itemType}</Text>
                    </>
                  )}
                  {item.source ? (
                    <>
                      <Text style={{ color: '#555', fontSize: scaledFonts.tiny }}>·</Text>
                      <Text style={{ color: '#888', fontSize: scaledFonts.tiny }} numberOfLines={1}>{item.source}</Text>
                    </>
                  ) : null}
                  {item.datePurchased ? (
                    <>
                      <Text style={{ color: '#555', fontSize: scaledFonts.tiny }}>·</Text>
                      <Text style={{ color: '#888', fontSize: scaledFonts.tiny }}>{formatDateDisplay(item.datePurchased)}</Text>
                    </>
                  ) : null}
                </View>

                {/* Product name */}
                <Text style={{ color: '#fff', fontSize: scaledFonts.normal, fontWeight: '600', marginBottom: 10 }} numberOfLines={1}>{item.productName}</Text>

                {/* Main stats: two columns */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <View>
                    <Text style={{ color: '#fff', fontSize: scaledFonts.normal, fontWeight: '600' }}>{formatOunces(item.ozt * item.quantity)} oz</Text>
                    {item.quantity > 1 && (
                      <Text style={{ color: '#888', fontSize: scaledFonts.tiny, marginTop: 2 }}>Qty: {item.quantity}</Text>
                    )}
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: '#fff', fontSize: scaledFonts.normal, fontWeight: '700' }}>${formatSmartCurrency(meltValue)}</Text>
                    <Text style={{ color: isGain ? colors.success : colors.error, fontSize: scaledFonts.small, fontWeight: '600', marginTop: 2 }}>
                      {isGain ? '+' : ''}{formatCurrency(gainLoss)} ({isGain ? '+' : ''}{gainLossPct.toFixed(1)}%)
                    </Text>
                  </View>
                </View>

                {/* Bottom line: cost basis detail */}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)', paddingTop: 8 }}>
                  <Text style={{ color: '#666', fontSize: scaledFonts.tiny }}>Cost: ${formatCurrency(costPerOz)}/oz</Text>
                  {item.spotPrice > 0 && (
                    <>
                      <Text style={{ color: '#444', fontSize: scaledFonts.tiny }}>·</Text>
                      <Text style={{ color: '#666', fontSize: scaledFonts.tiny }}>Spot: ${formatCurrency(item.spotPrice)}</Text>
                      <Text style={{ color: '#444', fontSize: scaledFonts.tiny }}>·</Text>
                      <Text style={{ color: '#666', fontSize: scaledFonts.tiny }}>Prem: ${formatCurrency(item.unitPrice - item.spotPrice)}</Text>
                    </>
                  )}
                </View>
              </TouchableOpacity>
            );
          };

          return (
            <>
              {/* ===== SECTION 1: STACK SUMMARY HEADER ===== */}
              <View onLayout={(e) => { sectionOffsets.current['portfolioSummary'] = e.nativeEvent.layout.y; }} style={{ backgroundColor: '#141414', borderRadius: 16, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: '#222' }}>
                {/* Row 1: Total Value + P&L */}
                <Text style={{ color: colors.gold, fontSize: 11, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8 }}>YOUR STACK</Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{ color: '#fff', fontSize: Math.round(32 * fontScale), fontWeight: '700' }}
                      numberOfLines={1}
                      adjustsFontSizeToFit={true}
                    >
                      ${formatSmartCurrency(demoData ? demoData.totalMeltValue : totalMeltValue)}
                    </Text>
                    <Text style={{ color: '#888', fontSize: scaledFonts.tiny, marginTop: 2 }}>Total Value</Text>
                  </View>
                  {totalCostBasis > 0 && (
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ color: isGainTotal ? colors.success : colors.error, fontSize: scaledFonts.medium, fontWeight: '700' }}>
                        {isGainTotal ? '+' : ''}{formatCurrency(totalGainLoss)}
                      </Text>
                      <Text style={{ color: isGainTotal ? colors.success : colors.error, fontSize: scaledFonts.small }}>
                        ({isGainTotal ? '+' : ''}{totalGainLossPct.toFixed(1)}%)
                      </Text>
                      <Text style={{ color: '#888', fontSize: scaledFonts.tiny, marginTop: 2 }}>Total Gain</Text>
                    </View>
                  )}
                </View>

                {/* Row 2: Metal Breakdown Pills */}
                {totalItems > 0 && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {[
                        { key: 'gold', sym: 'Au', ozt: totalGoldOzt, color: '#D4A843' },
                        { key: 'silver', sym: 'Ag', ozt: totalSilverOzt, color: '#C0C0C0' },
                        { key: 'platinum', sym: 'Pt', ozt: totalPlatinumOzt, color: '#7BB3D4' },
                        { key: 'palladium', sym: 'Pd', ozt: totalPalladiumOzt, color: '#6BBF8A' },
                      ].filter(m => m.ozt > 0).map(m => (
                        <TouchableOpacity
                          key={m.key}
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            setMetalTab(metalTab === m.key ? 'both' : m.key);
                          }}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            backgroundColor: metalTab === m.key ? `${m.color}20` : 'rgba(255,255,255,0.05)',
                            borderRadius: 20,
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            borderWidth: 1,
                            borderColor: metalTab === m.key ? `${m.color}40` : 'rgba(255,255,255,0.08)',
                            gap: 6,
                          }}
                        >
                          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: m.color }} />
                          <Text style={{ color: metalTab === m.key ? m.color : '#ccc', fontSize: scaledFonts.small, fontWeight: '600' }}>
                            {m.sym}: {formatOunces(m.ozt, m.key === 'silver' ? 2 : 3)} oz
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                )}

                {/* Row 3: Key Metrics */}
                {totalItems > 0 && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <View style={{ backgroundColor: '#1A1A1A', borderRadius: 12, padding: 12, minWidth: 100, borderWidth: 1, borderColor: '#333' }}>
                        <Text style={{ color: '#888', fontSize: scaledFonts.tiny, marginBottom: 4 }}>DCA/oz</Text>
                        <Text style={{ color: colors.gold, fontSize: scaledFonts.normal, fontWeight: '700' }}>${formatCurrency(primaryDCA)}</Text>
                        <Text style={{ color: '#666', fontSize: 10 }}>{metalLabels[primaryMetal]}</Text>
                      </View>
                      <View style={{ backgroundColor: '#1A1A1A', borderRadius: 12, padding: 12, minWidth: 100, borderWidth: 1, borderColor: '#333' }}>
                        <Text style={{ color: '#888', fontSize: scaledFonts.tiny, marginBottom: 4 }}>Avg Prem</Text>
                        <Text style={{ color: colors.gold, fontSize: scaledFonts.normal, fontWeight: '700' }}>
                          {avgPremPerOz !== null ? `$${formatCurrency(avgPremPerOz)}/oz` : '\u2014'}
                        </Text>
                        <Text style={{ color: '#666', fontSize: 10 }}>{metalLabels[primaryMetal]}</Text>
                      </View>
                      <View style={{ backgroundColor: '#1A1A1A', borderRadius: 12, padding: 12, minWidth: 100, borderWidth: 1, borderColor: '#333' }}>
                        <Text style={{ color: '#888', fontSize: scaledFonts.tiny, marginBottom: 4 }}>Total Pcs</Text>
                        <Text style={{ color: '#fff', fontSize: scaledFonts.normal, fontWeight: '700' }}>{totalPieces.toLocaleString()}</Text>
                      </View>
                      <View style={{ backgroundColor: '#1A1A1A', borderRadius: 12, padding: 12, minWidth: 100, borderWidth: 1, borderColor: '#333' }}>
                        <Text style={{ color: '#888', fontSize: scaledFonts.tiny, marginBottom: 4 }}>Holdings</Text>
                        <Text style={{ color: '#fff', fontSize: scaledFonts.normal, fontWeight: '700' }}>{totalItems}</Text>
                      </View>
                    </View>
                  </ScrollView>
                )}

                {/* Troy one-liner — Stack summary */}
                {totalCostBasis > 0 && (() => {
                  const pct = totalGainLossPct;
                  const absPct = Math.abs(pct).toFixed(1);
                  // Find largest holding by oz
                  const metals = [
                    { label: 'gold', ozt: totalGoldOzt },
                    { label: 'silver', ozt: totalSilverOzt },
                    { label: 'platinum', ozt: totalPlatinumOzt },
                    { label: 'palladium', ozt: totalPalladiumOzt },
                  ].filter(m => m.ozt > 0).sort((a, b) => b.ozt - a.ozt);
                  const largest = metals[0];
                  const suffix = largest && metals.length > 1
                    ? <Text> {largest.label.charAt(0).toUpperCase() + largest.label.slice(1)} doing the heavy lifting at <Text style={{ fontWeight: '700' }}>{formatOunces(largest.ozt, largest.label === 'silver' ? 0 : 2)} oz</Text>.</Text>
                    : '.';
                  let msg;
                  if (pct > 50) {
                    msg = <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>Your stack is up <Text style={{ fontWeight: '700' }}>{absPct}%</Text> all-time — patience pays in metal.{suffix}</Text>;
                  } else if (pct > 20) {
                    msg = <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>Up <Text style={{ fontWeight: '700' }}>{absPct}%</Text> since you started stacking — the thesis is working.{suffix}</Text>;
                  } else if (pct > 0) {
                    msg = <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>Stack is green at <Text style={{ fontWeight: '700' }}>+{absPct}%</Text> — every oz is doing its job.{suffix}</Text>;
                  } else {
                    msg = <Text style={{ color: colors.muted, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5, fontStyle: 'italic', flex: 1 }}>Down <Text style={{ fontWeight: '700' }}>{absPct}%</Text> on paper — stackers buy time, not ticks.</Text>;
                  }
                  return (
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 12 }}>
                      <Image source={TROY_AVATAR} style={{ width: 14, height: 14, borderRadius: 7 }} />
                      {msg}
                    </View>
                  );
                })()}
              </View>

              {/* ===== DEALER PRICE COMPARISON BUTTON ===== */}
              {/* Open to every user. The dealer links carry affiliate tracking, and the
                  sidebar entry was never gated, so the paywall here only blocked clicks. */}
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setCurrentScreen('CompareDealers');
                }}
                style={{
                  flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                  backgroundColor: colors.cardBg, borderRadius: 14, padding: 14,
                  borderWidth: 1, borderColor: colors.border, marginBottom: 14,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(212,168,67,0.15)', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                      <Path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" stroke={colors.gold} strokeWidth={1.5} strokeLinecap="round" />
                      <Path d="M9 5a2 2 0 012-2h2a2 2 0 012 2v0a2 2 0 01-2 2h-2a2 2 0 01-2-2v0z" stroke={colors.gold} strokeWidth={1.5} />
                      <Path d="M9 12h6M9 16h4" stroke={colors.gold} strokeWidth={1.5} strokeLinecap="round" />
                    </Svg>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontSize: scaledFonts.normal, fontWeight: '600' }}>Compare Dealer Prices</Text>
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginTop: 2 }}>Find the lowest premiums on popular products</Text>
                  </View>
                </View>
                <Text style={{ color: colors.muted, fontSize: 18, marginLeft: 8 }}>{'\u203A'}</Text>
              </TouchableOpacity>

              {/* ===== SECTION 2: SORT/FILTER/GROUP BAR ===== */}
              <View onLayout={(e) => { sectionOffsets.current['holdings'] = e.nativeEvent.layout.y; }} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 8 }}>
                {stackSearchVisible ? (
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 10, paddingHorizontal: 12, height: 36 }}>
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" style={{ marginRight: 8 }}>
                      <Circle cx="11" cy="11" r="7" stroke="#888" strokeWidth="2" />
                      <Line x1="16.5" y1="16.5" x2="21" y2="21" stroke="#888" strokeWidth="2" strokeLinecap="round" />
                    </Svg>
                    <TextInput
                      style={{ flex: 1, color: '#fff', fontSize: scaledFonts.small, padding: 0 }}
                      placeholder="Search holdings..."
                      placeholderTextColor="#666"
                      value={stackSearchQuery}
                      onChangeText={setStackSearchQuery}
                      autoFocus
                      returnKeyType="done"
                      onSubmitEditing={() => Keyboard.dismiss()}
                    />
                    <TouchableOpacity onPress={() => { setStackSearchQuery(''); setStackSearchVisible(false); }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                      <Text style={{ color: '#888', fontSize: 16, fontWeight: '600' }}>x</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <>
                    <TouchableOpacity
                      onPress={() => setStackSearchVisible(true)}
                      style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                        <Circle cx="11" cy="11" r="7" stroke={colors.muted} strokeWidth="2" />
                        <Line x1="16.5" y1="16.5" x2="21" y2="21" stroke={colors.muted} strokeWidth="2" strokeLinecap="round" />
                      </Svg>
                    </TouchableOpacity>
                    <View style={{
                      flex: 1,
                      flexDirection: 'row',
                      backgroundColor: 'rgba(255,255,255,0.08)',
                      borderRadius: 10,
                      padding: 3,
                    }}>
                      {[
                        { key: 'all', label: 'All' },
                        { key: 'metal', label: 'Metal' },
                        { key: 'type', label: 'Type' },
                        { key: 'dealer', label: 'Dealer' },
                      ].map(g => (
                        <TouchableOpacity
                          key={g.key}
                          style={{
                            flex: 1,
                            paddingVertical: 7,
                            borderRadius: 8,
                            alignItems: 'center',
                            backgroundColor: stackGroupBy === g.key ? 'rgba(251,191,36,0.2)' : 'transparent',
                          }}
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            setStackGroupBy(g.key);
                            setCollapsedSections(new Set());
                          }}
                        >
                          <Text style={{ color: stackGroupBy === g.key ? colors.gold : colors.muted, fontWeight: '600', fontSize: scaledFonts.small }}>{g.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <TouchableOpacity
                      style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' }}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setShowSortMenu(true);
                      }}
                    >
                      <SortIcon size={20} color={colors.muted} />
                    </TouchableOpacity>
                  </>
                )}
              </View>

              {/* Add Purchase + Import CSV */}
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
                <TouchableOpacity style={[styles.button, { flex: 1, backgroundColor: colors.gold }]} onPress={handleAddPurchase}>
                  <Text style={{ color: '#000', fontWeight: '600', fontSize: scaledFonts.normal }}>+ Add Purchase</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.buttonOutline, { flex: 1, borderColor: colors.gold, borderWidth: 1.5 }]} onPress={importSpreadsheet}>
                  <Text style={{ color: colors.gold, fontWeight: '600', fontSize: scaledFonts.normal }}>Import CSV</Text>
                </TouchableOpacity>
              </View>

              {/* ===== SECTION 3: HOLDINGS LIST ===== */}
              {stackGroupBy === 'all' ? (
                <>
                  {sorted.length > 0 ? sorted.map((item, index) => renderHoldingCard(item, index)) : (
                    <View style={styles.emptyState}>
                      <Text style={{ fontSize: 32, marginBottom: 16, color: colors.muted }}>{'\u2014'}</Text>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>
                        {stackSearchQuery.trim() ? 'No matching holdings' : 'No holdings yet'}
                      </Text>
                      {!stackSearchQuery.trim() && (
                        <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginTop: 8 }}>Tap "+ Add Purchase" to get started</Text>
                      )}
                    </View>
                  )}
                </>
              ) : (
                <>
                  {sections.length > 0 ? sections.map(section => {
                    const sectionOzt = section.items.reduce((sum, i) => sum + (i.ozt * i.quantity), 0);
                    const sectionValue = section.items.reduce((sum, i) => sum + (i.ozt * i.quantity * (spotMapLocal[i.metal] || 0)), 0);
                    const isCollapsed = collapsedSections.has(section.key);

                    return (
                      <View key={section.key} style={{ marginBottom: 12 }}>
                        <TouchableOpacity
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            toggleSection(section.key);
                          }}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            paddingVertical: 10,
                            paddingHorizontal: 4,
                            marginBottom: isCollapsed ? 0 : 8,
                          }}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                            <Text style={{ color: section.color, fontWeight: '700', fontSize: scaledFonts.small, textTransform: 'uppercase', letterSpacing: 1 }}>
                              {section.label}
                            </Text>
                            <Text style={{ color: '#888', fontSize: scaledFonts.tiny }}>
                              {section.items.length} {section.items.length === 1 ? 'item' : 'items'}
                            </Text>
                            <Text style={{ color: '#666', fontSize: scaledFonts.tiny }}>
                              {formatOunces(sectionOzt)} oz
                            </Text>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <Text style={{ color: '#fff', fontSize: scaledFonts.small, fontWeight: '600' }}>
                              ${formatSmartCurrency(sectionValue)}
                            </Text>
                            <Text style={{ color: '#888', fontSize: 12 }}>{isCollapsed ? '\u25B6' : '\u25BC'}</Text>
                          </View>
                        </TouchableOpacity>

                        {!isCollapsed && section.items.map((item, index) => renderHoldingCard(item, index))}
                      </View>
                    );
                  }) : (
                    <View style={styles.emptyState}>
                      <Text style={{ fontSize: 32, marginBottom: 16, color: colors.muted }}>{'\u2014'}</Text>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>
                        {stackSearchQuery.trim() ? 'No matching holdings' : 'No holdings yet'}
                      </Text>
                    </View>
                  )}
                </>
              )}
            </>
          );
        })()}

        {/* ANALYTICS TAB */}
        {currentScreen === 'Analytics' && (() => {
          const effPortfolioIntel = demoData ? demoData.portfolioIntel : portfolioIntel;
          const effAnalyticsSnapshots = demoData ? demoData.analyticsSnapshots : analyticsSnapshots;
          const effHasGoldAccess = demoData ? true : hasGoldAccess;
          const effHasPaidAccess = demoData ? true : hasPaidAccess;
          const effAnalyticsLoading = demoData ? false : analyticsLoading;
          const effPortfolioIntelLoading = demoData ? false : portfolioIntelLoading;
          const effGoldSpotA = demoData ? demoData.goldSpot : goldSpot;
          const effSilverSpotA = demoData ? demoData.silverSpot : silverSpot;
          const effPlatinumSpotA = demoData ? demoData.platinumSpot : platinumSpot;
          const effPalladiumSpotA = demoData ? demoData.palladiumSpot : palladiumSpot;
          const effTotalMeltValueA = demoData ? demoData.totalMeltValue : totalMeltValue;
          return (
          <>
            {/* Inline upgrade bar for non-Gold */}
            {!effHasGoldAccess && (
              <>
                <TouchableOpacity
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openGoldScreen(trialForPrompts?.cycle); }}
                  style={{ marginHorizontal: 2, marginBottom: 8, borderWidth: 1, borderColor: 'rgba(212, 168, 67, 0.3)', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center', backgroundColor: 'rgba(212, 168, 67, 0.05)' }}
                >
                  <Text style={{ color: colors.gold, fontSize: scaledFonts.small, fontWeight: '600' }}>{unlockLine('advanced analytics', trialForPrompts)}</Text>
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginTop: 2 }}>Plans from $4.99/mo · Cancel anytime</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleRestore} style={{ marginTop: 6, alignItems: 'center', marginBottom: 4 }}>
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, textDecorationLine: 'underline' }}>Restore Purchases</Text>
                </TouchableOpacity>
              </>
            )}

            {/* Stack Intelligence */}
            <View onLayout={(e) => { sectionOffsets.current['portfolioIntelligence'] = e.nativeEvent.layout.y; }}>
              {effHasGoldAccess ? (
                <View style={{
                  backgroundColor: colors.cardBg,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderLeftWidth: 3,
                  borderLeftColor: '#D4A843',
                  padding: 16,
                  marginBottom: 12,
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                    <Image source={TROY_AVATAR} style={{ width: 20, height: 20, borderRadius: 10 }} />
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.small, fontWeight: '600' }}>Stack Intelligence</Text>
                  </View>
                  {effPortfolioIntelLoading ? (
                    <ActivityIndicator size="small" color="#D4A843" style={{ paddingVertical: 8 }} />
                  ) : effPortfolioIntel && effPortfolioIntel.text ? (
                    <>
                      <Text style={{ color: colors.text, fontSize: scaledFonts.normal, lineHeight: scaledFonts.normal * 1.5 }} numberOfLines={portfolioIntelExpanded ? undefined : 2}>{effPortfolioIntel.text}</Text>
                      <TouchableOpacity onPress={() => setPortfolioIntelExpanded(!portfolioIntelExpanded)} style={{ marginTop: 4, paddingVertical: 12 }}>
                        <Text style={{ color: '#D4A843', fontSize: scaledFonts.medium, fontWeight: '700' }}>{portfolioIntelExpanded ? 'See less' : 'See more'}</Text>
                      </TouchableOpacity>
                      {portfolioIntelExpanded && <Text style={{ color: '#666', fontSize: scaledFonts.tiny, fontStyle: 'italic' }}>Troy is AI-powered. Not financial advice.</Text>}
                    </>
                  ) : (
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.small, fontStyle: 'italic' }}>
                      Stack intelligence will be available after 6:30 AM EST.
                    </Text>
                  )}
                </View>
              ) : effPortfolioIntel && effPortfolioIntel.text ? (
                <View style={{
                  backgroundColor: colors.cardBg,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderLeftWidth: 3,
                  borderLeftColor: '#D4A843',
                  padding: 16,
                  marginBottom: 12,
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                    <Image source={TROY_AVATAR} style={{ width: 20, height: 20, borderRadius: 10 }} />
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.small, fontWeight: '600' }}>Stack Intelligence</Text>
                  </View>
                  <View style={{ maxHeight: 60, overflow: 'hidden' }}>
                    <Text style={{ color: colors.text, fontSize: scaledFonts.normal, lineHeight: scaledFonts.normal * 1.5 }}>{effPortfolioIntel.text}</Text>
                  </View>
                  <View style={{ height: 40, marginTop: -40 }}>
                    <View style={{ flex: 1, backgroundColor: colors.cardBg, opacity: 0 }} />
                    <View style={{ flex: 1, backgroundColor: colors.cardBg, opacity: 0.4 }} />
                    <View style={{ flex: 1, backgroundColor: colors.cardBg, opacity: 0.7 }} />
                    <View style={{ flex: 1, backgroundColor: colors.cardBg, opacity: 0.95 }} />
                  </View>
                  <TouchableOpacity onPress={() => openGold()} style={{ marginTop: 4 }}>
                    <Text style={{ color: '#D4A843', fontSize: scaledFonts.small, fontWeight: '600' }}>Unlock full portfolio intelligence with Gold →</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={{
                    backgroundColor: colors.cardBg,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderLeftWidth: 3,
                    borderLeftColor: '#D4A843',
                    padding: 16,
                    marginBottom: 12,
                  }}
                  onPress={() => openGold()}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <Image source={TROY_AVATAR} style={{ width: 20, height: 20, borderRadius: 10 }} />
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.small, fontWeight: '600' }}>Stack Intelligence</Text>
                  </View>
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.small }}>
                    Get Troy's portfolio intelligence with Gold
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, backgroundColor: 'rgba(251,191,36,0.15)', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 }}>
                    <Text style={{ color: colors.gold, fontSize: scaledFonts.tiny, fontWeight: '600' }}>UPGRADE</Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>

            {/* Analytics Content */}
            <View>
              <>
                {/* Portfolio Value Chart */}
                <View onLayout={(e) => { sectionOffsets.current['portfolioValueChart'] = e.nativeEvent.layout.y; }} style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <Text style={[styles.cardTitle, { color: colors.text, fontSize: scaledFonts.medium }]}>Stack Value</Text>
                    {effAnalyticsSnapshots.length > 1 && (() => {
                      const first = effAnalyticsSnapshots[0].total_value || 0;
                      const last = effAnalyticsSnapshots[effAnalyticsSnapshots.length - 1].total_value || 0;
                      const pct = first > 0 ? ((last - first) / first * 100) : 0;
                      return (
                        <Text style={{ color: pct >= 0 ? '#4CAF50' : '#F44336', fontSize: scaledFonts.small, fontWeight: '600' }}>
                          {pct >= 0 ? '+' : ''}{pct.toFixed(1)}%
                        </Text>
                      );
                    })()}
                  </View>

                  {/* Time Range Pills */}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                    {['1M', '3M', '6M', '1Y', '5Y', 'ALL'].map((range) => (
                      <TouchableOpacity
                        key={range}
                        style={{
                          paddingHorizontal: 14,
                          paddingVertical: 6,
                          borderRadius: 8,
                          backgroundColor: analyticsRange === range ? colors.gold : (isDarkMode ? '#27272a' : '#f4f4f5'),
                        }}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setAnalyticsRange(range);
                        }}
                      >
                        <Text style={{
                          color: analyticsRange === range ? '#000' : colors.text,
                          fontWeight: analyticsRange === range ? '600' : '400',
                          fontSize: scaledFonts.small,
                        }}>
                          {range === 'ALL' ? 'All' : range}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {effAnalyticsLoading ? (
                    <View style={{ alignItems: 'center', paddingVertical: 30 }}>
                      <ActivityIndicator size="small" color={colors.gold} />
                    </View>
                  ) : effAnalyticsSnapshots.length > 1 ? (
                    <View style={{ marginTop: 4 }}>
                      <ScrubChart
                        data={effAnalyticsSnapshots.map(s => ({ date: s.date, value: s.total_value || 0 }))}
                        color="#D4A843"
                        fillColor="rgba(212, 168, 67, 0.15)"
                        width={SCREEN_WIDTH - 80}
                        height={190}
                        range={analyticsRange}
                        decimalPlaces={0}
                        chartId="portfolio"
                      />
                    </View>
                  ) : (
                    <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                      <Text style={{ color: colors.muted, textAlign: 'center', fontSize: scaledFonts.normal }}>
                        {silverItems.length === 0 && goldItems.length === 0
                          ? 'Add some holdings to see your stack analytics!'
                          : 'Pull down to refresh'}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Spot Price History — 4 Individual Metal Charts */}
                <View onLayout={(e) => { sectionOffsets.current['spotPriceHistory'] = e.nativeEvent.layout.y; }} style={{ marginBottom: 10, marginLeft: 4 }}>
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, fontWeight: '600', letterSpacing: 1.2, textTransform: 'uppercase' }}>Historical Spot Prices</Text>
                </View>
                {/* History only loads with Gold, so a free account gets the Gold prompt in place of four empty charts */}
                {!effHasGoldAccess ? (() => {
                  const prompt = priceHistoryPrompt(trialForPrompts);
                  return (
                    <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                      <Text style={{ color: colors.text, fontSize: scaledFonts.normal, lineHeight: Math.round(scaledFonts.normal * 1.45), marginBottom: 12 }}>{prompt.line}</Text>
                      <TouchableOpacity
                        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openGoldScreen(trialForPrompts?.cycle); }}
                        style={{ borderWidth: 1, borderColor: 'rgba(212, 168, 67, 0.3)', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center', backgroundColor: 'rgba(212, 168, 67, 0.05)' }}
                      >
                        <Text style={{ color: colors.gold, fontSize: scaledFonts.small, fontWeight: '600' }}>{prompt.action}</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })() : [
                  { key: 'gold', label: 'Gold', spot: effGoldSpotA, color: '#D4A843', fillColor: 'rgba(212, 168, 67, 0.15)' },
                  { key: 'silver', label: 'Silver', spot: effSilverSpotA, color: '#C0C0C0', fillColor: 'rgba(192, 192, 192, 0.15)' },
                  { key: 'platinum', label: 'Platinum', spot: effPlatinumSpotA, color: '#4A90D9', fillColor: 'rgba(74, 144, 217, 0.15)' },
                  { key: 'palladium', label: 'Palladium', spot: effPalladiumSpotA, color: '#6BBF8A', fillColor: 'rgba(107, 191, 138, 0.15)' },
                ].map(metal => {
                  const mState = spotHistoryMetal[metal.key];
                  const mData = mState.data;
                  const mRange = mState.range;
                  const pctChange = mData && mData.length > 1 ? ((mData[mData.length - 1].value - mData[0].value) / mData[0].value * 100) : 0;

                  return (
                    <View key={metal.key} style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                      {/* Header: metal name + price + % change */}
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: metal.color }} />
                          <Text style={{ color: colors.text, fontSize: scaledFonts.medium, fontWeight: '700' }}>{metal.label}</Text>
                          <Text style={{ color: colors.text, fontSize: scaledFonts.normal, fontWeight: '600' }}>${formatCurrency(metal.spot)}</Text>
                        </View>
                        {mData && mData.length > 1 && (
                          <Text style={{ color: pctChange >= 0 ? '#4CAF50' : '#F44336', fontSize: scaledFonts.small, fontWeight: '600' }}>
                            {pctChange >= 0 ? '+' : ''}{pctChange.toFixed(1)}%
                          </Text>
                        )}
                      </View>

                      {/* Time Range Pills */}
                      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 12 }}>
                        {['1M', '3M', '6M', '1Y', '5Y', 'ALL'].map(r => (
                          <TouchableOpacity
                            key={r}
                            style={{
                              paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6,
                              backgroundColor: mRange === r ? metal.color : (isDarkMode ? '#27272a' : '#f4f4f5'),
                            }}
                            onPress={() => {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                              setMetalRange(metal.key, r);
                            }}
                          >
                            <Text style={{ color: mRange === r ? '#000' : colors.text, fontWeight: mRange === r ? '600' : '400', fontSize: scaledFonts.small }}>
                              {r === 'ALL' ? 'All' : r}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      {/* Chart Area */}
                      {mState.loading ? (
                        <View style={{ alignItems: 'center', paddingVertical: 30 }}>
                          <ActivityIndicator size="small" color={metal.color} />
                        </View>
                      ) : mState.error ? (
                        <View style={{ alignItems: 'center', paddingVertical: 30 }}>
                          <Text style={{ color: colors.muted, fontSize: scaledFonts.normal, textAlign: 'center' }}>{mState.error === 'no_data' ? 'No data available for this range' : mState.error}</Text>
                        </View>
                      ) : mData && mData.length > 1 ? (
                        <View style={{ marginTop: 8 }}>
                          <ScrubChart
                            data={mData}
                            color={metal.color}
                            fillColor={metal.fillColor}
                            width={SCREEN_WIDTH - 80}
                            height={175}
                            range={mRange}
                            decimalPlaces={metal.key === 'silver' ? 1 : 0}
                            chartId={metal.key}
                          />
                        </View>
                      ) : (
                        <View style={{ alignItems: 'center', paddingVertical: 30 }}>
                          <Text style={{ color: colors.muted, fontSize: scaledFonts.normal, textAlign: 'center' }}>No data available</Text>
                        </View>
                      )}
                    </View>
                  );
                })}

                {/* Holdings Breakdown */}
                <View onLayout={(e) => { sectionOffsets.current['holdingsBreakdown'] = e.nativeEvent.layout.y; }} style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                  <Text style={[styles.cardTitle, { color: colors.text, marginBottom: 12, fontSize: scaledFonts.medium }]}>Holdings Breakdown</Text>
                  {effTotalMeltValueA > 0 ? (
                    effHasPaidAccess ? (
                      <PieChart
                        data={(demoData ? [
                          { label: 'Gold', value: 68.2 * demoData.goldSpot, color: colors.gold },
                          { label: 'Silver', value: 1420 * demoData.silverSpot, color: colors.silver },
                          { label: 'Platinum', value: 7.5 * demoData.platinumSpot, color: colors.platinum },
                          { label: 'Palladium', value: 3.0 * demoData.palladiumSpot, color: colors.palladium },
                        ] : [
                          { label: 'Gold', value: goldMeltValue, color: colors.gold },
                          { label: 'Silver', value: silverMeltValue, color: colors.silver },
                          { label: 'Platinum', value: platinumMeltValue, color: colors.platinum },
                          { label: 'Palladium', value: palladiumMeltValue, color: colors.palladium },
                        ]).filter(d => d.value > 0)}
                        size={160}
                        cardBgColor={colors.cardBg}
                        textColor={colors.text}
                        mutedColor={colors.muted}
                      />
                    ) : (
                      <TouchableOpacity
                        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openGold(); }}
                        style={{ height: 180, borderWidth: 1.5, borderColor: 'rgba(212, 168, 67, 0.3)', borderStyle: 'dashed', borderRadius: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: isDarkMode ? 'rgba(212, 168, 67, 0.03)' : 'rgba(212, 168, 67, 0.05)' }}
                      >
                        <Text style={{ fontSize: 28, marginBottom: 8 }}>{'\uD83D\uDD12'}</Text>
                        <Text style={{ color: colors.text, fontSize: scaledFonts.normal, fontWeight: '600', marginBottom: 4 }}>Stack Breakdown</Text>
                        <Text style={{ color: colors.gold, fontSize: scaledFonts.small, fontWeight: '600' }}>Upgrade to unlock</Text>
                      </TouchableOpacity>
                    )
                  ) : (
                    <View style={{ alignItems: 'center', paddingVertical: 20 }}>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Add holdings to see breakdown</Text>
                    </View>
                  )}
                </View>

                {/* Cost Basis Intelligence */}
                {effHasGoldAccess && effPortfolioIntel && effPortfolioIntel.costBasis ? (
                  <View style={{ backgroundColor: colors.cardBg, borderRadius: 12, borderWidth: 1, borderColor: colors.border, borderLeftWidth: 3, borderLeftColor: '#D4A843', padding: 14, marginHorizontal: 16, marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                      <Image source={TROY_AVATAR} style={{ width: 20, height: 20, borderRadius: 10 }} />
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.small, fontWeight: '600' }}>Troy's Take</Text>
                    </View>
                    <Text style={{ color: colors.text, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5 }} numberOfLines={costBasisIntelExpanded ? undefined : 2}>{effPortfolioIntel.costBasis}</Text>
                    <TouchableOpacity onPress={() => setCostBasisIntelExpanded(!costBasisIntelExpanded)} style={{ marginTop: 4, paddingVertical: 8 }}>
                      <Text style={{ color: '#D4A843', fontSize: scaledFonts.small, fontWeight: '700' }}>{costBasisIntelExpanded ? 'See less' : 'See more'}</Text>
                    </TouchableOpacity>
                    {costBasisIntelExpanded && <Text style={{ color: '#666', fontSize: scaledFonts.tiny, fontStyle: 'italic' }}>AI-generated analysis. Not financial advice.</Text>}
                  </View>
                ) : null}

                {/* Cost Basis Analysis */}
                <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <Text style={[styles.cardTitle, { color: colors.text, fontSize: scaledFonts.medium }]}>Cost Basis Analysis</Text>
                    {!effHasGoldAccess && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(251, 191, 36, 0.2)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 }}>
                        <Text style={{ color: colors.gold, fontSize: scaledFonts.tiny, fontWeight: '600' }}>GOLD</Text>
                      </View>
                    )}
                  </View>

                  {/* Gold Analysis */}
                  {goldItems.length > 0 && (
                    <View style={{ marginBottom: 16 }}>
                      <Text style={{ color: colors.gold, fontWeight: '600', marginBottom: 8, fontSize: scaledFonts.normal }}>Gold</Text>
                      {(() => {
                        const totalGoldCost = goldItems.reduce((sum, item) => sum + ((item.unitPrice || 0) * (item.quantity || 1)), 0);
                        const goldMeltValue = totalGoldOzt * goldSpot;
                        const goldPL = goldMeltValue - totalGoldCost;
                        const goldPLPercent = totalGoldCost > 0 ? (goldPL / totalGoldCost) * 100 : 0;
                        const avgGoldCostPerOz = totalGoldOzt > 0 ? totalGoldCost / totalGoldOzt : 0;
                        const goldWithPremium = goldItems.filter(i => (i.premium || 0) > 0);
                        const avgGoldPremium = goldWithPremium.length > 0 ? goldWithPremium.reduce((sum, i) => sum + i.premium * i.quantity, 0) / goldWithPremium.reduce((sum, i) => sum + i.quantity, 0) : null;
                        // Redact values for free users
                        const redact = !effHasGoldAccess;
                        return (
                          <>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Total Cost</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{redact ? '$•••••' : `$${formatCurrency(totalGoldCost)}`}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Current Value</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{redact ? '$•••••' : `$${formatCurrency(goldMeltValue)}`}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Avg Cost/oz</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{redact ? '$•••••' : `$${formatCurrency(avgGoldCostPerOz)}`}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Unrealized P/L</Text>
                              <Text style={{ color: redact ? colors.muted : (goldPL >= 0 ? colors.success : colors.error), fontSize: scaledFonts.normal }}>
                                {redact ? '$••••• (•••%)' : `${goldPL >= 0 ? '+' : ''}$${formatCurrency(goldPL)} (${goldPLPercent >= 0 ? '+' : ''}${goldPLPercent.toFixed(1)}%)`}
                              </Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Avg Premium Over Spot</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{avgGoldPremium === null ? 'N/A' : (redact ? '$•••••' : `$${formatCurrency(avgGoldPremium)}/unit`)}</Text>
                            </View>
                          </>
                        );
                      })()}
                    </View>
                  )}

                  {/* Silver Analysis */}
                  {silverItems.length > 0 && (
                    <View>
                      <Text style={{ color: colors.silver, fontWeight: '600', marginBottom: 8, fontSize: scaledFonts.normal }}>Silver</Text>
                      {(() => {
                        const totalSilverCost = silverItems.reduce((sum, item) => sum + ((item.unitPrice || 0) * (item.quantity || 1)), 0);
                        const silverMeltValue = totalSilverOzt * silverSpot;
                        const silverPL = silverMeltValue - totalSilverCost;
                        const silverPLPercent = totalSilverCost > 0 ? (silverPL / totalSilverCost) * 100 : 0;
                        const avgSilverCostPerOz = totalSilverOzt > 0 ? totalSilverCost / totalSilverOzt : 0;
                        const silverWithPremium = silverItems.filter(i => (i.premium || 0) > 0);
                        const avgSilverPremium = silverWithPremium.length > 0 ? silverWithPremium.reduce((sum, i) => sum + i.premium * i.quantity, 0) / silverWithPremium.reduce((sum, i) => sum + i.quantity, 0) : null;
                        // Redact values for free users
                        const redact = !effHasGoldAccess;
                        return (
                          <>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Total Cost</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{redact ? '$•••••' : `$${formatCurrency(totalSilverCost)}`}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Current Value</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{redact ? '$•••••' : `$${formatCurrency(silverMeltValue)}`}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Avg Cost/oz</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{redact ? '$•••••' : `$${formatCurrency(avgSilverCostPerOz)}`}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Unrealized P/L</Text>
                              <Text style={{ color: redact ? colors.muted : (silverPL >= 0 ? colors.success : colors.error), fontSize: scaledFonts.normal }}>
                                {redact ? '$••••• (•••%)' : `${silverPL >= 0 ? '+' : ''}$${formatCurrency(silverPL)} (${silverPLPercent >= 0 ? '+' : ''}${silverPLPercent.toFixed(1)}%)`}
                              </Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Avg Premium Over Spot</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{avgSilverPremium === null ? 'N/A' : (redact ? '$•••••' : `$${formatCurrency(avgSilverPremium)}/unit`)}</Text>
                            </View>
                          </>
                        );
                      })()}
                    </View>
                  )}

                  {/* Platinum Analysis */}
                  {platinumItems.length > 0 && (
                    <View style={{ marginTop: 16 }}>
                      <Text style={{ color: colors.platinum, fontWeight: '600', marginBottom: 8, fontSize: scaledFonts.normal }}>Platinum</Text>
                      {(() => {
                        const totalPtCost = platinumItems.reduce((sum, item) => sum + ((item.unitPrice || 0) * (item.quantity || 1)), 0);
                        const ptMeltValue = totalPlatinumOzt * platinumSpot;
                        const ptPL = ptMeltValue - totalPtCost;
                        const ptPLPercent = totalPtCost > 0 ? (ptPL / totalPtCost) * 100 : 0;
                        const avgPtCostPerOz = totalPlatinumOzt > 0 ? totalPtCost / totalPlatinumOzt : 0;
                        const ptWithPremium = platinumItems.filter(i => (i.premium || 0) > 0);
                        const avgPtPremium = ptWithPremium.length > 0 ? ptWithPremium.reduce((sum, i) => sum + i.premium * i.quantity, 0) / ptWithPremium.reduce((sum, i) => sum + i.quantity, 0) : null;
                        const redact = !effHasGoldAccess;
                        return (
                          <>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Total Cost</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{redact ? '$•••••' : `$${formatCurrency(totalPtCost)}`}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Current Value</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{redact ? '$•••••' : `$${formatCurrency(ptMeltValue)}`}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Avg Cost/oz</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{redact ? '$•••••' : `$${formatCurrency(avgPtCostPerOz)}`}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Unrealized P/L</Text>
                              <Text style={{ color: redact ? colors.muted : (ptPL >= 0 ? colors.success : colors.error), fontSize: scaledFonts.normal }}>
                                {redact ? '$••••• (•••%)' : `${ptPL >= 0 ? '+' : ''}$${formatCurrency(ptPL)} (${ptPLPercent >= 0 ? '+' : ''}${ptPLPercent.toFixed(1)}%)`}
                              </Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Avg Premium Over Spot</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{avgPtPremium === null ? 'N/A' : (redact ? '$•••••' : `$${formatCurrency(avgPtPremium)}/unit`)}</Text>
                            </View>
                          </>
                        );
                      })()}
                    </View>
                  )}

                  {/* Palladium Analysis */}
                  {palladiumItems.length > 0 && (
                    <View style={{ marginTop: 16 }}>
                      <Text style={{ color: colors.palladium, fontWeight: '600', marginBottom: 8, fontSize: scaledFonts.normal }}>Palladium</Text>
                      {(() => {
                        const totalPdCost = palladiumItems.reduce((sum, item) => sum + ((item.unitPrice || 0) * (item.quantity || 1)), 0);
                        const pdMeltValue = totalPalladiumOzt * palladiumSpot;
                        const pdPL = pdMeltValue - totalPdCost;
                        const pdPLPercent = totalPdCost > 0 ? (pdPL / totalPdCost) * 100 : 0;
                        const avgPdCostPerOz = totalPalladiumOzt > 0 ? totalPdCost / totalPalladiumOzt : 0;
                        const pdWithPremium = palladiumItems.filter(i => (i.premium || 0) > 0);
                        const avgPdPremium = pdWithPremium.length > 0 ? pdWithPremium.reduce((sum, i) => sum + i.premium * i.quantity, 0) / pdWithPremium.reduce((sum, i) => sum + i.quantity, 0) : null;
                        const redact = !effHasGoldAccess;
                        return (
                          <>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Total Cost</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{redact ? '$•••••' : `$${formatCurrency(totalPdCost)}`}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Current Value</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{redact ? '$•••••' : `$${formatCurrency(pdMeltValue)}`}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Avg Cost/oz</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{redact ? '$•••••' : `$${formatCurrency(avgPdCostPerOz)}`}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Unrealized P/L</Text>
                              <Text style={{ color: redact ? colors.muted : (pdPL >= 0 ? colors.success : colors.error), fontSize: scaledFonts.normal }}>
                                {redact ? '$••••• (•••%)' : `${pdPL >= 0 ? '+' : ''}$${formatCurrency(pdPL)} (${pdPLPercent >= 0 ? '+' : ''}${pdPLPercent.toFixed(1)}%)`}
                              </Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Avg Premium Over Spot</Text>
                              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{avgPdPremium === null ? 'N/A' : (redact ? '$•••••' : `$${formatCurrency(avgPdPremium)}/unit`)}</Text>
                            </View>
                          </>
                        );
                      })()}
                    </View>
                  )}

                  {goldItems.length === 0 && silverItems.length === 0 && platinumItems.length === 0 && palladiumItems.length === 0 && (
                    <Text style={{ color: colors.muted, textAlign: 'center', paddingVertical: 20, fontSize: scaledFonts.normal }}>
                      Add holdings to see cost analysis
                    </Text>
                  )}
                </View>

                {/* Purchase Stats Intelligence */}
                {effHasGoldAccess && effPortfolioIntel && effPortfolioIntel.purchaseStats ? (
                  <View style={{ backgroundColor: colors.cardBg, borderRadius: 12, borderWidth: 1, borderColor: colors.border, borderLeftWidth: 3, borderLeftColor: '#D4A843', padding: 14, marginHorizontal: 16, marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                      <Image source={TROY_AVATAR} style={{ width: 20, height: 20, borderRadius: 10 }} />
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.small, fontWeight: '600' }}>Troy's Take</Text>
                    </View>
                    <Text style={{ color: colors.text, fontSize: scaledFonts.small, lineHeight: scaledFonts.small * 1.5 }} numberOfLines={purchaseStatsIntelExpanded ? undefined : 2}>{effPortfolioIntel.purchaseStats}</Text>
                    <TouchableOpacity onPress={() => setPurchaseStatsIntelExpanded(!purchaseStatsIntelExpanded)} style={{ marginTop: 4, paddingVertical: 8 }}>
                      <Text style={{ color: '#D4A843', fontSize: scaledFonts.small, fontWeight: '700' }}>{purchaseStatsIntelExpanded ? 'See less' : 'See more'}</Text>
                    </TouchableOpacity>
                    {purchaseStatsIntelExpanded && <Text style={{ color: '#666', fontSize: scaledFonts.tiny, fontStyle: 'italic' }}>AI-generated analysis. Not financial advice.</Text>}
                  </View>
                ) : null}

                {/* Purchase Stats */}
                <View onLayout={(e) => { sectionOffsets.current['purchaseStatistics'] = e.nativeEvent.layout.y; }} style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                  <Text style={[styles.cardTitle, { color: colors.text, marginBottom: 12, fontSize: scaledFonts.medium }]}>Purchase Statistics</Text>

                  {(() => {
                    const allItems = [...goldItems, ...silverItems, ...platinumItems, ...palladiumItems];
                    const itemsWithDates = allItems.filter(i => i.datePurchased);
                    const dealers = [...new Set(allItems.map(i => i.source).filter(Boolean))];

                    // Find earliest and latest purchase
                    const sortedByDate = itemsWithDates.sort((a, b) =>
                      new Date(a.datePurchased) - new Date(b.datePurchased)
                    );
                    const firstPurchase = sortedByDate[0]?.datePurchased;
                    const lastPurchase = sortedByDate[sortedByDate.length - 1]?.datePurchased;

                    return (
                      <>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                          <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Total Items</Text>
                          <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{allItems.length}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                          <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Unique Dealers</Text>
                          <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{dealers.length}</Text>
                        </View>
                        {firstPurchase && (
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                            <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>First Purchase</Text>
                            <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{firstPurchase}</Text>
                          </View>
                        )}
                        {lastPurchase && lastPurchase !== firstPurchase && (
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                            <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Latest Purchase</Text>
                            <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{lastPurchase}</Text>
                          </View>
                        )}
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                          <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Total Gold</Text>
                          <Text style={{ color: colors.gold, fontSize: scaledFonts.normal }}>{totalGoldOzt.toFixed(4)} oz</Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: totalPlatinumOzt > 0 || totalPalladiumOzt > 0 ? 8 : 0 }}>
                          <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Total Silver</Text>
                          <Text style={{ color: colors.silver, fontSize: scaledFonts.normal }}>{totalSilverOzt.toFixed(4)} oz</Text>
                        </View>
                        {totalPlatinumOzt > 0 && (
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: totalPalladiumOzt > 0 ? 8 : 0 }}>
                            <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Total Platinum</Text>
                            <Text style={{ color: colors.platinum, fontSize: scaledFonts.normal }}>{totalPlatinumOzt.toFixed(4)} oz</Text>
                          </View>
                        )}
                        {totalPalladiumOzt > 0 && (
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                            <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Total Palladium</Text>
                            <Text style={{ color: colors.palladium, fontSize: scaledFonts.normal }}>{totalPalladiumOzt.toFixed(4)} oz</Text>
                          </View>
                        )}
                      </>
                    );
                  })()}
                </View>

                {/* Break-Even Analysis */}
                <View onLayout={(e) => { sectionOffsets.current['breakEvenAnalysis'] = e.nativeEvent.layout.y; }} style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                  <Text style={[styles.cardTitle, { color: colors.text, fontSize: scaledFonts.medium }]}>Break-Even Analysis</Text>
                  {totalSilverOzt > 0 && (
                    <View style={{ backgroundColor: `${colors.silver}22`, padding: 12, borderRadius: 8, marginBottom: 8 }}>
                      <Text style={{ color: colors.silver, fontSize: scaledFonts.normal }}>Silver: {effHasPaidAccess ? `$${formatCurrency(silverBreakeven)}` : '$•••••'}/oz needed</Text>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny }}>{silverSpot >= silverBreakeven ? 'Profitable!' : (effHasPaidAccess ? `Need +$${formatCurrency(silverBreakeven - silverSpot)}` : 'Not yet')}</Text>
                    </View>
                  )}
                  {totalGoldOzt > 0 && (
                    <View style={{ backgroundColor: `${colors.gold}22`, padding: 12, borderRadius: 8, marginBottom: 8 }}>
                      <Text style={{ color: colors.gold, fontSize: scaledFonts.normal }}>Gold: {effHasPaidAccess ? `$${formatCurrency(goldBreakeven)}` : '$•••••'}/oz needed</Text>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny }}>{goldSpot >= goldBreakeven ? 'Profitable!' : (effHasPaidAccess ? `Need +$${formatCurrency(goldBreakeven - goldSpot)}` : 'Not yet')}</Text>
                    </View>
                  )}
                  {totalPlatinumOzt > 0 && (
                    <View style={{ backgroundColor: `${colors.platinum}22`, padding: 12, borderRadius: 8, marginBottom: 8 }}>
                      <Text style={{ color: colors.platinum, fontSize: scaledFonts.normal }}>Platinum: {effHasPaidAccess ? `$${formatCurrency(platinumBreakeven)}` : '$•••••'}/oz needed</Text>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny }}>{platinumSpot >= platinumBreakeven ? 'Profitable!' : (effHasPaidAccess ? `Need +$${formatCurrency(platinumBreakeven - platinumSpot)}` : 'Not yet')}</Text>
                    </View>
                  )}
                  {totalPalladiumOzt > 0 && (
                    <View style={{ backgroundColor: `${colors.palladium}22`, padding: 12, borderRadius: 8 }}>
                      <Text style={{ color: colors.palladium, fontSize: scaledFonts.normal }}>Palladium: {effHasPaidAccess ? `$${formatCurrency(palladiumBreakeven)}` : '$•••••'}/oz needed</Text>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny }}>{palladiumSpot >= palladiumBreakeven ? 'Profitable!' : (effHasPaidAccess ? `Need +$${formatCurrency(palladiumBreakeven - palladiumSpot)}` : 'Not yet')}</Text>
                    </View>
                  )}
                </View>

                {/* ===== TOOLS ===== */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16, marginBottom: 12, gap: 8, marginHorizontal: 16 }}>
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, fontWeight: '600', letterSpacing: 1.2, textTransform: 'uppercase' }}>Tools</Text>
                  <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(212,168,67,0.2)' }} />
                </View>

                {/* Price Alerts */}
                <View onLayout={(e) => { sectionOffsets.current['priceAlerts'] = e.nativeEvent.layout.y; }}>
                <TouchableOpacity
                  style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setShowAddAlertModal(true);
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 18, height: 18, justifyContent: 'center', alignItems: 'center' }}><BellIcon size={18} color={colors.gold} /></View><Text style={[styles.cardTitle, { color: colors.text, fontSize: scaledFonts.medium, marginBottom: 0 }]}>Price Alerts</Text></View>
                    {priceAlerts.length > 0 && (
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny }}>{priceAlerts.length} active</Text>
                    )}
                  </View>
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Set alerts for gold and silver price targets</Text>
                </TouchableOpacity>
                </View>

                <View onLayout={(e) => { sectionOffsets.current['speculationTool'] = e.nativeEvent.layout.y; }}>
                <TouchableOpacity style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setShowSpeculationModal(true); }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 18, height: 18, justifyContent: 'center', alignItems: 'center' }}><TrendingUpIcon size={18} color={colors.gold} /></View><Text style={[styles.cardTitle, { color: colors.text, fontSize: scaledFonts.medium, marginBottom: 0 }]}>Speculation Tool</Text></View>
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>What if silver hits $100? What if gold hits $10,000?</Text>
                </TouchableOpacity>
                </View>

                <View onLayout={(e) => { sectionOffsets.current['junkSilver'] = e.nativeEvent.layout.y; }}>
                <TouchableOpacity style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]} onPress={() => setShowJunkCalcModal(true)}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 18, height: 18, justifyContent: 'center', alignItems: 'center' }}><CalculatorIcon size={18} color={colors.gold} /></View><Text style={[styles.cardTitle, { color: colors.text, fontSize: scaledFonts.medium, marginBottom: 0 }]}>Junk Silver Calculator</Text></View>
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Calculate melt value of constitutional silver</Text>
                </TouchableOpacity>
                </View>

                {/* Stack Milestones */}
                <View onLayout={(e) => { sectionOffsets.current['stackMilestones'] = e.nativeEvent.layout.y; }}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setTempSilverMilestone(customSilverMilestone?.toString() || '');
                    setTempGoldMilestone(customGoldMilestone?.toString() || '');
                    setShowMilestoneModal(true);
                  }}
                >
                  <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 18, height: 18, justifyContent: 'center', alignItems: 'center' }}><TrophyIcon size={18} color={colors.gold} /></View><Text style={[styles.cardTitle, { color: colors.text, fontSize: scaledFonts.medium, marginBottom: 0 }]}>Stack Milestones</Text></View>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny }}>Tap to edit</Text>
                    </View>
                    <ProgressBar value={totalSilverOzt} max={nextSilverMilestone} color={colors.silver} label={`Silver: ${formatOunces(totalSilverOzt, 0)} / ${nextSilverMilestone} oz${customSilverMilestone ? ' (custom)' : ''}`} />
                    <ProgressBar value={totalGoldOzt} max={nextGoldMilestone} color={colors.gold} label={`Gold: ${formatOunces(totalGoldOzt, 2)} / ${nextGoldMilestone} oz${customGoldMilestone ? ' (custom)' : ''}`} />
                  </View>
                </TouchableOpacity>
                </View>

                {/* Share My Stack */}
                <View onLayout={(e) => { sectionOffsets.current['shareMyStack'] = e.nativeEvent.layout.y; }}>
                {(silverItems.length > 0 || goldItems.length > 0 || platinumItems.length > 0 || palladiumItems.length > 0) && (() => {
                  const shareRows = shareCardRows({
                    ozt: { gold: totalGoldOzt, silver: totalSilverOzt, platinum: totalPlatinumOzt, palladium: totalPalladiumOzt },
                    spots: { gold: goldSpot, silver: silverSpot, platinum: platinumSpot, palladium: palladiumSpot },
                  });
                  const headline = shareHeadline({ mode: shareMode, rows: shareRows });
                  return (
                    <View style={{ position: 'relative', marginBottom: 16 }}>
                      <ViewShot
                        ref={shareViewRef}
                        options={{ format: 'png', quality: 1.0, result: 'tmpfile' }}
                      >
                        <View style={{
                          backgroundColor: '#111111',
                          borderRadius: 16,
                          overflow: 'hidden',
                        }}>
                          <View style={{ height: 2, backgroundColor: '#D4A843' }} />
                          <View style={{ padding: 20, paddingTop: 16 }}>
                            <View style={{ alignItems: 'center', marginBottom: 12 }}>
                              <Image source={require('./assets/troy-coin.png')} style={{ width: 44, height: 44, marginBottom: 8 }} />
                              <Text style={{ color: '#ffffff', fontSize: 13, fontWeight: '700', letterSpacing: 3, textTransform: 'uppercase' }}>My Stack</Text>
                              <Text style={{ color: '#71717a', fontSize: 11, marginTop: 4 }}>{shareCardDate(shareDate)}</Text>
                            </View>
                            {headline ? (
                              <Text style={{ color: '#ffffff', fontSize: 36, fontWeight: '700', textAlign: 'center', marginBottom: 8 }}>{headline}</Text>
                            ) : null}
                            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 16 }}>
                              {shareRows.map(m => (
                                <View key={m.label} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: m.color }} />
                              ))}
                            </View>
                            <View style={{ height: 1, backgroundColor: 'rgba(212,168,67,0.4)', marginBottom: 16 }} />
                            {shareRows.map(m => (
                              <View key={m.label} style={{ marginBottom: 12 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: m.color }} />
                                    <Text style={{ color: '#ffffff', fontSize: 15, fontWeight: '600' }}>{m.label}</Text>
                                  </View>
                                  <Text style={{ color: '#ffffff', fontSize: 15, fontWeight: '700' }}>{shareRowRight({ mode: shareMode, row: m })}</Text>
                                </View>
                                <Text style={{ color: '#71717a', fontSize: 12, marginLeft: 18, marginTop: 2 }}>{shareRowSub({ mode: shareMode, row: m })}</Text>
                              </View>
                            ))}
                            <View style={{ height: 1, backgroundColor: 'rgba(212,168,67,0.4)', marginTop: 4, marginBottom: 12 }} />
                            {shareMode !== 'ounces' ? (
                              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginBottom: 16 }}>
                                {shareRows.map(m => (
                                  <Text key={m.symbol} style={{ color: '#71717a', fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }}>{shareSpotLabel({ mode: shareMode, row: m })}</Text>
                                ))}
                              </View>
                            ) : null}
                            <View style={{ alignItems: 'center' }}>
                              <Text style={{ color: '#D4A843', fontSize: 14, fontWeight: '700', marginBottom: 2 }}>troystack.com</Text>
                              <Text style={{ color: '#52525b', fontSize: 11 }}>Tracked with TroyStack</Text>
                            </View>
                          </View>
                        </View>
                      </ViewShot>
                      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 10 }}>
                        {[{ mode: 'values', label: 'Show values' }, { mode: 'ounces', label: 'Ounces only' }].map(opt => {
                          const on = shareMode === opt.mode;
                          return (
                            <TouchableOpacity
                              key={opt.mode}
                              accessibilityRole="button"
                              accessibilityState={{ selected: on }}
                              onPress={() => { Haptics.selectionAsync(); chooseShareMode(opt.mode); }}
                              style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: on ? colors.gold : colors.border, backgroundColor: on ? 'rgba(212,168,67,0.12)' : 'transparent' }}
                            >
                              <Text style={{ color: on ? colors.gold : colors.muted, fontSize: scaledFonts.small, fontWeight: '600' }}>{opt.label}</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                      <TouchableOpacity
                        style={{
                          position: 'absolute',
                          top: 14,
                          right: 12,
                          zIndex: 10,
                          width: 36,
                          height: 36,
                          borderRadius: 18,
                          backgroundColor: 'rgba(255,255,255,0.1)',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        accessibilityRole="button"
                        accessibilityLabel="Share my stack"
                        disabled={isGeneratingShare}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          shareMyStack();
                        }}
                      >
                        {isGeneratingShare ? (
                          <ActivityIndicator size="small" color="#D4A843" />
                        ) : (
                          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                            <Path d="M12 2L12 16M12 2L8 6M12 2L16 6" stroke="#D4A843" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                            <Path d="M4 14V18C4 19.1 4.9 20 6 20H18C19.1 20 20 19.1 20 18V14" stroke="#D4A843" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                          </Svg>
                        )}
                      </TouchableOpacity>
                    </View>
                  );
                })()}
                </View>

              </>

            </View>
          </>
          );
        })()}

        {/* SETTINGS TAB */}
        {currentScreen === 'Settings' && (() => {
          // iOS Settings style colors
          const settingsBg = isDarkMode ? '#000000' : '#f2f2f7';
          const groupBg = isDarkMode ? '#1c1c1e' : '#ffffff';
          const separatorColor = isDarkMode ? '#38383a' : '#c6c6c8';
          const chevronColor = isDarkMode ? '#48484a' : '#c7c7cc';

          // Reusable iOS Settings Row Component
          const SettingsRow = ({ label, value, onPress, isFirst, isLast, showChevron = true, rightElement, subtitle, labelColor }) => (
            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: groupBg,
                paddingVertical: 12,
                paddingHorizontal: 16,
                minHeight: 44,
                borderTopLeftRadius: isFirst ? 10 : 0,
                borderTopRightRadius: isFirst ? 10 : 0,
                borderBottomLeftRadius: isLast ? 10 : 0,
                borderBottomRightRadius: isLast ? 10 : 0,
              }}
              onPress={onPress}
              disabled={!onPress}
              activeOpacity={onPress ? 0.6 : 1}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: labelColor || colors.text, fontSize: scaledFonts.normal }}>{label}</Text>
                {subtitle && <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginTop: 2 }}>{subtitle}</Text>}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {value && <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>{value}</Text>}
                {rightElement}
                {showChevron && onPress && <Text style={{ color: chevronColor, fontSize: scaledFonts.large, fontWeight: '600' }}>›</Text>}
              </View>
            </TouchableOpacity>
          );

          // Separator between rows
          const RowSeparator = () => (
            <View style={{ backgroundColor: groupBg }}>
              <View style={{ height: 0.5, backgroundColor: separatorColor, marginLeft: 16 }} />
            </View>
          );

          // Section Header
          const SectionHeader = ({ title }) => (
            <Text style={{
              color: isDarkMode ? '#8e8e93' : '#6d6d72',
              fontSize: scaledFonts.small,
              fontWeight: '400',
              textTransform: 'uppercase',
              marginBottom: 8,
              marginTop: 24,
              marginLeft: 16,
              letterSpacing: 0.5,
            }}>{title}</Text>
          );

          // Section Footer
          const SectionFooter = ({ text }) => (
            <Text style={{
              color: isDarkMode ? '#8e8e93' : '#6d6d72',
              fontSize: scaledFonts.small,
              marginTop: 8,
              marginLeft: 16,
              marginRight: 16,
              lineHeight: 18,
            }}>{text}</Text>
          );

          // Sub-page header with back button
          const SubPageHeader = ({ title }) => (
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 12, paddingBottom: 4 }}>
              <TouchableOpacity
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSettingsSubPage(null); }}
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={{ color: '#007AFF', fontSize: scaledFonts.large, marginRight: 4 }}>‹</Text>
                <Text style={{ color: '#007AFF', fontSize: scaledFonts.normal }}>Settings</Text>
              </TouchableOpacity>
            </View>
          );

          const pageStyle = { flex: 1, backgroundColor: settingsBg, marginHorizontal: -20, marginTop: -20, paddingHorizontal: 16, paddingTop: 8 };

          // ===== MAIN SETTINGS PAGE =====
          return (
            <View style={pageStyle}>
              {/* Done button header */}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, marginTop: 12, marginBottom: 8 }}>
                <Text style={{ color: colors.text, fontSize: scaledFonts.xlarge, fontWeight: '700' }}>Settings</Text>
                <TouchableOpacity onPress={() => setCurrentScreen(previousScreen)}>
                  <Text style={{ color: colors.gold, fontSize: scaledFonts.medium, fontWeight: '600' }}>Done</Text>
                </TouchableOpacity>
              </View>
              {/* ACCOUNT (no section header, card at top) */}
              <View onLayout={(e) => { sectionOffsets.current['account'] = e.nativeEvent.layout.y; }} style={{ marginTop: 8 }}>
                <View style={{ borderRadius: 10, overflow: 'hidden' }}>
                  {/* Profile row */}
                  {supabaseUser ? (
                    <TouchableOpacity
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: groupBg,
                        paddingVertical: 14,
                        paddingHorizontal: 16,
                        minHeight: 56,
                        borderTopLeftRadius: 10,
                        borderTopRightRadius: 10,
                      }}
                      onPress={() => setShowAccountScreen(true)}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
                          <ProfileIcon size={22} color="#18181b" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: colors.text, fontSize: scaledFonts.normal, fontWeight: '500' }}>{supabaseUser.email}</Text>
                          <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginTop: 1 }}>Manage Account</Text>
                        </View>
                      </View>
                      <Text style={{ color: chevronColor, fontSize: scaledFonts.large, fontWeight: '600' }}>›</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: groupBg,
                        paddingVertical: 14,
                        paddingHorizontal: 16,
                        minHeight: 56,
                        borderTopLeftRadius: 10,
                        borderTopRightRadius: 10,
                      }}
                      onPress={() => disableGuestMode()}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#007AFF', alignItems: 'center', justifyContent: 'center' }}>
                          <ProfileIcon size={22} color="#fff" />
                        </View>
                        <View>
                          <Text style={{ color: colors.text, fontSize: scaledFonts.normal, fontWeight: '500' }}>Sign In or Create Account</Text>
                          <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginTop: 1 }}>Sync your data across devices</Text>
                        </View>
                      </View>
                      <Text style={{ color: chevronColor, fontSize: scaledFonts.large, fontWeight: '600' }}>›</Text>
                    </TouchableOpacity>
                  )}
                  <RowSeparator />
                  {/* Membership row */}
                  <TouchableOpacity
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: groupBg,
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      minHeight: 44,
                      borderBottomLeftRadius: 10,
                      borderBottomRightRadius: 10,
                    }}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      hasPaidAccess ? setShowBenefitsScreen(true) : openGold();
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={{ width: 30, height: 30, borderRadius: 6, backgroundColor: hasGoldAccess ? 'rgba(251, 191, 36, 0.2)' : 'rgba(113, 113, 122, 0.2)', alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontSize: 16 }}>{hasLifetimeAccess ? '💎' : hasGold ? '👑' : '🆓'}</Text>
                      </View>
                      <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>
                        {hasLifetimeAccess ? 'Lifetime Member' : hasGold ? 'Gold Member' : 'Free'}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      {!hasGoldAccess && <Text style={{ color: '#007AFF', fontSize: scaledFonts.small }}>Upgrade</Text>}
                      {hasLifetimeAccess && <Text style={{ color: colors.success, fontSize: scaledFonts.small }}>Thank you!</Text>}
                      <Text style={{ color: chevronColor, fontSize: scaledFonts.large, fontWeight: '600' }}>›</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              {/* PREFERENCES */}
              <SectionHeader title="Preferences" />
              <View onLayout={(e) => { sectionOffsets.current['notifications'] = e.nativeEvent.layout.y; }} style={{ borderRadius: 10, overflow: 'hidden' }}>
                <SettingsRow
                  label="Notifications"
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSettingsSubPage('notifications'); scrollRef.current?.scrollTo({ y: 0, animated: false }); }}
                  isFirst={true}
                  isLast={false}
                />
                <RowSeparator />
                <SettingsRow
                  label="Appearance"
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSettingsSubPage('appearance'); scrollRef.current?.scrollTo({ y: 0, animated: false }); }}
                  isFirst={false}
                  isLast={false}
                />
                <RowSeparator />
                <SettingsRow
                  label="Display"
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSettingsSubPage('display'); scrollRef.current?.scrollTo({ y: 0, animated: false }); }}
                  isFirst={false}
                  isLast={true}
                />
              </View>

              {/* DATA */}
              <SectionHeader title="Data" />
              <View style={{ borderRadius: 10, overflow: 'hidden' }}>
                <SettingsRow
                  label="Export & Backup"
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSettingsSubPage('exportBackup'); scrollRef.current?.scrollTo({ y: 0, animated: false }); }}
                  isFirst={true}
                  isLast={false}
                />
                <RowSeparator />
                <SettingsRow
                  label="Advanced"
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSettingsSubPage('advanced'); scrollRef.current?.scrollTo({ y: 0, animated: false }); }}
                  isFirst={false}
                  isLast={true}
                />
              </View>

              {/* ABOUT */}
              <View onLayout={(e) => { sectionOffsets.current['about'] = e.nativeEvent.layout.y; }}>
              <SectionHeader title="About" />
              <View onLayout={(e) => { sectionOffsets.current['whatsNew'] = e.nativeEvent.layout.y; }} style={{ borderRadius: 10, overflow: 'hidden' }}>
                <SettingsRow
                  label="Help Guide"
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setShowHelpModal(true);
                  }}
                  isFirst={true}
                  isLast={false}
                />
                <RowSeparator />
                {/* Version - triple-tap in __DEV__ to toggle screenshot mode,
                    long press in any build to show or hide diagnostics */}
                <TouchableOpacity
                  onPress={__DEV__ ? handleVersionTap : undefined}
                  onLongPress={toggleDiagnostics}
                  delayLongPress={800}
                  activeOpacity={__DEV__ ? 0.7 : 1}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: groupBg,
                    paddingVertical: 12,
                    paddingHorizontal: 16,
                    minHeight: 44,
                  }}>
                  <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>Version</Text>
                  <Text style={{ color: screenshotMode ? '#D4A843' : colors.muted, fontSize: scaledFonts.normal }}>
                    {appVersion}{screenshotMode ? ' 📸' : ''}
                  </Text>
                </TouchableOpacity>
                <RowSeparator />
                {/* Privacy Policy · Terms of Use - single row */}
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: groupBg,
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  minHeight: 44,
                  borderBottomLeftRadius: 10,
                  borderBottomRightRadius: 10,
                }}>
                  <TouchableOpacity onPress={() => setShowPrivacyModal(true)}>
                    <Text style={{ color: '#007AFF', fontSize: scaledFonts.normal }}>Privacy Policy</Text>
                  </TouchableOpacity>
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.normal, marginHorizontal: 8 }}>{'\u00B7'}</Text>
                  <TouchableOpacity onPress={() => Linking.openURL('https://troystack.com/terms')}>
                    <Text style={{ color: '#007AFF', fontSize: scaledFonts.normal }}>Terms of Use</Text>
                  </TouchableOpacity>
                </View>
              </View>
              </View>

              {/* Scan Usage - only show for free users */}
              {!hasGold && !hasLifetimeAccess && (
                <>
                  <SectionHeader title="Usage" />
                  <View style={{ borderRadius: 10, overflow: 'hidden' }}>
                    <View style={{
                      backgroundColor: groupBg,
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      borderRadius: 10,
                    }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>Receipt Scans</Text>
                        <Text style={{ color: scanUsage.scansUsed >= scanUsage.scansLimit ? colors.error : colors.muted, fontSize: scaledFonts.normal, fontWeight: '600' }}>
                          {scanUsage.scansUsed} / {scanUsage.scansLimit}
                        </Text>
                      </View>
                      {/* Progress bar */}
                      <View style={{ height: 4, backgroundColor: isDarkMode ? '#39393d' : '#e5e5ea', borderRadius: 2, marginTop: 8 }}>
                        <View style={{
                          height: 4,
                          backgroundColor: scanUsage.scansUsed >= scanUsage.scansLimit ? colors.error : '#34c759',
                          borderRadius: 2,
                          width: `${Math.min((scanUsage.scansUsed / scanUsage.scansLimit) * 100, 100)}%`
                        }} />
                      </View>
                    </View>
                  </View>
                  {scanUsage.resetsAt && (
                    <SectionFooter text={`Resets ${new Date(scanUsage.resetsAt).toLocaleDateString()}`} />
                  )}
                </>
              )}

              {/* Sign Out */}
              <View style={{ marginTop: 32 }}>
                <View style={{ borderRadius: 10, overflow: 'hidden' }}>
                  <TouchableOpacity
                    style={{
                      backgroundColor: groupBg,
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      minHeight: 44,
                      borderRadius: 10,
                      alignItems: 'center',
                    }}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      if (supabaseUser) {
                        // Authenticated users sign out at once, unless a change
                        // hasn't reached their account yet
                        confirmSignOut();
                      } else {
                        // Guest users — warn about data loss
                        Alert.alert(
                          'You\'re not signed in',
                          'Signing out will delete any data you\'ve added. Create an account to save your stack.',
                          [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Create Account', onPress: () => disableGuestMode() },
                            { text: 'Sign Out', style: 'destructive', onPress: () => performSignOut() },
                          ]
                        );
                      }
                    }}
                  >
                    <Text style={{ color: '#007AFF', fontSize: scaledFonts.normal }}>Sign Out</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Extra padding at bottom */}
              <View style={{ height: 50 }} />
            </View>
          );
        })()}

        {/* SIGNAL TAB */}
        {currentScreen === 'StackSignal' && (() => {
          const effHasPaidAccess = demoData ? true : hasPaidAccess;
          const signalCardBg = isDarkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
          const signalCardBorder = isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
          const digestArticles = stackSignalDaily ? [stackSignalDaily] : [];
          const feedArticles = stackSignalArticles.filter(a => !a.is_stack_signal);

          const getDigestType = signalLabel;

          return (
            <View style={{ backgroundColor: isDarkMode ? '#0d0d0d' : colors.bg, marginHorizontal: -20, paddingTop: 4, minHeight: Dimensions.get('window').height - 200 }}>

              {/* DIGEST SECTION */}
              <View onLayout={(e) => { sectionOffsets.current['stackSignal'] = e.nativeEvent.layout.y; }} style={{ marginBottom: 20 }}>
                {/* Digest header */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 8, paddingHorizontal: 16 }}>
                  <StackSignalIcon size={16} color="#C9A84C" />
                  <Text style={{ color: '#C9A84C', fontSize: scaledFonts.tiny, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase' }}>Latest from Troy</Text>
                  <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(201,168,76,0.2)' }} />
                </View>

                {digestArticles.length > 0 ? (
                  <View style={{ paddingHorizontal: 16, gap: 12 }}>
                    {digestArticles.map((digest) => {
                      const isExpanded = expandedArticleId === digest.id;
                      const digestType = getDigestType(digest.title);
                      return (
                        <TouchableOpacity
                          key={digest.id || digest.slug}
                          activeOpacity={0.85}
                          onPress={async () => {
                            if (isExpanded) {
                              setExpandedArticleId(null);
                              return;
                            }
                            setExpandedArticleId(digest.id);
                            if (!viewedArticlesRef.current.has(digest.id)) {
                              viewedArticlesRef.current.add(digest.id);
                              recordArticleView(digest.id);
                            }
                            fetchArticleLikeStatus(digest.id);
                            if (!digest.troy_commentary && digest.slug) {
                              try {
                                const fullRes = await stackSignalAPI.fetchArticle(digest.slug);
                                const full = fullRes?.article || fullRes;
                                if (full && full.troy_commentary) {
                                  setStackSignalArticles(prev => prev.map(a =>
                                    a.id === digest.id ? { ...a, troy_commentary: full.troy_commentary, sources: full.sources } : a
                                  ));
                                }
                              } catch (err) {
                                if (__DEV__) console.log('Stack Signal article fetch error:', err.message);
                              }
                            }
                          }}
                          style={{ backgroundColor: signalCardBg, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: isDarkMode ? '#222' : 'rgba(0,0,0,0.08)' }}
                        >
                          {digest.image_url ? (
                            <View style={{ backgroundColor: '#1a1a1a', borderTopLeftRadius: 12, borderTopRightRadius: 12 }}>
                              <Image source={{ uri: digest.image_url, cache: 'force-cache' }} style={{ width: '100%', height: 200 }} resizeMode="cover" />
                            </View>
                          ) : null}
                          <View style={{ padding: 14 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                              <View style={{ backgroundColor: 'rgba(201,168,76,0.15)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 }}>
                                <Text style={{ color: '#C9A84C', fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 }}>{digestType}</Text>
                              </View>
                              <Text style={{ color: colors.muted, fontSize: 11 }}>
                                {digest.published_at
                                  ? new Date(digest.published_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                                  : 'Today'}
                              </Text>
                            </View>
                            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: 6 }}>{digest.title}</Text>
                            {digest.troy_one_liner ? (
                              <Text style={{ color: '#C9A84C', fontSize: 13, fontStyle: 'italic', lineHeight: 18 }} numberOfLines={isExpanded ? undefined : 2}>{digest.troy_one_liner}</Text>
                            ) : null}

                            {isExpanded && (
                              <View style={{ marginTop: 12 }}>
                                {digest.troy_commentary ? (
                                  <Markdown style={{
                                    body: { color: isDarkMode ? '#f5f5f5' : colors.text, fontSize: 15, lineHeight: 22 },
                                    paragraph: { marginTop: 0, marginBottom: 8 },
                                    strong: { fontWeight: '700' },
                                    em: { fontStyle: 'italic' },
                                    bullet_list: { marginTop: 2, marginBottom: 2 },
                                    ordered_list: { marginTop: 2, marginBottom: 2 },
                                    list_item: { marginTop: 1, marginBottom: 1 },
                                  }}>{digest.troy_commentary}</Markdown>
                                ) : (
                                  <ActivityIndicator size="small" color="#C9A84C" style={{ marginVertical: 12 }} />
                                )}
                                {digest.sources && Array.isArray(digest.sources) && digest.sources.length > 0 ? (() => {
                                  const seen = new Set();
                                  const unique = digest.sources.filter(src => {
                                    const key = src.name || src.url;
                                    if (seen.has(key)) return false;
                                    seen.add(key);
                                    return true;
                                  });
                                  return (
                                    <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: isDarkMode ? '#222' : '#ddd' }}>
                                      <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '600', marginBottom: 6 }}>SOURCES</Text>
                                      {unique.slice(0, 5).map((src, idx) => (
                                        <TouchableOpacity key={idx} onPress={() => Linking.openURL(src.url)} style={{ marginBottom: 4 }}>
                                          <Text style={{ color: '#4A90D9', fontSize: 13 }}>{src.name || src.url}</Text>
                                        </TouchableOpacity>
                                      ))}
                                    </View>
                                  );
                                })() : null}
                                <TouchableOpacity
                                  onPress={() => handleShareArticle(digest)}
                                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 14, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: isDarkMode ? '#333' : '#ddd', backgroundColor: 'rgba(201,168,76,0.06)' }}
                                >
                                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" style={{ marginRight: 8 }}>
                                    <Path d="M12 2L12 15" stroke="#C9A84C" strokeWidth="2" strokeLinecap="round" />
                                    <Path d="M8.5 7.5L12 4L15.5 7.5" stroke="#C9A84C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    <Path d="M20 14V18C20 19.1046 19.1046 20 18 20H6C4.89543 20 4 19.1046 4 18V14" stroke="#C9A84C" strokeWidth="2" strokeLinecap="round" />
                                  </Svg>
                                  <Text style={{ color: '#C9A84C', fontSize: 14, fontWeight: '600' }}>Share Article</Text>
                                </TouchableOpacity>
                              </View>
                            )}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : stackSignalArticles.length === 0 ? (
                  <View style={{ alignItems: 'center', justifyContent: 'center', padding: 40 }}>
                    <Image source={TROY_AVATAR} style={{ width: 48, height: 48, borderRadius: 24 }} />
                    <Text style={{ color: colors.muted, fontSize: 15, textAlign: 'center', marginTop: 16, lineHeight: 22 }}>Troy is monitoring the markets. The Stack Signal will arrive shortly.</Text>
                  </View>
                ) : null}
              </View>

              {/* FEED SECTION */}
              {feedArticles.length > 0 && (
                <View style={{ paddingHorizontal: 16 }}>
                  {/* Feed header */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 8 }}>
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                      <Path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                    <Text style={{ color: '#fff', fontSize: scaledFonts.tiny, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase' }}>Troy's Feed</Text>
                    <View style={{ flex: 1, height: 1, backgroundColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }} />
                  </View>

                  <View style={{ gap: 12 }}>
                    {feedArticles.map((item) => {
                      const categoryColors = {
                        price_action: '#C9A84C',
                        comex_vaults: '#E8432A',
                        central_banks: '#C9A84C',
                        macro: '#4A90D9',
                        supply: '#7B8D6F',
                        geopolitical: '#D4A574',
                        sentiment: '#9B59B6',
                        silver: '#C0C0C0',
                        gold: '#C9A84C',
                        mining: '#7B8D6F',
                        market_data: '#4A90D9',
                      };
                      const catColor = categoryColors[item.category] || '#C9A84C';
                      const timeAgo = (() => {
                        if (!item.published_at) return '';
                        const diff = Date.now() - new Date(item.published_at).getTime();
                        const mins = Math.floor(diff / 60000);
                        if (mins < 60) return `${mins}m ago`;
                        const hrs = Math.floor(mins / 60);
                        if (hrs < 24) return `${hrs}h ago`;
                        const days = Math.floor(hrs / 24);
                        if (days === 1) return 'Yesterday';
                        return `${days}d ago`;
                      })();
                      const isCommentaryExpanded = expandedCommentary[item.id];
                      return (
                        <View
                          key={item.id || item.slug}
                          style={{ backgroundColor: signalCardBg, borderRadius: 12, borderWidth: 1, borderColor: isDarkMode ? '#222' : 'rgba(0,0,0,0.08)', overflow: 'hidden' }}
                        >
                          {item.image_url ? (
                            <View style={{ backgroundColor: '#1a1a1a', borderTopLeftRadius: 12, borderTopRightRadius: 12 }}>
                              <Image source={{ uri: item.image_url, cache: 'force-cache' }} style={{ width: '100%', height: 200 }} resizeMode="cover" />
                            </View>
                          ) : null}
                          <View style={{ padding: 14 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                              {item.category ? (
                                <View style={{ backgroundColor: catColor + '22', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 }}>
                                  <Text style={{ color: catColor, fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 }}>{(item.category || '').replace(/_/g, ' ')}</Text>
                                </View>
                              ) : <View />}
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                <Text style={{ color: colors.muted, fontSize: 11 }}>{item.source ? item.source.replace(/_/g, ' ') : ''} · {timeAgo}</Text>
                                <TouchableOpacity
                                  onPress={() => handleShareArticle(item)}
                                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                >
                                  <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
                                    <Path d="M12 2L12 15" stroke="#666" strokeWidth="2" strokeLinecap="round" />
                                    <Path d="M8.5 7.5L12 4L15.5 7.5" stroke="#666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    <Path d="M20 14V18C20 19.1046 19.1046 20 18 20H6C4.89543 20 4 19.1046 4 18V14" stroke="#666" strokeWidth="2" strokeLinecap="round" />
                                  </Svg>
                                </TouchableOpacity>
                              </View>
                            </View>
                            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: 4 }}>{item.title}</Text>
                            {item.troy_one_liner ? (
                                <Text style={{ color: '#C9A84C', fontSize: 13, fontStyle: 'italic', lineHeight: 18 }}>{item.troy_one_liner}</Text>
                            ) : null}

                            {/* Troy commentary — see more / see less */}
                            {item.troy_commentary ? (
                              <View style={{ marginTop: 8 }}>
                                <Text style={{ color: isDarkMode ? '#ccc' : colors.text, fontSize: 14, lineHeight: 20 }} numberOfLines={isCommentaryExpanded ? undefined : 2}>{item.troy_commentary}</Text>
                                <TouchableOpacity onPress={() => setExpandedCommentary(prev => ({ ...prev, [item.id]: !prev[item.id] }))} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                                  <Text style={{ color: '#C9A84C', fontSize: 13, fontWeight: '600', marginTop: 4 }}>{isCommentaryExpanded ? 'see less' : 'see more'}</Text>
                                </TouchableOpacity>
                              </View>
                            ) : null}

                            {/* Social bar — views, likes, share */}
                            {(() => {
                              const likeState = likedArticles[item.id];
                              const viewCount = item.view_count || 0;
                              const likeCount = likeState ? likeState.count : (item.like_count || 0);
                              const isLiked = likeState ? likeState.liked : false;
                              return (
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 8 }}>
                                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                                      <Path d="M1 12C1 12 5 4 12 4C19 4 23 12 23 12C23 12 19 20 12 20C5 20 1 12 1 12Z" stroke={colors.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                      <Circle cx="12" cy="12" r="3" stroke={colors.muted} strokeWidth="2" />
                                    </Svg>
                                    <Text style={{ color: colors.muted, fontSize: 12 }}>{viewCount}</Text>
                                  </View>
                                  <TouchableOpacity onPress={() => toggleArticleLike(item.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                    <Svg width={14} height={14} viewBox="0 0 24 24" fill={isLiked ? '#E8432A' : 'none'}>
                                      <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" stroke={isLiked ? '#E8432A' : colors.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    </Svg>
                                    <Text style={{ color: isLiked ? '#E8432A' : colors.muted, fontSize: 12 }}>{likeCount}</Text>
                                  </TouchableOpacity>
                                  <TouchableOpacity onPress={() => handleShareArticle(item)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                                      <Path d="M12 2L12 15" stroke={colors.muted} strokeWidth="2" strokeLinecap="round" />
                                      <Path d="M8.5 7.5L12 4L15.5 7.5" stroke={colors.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                      <Path d="M20 14V18C20 19.1046 19.1046 20 18 20H6C4.89543 20 4 19.1046 4 18V14" stroke={colors.muted} strokeWidth="2" strokeLinecap="round" />
                                    </Svg>
                                  </TouchableOpacity>
                                </View>
                              );
                            })()}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Loading state */}
              {stackSignalArticles.length === 0 && stackSignalDaily && (
                <View style={{ gap: 12, paddingHorizontal: 16 }}>
                  {[1, 2, 3].map(i => (
                    <View key={i} style={{ backgroundColor: signalCardBg, borderRadius: 12, borderWidth: 1, borderColor: signalCardBorder, overflow: 'hidden' }}>
                      <View style={{ width: '100%', aspectRatio: 16/9, backgroundColor: isDarkMode ? '#222' : '#eee' }} />
                      <View style={{ padding: 14 }}>
                        <View style={{ width: 60, height: 10, backgroundColor: isDarkMode ? '#222' : '#ddd', borderRadius: 4, marginBottom: 10 }} />
                        <View style={{ width: '90%', height: 14, backgroundColor: isDarkMode ? '#222' : '#ddd', borderRadius: 4, marginBottom: 8 }} />
                        <View style={{ width: '70%', height: 11, backgroundColor: isDarkMode ? '#1a1a1a' : '#eee', borderRadius: 4 }} />
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {/* Footer */}
              <View style={{ alignItems: 'center', paddingVertical: 24, marginBottom: 20 }}>
                <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, opacity: 0.6 }}>Powered by Troy — TroyStack</Text>
              </View>
            </View>
          );
        })()}

        <View style={{ height: (currentScreen === 'Settings' || currentScreen === 'Analytics' || currentScreen === 'StackSignal') ? 300 : 100 }} />

      </ScrollView>
      )}

      {/* Voice Timings — debug panel (rendered outside ScrollView) */}
      {currentScreen === 'VoiceTimings' && <VoiceTimingsScreen />}

      {/* Lifecycle Log — debug panel (rendered outside ScrollView) */}
      {currentScreen === 'LifecycleLog' && <LifecycleLogScreen />}

      {/* Troy Tab — Inline Chat (rendered outside ScrollView) */}
      {currentScreen === 'TroyChat' && (
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? (insets.top + 68) : 0}>
            {/* Message List */}
            <FlatList
              ref={troyFlatListRef}
              data={troyMessages}
              keyExtractor={(item, index) => item.id || `msg-${index}`}
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16, flexGrow: 1 }}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
              onContentSizeChange={() => {
                troyFlatListRef.current?.scrollToEnd({ animated: true });
              }}
              ListEmptyComponent={
                !troyLoading ? (
                  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 }}>
                    <Image source={TROY_AVATAR} style={{ width: 64, height: 64, borderRadius: 32 }} />
                    <Text style={{ color: '#fff', fontSize: 18, fontWeight: '600', marginTop: 16 }}>Ask Troy anything</Text>
                    <Text style={{ color: '#999', fontSize: 14, marginTop: 8, textAlign: 'center', lineHeight: 20 }}>
                      {supabaseUser
                        ? <>Your personal stack analyst. I know your stack{'\n'}and can help you make smarter decisions.</>
                        : <>Your stack analyst. Ask about prices,{'\n'}the ratio or what's moving the market.</>}
                    </Text>
                    <View style={{ marginTop: 24, gap: 10, alignSelf: 'stretch', paddingHorizontal: 16 }}>
                      {/* Rotates once a day. A guest's stack and brief aren't on the server, so a guest gets market questions. */}
                      {troyStarters({
                        signedIn: !!supabaseUser,
                        heldMetals: heldMetalsOf({ gold: goldItems, silver: silverItems, platinum: platinumItems, palladium: palladiumItems }),
                      }).map((chip) => (
                        <TouchableOpacity
                          key={chip.label}
                          style={{
                            backgroundColor: 'rgba(212,168,67,0.08)',
                            borderRadius: 16,
                            paddingVertical: 10,
                            paddingHorizontal: 14,
                            borderWidth: 1,
                            borderColor: 'rgba(212,168,67,0.2)',
                            alignSelf: 'flex-start',
                          }}
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            if (chip.action === 'brief') {
                              fetchAndShowDailyBrief();
                            } else if (chip.action === 'scan') {
                              const scanPicker = fitAlertButtons(scanPickerButtons(performScan), Platform.OS);
                              Alert.alert('Scan Receipt', SCAN_SOURCE_MESSAGE, scanPicker.buttons, scanPicker.options);
                            } else {
                              sendTroyMessage(chip.text);
                            }
                          }}
                        >
                          <Text style={{ color: '#D4A843', fontSize: 13 }}>{chip.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                ) : null
              }
              renderItem={({ item }) => {
                const anim = messageAnimsRef.current.get(item.id);
                const animStyle = anim ? {
                  opacity: anim,
                  transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
                } : {};
                return (
                <Animated.View style={[bubbleFrame(item.role), animStyle]}>
                  {item.role === 'assistant' && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                      <Image source={TROY_AVATAR} style={{ width: 20, height: 20, borderRadius: 10 }} />
                      <Text style={{ color: '#C9A84C', fontSize: 12, fontWeight: '600', marginLeft: 6 }}>Troy</Text>
                    </View>
                  )}
                  <View style={{
                    backgroundColor: item.role === 'user' ? '#C9A84C' : '#1a1a1a',
                    borderRadius: 16,
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                    borderTopRightRadius: item.role === 'user' ? 4 : 16,
                    borderTopLeftRadius: item.role === 'assistant' ? 4 : 16,
                  }}>
                    {item.role === 'user' ? (
                      <Text style={{ color: '#000', fontSize: 15, lineHeight: 22 }}>{item.content}</Text>
                    ) : (
                      <Markdown style={TROY_MARKDOWN_STYLE}>{plainDashes(item.content)}</Markdown>
                    )}
                    {/* Inline rich content card — renders inside the bubble */}
                    {item.role === 'assistant' && item.preview && renderInlineCard(item.preview, openPreview)}
                  </View>
                  {/* Preview button — only for types that need the bottom sheet */}
                  {item.role === 'assistant' && item.preview && shouldShowPreviewButton(item.preview) && (
                    <TouchableOpacity
                      onPress={() => openPreview(item.preview)}
                      style={{
                        flexDirection: 'row', alignItems: 'center',
                        marginTop: 8, paddingVertical: 6, paddingHorizontal: 12,
                        backgroundColor: 'rgba(218, 165, 32, 0.1)',
                        borderRadius: 8, alignSelf: 'flex-start',
                      }}
                    >
                      <Text style={{ color: '#DAA520', fontSize: 14, fontWeight: '600' }}>
                        {getPreviewLabel(item.preview)}
                      </Text>
                      <Text style={{ color: '#DAA520', fontSize: 14, marginLeft: 6 }}>→</Text>
                    </TouchableOpacity>
                  )}
                  {/* Troy Voice pause, resume or listen per message, and Report */}
                  {item.role === 'assistant' && (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {!!replyTimeLabel(item.created_at) && (
                      <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 6, paddingLeft: 4, paddingRight: 4 }}>{replyTimeLabel(item.created_at)}</Text>
                    )}
                    <TouchableOpacity
                      onPress={async () => {
                        if (playingMessageId === item.id && !isPaused) {
                          try { await TrackPlayer.pause(); } catch {}
                          setIsPaused(true);
                        } else if (playingMessageId === item.id && isPaused) {
                          try { await TrackPlayer.play(); } catch {}
                          setIsPaused(false);
                        } else {
                          await stopTroyAudio();
                          playTroyVoice(item.content, item.id);
                        }
                      }}
                      style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, paddingVertical: 4, paddingHorizontal: 8 }}
                    >
                      {playingMessageId === item.id && !isPaused ? (
                        <Text style={{ color: '#DAA520', fontSize: 13 }}>❚❚ Pause</Text>
                      ) : playingMessageId === item.id && isPaused ? (
                        <Text style={{ color: '#DAA520', fontSize: 13 }}>▶ Resume</Text>
                      ) : (
                        <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>▶ Listen</Text>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => reportTroyReply(item)}
                      accessibilityLabel="Report this reply"
                      style={{ marginTop: 6, paddingVertical: 4, paddingHorizontal: 8 }}
                    >
                      <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>⚑ Report</Text>
                    </TouchableOpacity>
                    </View>
                  )}
                </Animated.View>
              );
              }}
            />

            {/* Typing Indicator */}
            {troyLoading && troyMessages.length > 0 && (
              <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Image source={TROY_AVATAR} style={{ width: 20, height: 20, borderRadius: 10 }} />
                  <Text style={{ color: '#999', fontSize: 13, marginLeft: 6, fontStyle: 'italic' }}>Troy is thinking...</Text>
                </View>
              </View>
            )}

            {/* Suggestion Chips — compact horizontal pills above input */}
            {troyMessages.length === 0 && !troyLoading && (
              <View style={{ height: 44, borderTopWidth: 1, borderTopColor: '#1a1a1a', backgroundColor: '#000' }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center', paddingHorizontal: 12, gap: 8, height: 44 }}>
                  {[
                    { label: "Today's Brief", action: 'brief' },
                    { label: 'My stack', action: 'send', text: "How's my stack performing?" },
                    { label: 'Ratio', action: 'send', text: 'Analyze my gold-to-silver ratio' },
                    { label: 'Buying power', action: 'send', text: "What can my stack buy in real terms? Show me purchasing power." },
                    { label: 'Scan receipt', action: 'scan' },
                  ].map((chip, i) => (
                    <TouchableOpacity
                      key={i}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        if (chip.action === 'brief') fetchAndShowDailyBrief();
                        else if (chip.action === 'scan') {
                          const scanPicker = fitAlertButtons(scanPickerButtons(performScan), Platform.OS);
                          Alert.alert('Scan Receipt', SCAN_SOURCE_MESSAGE, scanPicker.buttons, scanPicker.options);
                        }
                        else sendTroyMessage(chip.text);
                      }}
                      style={{ backgroundColor: '#1a1a1a', borderRadius: 14, height: 30, paddingHorizontal: 10, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }}
                    >
                      <Text style={{ color: '#d4d4d8', fontSize: 12 }}>{chip.label}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Input Bar */}
            <View style={{
              flexDirection: 'row',
              alignItems: 'flex-end',
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderTopWidth: troyMessages.length === 0 && !troyLoading ? 0 : 1,
              borderTopColor: '#1a1a1a',
              backgroundColor: '#000',
            }}>
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  const addSheet = fitAlertButtons([
                    { text: 'Take a Photo', onPress: () => performScan('camera') },
                    { text: 'Choose Photo', onPress: () => performScan('gallery') },
                    { text: 'Import Spreadsheet', onPress: () => importSpreadsheet() },
                    { text: 'Cancel', style: 'cancel' },
                  ], Platform.OS);
                  Alert.alert('Add to your stack', SCAN_AI_NOTE, addSheet.buttons, addSheet.options);
                }}
                style={{
                  width: 32, height: 32, borderRadius: 16,
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  justifyContent: 'center', alignItems: 'center',
                  marginRight: 8, marginBottom: 2,
                }}
              >
                <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 20, lineHeight: 22 }}>+</Text>
              </TouchableOpacity>
              <TextInput
                style={{
                  flex: 1,
                  backgroundColor: '#1a1a1a',
                  borderRadius: 20,
                  paddingHorizontal: 16,
                  paddingTop: 10,
                  paddingBottom: 10,
                  color: '#fff',
                  fontSize: 15,
                  maxHeight: 100,
                }}
                placeholder="Ask Troy..."
                placeholderTextColor="#666"
                value={troyInputText}
                onChangeText={setTroyInputText}
                maxLength={supabaseUser ? undefined : GUEST_MESSAGE_MAX}
                multiline={true}
                textAlignVertical="top"
                returnKeyType="default"
                blurOnSubmit={false}
                autoCorrect={true}
                spellCheck={true}
                autoCapitalize="sentences"
              />
              {/* Right button: 4 states — stop generation | stop speaking | send | mic */}
              {troyLoading ? (
                <TouchableOpacity
                  onPress={stopTroyGeneration}
                  style={{ marginLeft: 8, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center' }}
                >
                  <View style={{ width: 14, height: 14, backgroundColor: '#fff', borderRadius: 2 }} />
                </TouchableOpacity>
              ) : playingMessageId ? (
                <TouchableOpacity
                  onPress={stopTroyAudio}
                  style={{ marginLeft: 8, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(218,165,32,0.2)', justifyContent: 'center', alignItems: 'center' }}
                >
                  <View style={{ width: 14, height: 14, backgroundColor: '#DAA520', borderRadius: 2 }} />
                </TouchableOpacity>
              ) : troyInputText.trim() ? (
                <TouchableOpacity
                  onPress={() => sendTroyMessage()}
                  style={{ marginLeft: 8, width: 36, height: 36, borderRadius: 18, backgroundColor: '#C9A84C', justifyContent: 'center', alignItems: 'center' }}
                >
                  <Text style={{ color: '#000', fontSize: 16, fontWeight: '700' }}>{'\u2191'}</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={isRecording ? stopVoiceRecording : voiceState === 'transcribing' ? undefined : startVoiceRecording}
                  disabled={voiceState === 'transcribing'}
                  style={{ marginLeft: 8, width: 36, height: 36, borderRadius: 18, backgroundColor: isRecording ? '#EF4444' : voiceState === 'transcribing' ? '#DAA520' : 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center' }}
                >
                  {isRecording ? (
                    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                      <Path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      <Path d="M19 10v2a7 7 0 01-14 0v-2" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  ) : voiceState === 'transcribing' ? (
                    <ActivityIndicator size="small" color="#000" />
                  ) : (
                    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                      <Path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" stroke="rgba(255,255,255,0.5)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      <Path d="M19 10v2a7 7 0 01-14 0v-2" stroke="rgba(255,255,255,0.5)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      <Path d="M12 19v4M8 23h8" stroke="rgba(255,255,255,0.5)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </KeyboardAvoidingView>

          {/* Troy conversation sidebar removed — now in drawer sidebar */}
        </View>
      )}

      {/* ===== NOTIFICATIONS SETTINGS SUB-PAGE ===== */}
      {settingsSubPage === 'notifications' && (
        <View {...notificationsSwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSettingsSubPage(null); }} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>Notifications</Text>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
              {(() => {
                const grpBg = isDarkMode ? '#1c1c1e' : '#ffffff';
                const sepColor = isDarkMode ? '#38383a' : '#c6c6c8';
                const notifSwitchTrack = { false: isDarkMode ? '#39393d' : '#e9e9eb', true: '#34c759' };
                const notifSwitchBg = isDarkMode ? '#39393d' : '#e9e9eb';
                const renderNotifRow = (prefKey, label, description, { isFirst, isLast, indented, disabled } = {}) => (
                  <View key={prefKey} style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: grpBg,
                    paddingVertical: 12,
                    paddingHorizontal: 16,
                    paddingLeft: indented ? 40 : 16,
                    minHeight: 44,
                    opacity: disabled ? 0.4 : 1,
                    ...(isFirst ? { borderTopLeftRadius: 10, borderTopRightRadius: 10 } : {}),
                    ...(isLast ? { borderBottomLeftRadius: 10, borderBottomRightRadius: 10 } : {}),
                  }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{label}</Text>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginTop: 2 }}>{description}</Text>
                    </View>
                    <Switch
                      value={notifPrefs[prefKey]}
                      onValueChange={(value) => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        saveNotifPref(prefKey, value);
                      }}
                      trackColor={notifSwitchTrack}
                      thumbColor="#fff"
                      ios_backgroundColor={notifSwitchBg}
                      disabled={disabled}
                    />
                  </View>
                );
                const Sep = () => (<View style={{ backgroundColor: grpBg }}><View style={{ height: 0.5, backgroundColor: sepColor, marginLeft: 16 }} /></View>);
                return (
                  <>
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.small, fontWeight: '600', textTransform: 'uppercase', marginLeft: 16, marginTop: 8, marginBottom: 6 }}>Troy's Notifications</Text>
                    <View style={{ borderRadius: 10, overflow: 'hidden' }}>
                      {renderNotifRow('daily_brief', "Your Daily Brief", "Troy's morning market briefing", { isFirst: true })}
                      <Sep />
                      {renderNotifRow('price_alerts', 'Price Alerts', 'Triggered when your price targets are hit', { isLast: true })}
                    </View>

                    <Text style={{ color: colors.muted, fontSize: scaledFonts.small, fontWeight: '600', textTransform: 'uppercase', marginLeft: 16, marginTop: 24, marginBottom: 6 }}>COMEX Vault Alerts</Text>
                    <View style={{ borderRadius: 10, overflow: 'hidden' }}>
                      {renderNotifRow('comex_alerts', 'All Vault Changes', 'Coming soon', { isFirst: true, isLast: true, disabled: true })}
                    </View>
                  </>
                );
              })()}
            </ScrollView>
          </SafeAreaView>
        </View>
      )}

      {/* ===== APPEARANCE SETTINGS SUB-PAGE ===== */}
      {settingsSubPage === 'appearance' && (
        <View {...appearanceSwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSettingsSubPage(null); }} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>Appearance</Text>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
              <View style={{ borderRadius: 10, overflow: 'hidden', marginTop: 8 }}>
                <View style={{
                  backgroundColor: isDarkMode ? '#1c1c1e' : '#ffffff',
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderRadius: 10,
                }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {[
                      { key: 'dark', label: 'Dark', icon: '🌙' },
                      { key: 'light', label: 'Light', icon: '☀️' },
                      { key: 'system', label: 'Auto', icon: '⚙️' },
                    ].map((option) => (
                      <TouchableOpacity
                        key={option.key}
                        style={{
                          flex: 1,
                          paddingVertical: 10,
                          paddingHorizontal: 8,
                          borderRadius: 8,
                          backgroundColor: themePreference === option.key
                            ? (isDarkMode ? '#48484a' : '#e5e5ea')
                            : 'transparent',
                          alignItems: 'center',
                        }}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          changeTheme(option.key);
                        }}
                      >
                        <Text style={{ fontSize: 20, marginBottom: 4 }}>{option.icon}</Text>
                        <Text style={{
                          color: themePreference === option.key ? colors.text : colors.muted,
                          fontWeight: themePreference === option.key ? '600' : '400',
                          fontSize: scaledFonts.small,
                        }}>
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>
              <Text style={{ color: isDarkMode ? '#8e8e93' : '#6d6d72', fontSize: scaledFonts.small, marginTop: 8, marginLeft: 16, marginRight: 16, lineHeight: 18 }}>{themePreference === 'system' ? 'Follows your iOS appearance settings' : `${themePreference === 'dark' ? 'Dark' : 'Light'} mode enabled`}</Text>
            </ScrollView>
          </SafeAreaView>
        </View>
      )}

      {/* ===== DISPLAY SETTINGS SUB-PAGE ===== */}
      {settingsSubPage === 'display' && (
        <View {...displaySwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSettingsSubPage(null); }} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>Display</Text>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
              {(() => {
                const grpBg = isDarkMode ? '#1c1c1e' : '#ffffff';
                const sepColor = isDarkMode ? '#38383a' : '#c6c6c8';
                const Sep = () => (<View style={{ backgroundColor: grpBg }}><View style={{ height: 0.5, backgroundColor: sepColor, marginLeft: 16 }} /></View>);
                return (
                  <View style={{ borderRadius: 10, overflow: 'hidden', marginTop: 8 }}>
                    {/* Large Text */}
                    <View style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: grpBg,
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      minHeight: 44,
                      borderTopLeftRadius: 10,
                      borderTopRightRadius: 10,
                    }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>Large Text</Text>
                        <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginTop: 2 }}>Increase font sizes throughout the app</Text>
                      </View>
                      <Switch
                        value={largeText}
                        onValueChange={(value) => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          toggleLargeText(value);
                        }}
                        trackColor={{ false: isDarkMode ? '#39393d' : '#e9e9eb', true: '#34c759' }}
                        thumbColor="#fff"
                        ios_backgroundColor={isDarkMode ? '#39393d' : '#e9e9eb'}
                      />
                    </View>
                    <Sep />
                    {/* Widget Hide Values */}
                    <View style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: grpBg,
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      minHeight: 44,
                      borderBottomLeftRadius: 10,
                      borderBottomRightRadius: 10,
                    }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>Hide Values on Widget</Text>
                        <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginTop: 2 }}>Show dots instead of dollar amounts</Text>
                      </View>
                      <Switch
                        value={hideWidgetValues}
                        onValueChange={(value) => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setHideWidgetValues(value);
                          AsyncStorage.setItem('stack_hide_widget_values', value ? 'true' : 'false');
                        }}
                        trackColor={{ false: isDarkMode ? '#39393d' : '#e9e9eb', true: '#34c759' }}
                        thumbColor="#fff"
                        ios_backgroundColor={isDarkMode ? '#39393d' : '#e9e9eb'}
                      />
                    </View>
                  </View>
                );
              })()}

              {/* Second currency for Today's total */}
              <Text style={{ color: isDarkMode ? '#8e8e93' : '#6d6d72', fontSize: scaledFonts.small, marginTop: 28, marginBottom: 8, marginLeft: 16, textTransform: 'uppercase', letterSpacing: 0.5 }}>Also show value in</Text>
              <View style={{ backgroundColor: isDarkMode ? '#1c1c1e' : '#ffffff', borderRadius: 10, padding: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {[{ code: null, label: 'Off' }, ...CURRENCIES.map((c) => ({ code: c.code, label: c.code }))].map((option) => {
                  const picked = displayCurrency === option.code;
                  return (
                    <TouchableOpacity
                      key={option.code || 'off'}
                      accessibilityRole="button"
                      accessibilityState={{ selected: picked }}
                      accessibilityLabel={option.code ? CURRENCIES.find((c) => c.code === option.code).name : 'US dollars only'}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        changeDisplayCurrency(option.code);
                      }}
                      style={{
                        paddingVertical: 8,
                        paddingHorizontal: 12,
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: picked ? '#C9A84C' : (isDarkMode ? '#38383a' : '#c6c6c8'),
                        backgroundColor: picked ? 'rgba(201,168,76,0.15)' : 'transparent',
                      }}
                    >
                      <Text style={{ color: picked ? '#C9A84C' : colors.text, fontSize: scaledFonts.small, fontWeight: picked ? '600' : '400' }}>{option.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={{ color: isDarkMode ? '#8e8e93' : '#6d6d72', fontSize: scaledFonts.small, marginTop: 8, marginLeft: 16, marginRight: 16, lineHeight: 18 }}>
                Today adds your stack's value in this currency at the European Central Bank's daily rate, from frankfurter.dev. Nothing from your stack is sent. Prices, costs and gains stay in US dollars.
              </Text>
            </ScrollView>
          </SafeAreaView>
        </View>
      )}

      {/* ===== EXPORT & BACKUP SETTINGS SUB-PAGE ===== */}
      {settingsSubPage === 'exportBackup' && (
        <View {...exportSwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSettingsSubPage(null); }} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>Export & Backup</Text>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
              {(() => {
                const grpBg = isDarkMode ? '#1c1c1e' : '#ffffff';
                const sepColor = isDarkMode ? '#38383a' : '#c6c6c8';
                const chevColor = isDarkMode ? '#48484a' : '#c7c7cc';
                const Sep = () => (<View style={{ backgroundColor: grpBg }}><View style={{ height: 0.5, backgroundColor: sepColor, marginLeft: 16 }} /></View>);
                const Row = ({ label, onPress, isFirst, isLast }) => (
                  <TouchableOpacity
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: grpBg,
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      minHeight: 44,
                      borderTopLeftRadius: isFirst ? 10 : 0,
                      borderTopRightRadius: isFirst ? 10 : 0,
                      borderBottomLeftRadius: isLast ? 10 : 0,
                      borderBottomRightRadius: isLast ? 10 : 0,
                    }}
                    onPress={onPress}
                    activeOpacity={0.6}
                  >
                    <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{label}</Text>
                    <Text style={{ color: chevColor, fontSize: scaledFonts.large, fontWeight: '600' }}>›</Text>
                  </TouchableOpacity>
                );
                return (
                  <>
                    <View style={{ borderRadius: 10, overflow: 'hidden', marginTop: 8 }}>
                      <Row label="Export to Backup" onPress={createBackup} isFirst={true} isLast={false} />
                      <Sep />
                      <Row label="Restore from Backup" onPress={restoreBackup} isFirst={false} isLast={false} />
                      <Sep />
                      <Row label="Export as CSV" onPress={exportCSV} isFirst={false} isLast={false} />
                      <Sep />
                      <TouchableOpacity onPress={requestLedgerExport} style={{ backgroundColor: grpBg, paddingVertical: 12, paddingHorizontal: 16, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomLeftRadius: 10, borderBottomRightRadius: 10 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                            <Path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke={colors.gold} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <Path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3" stroke={colors.gold} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </Svg>
                          <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>Export Stack Ledger</Text>
                          <View style={{ backgroundColor: 'rgba(201,168,76,0.2)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginLeft: 4 }}>
                            <Text style={{ color: colors.gold, fontSize: 9, fontWeight: '700', letterSpacing: 0.5 }}>GOLD</Text>
                          </View>
                        </View>
                        <Text style={{ color: colors.muted, fontSize: 18 }}>›</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={{ color: isDarkMode ? '#8e8e93' : '#6d6d72', fontSize: scaledFonts.small, marginTop: 8, marginLeft: 16, marginRight: 16, lineHeight: 18 }}>Backups include all holdings and settings. Export to Files, iCloud Drive, or any storage.</Text>

                    {/* Clear All Data */}
                    <View style={{ marginTop: 40 }}>
                      <View style={{ borderRadius: 10, overflow: 'hidden' }}>
                        <TouchableOpacity
                          style={{
                            backgroundColor: grpBg,
                            paddingVertical: 12,
                            paddingHorizontal: 16,
                            minHeight: 44,
                            borderRadius: 10,
                            alignItems: 'center',
                          }}
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                            Alert.alert(
                              'Clear All Data',
                              clearDataPrompt(!!supabaseUser),
                              [
                                { text: 'Cancel', style: 'cancel' },
                                {
                                  text: 'Continue',
                                  style: 'destructive',
                                  onPress: () => {
                                    Alert.prompt(
                                      'This cannot be undone',
                                      'Type DELETE to confirm.',
                                      [
                                        { text: 'Cancel', style: 'cancel' },
                                        {
                                          text: 'Clear Everything',
                                          style: 'destructive',
                                          onPress: (text) => {
                                            if (text === 'DELETE') {
                                              clearAllData();
                                            } else {
                                              Alert.alert('Not deleted', 'You must type DELETE exactly to confirm.');
                                            }
                                          },
                                        },
                                      ],
                                      'plain-text',
                                      '',
                                      'default'
                                    );
                                  },
                                },
                              ]
                            );
                          }}
                        >
                          <Text style={{ color: '#FF3B30', fontSize: scaledFonts.normal }}>Clear All Data</Text>
                        </TouchableOpacity>
                      </View>
                      <Text style={{ color: isDarkMode ? '#8e8e93' : '#6d6d72', fontSize: scaledFonts.small, marginTop: 8, marginLeft: 16, marginRight: 16, lineHeight: 18 }}>This will permanently delete all holdings, settings, and preferences. This action cannot be undone.</Text>
                    </View>
                  </>
                );
              })()}
            </ScrollView>
          </SafeAreaView>
        </View>
      )}

      {/* ===== ADVANCED SETTINGS SUB-PAGE ===== */}
      {settingsSubPage === 'advanced' && (
        <View {...advancedSwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSettingsSubPage(null); }} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>Advanced</Text>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
              {supabaseUser && (
                <>
                  <Text style={{ color: isDarkMode ? '#8e8e93' : '#6d6d72', fontSize: scaledFonts.small, fontWeight: '400', textTransform: 'uppercase', marginBottom: 8, marginTop: 24, marginLeft: 16, letterSpacing: 0.5 }}>Support</Text>
                  <View style={{ borderRadius: 10, overflow: 'hidden' }}>
                    <TouchableOpacity
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: isDarkMode ? '#1c1c1e' : '#ffffff',
                        paddingVertical: 12,
                        paddingHorizontal: 16,
                        minHeight: 44,
                        borderRadius: 10,
                      }}
                      onPress={() => {
                        Clipboard.setString(supabaseUser.id);
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                        Alert.alert('Copied', 'Support ID copied to clipboard');
                      }}
                    >
                      <View style={{ flex: 1, marginRight: 12 }}>
                        <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>Support ID</Text>
                        <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', marginTop: 4 }} numberOfLines={1}>{supabaseUser.id}</Text>
                      </View>
                      <Text style={{ color: '#007AFF', fontSize: scaledFonts.small }}>Copy</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={{ color: isDarkMode ? '#8e8e93' : '#6d6d72', fontSize: scaledFonts.small, marginTop: 8, marginLeft: 16, marginRight: 16, lineHeight: 18 }}>Share this ID with support when requesting help.</Text>
                </>
              )}
            </ScrollView>
          </SafeAreaView>
        </View>
      )}

      {/* ===== THE STACK SIGNAL FULL-SCREEN PAGE ===== */}
      {showStackSignal && (
        <View {...stackSignalSwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => setShowStackSignal(false)} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <StackSignalIcon size={20} color="#C9A84C" />
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1, marginLeft: 8 }}>The Stack Signal</Text>
              {stackSignalDaily && stackSignalDaily.title ? (
                <TouchableOpacity
                  onPress={() => handleShareArticle(stackSignalDaily)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  style={{ padding: 4 }}
                >
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                    <Path d="M12 2L12 15" stroke="#C9A84C" strokeWidth="2" strokeLinecap="round" />
                    <Path d="M8.5 7.5L12 4L15.5 7.5" stroke="#C9A84C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <Path d="M20 14V18C20 19.1046 19.1046 20 18 20H6C4.89543 20 4 19.1046 4 18V14" stroke="#C9A84C" strokeWidth="2" strokeLinecap="round" />
                  </Svg>
                </TouchableOpacity>
              ) : null}
            </View>

            {stackSignalLoading && !stackSignalRefreshing ? (
              /* Loading skeleton */
              <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
                {/* Daily card skeleton */}
                <View style={{ borderRadius: 12, borderWidth: 1, borderColor: 'rgba(201,168,76,0.3)', padding: 16, marginBottom: 16 }}>
                  <View style={{ width: 140, height: 12, backgroundColor: '#222', borderRadius: 4, marginBottom: 12 }} />
                  <View style={{ width: '100%', aspectRatio: 16/9, backgroundColor: '#222', borderRadius: 8, marginBottom: 12 }} />
                  <View style={{ width: '80%', height: 14, backgroundColor: '#222', borderRadius: 4, marginBottom: 8 }} />
                  <View style={{ width: '60%', height: 12, backgroundColor: '#1a1a1a', borderRadius: 4 }} />
                </View>
                {/* Article skeletons */}
                {[1, 2, 3].map(i => (
                  <View key={i} style={{ backgroundColor: '#111', borderRadius: 12, marginBottom: 12, overflow: 'hidden' }}>
                    <View style={{ width: '100%', aspectRatio: 16/9, backgroundColor: '#222' }} />
                    <View style={{ padding: 14 }}>
                      <View style={{ width: 60, height: 10, backgroundColor: '#222', borderRadius: 4, marginBottom: 10 }} />
                      <View style={{ width: '90%', height: 14, backgroundColor: '#222', borderRadius: 4, marginBottom: 8 }} />
                      <View style={{ width: '70%', height: 11, backgroundColor: '#1a1a1a', borderRadius: 4 }} />
                    </View>
                  </View>
                ))}
              </ScrollView>
            ) : stackSignalArticles.length === 0 && !stackSignalDaily ? (
              /* Empty state */
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }}>
                <Image source={TROY_AVATAR} style={{ width: 48, height: 48, borderRadius: 24 }} />
                <Text style={{ color: '#999', fontSize: 15, textAlign: 'center', marginTop: 16, lineHeight: 22 }}>Troy is monitoring the markets. The Stack Signal will arrive shortly.</Text>
              </View>
            ) : (
              /* Article feed */
              <FlatList
                data={stackSignalArticles.filter(a => !a.is_stack_signal)}
                keyExtractor={(item) => item.id?.toString() || item.slug}
                contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
                refreshControl={
                  <RefreshControl
                    refreshing={stackSignalRefreshing}
                    onRefresh={refreshStackSignal}
                    tintColor="#C9A84C"
                  />
                }
                onEndReached={loadMoreStackSignal}
                onEndReachedThreshold={0.3}
                ListHeaderComponent={() => {
                  /* Daily Synthesis Card */
                  const daily = stackSignalDaily;
                  return (
                    <View style={{ borderRadius: 12, borderWidth: 1, borderColor: '#C9A84C', backgroundColor: '#111', marginBottom: 20, overflow: 'hidden' }}>
                      {daily && daily.image_url ? (
                        <Image source={{ uri: daily.image_url, cache: 'force-cache' }} style={{ width: '100%', aspectRatio: 16/9 }} resizeMode="cover" />
                      ) : null}
                      <View style={{ padding: 16 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                          <StackSignalIcon size={12} color="#C9A84C" />
                          <Text style={{ color: '#C9A84C', fontSize: 11, fontWeight: '700', letterSpacing: 1.5 }}>THE STACK SIGNAL</Text>
                        </View>
                        <Text style={{ color: '#999', fontSize: 12, marginBottom: 10 }}>
                          {daily && daily.published_at
                            ? new Date(daily.published_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
                            : new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                        </Text>
                        {daily && daily.title ? (
                          <>
                            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 8 }}>{daily.title}</Text>
                            {daily.troy_one_liner ? (
                              <Text style={{ color: '#C9A84C', fontSize: 14, fontStyle: 'italic', marginBottom: 12, lineHeight: 20 }}>{daily.troy_one_liner}</Text>
                            ) : null}
                            {daily.troy_commentary ? (
                                <Markdown style={{
                                  body: { color: '#f5f5f5', fontSize: 15, lineHeight: 22 },
                                  paragraph: { marginTop: 0, marginBottom: 8 },
                                  strong: { fontWeight: '700' },
                                  em: { fontStyle: 'italic' },
                                  bullet_list: { marginTop: 2, marginBottom: 2 },
                                  ordered_list: { marginTop: 2, marginBottom: 2 },
                                  list_item: { marginTop: 1, marginBottom: 1 },
                                }}>{daily.troy_commentary}</Markdown>
                            ) : null}
                            {daily.sources && Array.isArray(daily.sources) && daily.sources.length > 0 ? (() => {
                              const seen = new Set();
                              const unique = daily.sources.filter(src => {
                                const key = src.name || src.url;
                                if (seen.has(key)) return false;
                                seen.add(key);
                                return true;
                              });
                              return (
                              <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#222' }}>
                                <Text style={{ color: '#666', fontSize: 11, fontWeight: '600', marginBottom: 6 }}>SOURCES</Text>
                                {unique.slice(0, 5).map((src, idx) => (
                                  <TouchableOpacity key={idx} onPress={() => Linking.openURL(src.url)} style={{ marginBottom: 4 }}>
                                    <Text style={{ color: '#4A90D9', fontSize: 13 }}>{src.name || src.url}</Text>
                                  </TouchableOpacity>
                                ))}
                                {unique.length > 5 && (
                                  <Text style={{ color: '#666', fontSize: 12, marginTop: 2 }}>and {unique.length - 5} more sources</Text>
                                )}
                              </View>
                              );
                            })() : null}
                          </>
                        ) : (
                          <Text style={{ color: '#666', fontSize: 14, fontStyle: 'italic' }}>Troy's daily synthesis arrives at 6:30 AM</Text>
                        )}
                      </View>
                    </View>
                  );
                }}
                renderItem={({ item }) => {
                  const isExpanded = expandedArticleId === item.id;
                  const categoryColors = {
                    price_action: '#C9A84C',
                    comex_vaults: '#E8432A',
                    central_banks: '#C9A84C',
                    macro: '#4A90D9',
                    supply: '#7B8D6F',
                    geopolitical: '#D4A574',
                    sentiment: '#9B59B6',
                    silver: '#C0C0C0',
                    gold: '#C9A84C',
                    mining: '#7B8D6F',
                    market_data: '#4A90D9',
                  };
                  const catColor = categoryColors[item.category] || '#C9A84C';
                  const timeAgo = (() => {
                    if (!item.published_at) return '';
                    const diff = Date.now() - new Date(item.published_at).getTime();
                    const mins = Math.floor(diff / 60000);
                    if (mins < 60) return `${mins}m ago`;
                    const hrs = Math.floor(mins / 60);
                    if (hrs < 24) return `${hrs}h ago`;
                    const days = Math.floor(hrs / 24);
                    if (days === 1) return 'Yesterday';
                    return `${days}d ago`;
                  })();
                  return (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        if (isExpanded) {
                          setExpandedArticleId(null);
                          return;
                        }
                        setExpandedArticleId(item.id);
                        // Record view once per session
                        if (!viewedArticlesRef.current.has(item.id)) {
                          viewedArticlesRef.current.add(item.id);
                          recordArticleView(item.id);
                        }
                        // Fetch like status
                        fetchArticleLikeStatus(item.id);
                      }}
                      style={{ backgroundColor: '#111', borderRadius: 12, marginBottom: 12, overflow: 'hidden' }}
                    >
                      {item.image_url ? (
                        <Image source={{ uri: item.image_url, cache: 'force-cache' }} style={{ width: '100%', aspectRatio: 16/9 }} resizeMode="cover" />
                      ) : null}
                      <View style={{ padding: 14 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                          {item.category ? (
                            <View style={{ backgroundColor: catColor + '22', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 }}>
                              <Text style={{ color: catColor, fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 }}>{(item.category || '').replace(/_/g, ' ')}</Text>
                            </View>
                          ) : <View />}
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                            <Text style={{ color: '#666', fontSize: 11 }}>{timeAgo}</Text>
                            <TouchableOpacity
                              onPress={() => handleShareArticle(item)}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
                                <Path d="M12 2L12 15" stroke="#666" strokeWidth="2" strokeLinecap="round" />
                                <Path d="M8.5 7.5L12 4L15.5 7.5" stroke="#666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <Path d="M20 14V18C20 19.1046 19.1046 20 18 20H6C4.89543 20 4 19.1046 4 18V14" stroke="#666" strokeWidth="2" strokeLinecap="round" />
                              </Svg>
                            </TouchableOpacity>
                          </View>
                        </View>
                        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700', marginBottom: 4 }}>{item.title}</Text>
                        {item.troy_one_liner ? (
                          <Text style={{ color: '#999', fontSize: 13, fontStyle: 'italic', lineHeight: 18 }} numberOfLines={isExpanded ? undefined : 2}>{item.troy_one_liner}</Text>
                        ) : null}

                        {/* Social bar — views, likes, share */}
                        {(() => {
                          const likeState = likedArticles[item.id];
                          const viewCount = item.view_count || 0;
                          const likeCount = likeState ? likeState.count : (item.like_count || 0);
                          const isLiked = likeState ? likeState.liked : false;
                          return (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 8 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                                  <Path d="M1 12C1 12 5 4 12 4C19 4 23 12 23 12C23 12 19 20 12 20C5 20 1 12 1 12Z" stroke="#666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                  <Circle cx="12" cy="12" r="3" stroke="#666" strokeWidth="2" />
                                </Svg>
                                <Text style={{ color: '#666', fontSize: 12 }}>{viewCount}</Text>
                              </View>
                              <TouchableOpacity onPress={() => toggleArticleLike(item.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                <Svg width={14} height={14} viewBox="0 0 24 24" fill={isLiked ? '#E8432A' : 'none'}>
                                  <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" stroke={isLiked ? '#E8432A' : '#666'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </Svg>
                                <Text style={{ color: isLiked ? '#E8432A' : '#666', fontSize: 12 }}>{likeCount}</Text>
                              </TouchableOpacity>
                              <TouchableOpacity onPress={() => handleShareArticle(item)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                                  <Path d="M12 2L12 15" stroke="#666" strokeWidth="2" strokeLinecap="round" />
                                  <Path d="M8.5 7.5L12 4L15.5 7.5" stroke="#666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                  <Path d="M20 14V18C20 19.1046 19.1046 20 18 20H6C4.89543 20 4 19.1046 4 18V14" stroke="#666" strokeWidth="2" strokeLinecap="round" />
                                </Svg>
                              </TouchableOpacity>
                            </View>
                          );
                        })()}

                        {isExpanded && (
                          <View style={{ marginTop: 12 }}>
                            {item.troy_commentary ? (
                                <Markdown style={{
                                  body: { color: '#f5f5f5', fontSize: 15, lineHeight: 22 },
                                  paragraph: { marginTop: 0, marginBottom: 8 },
                                  strong: { fontWeight: '700' },
                                  em: { fontStyle: 'italic' },
                                  bullet_list: { marginTop: 2, marginBottom: 2 },
                                  ordered_list: { marginTop: 2, marginBottom: 2 },
                                  list_item: { marginTop: 1, marginBottom: 1 },
                                }}>{item.troy_commentary}</Markdown>
                            ) : null}

                            {(item.gold_price_at_publish || item.silver_price_at_publish) ? (
                              <View style={{ flexDirection: 'row', gap: 12, marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#222' }}>
                                {item.gold_price_at_publish ? (
                                  <Text style={{ color: '#666', fontSize: 11 }}>Au ${Number(item.gold_price_at_publish).toLocaleString()}</Text>
                                ) : null}
                                {item.silver_price_at_publish ? (
                                  <Text style={{ color: '#666', fontSize: 11 }}>Ag ${Number(item.silver_price_at_publish).toFixed(2)}</Text>
                                ) : null}
                              </View>
                            ) : null}

                            {item.sources && Array.isArray(item.sources) && item.sources.length > 0 ? (() => {
                              const seen = new Set();
                              const unique = item.sources.filter(src => {
                                const key = src.name || src.url;
                                if (seen.has(key)) return false;
                                seen.add(key);
                                return true;
                              });
                              return (
                              <View style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#222' }}>
                                <Text style={{ color: '#666', fontSize: 11, fontWeight: '600', marginBottom: 6 }}>SOURCES</Text>
                                {unique.slice(0, 5).map((src, idx) => (
                                  <TouchableOpacity key={idx} onPress={() => Linking.openURL(src.url)} style={{ marginBottom: 4 }}>
                                    <Text style={{ color: '#4A90D9', fontSize: 13 }}>{src.name || src.url}</Text>
                                  </TouchableOpacity>
                                ))}
                                {unique.length > 5 && (
                                  <Text style={{ color: '#666', fontSize: 12, marginTop: 2 }}>and {unique.length - 5} more sources</Text>
                                )}
                              </View>
                              );
                            })() : null}

                            {/* Share button */}
                            <TouchableOpacity
                              onPress={() => handleShareArticle(item)}
                              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 14, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#333', backgroundColor: 'rgba(201,168,76,0.06)' }}
                            >
                              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" style={{ marginRight: 8 }}>
                                <Path d="M12 2L12 15" stroke="#C9A84C" strokeWidth="2" strokeLinecap="round" />
                                <Path d="M8.5 7.5L12 4L15.5 7.5" stroke="#C9A84C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <Path d="M20 14V18C20 19.1046 19.1046 20 18 20H6C4.89543 20 4 19.1046 4 18V14" stroke="#C9A84C" strokeWidth="2" strokeLinecap="round" />
                              </Svg>
                              <Text style={{ color: '#C9A84C', fontSize: 13, fontWeight: '600' }}>Share Article</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={() => (
                  <View style={{ alignItems: 'center', padding: 40 }}>
                    <Text style={{ color: '#666', fontSize: 14 }}>No articles yet</Text>
                  </View>
                )}
              />
            )}
          </SafeAreaView>
        </View>
      )}

      {/* ACCOUNT SCREEN */}
      {showAccountScreen && (
        <View {...accountSwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <AccountScreen
            apiBase={API_BASE_URL}
            onClose={() => setShowAccountScreen(false)}
            onSignOut={() => { deletedAccountRef.current = supabaseUser?.id || null; return performSignOut(); }}
            onSignOutTap={() => confirmSignOut()}
            hasGold={hasGold}
            hasLifetime={hasLifetimeAccess}
            colors={colors}
          />
        </View>
      )}

      {/* Benefits Screen */}
      {showBenefitsScreen && (
        <View {...benefitsSwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => setShowBenefitsScreen(false)} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>
                {hasLifetimeAccess ? 'Lifetime Benefits' : hasGold ? 'Gold Benefits' : 'Membership'}
              </Text>
            </View>
            <ScrollView style={{ flex: 1, padding: 16 }}>
            {/* Current plan header */}
            <View style={{ alignItems: 'center', paddingVertical: 24 }}>
              <Text style={{ fontSize: 48, marginBottom: 12 }}>{hasLifetimeAccess ? '💎' : hasGold ? '👑' : '🆓'}</Text>
              <Text style={{ color: colors.text, fontSize: scaledFonts.xlarge, fontWeight: '700', marginBottom: 4 }}>
                {hasLifetimeAccess ? 'Lifetime Member' : hasGold ? 'Gold Member' : 'Free Plan'}
              </Text>
              {hasLifetimeAccess && <Text style={{ color: colors.success, fontSize: scaledFonts.normal }}>Thank you for your support!</Text>}
            </View>

            {/* Free features - always shown */}
            <Text style={{ color: isDarkMode ? '#8e8e93' : '#6d6d72', fontSize: scaledFonts.small, fontWeight: '400', textTransform: 'uppercase', marginBottom: 8, marginLeft: 4, letterSpacing: 0.5 }}>
              {hasPaidAccess ? 'Included' : 'Free Features'}
            </Text>
            <View style={{ backgroundColor: isDarkMode ? '#1c1c1e' : '#ffffff', borderRadius: 10, overflow: 'hidden', marginBottom: 20 }}>
              {[
                { icon: '📊', label: 'Live gold & silver spot prices' },
                { icon: '📝', label: 'Manual holdings entry' },
                { icon: '📸', label: 'Receipt scanning (5/month)' },
                { icon: '📤', label: 'Export CSV & manual backup' },
                { icon: '🌙', label: 'Dark mode & accessibility' },
                { icon: '🔔', label: freeAlertsLabel({ platform: Platform.OS }) },
                { icon: '🔮', label: 'What If scenarios & speculation tool' },
                { icon: '🧮', label: 'Junk silver calculator' },
                { icon: '🏆', label: 'Stack milestones & Share My Stack' },
              ].map((item, i, arr) => (
                <View key={i}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16 }}>
                    <Text style={{ fontSize: 18 }}>{item.icon}</Text>
                    <Text style={{ color: colors.text, fontSize: scaledFonts.normal, flex: 1 }}>{item.label}</Text>
                    <Text style={{ color: colors.success, fontSize: 16 }}>✓</Text>
                  </View>
                  {i < arr.length - 1 && <View style={{ height: 0.5, backgroundColor: isDarkMode ? '#38383a' : '#c6c6c8', marginLeft: 50 }} />}
                </View>
              ))}
            </View>

            {/* Gold features */}
            <Text style={{ color: isDarkMode ? '#8e8e93' : '#6d6d72', fontSize: scaledFonts.small, fontWeight: '400', textTransform: 'uppercase', marginBottom: 8, marginLeft: 4, letterSpacing: 0.5 }}>
              {hasGoldAccess ? 'Gold Features' : 'Gold, $4.99 a month'}
            </Text>
            <View style={{ backgroundColor: isDarkMode ? '#1c1c1e' : '#ffffff', borderRadius: 10, overflow: 'hidden', marginBottom: 20 }}>
              {[
                { icon: '🧠', label: 'Market Intelligence' },
                { icon: '🏦', label: 'COMEX Vault Watch' },
                { icon: 'troy', label: TROY_GOLD_LINE },
                { icon: '📊', label: 'Advanced Analytics & Cost Basis' },
                { icon: '📸', label: 'Unlimited receipt scans' },
                { icon: '☁️', label: 'Cloud sync across devices' },
                ...(Platform.OS === 'ios' ? [{ icon: '📱', label: 'Home screen widgets' }] : []),
              ].map((item, i, arr) => (
                <View key={i}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16 }}>
                    {item.icon === 'troy' ? <Image source={TROY_AVATAR} style={{ width: 20, height: 20, borderRadius: 10 }} /> : <Text style={{ fontSize: 18 }}>{item.icon}</Text>}
                    <Text style={{ color: colors.text, fontSize: scaledFonts.normal, flex: 1 }}>{item.label}</Text>
                    {hasGoldAccess ? (
                      <Text style={{ color: colors.success, fontSize: 16 }}>✓</Text>
                    ) : (
                      <Text style={{ color: colors.gold, fontSize: 14 }}>🔒</Text>
                    )}
                  </View>
                  {i < arr.length - 1 && <View style={{ height: 0.5, backgroundColor: isDarkMode ? '#38383a' : '#c6c6c8', marginLeft: 50 }} />}
                </View>
              ))}
            </View>

            {/* Upgrade button for non-Gold users */}
            {!hasGoldAccess && (
              <TouchableOpacity
                style={{
                  backgroundColor: colors.gold,
                  paddingVertical: 16,
                  borderRadius: 12,
                  alignItems: 'center',
                  marginBottom: 20,
                }}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  setShowBenefitsScreen(false);
                  setTimeout(() => openGold(), 300);
                }}
              >
                <Text style={{ color: '#000', fontWeight: '700', fontSize: scaledFonts.medium }}>Choose a Plan</Text>
              </TouchableOpacity>
            )}

            <View style={{ height: 40 }} />
          </ScrollView>
        </SafeAreaView>
      </View>
      )}

      {/* ADD/EDIT — Full Screen */}
      {showAddModal && (
        <View {...addModalSwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
          >
            <View style={{ flex: 1 }}>
              {/* Header */}
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
                <TouchableOpacity
                  onPress={() => {
                    if (editingItem?.scannedIndex !== undefined) {
                      resetForm();
                      setShowAddModal(false);
                      setShowScannedItemsPreview(true);
                    } else if (editingItem?.importIndex !== undefined) {
                      resetForm();
                      setShowAddModal(false);
                      setShowImportPreview(true);
                    } else {
                      resetForm();
                      setShowAddModal(false);
                    }
                  }}
                  style={{ marginRight: 12 }}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
                </TouchableOpacity>
                <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>{editingItem ? 'Edit' : 'Add'} Purchase</Text>
              </View>

              {/* Guest mode warning */}
              {guestMode && !supabaseUser && (
                <View style={{ backgroundColor: isDarkMode ? 'rgba(251,191,36,0.1)' : 'rgba(251,191,36,0.12)', paddingVertical: 10, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: scaledFonts.small }}>⚠️</Text>
                  <Text style={{ color: colors.gold, fontSize: scaledFonts.small, flex: 1 }}>
                    {GUEST_SAVE_NOTE}
                  </Text>
                </View>
              )}

              {/* Scrollable Content */}
              <ScrollView
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20 }}
              >
                  {scanStatus && (
                    <View style={[styles.scanStatus, { backgroundColor: scanStatus === 'success' ? `${colors.success}22` : scanStatus === 'error' ? `${colors.error}22` : `${colors.gold}22` }]}>
                      <Text style={{ color: scanStatus === 'success' ? colors.success : scanStatus === 'error' ? colors.error : colors.gold, fontSize: scaledFonts.normal }}>{scanMessage}</Text>
                    </View>
                  )}

                  <View style={[styles.card, { backgroundColor: isDarkMode ? 'rgba(148,163,184,0.1)' : `${colors.gold}15` }]}>
                    <Text style={{ color: colors.text, fontWeight: '600', marginBottom: 12, fontSize: scaledFonts.normal }}>Receipt Scanner</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TouchableOpacity style={[styles.button, { backgroundColor: colors.gold, flex: 1 }]} onPress={() => performScan('camera')}>
                        <Text style={{ color: '#000', fontSize: scaledFonts.normal }} numberOfLines={1} adjustsFontSizeToFit={true}>Camera</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.button, { backgroundColor: colors.gold, flex: 1 }]} onPress={() => performScan('gallery')}>
                        <Text style={{ color: '#000', fontSize: scaledFonts.normal }} numberOfLines={1} adjustsFontSizeToFit={true}>Upload</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginTop: 6, textAlign: 'center' }}>
                      Tip: Lay flat with good lighting for best results
                    </Text>
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginTop: 4, textAlign: 'center' }}>
                      Your photo is read by a third-party AI service. TroyStack doesn't keep it.
                    </Text>
                    {!hasGold && !hasLifetimeAccess && (
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginTop: 8, textAlign: 'center' }}>
                        {scanUsage.scansUsed >= scanUsage.scansLimit ? (
                          <Text style={{ color: colors.error }}>All {scanUsage.scansLimit} free scans used.{scanUsage.resetsAt ? ` Resets ${new Date(scanUsage.resetsAt).toLocaleDateString()}.` : ''}</Text>
                        ) : (
                          <Text>Scans: {scanUsage.scansUsed}/{scanUsage.scansLimit}{scanUsage.resetsAt ? ` (resets ${new Date(scanUsage.resetsAt).toLocaleDateString()})` : ''}</Text>
                        )}
                      </Text>
                    )}
                    {hasGold && (
                      <Text style={{ color: colors.gold, fontSize: scaledFonts.tiny, marginTop: 8, textAlign: 'center' }}>
                        ✓ Unlimited scans with Gold
                      </Text>
                    )}
                    {hasLifetimeAccess && !hasGold && (
                      <Text style={{ color: colors.success, fontSize: scaledFonts.tiny, marginTop: 8, textAlign: 'center' }}>
                        ✓ Unlimited scans (Lifetime Access)
                      </Text>
                    )}
                  </View>

                  <View style={[styles.metalTabs, { flexWrap: 'wrap' }]}>
                    {[
                      { key: 'silver', label: 'Silver', color: colors.silver },
                      { key: 'gold', label: 'Gold', color: colors.gold },
                      { key: 'platinum', label: 'Platinum', color: colors.platinum },
                      { key: 'palladium', label: 'Palladium', color: colors.palladium },
                    ].map(m => (
                      <TouchableOpacity key={m.key} style={[styles.metalTab, { borderColor: metalTab === m.key ? m.color : colors.border, backgroundColor: metalTab === m.key ? `${m.color}22` : 'transparent' }]} onPress={() => handleMetalTabChange(m.key)}>
                        <Text style={{ color: metalTab === m.key ? m.color : colors.muted, fontSize: scaledFonts.normal }}>{m.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Quick picks fill the name, weight and a quantity of 1 on a new add, so the price is all that's left to type */}
                  {!editingItem && (() => {
                    const picks = quickPicksFor(metalTab);
                    return picks.length > 0 && (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginBottom: 12 }} contentContainerStyle={{ gap: 8 }}>
                      {picks.map(pick => {
                        const chosen = isQuickPickChosen(form, pick);
                        return (
                          <TouchableOpacity
                            key={pick.productName}
                            onPress={() => {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                              setForm(p => applyQuickPick(p, pick));
                              setFormErrors(e => ({ ...e, productName: false, ozt: false, quantity: false }));
                            }}
                            style={{ borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: chosen ? colors.gold : 'rgba(212,168,67,0.3)', backgroundColor: chosen ? 'rgba(212,168,67,0.2)' : 'rgba(212,168,67,0.06)' }}
                          >
                            <Text style={{ color: colors.gold, fontSize: scaledFonts.small, fontWeight: chosen ? '700' : '500' }}>{pick.label}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                    );
                  })()}

                  <FloatingInput label="Product Name" value={form.productName} onChangeText={v => { setForm(p => ({ ...p, productName: v })); if (v) setFormErrors(e => ({ ...e, productName: false })); }} placeholder={{ gold: 'e.g. American Gold Eagle', silver: 'e.g. American Silver Eagle', platinum: 'e.g. American Platinum Eagle', palladium: 'e.g. Canadian Palladium Maple Leaf' }[metalTab] || 'e.g. American Silver Eagle'} colors={colors} isDarkMode={isDarkMode} scaledFonts={scaledFonts} required error={formErrors.productName} />
                  {/* A new purchase of something the stack already holds says so and offers that holding, while a save still adds its own purchase */}
                  {!editingItem && (() => {
                    const dup = addFormDup;
                    if (!dup) return null;
                    // A sync or restore while the confirm is up swaps the lists, so the
                    // holding drawn here may be a stale copy. The sheet stays, and its
                    // next render offers the holding from the new lists.
                    const drawnGen = stackGenRef.current;
                    const openHeld = () => {
                      if (stackGenRef.current !== drawnGen) {
                        Alert.alert('Your stack just updated', 'Check the note under the name again, since the holding may have changed.');
                        return;
                      }
                      const held = dup.newest;
                      const heldMetal = metalTab;
                      resetForm();
                      setShowAddModal(false);
                      viewItemDetail(held, heldMetal);
                    };
                    return (
                      <View style={{ marginTop: -4, marginBottom: 12, padding: 12, borderRadius: 10, backgroundColor: 'rgba(212,168,67,0.08)', borderWidth: 1, borderColor: 'rgba(212,168,67,0.3)' }}>
                        <Text style={{ color: colors.text, fontSize: scaledFonts.small }}>{duplicateNote(dup)}</Text>
                        <TouchableOpacity
                          accessibilityRole="button"
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          style={{ marginTop: 8, alignSelf: 'flex-start' }}
                          onPress={() => {
                            Keyboard.dismiss();
                            if (formHasEntries(form, { spotTyped: spotTypedRef.current })) {
                              Alert.alert('Leave this purchase?', 'What you typed here won\'t be saved.', [
                                { text: 'Keep Editing', style: 'cancel' },
                                { text: 'Open It', onPress: openHeld },
                              ]);
                            } else {
                              openHeld();
                            }
                          }}
                        >
                          <Text style={{ color: colors.gold, fontSize: scaledFonts.small, fontWeight: '700' }}>{dup.count > 1 ? 'Open the newest one' : 'Open that holding'}</Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })()}
                  <FloatingInput label="Dealer" value={form.source} onChangeText={v => setForm(p => ({ ...p, source: v }))} placeholder="APMEX" colors={colors} isDarkMode={isDarkMode} scaledFonts={scaledFonts} />
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <View style={{ flex: 1 }}>
                      <TouchableOpacity style={{ backgroundColor: isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: colors.border }} onPress={() => { Keyboard.dismiss(); setShowDatePicker(true); }}>
                        <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginBottom: 2 }}>Date</Text>
                        <Text style={{ color: form.datePurchased ? colors.text : colors.muted, fontSize: scaledFonts.normal }}>{form.datePurchased ? (() => { const [y,m,d] = form.datePurchased.split('-'); return `${m}-${d}-${y}`; })() : 'Tap to select'}</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={{ flex: 1 }}>
                      <TouchableOpacity style={{ backgroundColor: isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: colors.border }} onPress={() => { Keyboard.dismiss(); setShowTimePicker(true); }}>
                        <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginBottom: 2 }}>Time</Text>
                        <Text style={{ color: form.timePurchased ? colors.text : colors.muted, fontSize: scaledFonts.normal }}>{form.timePurchased ? (() => { const [h,m] = form.timePurchased.split(':').map(Number); const p = h >= 12 ? 'PM' : 'AM'; const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h; return `${h12}:${String(m).padStart(2,'0')} ${p}`; })() : 'Optional'}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <View style={{ flex: 1 }}><FloatingInput label="OZT per unit" value={form.ozt} onChangeText={v => { setForm(p => ({ ...p, ozt: v })); if (v && parseFloat(v) > 0) setFormErrors(e => ({ ...e, ozt: false })); }} placeholder="1, 10, 100..." keyboardType="decimal-pad" colors={colors} isDarkMode={isDarkMode} scaledFonts={scaledFonts} required error={formErrors.ozt} /></View>
                    <View style={{ flex: 1 }}><FloatingInput label="Quantity" value={form.quantity} onChangeText={v => { setForm(p => ({ ...p, quantity: v })); if (v && parseInt(v) > 0) setFormErrors(e => ({ ...e, quantity: false })); }} placeholder="Quantity" keyboardType="number-pad" colors={colors} isDarkMode={isDarkMode} scaledFonts={scaledFonts} required error={formErrors.quantity} /></View>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <View style={{ flex: 1 }}><FloatingInput label="Unit Price" value={form.unitPrice} onChangeText={v => { setForm(p => ({ ...p, unitPrice: v })); if (v && parseFloat(v) > 0) setFormErrors(e => ({ ...e, unitPrice: false })); }} placeholder="0.00" keyboardType="decimal-pad" prefix="$" colors={colors} isDarkMode={isDarkMode} scaledFonts={scaledFonts} required error={formErrors.unitPrice} /></View>
                    <View style={{ flex: 1 }}><FloatingInput label="Spot at Purchase" value={form.spotPrice} onChangeText={v => { spotLookupGate.current.keepSpot(v); spotTypedRef.current = true; setForm(p => ({ ...p, spotPrice: v })); setSpotPriceSource(null); }} placeholder="Auto" keyboardType="decimal-pad" prefix="$" colors={colors} isDarkMode={isDarkMode} scaledFonts={scaledFonts} /></View>
                  </View>

                  {/* A new user who can't recall what they paid can take today's value as the price, so the holding saves and its gain starts at zero */}
                  {offersTodaysValue(form, { editing: !!editingItem, today: localDateString() }) && (() => {
                    const spot = { silver: silverSpot, gold: goldSpot, platinum: platinumSpot, palladium: palladiumSpot }[metalTab];
                    const value = todaysUnitValue({ ozt: form.ozt, spot, live: spotPricesLive && !!liveSpotMetals[metalTab] });
                    if (!value) return null;
                    return (
                      <TouchableOpacity
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          spotLookupGate.current.begin();
                          spotTypedRef.current = false;
                          setForm(p => applyTodaysValue(p, { value, spot, metal: metalTab }));
                          setSpotPriceSource(null);
                          setHistoricalSpotSuggestion(null);
                          setFormErrors(e => ({ ...e, unitPrice: false }));
                        }}
                        style={{ alignSelf: 'flex-start', marginTop: -4, marginBottom: 8, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(212,168,67,0.3)', backgroundColor: 'rgba(212,168,67,0.06)' }}
                      >
                        <Text style={{ color: colors.gold, fontSize: scaledFonts.small }}>Not sure what you paid? Use today's melt value, ${formatCurrency(parseFloat(value))}</Text>
                      </TouchableOpacity>
                    );
                  })()}

                  {/* Accuracy indicators for historical spot prices */}
                  {spotPriceSource === 'price_log' && (
                    <Text style={{ color: '#22C55E', fontSize: scaledFonts.small, marginTop: -4, marginBottom: 4 }}>
                      Exact price from our records
                    </Text>
                  )}
                  {spotPriceSource === 'etf_derived' && (
                    <Text style={{ color: '#3B82F6', fontSize: scaledFonts.small, marginTop: -4, marginBottom: 4 }}>
                      Daily ETF-derived price. You can adjust if needed.
                    </Text>
                  )}
                  {(spotPriceSource === 'macrotrends' || spotPriceSource === 'static-json' || spotPriceSource === 'static-json-nearest') && (
                    <Text style={{ color: '#E69500', fontSize: scaledFonts.small, marginTop: -4, marginBottom: 4 }}>
                      Monthly average (daily price unavailable). You can edit this manually.
                    </Text>
                  )}
                  {(spotPriceSource === 'current-spot' || spotPriceSource === 'current-fallback' || spotPriceSource === 'client-fallback' || spotPriceSource === 'current_fallback') && (
                    <Text style={{ color: '#E69500', fontSize: scaledFonts.small, marginTop: -4, marginBottom: 4 }}>
                      Historical price unavailable - using today's spot. You can edit this manually.
                    </Text>
                  )}

                  {/* Warning when user's spot price differs significantly from historical */}
                  {historicalSpotSuggestion && (() => {
                    const userSpot = parseFloat(form.spotPrice) || 0;
                    const histSpot = historicalSpotSuggestion.price;
                    const diff = Math.abs(userSpot - histSpot);
                    const pctDiff = histSpot > 0 ? (diff / histSpot) * 100 : 0;
                    // Only show warning if difference > 10% and user has entered a value
                    if (pctDiff <= 10 || userSpot === 0) return null;
                    return (
                      <View style={{ backgroundColor: 'rgba(251, 191, 36, 0.15)', padding: 10, borderRadius: 8, marginTop: -4, marginBottom: 8, borderWidth: 1, borderColor: 'rgba(251, 191, 36, 0.3)' }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                          <View style={{ flex: 1 }}>
                            <Text style={{ color: '#E69500', fontSize: scaledFonts.small, fontWeight: '600' }}>
                              Your price differs by {pctDiff.toFixed(0)}%
                            </Text>
                            <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginTop: 2 }}>
                              Historical spot was ${formatCurrency(histSpot)} on {historicalSpotSuggestion.date}
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => {
                              spotTypedRef.current = false;
                              setForm(prev => ({ ...prev, spotPrice: histSpot.toString() }));
                              setSpotPriceSource(historicalSpotSuggestion.source);
                            }}
                            style={{ paddingHorizontal: 10, paddingVertical: 6, backgroundColor: 'rgba(251, 191, 36, 0.3)', borderRadius: 6, marginLeft: 8 }}
                          >
                            <Text style={{ color: '#E69500', fontSize: scaledFonts.tiny, fontWeight: '600' }}>Use ${formatCurrency(histSpot)}</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })()}

                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <View style={{ flex: 1 }}><FloatingInput label="Taxes" value={form.taxes} onChangeText={v => setForm(p => ({ ...p, taxes: v }))} placeholder="0.00" keyboardType="decimal-pad" prefix="$" colors={colors} isDarkMode={isDarkMode} scaledFonts={scaledFonts} /></View>
                    <View style={{ flex: 1 }}><FloatingInput label="Shipping" value={form.shipping} onChangeText={v => setForm(p => ({ ...p, shipping: v }))} placeholder="0.00" keyboardType="decimal-pad" prefix="$" colors={colors} isDarkMode={isDarkMode} scaledFonts={scaledFonts} /></View>
                  </View>

                  {/* Total Cost Basis - editable for adjustments */}
                  <View style={[styles.card, { backgroundColor: `${colors.success}15`, marginTop: 8 }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <Text style={{ color: colors.success, fontWeight: '600', fontSize: scaledFonts.normal }}>Total Cost Basis</Text>
                      <TouchableOpacity
                        onPress={() => {
                          // Recalculate from components
                          const calculated = ((parseFloat(form.unitPrice) || 0) * (parseInt(form.quantity) || 1)) + (parseFloat(form.taxes) || 0) + (parseFloat(form.shipping) || 0);
                          setForm(p => ({ ...p, costBasis: calculated.toFixed(2) }));
                        }}
                        style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: `${colors.success}30`, borderRadius: 6 }}
                      >
                        <Text style={{ color: colors.success, fontSize: scaledFonts.tiny }}>Recalculate</Text>
                      </TouchableOpacity>
                    </View>
                    <FloatingInput
                      label="Total Cost (adjust if needed)"
                      value={form.costBasis || (((parseFloat(form.unitPrice) || 0) * (parseInt(form.quantity) || 1)) + (parseFloat(form.taxes) || 0) + (parseFloat(form.shipping) || 0)).toFixed(2)}
                      onChangeText={v => setForm(p => ({ ...p, costBasis: v }))}
                      placeholder="0"
                      keyboardType="decimal-pad"
                      prefix="$"
                      colors={colors}
                      isDarkMode={isDarkMode}
                      scaledFonts={scaledFonts}
                    />
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginTop: 4 }}>
                      Edit to adjust for forgotten costs or corrections
                    </Text>
                  </View>

                  <View style={[styles.card, { backgroundColor: `${colors.gold}15` }]}>
                    <Text style={{ color: colors.gold, fontWeight: '600', marginBottom: 8, fontSize: scaledFonts.normal }}>Premium (Auto-calculated)</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <View style={{ flex: 1 }}><FloatingInput label="Per Unit" value={form.premium} onChangeText={v => setForm(p => formWithTypedPremium(p, v))} keyboardType="decimal-pad" prefix="$" colors={colors} isDarkMode={isDarkMode} scaledFonts={scaledFonts} /></View>
                      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                        {(() => {
                          const totalPremium = parseFloat(form.premium || 0) * parseInt(form.quantity || 1);
                          const unitPrice = parseFloat(form.unitPrice || 0);
                          const premiumPct = calculatePremiumPercent(parseFloat(form.premium || 0), unitPrice);
                          return (
                            <>
                              <Text style={{ color: colors.muted, fontSize: scaledFonts.small }}>Total: ${formatCurrency(totalPremium)}</Text>
                              {premiumPct > 0 && (
                                <Text style={{ color: colors.gold, fontSize: scaledFonts.tiny, marginTop: 2 }}>+{premiumPct.toFixed(1)}%</Text>
                              )}
                            </>
                          );
                        })()}
                      </View>
                    </View>
                  </View>
                </ScrollView>

                {/* Sticky Save Button */}
                <View style={[styles.stickyButtonContainer, { backgroundColor: isDarkMode ? '#1a1a2e' : '#ffffff', borderTopColor: colors.border }]}>
                  <TouchableOpacity style={[styles.button, { backgroundColor: colors.gold }]} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); savePurchase(); }}>
                    <Text style={{ color: '#000', fontWeight: '600', fontSize: scaledFonts.normal }}>{editingItem ? 'Update' : 'Add'} Purchase</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </KeyboardAvoidingView>

            {/* DATE/TIME PICKER OVERLAYS */}
            <DatePickerModal
              visible={showDatePicker}
              onClose={() => setShowDatePicker(false)}
              initialDate={form.datePurchased}
              onConfirm={(date) => {
                setShowDatePicker(false);
                handleDateChange(date);
              }}
            />
            <TimePickerModal
              visible={showTimePicker}
              onClose={() => setShowTimePicker(false)}
              initialTime={form.timePurchased}
              onConfirm={(time) => {
                setShowTimePicker(false);
                handleTimeChange(time);
              }}
            />
          </SafeAreaView>
        </View>
      )}

      {/* SPECULATION */}
      {showSpeculationModal && (
        <View {...speculationSwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => setShowSpeculationModal(false)} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>What If...</Text>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {/* Inputs at TOP */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          <View style={{ flex: 1 }}><FloatingInput label="Silver" value={specSilverPrice} onChangeText={setSpecSilverPrice} keyboardType="decimal-pad" prefix="$" colors={colors} isDarkMode={isDarkMode} scaledFonts={scaledFonts} /></View>
          <View style={{ flex: 1 }}><FloatingInput label="Gold" value={specGoldPrice} onChangeText={setSpecGoldPrice} keyboardType="decimal-pad" prefix="$" colors={colors} isDarkMode={isDarkMode} scaledFonts={scaledFonts} /></View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          <View style={{ flex: 1 }}><FloatingInput label="Platinum" value={specPlatinumPrice} onChangeText={setSpecPlatinumPrice} keyboardType="decimal-pad" prefix="$" colors={colors} isDarkMode={isDarkMode} scaledFonts={scaledFonts} /></View>
          <View style={{ flex: 1 }}><FloatingInput label="Palladium" value={specPalladiumPrice} onChangeText={setSpecPalladiumPrice} keyboardType="decimal-pad" prefix="$" colors={colors} isDarkMode={isDarkMode} scaledFonts={scaledFonts} /></View>
        </View>

        {/* Quick presets */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          {[
            { s: 200, g: 7500, pt: 3000, pd: 2500, label: 'Bull' },
            { s: 350, g: 10000, pt: 5000, pd: 4000, label: 'Moon' },
            { s: 1000, g: 25000, pt: 10000, pd: 8000, label: 'Hyper' },
          ].map((preset, i) => (
            <TouchableOpacity key={i} style={{ backgroundColor: colors.border, padding: 12, borderRadius: 12, marginRight: 8 }} onPress={() => { setSpecSilverPrice(preset.s.toString()); setSpecGoldPrice(preset.g.toString()); setSpecPlatinumPrice(preset.pt.toString()); setSpecPalladiumPrice(preset.pd.toString()); Keyboard.dismiss(); }}>
              <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>{preset.label}</Text>
              <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny }}>Ag ${preset.s} / Au ${preset.g}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Results */}
        <View style={[styles.card, { backgroundColor: `${colors.success}22` }]}>
          <Text style={{ color: colors.success, fontWeight: '600', fontSize: scaledFonts.normal }}>Projected Value</Text>
          <Text style={{ color: colors.text, fontSize: scaledFonts.huge, fontWeight: '700' }}>${specTotalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
          <Text style={{ color: specGainLoss >= 0 ? colors.success : colors.error, fontSize: scaledFonts.normal }}>{specGainLoss >= 0 ? '+' : ''}{specGainLossPct.toFixed(1)}% from cost basis</Text>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[
            { label: 'Silver', color: colors.silver, value: totalSilverOzt * specSilverNum },
            { label: 'Gold', color: colors.gold, value: totalGoldOzt * specGoldNum },
            { label: 'Platinum', color: colors.platinum, value: totalPlatinumOzt * specPlatinumNum },
            { label: 'Palladium', color: colors.palladium, value: totalPalladiumOzt * specPalladiumNum },
          ].filter(m => m.value > 0).map(m => (
            <View key={m.label} style={[styles.card, { width: '47%', backgroundColor: `${m.color}22` }]}>
              <Text style={{ color: m.color, fontSize: scaledFonts.small }}>{m.label}</Text>
              <Text style={{ color: colors.text, fontSize: scaledFonts.large, fontWeight: '600' }}>${m.value.toLocaleString()}</Text>
            </View>
          ))}
        </View>
            </ScrollView>
          </SafeAreaView>
        </View>
      )}

      {/* JUNK SILVER CALCULATOR */}
      {showJunkCalcModal && (
        <View {...junkCalcSwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => setShowJunkCalcModal(false)} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>Junk Silver Calculator</Text>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {/* Type selector at TOP */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
          {[{ k: '90', l: '90%' }, { k: '40', l: '40%' }, { k: '35', l: 'War Nickels' }].map(t => (
            <TouchableOpacity key={t.k} style={[styles.metalTab, { flex: 1, borderColor: junkType === t.k ? colors.silver : colors.border, backgroundColor: junkType === t.k ? `${colors.silver}22` : 'transparent' }]} onPress={() => { setJunkType(t.k); Keyboard.dismiss(); }}>
              <Text style={{ color: junkType === t.k ? colors.silver : colors.muted, fontSize: scaledFonts.small }}>{t.l}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Input */}
        <FloatingInput label={junkType === '35' ? '# of Nickels' : 'Face Value ($)'} value={junkFaceValue} onChangeText={setJunkFaceValue} keyboardType="decimal-pad" prefix={junkType === '35' ? '' : '$'} colors={colors} isDarkMode={isDarkMode} scaledFonts={scaledFonts} />

        {/* Results */}
        <View style={[styles.card, { backgroundColor: `${colors.silver}22` }]}>
          <Text style={{ color: colors.silver, fontSize: scaledFonts.normal }}>Silver Content</Text>
          <Text style={{ color: colors.text, fontSize: scaledFonts.xlarge, fontWeight: '700' }}>{junkOzt.toFixed(3)} oz</Text>
        </View>

        <View style={[styles.card, { backgroundColor: `${colors.success}22` }]}>
          <Text style={{ color: colors.success, fontSize: scaledFonts.normal }}>Melt Value @ ${formatCurrency(silverSpot)}/oz</Text>
          <Text style={{ color: colors.text, fontSize: scaledFonts.huge, fontWeight: '700' }}>${formatCurrency(junkMeltValue)}</Text>
        </View>

        <View style={{ backgroundColor: isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', padding: 12, borderRadius: 8 }}>
          <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny }}>
            {junkType === '90' && '90% silver: Pre-1965 dimes, quarters, halves. Multiply face value × 0.715 for oz.'}
            {junkType === '40' && '40% silver: 1965-1970 Kennedy halves. Multiply face value × 0.295 for oz.'}
            {junkType === '35' && '35% silver: War Nickels (1942-1945). Each contains 0.0563 oz silver.'}
          </Text>
        </View>
            </ScrollView>
          </SafeAreaView>
        </View>
      )}

      {/* PREMIUM ANALYSIS */}
      {showPremiumAnalysisModal && (
        <View {...premiumSwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => setShowPremiumAnalysisModal(false)} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>Premium Analysis</Text>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {(() => {
          // Simply read saved item.premium values — already calculated when added/edited
          const metalPremiums = [
            { key: 'silver', label: 'Silver', items: silverItems, color: colors.silver },
            { key: 'gold', label: 'Gold', items: goldItems, color: colors.gold },
            { key: 'platinum', label: 'Platinum', items: platinumItems, color: colors.platinum },
            { key: 'palladium', label: 'Palladium', items: palladiumItems, color: colors.palladium },
          ];

          let grandTotal = 0;
          let totalAll = 0;
          let totalWith = 0;
          metalPremiums.forEach(m => {
            totalAll += m.items.length;
            const withPremium = m.items.filter(i => (i.premium || 0) > 0);
            totalWith += withPremium.length;
            grandTotal += withPremium.reduce((sum, i) => sum + i.premium * i.quantity, 0);
          });

          return (
            <>
              {metalPremiums.filter(m => m.items.length > 0).map(m => {
                const withPremium = m.items.filter(i => (i.premium || 0) > 0);
                const metalTotal = withPremium.reduce((sum, i) => sum + i.premium * i.quantity, 0);
                return (
                  <View key={m.key} style={[styles.card, { backgroundColor: `${m.color}15`, borderColor: `${m.color}30` }]}>
                    <Text style={{ color: m.color, fontWeight: '700', fontSize: scaledFonts.normal, marginBottom: 8 }}>{m.label} Premiums</Text>
                    {withPremium.length > 0 ? (
                      <>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                          <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Total Paid</Text>
                          <Text style={{ color: colors.text, fontSize: scaledFonts.normal, fontWeight: '600' }}>${formatCurrency(metalTotal)}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                          <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>Avg per Unit</Text>
                          <Text style={{ color: colors.text, fontSize: scaledFonts.normal }}>${formatCurrency(metalTotal / withPremium.reduce((s, i) => s + i.quantity, 0))}</Text>
                        </View>
                      </>
                    ) : (
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginBottom: 4 }}>No premium data available</Text>
                    )}
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginTop: 4 }}>
                      {withPremium.length} of {m.items.length} holding{m.items.length !== 1 ? 's' : ''} with data
                    </Text>
                  </View>
                );
              })}

              {/* Total */}
              <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: scaledFonts.medium }}>Total Premiums Paid</Text>
                  <Text style={{ color: colors.gold, fontSize: scaledFonts.large, fontWeight: '700' }}>${formatCurrency(grandTotal)}</Text>
                </View>
                <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginTop: 8 }}>
                  {totalWith} of {totalAll} holding{totalAll !== 1 ? 's' : ''} with premium data
                </Text>
              </View>

              {totalWith === 0 && (
                <View style={[styles.card, { backgroundColor: isDarkMode ? 'rgba(251,191,36,0.1)' : 'rgba(251,191,36,0.15)', borderColor: `${colors.gold}30` }]}>
                  <Text style={{ color: colors.gold, fontWeight: '600', fontSize: scaledFonts.normal, marginBottom: 4 }}>How to add premium data</Text>
                  <Text style={{ color: colors.muted, fontSize: scaledFonts.small }}>
                    Edit a holding and enter the "Spot at Purchase" price. The premium will be calculated automatically as the difference between your unit price and the spot price.
                  </Text>
                </View>
              )}
            </>
          );
        })()}
            </ScrollView>
          </SafeAreaView>
        </View>
      )}

      {/* PRIVACY & SECURITY */}
      {showPrivacyModal && (
        <View {...privacySwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => setShowPrivacyModal(false)} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>Privacy & Security</Text>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.success }]}>How We Protect Your Data</Text>
          <Text style={[styles.privacyItem, { color: colors.text }]}>• Your stack data is stored securely on our servers for sync and backup</Text>
          <Text style={[styles.privacyItem, { color: colors.text }]}>• All data is encrypted in transit and at rest</Text>
          <Text style={[styles.privacyItem, { color: colors.text }]}>• Guest mode keeps data only on your device</Text>
          <Text style={[styles.privacyItem, { color: colors.text }]}>• Receipt images are processed in memory and deleted immediately after scanning</Text>
          <Text style={[styles.privacyItem, { color: colors.text }]}>• Analytics snapshots are stored to power your stack charts</Text>
          <Text style={[styles.privacyItem, { color: colors.text }]}>• Push notification tokens are stored only to deliver alerts you've opted into</Text>
        </View>
        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: '#007AFF' }]}>AI-Powered Features</Text>
          <Text style={[styles.privacyItem, { color: colors.text }]}>• Your Daily Brief and Troy's Take use Google Gemini AI</Text>
          <Text style={[styles.privacyItem, { color: colors.text }]}>• Stack data is sent to the AI provider for analysis only</Text>
          <Text style={[styles.privacyItem, { color: colors.text }]}>• AI-generated content is for informational purposes, not financial advice</Text>
          <Text style={[styles.privacyItem, { color: colors.text }]}>• Your data is not shared beyond the AI provider</Text>
        </View>
        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.error }]}>What We Never Do</Text>
          <Text style={[styles.privacyItem, { color: colors.text }]}>• Sell or share your data with third parties</Text>
          <Text style={[styles.privacyItem, { color: colors.text }]}>• Share your information with advertisers</Text>
          <Text style={[styles.privacyItem, { color: colors.text }]}>• Track your browsing or behavior outside the app</Text>
          <Text style={[styles.privacyItem, { color: colors.text }]}>• Use push tokens for advertising or tracking</Text>
        </View>
        <View style={[styles.card, { backgroundColor: `${colors.success}22` }]}>
          <Text style={{ color: colors.success, fontWeight: '600' }}>Your Data, Your Control</Text>
          <Text style={{ color: colors.muted, fontStyle: 'italic' }}>"Your data is private and secure. We store it only to power your experience - never to sell or share."</Text>
        </View>
        <TouchableOpacity
          style={{ alignItems: 'center', paddingVertical: 16 }}
          onPress={() => Linking.openURL('https://troystack.com/privacy')}
        >
          <Text style={{ color: '#007AFF', fontSize: scaledFonts.normal }}>View Complete Privacy Policy</Text>
        </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </View>
      )}

      {/* HELP GUIDE */}
      {showHelpModal && (
        <View {...helpSwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => setShowHelpModal(false)} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>Help Guide</Text>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text, fontSize: scaledFonts.medium }]}>Today Tab</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Stack Pulse: Daily P/L and stack snapshot</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Metal Movers: Spot price changes across all metals</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Vault Watch: COMEX warehouse inventory for Ag, Au, Pt</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Market Intelligence: Daily news and analysis</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Your Daily Brief: A market summary delivered to your feed</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text, fontSize: scaledFonts.medium }]}>Stack Tab</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Add holdings manually with the "+" button</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Receipt Scanner: Snap a photo to auto-extract purchase data</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Swipe left on a holding to edit or delete</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Pull down to refresh live spot prices</Text>
          <View style={{ backgroundColor: 'rgba(251, 191, 36, 0.15)', padding: 10, borderRadius: 8, marginTop: 8 }}>
            <Text style={{ color: colors.gold, fontSize: scaledFonts.small, fontWeight: '600' }}>Tip: Digital screenshots of online receipts work best for scanning!</Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <Text style={[styles.cardTitle, { color: colors.text, fontSize: scaledFonts.medium }]}>Analytics Tab</Text>
            <View style={{ backgroundColor: 'rgba(251, 191, 36, 0.2)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
              <Text style={{ color: colors.gold, fontSize: scaledFonts.tiny, fontWeight: '600' }}>GOLD</Text>
            </View>
          </View>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Troy's Take: Troy's read on your holdings</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Stack Value Chart: Track value over 1D to All Time</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Spot Price History: Historical charts for each metal</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Cost Basis Analysis: Total cost, P/L, and avg premium per metal</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Break-Even Analysis: Spot price needed to break even</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text, fontSize: scaledFonts.medium }]}>Tools Tab</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} {aboutAlertsLine({ platform: Platform.OS })}</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Share My Stack: Generate a shareable stack image</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Speculation Tool: Model stack value at hypothetical prices</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Junk Silver Calculator: Melt value for constitutional silver</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Stack Milestones: Set and track oz goals</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text, fontSize: scaledFonts.medium }]}>Settings</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Notifications: Toggle Your Daily Brief, price alerts, breaking news</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Appearance: Light, dark, or auto theme</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Display: Show your stack's value in a second currency on Today. Picking one fetches the daily exchange rate from frankfurter.dev, and nothing from your stack is sent</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Export & Backup: Backup, restore, or export CSV</Text>
        </View>

        {Platform.OS === 'ios' && (
          <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text, fontSize: scaledFonts.medium }]}>Widgets</Text>
            <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Home screen widgets with live stack value and spot prices</Text>
            <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Long-press home screen {'\u2192'} "+" {'\u2192'} search "TroyStack"</Text>
            <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Small, medium, and large sizes available</Text>
          </View>
        )}

        {/* Push can't reach Android until its builds carry Firebase, so this card is iPhone only for now. */}
        {Platform.OS !== 'android' && (
          <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text, fontSize: scaledFonts.medium }]}>Push Notifications</Text>
            <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Your Daily Brief: Daily market summary push</Text>
            <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Price Alerts: Triggered when your targets are hit</Text>
            <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Breaking News & COMEX: Major events and vault changes</Text>
            <Text style={[styles.privacyItem, { color: colors.muted, fontSize: scaledFonts.small, marginTop: 4 }]}>Manage in Settings {'\u2192'} Notifications</Text>
          </View>
        )}

        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text, fontSize: scaledFonts.medium }]}>Support</Text>
          <Text style={[styles.privacyItem, { color: colors.text, fontSize: scaledFonts.small }]}>{'\u2022'} Visit troystack.com for help</Text>
        </View>
            </ScrollView>
          </SafeAreaView>
        </View>
      )}

      {/* Stack Ledger PIN Modal */}
      <Modal visible={showLedgerPinModal} transparent animationType="fade" onRequestClose={() => !ledgerGenerating && setShowLedgerPinModal(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <View style={{ backgroundColor: '#1a1a1a', borderRadius: 16, padding: 24, width: '100%', maxWidth: 360, borderWidth: 1, borderColor: 'rgba(201,168,76,0.3)' }}>
            <View style={{ alignItems: 'center', marginBottom: 16 }}>
              <Svg width={32} height={32} viewBox="0 0 24 24" fill="none">
                <Path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="#C9A84C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <Path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3" stroke="#C9A84C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700', textAlign: 'center', marginBottom: 6 }}>Set a 4-digit PIN</Text>
            <Text style={{ color: '#999', fontSize: 13, textAlign: 'center', marginBottom: 20, lineHeight: 18 }}>This PIN is a personal reference tag for your ledger. Keep it somewhere safe.</Text>

            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 24 }}>
              {[0, 1, 2, 3].map(i => (
                <TextInput
                  key={i}
                  ref={(el) => { ledgerPinRefs.current[i] = el; }}
                  value={ledgerPinDigits[i]}
                  onChangeText={(v) => {
                    const digit = v.replace(/[^0-9]/g, '').slice(-1);
                    const next = [...ledgerPinDigits];
                    next[i] = digit;
                    setLedgerPinDigits(next);
                    if (digit && i < 3) ledgerPinRefs.current[i + 1]?.focus();
                  }}
                  onKeyPress={({ nativeEvent }) => {
                    if (nativeEvent.key === 'Backspace' && !ledgerPinDigits[i] && i > 0) {
                      ledgerPinRefs.current[i - 1]?.focus();
                    }
                  }}
                  keyboardType="number-pad"
                  maxLength={1}
                  editable={!ledgerGenerating}
                  style={{ width: 52, height: 60, borderRadius: 12, backgroundColor: '#000', borderWidth: 1, borderColor: ledgerPinDigits[i] ? '#C9A84C' : 'rgba(255,255,255,0.15)', color: '#fff', fontSize: 24, textAlign: 'center', fontWeight: '700' }}
                />
              ))}
            </View>

            {ledgerGenerating ? (
              <View style={{ alignItems: 'center', paddingVertical: 8 }}>
                <ActivityIndicator size="small" color="#C9A84C" />
                <Text style={{ color: '#C9A84C', fontSize: 13, marginTop: 8 }}>Generating ledger…</Text>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity onPress={() => setShowLedgerPinModal(false)} style={{ flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center' }}>
                  <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    const pin = ledgerPinDigits.join('');
                    if (pin.length !== 4) {
                      Alert.alert('Enter PIN', 'Please enter all 4 digits.');
                      return;
                    }
                    generateStackLedger(pin);
                  }}
                  disabled={ledgerPinDigits.join('').length !== 4}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: ledgerPinDigits.join('').length === 4 ? '#C9A84C' : 'rgba(201,168,76,0.3)', alignItems: 'center' }}
                >
                  <Text style={{ color: ledgerPinDigits.join('').length === 4 ? '#000' : 'rgba(0,0,0,0.5)', fontSize: 15, fontWeight: '700' }}>Generate</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Gold Paywall */}
      <GoldPaywall
        visible={showPaywallModal}
        initialCycle={paywallCycle}
        onClose={() => { setShowPaywallModal(false); setPaywallCycle(null); }}
        onPurchaseSuccess={checkEntitlements}
        onRestored={syncStoreAfterRestore}
        userTier={userTier}
      />

      {/* AI Consent — blocking, dismissable ONLY via "I Understand — Continue".
          onRequestClose is a no-op so the Android back button cannot dismiss it,
          and there is no backdrop/close affordance. */}
      <Modal
        visible={showAiConsentModal}
        transparent
        animationType="fade"
        onRequestClose={() => {}}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: '#18181b', borderRadius: 16, borderWidth: 1, borderColor: '#C9A84C', overflow: 'hidden' }}>
            <ScrollView contentContainerStyle={{ padding: 24 }}>
              <Text style={{ color: '#C9A84C', fontSize: scaledFonts.large, fontWeight: '700', marginBottom: 16 }}>
                Before you talk to Troy
              </Text>
              <Text style={{ color: '#e4e4e7', fontSize: scaledFonts.normal, lineHeight: 22, marginBottom: 14 }}>
                Troy is an AI analyst. His responses are AI-generated opinions and analysis, not financial advice. Troy is not a licensed financial advisor — verify anything important before acting on it.
              </Text>
              <Text style={{ color: '#e4e4e7', fontSize: scaledFonts.normal, lineHeight: 22, marginBottom: 14 }}>
                To answer you, your messages and portfolio context are sent to third-party AI providers. Voice messages you record are transcribed by a third-party speech service.
              </Text>
              <Text style={{ color: '#e4e4e7', fontSize: scaledFonts.normal, lineHeight: 22, marginBottom: 16 }}>
                AI can make mistakes. Don't rely on Troy as your only source.
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginBottom: 24 }}>
                <TouchableOpacity onPress={() => Linking.openURL('https://troystack.com/privacy')}>
                  <Text style={{ color: '#C9A84C', fontSize: scaledFonts.normal, fontWeight: '600' }}>Privacy Policy</Text>
                </TouchableOpacity>
                <Text style={{ color: '#71717a', fontSize: scaledFonts.normal, marginHorizontal: 8 }}>{'·'}</Text>
                <TouchableOpacity onPress={() => Linking.openURL('https://troystack.com/terms')}>
                  <Text style={{ color: '#C9A84C', fontSize: scaledFonts.normal, fontWeight: '600' }}>Terms</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                onPress={acceptAiConsent}
                style={{ backgroundColor: '#C9A84C', borderRadius: 10, paddingVertical: 14, alignItems: 'center' }}
                accessibilityRole="button"
              >
                <Text style={{ color: '#09090b', fontSize: scaledFonts.medium, fontWeight: '700' }}>I Understand — Continue</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* PRICE ALERTS */}
      {showAddAlertModal && (
        <View {...alertSwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => { setShowAddAlertModal(false); setNewAlert({ metal: 'silver', targetPrice: '', direction: 'above' }); }} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>Price Alerts</Text>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {/* TODO v2.1: ATH alerts section removed — implement with backend tracking */}

        {/* Custom Price Alert */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16, marginBottom: 12 }}>New Alert</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 16 }}>
            {alertScreenSubtitle({ platform: Platform.OS })}
          </Text>

          {/* Metal Selection */}
          <Text style={{ color: colors.text, fontWeight: '600', marginBottom: 8 }}>Metal</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {[
              { key: 'silver', label: 'Silver', color: colors.silver },
              { key: 'gold', label: 'Gold', color: colors.gold },
              { key: 'platinum', label: 'Platinum', color: colors.platinum },
              { key: 'palladium', label: 'Palladium', color: colors.palladium },
            ].map((m) => (
              <TouchableOpacity
                key={m.key}
                style={{
                  width: '47%',
                  paddingVertical: 12,
                  borderRadius: 8,
                  backgroundColor: newAlert.metal === m.key
                    ? m.color
                    : (isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'),
                  alignItems: 'center',
                }}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setNewAlert(prev => ({ ...prev, metal: m.key }));
                }}
              >
                <Text style={{
                  color: newAlert.metal === m.key ? '#000' : colors.text,
                  fontWeight: '600',
                }}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Direction Selection */}
          <Text style={{ color: colors.text, fontWeight: '600', marginBottom: 8 }}>Alert When Price Goes...</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
            {[
              { key: 'above', label: '↑ Above' },
              { key: 'below', label: '↓ Below' },
            ].map((option) => (
              <TouchableOpacity
                key={option.key}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 8,
                  backgroundColor: newAlert.direction === option.key
                    ? (option.key === 'above' ? colors.success : colors.error)
                    : (isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'),
                  alignItems: 'center',
                }}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setNewAlert(prev => ({ ...prev, direction: option.key }));
                }}
              >
                <Text style={{
                  color: newAlert.direction === option.key ? '#fff' : colors.text,
                  fontWeight: '600',
                }}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Target Price Input */}
          <Text style={{ color: colors.text, fontWeight: '600', marginBottom: 8 }}>Target Price ($/oz)</Text>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: isDarkMode ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.05)',
            borderRadius: 8,
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: colors.border,
          }}>
            <Text style={{ color: colors.text, fontSize: 16, marginRight: 4 }}>$</Text>
            <TextInput
              style={{ flex: 1, color: colors.text, fontSize: 16, paddingVertical: 14 }}
              value={newAlert.targetPrice}
              onChangeText={(value) => setNewAlert(prev => ({ ...prev, targetPrice: value }))}
              keyboardType="decimal-pad"
              placeholder={{ gold: '4500.00', silver: '75.00', platinum: '2100.00', palladium: '1740.00' }[newAlert.metal] || '75.00'}
              placeholderTextColor={colors.muted}
            />
          </View>
          <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>
            Current {{ gold: 'gold', silver: 'silver', platinum: 'platinum', palladium: 'palladium' }[newAlert.metal]} spot: ${{ gold: goldSpot, silver: silverSpot, platinum: platinumSpot, palladium: palladiumSpot }[newAlert.metal]?.toFixed(2)}/oz
          </Text>
        </View>

        {/* Create / Update Alert Button */}
        <TouchableOpacity
          style={{
            backgroundColor: colors.gold,
            padding: 16,
            borderRadius: 10,
            alignItems: 'center',
            opacity: creatingAlert ? 0.7 : 1,
          }}
          onPress={createPriceAlert}
          disabled={creatingAlert}
          accessibilityState={{ disabled: creatingAlert, busy: creatingAlert }}
        >
          {creatingAlert ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={{ color: '#000', fontWeight: '700', fontSize: 16 }}>Create Alert</Text>
          )}
        </TouchableOpacity>

        {!expoPushToken && (() => {
          const hint = pushHint({ platform: Platform.OS });
          return (
          <View style={{ marginTop: 16, alignItems: 'center' }}>
            <Text style={{ color: colors.error, fontSize: 12, textAlign: 'center', marginBottom: hint.showEnableButton ? 10 : 0 }}>
              {hint.text}
            </Text>
            {hint.showEnableButton && (
            <TouchableOpacity
              style={{
                backgroundColor: '#FF9500',
                paddingHorizontal: 20,
                paddingVertical: 10,
                borderRadius: 8,
              }}
              onPress={async () => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                const token = await registerForPushNotifications();
                if (token) {
                  setExpoPushToken(token);
                  Alert.alert('Notifications Enabled', 'You will now receive price alert notifications.');
                } else {
                  let granted = false;
                  try {
                    granted = (await Notifications.getPermissionsAsync()).status === 'granted';
                  } catch (e) {}
                  const off = pushOffAlert({ platform: Platform.OS, granted });
                  Alert.alert(off.title, off.message, off.openSettings ? [
                    { text: 'Open Settings', onPress: () => Linking.openSettings() },
                    { text: 'Cancel', style: 'cancel' },
                  ] : [{ text: 'OK' }]);
                }
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>Enable Notifications</Text>
            </TouchableOpacity>
            )}
          </View>
          );
        })()}

        {/* Saved Alerts List */}
        {priceAlerts.length > 0 && (
          <View style={{ marginTop: 24 }}>
            <View style={{ height: 1, backgroundColor: colors.border, marginBottom: 16 }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>Your Alerts</Text>
              <TouchableOpacity onPress={clearAllAlerts} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={{ color: '#F44336', fontSize: 13, fontWeight: '600' }}>Clear All</Text>
              </TouchableOpacity>
            </View>
            {priceAlerts.map((alert) => (
              <SwipeableAlertRow
                key={alert.id}
                alert={alert}
                colors={colors}
                onDelete={deletePriceAlertDirect}
                onToggle={togglePriceAlert}
                spotPrices={{ gold: goldSpot, silver: silverSpot, platinum: platinumSpot, palladium: palladiumSpot }}
              />
            ))}
          </View>
        )}
            </ScrollView>
          </SafeAreaView>
        </View>
      )}

      {/* STACK MILESTONES */}
      {showMilestoneModal && (
        <View {...milestoneSwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => { setShowMilestoneModal(false); setTempSilverMilestone(''); setTempGoldMilestone(''); }} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>Stack Milestones</Text>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View style={{ marginBottom: 20 }}>
          <Text style={{ color: colors.muted, marginBottom: 16, fontSize: scaledFonts.small }}>
            Set custom goals for your stack. Leave blank to use default milestones.
          </Text>

          {/* Current Progress Summary */}
          <View style={{
            backgroundColor: isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
            padding: 12,
            borderRadius: 8,
            marginBottom: 20
          }}>
            <Text style={{ color: colors.muted, fontSize: scaledFonts.tiny, marginBottom: 4 }}>Current Stack</Text>
            <Text style={{ color: colors.silver, fontWeight: '600', fontSize: scaledFonts.normal }}>
              Silver: {totalSilverOzt.toFixed(1)} oz
            </Text>
            <Text style={{ color: colors.gold, fontWeight: '600', fontSize: scaledFonts.normal }}>
              Gold: {totalGoldOzt.toFixed(3)} oz
            </Text>
          </View>

          {/* Silver Milestone Input */}
          <Text style={{ color: colors.text, fontWeight: '600', marginBottom: 8, fontSize: scaledFonts.normal }}>Silver Goal (oz)</Text>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: isDarkMode ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.05)',
            borderRadius: 8,
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: colors.border,
            marginBottom: 12,
          }}>
            <TextInput
              style={{ flex: 1, color: colors.text, fontSize: scaledFonts.medium, paddingVertical: 14 }}
              value={tempSilverMilestone}
              onChangeText={setTempSilverMilestone}
              keyboardType="decimal-pad"
              placeholder={`Default: ${defaultSilverMilestones.find(m => totalSilverOzt < m) || 1000}`}
              placeholderTextColor={colors.muted}
            />
            <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>oz</Text>
          </View>

          {/* Quick Silver Suggestions */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            {[100, 250, 500, 1000].map((val) => (
              <TouchableOpacity
                key={`silver-${val}`}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 16,
                  backgroundColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
                }}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setTempSilverMilestone(val.toString());
                }}
              >
                <Text style={{ color: colors.silver, fontSize: scaledFonts.small }}>{val} oz</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Gold Milestone Input */}
          <Text style={{ color: colors.text, fontWeight: '600', marginBottom: 8, fontSize: scaledFonts.normal }}>Gold Goal (oz)</Text>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: isDarkMode ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.05)',
            borderRadius: 8,
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: colors.border,
            marginBottom: 12,
          }}>
            <TextInput
              style={{ flex: 1, color: colors.text, fontSize: scaledFonts.medium, paddingVertical: 14 }}
              value={tempGoldMilestone}
              onChangeText={setTempGoldMilestone}
              keyboardType="decimal-pad"
              placeholder={`Default: ${defaultGoldMilestones.find(m => totalGoldOzt < m) || 100}`}
              placeholderTextColor={colors.muted}
            />
            <Text style={{ color: colors.muted, fontSize: scaledFonts.normal }}>oz</Text>
          </View>

          {/* Quick Gold Suggestions */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            {[5, 10, 25, 50].map((val) => (
              <TouchableOpacity
                key={`gold-${val}`}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 16,
                  backgroundColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
                }}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setTempGoldMilestone(val.toString());
                }}
              >
                <Text style={{ color: colors.gold, fontSize: scaledFonts.small }}>{val} oz</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={{
            backgroundColor: colors.gold,
            padding: 16,
            borderRadius: 10,
            alignItems: 'center',
            marginBottom: 12,
          }}
          onPress={saveMilestones}
        >
          <Text style={{ color: '#000', fontWeight: '700', fontSize: scaledFonts.medium }}>Save Goals</Text>
        </TouchableOpacity>

        {/* Reset to Defaults Button */}
        {(customSilverMilestone || customGoldMilestone) && (
          <TouchableOpacity
            style={{
              padding: 12,
              borderRadius: 10,
              alignItems: 'center',
              backgroundColor: isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
            }}
            onPress={async () => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setCustomSilverMilestone(null);
              setCustomGoldMilestone(null);
              setTempSilverMilestone('');
              setTempGoldMilestone('');
              await AsyncStorage.removeItem('stack_silver_milestone');
              await AsyncStorage.removeItem('stack_gold_milestone');
              setShowMilestoneModal(false);
            }}
          >
            <Text style={{ color: colors.muted, fontWeight: '500', fontSize: scaledFonts.normal }}>Reset to Default Milestones</Text>
          </TouchableOpacity>
        )}
            </ScrollView>
          </SafeAreaView>
        </View>
      )}

      {/* Scanned Items Preview Modal */}
      <ModalWrapper
        visible={showScannedItemsPreview}
        onClose={() => {
          setShowScannedItemsPreview(false);
          setScannedItems([]);
          setScannedMetadata({ purchaseDate: '', purchaseTime: '', dealer: '' });
        }}
        title="Receipt Scanned"
        colors={colors}
        isDarkMode={isDarkMode}
      >
        <View style={{ marginBottom: 16 }}>
          <Text style={{ color: colors.success, fontSize: 18, fontWeight: '600', marginBottom: 4 }}>
            Found {scannedItems.length} Item{scannedItems.length > 1 ? 's' : ''}
          </Text>
          {scannedMetadata.dealer && (
            <Text style={{ color: colors.muted, fontSize: 12 }}>Dealer: {scannedMetadata.dealer}</Text>
          )}
          {scannedMetadata.purchaseDate && (
            <Text style={{ color: colors.muted, fontSize: 12 }}>Date: {scannedMetadata.purchaseDate}{scannedMetadata.purchaseTime ? ` at ${scannedMetadata.purchaseTime}` : ''}</Text>
          )}
        </View>

        {scannedItems.map((item, index) => {
          const itemMetal = item.metal || 'silver';
          const itemColor = itemMetal === 'silver' ? colors.silver : colors.gold;

          return (
            <View key={index} style={[styles.card, { marginBottom: 12, padding: 12, borderLeftWidth: 3, borderLeftColor: itemColor }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>{item.productName || 'Unknown Item'}</Text>
                  <Text style={{ color: itemColor, fontSize: 12, marginTop: 2 }}>
                    {itemMetal.toUpperCase()} • {item.ozt ?? 0} oz{(item.quantity ?? 1) > 1 ? ` • Qty: ${item.quantity}` : ''}
                  </Text>
                </View>
              </View>

              {/* Editable Price Fields */}
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.muted, fontSize: 10, marginBottom: 4 }}>Unit Price</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardBg, borderRadius: 6, paddingHorizontal: 8 }}>
                    <Text style={{ color: colors.text, fontSize: 14 }}>$</Text>
                    <TextInput
                      style={{ flex: 1, color: colors.text, fontSize: 14, paddingVertical: 8 }}
                      value={(item.unitPrice ?? 0).toFixed(2)}
                      keyboardType="decimal-pad"
                      onChangeText={(value) => updateScannedItemPrice(index, 'unitPrice', value)}
                      selectTextOnFocus
                    />
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.muted, fontSize: 10, marginBottom: 4 }}>Line Total{(item.quantity ?? 1) > 1 ? ` (×${item.quantity})` : ''}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardBg, borderRadius: 6, paddingHorizontal: 8 }}>
                    <Text style={{ color: colors.text, fontSize: 14 }}>$</Text>
                    <TextInput
                      style={{ flex: 1, color: colors.text, fontSize: 14, paddingVertical: 8 }}
                      value={(item.extPrice ?? 0).toFixed(2)}
                      keyboardType="decimal-pad"
                      onChangeText={(value) => updateScannedItemPrice(index, 'extPrice', value)}
                      selectTextOnFocus
                    />
                  </View>
                </View>
              </View>

              {(item.spotPrice ?? 0) > 0 && (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                  <Text style={{ color: colors.muted, fontSize: 11 }}>
                    Spot: ${(item.spotPrice ?? 0).toFixed(2)}
                  </Text>
                  {(item.premium ?? 0) !== 0 && (
                    <Text style={{ color: (item.premium ?? 0) > 0 ? colors.gold : colors.error, fontSize: 11 }}>
                      Premium: ${(item.premium ?? 0).toFixed(2)}
                    </Text>
                  )}
                </View>
              )}

              {/* Price warning for suspicious values */}
              {item.priceWarning && (
                <View style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)', padding: 8, borderRadius: 6, marginTop: 8 }}>
                  <Text style={{ color: colors.error, fontSize: 11 }}>{item.priceWarning}</Text>
                </View>
              )}

              <TouchableOpacity
                style={{
                  marginTop: 10,
                  paddingVertical: 6,
                  paddingHorizontal: 12,
                  backgroundColor: 'rgba(251,191,36,0.2)',
                  borderRadius: 6,
                  alignSelf: 'flex-start',
                }}
                onPress={() => editScannedItem(index)}
              >
                <Text style={{ color: colors.gold, fontSize: 12, fontWeight: '600' }}>Edit All Details</Text>
              </TouchableOpacity>
            </View>
          );
        })}

        {/* AI Disclaimer */}
        <Text style={{ color: colors.muted, fontSize: 11, textAlign: 'center', marginTop: 12, marginBottom: 8 }}>
          AI scanner may make mistakes. Please verify all values before adding.
        </Text>

        <View style={{ marginTop: 8 }}>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.success, marginBottom: 8 }]}
            onPress={confirmScannedItems}
          >
            <Text style={{ color: '#000', fontWeight: '600', fontSize: 16 }}>
              {scannedItems.length === 1
                ? 'Add Item'
                : `Add All ${scannedItems.length} Items`}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.buttonOutline]}
            onPress={() => {
              setShowScannedItemsPreview(false);
              setScannedItems([]);
              setScannedMetadata({ purchaseDate: '', purchaseTime: '', dealer: '' });
            }}
          >
            <Text style={{ color: colors.text }}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </ModalWrapper>

      {/* Dealer Selector Modal */}
      <Modal visible={showDealerSelector} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: isDarkMode ? '#1a1a2e' : '#ffffff', maxHeight: '80%' }]}>
            {/* Header */}
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Select Dealer</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowDealerSelector(false);
                  setPendingImportFile(null);
                  setSelectedDealer(null);
                }}
                style={[styles.closeButton, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }]}
                hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
              >
                <Text style={[styles.closeButtonText, { color: colors.text }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ padding: 20 }} showsVerticalScrollIndicator={false}>
              <Text style={{ color: colors.muted, marginBottom: 16, fontSize: 14 }}>
                We couldn't auto-detect the format. Select the dealer this CSV came from, or choose Generic if unsure.
              </Text>

              {Object.entries(DEALER_TEMPLATES)
                .filter(([key]) => key !== 'stacktracker') // Stack Tracker format is auto-detected
                .map(([key, template]) => (
                <TouchableOpacity
                  key={key}
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.cardBg,
                      borderColor: selectedDealer === key ? colors.gold : colors.border,
                      borderWidth: selectedDealer === key ? 2 : 1,
                      marginBottom: 12,
                      padding: 16,
                    },
                  ]}
                  onPress={() => setSelectedDealer(key)}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ color: colors.text, fontWeight: '600', fontSize: 16 }}>{template.name}</Text>
                    {selectedDealer === key && <Text style={{ color: colors.gold, fontSize: 18 }}>✓</Text>}
                  </View>
                  <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{template.instructions}</Text>
                </TouchableOpacity>
              ))}

              <View style={{ height: 20 }} />
            </ScrollView>

            {/* Footer buttons */}
            <View style={{ flexDirection: 'row', gap: 8, padding: 20, paddingTop: 0 }}>
              <TouchableOpacity
                style={[styles.buttonOutline, { flex: 1 }]}
                onPress={() => {
                  setShowDealerSelector(false);
                  setPendingImportFile(null);
                  setSelectedDealer(null);
                }}
              >
                <Text style={{ color: colors.text }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, { flex: 1, backgroundColor: selectedDealer ? colors.success : colors.muted, opacity: selectedDealer ? 1 : 0.5 }]}
                onPress={() => selectedDealer && handleDealerSelected(selectedDealer)}
                disabled={!selectedDealer}
              >
                <Text style={{ color: '#000', fontWeight: '600' }}>Continue</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Import Preview Modal */}
      {/* Import Preview Modal - Custom structure for FlatList */}
      <Modal visible={showImportPreview} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: isDarkMode ? '#1a1a2e' : '#ffffff' }]}>
            {/* Header */}
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Import Preview</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowImportPreview(false);
                  setImportData([]);
                }}
                style={[styles.closeButton, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }]}
                hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
              >
                <Text style={[styles.closeButtonText, { color: colors.text }]}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* FlatList with header and footer */}
            <FlatList
              data={importData}
              keyExtractor={(item, index) => index.toString()}
              ListHeaderComponent={
                <Text style={{ color: colors.text, marginBottom: 16, fontWeight: '600', paddingHorizontal: 20 }}>
                  Found {importData.length} item{importData.length > 1 ? 's' : ''}. Tap any item to edit before importing:
                </Text>
              }
              contentContainerStyle={{ paddingBottom: 20 }}
              renderItem={({ item, index }) => {
                const itemColor = item.metal === 'silver' ? colors.silver : colors.gold;
                const hasAutoDetected = item.autoDetected && (item.autoDetected.metal || item.autoDetected.ozt);

                return (
                  <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border, marginBottom: 12, padding: 12, borderLeftWidth: 3, borderLeftColor: itemColor, marginHorizontal: 20 }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>{item.productName}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2, flexWrap: 'wrap', gap: 4 }}>
                          <Text style={{ color: itemColor, fontSize: 12 }}>
                            {item.metal.toUpperCase()} • {item.ozt} oz{item.quantity > 1 ? ` • Qty: ${item.quantity}` : ''}
                          </Text>
                          {item.autoDetected?.metal && (
                            <View style={{ backgroundColor: 'rgba(251,191,36,0.2)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                              <Text style={{ color: colors.gold, fontSize: 9, fontWeight: '600' }}>AUTO-METAL</Text>
                            </View>
                          )}
                          {item.autoDetected?.ozt && (
                            <View style={{ backgroundColor: 'rgba(148,163,184,0.2)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                              <Text style={{ color: colors.silver, fontSize: 9, fontWeight: '600' }}>AUTO-OZT</Text>
                            </View>
                          )}
                        </View>
                      </View>
                      <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>
                        ${(item.unitPrice * item.quantity).toFixed(2)}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                      <Text style={{ color: colors.muted, fontSize: 11 }}>
                        ${item.unitPrice.toFixed(2)} per item
                      </Text>
                      {item.datePurchased && (
                        <Text style={{ color: colors.muted, fontSize: 11 }}>
                          {item.datePurchased}
                        </Text>
                      )}
                    </View>

                    {item.source && (
                      <Text style={{ color: colors.muted, fontSize: 11, marginTop: 2 }}>
                        From: {item.source}
                      </Text>
                    )}

                    <TouchableOpacity
                      style={{
                        marginTop: 8,
                        paddingVertical: 6,
                        paddingHorizontal: 12,
                        backgroundColor: 'rgba(251,191,36,0.2)',
                        borderRadius: 6,
                        alignSelf: 'flex-start',
                      }}
                      onPress={() => editImportedItem(index)}
                    >
                      <Text style={{ color: colors.gold, fontSize: 12, fontWeight: '600' }}>Edit</Text>
                    </TouchableOpacity>
                  </View>
                );
              }}
            />

            {/* Footer buttons */}
            <View style={{ flexDirection: 'row', gap: 8, padding: 20, paddingTop: 0 }}>
              <TouchableOpacity
                style={[styles.buttonOutline, { flex: 1 }]}
                onPress={() => {
                  setShowImportPreview(false);
                  setImportData([]);
                }}
              >
                <Text style={{ color: colors.text }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, { flex: 1, backgroundColor: colors.success }]}
                onPress={confirmImport}
              >
                <Text style={{ color: '#000', fontWeight: '600' }}>Import {importData.length} Items</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ===== COMPARE DEALERS SCREEN ===== */}
      {currentScreen === 'CompareDealers' && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setCurrentScreen(HOME_SCREEN); }} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>Compare Dealer Prices</Text>
            </View>
            {(() => {
              const spotMap = { gold: goldSpot, silver: silverSpot, platinum: platinumSpot, palladium: palladiumSpot };

              const metalPills = [
                { key: 'silver', label: 'Silver' },
                { key: 'gold', label: 'Gold' },
              ];

              const currentSpot = spotMap[dealerMetal] || 0;

              return (
                <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
                  {/* Metal selector pills */}
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                    {metalPills.map(m => (
                      <TouchableOpacity
                        key={m.key}
                        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setDealerMetal(m.key); }}
                        style={{
                          paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginRight: 8,
                          backgroundColor: dealerMetal === m.key ? 'rgba(212,168,67,0.25)' : 'rgba(255,255,255,0.08)',
                          borderWidth: 1, borderColor: dealerMetal === m.key ? colors.gold : 'transparent',
                        }}
                      >
                        <Text style={{ color: dealerMetal === m.key ? colors.gold : colors.muted, fontSize: scaledFonts.small, fontWeight: dealerMetal === m.key ? '700' : '500' }}>
                          {m.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  {/* Spot price reference */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16, paddingHorizontal: 4 }}>
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.small }}>
                      Live Spot: <Text style={{ color: colors.gold, fontWeight: '700' }}>${currentSpot.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>/oz
                    </Text>
                  </View>

                  {/* Loading state */}
                  {dealerLoading && (
                    <View style={{ paddingTop: 40 }}>
                      {[1,2,3].map(i => (
                        <View key={i} style={{ backgroundColor: colors.cardBg, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border }}>
                          <View style={{ height: 18, width: '60%', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 6, marginBottom: 12 }} />
                          <View style={{ height: 14, width: '40%', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 6, marginBottom: 16 }} />
                          {[1,2,3].map(j => (
                            <View key={j} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
                              <View style={{ height: 14, width: '30%', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 6 }} />
                              <View style={{ height: 14, width: '20%', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 6 }} />
                            </View>
                          ))}
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Error / coming soon state */}
                  {!dealerLoading && (dealerError || !dealerData?.products?.length) && (
                    <View style={{ paddingTop: 20, paddingHorizontal: 4 }}>
                      {/* Affiliate disclosure, shown before any dealer link */}
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginBottom: 16, lineHeight: scaledFonts.small * 1.5 }}>
                        We may earn a commission from these links.
                      </Text>

                      {/* APMEX Quick Links */}
                      <Text style={{ color: colors.text, fontSize: scaledFonts.large, fontWeight: '700', marginBottom: 4 }}>Shop APMEX</Text>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginBottom: 16, lineHeight: scaledFonts.small * 1.5 }}>
                        Browse products on one of the largest online bullion dealers.
                      </Text>
                      {[
                        { label: 'Best Sellers', sub: 'Most popular products', url: 'https://track.flexlinkspro.com/g.ashx?foid=156074.13444.1055574&trid=1546671.246173&foc=16&fot=9999&fos=6' },
                        { label: 'Silver Eagles', sub: 'American Silver Eagle coins', url: 'https://track.flexlinkspro.com/g.ashx?foid=156074.13444.1055589&trid=1546671.246173&foc=16&fot=9999&fos=6' },
                        { label: 'Gold Eagles', sub: 'American Gold Eagle coins', url: 'https://track.flexlinkspro.com/g.ashx?foid=156074.13444.1055590&trid=1546671.246173&foc=16&fot=9999&fos=6' },
                        { label: 'Browse All', sub: 'Full APMEX catalog', url: 'https://track.flexlinkspro.com/g.ashx?foid=156074.13444.1099573&trid=1546671.246173&foc=16&fot=9999&fos=6' },
                      ].map((link, i) => (
                        <TouchableOpacity
                          key={i}
                          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openDealerLink(link.url, openInBrowser, showDealerLinkFailed); }}
                          style={{
                            backgroundColor: colors.cardBg, borderRadius: 12, padding: 14, marginBottom: 10,
                            borderWidth: 1, borderColor: colors.border,
                            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                          }}
                        >
                          <View>
                            <Text style={{ color: colors.text, fontSize: scaledFonts.normal, fontWeight: '600' }}>{link.label}</Text>
                            <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginTop: 2 }}>{link.sub}</Text>
                          </View>
                          <Text style={{ color: colors.gold, fontSize: 18 }}>→</Text>
                        </TouchableOpacity>
                      ))}

                      {/* SD Bullion Quick Links */}
                      <Text style={{ color: colors.text, fontSize: scaledFonts.large, fontWeight: '700', marginTop: 20, marginBottom: 4 }}>Shop SD Bullion</Text>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginBottom: 16, lineHeight: scaledFonts.small * 1.5 }}>
                        Competitive premiums and frequent deals.
                      </Text>
                      {[
                        { label: 'Deals', sub: 'Current sales and specials', url: 'https://www.awin1.com/cread.php?awinmid=78598&awinaffid=2844460&ued=https%3A%2F%2Fsdbullion.com%2Fdeals' },
                        { label: 'Silver Eagles', sub: 'American Silver Eagle coins', url: 'https://www.awin1.com/cread.php?awinmid=78598&awinaffid=2844460&ued=https%3A%2F%2Fsdbullion.com%2Fsilver%2Fus-mint-american-silver-eagle-coins%2Fsilver-american-eagles-1-ounce' },
                        { label: 'Gold Eagles', sub: 'American Gold Eagle coins', url: 'https://www.awin1.com/cread.php?awinmid=78598&awinaffid=2844460&ued=https%3A%2F%2Fsdbullion.com%2Fgold%2Famerican-gold-eagle-coins' },
                        { label: 'Browse All', sub: 'Full SD Bullion catalog', url: 'https://www.awin1.com/cread.php?awinmid=78598&awinaffid=2844460&ued=https%3A%2F%2Fsdbullion.com' },
                      ].map((link, i) => (
                        <TouchableOpacity
                          key={`sd-${i}`}
                          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openDealerLink(link.url, openInBrowser, showDealerLinkFailed); }}
                          style={{
                            backgroundColor: colors.cardBg, borderRadius: 12, padding: 14, marginBottom: 10,
                            borderWidth: 1, borderColor: colors.border,
                            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                          }}
                        >
                          <View>
                            <Text style={{ color: colors.text, fontSize: scaledFonts.normal, fontWeight: '600' }}>{link.label}</Text>
                            <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginTop: 2 }}>{link.sub}</Text>
                          </View>
                          <Text style={{ color: colors.gold, fontSize: 18 }}>→</Text>
                        </TouchableOpacity>
                      ))}

                      {/* Money Metals Quick Links (Awin) */}
                      <Text style={{ color: colors.text, fontSize: scaledFonts.large, fontWeight: '700', marginTop: 20, marginBottom: 4 }}>Shop Money Metals</Text>
                      <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginBottom: 16, lineHeight: scaledFonts.small * 1.5 }}>
                        Coins, bars and current specials.
                      </Text>
                      {[
                        { label: 'Specials', sub: 'Current specials', url: 'https://www.awin1.com/cread.php?awinmid=88985&awinaffid=2844460&ued=https%3A%2F%2Fwww.moneymetals.com%2Fbuy%2Fspecials' },
                        { label: 'Silver Eagles', sub: 'American Silver Eagle coins', url: 'https://www.awin1.com/cread.php?awinmid=88985&awinaffid=2844460&ued=https%3A%2F%2Fwww.moneymetals.com%2Fbuy%2Fsilver%2Fcoins%2Famerican-silver-eagle' },
                        { label: 'Gold Eagles', sub: 'American Gold Eagle coins', url: 'https://www.awin1.com/cread.php?awinmid=88985&awinaffid=2844460&ued=https%3A%2F%2Fwww.moneymetals.com%2Fbuy%2Fgold%2Fcoins%2Famerican-gold-eagle' },
                        { label: 'Browse All', sub: 'Full Money Metals catalog', url: 'https://www.awin1.com/cread.php?awinmid=88985&awinaffid=2844460&ued=https%3A%2F%2Fwww.moneymetals.com' },
                      ].map((link, i) => (
                        <TouchableOpacity
                          key={`mm-${i}`}
                          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openDealerLink(link.url, openInBrowser, showDealerLinkFailed); }}
                          style={{
                            backgroundColor: colors.cardBg, borderRadius: 12, padding: 14, marginBottom: 10,
                            borderWidth: 1, borderColor: colors.border,
                            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                          }}
                        >
                          <View>
                            <Text style={{ color: colors.text, fontSize: scaledFonts.normal, fontWeight: '600' }}>{link.label}</Text>
                            <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginTop: 2 }}>{link.sub}</Text>
                          </View>
                          <Text style={{ color: colors.gold, fontSize: 18 }}>→</Text>
                        </TouchableOpacity>
                      ))}

                      {/* Coming soon notice */}
                      <View style={{ alignItems: 'center', paddingTop: 30, paddingHorizontal: 20 }}>
                        <Text style={{ color: colors.muted, fontSize: scaledFonts.small, textAlign: 'center', lineHeight: scaledFonts.small * 1.5 }}>
                          Live price comparison across multiple dealers coming soon.
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* Product list */}
                  {!dealerLoading && dealerData?.products?.length > 0 && dealerData.products.map((product, idx) => {
                    const bestPrice = product.dealers?.[0]?.price;
                    const premiumAmt = bestPrice && currentSpot ? bestPrice - (currentSpot * (product.weight_oz || 1)) : null;
                    const premiumPct = premiumAmt && currentSpot ? (premiumAmt / (currentSpot * (product.weight_oz || 1))) * 100 : null;

                    return (
                      <View key={product.id || idx} style={{ backgroundColor: colors.cardBg, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border }}>
                        {/* Product header */}
                        <Text style={{ color: colors.text, fontSize: scaledFonts.normal, fontWeight: '700', marginBottom: 4 }}>{product.name}</Text>
                        {product.weight_oz && (
                          <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginBottom: 12 }}>
                            {product.weight_oz} oz {dealerMetal.charAt(0).toUpperCase() + dealerMetal.slice(1)}
                            {premiumPct != null && ` · Best premium: ${premiumPct.toFixed(1)}%`}
                          </Text>
                        )}

                        {/* Dealer rows sorted by price */}
                        {(product.dealers || []).map((dealer, dIdx) => {
                          const dPremium = dealer.price && currentSpot ? ((dealer.price / (currentSpot * (product.weight_oz || 1))) - 1) * 100 : null;
                          const isBest = dIdx === 0;
                          return (
                            <View key={dealer.name || dIdx} style={{
                              flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                              paddingVertical: 10,
                              borderTopWidth: dIdx > 0 ? 1 : 0, borderTopColor: 'rgba(255,255,255,0.06)',
                            }}>
                              <View style={{ flex: 1 }}>
                                <Text style={{ color: isBest ? colors.gold : colors.text, fontSize: scaledFonts.normal, fontWeight: isBest ? '700' : '500' }}>
                                  {dealer.name}
                                  {isBest && ' ★'}
                                </Text>
                                {dealer.in_stock === false && (
                                  <Text style={{ color: '#ef4444', fontSize: scaledFonts.small, marginTop: 2 }}>Out of stock</Text>
                                )}
                              </View>
                              <View style={{ alignItems: 'flex-end' }}>
                                <Text style={{ color: isBest ? colors.gold : colors.text, fontSize: scaledFonts.normal, fontWeight: '700' }}>
                                  ${dealer.price?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </Text>
                                {dPremium != null && (
                                  <Text style={{ color: colors.muted, fontSize: scaledFonts.small, marginTop: 1 }}>
                                    +{dPremium.toFixed(1)}% over spot
                                  </Text>
                                )}
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    );
                  })}

                  {/* Updated timestamp */}
                  {!dealerLoading && dealerData?.updated_at && (
                    <Text style={{ color: colors.muted, fontSize: scaledFonts.small, textAlign: 'center', marginTop: 8 }}>
                      Last updated: {new Date(dealerData.updated_at).toLocaleString()}
                    </Text>
                  )}
                </ScrollView>
              );
            })()}
          </SafeAreaView>
        </View>
      )}

      {/* Detail View Modal */}
      {showDetailView && (
        <View {...detailSwipe.panHandlers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 9998 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' }}>
              <TouchableOpacity onPress={() => { setShowDetailView(false); setDetailItem(null); setDetailMetal(null); }} style={{ marginRight: 12 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: '#C9A84C', fontSize: 28, fontWeight: '300' }}>{'\u2039'}</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>Holding Details</Text>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {detailItem && (
          <>
            <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { fontSize: scaledFonts.xlarge, color: colors.text }]}>{detailItem.productName}</Text>
              {detailItem.datePurchased && (
                <View style={styles.statRow}>
                  <Text style={[styles.statRowLabel, { fontSize: scaledFonts.small }]}>Purchase Date</Text>
                  <Text style={[styles.statRowValue, { color: colors.text, fontSize: scaledFonts.normal }]}>
                    {formatDateDisplay(detailItem.datePurchased)}{detailItem.timePurchased ? ` at ${detailItem.timePurchased}` : ''}
                  </Text>
                </View>
              )}
              {detailItem.source && (
                <View style={styles.statRow}>
                  <Text style={[styles.statRowLabel, { fontSize: scaledFonts.small }]}>Dealer</Text>
                  <Text style={[styles.statRowValue, { color: colors.text, fontSize: scaledFonts.normal }]}>{detailItem.source}</Text>
                </View>
              )}
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.statRow}>
                <Text style={[styles.statRowLabel, { fontSize: scaledFonts.small }]}>Quantity</Text>
                <Text style={[styles.statRowValue, { color: colors.text, fontSize: scaledFonts.normal }]}>{detailItem.quantity}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={[styles.statRowLabel, { fontSize: scaledFonts.small }]}>Unit Price</Text>
                <Text style={[styles.statRowValue, { color: colors.text, fontSize: scaledFonts.normal }]}>${formatCurrency(detailItem.unitPrice)}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={[styles.statRowLabel, { fontSize: scaledFonts.small }]}>Troy Ounces (each)</Text>
                <Text style={[styles.statRowValue, { color: colors.text, fontSize: scaledFonts.normal }]}>{detailItem.ozt} oz</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={[styles.statRowLabel, { fontSize: scaledFonts.small }]}>Total Weight</Text>
                <Text style={[styles.statRowValue, { color: colors.text, fontSize: scaledFonts.normal }]}>{formatOunces(detailItem.ozt * detailItem.quantity)} oz</Text>
              </View>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              {detailItem.taxes > 0 && (
                <View style={styles.statRow}>
                  <Text style={[styles.statRowLabel, { fontSize: scaledFonts.small }]}>Taxes</Text>
                  <Text style={[styles.statRowValue, { color: colors.text, fontSize: scaledFonts.normal }]}>${formatCurrency(detailItem.taxes)}</Text>
                </View>
              )}
              {detailItem.shipping > 0 && (
                <View style={styles.statRow}>
                  <Text style={[styles.statRowLabel, { fontSize: scaledFonts.small }]}>Shipping</Text>
                  <Text style={[styles.statRowValue, { color: colors.text, fontSize: scaledFonts.normal }]}>${formatCurrency(detailItem.shipping)}</Text>
                </View>
              )}
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              {(() => {
                const costBasis = getItemCostBasis(detailItem);
                const detailSpotMap = { silver: silverSpot, gold: goldSpot, platinum: platinumSpot, palladium: palladiumSpot };
                const meltValue = detailItem.ozt * detailItem.quantity * (detailSpotMap[detailMetal] || goldSpot);
                const gainLoss = meltValue - costBasis;
                const gainLossPct = costBasis > 0 ? (gainLoss / costBasis) * 100 : 0;
                const isGain = gainLoss >= 0;
                return (
                  <>
                    <View style={styles.statRow}>
                      <Text style={[styles.statRowLabel, { fontSize: scaledFonts.normal, fontWeight: '600' }]}>Total Cost Basis</Text>
                      <Text style={[styles.statRowValue, { fontSize: scaledFonts.medium, color: colors.text }]}>
                        ${formatCurrency(costBasis)}
                      </Text>
                    </View>
                    <View style={styles.statRow}>
                      <Text style={[styles.statRowLabel, { fontSize: scaledFonts.normal, fontWeight: '600' }]}>Current Value</Text>
                      <Text style={[styles.statRowValue, { fontSize: scaledFonts.medium, color: metalColorMap[detailMetal] || colors.gold }]}>
                        ${formatCurrency(meltValue)}
                      </Text>
                    </View>
                    <View style={[styles.divider, { backgroundColor: colors.border }]} />
                    <View style={styles.statRow}>
                      <Text style={[styles.statRowLabel, { fontSize: scaledFonts.normal, fontWeight: '600' }]}>Gain/Loss</Text>
                      <Text style={[styles.statRowValue, { fontSize: scaledFonts.medium, fontWeight: '700', color: isGain ? colors.success : colors.error }]}>
                        {isGain ? '+' : ''}{formatCurrency(gainLoss)} ({isGain ? '+' : ''}{gainLossPct.toFixed(1)}%)
                      </Text>
                    </View>
                  </>
                );
              })()}
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <TouchableOpacity
                style={[styles.button, { flex: 1, backgroundColor: metalColorMap[detailMetal] || colors.gold }]}
                onPress={() => {
                  setShowDetailView(false);
                  editItem(detailItem, detailMetal);
                }}
              >
                <Text style={{ color: '#000', fontWeight: '600', fontSize: scaledFonts.normal }}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.buttonOutline, { flex: 1, borderColor: colors.error }]}
                onPress={() => deleteItem(detailItem.id, detailMetal)}
              >
                <Text style={{ color: colors.error, fontWeight: '600', fontSize: scaledFonts.normal }}>Delete</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
            </ScrollView>
          </SafeAreaView>
        </View>
      )}

      {/* Sort Menu Modal */}
      <ModalWrapper
        visible={showSortMenu}
        onClose={() => setShowSortMenu(false)}
        title="Sort Holdings"
        colors={colors}
        isDarkMode={isDarkMode}
      >
        <TouchableOpacity
          style={[styles.card, sortBy === 'date-newest' && { backgroundColor: 'rgba(251,191,36,0.15)', borderColor: colors.gold }]}
          onPress={() => {
            setSortBy('date-newest');
            setShowSortMenu(false);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
        >
          <Text style={[styles.cardTitle, { marginBottom: 0, color: colors.text }]}>Date (Newest First)</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Most recent purchases first</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.card, sortBy === 'date-oldest' && { backgroundColor: 'rgba(251,191,36,0.15)', borderColor: colors.gold }]}
          onPress={() => {
            setSortBy('date-oldest');
            setShowSortMenu(false);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
        >
          <Text style={[styles.cardTitle, { marginBottom: 0, color: colors.text }]}>Date (Oldest First)</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Earliest purchases first</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.card, sortBy === 'value-high' && { backgroundColor: 'rgba(251,191,36,0.15)', borderColor: colors.gold }]}
          onPress={() => {
            setSortBy('value-high');
            setShowSortMenu(false);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
        >
          <Text style={[styles.cardTitle, { marginBottom: 0, color: colors.text }]}>Value (High to Low)</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Highest value first</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.card, sortBy === 'value-low' && { backgroundColor: 'rgba(251,191,36,0.15)', borderColor: colors.gold }]}
          onPress={() => {
            setSortBy('value-low');
            setShowSortMenu(false);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
        >
          <Text style={[styles.cardTitle, { marginBottom: 0, color: colors.text }]}>Value (Low to High)</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Lowest value first</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.card, sortBy === 'name' && { backgroundColor: 'rgba(251,191,36,0.15)', borderColor: colors.gold }]}
          onPress={() => {
            setSortBy('name');
            setShowSortMenu(false);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
        >
          <Text style={[styles.cardTitle, { marginBottom: 0, color: colors.text }]}>Name (A-Z)</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Alphabetical by product name</Text>
        </TouchableOpacity>
      </ModalWrapper>


      {/* First Launch Tutorial */}
      <Tutorial
        visible={showTutorial}
        onComplete={handleTutorialComplete}
      />

      {/* Free week offer, once after the first holding or a Troy answer (see FREE WEEK OFFER above) */}
      {freeWeekOffer.trial && (() => {
        const copy = freeWeekOfferCopy(freeWeekOffer.trial, { guest: freeWeekOffer.guest, moment: freeWeekOffer.moment });
        const bodyLine = Math.round(scaledFonts.normal * 1.5);
        return (
          <Modal
            visible={freeWeekOffer.visible}
            transparent
            animationType="fade"
            onRequestClose={() => closeFreeWeekOffer('later')}
            onDismiss={openGoldAfterFreeWeekOffer}
          >
            <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' }}>
              <TouchableWithoutFeedback onPress={() => closeFreeWeekOffer('later')} accessible={false}>
                <View style={{ flex: 1 }} />
              </TouchableWithoutFeedback>
              <View style={{ maxHeight: '90%', backgroundColor: '#18181b', borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, borderBottomWidth: 0, borderColor: 'rgba(201,168,76,0.5)', paddingHorizontal: 24, paddingTop: 24, paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
                {/* Scrolls only when very large text makes it taller than the screen; the buttons stay put */}
                <ScrollView style={{ flexGrow: 0 }} bounces={false}>
                  <Text style={{ color: '#C9A84C', fontSize: scaledFonts.large, fontWeight: '700', marginBottom: 8 }}>{copy.title}</Text>
                  <Text style={{ color: '#e4e4e7', fontSize: scaledFonts.normal, lineHeight: bodyLine, marginBottom: 14 }}>{copy.lead}</Text>
                  {copy.points.map((point) => (
                    <View key={point} style={{ flexDirection: 'row', marginBottom: 8 }}>
                      <Text style={{ color: '#C9A84C', fontSize: scaledFonts.normal, lineHeight: bodyLine, marginRight: 8 }}>{'\u2022'}</Text>
                      <Text style={{ flex: 1, color: '#e4e4e7', fontSize: scaledFonts.normal, lineHeight: bodyLine }}>{point}</Text>
                    </View>
                  ))}
                  {copy.account && (
                    <Text style={{ color: '#a1a1aa', fontSize: scaledFonts.small, lineHeight: Math.round(scaledFonts.small * 1.5), marginTop: 6 }}>{copy.account}</Text>
                  )}
                  {copy.accountAction && (
                    <TouchableOpacity
                      onPress={() => closeFreeWeekOffer('account')}
                      style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}
                      accessibilityRole="button"
                    >
                      <Text style={{ color: '#C9A84C', fontSize: scaledFonts.small, fontWeight: '600' }}>{copy.accountAction}</Text>
                    </TouchableOpacity>
                  )}
                </ScrollView>
                <TouchableOpacity
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); closeFreeWeekOffer('start'); }}
                  style={{ backgroundColor: '#C9A84C', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 18 }}
                  accessibilityRole="button"
                >
                  <Text style={{ color: '#09090b', fontSize: scaledFonts.medium, fontWeight: '700' }}>{copy.start}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => closeFreeWeekOffer('later')}
                  style={{ paddingVertical: 14, alignItems: 'center', marginTop: 4 }}
                  accessibilityRole="button"
                >
                  <Text style={{ color: '#a1a1aa', fontSize: scaledFonts.medium, fontWeight: '600' }}>{copy.later}</Text>
                </TouchableOpacity>
                {copy.restore && (
                  <TouchableOpacity
                    onPress={() => closeFreeWeekOffer('restore')}
                    style={{ paddingVertical: 10, alignItems: 'center' }}
                    accessibilityRole="button"
                  >
                    <Text style={{ color: '#71717a', fontSize: scaledFonts.small, fontWeight: '500' }}>{copy.restore}</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </Modal>
        );
      })()}

      {/* Old custom drawer removed — replaced by React Navigation drawer */}

    </SafeAreaView>
        )}
      </Drawer.Screen>
    </Drawer.Navigator>
  );
}

// Export App wrapped with SafeAreaProvider, ErrorBoundary, AuthProvider, and NavigationContainer
export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <AuthProvider>
            <PreviewProvider>
              <NavigationContainer>
                <AppContent />
                <PreviewBottomSheet />
              </NavigationContainer>
            </PreviewProvider>
          </AuthProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

// ============================================
// STYLES
// ============================================

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f0f' },
  header: { backgroundColor: 'rgba(0,0,0,0.4)', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 20, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  headerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16 },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logoIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  logoTitle: { color: '#fff', fontWeight: '700', fontSize: 18 },
  logoSubtitle: { color: '#71717a', fontSize: 11 },
  privacyBadge: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: 'rgba(34,197,94,0.15)', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(34,197,94,0.3)' },
  content: { flex: 1, padding: 20 },
  upgradeBanner: {
    flexDirection: 'row',
    backgroundColor: '#fbbf24',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(251, 191, 36, 0.3)',
    shadowColor: '#fbbf24',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 8,
  },
  bottomTabs: { flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.8)', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', paddingTop: 10 },
  bottomTab: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  metalTabs: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  metalTab: { flex: 1, padding: 12, borderRadius: 12, borderWidth: 2, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center' },
  card: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#fff', marginBottom: 12 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  statRowLabel: { color: '#71717a', fontSize: 13 },
  statRowValue: { color: '#fff', fontWeight: '600' },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 12 },
  button: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  buttonOutline: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  itemCard: { backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)', flexDirection: 'row', alignItems: 'center' },
  itemTitle: { color: '#fff', fontWeight: '600', marginBottom: 4 },
  itemSubtitle: { color: '#71717a', fontSize: 12 },
  itemValue: { fontWeight: '600', fontSize: 16 },
  emptyState: { alignItems: 'center', padding: 40 },
  // Modal styles - improved
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', justifyContent: 'flex-start', paddingTop: Platform.OS === 'ios' ? 60 : 40 },
  modalKeyboardView: { flex: 1, backgroundColor: '#1a1a2e' },
  modalContent: {
    backgroundColor: '#1a1a2e',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    flex: 1,
    height: '100%'
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  modalTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 22 },
  closeButtonText: { color: '#fff', fontSize: 18, fontWeight: '600' },

  scanStatus: { padding: 12, borderRadius: 10, marginBottom: 16 },
  privacyItem: { color: '#a1a1aa', fontSize: 13, lineHeight: 24 },

  // Sticky button container for Add/Edit modal
  stickyButtonContainer: {
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 20 : 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    backgroundColor: '#1a1a2e',
  },
});
