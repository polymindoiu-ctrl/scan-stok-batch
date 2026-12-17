/* =========================================
   MOBILE NAVIGATION & DATE FILTER UI
   ========================================= */
function initMobileUI() {
  const navInput = document.getElementById("navBtnInput");
  const navHistory = document.getElementById("navBtnHistory");
  const navScan = document.getElementById("navBtnScan");

  if (navInput) {
    navInput.addEventListener("click", () => switchMobileTab("input"));
  }
  if (navHistory) {
    navHistory.addEventListener("click", () => {
      switchMobileTab("history");
      renderTodayTable();
    });
  }
  if (navScan) {
    navScan.addEventListener("click", () => {
      if (typeof startQRScanner === "function") startQRScanner();
    });
  }

  const datePicker = document.getElementById("historyDatePicker");
  const btnPrev = document.getElementById("btnPrevDate");
  const btnNext = document.getElementById("btnNextDate");
  const btnToday = document.getElementById("btnTodayDate");

  if (datePicker) {
    datePicker.addEventListener("change", (e) => {
      if (e.target.value) {
        selectedHistoryDate = e.target.value;
        syncHistoryDateUI();
        renderTodayTable();
      }
    });
  }

  if (btnPrev) {
    btnPrev.addEventListener("click", () => shiftHistoryDate(-1));
  }
  if (btnNext) {
    btnNext.addEventListener("click", () => shiftHistoryDate(1));
  }
  if (btnToday) {
    btnToday.addEventListener("click", () => {
      selectedHistoryDate = getTodayISOString();
      syncHistoryDateUI();
      renderTodayTable();
    });
  }
}

function switchMobileTab(tab) {
  const formCard = document.getElementById("mainFormCard");
  const historyCard = document.getElementById("historyCardSection");
  const navInput = document.getElementById("navBtnInput");
  const navHistory = document.getElementById("navBtnHistory");

  if (tab === "history") {
    if (formCard) formCard.classList.remove("active");
    if (historyCard) historyCard.classList.add("active");
    if (navInput) navInput.classList.remove("active");
    if (navHistory) navHistory.classList.add("active");
  } else {
    if (formCard) formCard.classList.add("active");
    if (historyCard) historyCard.classList.remove("active");
    if (navInput) navInput.classList.add("active");
    if (navHistory) navHistory.classList.remove("active");
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function shiftHistoryDate(deltaDays) {
  const base = selectedHistoryDate || getTodayISOString();
  const parts = base.split("-").map(Number);
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  d.setDate(d.getDate() + deltaDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  selectedHistoryDate = `${year}-${month}-${day}`;
  syncHistoryDateUI();
  renderTodayTable();
}