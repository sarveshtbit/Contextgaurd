// background.js
const DEBUG = true;

function debugLog(label, extra) {
  if (!DEBUG) return;
  if (extra !== undefined) console.log(`[ContextGuard:BG] ${label}`, extra);
  else console.log(`[ContextGuard:BG] ${label}`);
}

function evaluateRisk(domain, dataType) {
  // Safe domains where the popup won't trigger
  const trustedDomains = ["accounts.google.com", "github.com"];
  if (trustedDomains.includes(domain)) {
    return { action: "ALLOW", score: 0, level: "Safe" };
  }

  // Risk Scoring Logic (0-100)
  if (dataType === "GOVERNMENT_ID") {
    return { action: "PROMPT", score: 95, level: "Extreme" };
  } else if (dataType === "VULNERABLE_PASSWORD") {
    return { action: "PROMPT", score: 90, level: "Extreme" };
  } else if (dataType === "PASSWORD" || dataType === "OTP") {
    return { action: "PROMPT", score: 70, level: "Severe" };
  } else if (dataType === "PHONE") {
    return { action: "PROMPT", score: 40, level: "Mild" };
  }
  
  return { action: "ALLOW", score: 0, level: "Safe" };
}

chrome.runtime.onInstalled.addListener(() => {
  debugLog("ContextGuard Extension Installed & Ready.");
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "PRIVACY_EVENT") {
    const { domain, dataType } = request.payload;
    const result = evaluateRisk(domain, dataType);
    
    debugLog(`Risk Assessed: ${result.level} (${result.score}/100)`, { domain, dataType });
    sendResponse(result);
  }
  return true; 
});