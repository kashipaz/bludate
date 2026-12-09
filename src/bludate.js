import { BluDateState } from './core/state.js';
import {
  normalizeDigits,
  parseInputToGregorian,
  parseRangeInputToGregorian
} from './core/parser.js';
import { renderPopover } from './ui/renderer.js';
import { positionPopover } from './ui/positioner.js';

function resolveElement(value) {
  if (typeof value === 'string') {
    try {
      return document.querySelector(value);
    } catch {
      return null;
    }
  }
  return value instanceof HTMLElement ? value : null;
}

export class BluDate {
  constructor(target, options = {}) {
    this.target = resolveElement(target);
    if (!this.target) {
      throw new Error('BluDate: target element not found');
    }

    this.state = new BluDateState(options);
    this.listeners = [];
    this.originalReadOnly = 'readOnly' in this.target ? this.target.readOnly : null;
    this.lastValidDisplay = '';

    this.popover = document.createElement('div');
    this.popover.className = 'bludate-popover';
    this.popover.setAttribute('role', 'dialog');
    this.popover.setAttribute('aria-modal', 'false');

    const container = resolveElement(options.container) || document.body;
    container.appendChild(this.popover);

    this.target.setAttribute('aria-haspopup', 'dialog');
    this.target.setAttribute('aria-expanded', 'false');

    if (options.initialDate == null && 'value' in this.target && this.target.value.trim()) {
      this.state.setDateFromValue(this.target.value);
    }

    this.applyManualInputSetting();
    this.syncInputFromState();
    this.bindEvents();
  }

  addListener(element, type, handler, options) {
    element.addEventListener(type, handler, options);
    this.listeners.push({ element, type, handler, options });
  }

  bindEvents() {
    this.addListener(this.target, 'focus', () => this.open());
    this.addListener(this.target, 'click', () => this.open());
    this.addListener(this.target, 'input', (event) => this.handleInput(event));
    this.addListener(this.target, 'blur', (event) => {
      if (event.relatedTarget && this.popover.contains(event.relatedTarget)) {
        return;
      }
      this.commitManualInput(false);
    });
    this.addListener(this.target, 'keydown', (event) => this.handleKeydown(event));
    this.addListener(this.popover, 'mousedown', (event) => this.handlePopoverMouseDown(event));
    this.addListener(this.popover, 'click', (event) => this.handlePopoverClick(event));
    this.addListener(this.popover, 'mouseover', (event) => this.handlePopoverMouseOver(event));
    this.addListener(this.popover, 'mouseleave', () => this.handlePopoverMouseLeave());
    this.addListener(this.popover, 'input', (event) => this.handleTimeInput(event));
    this.addListener(this.popover, 'change', (event) => this.handleTimeInput(event));
    this.addListener(document, 'mousedown', (event) => this.handleDocumentMouseDown(event));
    this.addListener(window, 'resize', () => this.reposition());
    this.addListener(window, 'scroll', () => this.reposition(), true);
  }

  handleInput(event) {
    const resolved = this.state.resolvedOptions;
    if (!resolved.allowManualInput || !resolved.normalizeInput) {
      return;
    }
    const input = event.target;
    if (!('value' in input)) {
      return;
    }
    const value = input.value;
    const normalized = normalizeDigits(value);
    if (normalized === value) {
      return;
    }
    const start = input.selectionStart;
    const end = input.selectionEnd;
    input.value = normalized;
    if (start != null && end != null) {
      const delta = normalized.length - value.length;
      input.setSelectionRange(Math.max(0, start + delta), Math.max(0, end + delta));
    }
  }

  handleKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      this.commitManualInput(true);
    }
  }

  handlePopoverMouseDown(event) {
    if (!event.target.closest('input, textarea, select')) {
      event.preventDefault();
    }
  }

  handlePopoverClick(event) {
    const actionEl = event.target.closest('[data-action]');
    if (!actionEl) {
      return;
    }

    const action = actionEl.dataset.action;
    if (action === 'prev' || action === 'next') {
      const direction = action === 'next' ? 1 : -1;
      if (this.state.viewMode === 'days') {
        this.state.navigateMonth(direction);
      } else if (this.state.viewMode === 'months') {
        this.state.navigateYear(direction);
      } else {
        this.state.navigateYear(direction * 12);
      }
      this.render();
      return;
    }

    if (action === 'view-months') {
      this.state.setViewMode('months');
      this.render();
      return;
    }

    if (action === 'view-years') {
      this.state.setViewMode('years');
      this.render();
      return;
    }

    if (action === 'select-month') {
      const month = Number(actionEl.dataset.month);
      if (Number.isInteger(month) && month >= 1 && month <= 12) {
        this.state.setView(this.state.viewYear, month);
        this.state.setViewMode('days');
        this.render();
      }
      return;
    }

    if (action === 'select-year') {
      const year = Number(actionEl.dataset.year);
      if (Number.isInteger(year)) {
        this.state.setView(year, this.state.viewMonth);
        this.state.setViewMode('months');
        this.render();
      }
      return;
    }

    if (action === 'select-day') {
      const parts = this.partsFromDayElement(actionEl);
      if (parts) {
        const selected = this.state.selectDate(parts);
        if (selected) {
          this.state.setHoveredDate(null);
          this.syncInputFromState();
          this.render();
          this.maybeCloseAfterSelect();
        }
      }
      return;
    }

    if (action === 'time-inc' || action === 'time-dec') {
      this.adjustTime(
        actionEl.dataset.unit,
        actionEl.dataset.target || 'start',
        action === 'time-inc' ? 1 : -1
      );
      return;
    }

    if (action === 'today') {
      this.state.setToday();
      this.syncInputFromState();
      this.render();
      return;
    }

    if (action === 'clear') {
      this.clear();
    }
  }

  handlePopoverMouseOver(event) {
    const resolved = this.state.resolvedOptions;
    if (resolved.mode !== 'range' || !this.state.selectedStart || this.state.selectedEnd) {
      return;
    }
    const dayEl = event.target.closest('[data-action="select-day"]');
    if (!dayEl) {
      return;
    }
    const parts = this.partsFromDayElement(dayEl);
    if (!parts) {
      return;
    }
    this.state.setHoveredDate(parts);
    this.updateRangeHighlights();
  }

  handlePopoverMouseLeave() {
    const resolved = this.state.resolvedOptions;
    if (resolved.mode !== 'range' || !this.state.selectedStart || this.state.selectedEnd) {
      return;
    }
    this.state.setHoveredDate(null);
    this.updateRangeHighlights();
  }

  handleTimeInput(event) {
    const input = event.target.closest('[data-action="time-input"]');
    if (!input) {
      return;
    }
    const normalized = normalizeDigits(input.value).replace(/[^\d]/g, '').slice(0, 2);
    if (input.value !== normalized) {
      input.value = normalized;
    }
    const unit = input.dataset.unit;
    const target = input.dataset.target || 'start';
    const parts = target === 'end'
      ? (this.state.selectedEnd || this.state.selectedStart)
      : this.state.selectedStart;
    const currentHour = parts?.hour ?? 0;
    const currentMinute = parts?.minute ?? 0;
    const value = normalized === '' ? 0 : Number(normalized);
    const hour = unit === 'hour' ? value : currentHour;
    const minute = unit === 'minute' ? value : currentMinute;
    this.state.setTime(hour, minute, target);
    this.syncInputFromState();
    if (event.type === 'change') {
      this.render();
    }
  }

  handleDocumentMouseDown(event) {
    if (!this.state.isOpen) {
      return;
    }
    if (this.target.contains(event.target) || this.popover.contains(event.target)) {
      return;
    }
    this.close();
  }

  partsFromDayElement(element) {
    const year = Number(element.dataset.gy);
    const month = Number(element.dataset.gm);
    const day = Number(element.dataset.gd);
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
      return null;
    }
    return { year, month, day };
  }

  adjustTime(unit, target, direction) {
    const parts = target === 'end'
      ? (this.state.selectedEnd || this.state.selectedStart)
      : this.state.selectedStart;
    let hour = parts?.hour ?? 0;
    let minute = parts?.minute ?? 0;
    if (unit === 'hour') {
      hour = (hour + direction + 24) % 24;
    } else {
      minute = (minute + direction + 60) % 60;
    }
    this.state.setTime(hour, minute, target);
    this.syncInputFromState();
    this.render();
  }

  updateRangeHighlights() {
    const buttons = this.popover.querySelectorAll('[data-action="select-day"]');
    buttons.forEach((button) => {
      const parts = this.partsFromDayElement(button);
      if (!parts) {
        return;
      }
      button.classList.toggle('is-in-range', this.state.isDateInRange(parts));
      button.classList.toggle('is-range-start', this.state.isRangeStart(parts));
      button.classList.toggle('is-range-end', this.state.isRangeEnd(parts));
    });
  }

  maybeCloseAfterSelect() {
    const resolved = this.state.resolvedOptions;
    if (!resolved.closeOnSelect || resolved.enableTime) {
      return;
    }
    if (resolved.mode === 'range' && !(this.state.selectedStart && this.state.selectedEnd)) {
      return;
    }
    this.close();
  }

  applyManualInputSetting() {
    if ('readOnly' in this.target) {
      this.target.readOnly = !this.state.resolvedOptions.allowManualInput;
    }
  }

  syncInputFromState() {
    const result = this.state.getResult();
    const display = result ? result.display : '';
    this.lastValidDisplay = display;
    if ('value' in this.target) {
      this.target.value = display;
    }
    this.target.setAttribute('data-bludate-output', result ? result.output : '');
    return result;
  }

  restoreInput() {
    const result = this.state.getResult();
    const display = result ? result.display : this.lastValidDisplay;
    if ('value' in this.target) {
      this.target.value = display;
    }
    this.target.setAttribute('data-bludate-output', result ? result.output : '');
  }

  commitManualInput(closeAfter = false) {
    const resolved = this.state.resolvedOptions;
    if (!('value' in this.target)) {
      if (closeAfter) {
        this.close();
      }
      return false;
    }
    if (!resolved.allowManualInput) {
      this.syncInputFromState();
      if (closeAfter) {
        this.close();
      }
      return false;
    }

    const value = this.target.value.trim();
    if (!value) {
      this.state.clear();
      this.syncInputFromState();
      if (this.state.isOpen) {
        this.render();
      }
      if (closeAfter) {
        this.close();
      }
      return true;
    }

    let valid = false;
    if (resolved.mode === 'range') {
      const parsed = parseRangeInputToGregorian(
        value,
        resolved.calendar,
        resolved.rangeSeparator,
        resolved.normalizeInput
      );
      const hasSeparator = value.includes(resolved.rangeSeparator);
      valid = Boolean(parsed.start) && (!hasSeparator || Boolean(parsed.end));
    } else {
      valid = Boolean(parseInputToGregorian(
        value,
        resolved.calendar,
        resolved.normalizeInput
      ));
    }

    if (!valid) {
      this.restoreInput();
      if (closeAfter) {
        this.close();
      }
      return false;
    }

    this.state.setDateFromValue(value);
    this.syncInputFromState();
    if (this.state.isOpen) {
      this.render();
    }
    if (closeAfter) {
      this.close();
    }
    return true;
  }

  render() {
    renderPopover(this.popover, this.state);
  }

  position() {
    positionPopover(this.target, this.popover, {
      rtl: this.state.resolvedOptions.rtl
    });
  }

  reposition() {
    if (this.state.isOpen) {
      this.position();
    }
  }

  open() {
    if (this.state.isOpen) {
      this.render();
      this.position();
      return;
    }
    this.state.isOpen = true;
    this.render();
    this.popover.classList.add('is-open');
    this.position();
    this.target.setAttribute('aria-expanded', 'true');
    const onOpen = this.state.resolvedOptions.onOpen;
    if (typeof onOpen === 'function') {
      onOpen();
    }
  }

  close() {
    const wasOpen = this.state.isOpen;
    this.state.isOpen = false;
    this.popover.classList.remove('is-open');
    this.state.setHoveredDate(null);
    this.state.setViewMode('days');
    this.target.setAttribute('aria-expanded', 'false');
    if (wasOpen) {
      const onClose = this.state.resolvedOptions.onClose;
      if (typeof onClose === 'function') {
        onClose();
      }
    }
  }

  toggle() {
    if (this.state.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  setDate(value, sourceCalendar) {
    const changed = this.state.setDateFromValue(value, sourceCalendar);
    this.syncInputFromState();
    if (this.state.isOpen) {
      this.render();
      this.position();
    }
    return changed;
  }

  getDate() {
    return this.state.getResult();
  }

  clear() {
    this.state.clear();
    this.syncInputFromState();
    if (this.state.isOpen) {
      this.render();
      this.position();
    }
    return true;
  }

  updateOptions(partialOptions = {}) {
    this.state.updateOptions(partialOptions);
    this.applyManualInputSetting();
    this.syncInputFromState();
    if (this.state.isOpen) {
      this.render();
      this.position();
    }
    return this.state.resolvedOptions;
  }

  setThemeVars(varsObject = {}) {
    Object.entries(varsObject).forEach(([key, value]) => {
      const property = key.startsWith('--')
        ? key
        : `--bludate-${key.replace(/^bludate-/, '')}`;
      if (value == null) {
        this.popover.style.removeProperty(property);
      } else {
        this.popover.style.setProperty(property, value);
      }
    });
    return this;
  }

  destroy() {
    this.listeners.forEach(({ element, type, handler, options }) => {
      element.removeEventListener(type, handler, options);
    });
    this.listeners = [];
    this.popover.remove();
    if ('readOnly' in this.target && this.originalReadOnly != null) {
      this.target.readOnly = this.originalReadOnly;
    }
    this.target.removeAttribute('data-bludate-output');
    this.target.removeAttribute('aria-expanded');
    this.target.removeAttribute('aria-haspopup');
    this.state.isOpen = false;
  }
}
