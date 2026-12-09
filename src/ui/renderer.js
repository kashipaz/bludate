import { getCalendarGrid, LOCALE_DATA } from '../core/jalali.js';
import { pad2, toPersianDigits } from '../core/parser.js';

function chevron(direction) {
  const path = direction === 'left'
    ? 'M12.5 4.5 7 10l5.5 5.5'
    : 'M7.5 4.5 13 10l-5.5 5.5';
  return `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>`;
}

function renderHeader(state, resolved, localeData, num, decadeStart) {
  const monthName = resolved.calendar === 'jalali'
    ? localeData.months[state.viewMonth - 1]
    : localeData.gregorianMonths[state.viewMonth - 1];
  const yearLabel = state.viewMode === 'years'
    ? `${num(decadeStart)} - ${num(decadeStart + 11)}`
    : num(state.viewYear);
  return `
    <header class="bludate-header">
      <button type="button" class="bludate-nav bludate-nav-prev" data-action="prev" aria-label="Previous">${chevron('left')}</button>
      <div class="bludate-title">
        <button type="button" class="bludate-title-button" data-action="view-months">${monthName}</button>
        <button type="button" class="bludate-title-button" data-action="view-years">${yearLabel}</button>
      </div>
      <button type="button" class="bludate-nav bludate-nav-next" data-action="next" aria-label="Next">${chevron('right')}</button>
    </header>
  `;
}

function renderDays(state, resolved, localeData, num) {
  const weekdays = [];
  for (let index = 0; index < 7; index += 1) {
    weekdays.push(localeData.weekdaysShort[(resolved.firstDayOfWeek + index) % 7]);
  }

  const cells = getCalendarGrid(
    resolved.calendar,
    state.viewYear,
    state.viewMonth,
    resolved.firstDayOfWeek
  );

  const dayButtons = cells.map((cell) => {
    const classes = ['bludate-day'];
    const disabled = state.isDateDisabled(cell.gregorian);
    if (!cell.isCurrentMonth) {
      classes.push('is-outside');
    }
    if (cell.isToday) {
      classes.push('is-today');
    }
    if (state.isDateSelected(cell.gregorian)) {
      classes.push('is-selected');
    }
    if (state.isRangeStart(cell.gregorian)) {
      classes.push('is-range-start');
    }
    if (state.isRangeEnd(cell.gregorian)) {
      classes.push('is-range-end');
    }
    if (state.isDateInRange(cell.gregorian)) {
      classes.push('is-in-range');
    }
    if (disabled) {
      classes.push('is-disabled');
    }
    const label = `${num(cell.year)}/${num(cell.month)}/${num(cell.day)}`;
    return `<button type="button" class="${classes.join(' ')}" data-action="select-day" data-gy="${cell.gregorian.year}" data-gm="${cell.gregorian.month}" data-gd="${cell.gregorian.day}" data-jy="${cell.jalali.year}" data-jm="${cell.jalali.month}" data-jd="${cell.jalali.day}" aria-label="${label}"${disabled ? ' disabled' : ''}>${num(cell.day)}</button>`;
  }).join('');

  return `
    <section class="bludate-view bludate-view-days">
      <div class="bludate-weekdays">${weekdays.map((day) => `<span class="bludate-weekday">${day}</span>`).join('')}</div>
      <div class="bludate-days">${dayButtons}</div>
    </section>
  `;
}

function renderMonths(state, resolved, localeData, num) {
  const months = resolved.calendar === 'jalali' ? localeData.months : localeData.gregorianMonths;
  const buttons = months.map((month, index) => {
    const monthNumber = index + 1;
    const current = state.viewMonth === monthNumber ? ' is-current' : '';
    return `<button type="button" class="bludate-month${current}" data-action="select-month" data-month="${monthNumber}">${month}</button>`;
  }).join('');
  return `<section class="bludate-view bludate-view-months"><div class="bludate-months">${buttons}</div></section>`;
}

function renderYears(state, num, decadeStart) {
  const buttons = [];
  for (let index = 0; index < 12; index += 1) {
    const year = decadeStart + index;
    const current = state.viewYear === year ? ' is-current' : '';
    buttons.push(`<button type="button" class="bludate-year${current}" data-action="select-year" data-year="${year}">${num(year)}</button>`);
  }
  return `<section class="bludate-view bludate-view-years"><div class="bludate-years">${buttons.join('')}</div></section>`;
}

