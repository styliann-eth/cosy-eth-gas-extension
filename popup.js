'use strict';

const gasEl = document.getElementById('gas');
const sourceEl = document.getElementById('source');
const updatedEl = document.getElementById('updated');
const statusEl = document.getElementById('status');
const refreshBtn = document.getElementById('refresh');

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
