// Gmail SuperSearch — Background Service Worker

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') {
    chrome.tabs.create({ url: 'https://mail.google.com' });
  }
});

// Forward keyboard command to the active Gmail tab's content script
chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-overlay') {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      const tab = tabs[0];
      if (tab?.url?.includes('mail.google.com')) {
        chrome.scripting.executeScript({
          target: { tabId: tab.id, allFrames: false },
          func: () => window.dispatchEvent(new CustomEvent('ss2-toggle')),
        });
      }
    });
  }
});

// Relay messages from content script (history saves, etc.)
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'SAVE_HISTORY' && msg.query) {
    chrome.storage.local.get('searchHistory', data => {
      let h = (data.searchHistory || []).filter(x => x.query !== msg.query);
      h.unshift({ query: msg.query, ts: Date.now() });
      chrome.storage.local.set({ searchHistory: h.slice(0, 30) });
    });
  }
});
