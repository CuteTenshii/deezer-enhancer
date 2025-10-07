window.addEventListener('message', async (e) => {
  if (e.source !== window) return;
  if (e.data) {
    if (e.data.source !== 'deezer-enhancer') return;

    // Forward message to background script
    await chrome.runtime.sendMessage({
      type: e.data.type,
      ...e.data.payload,
    });
  }
});
