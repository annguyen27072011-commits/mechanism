let zTop = 1;
const SNAP = 4; // đổi thành 1 nếu muốn kéo mượt không giật bậc

const snap = (v) => Math.round(v / SNAP) * SNAP;

document.querySelectorAll(".item").forEach((el) => {
  let offsetX = 0;
  let offsetY = 0;

  el.addEventListener("pointerdown", (e) => {
    el.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;

    el.style.zIndex = ++zTop;
    el.classList.add("dragging");
  });

  el.addEventListener("pointermove", (e) => {
    if (!el.classList.contains("dragging")) return;
    el.style.left = `${snap(e.clientX - offsetX)}px`;
    el.style.top = `${snap(e.clientY - offsetY)}px`;
  });

  const drop = () => el.classList.remove("dragging");
  el.addEventListener("pointerup", drop);
  el.addEventListener("pointercancel", drop);
});
