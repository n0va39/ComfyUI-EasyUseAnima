// @ts-check

// A disabled input may never receive mouse events. Resolve the reason from
// the whole label/row, including a disabled child's own (more specific) title.
const rowSelector = ".easyuse-anima-aio-field,.easyuse-anima-aio-node-field,.easyuse-anima-aio-node-stage-toggle,.eua-lock";
const scope = ".easyuse-anima-aio-dialog,.easyuse-anima-aio-node-stage-block,.easyuse-anima-aio-node-panel";
const installed = new WeakSet();

export function lockedControl(control, reason) {
  const wrapper = document.createElement("span");
  wrapper.className = "eua-lock";
  wrapper.tabIndex = 0;
  wrapper.setAttribute("aria-disabled", "true");
  wrapper.setAttribute("aria-label", control.ariaLabel || control.textContent || control.title || reason);
  wrapper.setAttribute("aria-description", reason);
  wrapper.dataset.euaLock = reason;
  control.disabled = true;
  control.removeAttribute("title");
  wrapper.append(control);
  return wrapper;
}

export function installAvailabilityHints(doc = document) {
  if (installed.has(doc)) return;
  installed.add(doc);
  const style = doc.createElement("style");
  style.textContent = `
    .eua-lock { display:inline-flex; align-items:center; cursor:not-allowed; }
    .eua-lock > * { pointer-events:none; }
    .eua-lock > :disabled, :is(${scope}) :is(input,button,textarea,select):disabled {
      cursor:not-allowed; filter:grayscale(1); opacity:.52;
    }
    :is(${rowSelector}):has(:disabled) label, .eua-lock > label { color:#929aa7; cursor:not-allowed; }
    .eua-lock-hint { position:fixed; z-index:2147483646; pointer-events:none;
      box-sizing:border-box; max-width:min(365px,calc(100vw - 16px)); word-break:keep-all; overflow-wrap:anywhere;
      padding:9px 12px; background:#111721; color:#f0f4fc; border:1px solid #63728a;
      border-radius:7px; box-shadow:0 4px 18px #0007; font:13px/1.45 system-ui,sans-serif; }
  `;
  doc.head.append(style);
  const tip = doc.createElement("div");
  tip.className = "eua-lock-hint";
  tip.setAttribute("role", "tooltip");
  let anchor = null, timer = 0;
  function dismiss() {
    anchor = null;
    clearTimeout(timer);
    tip.remove();
  }
  function reasonFor(el) {
    const custom = el.closest("[data-eua-lock]");
    if (custom) return custom.dataset.euaLock;
    if (!el.closest(scope)) return "";
    const row = el.closest(rowSelector);
    const input = el.closest("input, select, button, textarea");
    const locked = input || row?.querySelector(":disabled:not(option)");
    const owner = locked || row?.querySelector("[data-eua-reason],[data-eua-advice]");
    if (owner?.disabled) return owner.dataset.euaReason || owner.title || row?.title || "";
    if (owner?.dataset?.euaReason) return owner.dataset.euaReason;
    // Native option popups do not dispatch pointer events to the document.
    // List excluded choices on the select while keeping valid ones usable.
    const select = input || row?.querySelector("select");
    const hints = select?.tagName === "SELECT"
      ? Array.from(select.options).filter(o => o.disabled && o.title).map(o => o.title) : [];
    if (owner?.dataset?.euaAdvice) hints.push(owner.dataset.euaAdvice);
    return [...new Set(hints)].join(" ");
  }
  function show(event) {
    const target = event.target;
    if (!(target instanceof Element) || event.pointerType === "touch") return;
    const reason = reasonFor(target);
    dismiss();
    if (!reason) return;
    anchor = target;
    const rect = target.getBoundingClientRect();
    const x = event.clientX || rect.left, y = event.clientY || rect.bottom;
    function check() {
      if (!target.isConnected || !target.getClientRects().length || reasonFor(target) !== reason) dismiss();
      else timer = window.setTimeout(check, 180);
    }
    timer = window.setTimeout(() => {
      if (!target.isConnected || reasonFor(target) !== reason) return dismiss();
      tip.textContent = reason;
      (target.closest("dialog[open]") || doc.body).append(tip);
      tip.style.left = "0px";
      tip.style.top = "0px";
      const margin = 8;
      const above = rect.top - tip.offsetHeight - margin;
      const top = above >= margin ? above : Math.max(rect.bottom + margin, y + 12);
      tip.style.top = Math.max(margin, Math.min(top, window.innerHeight - tip.offsetHeight - margin)) + "px";
      tip.style.left = Math.max(margin, Math.min(x, window.innerWidth - tip.offsetWidth - margin)) + "px";
      check();
    }, 220);
  }
  for (const name of ["pointerover", "focusin"]) doc.addEventListener(name, show, true);
  for (const name of ["pointerout", "focusout", "pointerdown", "scroll", "keydown"]) {
    doc.addEventListener(name, () => { if (anchor) dismiss(); }, true);
  }
  window.addEventListener("blur", dismiss);
}
