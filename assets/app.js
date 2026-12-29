(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Config, constants, and small helpers
  // ---------------------------------------------------------------------------

  const CONFIG = window.APP_CONFIG || {};
  const CONFIG_URL = typeof CONFIG.supabaseUrl === 'string' ? CONFIG.supabaseUrl.trim() : '';
  const CONFIG_KEY = typeof CONFIG.supabaseAnonKey === 'string' ? CONFIG.supabaseAnonKey.trim() : '';
  const USE_CLOUD = Boolean(CONFIG_URL || CONFIG_KEY);

  const DEMO_DB_KEY = 'twoschedule.demo.db.v1';
  const DEMO_UID_KEY = 'twoschedule.demo.uid';
  const DEMO_PAIR_KEY = 'twoschedule.demo.pair';
  const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const INVITE_LENGTH = 8;
  const INVITE_LIFETIME_MS = 24 * 60 * 60 * 1000;
  const VIEW_MINE = 'mine';
  const VIEW_PARTNER = 'partner';
  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const WEEK_ORDER = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const EVENT_LEVEL_TEXT = { day: '日级', week: '周级', month: '月级' };
  const EVENT_DEFAULT_DURATION_MS = 60 * 60 * 1000;
  const THEME_STORAGE_KEY = 'twoschedule.theme.v1';
  const DARK_MODE_STORAGE_KEY = 'twoschedule.darkMode.v1';
  const DEFAULT_THEME_COLOR = '#2F6B55';
  const LIGHT_BROWSER_CHROME = '#e9e2d5';
  const DARK_BROWSER_CHROME = '#0f1411';
  const THEME_PRESETS = [
    { name: '默认绿', color: '#2F6B55' },
    { name: '松石绿', color: '#0F766E' },
    { name: '海蓝', color: '#2563A6' },
    { name: '靛蓝', color: '#4F46A5' },
    { name: '紫罗兰', color: '#7A4FB0' },
    { name: '莓红', color: '#A33F67' },
    { name: '陶土橙', color: '#B45A2A' },
    { name: '胡桃棕', color: '#7A5438' },
    { name: '石墨', color: '#475569' },
  ];
  const THEME_CSS_PROPERTIES = [
    '--mine',
    '--mine-strong',
    '--mine-soft',
    '--theme-accent-hover',
    '--theme-border',
    '--theme-glow',
    '--theme-glow-soft',
    '--theme-glow-strong',
    '--theme-selection',
    '--theme-soft-hover',
    '--theme-bg-tint',
    '--theme-ambient',
    '--theme-on-accent',
  ];

  const ERROR_TEXT = {
    INVALID_CODE: '口令不正确，请再检查一下',
    CODE_EXPIRED: '口令已过期，请让对方重新生成',
    PAIR_FULL: '这个口令已经被使用过了',
    ALREADY_PAIRED: '这台设备已经连接过了',
    PAIR_ACTIVE: '对方已经加入了，不能再取消',
    NOT_AUTHENTICATED: '登录状态失效，请刷新页面重试',
    NO_PAIR: '还没有可以取消的连接',
    NOT_A_MEMBER: '你已经不在这条连接里了',
    NOT_OWNER: '只能修改自己写下的日程',
    EVENT_NOT_FOUND: '这条日程已经不在了',
    CODE_GENERATION_FAILED: '口令生成失败，请重试',
    DEMO_STORAGE_DISABLED: '这个浏览器禁用了本地存储，本地演示模式无法保存数据。请换浏览器或允许站点存储后重试。',
    SDK_LOAD_FAILED: '无法加载 Supabase SDK，请确认 vendor/supabase.js 文件存在。',
    CLOUD_CONFIG_INVALID: 'Supabase 配置不完整或有误，请检查 config.js 中的 URL 和 anon key。',
    ANON_DISABLED: '请先在 Supabase 控制台的 Authentication 里开启 Anonymous Sign-Ins，然后刷新页面。',
    UNKNOWN: '操作没有完成，请刷新页面再试一次',
  };

  const els = {
    dashboard: document.getElementById('dashboard'),
    sideTop: document.getElementById('side-top'),
    mainPanel: document.getElementById('main-panel'),
    calendarTopbar: document.getElementById('calendar-topbar'),
    calendarContent: document.getElementById('calendar-content'),
    modalRoot: document.getElementById('modal-root'),
    toastRoot: document.getElementById('toast-root'),
  };

  const SVGS = {
    refresh: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.7-3"/><path d="M4 5v4h4"/><path d="M4 13a8 8 0 0 0 14.7 3"/><path d="M20 19v-4h-4"/></svg>',
    plus: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    chevron: '<svg class="icon icon--small" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
    copy: '<svg class="icon icon--small" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="10" height="10" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
    close: '<svg class="icon icon--small" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    external: '<svg class="icon icon--small" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5h5v5"/><path d="M10 14 19 5"/><path d="M19 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h4"/></svg>',
    swap: '<svg class="icon icon--small" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
    back: '<svg class="icon icon--small" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m11 6-6 6 6 6"/></svg>',
    settings: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  };

  const BRAND_MARK = '<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="11" fill="#2F6B55"/><circle cx="12.5" cy="16" r="6" stroke="#FBF8F1" stroke-width="1.8"/><circle cx="19.5" cy="16" r="6" stroke="#FBF8F1" stroke-width="1.8" stroke-opacity=".72"/><circle cx="16" cy="16" r="1.4" fill="#E7B96B"/></svg>';

  const state = {
    mode: USE_CLOUD ? 'cloud' : 'demo',
    backend: null,
    booted: false,
    bootError: '',
    screen: 'landing',
    userId: null,
    pair: null,
    invite: null,
    events: [],
    view: VIEW_MINE,
    calendarView: 'day',
    monthDetail: null,
    joinCode: '',
    joinError: '',
    busy: null,
  };

  const appSync = {
    invitePollId: null,
    inviteExpiryTimer: null,
    eventPollId: null,
    eventRefreshTimer: null,
  };

  let modalContext = null;
  let settingsContext = null;
  let lastFocusRefresh = 0;
  let monthOverviewScrollTop = 0;

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function makeError(code, message) {
    const error = new Error(message || code);
    error.code = code;
    return error;
  }

  function normalizeCode(value) {
    return String(value == null ? '' : value).toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  function formatCode(value) {
    const code = normalizeCode(value);
    return code.length === INVITE_LENGTH ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
  }

  function randomId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    const bytes = new Uint8Array(16);
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  function generateInviteCode() {
    const bytes = new Uint8Array(INVITE_LENGTH);
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    let code = '';
    for (let i = 0; i < bytes.length; i += 1) {
      code += INVITE_ALPHABET[bytes[i] % INVITE_ALPHABET.length];
    }
    return code;
  }

  function friendlyError(error) {
    if (!error) return '操作失败，请稍后重试';
    const raw = [
      error.code,
      error.message,
      error.error_description,
      error.details,
      error.hint,
      String(error),
    ]
      .filter(Boolean)
      .join(' ');
    for (const [code, message] of Object.entries(ERROR_TEXT)) {
      if (raw.includes(code)) return message;
    }
    if (/anonymous/i.test(raw) && /(disabled|not enabled|not allowed|anonymous_provider_disabled)/i.test(raw)) {
      return ERROR_TEXT.ANON_DISABLED;
    }
    if (/Invalid URL/i.test(raw) || /supabaseUrl/i.test(raw)) return ERROR_TEXT.CLOUD_CONFIG_INVALID;
    if (/Could not find the function|relation .* does not exist|schema cache/i.test(raw)) {
      return 'Supabase 数据库还没有初始化，请先在 SQL Editor 里运行 supabase/schema.sql。';
    }
    if (/Failed to fetch|NetworkError|network request/i.test(raw)) {
      return '网络连接失败，请检查网络或 Supabase 配置。';
    }
    if (/(JWT|session)/i.test(raw) && /(expired|invalid|not found)/i.test(raw)) {
      return '登录状态失效，请刷新页面重试。';
    }
    return error.message || '操作失败，请稍后重试';
  }

  const pad2 = (number) => String(number).padStart(2, '0');

  function startOfDay(value) {
    const date = new Date(value);
    date.setHours(0, 0, 0, 0);
    return date;
  }

  function localDateKey(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function localDateInputValue(date) {
    return localDateKey(date);
  }

  function localTimeInputValue(date) {
    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }

  function formatTime(iso) {
    const date = new Date(iso);
    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }

  function formatShortDateTime(iso) {
    const date = new Date(iso);
    return `${date.getMonth() + 1}月${date.getDate()}日 ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }

  function formatDateChip(date = new Date()) {
    return `${date.getMonth() + 1}月${date.getDate()}日 ${WEEKDAYS[date.getDay()]}`;
  }

  function dateGroupHeading(date, now = new Date()) {
    const day = startOfDay(date);
    const today = startOfDay(now);
    const diffDays = Math.round((day.getTime() - today.getTime()) / 86400000);
    const dateText = `${date.getMonth() + 1}月${date.getDate()}日`;
    const weekday = WEEKDAYS[date.getDay()];
    const yearPrefix = date.getFullYear() !== today.getFullYear() ? `${date.getFullYear()}年` : '';
    if (diffDays === 0) return { main: '今天', sub: `${dateText} · ${weekday}` };
    if (diffDays === 1) return { main: '明天', sub: `${dateText} · ${weekday}` };
    if (diffDays === 2) return { main: '后天', sub: `${dateText} · ${weekday}` };
    if (diffDays === -1) return { main: '昨天', sub: `${dateText} · ${weekday}` };
    return { main: dateText, sub: `${yearPrefix}${weekday}` };
  }

  function combineLocalDateTime(dateValue, timeValue, dayOffset = 0) {
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);
    const timeMatch = /^(\d{2}):(\d{2})/.exec(timeValue);
    if (!dateMatch || !timeMatch) return null;
    const year = Number(dateMatch[1]);
    const month = Number(dateMatch[2]);
    const day = Number(dateMatch[3]);
    const hours = Number(timeMatch[1]);
    const minutes = Number(timeMatch[2]);
    const date = new Date(year, month - 1, day, hours, minutes, 0, 0);
    if (
      Number.isNaN(date.getTime()) ||
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day ||
      date.getHours() !== hours ||
      date.getMinutes() !== minutes
    ) {
      return null;
    }
    if (dayOffset) date.setDate(date.getDate() + dayOffset);
    return date.toISOString();
  }

  function normalizeEventEndsAt(startsAt, endsAt) {
    const startMs = new Date(startsAt).getTime();
    const endMs = endsAt ? new Date(endsAt).getTime() : Number.NaN;
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) {
      return endsAt;
    }
    if (Number.isFinite(startMs)) {
      return new Date(startMs + EVENT_DEFAULT_DURATION_MS).toISOString();
    }
    return endsAt || startsAt;
  }

  function isInviteExpired(invite) {
    if (!invite || !invite.code) return true;
    if (!invite.expiresAt) return false;
    return new Date(invite.expiresAt).getTime() <= Date.now();
  }

  function currentInviteExpired() {
    return !state.invite || isInviteExpired(state.invite);
  }

  function splitEvents(events) {
    const today = startOfDay(new Date());
    const upcoming = [];
    const past = [];
    for (const event of events) {
      if (new Date(event.startsAt) >= today) upcoming.push(event);
      else past.push(event);
    }
    upcoming.sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
    past.sort((a, b) => new Date(b.startsAt) - new Date(a.startsAt));
    return { upcoming, past };
  }

  function groupEvents(events) {
    const groups = new Map();
    for (const event of events) {
      const date = new Date(event.startsAt);
      const key = localDateKey(date);
      if (!groups.has(key)) groups.set(key, { date, events: [] });
      groups.get(key).events.push(event);
    }
    return Array.from(groups.values());
  }

  function eventSignature(events) {
    return events
      .map((event) => [
        event.id,
        event.ownerId,
        event.title,
        event.startsAt,
        event.endsAt || '',
        event.note || '',
        event.level || 'day',
        event.updatedAt || '',
      ].join('\u001f'))
      .sort()
      .join('\u001e');
  }

  function normalizeEventLevel(value) {
    return value === 'week' || value === 'month' ? value : 'day';
  }

  function normalizeHexColor(value) {
    if (typeof value !== 'string') return null;
    let raw = value.trim();
    if (raw.startsWith('#')) raw = raw.slice(1);
    if (/^[0-9a-fA-F]{3}$/.test(raw)) {
      raw = raw.split('').map((character) => character + character).join('');
    }
    if (!/^[0-9a-fA-F]{6}$/.test(raw)) return null;
    return `#${raw.toUpperCase()}`;
  }

  function hexToRgb(hex) {
    const normalized = normalizeHexColor(hex);
    if (!normalized) return null;
    const value = Number.parseInt(normalized.slice(1), 16);
    return {
      r: (value >> 16) & 255,
      g: (value >> 8) & 255,
      b: value & 255,
    };
  }

  function rgbToHex({ r, g, b }) {
    const channel = (value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0');
    return `#${channel(r)}${channel(g)}${channel(b)}`.toUpperCase();
  }

  function rgbToHsl({ r, g, b }) {
    const red = r / 255;
    const green = g / 255;
    const blue = b / 255;
    const max = Math.max(red, green, blue);
    const min = Math.min(red, green, blue);
    const l = (max + min) / 2;
    const delta = max - min;
    if (!delta) return { h: 0, s: 0, l };
    const s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    let h;
    if (max === red) h = (green - blue) / delta + (green < blue ? 6 : 0);
    else if (max === green) h = (blue - red) / delta + 2;
    else h = (red - green) / delta + 4;
    return { h: h * 60, s, l };
  }

  function hslToRgb(h, s, l) {
    const hue = ((h % 360) + 360) % 360;
    const chroma = (1 - Math.abs(2 * l - 1)) * s;
    const x = chroma * (1 - Math.abs((hue / 60) % 2 - 1));
    const m = l - chroma / 2;
    let r = 0;
    let g = 0;
    let b = 0;
    if (hue < 60) {
      r = chroma;
      g = x;
    } else if (hue < 120) {
      r = x;
      g = chroma;
    } else if (hue < 180) {
      g = chroma;
      b = x;
    } else if (hue < 240) {
      g = x;
      b = chroma;
    } else if (hue < 300) {
      r = x;
      b = chroma;
    } else {
      r = chroma;
      b = x;
    }
    return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
  }

  function relativeLuminance({ r, g, b }) {
    const channels = [r, g, b].map((value) => {
      const normalized = value / 255;
      return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  }

  function contrastRatio(a, b) {
    const first = relativeLuminance(a);
    const second = relativeLuminance(b);
    const lighter = Math.max(first, second);
    const darker = Math.min(first, second);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function buildThemePalette(hex, { dark = false } = {}) {
    const normalized = normalizeHexColor(hex);
    if (!normalized) return null;
    const rgb = hexToRgb(normalized);
    const { h, s, l } = rgbToHsl(rgb);
    const white = { r: 255, g: 255, b: 255 };
    const ink = { r: 30, g: 43, b: 37 };
    const onAccent = contrastRatio(rgb, white) >= contrastRatio(rgb, ink) ? '#FFFFFF' : '#1E2B25';

    if (dark) {
      const darkPanel = { r: 24, g: 31, b: 27 };
      const soft = hslToRgb(h, Math.min(0.5, s * 0.7), 0.18);
      const softHover = hslToRgb(h, Math.min(0.5, s * 0.75), 0.25);
      let strongLightness = Math.max(l, 0.5);
      let strong = hslToRgb(h, Math.min(0.75, s), strongLightness);
      while (
        (contrastRatio(strong, darkPanel) < 4.5 || contrastRatio(strong, soft) < 4.5) &&
        strongLightness < 0.96
      ) {
        strongLightness = Math.min(0.96, strongLightness + 0.01);
        strong = hslToRgb(h, Math.min(0.75, s), strongLightness);
      }
      const backgroundTint = hslToRgb(h, s * 0.55, 0.18);
      const ambient = hslToRgb(h, s * 0.55, 0.24);
      const accentHover = onAccent === '#FFFFFF'
        ? hslToRgb(h, s, Math.max(0.08, l - 0.06))
        : hslToRgb(h, s, Math.min(0.95, l + 0.06));
      return {
        '--mine': normalized,
        '--mine-strong': rgbToHex(strong),
        '--mine-soft': rgbToHex(soft),
        '--theme-accent-hover': rgbToHex(accentHover),
        '--theme-border': `rgba(${Math.round(strong.r)}, ${Math.round(strong.g)}, ${Math.round(strong.b)}, 0.42)`,
        '--theme-glow': `rgba(${Math.round(strong.r)}, ${Math.round(strong.g)}, ${Math.round(strong.b)}, 0.18)`,
        '--theme-glow-soft': `rgba(${Math.round(strong.r)}, ${Math.round(strong.g)}, ${Math.round(strong.b)}, 0.22)`,
        '--theme-glow-strong': `rgba(${Math.round(strong.r)}, ${Math.round(strong.g)}, ${Math.round(strong.b)}, 0.28)`,
        '--theme-selection': `rgba(${Math.round(strong.r)}, ${Math.round(strong.g)}, ${Math.round(strong.b)}, 0.3)`,
        '--theme-soft-hover': rgbToHex(softHover),
        '--theme-bg-tint': rgbToHex(backgroundTint),
        '--theme-ambient': rgbToHex(ambient),
        '--theme-on-accent': onAccent,
      };
    }

    const soft = hslToRgb(h, s * 0.6, 0.93);
    const softHover = hslToRgb(h, s * 0.65, 0.88);
    let strongLightness = Math.max(0.12, l * 0.78);
    let strong = hslToRgb(h, s, strongLightness);
    while (contrastRatio(strong, { r: 255, g: 255, b: 255 }) < 4.5 && strongLightness > 0.08) {
      strongLightness = Math.max(0.08, strongLightness - 0.02);
      strong = hslToRgb(h, s, strongLightness);
    }
    const backgroundTint = hslToRgb(h, s * 0.55, 0.88);
    const ambient = hslToRgb(h, s * 0.55, 0.82);
    const accentHover = onAccent === '#FFFFFF'
      ? strong
      : hslToRgb(h, s, Math.max(0.32, l - 0.08));
    return {
      '--mine': normalized,
      '--mine-strong': rgbToHex(strong),
      '--mine-soft': rgbToHex(soft),
      '--theme-accent-hover': rgbToHex(accentHover),
      '--theme-border': `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.34)`,
      '--theme-glow': `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.12)`,
      '--theme-glow-soft': `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.16)`,
      '--theme-glow-strong': `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.22)`,
      '--theme-selection': `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.18)`,
      '--theme-soft-hover': rgbToHex(softHover),
      '--theme-bg-tint': rgbToHex(backgroundTint),
      '--theme-ambient': rgbToHex(ambient),
      '--theme-on-accent': onAccent,
    };
  }

  function applyThemeColor(hex) {
    const normalized = normalizeHexColor(hex);
    if (!normalized) return false;
    const rootStyle = document.documentElement.style;
    if (normalized === DEFAULT_THEME_COLOR) {
      THEME_CSS_PROPERTIES.forEach((property) => rootStyle.removeProperty(property));
      return true;
    }
    const palette = buildThemePalette(normalized, { dark: isDarkModeEnabled() });
    if (!palette) return false;
    THEME_CSS_PROPERTIES.forEach((property) => {
      rootStyle.setProperty(property, palette[property]);
    });
    return true;
  }

  function readStoredThemeColor() {
    try {
      return normalizeHexColor(window.localStorage.getItem(THEME_STORAGE_KEY)) || DEFAULT_THEME_COLOR;
    } catch {
      return DEFAULT_THEME_COLOR;
    }
  }

  function writeStoredThemeColor(hex) {
    const normalized = normalizeHexColor(hex);
    if (!normalized) return false;
    try {
      if (normalized === DEFAULT_THEME_COLOR) window.localStorage.removeItem(THEME_STORAGE_KEY);
      else window.localStorage.setItem(THEME_STORAGE_KEY, normalized);
      return true;
    } catch {
      return false;
    }
  }

  function applyStoredThemeColor() {
    applyThemeColor(readStoredThemeColor());
  }

  function isDarkModeEnabled() {
    return document.documentElement.dataset.theme === 'dark';
  }

  function setDarkModeAttribute(enabled) {
    if (enabled) document.documentElement.dataset.theme = 'dark';
    else delete document.documentElement.dataset.theme;
    const browserChrome = document.querySelector('meta[name="theme-color"]');
    if (browserChrome) browserChrome.setAttribute('content', enabled ? DARK_BROWSER_CHROME : LIGHT_BROWSER_CHROME);
  }

  function readStoredDarkMode() {
    try {
      return window.localStorage.getItem(DARK_MODE_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  }

  function writeStoredDarkMode(enabled) {
    try {
      if (enabled) window.localStorage.setItem(DARK_MODE_STORAGE_KEY, 'dark');
      else window.localStorage.removeItem(DARK_MODE_STORAGE_KEY);
      return true;
    } catch {
      return false;
    }
  }

  function applyStoredDarkMode() {
    setDarkModeAttribute(readStoredDarkMode());
  }

  function applyStoredAppearance() {
    applyStoredDarkMode();
    applyStoredThemeColor();
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fall through to the older copy path.
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-1000px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      textarea.remove();
      return copied;
    } catch {
      return false;
    }
  }

  function buildJoinUrl(code) {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('join', formatCode(code));
    if (state.mode === 'demo') url.searchParams.set('fresh', '1');
    return url.toString();
  }

  function consumeFreshParam() {
    if (USE_CLOUD) return;
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('fresh') !== '1') return;
      window.sessionStorage.removeItem(DEMO_UID_KEY);
      window.sessionStorage.removeItem(DEMO_PAIR_KEY);
      url.searchParams.delete('fresh');
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // file:// origins may not allow history.replaceState; the demo still works.
    }
  }

  function readJoinCodeFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const code = normalizeCode(params.get('join') || '');
      if (code.length === INVITE_LENGTH) state.joinCode = formatCode(code);
    } catch {
      // Ignore malformed URLs.
    }
  }

  function clearJoinQuery() {
    try {
      const url = new URL(window.location.href);
      if (!url.searchParams.has('join')) return;
      url.searchParams.delete('join');
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // Ignore history errors.
    }
  }

  // ---------------------------------------------------------------------------
  // Local demo backend
  // ---------------------------------------------------------------------------

  function createDemoBackend() {
    let currentUid = null;

    function emptyDb() {
      return { version: 1, pairs: {}, events: [] };
    }

    function getUserId() {
      if (currentUid) return currentUid;
      const session = window.sessionStorage;
      let id = session.getItem(DEMO_UID_KEY);
      if (!id) {
        id = randomId();
        session.setItem(DEMO_UID_KEY, id);
      }
      currentUid = id;
      return id;
    }

    function readDb() {
      let raw = null;
      try {
        raw = window.localStorage.getItem(DEMO_DB_KEY);
      } catch {
        throw makeError('DEMO_STORAGE_DISABLED');
      }
      if (!raw) return emptyDb();
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return emptyDb();
        return {
          version: 1,
          pairs: parsed.pairs && typeof parsed.pairs === 'object' && !Array.isArray(parsed.pairs) ? parsed.pairs : {},
          events: Array.isArray(parsed.events) ? parsed.events : [],
        };
      } catch {
        return emptyDb();
      }
    }

    function writeDb(db) {
      try {
        window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
      } catch {
        throw makeError('DEMO_STORAGE_DISABLED');
      }
    }

    function pairInfo(pair) {
      return {
        id: pair.id,
        membersCount: pair.memberIds.length,
        inviteCode: pair.inviteCode || null,
        inviteExpiresAt: pair.inviteExpiresAt || null,
      };
    }

    function currentPair(db) {
      const uid = getUserId();
      let pairId = null;
      try {
        pairId = window.sessionStorage.getItem(DEMO_PAIR_KEY);
      } catch {
        throw makeError('DEMO_STORAGE_DISABLED');
      }
      if (!pairId) return null;
      const pair = db.pairs[pairId];
      if (!pair || !Array.isArray(pair.memberIds) || !pair.memberIds.includes(uid)) {
        window.sessionStorage.removeItem(DEMO_PAIR_KEY);
        return null;
      }
      return pair;
    }

    function setCurrentPairId(pairId) {
      try {
        window.sessionStorage.setItem(DEMO_PAIR_KEY, pairId);
      } catch {
        throw makeError('DEMO_STORAGE_DISABLED');
      }
    }

    function clearCurrentPairId() {
      try {
        window.sessionStorage.removeItem(DEMO_PAIR_KEY);
      } catch {
        // Ignore.
      }
    }

    function uniqueCode(db) {
      for (let attempt = 0; attempt < 20; attempt += 1) {
        const code = generateInviteCode();
        const clash = Object.values(db.pairs).some((pair) => pair.inviteCode === code);
        if (!clash) return code;
      }
      throw makeError('CODE_GENERATION_FAILED');
    }

    async function init() {
      try {
        window.localStorage.setItem('__twoschedule_probe__', '1');
        window.localStorage.removeItem('__twoschedule_probe__');
        window.sessionStorage.setItem('__twoschedule_probe__', '1');
        window.sessionStorage.removeItem('__twoschedule_probe__');
        getUserId();
      } catch {
        throw makeError('DEMO_STORAGE_DISABLED');
      }
    }

    async function getMembership() {
      const db = readDb();
      const pair = currentPair(db);
      if (!pair) return null;
      return { pair: pairInfo(pair) };
    }

    async function createPair() {
      const db = readDb();
      if (currentPair(db)) throw makeError('ALREADY_PAIRED');
      const uid = getUserId();
      const pairId = randomId();
      const code = uniqueCode(db);
      const expiresAt = new Date(Date.now() + INVITE_LIFETIME_MS).toISOString();
      const pair = {
        id: pairId,
        memberIds: [uid],
        inviteCode: code,
        inviteExpiresAt: expiresAt,
        createdAt: new Date().toISOString(),
      };
      db.pairs[pairId] = pair;
      writeDb(db);
      setCurrentPairId(pairId);
      return { pair: pairInfo(pair) };
    }

    async function joinPair(inputCode) {
      const code = normalizeCode(inputCode);
      if (!/^[A-Z0-9]{8}$/.test(code)) throw makeError('INVALID_CODE');
      const db = readDb();
      if (currentPair(db)) throw makeError('ALREADY_PAIRED');
      const pair = Object.values(db.pairs).find((candidate) => candidate.inviteCode === code);
      if (!pair) throw makeError('INVALID_CODE');
      if (!pair.inviteExpiresAt || new Date(pair.inviteExpiresAt).getTime() <= Date.now()) {
        throw makeError('CODE_EXPIRED');
      }
      if (pair.memberIds.length >= 2) throw makeError('PAIR_FULL');
      const uid = getUserId();
      pair.memberIds.push(uid);
      pair.inviteCode = null;
      pair.inviteExpiresAt = null;
      writeDb(db);
      setCurrentPairId(pair.id);
      return pairInfo(pair);
    }

    async function regenerateInvite() {
      const db = readDb();
      const pair = currentPair(db);
      if (!pair) throw makeError('NO_PAIR');
      if (pair.memberIds.length >= 2) throw makeError('PAIR_FULL');
      const code = uniqueCode(db);
      const expiresAt = new Date(Date.now() + INVITE_LIFETIME_MS).toISOString();
      pair.inviteCode = code;
      pair.inviteExpiresAt = expiresAt;
      writeDb(db);
      return { code, expiresAt };
    }

    async function cancelPair() {
      const db = readDb();
      const pair = currentPair(db);
      if (!pair) throw makeError('NO_PAIR');
      if (pair.memberIds.length > 1) throw makeError('PAIR_ACTIVE');
      delete db.pairs[pair.id];
      db.events = db.events.filter((event) => event.pairId !== pair.id);
      writeDb(db);
      clearCurrentPairId();
    }

    async function listEvents(pairId) {
      const db = readDb();
      const uid = getUserId();
      const pair = db.pairs[pairId];
      if (!pair || !Array.isArray(pair.memberIds) || !pair.memberIds.includes(uid)) {
        throw makeError('NOT_A_MEMBER');
      }
      return db.events
        .filter((event) => event.pairId === pairId)
        .map((event) => ({
          ...event,
          endsAt: normalizeEventEndsAt(event.startsAt, event.endsAt),
          level: normalizeEventLevel(event.level),
        }));
    }

    async function createEvent(pairId, input) {
      const db = readDb();
      const uid = getUserId();
      const pair = db.pairs[pairId];
      if (!pair || !Array.isArray(pair.memberIds) || !pair.memberIds.includes(uid)) {
        throw makeError('NOT_A_MEMBER');
      }
      const now = new Date().toISOString();
      const event = {
        id: randomId(),
        pairId,
        ownerId: uid,
        title: input.title,
        startsAt: input.startsAt,
        endsAt: normalizeEventEndsAt(input.startsAt, input.endsAt),
        note: input.note || '',
        level: normalizeEventLevel(input.level),
        createdAt: now,
        updatedAt: now,
      };
      db.events.push(event);
      writeDb(db);
      return { ...event };
    }

    async function updateEvent(eventId, input) {
      const db = readDb();
      const uid = getUserId();
      const event = db.events.find((candidate) => candidate.id === eventId);
      if (!event) throw makeError('EVENT_NOT_FOUND');
      if (event.ownerId !== uid) throw makeError('NOT_OWNER');
      const pair = db.pairs[event.pairId];
      if (!pair || !pair.memberIds.includes(uid)) throw makeError('NOT_A_MEMBER');
      event.title = input.title;
      event.startsAt = input.startsAt;
      event.endsAt = normalizeEventEndsAt(input.startsAt, input.endsAt);
      event.note = input.note || '';
      event.level = normalizeEventLevel(input.level ?? event.level);
      event.updatedAt = new Date().toISOString();
      writeDb(db);
      return { ...event };
    }

    async function deleteEvent(eventId) {
      const db = readDb();
      const uid = getUserId();
      const index = db.events.findIndex((event) => event.id === eventId);
      if (index < 0) throw makeError('EVENT_NOT_FOUND');
      const event = db.events[index];
      if (event.ownerId !== uid) throw makeError('NOT_OWNER');
      const pair = db.pairs[event.pairId];
      if (!pair || !pair.memberIds.includes(uid)) throw makeError('NOT_A_MEMBER');
      db.events.splice(index, 1);
      writeDb(db);
    }

    function resetLocal() {
      try {
        window.localStorage.removeItem(DEMO_DB_KEY);
        window.sessionStorage.removeItem(DEMO_UID_KEY);
        window.sessionStorage.removeItem(DEMO_PAIR_KEY);
      } catch {
        // Ignore.
      }
      currentUid = null;
    }

    return {
      mode: 'demo',
      init,
      getUserId,
      getMembership,
      createPair,
      joinPair,
      regenerateInvite,
      cancelPair,
      listEvents,
      createEvent,
      updateEvent,
      deleteEvent,
      resetLocal,
    };
  }

  // ---------------------------------------------------------------------------
  // Supabase backend
  // ---------------------------------------------------------------------------

  let supabaseScriptPromise = null;

  function loadSupabaseScript() {
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      return Promise.resolve(window.supabase);
    }
    if (!supabaseScriptPromise) {
      supabaseScriptPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = './vendor/supabase.js';
        script.async = true;
        script.onload = () => {
          if (window.supabase && typeof window.supabase.createClient === 'function') {
            resolve(window.supabase);
          } else {
            supabaseScriptPromise = null;
            reject(makeError('SDK_LOAD_FAILED'));
          }
        };
        script.onerror = () => {
          supabaseScriptPromise = null;
          reject(makeError('SDK_LOAD_FAILED'));
        };
        document.head.appendChild(script);
      });
    }
    return supabaseScriptPromise;
  }

  function mapCloudEvent(row) {
    return {
      id: row.id,
      ownerId: row.owner_id,
      title: row.title,
      startsAt: row.starts_at,
      endsAt: normalizeEventEndsAt(row.starts_at, row.ends_at),
      note: row.note || '',
      level: normalizeEventLevel(row.level),
      createdAt: row.created_at || null,
      updatedAt: row.updated_at || null,
    };
  }

  function createCloudBackend() {
    let client = null;
    let userId = null;
    let eventChannel = null;

    async function init() {
      if (!CONFIG_URL || !CONFIG_KEY) throw makeError('CLOUD_CONFIG_INVALID');
      const library = await loadSupabaseScript();
      try {
        client = library.createClient(CONFIG_URL, CONFIG_KEY, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: false,
          },
        });
      } catch {
        throw makeError('CLOUD_CONFIG_INVALID');
      }

      let session = null;
      try {
        const { data, error } = await client.auth.getSession();
        if (error) throw error;
        session = data.session;
        if (!session) {
          const result = await client.auth.signInAnonymously();
          if (result.error) throw result.error;
          session = result.data.session;
        }
      } catch (error) {
        const raw = `${error && error.code ? error.code : ''} ${error && error.message ? error.message : ''}`;
        if (/anonymous/i.test(raw)) throw makeError('ANON_DISABLED');
        throw error;
      }
      if (!session || !session.user || !session.user.id) throw makeError('NOT_AUTHENTICATED');
      userId = session.user.id;
    }

    function getUserId() {
      return userId;
    }

    async function getMembership() {
      const { data, error } = await client
        .from('pair_members')
        .select('pair_id, slot, pairs ( id, invite_code, invite_expires_at )')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const pair = Array.isArray(data.pairs) ? data.pairs[0] : data.pairs;
      if (!pair || !pair.id) return null;

      const { count, error: countError } = await client
        .from('pair_members')
        .select('user_id', { count: 'exact', head: true })
        .eq('pair_id', pair.id);
      if (countError) throw countError;

      return {
        pair: {
          id: pair.id,
          membersCount: count || 0,
          inviteCode: pair.invite_code || null,
          inviteExpiresAt: pair.invite_expires_at || null,
        },
      };
    }

    async function createPair() {
      const { data, error } = await client.rpc('create_pair');
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      if (!row) throw makeError('UNKNOWN');
      return {
        pair: {
          id: row.pair_id,
          membersCount: 1,
          inviteCode: row.invite_code,
          inviteExpiresAt: row.invite_expires_at,
        },
      };
    }

    async function joinPair(inputCode) {
      const code = normalizeCode(inputCode);
      const { error } = await client.rpc('join_pair', { p_code: code });
      if (error) throw error;
      const membership = await getMembership();
      if (!membership || !membership.pair) throw makeError('UNKNOWN');
      return membership.pair;
    }

    async function regenerateInvite() {
      const { data, error } = await client.rpc('regenerate_invite');
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      if (!row) throw makeError('UNKNOWN');
      return { code: row.invite_code, expiresAt: row.invite_expires_at };
    }

    async function cancelPair() {
      const { error } = await client.rpc('cancel_pair');
      if (error) throw error;
    }

    async function listEvents(pairId) {
      const { data, error } = await client
        .from('events')
        .select('id, owner_id, title, starts_at, ends_at, note, level, created_at, updated_at')
        .eq('pair_id', pairId)
        .order('starts_at', { ascending: true });
      if (error) throw error;
      return (data || []).map(mapCloudEvent);
    }

    async function createEvent(pairId, input) {
      const { data, error } = await client
        .from('events')
        .insert({
          pair_id: pairId,
          owner_id: userId,
          title: input.title,
          starts_at: input.startsAt,
          ends_at: normalizeEventEndsAt(input.startsAt, input.endsAt),
          note: input.note || '',
          level: normalizeEventLevel(input.level),
        })
        .select('id, owner_id, title, starts_at, ends_at, note, level, created_at, updated_at')
        .single();
      if (error) throw error;
      return mapCloudEvent(data);
    }

    async function updateEvent(eventId, input) {
      const { data, error } = await client
        .from('events')
        .update({
          title: input.title,
          starts_at: input.startsAt,
          ends_at: normalizeEventEndsAt(input.startsAt, input.endsAt),
          note: input.note || '',
          level: normalizeEventLevel(input.level),
        })
        .eq('id', eventId)
        .select('id, owner_id, title, starts_at, ends_at, note, level, created_at, updated_at')
        .single();
      if (error) throw error;
      return mapCloudEvent(data);
    }

    async function deleteEvent(eventId) {
      const { error } = await client.from('events').delete().eq('id', eventId);
      if (error) throw error;
    }

    function subscribeEvents(pairId, onChange) {
      unsubscribeEvents();
      if (!client) return;
      try {
        eventChannel = client
          .channel(`pair-events-${pairId}-${Math.random().toString(36).slice(2, 8)}`)
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'events', filter: `pair_id=eq.${pairId}` },
            () => onChange()
          )
          .subscribe((status) => {
            if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
              console.warn('[realtime]', status);
            }
          });
      } catch (error) {
        console.warn('Realtime subscription failed; falling back to polling.', error);
        eventChannel = null;
      }
    }

    function unsubscribeEvents() {
      if (eventChannel && client) {
        try {
          client.removeChannel(eventChannel);
        } catch {
          // Ignore cleanup failures.
        }
      }
      eventChannel = null;
    }

    return {
      mode: 'cloud',
      init,
      getUserId,
      getMembership,
      createPair,
      joinPair,
      regenerateInvite,
      cancelPair,
      listEvents,
      createEvent,
      updateEvent,
      deleteEvent,
      subscribeEvents,
      unsubscribeEvents,
    };
  }

  // ---------------------------------------------------------------------------
  // View rendering
  // ---------------------------------------------------------------------------

  function formatInviteCompact(iso) {
    const date = new Date(iso);
    return `${date.getMonth() + 1}/${date.getDate()} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }

  function connectionInfo() {
    if (!state.booted) return { label: '连接中', tone: 'waiting' };
    if (state.bootError) return { label: '连接失败', tone: 'danger' };
    if (state.screen === 'app') return { label: '已连接', tone: 'connected' };
    if (state.screen === 'invite') return { label: '等待加入', tone: 'waiting' };
    return { label: '未连接', tone: 'idle' };
  }

  function passcodeInfo() {
    if (!state.booted) return { label: '检查中', tone: 'idle' };
    if (state.bootError) return { label: '不可用', tone: 'danger' };
    if (state.screen === 'app') return { label: '已使用', tone: 'idle' };
    if (state.screen === 'invite') {
      if (!state.invite || !state.invite.code) return { label: '未生成', tone: 'danger' };
      if (isInviteExpired(state.invite)) return { label: '已过期', tone: 'danger' };
      if (state.invite.expiresAt) {
        return { label: `有效至 ${formatInviteCompact(state.invite.expiresAt)}`, tone: 'waiting' };
      }
      return { label: '有效', tone: 'waiting' };
    }
    return { label: '未生成', tone: 'idle' };
  }

  function renderStatusRow(label, info) {
    return `<div class="status-row"><span class="status-label">${label}</span><span class="status-value status-value--${info.tone}"><span class="status-dot"></span>${escapeHtml(info.label)}</span></div>`;
  }

  function renderStatusBox() {
    return `<div class="status-box" role="group" aria-label="连接与口令状态">${renderStatusRow('连接状态', connectionInfo())}${renderStatusRow('口令状态', passcodeInfo())}</div>`;
  }

  function renderBrand() {
    return `
      <div class="side-brand">
        <span class="brand-mark" aria-hidden="true">${BRAND_MARK}</span>
        <div class="brand-copy">
          <span class="brand-name">两个人的日程</span>
          <span class="brand-tagline">只属于两个人的共享日程。</span>
        </div>
      </div>`;
  }

  function renderSideFoot() {
    const isDemo = state.mode === 'demo';
    const modeText = isDemo
      ? '本地演示模式 · 数据只保存在这个浏览器'
      : '云端模式 · 两台设备会自动同步';
    const reset = isDemo
      ? '<button class="side-link" type="button" data-action="reset-demo">清空演示数据</button>'
      : '';
    return `
      <div class="side-foot">
        <p class="side-foot-copy"><span class="mode-dot${isDemo ? '' : ' mode-dot--cloud'}"></span><span>${modeText}</span></p>
        <div class="side-foot-actions">${reset}<a class="side-link" href="./README.md" target="_blank" rel="noreferrer">使用说明</a></div>
      </div>`;
  }

  function renderSideLoading() {
    return '<div class="side-loading"><span class="spinner spinner--small" aria-hidden="true"></span><span>正在进入日程本…</span></div>';
  }

  function renderSideError() {
    return `
      <div class="alert" role="alert">
        <strong>没能连接上</strong>
        <p>${escapeHtml(state.bootError)}</p>
        <button class="btn btn--secondary" type="button" data-action="retry-boot">再试一次</button>
      </div>`;
  }

  function renderSideLandingActions() {
    return `
      <section class="side-section" aria-labelledby="connect-section-title">
        <p class="side-section-label" id="connect-section-title">开始连接</p>
        <button class="btn btn--primary btn--block" type="button" data-action="create-pair">创建连接</button>
        <div class="side-or"><span>或者输入对方的口令</span></div>
        <form id="join-form" novalidate>
          <label class="sr-only" for="invite-input">输入对方的口令</label>
          <div class="join-row">
            <input class="code-input" id="invite-input" name="invite" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" placeholder="XXXX-XXXX" value="${escapeHtml(state.joinCode)}">
            <button class="btn btn--secondary" type="submit">加入</button>
          </div>
          <p class="form-error" id="join-error" role="alert"${state.joinError ? '' : ' hidden'}>${escapeHtml(state.joinError)}</p>
        </form>
        <p class="hint">口令一次性使用，24 小时内有效。</p>
      </section>`;
  }

  function renderSideInviteActions() {
    const invite = state.invite;
    const expired = isInviteExpired(invite);
    const code = invite && invite.code ? formatCode(invite.code) : '';
    const expiryText = !invite || !invite.code
      ? '还没有可用的口令，请重新生成。'
      : expired
        ? '这个口令已经失效，请重新生成。'
        : invite.expiresAt
          ? `一次性使用 · 有效期至 ${formatShortDateTime(invite.expiresAt)}`
          : '一次性使用';
    const newTabButton = state.mode === 'demo' && !expired
      ? `<div class="invite-actions"><button class="btn btn--secondary" type="button" data-action="open-simulated-tab" data-code="${escapeHtml(invite.code)}">${SVGS.external}打开新标签页，模拟对方加入</button></div>`
      : '';
    const regeneratePrimary = expired
      ? '<div class="invite-actions"><button class="btn btn--primary" type="button" data-action="regenerate-invite">重新生成口令</button></div>'
      : '';
    const regenerateText = expired
      ? ''
      : '<button class="text-btn" type="button" data-action="regenerate-invite">重新生成口令</button>';
    const waiting = expired
      ? ''
      : '<div class="waiting-row"><span class="pulse-dot"></span>等待对方加入…</div>';
    return `
      <section class="side-section invite-block">
        <div class="invite-card${expired ? ' is-expired' : ''}">
          <span class="invite-label">${expired ? '口令已失效' : '配对邀请码'}</span>
          <div class="invite-code-row">
            <code class="invite-code">${code || '——'}</code>
            <button class="copy-btn" type="button" data-action="copy-invite"${expired ? ' disabled' : ''}>${SVGS.copy}复制</button>
          </div>
          <div class="invite-meta">${expiryText}</div>
        </div>
        ${waiting}
        ${newTabButton}
        ${regeneratePrimary}
        <div class="invite-secondary">
          ${regenerateText}
          <button class="text-btn text-btn--danger" type="button" data-action="cancel-pair">取消这次连接</button>
        </div>
      </section>`;
  }

  function renderSideAppInfo() {
    return `
      <div class="side-note">
        <p class="side-note-title">两台设备已经接上</p>
        <p class="side-note-text">口令只使用一次，现在已经失效。</p>
        <p class="side-note-text">右上角可以在我的日程和 TA 的日程之间切换。</p>
      </div>`;
  }

  function renderSideTop() {
    let middle = '';
    if (!state.booted) middle = renderSideLoading();
    else if (state.bootError) middle = renderSideError();
    else if (state.screen === 'invite') middle = renderSideInviteActions();
    else if (state.screen === 'app') middle = renderSideAppInfo();
    else middle = renderSideLandingActions();
    return `${renderBrand()}${renderStatusBox()}${middle}${renderSideFoot()}`;
  }

  function updateDocumentTitle() {
    if (!state.booted) {
      document.title = '两个人的日程';
      return;
    }
    if (state.screen === 'app') {
      document.title = `${state.view === VIEW_PARTNER ? 'TA 的日程' : '我的日程'} · 两个人的日程`;
    } else if (state.screen === 'invite') {
      document.title = '等待加入 · 两个人的日程';
    } else {
      document.title = '两个人的日程';
    }
  }

  function renderCalendarTab(view, label) {
    const selected = state.calendarView === view;
    return `<button class="calendar-tab" type="button" role="tab" id="calendar-tab-${view}" aria-controls="calendar-content" aria-selected="${selected ? 'true' : 'false'}" data-action="calendar-view" data-calendar-view="${view}">${label}</button>`;
  }

  function renderCalendarTopbar() {
    const partner = state.view === VIEW_PARTNER;
    const personLabel = partner ? 'TA 的日程' : '我的日程';
    const switchLabel = partner ? '切换到我的日程' : '切换到 TA 的日程';
    const addLabel = `添加${EVENT_LEVEL_TEXT[state.calendarView] || EVENT_LEVEL_TEXT.day}日程`;
    return `
      <div class="calendar-controls">
        <div class="calendar-tabs" role="tablist" aria-label="日历视图">
          ${renderCalendarTab('day', '日')}
          ${renderCalendarTab('week', '周')}
          ${renderCalendarTab('month', '月')}
        </div>
        <button class="calendar-add" type="button" data-action="add-calendar-event" aria-label="${addLabel}" title="${addLabel}">${SVGS.plus}</button>
        <button class="calendar-settings" type="button" data-action="open-settings" aria-label="设置" title="设置" aria-haspopup="dialog">${SVGS.settings}</button>
      </div>
      <button class="person-switch" type="button" data-action="toggle-person" aria-label="${switchLabel}" title="${switchLabel}">
        <span class="person-switch-label">${personLabel}</span>
        <span class="person-switch-icon" aria-hidden="true">${SVGS.swap}</span>
      </button>`;
  }

  function renderDaySchedule() {
    const personLabel = state.view === VIEW_PARTNER ? 'TA 的日程' : '我的日程';
    return `
      <div class="day-schedule" aria-label="${personLabel}，日视图，从 0:00 到 24:00">
        ${Array.from({ length: 24 }, (_, hour) => `
          <div class="hour-row">
            <span class="hour-label">${hour}:00</span>
            <span class="hour-line" aria-hidden="true"></span>
          </div>`).join('')}
        <div class="hour-row hour-row--last">
          <span class="hour-label">24:00</span>
          <span class="hour-line" aria-hidden="true"></span>
        </div>
      </div>`;
  }

  function renderWeekSchedule() {
    const personLabel = state.view === VIEW_PARTNER ? 'TA 的日程' : '我的日程';
    const hours = Array.from({ length: 24 }, (_, hour) => hour);
    return `
      <div class="week-scroll">
        <div class="week-schedule" aria-label="${personLabel}，周视图，从周一到周日，0:00 到 24:00">
          <div class="week-head">
            <span class="week-time-spacer" aria-hidden="true"></span>
            ${WEEK_ORDER.map((day) => `<span class="week-day">${day}</span>`).join('')}
          </div>
          ${hours.map((hour) => `
            <div class="week-hour-row">
              <span class="hour-label">${hour}:00</span>
              ${WEEK_ORDER.map((day, index) => `<span class="week-day-cell" aria-hidden="true" data-day="${index}"></span>`).join('')}
            </div>`).join('')}
          <div class="week-hour-row week-hour-row--last">
            <span class="hour-label">24:00</span>
            ${WEEK_ORDER.map((day, index) => `<span class="week-day-cell" aria-hidden="true" data-day="${index}"></span>`).join('')}
          </div>
        </div>
      </div>`;
  }

  function renderMonthCalendarTable(year, monthIndex) {
    const firstWeekday = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const cells = Array.from({ length: 42 }, (_, index) => {
      const day = index - firstWeekday + 1;
      if (day < 1 || day > daysInMonth) {
        return '<span class="month-day month-day--empty" aria-hidden="true"></span>';
      }
      const month = String(monthIndex + 1).padStart(2, '0');
      const dateText = String(day).padStart(2, '0');
      const weekday = WEEK_ORDER[index % 7];
      return `<span class="month-day" data-date="${year}-${month}-${dateText}" aria-label="${year}年${monthIndex + 1}月${day}日 ${weekday}"><span class="month-day-number">${day}</span></span>`;
    }).join('');
    return `
      <div class="month-weekdays" aria-hidden="true">
        ${WEEK_ORDER.map((weekday) => `<span class="month-weekday">${weekday.slice(1)}</span>`).join('')}
      </div>
      <div class="month-days">
        ${cells}
      </div>`;
  }

  function renderMonthBlock(year, monthIndex) {
    return `
      <section class="month-block" aria-label="${year}年${monthIndex + 1}月">
        <h3 class="month-title">${monthIndex + 1}月</h3>
        ${renderMonthCalendarTable(year, monthIndex)}
        <div class="month-foot">
          <button class="month-add" type="button" data-action="open-month" data-month="${monthIndex}" data-year="${year}" aria-label="放大查看${year}年${monthIndex + 1}月" title="放大查看${monthIndex + 1}月">${SVGS.plus}</button>
        </div>
      </section>`;
  }

  function renderMonthDetail(year, monthIndex) {
    const personLabel = state.view === VIEW_PARTNER ? 'TA 的日程' : '我的日程';
    return `
      <div class="month-detail" aria-label="${personLabel}，月视图，${year}年${monthIndex + 1}月">
        <div class="month-detail-head">
          <button class="month-back" type="button" data-action="close-month">${SVGS.back}<span>返回全年</span></button>
          <h2 class="month-detail-title">${year}年${monthIndex + 1}月</h2>
        </div>
        <div class="month-detail-calendar">
          ${renderMonthCalendarTable(year, monthIndex)}
        </div>
      </div>`;
  }

  function renderMonthSchedule() {
    const personLabel = state.view === VIEW_PARTNER ? 'TA 的日程' : '我的日程';
    const year = new Date().getFullYear();
    return `
      <div class="months-view" aria-label="${personLabel}，月视图，${year}年">
        <h2 class="months-year">${year}年</h2>
        <div class="months-grid">
          ${Array.from({ length: 12 }, (_, monthIndex) => renderMonthBlock(year, monthIndex)).join('')}
        </div>
      </div>`;
  }

  function renderCalendarContent() {
    if (state.calendarView === 'day') return renderDaySchedule();
    if (state.calendarView === 'week') return renderWeekSchedule();
    if (state.calendarView === 'month') {
      if (state.monthDetail) return renderMonthDetail(state.monthDetail.year, state.monthDetail.month);
      return renderMonthSchedule();
    }
    return '';
  }

  function render() {
    updateDocumentTitle();
    els.mainPanel.classList.toggle('is-partner', state.view === VIEW_PARTNER);
    els.sideTop.innerHTML = renderSideTop();
    els.calendarTopbar.innerHTML = renderCalendarTopbar();
    els.calendarContent.innerHTML = renderCalendarContent();
    els.calendarContent.setAttribute('aria-labelledby', `calendar-tab-${state.calendarView}`);
    if (state.screen === 'invite') syncInviteExpiryTimer();
  }

  function showToast(message, tone = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast${tone === 'error' ? ' is-error' : ''}`;
    toast.textContent = message;
    els.toastRoot.appendChild(toast);
    while (els.toastRoot.children.length > 3) {
      els.toastRoot.firstElementChild.remove();
    }
    window.setTimeout(() => {
      toast.style.transition = 'opacity 0.18s ease, transform 0.18s ease';
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(6px)';
      window.setTimeout(() => toast.remove(), 220);
    }, 2600);
  }

  // ---------------------------------------------------------------------------
  // Sync timers
  // ---------------------------------------------------------------------------

  function stopInvitePoll() {
    if (appSync.invitePollId) {
      window.clearInterval(appSync.invitePollId);
      appSync.invitePollId = null;
    }
  }

  function stopInviteExpiryTimer() {
    if (appSync.inviteExpiryTimer) {
      window.clearTimeout(appSync.inviteExpiryTimer);
      appSync.inviteExpiryTimer = null;
    }
  }

  function stopEventSync() {
    if (appSync.eventPollId) {
      window.clearInterval(appSync.eventPollId);
      appSync.eventPollId = null;
    }
    if (appSync.eventRefreshTimer) {
      window.clearTimeout(appSync.eventRefreshTimer);
      appSync.eventRefreshTimer = null;
    }
    if (state.backend && typeof state.backend.unsubscribeEvents === 'function') {
      state.backend.unsubscribeEvents();
    }
  }

  function stopAllSync() {
    stopInvitePoll();
    stopInviteExpiryTimer();
    stopEventSync();
  }

  function syncInviteExpiryTimer() {
    stopInviteExpiryTimer();
    if (state.screen !== 'invite' || !state.invite || !state.invite.expiresAt) return;
    const timeout = new Date(state.invite.expiresAt).getTime() - Date.now();
    if (timeout <= 0) return;
    appSync.inviteExpiryTimer = window.setTimeout(() => {
      appSync.inviteExpiryTimer = null;
      if (state.screen === 'invite') render();
    }, Math.min(timeout + 250, 2147483000));
  }

  function startInvitePoll() {
    if (state.mode !== 'cloud') return;
    stopInvitePoll();
    appSync.invitePollId = window.setInterval(() => {
      if (state.screen === 'invite' && document.visibilityState === 'visible') {
        checkInviteState();
      }
    }, 3000);
  }

  function startCloudEventSync(pairId) {
    if (state.mode !== 'cloud') return;
    stopEventSync();
    if (state.backend && typeof state.backend.subscribeEvents === 'function') {
      state.backend.subscribeEvents(pairId, scheduleEventRefresh);
    }
    appSync.eventPollId = window.setInterval(() => {
      if (state.screen === 'app' && document.visibilityState === 'visible') {
        refreshEvents({ render: true, silent: true });
      }
    }, 30000);
  }

  function scheduleEventRefresh() {
    if (appSync.eventRefreshTimer) return;
    appSync.eventRefreshTimer = window.setTimeout(() => {
      appSync.eventRefreshTimer = null;
      refreshEvents({ render: true, silent: true });
    }, 200);
  }

  async function refreshEvents({ render: shouldRender = true, silent = false } = {}) {
    if (state.screen !== 'app' || !state.pair || !state.backend) return false;
    const pairId = state.pair.id;
    try {
      const events = await state.backend.listEvents(pairId);
      if (state.screen !== 'app' || !state.pair || state.pair.id !== pairId) return false;
      if (eventSignature(events) === eventSignature(state.events)) return true;
      state.events = events;
      if (shouldRender) render();
      return true;
    } catch (error) {
      console.error(error);
      if (!silent) showToast(friendlyError(error), 'error');
      return false;
    }
  }

  async function checkInviteState() {
    if (state.screen !== 'invite' || !state.backend) return;
    try {
      const info = await state.backend.getMembership();
      if (!info) {
        showLanding();
        return;
      }
      if (info.pair.membersCount >= 2) {
        await openApp(info.pair);
        return;
      }
      const nextInvite = info.pair.inviteCode
        ? { code: info.pair.inviteCode, expiresAt: info.pair.inviteExpiresAt || null }
        : null;
      const changed = (state.invite && state.invite.code) !== (nextInvite && nextInvite.code)
        || (state.invite && state.invite.expiresAt) !== (nextInvite && nextInvite.expiresAt);
      if (changed) {
        state.pair = info.pair;
        state.invite = nextInvite;
        render();
      }
    } catch (error) {
      console.error(error);
    }
  }

  async function handleDemoExternalChange() {
    if (state.mode !== 'demo' || !state.booted || state.screen === 'landing') return;
    try {
      const info = await state.backend.getMembership();
      if (!info) {
        showLanding();
        return;
      }
      if (info.pair.membersCount >= 2) {
        if (state.screen !== 'app' || !state.pair || state.pair.id !== info.pair.id) {
          await openApp(info.pair);
        } else {
          state.pair = info.pair;
          await refreshEvents({ render: true, silent: true });
        }
        return;
      }
      if (state.screen === 'app') {
        showInvite(info.pair);
        return;
      }
      if (state.screen === 'invite') {
        const nextInvite = info.pair.inviteCode
          ? { code: info.pair.inviteCode, expiresAt: info.pair.inviteExpiresAt || null }
          : null;
        const changed = (state.invite && state.invite.code) !== (nextInvite && nextInvite.code)
          || (state.invite && state.invite.expiresAt) !== (nextInvite && nextInvite.expiresAt);
        state.pair = info.pair;
        state.invite = nextInvite;
        if (changed) render();
      }
    } catch (error) {
      console.error(error);
    }
  }

  async function refreshOnReturn() {
    if (!state.booted || !state.backend) return;
    const now = Date.now();
    if (now - lastFocusRefresh < 800) return;
    lastFocusRefresh = now;
    if (state.screen === 'app') {
      refreshEvents({ render: true, silent: true });
    } else if (state.screen === 'invite') {
      checkInviteState();
    }
  }

  // ---------------------------------------------------------------------------
  // Navigation / state transitions
  // ---------------------------------------------------------------------------

  function scrollToTop() {
    try {
      window.scrollTo(0, 0);
      if (els.sideTop) els.sideTop.scrollTop = 0;
      if (els.calendarContent) els.calendarContent.scrollTop = 0;
    } catch {
      // Ignore.
    }
  }

  function showLanding() {
    closeEventModal({ force: true });
    closeSettingsModal();
    stopAllSync();
    state.screen = 'landing';
    state.pair = null;
    state.invite = null;
    state.events = [];
    state.joinError = '';
    render();
    scrollToTop();
  }

  function showInvite(pair) {
    closeEventModal({ force: true });
    closeSettingsModal();
    stopAllSync();
    state.screen = 'invite';
    state.pair = pair;
    state.invite = pair.inviteCode
      ? { code: pair.inviteCode, expiresAt: pair.inviteExpiresAt || null }
      : null;
    state.events = [];
    if (state.mode === 'cloud') startInvitePoll();
    render();
    scrollToTop();
  }

  async function openApp(pair) {
    closeEventModal({ force: true });
    closeSettingsModal();
    stopAllSync();
    state.screen = 'app';
    state.pair = pair;
    state.invite = null;
    state.events = [];
    state.view = VIEW_MINE;
    clearJoinQuery();

    try {
      state.events = await state.backend.listEvents(pair.id);
    } catch (error) {
      console.error(error);
      showToast(friendlyError(error), 'error');
    }

    if (state.screen !== 'app' || !state.pair || state.pair.id !== pair.id) return;
    startCloudEventSync(pair.id);
    render();
    scrollToTop();
  }

  async function routeFromMembership() {
    try {
      const info = await state.backend.getMembership();
      if (!info) {
        showLanding();
        return;
      }
      if (info.pair.membersCount >= 2) await openApp(info.pair);
      else showInvite(info.pair);
    } catch (error) {
      console.error(error);
      showToast(friendlyError(error), 'error');
    }
  }

  async function boot() {
    applyStoredAppearance();
    stopAllSync();
    state.booted = false;
    state.bootError = '';
    state.screen = 'landing';
    state.pair = null;
    state.invite = null;
    state.events = [];
    state.view = VIEW_MINE;
    state.joinError = '';
    state.busy = null;
    state.mode = USE_CLOUD ? 'cloud' : 'demo';
    state.backend = USE_CLOUD ? createCloudBackend() : createDemoBackend();
    render();

    try {
      await state.backend.init();
      state.userId = state.backend.getUserId();
      const info = await state.backend.getMembership();
      state.booted = true;
      if (!info) {
        showLanding();
        return;
      }
      if (info.pair.membersCount >= 2) {
        await openApp(info.pair);
        return;
      }
      showInvite(info.pair);
    } catch (error) {
      console.error(error);
      state.booted = true;
      state.bootError = friendlyError(error);
      state.screen = 'landing';
      render();
    }
  }

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  async function createPair() {
    if (state.busy) return;
    state.busy = 'create';
    const button = document.querySelector('[data-action="create-pair"]');
    if (button) {
      button.disabled = true;
      button.textContent = '正在创建…';
    }
    try {
      const result = await state.backend.createPair();
      state.busy = null;
      showInvite(result.pair);
      showToast('连接已创建，把口令发给对方吧');
    } catch (error) {
      console.error(error);
      state.busy = null;
      const raw = `${error && error.code ? error.code : ''} ${error && error.message ? error.message : ''}`;
      if (raw.includes('ALREADY_PAIRED')) {
        await routeFromMembership();
        return;
      }
      if (button && button.isConnected) {
        button.disabled = false;
        button.textContent = '创建连接';
      }
      showToast(friendlyError(error), 'error');
    }
  }

  async function handleJoinSubmit(form) {
    if (state.busy) return;
    const input = form.elements.invite;
    const code = normalizeCode(input.value);
    if (code.length !== INVITE_LENGTH) {
      setJoinError('口令是 8 位字母和数字，请检查一下。');
      input.focus();
      return;
    }
    setJoinError('');
    state.busy = 'join';
    const button = form.querySelector('button[type="submit"]');
    if (button) {
      button.disabled = true;
      button.textContent = '加入中…';
    }
    try {
      const pair = await state.backend.joinPair(code);
      state.busy = null;
      state.joinCode = '';
      state.joinError = '';
      await openApp(pair);
      showToast('连接成功，欢迎进来');
    } catch (error) {
      console.error(error);
      state.busy = null;
      const raw = `${error && error.code ? error.code : ''} ${error && error.message ? error.message : ''}`;
      if (raw.includes('ALREADY_PAIRED')) {
        await routeFromMembership();
        return;
      }
      if (button && button.isConnected) {
        button.disabled = false;
        button.textContent = '加入';
      }
      setJoinError(friendlyError(error));
      if (input.isConnected) input.focus();
    }
  }

  function setJoinError(message) {
    state.joinError = message || '';
    const errorElement = document.getElementById('join-error');
    if (errorElement) {
      errorElement.textContent = state.joinError;
      errorElement.hidden = !state.joinError;
    }
  }

  async function copyInvite() {
    if (!state.invite || !state.invite.code || currentInviteExpired()) {
      showToast('口令已过期，请重新生成', 'error');
      return;
    }
    const copied = await copyText(formatCode(state.invite.code));
    showToast(copied ? '口令已复制' : '复制失败，请手动长按复制', copied ? 'info' : 'error');
  }

  async function regenerateInvite() {
    if (state.busy) return;
    state.busy = 'regenerate';
    const button = document.querySelector('[data-action="regenerate-invite"]');
    let oldText = '';
    if (button) {
      oldText = button.textContent;
      button.disabled = true;
      button.textContent = '正在生成…';
    }
    try {
      const invite = await state.backend.regenerateInvite();
      state.busy = null;
      if (state.pair) {
        state.pair = {
          ...state.pair,
          inviteCode: invite.code,
          inviteExpiresAt: invite.expiresAt,
        };
      }
      state.invite = { code: invite.code, expiresAt: invite.expiresAt };
      render();
      showToast('新的口令已生成');
    } catch (error) {
      console.error(error);
      state.busy = null;
      const raw = `${error && error.code ? error.code : ''} ${error && error.message ? error.message : ''}`;
      if (raw.includes('PAIR_FULL')) {
        await routeFromMembership();
        return;
      }
      if (button && button.isConnected) {
        button.disabled = false;
        button.textContent = oldText;
      }
      showToast(friendlyError(error), 'error');
    }
  }

  async function cancelPair() {
    if (state.busy) return;
    if (!window.confirm('取消这次连接？这个口令会立即失效。')) return;
    state.busy = 'cancel';
    try {
      await state.backend.cancelPair();
      state.busy = null;
      state.joinCode = '';
      clearJoinQuery();
      showLanding();
      showToast('已取消这次连接');
      scrollToTop();
    } catch (error) {
      console.error(error);
      state.busy = null;
      const raw = `${error && error.code ? error.code : ''} ${error && error.message ? error.message : ''}`;
      if (raw.includes('PAIR_ACTIVE')) {
        showToast('对方已经加入了，不能取消', 'error');
        await routeFromMembership();
        return;
      }
      showToast(friendlyError(error), 'error');
    }
  }

  async function openSimulatedTab(code) {
    if (state.mode !== 'demo' || !code) return;
    const url = buildJoinUrl(code);
    window.open(url, '_blank', 'noopener');
    const copied = await copyText(formatCode(code));
    showToast(copied ? '口令已复制，新标签页已打开' : '新标签页已打开，请手动复制口令');
  }

  function openCalendarAdd() {
    if (state.screen !== 'app' || !state.pair) {
      showToast('先连接两个人，再添加日程', 'error');
      return;
    }
    if (state.view !== VIEW_MINE) {
      showToast('先切回“我的日程”，再添加日程', 'error');
      return;
    }
    openEventModal(null, { level: state.calendarView });
  }

  function openMonthDetail(monthIndex, year) {
    if (!Number.isInteger(monthIndex) || monthIndex < 0 || monthIndex > 11) return;
    const safeYear = Number.isInteger(year) ? year : new Date().getFullYear();
    monthOverviewScrollTop = els.calendarContent ? els.calendarContent.scrollTop : 0;
    state.monthDetail = { year: safeYear, month: monthIndex };
    state.calendarView = 'month';
    render();
    if (els.calendarContent) els.calendarContent.scrollTop = 0;
    const back = els.calendarContent ? els.calendarContent.querySelector('.month-back') : null;
    if (back) back.focus();
  }

  function closeMonthDetail() {
    if (!state.monthDetail) return;
    const { year, month } = state.monthDetail;
    state.monthDetail = null;
    render();
    if (!els.calendarContent) return;
    const max = Math.max(0, els.calendarContent.scrollHeight - els.calendarContent.clientHeight);
    const plus = els.calendarContent.querySelector(`.month-add[data-month="${month}"][data-year="${year}"]`);
    if (plus) plus.focus();
    els.calendarContent.scrollTop = Math.min(monthOverviewScrollTop, max);
  }

  function setCalendarView(view) {
    if (view !== 'day' && view !== 'week' && view !== 'month') return;
    if (state.calendarView === view) {
      if (view === 'month' && state.monthDetail) closeMonthDetail();
      return;
    }
    state.monthDetail = null;
    state.calendarView = view;
    render();
    if (els.calendarContent) els.calendarContent.scrollTop = 0;
  }

  function togglePersonView() {
    state.view = state.view === VIEW_MINE ? VIEW_PARTNER : VIEW_MINE;
    const scrollTop = els.calendarContent ? els.calendarContent.scrollTop : 0;
    render();
    if (els.calendarContent) els.calendarContent.scrollTop = scrollTop;
  }

  async function manualRefresh() {
    const ok = await refreshEvents({ render: true, silent: false });
    if (ok) showToast('已更新到最新');
  }

  function resetDemo() {
    if (state.mode !== 'demo') return;
    if (!window.confirm('清空本地演示数据？这个浏览器里保存的配对和日程都会被删除。')) return;
    try {
      if (state.backend && typeof state.backend.resetLocal === 'function') state.backend.resetLocal();
    } catch (error) {
      console.error(error);
    }
    try {
      const url = new URL(window.location.href);
      url.search = '';
      url.hash = '';
      window.history.replaceState(null, '', url.pathname);
    } catch {
      // Ignore.
    }
    window.location.reload();
  }

  function upsertLocalEvent(event) {
    const index = state.events.findIndex((candidate) => candidate.id === event.id);
    if (index >= 0) state.events[index] = event;
    else state.events.push(event);
  }

  // ---------------------------------------------------------------------------
  // Event modal
  // ---------------------------------------------------------------------------

  function openEventModal(event = null, options = {}) {
    if (modalContext || settingsContext) return;
    if (state.screen !== 'app' || !state.pair) return;
    const isEdit = Boolean(event);
    if (isEdit && (state.view !== VIEW_MINE || event.ownerId !== state.userId)) {
      showToast('只能编辑自己写下的日程', 'error');
      return;
    }

    const previousFocus = document.activeElement;
    const now = new Date();
    let start;
    let end;
    if (event) {
      start = new Date(event.startsAt);
      end = new Date(normalizeEventEndsAt(event.startsAt, event.endsAt));
    } else {
      start = new Date(now);
      start.setMinutes(0, 0, 0);
      start.setHours(start.getHours() + 1);
      end = new Date(start.getTime() + EVENT_DEFAULT_DURATION_MS);
    }
    const title = event ? event.title : '';
    const note = event ? event.note : '';
    const dateValue = localDateInputValue(start);
    const startTimeValue = localTimeInputValue(start);
    const endTimeValue = localTimeInputValue(end);
    const level = normalizeEventLevel(event ? event.level : options.level);
    const levelText = EVENT_LEVEL_TEXT[level];
    const modalTitle = `${isEdit ? '编辑' : '添加'}${levelText}日程`;

    modalContext = {
      eventId: event ? event.id : null,
      isEdit,
      level,
      previousFocus,
      saving: false,
      deleteArmed: false,
      deleteTimer: null,
    };

    els.modalRoot.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal"></div>
      <section class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="event-modal-title">
        <div class="modal-grab" aria-hidden="true"></div>
        <div class="modal-head">
          <h2 id="event-modal-title">${modalTitle}</h2>
          <button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">${SVGS.close}</button>
        </div>
        <form class="event-form" id="event-form" novalidate>
          <input type="hidden" name="level" value="${level}">
          <div class="field">
            <label for="event-title">标题</label>
            <input id="event-title" name="title" type="text" maxlength="80" autocomplete="off" placeholder="例如：一起去看电影" value="${escapeHtml(title)}">
          </div>
          <div class="field">
            <label for="event-date">日期</label>
            <input id="event-date" name="date" type="date" value="${dateValue}">
          </div>
          <div class="event-time-block">
            <div class="field-row">
              <div class="field">
                <label for="event-start-time">开始时间</label>
                <input id="event-start-time" name="startTime" type="time" value="${startTimeValue}">
              </div>
              <div class="field">
                <label for="event-end-time">结束时间</label>
                <input id="event-end-time" name="endTime" type="time" value="${endTimeValue}" aria-describedby="event-time-hint">
              </div>
            </div>
            <p class="field-hint" id="event-time-hint">结束时间早于开始时间时，会算到次日。</p>
          </div>
          <div class="field">
            <label for="event-note">备注 <span class="field-optional">可选</span></label>
            <textarea id="event-note" name="note" maxlength="300" rows="3" placeholder="地点、要带的东西……">${escapeHtml(note)}</textarea>
          </div>
          <p class="modal-error" id="event-form-error" role="alert"></p>
          <div class="modal-actions">
            ${isEdit ? '<button class="delete-btn" type="button" data-action="delete-event">删除</button>' : ''}
            <span class="spacer"></span>
            <button class="btn btn--secondary" type="button" data-action="close-modal">取消</button>
            <button class="btn btn--primary" type="submit">保存</button>
          </div>
        </form>
      </section>`;

    document.body.classList.add('modal-open');
    els.dashboard.setAttribute('inert', '');
    window.requestAnimationFrame(() => {
      const input = document.getElementById('event-title');
      if (input) input.focus({ preventScroll: true });
    });
  }

  function closeEventModal({ force = false } = {}) {
    if (!modalContext) return;
    if (modalContext.saving && !force) return;
    if (modalContext.deleteTimer) window.clearTimeout(modalContext.deleteTimer);
    const previousFocus = modalContext.previousFocus;
    modalContext = null;
    els.modalRoot.innerHTML = '';
    document.body.classList.remove('modal-open');
    els.dashboard.removeAttribute('inert');
    if (previousFocus && typeof previousFocus.focus === 'function' && previousFocus.isConnected) {
      previousFocus.focus({ preventScroll: true });
    }
  }

  async function handleEventSubmit(form) {
    if (!modalContext || modalContext.saving) return;
    const errorElement = document.getElementById('event-form-error');
    const titleInput = form.elements.title;
    const dateInput = form.elements.date;
    const startTimeInput = form.elements.startTime;
    const endTimeInput = form.elements.endTime;
    const noteInput = form.elements.note;
    const title = titleInput.value.trim();
    const date = dateInput.value;
    const startTime = startTimeInput.value;
    const endTime = endTimeInput.value;
    const note = noteInput.value.trim();

    if (!title) {
      errorElement.textContent = '给这件日程起个标题吧。';
      titleInput.focus();
      return;
    }
    if (!date || !startTime || !endTime) {
      errorElement.textContent = '请选择日期、开始时间和结束时间。';
      if (!date) dateInput.focus();
      else if (!startTime) startTimeInput.focus();
      else endTimeInput.focus();
      return;
    }
    if (startTime === endTime) {
      errorElement.textContent = '结束时间不能和开始时间相同。';
      endTimeInput.focus();
      return;
    }
    const startsAt = combineLocalDateTime(date, startTime);
    const endsAt = combineLocalDateTime(date, endTime, endTime < startTime ? 1 : 0);
    if (!startsAt || !endsAt || new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
      errorElement.textContent = '日期或时间格式不正确。';
      return;
    }

    errorElement.textContent = '';
    modalContext.saving = true;
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = '保存中…';
    }
    const wasEdit = modalContext.isEdit;
    const eventId = modalContext.eventId;

    try {
      const payload = { title, startsAt, endsAt, note, level: modalContext.level };
      const saved = wasEdit
        ? await state.backend.updateEvent(eventId, payload)
        : await state.backend.createEvent(state.pair.id, payload);
      upsertLocalEvent(saved);
      closeEventModal({ force: true });
      render();
      showToast(wasEdit ? '日程已更新' : '日程已添加');
    } catch (error) {
      console.error(error);
      if (modalContext) modalContext.saving = false;
      if (submitButton && submitButton.isConnected) {
        submitButton.disabled = false;
        submitButton.textContent = '保存';
      }
      if (errorElement) errorElement.textContent = friendlyError(error);
    }
  }

  async function handleDeleteEvent(button) {
    if (!modalContext || modalContext.saving || !modalContext.eventId) return;
    const errorElement = document.getElementById('event-form-error');

    if (!modalContext.deleteArmed) {
      modalContext.deleteArmed = true;
      button.classList.add('is-confirming');
      button.textContent = '再点一次确认删除';
      modalContext.deleteTimer = window.setTimeout(() => {
        if (!modalContext || !modalContext.deleteArmed) return;
        modalContext.deleteArmed = false;
        const currentButton = els.modalRoot.querySelector('[data-action="delete-event"]');
        if (currentButton) {
          currentButton.classList.remove('is-confirming');
          currentButton.textContent = '删除';
        }
      }, 3000);
      return;
    }

    if (modalContext.deleteTimer) window.clearTimeout(modalContext.deleteTimer);
    modalContext.deleteArmed = false;
    modalContext.saving = true;
    const eventId = modalContext.eventId;
    button.classList.remove('is-confirming');
    button.disabled = true;
    button.textContent = '删除中…';

    try {
      await state.backend.deleteEvent(eventId);
      state.events = state.events.filter((event) => event.id !== eventId);
      closeEventModal({ force: true });
      render();
      showToast('日程已删除');
    } catch (error) {
      console.error(error);
      if (modalContext) modalContext.saving = false;
      if (button && button.isConnected) {
        button.disabled = false;
        button.textContent = '删除';
      }
      if (errorElement) errorElement.textContent = friendlyError(error);
    }
  }

  // ---------------------------------------------------------------------------
  // Settings modal
  // ---------------------------------------------------------------------------

  function renderThemePresets(color) {
    return THEME_PRESETS.map((preset) => {
      const active = preset.color === color;
      return `<button class="theme-swatch${active ? ' is-active' : ''}" type="button" data-action="theme-preset" data-theme-color="${preset.color}" style="--swatch:${preset.color}" aria-label="使用${preset.name} ${preset.color}" aria-pressed="${active ? 'true' : 'false'}" title="${preset.name} ${preset.color}"></button>`;
    }).join('');
  }

  function renderSettingsModal() {
    if (!settingsContext) return '';
    const color = settingsContext.currentColor;
    const dark = settingsContext.currentDarkMode;
    return `
      <div class="modal-backdrop" data-action="close-settings"></div>
      <section class="modal-sheet settings-sheet" role="dialog" aria-modal="true" aria-labelledby="settings-modal-title">
        <div class="modal-grab" aria-hidden="true"></div>
        <div class="modal-head">
          <h2 id="settings-modal-title">设置</h2>
          <button class="modal-close" type="button" data-action="close-settings" aria-label="关闭设置">${SVGS.close}</button>
        </div>
        <div class="settings-layout">
          <nav class="settings-nav" aria-label="设置选项">
            <div class="settings-nav-caption">设置选项</div>
            <div class="settings-nav-item is-active" aria-current="page">
              <span class="settings-nav-index">1</span>
              <span class="settings-nav-label">主题与外观</span>
            </div>
          </nav>
          <section class="settings-panel" aria-labelledby="appearance-setting-title">
            <p class="settings-eyebrow">选项 1</p>
            <h3 class="settings-title" id="appearance-setting-title">主题与外观</h3>
            <p class="settings-description">调整界面主色和明暗模式。默认是绿色、浅色界面；查看 TA 的日程时仍使用珊瑚色作区分。</p>
            <div class="settings-group">
              <h4 class="settings-group-title">主题色</h4>
              <div class="settings-fields">
                <div class="settings-field">
                  <label class="settings-label" for="theme-color-input">调色盘</label>
                  <div class="theme-picker-row">
                    <input class="theme-color-input" id="theme-color-input" name="theme-color" type="color" value="${color.toLowerCase()}" autocomplete="off">
                    <div class="theme-picker-meta">
                      <strong id="theme-color-code">${color}</strong>
                      <span>点击色块打开颜色选择器</span>
                    </div>
                  </div>
                </div>
                <div class="settings-field">
                  <label class="settings-label" for="theme-hex-input">16 进制颜色码</label>
                  <input class="settings-input" id="theme-hex-input" name="theme-hex" type="text" value="${color}" maxlength="7" placeholder="#2F6B55" autocomplete="off" autocapitalize="characters" spellcheck="false">
                  <span class="settings-hint">例如 #2F6B55，也可以省略 #</span>
                </div>
              </div>
              <p class="settings-error" id="theme-error" role="alert" aria-live="polite"></p>
              <div class="settings-presets">
                <div class="settings-label">常用颜色</div>
                <div class="theme-swatches">
                  ${renderThemePresets(color)}
                </div>
              </div>
            </div>
            <div class="settings-divider" aria-hidden="true"></div>
            <div class="settings-group">
              <div class="settings-mode-row">
                <div class="settings-mode-copy">
                  <h4 class="settings-group-title">暗黑模式</h4>
                  <p class="settings-hint" id="dark-mode-hint">关闭时使用浅色界面；开启后使用深色背景和浅色文字。</p>
                </div>
                <div class="mode-control">
                  <span class="mode-state" id="dark-mode-state">${dark ? '已开启' : '已关闭'}</span>
                  <button class="mode-switch" type="button" role="switch" aria-checked="${dark ? 'true' : 'false'}" aria-label="暗黑模式" aria-describedby="dark-mode-hint" data-action="toggle-dark-mode"><span class="mode-switch-thumb" aria-hidden="true"></span></button>
                </div>
              </div>
            </div>
            <p class="settings-note">修改主题色或暗黑模式会实时预览；点击“保存”后，这些外观设置会在下次打开页面时继续生效。</p>
            <div class="settings-actions">
              <button class="settings-reset" type="button" data-action="theme-reset">恢复默认外观</button>
              <span class="spacer"></span>
              <button class="btn btn--secondary" type="button" data-action="close-settings">取消</button>
              <button class="btn btn--primary" type="button" data-action="theme-save">保存</button>
            </div>
          </section>
        </div>
      </section>`;
  }

  function openSettingsModal() {
    if (modalContext || settingsContext) return;
    const color = readStoredThemeColor();
    const dark = isDarkModeEnabled();
    const previousFocus = document.activeElement;
    settingsContext = {
      previousFocus,
      initialColor: color,
      currentColor: color,
      initialDarkMode: dark,
      currentDarkMode: dark,
    };
    els.modalRoot.innerHTML = renderSettingsModal();
    document.body.classList.add('modal-open');
    els.dashboard.setAttribute('inert', '');
    const colorInput = document.getElementById('theme-color-input');
    if (colorInput) colorInput.focus({ preventScroll: true });
  }

  function closeSettingsModal({ revert = true } = {}) {
    if (!settingsContext) return;
    const context = settingsContext;
    if (revert) {
      setDarkModeAttribute(context.initialDarkMode);
      applyThemeColor(context.initialColor);
    }
    settingsContext = null;
    els.modalRoot.innerHTML = '';
    document.body.classList.remove('modal-open');
    els.dashboard.removeAttribute('inert');
    if (context.previousFocus && typeof context.previousFocus.focus === 'function' && context.previousFocus.isConnected) {
      context.previousFocus.focus({ preventScroll: true });
    }
  }

  function setThemeInputError(message) {
    const errorElement = document.getElementById('theme-error');
    if (errorElement) errorElement.textContent = message;
    const hexInput = document.getElementById('theme-hex-input');
    if (hexInput) {
      if (message) hexInput.setAttribute('aria-invalid', 'true');
      else hexInput.removeAttribute('aria-invalid');
    }
  }

  function syncThemeControls(color, { syncHex = true } = {}) {
    const colorInput = document.getElementById('theme-color-input');
    if (colorInput) colorInput.value = color.toLowerCase();
    if (syncHex) {
      const hexInput = document.getElementById('theme-hex-input');
      if (hexInput) hexInput.value = color;
    }
    const colorCode = document.getElementById('theme-color-code');
    if (colorCode) colorCode.textContent = color;
    document.querySelectorAll('.theme-swatch').forEach((swatch) => {
      const active = normalizeHexColor(swatch.dataset.themeColor) === color;
      swatch.classList.toggle('is-active', active);
      swatch.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function syncDarkModeControl(dark) {
    const toggle = document.querySelector('.mode-switch');
    if (toggle) toggle.setAttribute('aria-checked', dark ? 'true' : 'false');
    const stateLabel = document.getElementById('dark-mode-state');
    if (stateLabel) stateLabel.textContent = dark ? '已开启' : '已关闭';
  }

  function toggleDarkModePreview() {
    if (!settingsContext) return;
    const dark = !settingsContext.currentDarkMode;
    settingsContext.currentDarkMode = dark;
    setDarkModeAttribute(dark);
    applyThemeColor(settingsContext.currentColor);
    syncDarkModeControl(dark);
  }

  function resetAppearancePreview() {
    if (!settingsContext) return;
    settingsContext.currentColor = DEFAULT_THEME_COLOR;
    settingsContext.currentDarkMode = false;
    setDarkModeAttribute(false);
    applyThemeColor(DEFAULT_THEME_COLOR);
    syncThemeControls(DEFAULT_THEME_COLOR, { syncHex: true });
    syncDarkModeControl(false);
    setThemeInputError('');
  }

  function previewThemeColor(color, { syncHex = true } = {}) {
    if (!settingsContext) return false;
    const normalized = normalizeHexColor(color);
    if (!normalized) return false;
    settingsContext.currentColor = normalized;
    applyThemeColor(normalized);
    syncThemeControls(normalized, { syncHex });
    setThemeInputError('');
    return true;
  }

  function handleThemePickerInput(value) {
    if (!settingsContext) return;
    const normalized = normalizeHexColor(value);
    if (normalized) previewThemeColor(normalized, { syncHex: true });
  }

  function handleThemeHexInput(value) {
    if (!settingsContext) return;
    const normalized = normalizeHexColor(value);
    if (!normalized) {
      setThemeInputError('请输入有效的 16 进制颜色码，例如 #2F6B55。');
      return;
    }
    previewThemeColor(normalized, { syncHex: false });
  }

  function handleDocumentChange(event) {
    if (!event.target) return;
    if (event.target.id === 'theme-color-input') {
      handleThemePickerInput(event.target.value);
    } else if (event.target.id === 'theme-hex-input' && settingsContext) {
      const normalized = normalizeHexColor(event.target.value);
      if (normalized) syncThemeControls(normalized, { syncHex: true });
    }
  }

  function saveAppearanceSettings() {
    if (!settingsContext) return;
    const hexInput = document.getElementById('theme-hex-input');
    const normalized = normalizeHexColor(hexInput ? hexInput.value : settingsContext.currentColor);
    if (!normalized) {
      setThemeInputError('请输入有效的 16 进制颜色码，例如 #2F6B55。');
      if (hexInput) {
        hexInput.focus();
        hexInput.select();
      }
      return;
    }
    const themeSaved = writeStoredThemeColor(normalized);
    const modeSaved = writeStoredDarkMode(settingsContext.currentDarkMode);
    if (!themeSaved || !modeSaved) {
      setThemeInputError('无法保存外观设置：浏览器禁止了本地存储。');
      return;
    }
    settingsContext.currentColor = normalized;
    settingsContext.initialColor = normalized;
    settingsContext.initialDarkMode = settingsContext.currentDarkMode;
    applyThemeColor(normalized);
    closeSettingsModal({ revert: false });
    showToast('外观设置已保存');
  }

  // ---------------------------------------------------------------------------
  // Global event handling
  // ---------------------------------------------------------------------------

  function handleDocumentClick(event) {
    const target = event.target && event.target.closest ? event.target.closest('[data-action]') : null;
    if (!target) return;
    const action = target.dataset.action;

    switch (action) {
      case 'create-pair':
        createPair();
        break;
      case 'copy-invite':
        copyInvite();
        break;
      case 'regenerate-invite':
        regenerateInvite();
        break;
      case 'cancel-pair':
        cancelPair();
        break;
      case 'open-simulated-tab':
        openSimulatedTab(target.dataset.code);
        break;
      case 'calendar-view':
        setCalendarView(target.dataset.calendarView);
        break;
      case 'toggle-person':
        togglePersonView();
        break;
      case 'open-settings':
        openSettingsModal();
        break;
      case 'close-settings':
        closeSettingsModal();
        break;
      case 'toggle-dark-mode':
        toggleDarkModePreview();
        break;
      case 'theme-preset':
        previewThemeColor(target.dataset.themeColor, { syncHex: true });
        break;
      case 'theme-reset':
        resetAppearancePreview();
        break;
      case 'theme-save':
        saveAppearanceSettings();
        break;
      case 'add-calendar-event':
        openCalendarAdd();
        break;
      case 'open-month':
        openMonthDetail(Number(target.dataset.month), Number(target.dataset.year));
        break;
      case 'close-month':
        closeMonthDetail();
        break;
      case 'refresh':
        manualRefresh();
        break;
      case 'add-event':
        openEventModal(null);
        break;
      case 'edit-event': {
        const event = state.events.find((candidate) => candidate.id === target.dataset.id);
        if (event) openEventModal(event);
        break;
      }
      case 'delete-event':
        handleDeleteEvent(target);
        break;
      case 'close-modal':
        closeEventModal();
        break;
      case 'reset-demo':
        resetDemo();
        break;
      case 'retry-boot':
        boot();
        break;
      default:
        break;
    }
  }

  function handleDocumentSubmit(event) {
    if (event.target && event.target.id === 'event-form') {
      event.preventDefault();
      handleEventSubmit(event.target);
    } else if (event.target && event.target.id === 'join-form') {
      event.preventDefault();
      handleJoinSubmit(event.target);
    }
  }

  function handleDocumentInput(event) {
    if (!event.target) return;
    if (event.target.id === 'theme-color-input') {
      handleThemePickerInput(event.target.value);
      return;
    }
    if (event.target.id === 'theme-hex-input') {
      handleThemeHexInput(event.target.value);
      return;
    }
    if (event.target.id === 'invite-input') {
      state.joinCode = event.target.value;
      if (state.joinError) setJoinError('');
    }
  }

  function handleDocumentKeydown(event) {
    if (!modalContext && !settingsContext) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (modalContext) closeEventModal();
      else closeSettingsModal();
      return;
    }
    if (event.key !== 'Tab') return;

    const sheet = els.modalRoot.querySelector('.modal-sheet');
    if (!sheet) return;
    const focusable = Array.from(
      sheet.querySelectorAll('button, input, textarea, select, a[href], [tabindex]:not([tabindex="-1"])')
    ).filter((element) => !element.disabled && element.getClientRects().length > 0);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !sheet.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleStorageEvent(event) {
    if (event.key === DARK_MODE_STORAGE_KEY) {
      if (!settingsContext) {
        applyStoredDarkMode();
        applyStoredThemeColor();
      }
      return;
    }
    if (event.key === THEME_STORAGE_KEY) {
      if (!settingsContext) applyStoredThemeColor();
      return;
    }
    if (event.key !== DEMO_DB_KEY) return;
    if (!state.booted || state.mode !== 'demo') return;
    handleDemoExternalChange();
  }

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------

  consumeFreshParam();
  readJoinCodeFromUrl();

  document.addEventListener('click', handleDocumentClick);
  document.addEventListener('submit', handleDocumentSubmit);
  document.addEventListener('input', handleDocumentInput);
  document.addEventListener('change', handleDocumentChange);
  document.addEventListener('keydown', handleDocumentKeydown);
  window.addEventListener('storage', handleStorageEvent);
  window.addEventListener('focus', refreshOnReturn);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshOnReturn();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
