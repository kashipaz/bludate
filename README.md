# BluDate

Zero-dependency, modular Jalali and Gregorian date, datetime, and date-range picker in Vanilla JavaScript.

BluDate gives you a compact, accessible popover calendar with exact Jalali conversion, Persian and Arabic numeral normalization, range selection, time selection, RTL/LTR support, and complete CSS variable theming.

## Features

- Zero runtime dependencies and no CDN requirements
- Jalali UI, Gregorian UI, and independent output calendar selection
- Single date, date range, and optional time selection
- Persian and Arabic-Indic digit normalization
- Canonical Gregorian state with Jalali and Gregorian payloads
- Min/max dates, disabled date arrays, and disabled date predicates
- Full CSS custom property theming
- Light, dark, and automatic color schemes
- RTL and LTR layouts
- Manual input parsing with validation and formatting
- Clean public API with teardown support
- ES modules with named and default exports

## Installation

```bash
npm install bludate
```

## Usage

```html
<input id="date" type="text" autocomplete="off">
```

```js
import BluDate from 'bludate';
import 'bludate/style.css';

const picker = new BluDate('#date', {
  calendar: 'jalali',
  outputCalendar: 'gregorian',
  mode: 'single',
  enableTime: false
});
```

The input receives the formatted display value. The canonical output is also available through `getDate()` and the input's `data-bludate-output` attribute.

The `display` value follows the active calendar and Persian numeral setting. The `output` value always uses Latin digits and the configured output calendar.

## Calendar And Output Modes

### Gregorian UI And Gregorian Output

```js
import BluDate from 'bludate';
import 'bludate/style.css';

const picker = new BluDate('#date', {
  calendar: 'gregorian',
  outputCalendar: 'gregorian',
  locale: 'en',
  rtl: false,
  persianNumerals: false
});
```

### Jalali UI And Jalali Output

```js
import BluDate from 'bludate';
import 'bludate/style.css';

const picker = new BluDate('#date', {
  calendar: 'jalali',
  outputCalendar: 'jalali',
  persianNumerals: true,
  rtl: true,
  locale: 'fa'
});
```

### Jalali UI And Gregorian Output

This mode is ideal for ERP and ISO backend databases that store Gregorian dates while users work with the Jalali calendar.

```js
import BluDate from 'bludate';
import 'bludate/style.css';

const picker = new BluDate('#date', {
  calendar: 'jalali',
  outputCalendar: 'gregorian',
  outputFormat: 'YYYY-MM-DD',
  persianNumerals: true,
  rtl: true
});
```

## Range And Time Selection

```js
const picker = new BluDate('#date-range', {
  calendar: 'jalali',
  outputCalendar: 'gregorian',
  mode: 'range',
  enableTime: true,
  rangeSeparator: ' - ',
  displayFormat: 'YYYY/MM/DD HH:mm',
  outputFormat: 'YYYY-MM-DD HH:mm'
});
```

## Options Reference

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `calendar` | `'jalali' \| 'gregorian'` | `'jalali'` | Calendar used by the popover UI. |
| `outputCalendar` | `'jalali' \| 'gregorian'` | `'gregorian'` | Calendar used for the formatted `output` value. |
| `mode` | `'single' \| 'range'` | `'single'` | Selects one date or a start/end range. |
| `enableTime` | `boolean` | `false` | Shows hour and minute controls and includes time in formatted values. |
| `persianNumerals` | `boolean \| null` | `null` | Uses Persian digits when true. When null, follows the active display calendar. |
| `normalizeInput` | `boolean` | `true` | Converts Persian and Arabic-Indic digits before parsing manual input. |
| `showTodayButton` | `boolean` | `true` | Shows the Today action in the footer. |
| `showClearButton` | `boolean` | `true` | Shows the Clear action in the footer. |
| `closeOnSelect` | `boolean` | `true` | Closes after a complete selection when time selection is disabled. |
| `allowManualInput` | `boolean` | `true` | Allows typing in the input. When false, the input becomes read-only. |
| `rtl` | `'auto' \| boolean` | `'auto'` | Controls popover direction. Auto resolves to true for Jalali. |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'light'` | Popover color theme. |
| `locale` | `'auto' \| 'fa' \| 'en'` | `'auto'` | Locale labels. Auto resolves to `fa` for Jalali and `en` for Gregorian. |
| `firstDayOfWeek` | `number \| null` | `null` | First weekday index. Auto resolves to 6 for Jalali and 0 for Gregorian. |
| `displayFormat` | `string \| null` | `null` | Input display format. Auto uses the active calendar's default format. |
| `outputFormat` | `string \| null` | `null` | Output format. Auto uses the output calendar's default format. |
| `rangeSeparator` | `string` | `' - '` | Separator used for range display and output strings. |
| `minDate` | `string \| Date \| object \| null` | `null` | Earliest selectable date. Parsed with the active calendar. |
| `maxDate` | `string \| Date \| object \| null` | `null` | Latest selectable date. Parsed with the active calendar. |
| `disabledDates` | `array \| function \| null` | `null` | Array of disabled dates or a predicate receiving Gregorian and Jalali parts. |
| `initialDate` | `string \| Date \| object \| range \| null` | `null` | Initial selected date or range. |
| `onChange` | `function \| null` | `null` | Called with the current result whenever selection changes. |
| `onOpen` | `function \| null` | `null` | Called when the popover opens. |
| `onClose` | `function \| null` | `null` | Called when the popover closes. |

### Disabled Date Predicate

```js
const picker = new BluDate('#date', {
  disabledDates: (gregorian, jalali) => {
    return jalali.month === 12 && jalali.day > 25;
  }
});
```

## Output Payload

### Single Date

```json
{
  "gregorian": {
    "year": 2026,
    "month": 12,
    "day": 9,
    "hour": 14,
    "minute": 30,
    "formatted": "2026-12-09 14:30"
  },
  "jalali": {
    "year": 1405,
    "month": 9,
    "day": 18,
    "hour": 14,
    "minute": 30,
    "formatted": "1405/09/18 14:30"
  },
  "display": "۱۴۰۵/۰۹/۱۸ ۱۴:۳۰",
  "output": "2026-12-09 14:30",
  "date": "2026-12-09T14:30:00.000Z"
}
```

### Date Range

```json
{
  "start": {
    "gregorian": {
      "year": 2026,
      "month": 12,
      "day": 9,
      "hour": 0,
      "minute": 0,
      "formatted": "2026-12-09"
    },
    "jalali": {
      "year": 1405,
      "month": 9,
      "day": 18,
      "hour": 0,
      "minute": 0,
      "formatted": "1405/09/18"
    },
    "display": "۱۴۰۵/۰۹/۱۸",
    "output": "2026-12-09",
    "date": "2026-12-09T00:00:00.000Z"
  },
  "end": {
    "gregorian": {
      "year": 2026,
      "month": 12,
      "day": 15,
      "hour": 0,
      "minute": 0,
      "formatted": "2026-12-15"
    },
    "jalali": {
      "year": 1405,
      "month": 9,
      "day": 24,
      "hour": 0,
      "minute": 0,
      "formatted": "1405/09/24"
    },
    "display": "۱۴۰۵/۰۹/۲۴",
    "output": "2026-12-15",
    "date": "2026-12-15T00:00:00.000Z"
  },
  "display": "۱۴۰۵/۰۹/۱۸ - ۱۴۰۵/۰۹/۲۴",
  "output": "2026-12-09 - 2026-12-15"
}
```

## Public API

| Method | Description |
| --- | --- |
| `open()` | Opens, renders, and positions the popover. |
| `close()` | Closes the popover and resets its view to the day grid. |
| `toggle()` | Opens or closes the popover. |
| `setDate(value, sourceCalendar)` | Sets the selected date or range and returns whether state changed. |
| `getDate()` | Returns the current single or range payload. |
| `clear()` | Clears the selection, input value, and output attribute. |
| `updateOptions(partialOptions)` | Merges new options, updates input state, and refreshes the popover. |
| `setThemeVars(varsObject)` | Applies inline `--bludate-*` CSS variables to the popover. |
| `destroy()` | Removes listeners, popover markup, and picker attributes. |

### API Example

```js
const picker = new BluDate('#date', {
  calendar: 'jalali',
  outputCalendar: 'gregorian'
});

