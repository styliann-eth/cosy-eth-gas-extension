'use strict';

const gasEl = document.getElementById('gas');
const sourceEl = document.getElementById('source');
const updatedEl = document.getElementById('updated');
const statusEl = document.getElementById('status');
const refreshBtn = document.getElementById('refresh');
const costEls = Object.fromEntries(
  [...document.querySelectorAll('[data-cost]')].map((el) => [el.dataset.cost, el])
);

const TYPICAL_TX_GAS = Object.freeze({
  'eth-transfer': 21_000,
  'erc20-transfer': 65_000,
  'uniswap-v4-swap': 150_000,
  'morpho-deposit': 165_000
});
const USD_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

refreshBtn.addEventListener('click', () => {
  void refreshGas();
});

document.addEventListener('DOMContentLoaded', () => {
  void refreshGas();
});

async function refreshGas() {
  setStatus('');
  refreshBtn.disabled = true;
  refreshBtn.classList.add('is-loading');

  try {
    const response = await sendMessage({ type: 'refreshGas' });

    if (!response?.ok || !response.snapshot) {
      throw new Error(response?.error || 'No gas snapshot returned');
    }

    renderSnapshot(response.snapshot);
    setStatus('');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    setStatus(`Failed to update: ${message}`, true);
  } finally {
    refreshBtn.disabled = false;
    refreshBtn.classList.remove('is-loading');
  }
}

function renderSnapshot(snapshot) {
  gasEl.textContent = snapshot.displayGas ?? '—';
  sourceEl.textContent = snapshot.source ?? 'PublicNode';
  updatedEl.textContent = snapshot.updatedAtIso
    ? formatDisplayDate(snapshot.updatedAtIso)
    : '—';
  renderTypicalCosts(snapshot.gasGwei, snapshot.ethUsdPrice);
}

function renderTypicalCosts(gasGwei, ethUsdPrice) {
  for (const [key, gasUnits] of Object.entries(TYPICAL_TX_GAS)) {
    const costEl = costEls[key];
    if (!costEl) continue;

    costEl.textContent = formatUsdCost(gasGwei, gasUnits, ethUsdPrice);
  }
}

function formatUsdCost(gasGwei, gasUnits, ethUsdPrice) {
  if (!Number.isFinite(gasGwei) || gasGwei < 0) return '—';
  if (!Number.isFinite(ethUsdPrice) || ethUsdPrice <= 0) return '—';

  const ethCost = gasGwei * gasUnits / 1_000_000_000;
  const usdCost = ethCost * ethUsdPrice;

  if (usdCost > 0 && usdCost < 0.01) {
    return '<$0.01';
  }

  return USD_FORMATTER.format(usdCost);
}

function formatDisplayDate(isoString) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).formatToParts(new Date(isoString));

  const values = Object.fromEntries(parts.filter((p) => p.type !== 'literal').map((p) => [p.type, p.value]));
  const day = values.day;
  const month = values.month;
  const year = values.year;
  const hour = values.hour;
  const minute = values.minute;
  const period = (values.dayPeriod || '').toUpperCase();
  return `${day} ${month} ${year}, ${hour}:${minute} ${period}`.trim();
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.hidden = !message;
  statusEl.classList.toggle('error', isError);
}

function sendMessage(message) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      const error = chrome.runtime.lastError;
      if (error) {
        reject(new Error(error.message));
      } else {
        resolve(response);
      }
    });
  });
}
