// content.js
console.log("ContextGuard Content Script Active.");

// -----------------------------------------------------------------------
// 1. POPUP UI INJECTOR
// -----------------------------------------------------------------------
function showRiskPopup(score, level, dataType, inputElement) {
  if (document.getElementById("cg-risk-popup-overlay")) return;

  let color = level === "Extreme" ? "#ef4444" : (level === "Severe" ? "#f97316" : "#eab308");

  const overlay = document.createElement("div");
  overlay.id = "cg-risk-popup-overlay";
  overlay.style.cssText = `
    position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
    background: rgba(15, 23, 42, 0.75); backdrop-filter: blur(6px);
    display: flex; justify-content: center; align-items: center;
    z-index: 2147483647; font-family: 'Segoe UI', system-ui, sans-serif;
  `;

  overlay.innerHTML = `
    <div style="background: white; padding: 30px; border-radius: 12px; width: 90%; max-width: 380px; text-align: center; border-top: 6px solid ${color}; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);">
      <h2 style="margin: 0 0 10px 0; color: #1e293b; font-size: 22px;">ContextGuard Warning</h2>
      <p style="margin: 0 0 20px 0; color: #64748b; font-size: 14px; line-height: 1.5;">
        You are about to share a <strong>${dataType.replace('_', ' ')}</strong> on an unverified domain.
      </p>
      
      <div style="background: #f8fafc; border-radius: 8px; padding: 20px; margin-bottom: 25px;">
        <div style="font-size: 56px; font-weight: 800; color: ${color}; line-height: 1;">${score}</div>
        <div style="font-size: 14px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 1px; margin-top: 8px;">
          ${level} Risk
        </div>
        <!-- Progress Bar -->
        <div style="width: 100%; background: #e2e8f0; height: 6px; border-radius: 3px; margin-top: 15px; overflow: hidden;">
          <div style="width: ${score}%; background: ${color}; height: 100%;"></div>
        </div>
      </div>

      <div style="display: flex; gap: 10px;">
        <button id="cg-btn-clear" style="flex: 1; padding: 12px; border: none; border-radius: 6px; background: #f1f5f9; color: #475569; font-weight: 600; font-size: 14px; cursor: pointer;">
          Cancel & Clear
        </button>
        <button id="cg-btn-proceed" style="flex: 1; padding: 12px; border: none; border-radius: 6px; background: ${color}; color: white; font-weight: 600; font-size: 14px; cursor: pointer;">
          Proceed Anyway
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  document.getElementById("cg-btn-clear").addEventListener("click", () => {
    inputElement.value = ""; 
    inputElement.focus();
    overlay.remove();
  });

  document.getElementById("cg-btn-proceed").addEventListener("click", () => {
    inputElement.dataset.cgAllowed = "true"; 
    inputElement.focus();
    overlay.remove();
  });
}

// -----------------------------------------------------------------------
// 2. UNIVERSAL DATA DETECTOR
// -----------------------------------------------------------------------
function analyzeInput(element) {
  if (element.dataset.cgAllowed === "true") return;

  const val = element.value.trim();
  const isPasswordField = element.type === "password";
  
  let detectedType = null;

  if (isPasswordField) {
    const isVulnerable = val.length > 0 && (val.length < 8 || /^\d+$/.test(val) || /^[a-z]+$/.test(val));
    detectedType = isVulnerable ? "VULNERABLE_PASSWORD" : "PASSWORD";
  } 
  else if (/^\d{3}-?\d{2}-?\d{4}$/.test(val)) {
    detectedType = "GOVERNMENT_ID"; 
  } else if (/^(\+\d{1,3}[- ]?)?\d{10}$/.test(val)) {
    detectedType = "PHONE"; 
  } else if (/^\d{6}$/.test(val)) {
    detectedType = "OTP"; 
  }

  if (detectedType) {
    const domain = window.location.hostname || "local-file";
    
    chrome.runtime.sendMessage(
      { type: "PRIVACY_EVENT", payload: { domain, dataType: detectedType } },
      (response) => {
        if (chrome.runtime.lastError) return;
        
        if (response && response.action === "PROMPT") {
          element.blur(); 
          showRiskPopup(response.score, response.level, detectedType, element);
        }
      }
    );
  }
}

// -----------------------------------------------------------------------
// 3. EVENT LISTENERS
// -----------------------------------------------------------------------
document.addEventListener("input", (e) => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") {
    analyzeInput(e.target);
  }
}, true);

document.addEventListener("paste", (e) => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") {
    setTimeout(() => analyzeInput(e.target), 50); 
  }
}, true);