picker.setDate('1405/09/18');
picker.updateOptions({ mode: 'range', enableTime: true });
picker.setThemeVars({ primary: '#0f766e', radius: '10px' });

const result = picker.getDate();

picker.destroy();
```

## CSS Theming And Customization

All visual tokens are CSS custom properties on `.bludate-popover`.

| Variable | Purpose |
| --- | --- |
| `--bludate-font-family` | Active popover font stack. Defaults to the English stack. |
| `--bludate-font-family-en` | Latin font stack used when the locale resolves to `en`. |
| `--bludate-font-family-fa` | Persian font stack using bundled `Vazirmatn FD` with the English stack as fallback. |
| `--bludate-font-size` | Base font size. |
| `--bludate-radius` | Popover corner radius. |
| `--bludate-cell-radius` | Day and control corner radius. |
| `--bludate-shadow` | Popover elevation shadow. |
| `--bludate-z-index` | Popover stacking order. |
| `--bludate-bg` | Popover background. |
| `--bludate-surface` | Control and soft surface background. |
| `--bludate-border` | Border color. |
| `--bludate-text` | Primary text color. |
| `--bludate-text-muted` | Secondary text color. |
| `--bludate-primary` | Primary accent color. |
| `--bludate-primary-text` | Text color on primary surfaces. |
| `--bludate-primary-soft` | Soft primary background. |
| `--bludate-hover-bg` | Hover background. |
| `--bludate-today-ring` | Today indicator ring. |
| `--bludate-disabled-text` | Disabled date text color. |

Local `Vazirmatn FD` `.woff2` files are bundled in `src/ui/fonts/` and loaded through `@font-face`. They are automatically applied only when `locale` resolves to `fa`. English mode uses `--bludate-font-family-en` and avoids `Vazirmatn FD` glyph substitution on Latin digits.

### Frappe And ERPNext Mapping

```css
.bludate-popover {
  --bludate-font-family-en: var(--font-stack);
  --bludate-radius: var(--border-radius-md);
  --bludate-bg: var(--card-bg);
  --bludate-surface: var(--control-bg);
  --bludate-border: var(--border-color);
  --bludate-text: var(--text-color);
  --bludate-text-muted: var(--text-muted);
  --bludate-primary: var(--primary);
  --bludate-primary-text: #ffffff;
  --bludate-primary-soft: var(--bg-blue-50);
  --bludate-hover-bg: var(--bg-light-gray);
  --bludate-today-ring: var(--primary);
  --bludate-disabled-text: var(--disabled-text-color);
}
```

### Runtime Theme Variables

```js
picker.setThemeVars({
  primary: '#0f766e',
  bg: '#ffffff',
  text: '#0f172a',
  border: '#d8e0ea',
  radius: '10px'
});
```

## Running The Interactive Playground Locally

From the project root:

```bash
npx serve .
```

Or with Python:

```bash
python3 -m http.server 8000
```

Then open `/demo/` in the browser.

## Browser Support

BluDate targets modern browsers with ES modules, CSS custom properties, `getBoundingClientRect()`, and standard DOM APIs.

## License

MIT License

Copyright (c) 2026 BluDate Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
