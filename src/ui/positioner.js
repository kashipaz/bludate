export function positionPopover(anchorEl, popoverEl, options = {}) {
  if (!anchorEl || !popoverEl) {
    return;
  }

  const offset = Number.isFinite(Number(options.offset)) ? Number(options.offset) : 6;
  const padding = Number.isFinite(Number(options.padding)) ? Number(options.padding) : 8;
  const anchorRect = anchorEl.getBoundingClientRect();
  const popoverWidth = popoverEl.offsetWidth || popoverEl.getBoundingClientRect().width;
  const popoverHeight = popoverEl.offsetHeight || popoverEl.getBoundingClientRect().height;
  const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
  const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
  const spaceBelow = viewportHeight - anchorRect.bottom - offset;
  const spaceAbove = anchorRect.top - offset;

  let top = anchorRect.bottom + offset;
  let left = options.rtl ? anchorRect.right - popoverWidth : anchorRect.left;

  if (spaceBelow < popoverHeight && spaceAbove > spaceBelow) {
    top = anchorRect.top - popoverHeight - offset;
  }

  const maxLeft = Math.max(padding, viewportWidth - popoverWidth - padding);
  const maxTop = Math.max(padding, viewportHeight - popoverHeight - padding);

  left = Math.min(Math.max(left, padding), maxLeft);
  top = Math.min(Math.max(top, padding), maxTop);

  popoverEl.style.top = `${Math.round(top)}px`;
  popoverEl.style.left = `${Math.round(left)}px`;
}
