// Store selected text temporarily
let selectedText = '';

chrome.runtime.onInstalled.addListener(function() {
  // Create context menu items
  chrome.contextMenus.create({
    id: "countSelectedText",
    title: "Count selected text",
    contexts: ["selection"]
  });
  
  // Set default badge background color
  chrome.action.setBadgeBackgroundColor({ color: "#4285F4" });
});

// Listen for context menu click
chrome.contextMenus.onClicked.addListener(function(info, tab) {
  if (info.menuItemId === "countSelectedText") {
    selectedText = info.selectionText;
    
    // Send message to content script to get selected text
    chrome.tabs.sendMessage(tab.id, { action: 'countSelectedText' }, function(response) {
      if (response && response.text) {
        selectedText = response.text;
        // Open popup with selected text
        chrome.action.openPopup();
      }
    });
  }
});

// Listen for messages from popup
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  if (request.action === 'getSelectedText') {
    sendResponse({text: selectedText});
    selectedText = ''; // Clear after sending
    return true;
  }
  
  if (request.action === 'updateBadge') {
    const wordCount = request.wordCount;
    if (wordCount > 0) {
      // Format badge text for display (abbreviate if necessary)
      let badgeText = wordCount < 1000 ? wordCount.toString() : Math.floor(wordCount/1000) + 'k';
      chrome.action.setBadgeText({text: badgeText});
    } else {
      chrome.action.setBadgeText({text: ''});
    }
    return true;
  }
});