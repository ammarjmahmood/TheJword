// background.js
chrome.runtime.onInstalled.addListener(() => {
    console.log("Job Tracker Extension Installed");
});

chrome.action.onClicked.addListener((tab) => {
    // This listener is only active if 'default_popup' is NOT set in manifest.
    // Since we have a popup, this won't trigger on click.
    // But we can keep it for other background tasks.
});
