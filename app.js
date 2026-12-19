const SNAP = 4;
const snap = (v) => Math.round(v / SNAP) * SNAP;

const statusEl = document.getElementById("status");
const tray = document.getElementById("tray");
const trayCountEl = document.getElementById("trayCount");
const lid = document.getElementById("lid");
const tool = document.getElementById("screwdriver");
const screws = Array.from(document.querySelectorAll(".screw"));

const TURNS_NEEDED = 2.5; // 2.5 vòng ngược chiều kim đồng hồ để lỏng hẳn

const screwState = new Map();
screws.forEach((el) => {
  screwState.set(el, {
    angleDeg: 0,
    unscrewedDeg: 0, // độ đã vặn ra
    loose: false,
    inTray: false,
    origLeft: el.style.left,
    origTop: el.style.top,
    origRight: el.style.right,
    origBottom: el.style.bottom,
  });
});

function setStatus(text) {
  statusEl.textContent = text;
}

function getCenter(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function getToolTip() {
  const r = tool.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.bottom - 8 };
}

function checkAllScrewsRemoved() {
  const count = Array.from(screwState.values()).filter((s) => s.inTray).length;
  trayCountEl.textContent = String(count);

  if (count === screws.length) {
    lid.classList.add("unlocked");
    setStatus("3) Đã tháo hết ốc! Giờ bạn có thể kéo NẮP VỎ ra ngoài.");
  }
}

/* --- 1. KÉO TUA-VÍT & XOAY ĐỂ VẶN ỐC --- */
let activeScrew = null;
let prevPointerAngle = 0;
let dragTool = false;
let toolOffsetX = 0;
let toolOffsetY = 0;

tool.addEventListener("pointerdown", (e) => {
  tool.setPointerCapture(e.pointerId);
  const tip = getToolTip();

  // Kiểm tra mũi tua-vít có đang đặt trúng con ốc chưa lỏng không
  activeScrew = screws.find((s) => {
    const st = screwState.get(s);
    if (st.loose || st.inTray) return false;
    const c = getCenter(s);
    return Math.hypot(tip.x - c.x, tip.y - c.y) < 28;
  });

  if (activeScrew) {
    // Chế độ vặn ốc thủ công bằng cách xoay chuột quanh tâm ốc
    const c = getCenter(activeScrew);
    prevPointerAngle = Math.atan2(e.clientY - c.y, e.clientX - c.x);
    tool.classList.add("dragging");
    setStatus("Giữ và xoay chuột NGƯỢC chiều kim đồng hồ quanh con ốc...");
  } else {
    // Chế độ kéo thả tua-vít tự do
    dragTool = true;
    const r = tool.getBoundingClientRect();
    toolOffsetX = e.clientX - r.left;
    toolOffsetY = e.clientY - r.top;
    tool.classList.add("dragging");
  }
});

tool.addEventListener("pointermove", (e) => {
  if (activeScrew) {
    const st = screwState.get(activeScrew);
    const c = getCenter(activeScrew);
    const curAngle = Math.atan2(e.clientY - c.y, e.clientX - c.x);
    let delta = curAngle - prevPointerAngle;

    // Chuẩn hóa góc vượt mốc -PI / PI
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    prevPointerAngle = curAngle;

    // Đổi sang độ (xoay ngược chiều kim đồng hồ là delta < 0 trong tọa độ màn hình)
    const deg = (delta * 180) / Math.PI;
    st.angleDeg += deg;

    if (deg < 0) {
      st.unscrewedDeg += -deg;
    }

    const lift = Math.min(1, st.unscrewedDeg / (TURNS_NEEDED * 360));
    activeScrew.style.transform = `rotate(${st.angleDeg}deg) scale(${1 + lift * 0.08})`;

    if (st.unscrewedDeg >= TURNS_NEEDED * 360 && !st.loose) {
      st.loose = true;
      activeScrew.classList.add("loose");
      activeScrew = null;
      tool.classList.remove("dragging");
      setStatus("2) Ốc đã lỏng! Hãy kéo con ốc đó thả vào KHAY ỐC.");
    }
    return;
  }

  if (dragTool) {
    tool.style.left = `${snap(e.clientX - toolOffsetX)}px`;
    tool.style.top = `${snap(e.clientY - toolOffsetY)}px`;
  }
});

const stopTool = () => {
  activeScrew = null;
  dragTool = false;
  tool.classList.remove("dragging");
};
tool.addEventListener("pointerup", stopTool);
tool.addEventListener("pointercancel", stopTool);

/* --- 2. KÉO CON ỐC ĐÃ LỎNG VÀO KHAY --- */
screws.forEach((s) => {
  let dragging = false;
  let ox = 0;
  let oy = 0;

  s.addEventListener("pointerdown", (e) => {
    const st = screwState.get(s);
    if (!st.loose || st.inTray) return;

    s.setPointerCapture(e.pointerId);
    const r = s.getBoundingClientRect();
    document.body.appendChild(s); // tách khỏi thiết bị để kéo tự do
    s.style.left = `${r.left}px`;
    s.style.top = `${r.top}px`;
    s.style.right = "auto";
    s.style.bottom = "auto";

    ox = e.clientX - r.left;
    oy = e.clientY - r.top;
    dragging = true;
    s.classList.add("dragging");
  });

  s.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    s.style.left = `${snap(e.clientX - ox)}px`;
    s.style.top = `${snap(e.clientY - oy)}px`;
  });

  const dropScrew = () => {
    if (!dragging) return;
    dragging = false;
    s.classList.remove("dragging");

    const sc = getCenter(s);
    const tr = tray.getBoundingClientRect();
    const insideTray =
      sc.x >= tr.left && sc.x <= tr.right && sc.y >= tr.top && sc.y <= tr.bottom;

    if (insideTray) {
      const st = screwState.get(s);
      st.inTray = true;
      s.style.cursor = "default";
      checkAllScrewsRemoved();
    }
  };

  s.addEventListener("pointerup", dropScrew);
  s.addEventListener("pointercancel", dropScrew);
});

/* --- 3. KÉO NẮP VỎ (CHỈ KHI ĐÃ MỞ KHÓA) --- */
let dragLid = false;
let lidOx = 0;
let lidOy = 0;

lid.addEventListener("pointerdown", (e) => {
  if (!lid.classList.contains("unlocked")) {
    setStatus("Còn ốc đang giữ nắp vỏ! Phải tháo hết ốc vào khay trước.");
    return;
  }
  lid.setPointerCapture(e.pointerId);
  const r = lid.getBoundingClientRect();
  document.body.appendChild(lid);
  lid.style.inset = "auto";
  lid.style.width = `${r.width}px`;
  lid.style.height = `${r.height}px`;
  lid.style.left = `${r.left}px`;
  lid.style.top = `${r.top}px`;

  lidOx = e.clientX - r.left;
  lidOy = e.clientY - r.top;
  dragLid = true;
  lid.classList.add("dragging");
});

lid.addEventListener("pointermove", (e) => {
  if (!dragLid) return;
  lid.style.left = `${snap(e.clientX - lidOx)}px`;
  lid.style.top = `${snap(e.clientY - lidOy)}px`;
});

const stopLid = () => {
  dragLid = false;
  lid.classList.remove("dragging");
};
lid.addEventListener("pointerup", stopLid);
lid.addEventListener("pointercancel", stopLid);

/* --- 4. NÚT LẮP LẠI --- */
document.getElementById("resetBtn").addEventListener("click", () => {
  window.location.reload();
});
