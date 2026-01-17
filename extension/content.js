console.log('C4 Editor Beads Companion content script loaded');

// Listen for messages from the popup or background
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'PING') {
        sendResponse({ status: 'OK' });
    }
});
