const API_BASE = 'https://api.savelayer.app';

const viewAuth = document.getElementById('view-auth');
const viewSave = document.getElementById('view-save');
const viewSuccess = document.getElementById('view-success');
const btnSignin = document.getElementById('btn-signin');
const btnSave = document.getElementById('btn-save');
const btnSaveText = document.getElementById('btn-save-text');
const btnOpenApp = document.getElementById('btn-open-app');
const pageTitle = document.getElementById('page-title');
const pageUrl = document.getElementById('page-url');
const saveStatus = document.getElementById('save-status');
const successTags = document.getElementById('success-tags');

function showView(name) {
  viewAuth.classList.add('hidden');
  viewSave.classList.add('hidden');
  viewSuccess.classList.add('hidden');
  document.getElementById(`view-${name}`).classList.remove('hidden');
}

function showStatus(message, type = 'info') {
  saveStatus.textContent = message;
  saveStatus.className = `status ${type}`;
  saveStatus.classList.remove('hidden');
}

async function getAuthToken() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['savelayer_token'], (result) => {
      resolve(result.savelayer_token || null);
    });
  });
}

async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function init() {
  const token = await getAuthToken();

  if (!token) {
    showView('auth');
    return;
  }

  const tab = await getCurrentTab();
  pageTitle.textContent = tab.title || tab.url;
  pageUrl.textContent = tab.url;
  showView('save');
}

btnSignin.addEventListener('click', () => {
  chrome.tabs.create({ url: 'https://app.savelayer.app/login?source=extension' });
});

btnOpenApp.addEventListener('click', () => {
  chrome.tabs.create({ url: 'https://app.savelayer.app' });
});

btnSave.addEventListener('click', async () => {
  btnSave.disabled = true;
  btnSaveText.textContent = 'Saving…';
  saveStatus.classList.add('hidden');

  try {
    const token = await getAuthToken();
    const tab = await getCurrentTab();

    const response = await fetch(`${API_BASE}/save`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ url: tab.url }),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || 'Save failed');
    }

    const tags = result.data?.tags || [];
    successTags.textContent = tags.length ? `Tags: ${tags.join(', ')}` : '';
    showView('success');
  } catch (err) {
    showStatus(err.message || 'Something went wrong. Try again.', 'error');
    btnSave.disabled = false;
    btnSaveText.textContent = 'Save this page';
  }
});

// Listen for token from webapp after login
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'SAVELAYER_TOKEN') {
    chrome.storage.local.set({ savelayer_token: message.token }, () => {
      init();
    });
  }
});

init();
