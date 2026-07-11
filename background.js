'use strict';

const CONFIG = Object.freeze({
  rpcEndpoints: [
    { url: 'https://ethereum-rpc.publicnode.com', source: 'PublicNode' },
    { url: 'https://eth.llamarpc.com', source: 'LlamaRPC' }
  ],
  refreshSeconds: 30,
  requestTimeoutMs: 8000,
  badgeBackgroundColor: '#E79A36',
  badgeTextColor: '#16110E',
  title: 'Cosy Eth Gas'
});

const ALARM_NAME = 'refresh-cosy-eth-gas';
let inFlightRefresh = null;
let lastSnapshot = null;

chrome.runtime.onInstalled.addListener(() => {
  configureBadge();
  scheduleRefreshAlarm();
  setActionTitle();
  void refreshBadge();
});

chrome.runtime.onStartup.addListener(() => {
  configureBadge();
  scheduleRefreshAlarm();
  setActionTitle();
  void refreshBadge();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    void refreshBadge();
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message !== 'object') return false;

  if (message.type === 'getGasSnapshot') {
    sendResponse({ ok: true, snapshot: lastSnapshot });
    return false;
  }

  if (message.type === 'refreshGas') {
    refreshBadge()
      .then((snapshot) => sendResponse({ ok: true, snapshot }))
      .catch((error) => {
        const message = error instanceof Error ? error.message : String(error);
        sendResponse({ ok: false, error: message, snapshot: lastSnapshot });
      });
    return true;
  }

  return false;
});

function configureBadge() {
  chrome.action.setBadgeBackgroundColor({ color: CONFIG.badgeBackgroundColor });
  if (chrome.action.setBadgeTextColor) {
    chrome.action.setBadgeTextColor({ color: CONFIG.badgeTextColor });
  }
  chrome.action.setBadgeText({ text: '' });
}

function setActionTitle() {
  chrome.action.setTitle({ title: CONFIG.title });
}

function scheduleRefreshAlarm() {
  chrome.alarms.create(ALARM_NAME, {
    periodInMinutes: CONFIG.refreshSeconds / 60
  });
}

async function refreshBadge() {
  if (inFlightRefresh) return inFlightRefresh;

  inFlightRefresh = (async () => {
    try {
      const { gasGwei, source } = await fetchGasPriceGwei();
      const displayGas = formatOneDecimalGas(gasGwei);
      const updatedAtIso = new Date().toISOString();
      const snapshot = {
        gasGwei,
        displayGas,
        source,
        updatedAtIso
      };

      lastSnapshot = snapshot;
      chrome.action.setBadgeBackgroundColor({ color: CONFIG.badgeBackgroundColor });
      if (chrome.action.setBadgeTextColor) {
        chrome.action.setBadgeTextColor({ color: CONFIG.badgeTextColor });
      }
      chrome.action.setBadgeText({ text: formatBadgeGas(gasGwei) });
      setActionTitle();
      return snapshot;
    } catch (error) {
      clearGasBadge();
      setActionTitle();
      throw error;
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}

async function fetchGasPriceGwei() {
  const errors = [];

  for (const endpoint of CONFIG.rpcEndpoints) {
    try {
      const gasGwei = await fetchGasPriceGweiFromEndpoint(endpoint);
      return { gasGwei, source: endpoint.source };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`${endpoint.source}: ${message}`);
    }
  }

  throw new Error(`All RPC endpoints failed (${errors.join('; ')})`);
}

async function fetchGasPriceGweiFromEndpoint(endpoint) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CONFIG.requestTimeoutMs);

  try {
    const response = await fetch(endpoint.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_gasPrice',
        params: []
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`RPC HTTP ${response.status}`);
    }

    const json = await response.json();

    if (json.error) {
      throw new Error(json.error.message || 'RPC error');
    }

    if (typeof json.result !== 'string' || !json.result.startsWith('0x')) {
      throw new Error('Unexpected RPC response');
    }

    const gasGwei = hexWeiToGwei(json.result);

    if (!Number.isFinite(gasGwei) || gasGwei < 0) {
      throw new Error('Invalid gas price');
    }

    return gasGwei;
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error('Request timed out');
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

function hexWeiToGwei(hexWei) {
  return Number(BigInt(hexWei)) / 1_000_000_000;
}

function formatOneDecimalGas(gwei) {
  if (!Number.isFinite(gwei) || gwei < 0) return '—';
  if (gwei < 0.1) return '<.1';
  if (gwei < 1000) return (Math.round(gwei * 10) / 10).toFixed(1);
  return '999+';
}

function formatBadgeGas(gwei) {
  if (!Number.isFinite(gwei) || gwei < 0) return '';

  // Toolbar badge: whole gwei only, to keep the pinned icon clean.
  // Popup keeps the one-decimal display via formatOneDecimalGas().
  if (gwei < 1000) return Math.round(gwei).toString();
  return '999+';
}

function clearGasBadge() {
  chrome.action.setBadgeBackgroundColor({ color: CONFIG.badgeBackgroundColor });
  if (chrome.action.setBadgeTextColor) {
    chrome.action.setBadgeTextColor({ color: CONFIG.badgeTextColor });
  }
  chrome.action.setBadgeText({ text: '' });
}
