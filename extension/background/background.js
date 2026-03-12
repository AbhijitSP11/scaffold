// Minimal service worker — listens for messages from the popup

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Relay auth token from web app to local storage
  if (message.type === 'SAVELAYER_TOKEN') {
    chrome.storage.local.set({ savelayer_token: message.token }, () => {
      sendResponse({ success: true });
    });
    return true; // keep message channel open for async response
  }
});
