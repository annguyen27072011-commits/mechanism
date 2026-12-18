let zTop = 1;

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
    el.style.left = `${e.clientX - offsetX}px`;
    el.style.top = `${e.clientY - offsetY}px`;
  });

  const drop = () => el.classList.remove("dragging");
  el.addEventListener("pointerup", drop);
  el.addEventListener("pointercancel", drop);
});
