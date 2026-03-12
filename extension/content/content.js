// Relay auth token from web app to extension
window.addEventListener('message', (event) => {
  if (event.origin !== 'https://app.savelayer.app') return;
  if (event.data?.type !== 'SAVELAYER_TOKEN') return;

  chrome.runtime.sendMessage({
    type: 'SAVELAYER_TOKEN',
    token: event.data.token,
  });
});
