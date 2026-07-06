// Background Service Worker

chrome.runtime.onInstalled.addListener((details) => {
  console.log('Reply Mate Desk Extension installed. Reason:', details.reason);
});

// Listener for message passing between popup/content script and background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background received message:', message);

  if (message.action === 'TEST_MESSAGE') {
    // Process message payload
    const processedText = message.payload.toUpperCase();
    
    // Simulate background work
    setTimeout(() => {
      sendResponse({ 
        success: true, 
        reply: `Background worker received "${message.payload}" and processed it to "${processedText}"` 
      });
    }, 100);

    return true; // Keep the message channel open for asynchronous sendResponse
  }

  // Fallback response for unhandled message actions
  sendResponse({ success: false, error: `Unhandled background action: ${message.action}` });
  return false;
});
