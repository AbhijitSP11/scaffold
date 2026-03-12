// Context menu for saving links on right-click
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'savelayer-save-link',
    title: 'Save with SaveLayer',
    contexts: ['link', 'page'],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== 'savelayer-save-link') return;

  const url = info.linkUrl || info.pageUrl || tab.url;
  await saveUrl(url);
});

async function saveUrl(url) {
  const token = await getToken();
  if (!token) {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: '../icons/icon48.png',
      title: 'SaveLayer',
      message: 'Please sign in to save content.',
    });
    return;
  }

  try {
    const response = await fetch('https://api.savelayer.app/save', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ url }),
    });

    const result = await response.json();

    if (result.success) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: '../icons/icon48.png',
        title: 'SaveLayer',
        message: `Saved! ${result.data?.title || url}`,
      });
    } else {
      throw new Error(result.error);
    }
  } catch (err) {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: '../icons/icon48.png',
      title: 'SaveLayer — Error',
      message: err.message || 'Could not save. Please try again.',
    });
  }
}

function getToken() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['savelayer_token'], (result) => {
      resolve(result.savelayer_token || null);
    });
  });
}

// Handle auth token relay from web app
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'SAVELAYER_TOKEN') {
    chrome.storage.local.set({ savelayer_token: message.token }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});
