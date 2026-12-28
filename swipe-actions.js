/* Swipe-to-reveal Edit & Hapus pada kartu Riwayat. Muat setelah script utama. */
(() => {
  const WIDTH = 152; // lebar area tombol (px)
  const list = document.getElementById("historyCardList");
  if (!list) return;
  let openRow = null;

  const style = document.createElement("style");
  style.textContent = `
    .swipe-row { position: relative; overflow: hidden; flex-shrink: 0; border-radius: 10px; }
    .swipe-actions { position: absolute; top: 0; right: 0; bottom: 0; width: ${WIDTH}px; display: flex; visibility: hidden; }
    .swipe-row.active .swipe-actions { visibility: visible; }
    .swipe-actions button { flex: 1; border: 0; color: #fff; font-weight: 700; font-size: .85rem; cursor: pointer; }
    .swipe-edit { background: #b45309; }
    .swipe-delete { background: #dc2626; }
    .swipe-row > .history-card { position: relative; z-index: 1; margin: 0; touch-action: pan-y; user-select: none; -webkit-user-select: none; transition: transform .2s ease; }
    .swipe-row.dragging > .history-card { transition: none; }
    .swipe-row .btn-card-edit { display: none; }
    .swipe-hint { font-size: .75rem; color: #64748b; text-align: right; }
    @media (prefers-reduced-motion: reduce) { .swipe-row > .history-card { transition: none; } }
  `;
  document.head.appendChild(style);

  const hint = document.createElement("div");
  hint.className = "swipe-hint";
  hint.textContent = "Geser kartu ke kiri untuk edit atau hapus";
  list.before(hint);

  function setOpen(row, open) {
    if (open && openRow && openRow !== row) setOpen(openRow, false);
    row.querySelector(".history-card").style.transform = open ? `translateX(-${WIDTH}px)` : "";
    row.classList.toggle("active", open);
    if (open) openRow = row;
    else if (openRow === row) openRow = null;
  }

  async function deleteRecord(id) {
    const item = stockData.find(d => d._id === id);
    if (!item || isSaving) return;
    const ok = confirm(`Hapus data ini?\n\n${item.itemname || "-"}\nBatch: ${item.batch || "-"}\nIn: ${item.in ?? "-"} | Stok: ${item.stok ?? "-"}\n\nData yang dihapus tidak bisa dikembalikan.`);
    if (!ok) return;
    isSaving = true; // cegah simpan/hapus bersamaan
    try {
      const res = await fetch(`${FIREBASE_DB_URL}/${DATA_PATH}/${encodeURIComponent(id)}.json`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus data.");
      stockData = stockData.filter(d => d._id !== id);
      if (currentEditId === id) resetFullForm();
      renderTodayTable();
      updateLastStockInfo();
    } catch (err) {
      console.error("Delete Error:", err);
      alert("Gagal menghapus data. Periksa koneksi internet, lalu coba lagi.");
    } finally {
      isSaving = false;
    }
  }

  function makeButton(label, className, onClick, row) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = className;
    btn.textContent = label;
    btn.addEventListener("click", () => { setOpen(row, false); onClick(); });
    return btn;
  }

  function attachDrag(row, card) {
    let startX, startY, base, x, mode = null, moved = false;

    card.addEventListener("pointerdown", e => {
      if (!e.isPrimary || e.button !== 0) return;
      startX = e.clientX;
      startY = e.clientY;
      base = x = openRow === row ? -WIDTH : 0;
      mode = "pending";
      moved = false;
      if (openRow && openRow !== row) setOpen(openRow, false);
    });

    card.addEventListener("pointermove", e => {
      if (!mode) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (mode === "pending") {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) >= Math.abs(dx)) { mode = null; return; } // scroll biasa
        mode = "drag";
        moved = true;
        card.setPointerCapture(e.pointerId);
        row.classList.add("dragging", "active");
      }
      x = Math.max(-WIDTH, Math.min(0, base + dx));
      card.style.transform = `translateX(${x}px)`;
    });

    function end() {
      if (mode === "drag") {
        row.classList.remove("dragging");
        // cukup geser 1/3 lebar untuk membuka atau menutup
        setOpen(row, base === 0 ? x < -WIDTH / 3 : x < -WIDTH * 2 / 3);
      }
      mode = null;
    }
    card.addEventListener("pointerup", end);
    card.addEventListener("pointercancel", end);

    // ketuk kartu yang terbuka = tutup
    card.addEventListener("click", () => { if (!moved && openRow === row) setOpen(row, false); });
  }

  function enhance() {
    list.querySelectorAll(":scope > .history-card").forEach(card => {
      const match = card.querySelector(".btn-card-edit")?.getAttribute("onclick")?.match(/startEditRecord\('(.+?)'\)/);
      if (!match) return;
      const id = match[1];
      const row = document.createElement("div");
      row.className = "swipe-row";
      const actions = document.createElement("div");
      actions.className = "swipe-actions";
      actions.append(
        makeButton("✏️ Edit", "swipe-edit", () => startEditRecord(id), row),
        makeButton("🗑️ Hapus", "swipe-delete", () => deleteRecord(id), row)
      );
      card.before(row);
      row.append(actions, card);
      // jangan sampai gestur ini ikut memicu swipe antar-tab
      ["touchstart", "touchmove", "touchend"].forEach(t =>
        row.addEventListener(t, e => e.stopPropagation(), { passive: true }));
      attachDrag(row, card);
    });
    hint.hidden = !list.querySelector(".swipe-row");
    if (openRow && !openRow.isConnected) openRow = null;
  }

  // daftar kartu dirender ulang oleh renderTodayTable()
  new MutationObserver(enhance).observe(list, { childList: true });
  enhance();
})();
