// This script is used to interact with the current web page

// Listen for messages from background script
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  if (request.action === 'getSelectedText') {
    sendResponse({text: window.getSelection().toString()});
    return true;
  }
  
  if (request.action === 'countSelectedText') {
    const selectedText = window.getSelection().toString();
    if (selectedText) {
      sendResponse({text: selectedText});
    } else {
      sendResponse({text: ""});
    }
    return true;
  }
});