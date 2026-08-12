// attachHold — turn a button into a press-and-hold ("hold to confirm") control.
// While the pointer is held down, a fill sweeps across the button; when it
// completes, onComplete() fires. Releasing early cancels and resets.

export function attachHold(btn, onComplete, { duration = 850 } = {}) {
  // Wrap the existing button content so it always paints above the fill.
  const label = document.createElement("span");
  label.className = "hold-label";
  while (btn.firstChild) label.appendChild(btn.firstChild);
  const fill = document.createElement("span");
  fill.className = "hold-fill";
  btn.append(label, fill);
  btn.classList.add("holdable");

  let timer = null;
  let done = false;

  function reset(fast) {
    clearTimeout(timer);
    timer = null;
    btn.classList.remove("holding");
    fill.style.transition = `width ${fast ? 120 : 180}ms ease-out`;
    fill.style.width = "0%";
  }

  function start(e) {
    if (btn.disabled || timer) return;
    e.preventDefault();
    done = false;
    btn.classList.add("holding");
    btn.setPointerCapture?.(e.pointerId);
    fill.style.transition = `width ${duration}ms linear`;
    // next frame so the transition applies
    requestAnimationFrame(() => {
      fill.style.width = "100%";
    });
    timer = setTimeout(() => {
      done = true;
      reset(true);
      onComplete();
    }, duration);
  }

  function cancel() {
    if (done) return;
    reset(false);
  }

  btn.addEventListener("pointerdown", start);
  btn.addEventListener("pointerup", cancel);
  btn.addEventListener("pointerleave", cancel);
  btn.addEventListener("pointercancel", cancel);
  btn.addEventListener("contextmenu", (e) => e.preventDefault());
}