function renderTimeField(unit, value, target, label, num) {
  return `
    <div class="bludate-time-field">
      <span class="bludate-time-unit">${label}</span>
      <div class="bludate-stepper">
        <button type="button" class="bludate-step" data-action="time-dec" data-unit="${unit}" data-target="${target}" aria-label="Decrease ${label}">−</button>
        <input class="bludate-time-input" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" value="${num(pad2(value))}" data-action="time-input" data-unit="${unit}" data-target="${target}" aria-label="${label}">
        <button type="button" class="bludate-step" data-action="time-inc" data-unit="${unit}" data-target="${target}" aria-label="Increase ${label}">+</button>
      </div>
    </div>
  `;
}

function renderTime(state, resolved, localeData, num) {
  const rows = [];
  const startHour = state.selectedStart?.hour ?? 0;
  const startMinute = state.selectedStart?.minute ?? 0;
  const startLabel = resolved.mode === 'range'
    ? (resolved.locale === 'fa' ? 'شروع' : 'Start')
    : localeData.time;
  rows.push(`
    <div class="bludate-time-row">
      <span class="bludate-time-label">${startLabel}</span>
      <div class="bludate-time-fields">
        ${renderTimeField('hour', startHour, 'start', localeData.hour, num)}
        <span class="bludate-time-separator">:</span>
        ${renderTimeField('minute', startMinute, 'start', localeData.minute, num)}
      </div>
    </div>
  `);

  if (resolved.mode === 'range' && state.selectedEnd) {
    const endLabel = resolved.locale === 'fa' ? 'پایان' : 'End';
    rows.push(`
      <div class="bludate-time-row">
        <span class="bludate-time-label">${endLabel}</span>
        <div class="bludate-time-fields">
          ${renderTimeField('hour', state.selectedEnd.hour ?? 0, 'end', localeData.hour, num)}
          <span class="bludate-time-separator">:</span>
          ${renderTimeField('minute', state.selectedEnd.minute ?? 0, 'end', localeData.minute, num)}
        </div>
      </div>
    `);
  }

  return `<section class="bludate-time">${rows.join('')}</section>`;
}

function renderFooter(resolved, localeData) {
  if (!resolved.showTodayButton && !resolved.showClearButton) {
    return '';
  }
  const today = resolved.showTodayButton
    ? `<button type="button" class="bludate-footer-button" data-action="today">${localeData.today}</button>`
    : '';
  const clear = resolved.showClearButton
    ? `<button type="button" class="bludate-footer-button" data-action="clear">${localeData.clear}</button>`
    : '';
  return `<footer class="bludate-footer">${today}${clear}</footer>`;
}

export function renderPopover(popoverEl, state) {
  const resolved = state.resolvedOptions;
  const locale = LOCALE_DATA[resolved.locale] || LOCALE_DATA.en;
  const num = (value) => resolved.persianNumerals ? toPersianDigits(String(value)) : String(value);
  const decadeStart = Math.floor(state.viewYear / 12) * 12;

  popoverEl.setAttribute('dir', resolved.rtl ? 'rtl' : 'ltr');
  popoverEl.setAttribute('data-theme', resolved.theme);
  popoverEl.setAttribute('data-mode', resolved.mode);
  popoverEl.setAttribute('data-view', state.viewMode);
  popoverEl.setAttribute('data-calendar', resolved.calendar);
  popoverEl.setAttribute('data-locale', resolved.locale);
  popoverEl.setAttribute('aria-label', resolved.locale === 'fa' ? 'انتخاب تاریخ' : 'Choose date');

  let view = '';
  if (state.viewMode === 'months') {
    view = renderMonths(state, resolved, locale, num);
  } else if (state.viewMode === 'years') {
    view = renderYears(state, num, decadeStart);
  } else {
    view = renderDays(state, resolved, locale, num);
  }

  popoverEl.innerHTML = `
    ${renderHeader(state, resolved, locale, num, decadeStart)}
    ${view}
    ${resolved.enableTime ? renderTime(state, resolved, locale, num) : ''}
    ${renderFooter(resolved, locale)}
  `;

  return popoverEl;
}
