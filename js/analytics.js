// CraftedCore Analytics Tracker v3.0
// Tracks: pageviews, traffic attribution (referrer + UTM + click IDs + in-app browsers),
// store events (ViewContent, AddToCart, InitiateCheckout, AddPaymentInfo, Purchase, Contact, Search),
// device/browser/OS, geo location, and real-time active session heartbeats.
// Syncs directly to Supabase ('site_settings' cc_visit_* session rows) + Local Storage fallback.
// ============================================================

(function() {
  'use strict';

  if (typeof window === 'undefined') return;
  if (window.location && window.location.pathname && window.location.pathname.includes('admin')) return;

  function getSupabaseUrl() {
    let s = null;
    try { s = localStorage.getItem('cc_cfg_url'); } catch(e) {}
    return (s && s.trim().length > 10)
      ? s.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '').trim()
      : 'https://zlqiyxhesmrfszmjazsr.supabase.co';
  }

  function getSupabaseKey() {
    let s = null;
    try { s = localStorage.getItem('cc_cfg_key'); } catch(e) {}
    return (s && s.trim().length > 20)
      ? s.trim()
      : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpscWl5eGhlc21yZnN6bWphenNyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYzNDMxNjYsImV4cCI6MjEwMTkxOTE2Nn0.fQel-qiQSpJqe4ed_eb_HVYVi7VtJht7d_TxND_gq9g';
  }

  let _fallbackVid = 'v_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
  function getVisitorId() {
    let vid = null;
    try { vid = localStorage.getItem('cc_visitor_id'); } catch(e) {}
    if (!vid) {
      vid = _fallbackVid;
      try { localStorage.setItem('cc_visitor_id', vid); } catch(e) {}
    }
    return vid;
  }

  let _fallbackSid = 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  function getSessionContext() {
    let sid = null, lastAct = null, isNew = false;
    try {
      sid = sessionStorage.getItem('cc_session_id');
      lastAct = sessionStorage.getItem('cc_last_activity');
    } catch(e) {}

    const now = Date.now();
    const thirtyMin = 30 * 60 * 1000;
    if (!sid || !lastAct || (now - parseInt(lastAct, 10)) > thirtyMin) {
      sid = 's_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      isNew = true;
      try {
        sessionStorage.setItem('cc_session_id', sid);
        sessionStorage.removeItem('cc_session_data');
        sessionStorage.removeItem('cc_session_attr');
      } catch(e) {}
    }
    try { sessionStorage.setItem('cc_last_activity', String(now)); } catch(e) {}
    return { sid: sid || _fallbackSid, isNew };
  }

  function getDeviceType() {
    const ua = navigator.userAgent || '';
    if (/Tablet|iPad|PlayBook/i.test(ua)) return 'tablet';
    if (/Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return 'mobile';
    return 'desktop';
  }

  function getBrowser() {
    const ua = navigator.userAgent || '';
    if (ua.includes('Instagram')) return 'Instagram Browser';
    if (ua.includes('FBAN') || ua.includes('FBAV') || ua.includes('FB_IAB')) return 'Facebook Browser';
    if (ua.includes('SamsungBrowser')) return 'Samsung Internet';
    if (ua.includes('Edg/')) return 'Edge';
    if (ua.includes('OPR/') || ua.includes('Opera')) return 'Opera';
    if (ua.includes('Chrome')) return 'Chrome';
    if (ua.includes('Firefox')) return 'Firefox';
    if (ua.includes('Safari')) return 'Safari';
    return 'Other';
  }

  function getOS() {
    const ua = navigator.userAgent || '';
    if (ua.includes('Windows NT 10.0')) return 'Windows 10/11';
    if (ua.includes('Windows')) return 'Windows';
    if (ua.includes('Android')) return 'Android';
    if (ua.includes('iPhone') || ua.includes('iPad')) return 'iOS';
    if (ua.includes('Mac OS X')) return 'macOS';
    if (ua.includes('Linux')) return 'Linux';
    return 'Other';
  }

  function normalizeSourceName(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (!s) return '';
    if (s === 'ig' || s.includes('instagram')) return 'instagram';
    if (s === 'fb' || s === 'fb_ads' || s.includes('facebook')) return 'facebook';
    if (s === 'wa' || s.includes('whatsapp')) return 'whatsapp';
    if (s.includes('google')) return 'google';
    if (s.includes('youtube')) return 'youtube';
    return s;
  }

  function classifyReferrer(ref) {
    if (!ref) return { source: '', detail: '' };
    const lower = ref.toLowerCase();
    if (lower.startsWith('android-app://')) {
      if (lower.includes('instagram')) return { source: 'instagram', detail: 'Instagram App' };
      if (lower.includes('whatsapp')) return { source: 'whatsapp', detail: 'WhatsApp App' };
      if (lower.includes('facebook')) return { source: 'facebook', detail: 'Facebook App' };
      if (lower.includes('google')) return { source: 'google', detail: 'Google App' };
      return { source: lower.replace('android-app://', '').split('/')[0], detail: ref.slice(0, 120) };
    }
    try {
      const u = new URL(ref);
      const host = u.hostname.toLowerCase().replace(/^www\./, '');
      const curHost = (window.location.hostname || '').toLowerCase().replace(/^www\./, '');
      if (curHost && host === curHost) return { source: 'internal', detail: host };
      if (host.includes('google')) return { source: 'google', detail: host };
      if (host.includes('instagram') || host === 'ig.me') return { source: 'instagram', detail: host };
      if (host.includes('facebook') || host === 'fb.com' || host === 'fb.me') return { source: 'facebook', detail: host };
      if (host.includes('whatsapp') || host === 'wa.me') return { source: 'whatsapp', detail: host };
      if (host.includes('youtube') || host === 'youtu.be') return { source: 'youtube', detail: host };
      if (host.includes('bing')) return { source: 'bing', detail: host };
      if (host.includes('yahoo')) return { source: 'yahoo', detail: host };
      if (host.includes('twitter') || host === 'x.com' || host === 't.co') return { source: 'twitter', detail: host };
      if (host.includes('pinterest') || host === 'pin.it') return { source: 'pinterest', detail: host };
      if (host.includes('t.me') || host.includes('telegram')) return { source: 'telegram', detail: host };
      if (host.includes('reddit')) return { source: 'reddit', detail: host };
      return { source: host, detail: host };
    } catch(e) {
      return { source: '', detail: '' };
    }
  }

  function detectCurrentAttribution() {
    const params = new URLSearchParams(window.location.search || '');
    const utmSource = params.get('utm_source') || params.get('ref') || params.get('source') || '';
    const utmMedium = params.get('utm_medium') || '';
    const utmCampaign = params.get('utm_campaign') || '';
    const fbclid = params.get('fbclid') || '';
    const gclid = params.get('gclid') || params.get('gbraid') || params.get('wbraid') || '';
    const igshid = params.get('igshid') || '';
    const ref = (document.referrer || '').slice(0, 255);
    const ua = navigator.userAgent || '';

    let source = '';
    let detail = '';

    if (utmSource) {
      source = normalizeSourceName(utmSource);
      detail = [utmSource, utmMedium, utmCampaign].filter(Boolean).join(' / ');
    } else if (gclid) {
      source = 'google';
      detail = 'Google Ads (gclid)';
    } else {
      const refInfo = classifyReferrer(ref);
      if (refInfo.source && refInfo.source !== 'internal') {
        source = refInfo.source;
        detail = refInfo.detail;
      } else if (/Instagram/i.test(ua)) {
        source = 'instagram';
        detail = igshid ? 'Instagram App (igshid)' : 'Instagram In-App Browser';
      } else if (/FBAN|FBAV|FB_IAB/i.test(ua)) {
        source = 'facebook';
        detail = fbclid ? 'Facebook Ads (fbclid)' : 'Facebook In-App Browser';
      } else if (fbclid) {
        source = 'facebook';
        detail = 'Meta Link (fbclid)';
      } else if (igshid) {
        source = 'instagram';
        detail = 'Instagram Link (igshid)';
      } else {
        source = 'direct';
        detail = refInfo.source === 'internal' ? 'Site Navigation' : 'Direct URL / Bookmark';
      }
    }

    return {
      traffic_source: source || 'direct',
      source_detail: detail || '',
      referrer: ref,
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign
    };
  }

  function resolveSessionAttribution(isNewSession) {
    const current = detectCurrentAttribution();
    let saved = null;
    if (!isNewSession) {
      try {
        const raw = sessionStorage.getItem('cc_session_attr');
        if (raw) saved = JSON.parse(raw);
      } catch(e) {}
    }

    if (!saved || !saved.traffic_source || (saved.traffic_source === 'direct' && current.traffic_source !== 'direct')) {
      try { sessionStorage.setItem('cc_session_attr', JSON.stringify(current)); } catch(e) {}
      return current;
    }
    return saved;
  }

  function getPagePath() {
    let path = window.location.pathname || '/';
    if (path === '/' || path.endsWith('/index.html') || path === '') return '/';
    return path.replace(/^\//, '').replace(/\.html$/, '');
  }

  function prettifySlug(slug) {
    return String(slug || '')
      .replace(/-\d+$/, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, ch => ch.toUpperCase())
      .trim();
  }

  function getPageName() {
    const path = getPagePath();
    const names = {
      '/': 'Home Page',
      'products': 'All Products',
      'product': 'Product Detail',
      'category': 'Category View',
      'about': 'About Us',
      'contact': 'Contact Us',
      'faq': 'FAQ',
      'customize-yours-now': 'Customizer Studio',
      'privacy': 'Privacy Policy',
      'terms': 'Terms & Conditions',
      'shipping': 'Shipping Policy',
      'refund': 'Refund Policy'
    };
    if (names[path]) {
      if (path === 'product') {
        const pgName = document.getElementById('pgName');
        const txt = pgName ? pgName.textContent.trim() : '';
        if (txt && !txt.toLowerCase().includes('loading')) return txt;
      }
      return names[path];
    }
    if (path.startsWith('product/')) {
      const pgName = document.getElementById('pgName');
      const txt = pgName ? pgName.textContent.trim() : '';
      if (txt && !txt.toLowerCase().includes('loading')) return txt;
      const slugPart = path.slice('product/'.length);
      return prettifySlug(slugPart) || 'Product Detail';
    }
    if (path.startsWith('category/')) {
      const slugPart = path.slice('category/'.length);
      return 'Category: ' + (prettifySlug(decodeURIComponent(slugPart)) || 'Browse');
    }
    return path;
  }

  function getCachedGeo() {
    try {
      const cached = localStorage.getItem('cc_geo_loc');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.time && (Date.now() - parsed.time < 24 * 3600 * 1000) && parsed.data && parsed.data.city) {
          return parsed.data;
        }
      }
    } catch(e) {}
    return null;
  }

  async function fetchWithTimeout(url, ms) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
    try {
      return await fetch(url, ctrl ? { signal: ctrl.signal } : {});
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function resolveGeoInBackground(onResolved) {
    const cached = getCachedGeo();
    if (cached) return cached;

    const providers = [
      async () => {
        const res = await fetchWithTimeout('https://ipapi.co/json/', 2500);
        if (!res.ok) throw new Error('ipapi fail');
        const d = await res.json();
        return { country: d.country_name || 'India', city: d.city || '', region: d.region || '' };
      },
      async () => {
        const res = await fetchWithTimeout('https://get.geojs.io/v1/ip/geo.json', 2500);
        if (!res.ok) throw new Error('geojs fail');
        const d = await res.json();
        return { country: d.country || 'India', city: d.city || '', region: d.region || '' };
      }
    ];

    for (const provider of providers) {
      try {
        const loc = await provider();
        if (loc && (loc.city || loc.country)) {
          if (loc.city) {
            try { localStorage.setItem('cc_geo_loc', JSON.stringify({ time: Date.now(), data: loc })); } catch(e) {}
          }
          if (typeof onResolved === 'function') onResolved(loc);
          return loc;
        }
      } catch(e) {}
    }
    return null;
  }

  const ctx = getSessionContext();
  const visitorId = getVisitorId();
  const sessionId = ctx.sid;
  const attr = resolveSessionAttribution(ctx.isNew);
  const initialGeo = getCachedGeo() || { country: 'India', city: '', region: '' };

  function loadSessionData() {
    try {
      const raw = sessionStorage.getItem('cc_session_data');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.session_id === sessionId) return parsed;
      }
    } catch(e) {}
    const nowIso = new Date().toISOString();
    return {
      visitor_id: visitorId,
      session_id: sessionId,
      started_at: nowIso,
      last_seen: nowIso,
      traffic_source: attr.traffic_source,
      source_detail: attr.source_detail,
      referrer: attr.referrer,
      utm_source: attr.utm_source,
      utm_medium: attr.utm_medium,
      utm_campaign: attr.utm_campaign,
      landing_path: getPagePath(),
      current_path: getPagePath(),
      current_page_name: getPageName(),
      device_type: getDeviceType(),
      browser: getBrowser(),
      os: getOS(),
      country: initialGeo.country,
      city: initialGeo.city,
      region: initialGeo.region,
      pages: [],
      events: []
    };
  }

  let sessionData = loadSessionData();
  // Ensure upgraded attribution is reflected if the user arrived via external campaign in same session
  if (attr.traffic_source && (sessionData.traffic_source === 'direct' || !sessionData.traffic_source)) {
    sessionData.traffic_source = attr.traffic_source;
    sessionData.source_detail = attr.source_detail;
    if (attr.referrer) sessionData.referrer = attr.referrer;
    if (attr.utm_source) sessionData.utm_source = attr.utm_source;
    if (attr.utm_medium) sessionData.utm_medium = attr.utm_medium;
    if (attr.utm_campaign) sessionData.utm_campaign = attr.utm_campaign;
  }

  function saveLocalSessionSnapshot() {
    try { sessionStorage.setItem('cc_session_data', JSON.stringify(sessionData)); } catch(e) {}
    try {
      let list = [];
      try { list = JSON.parse(localStorage.getItem('cc_local_sessions') || '[]'); } catch(e) {}
      if (!Array.isArray(list)) list = [];
      const idx = list.findIndex(s => s && s.session_id === sessionId);
      if (idx >= 0) list[idx] = sessionData;
      else list.unshift(sessionData);
      list.sort((a, b) => new Date(b.last_seen || 0).getTime() - new Date(a.last_seen || 0).getTime());
      if (list.length > 50) list = list.slice(0, 50);
      localStorage.setItem('cc_local_sessions', JSON.stringify(list));
    } catch(e) {}
  }

  let _lastSyncAt = 0;
  function syncToSupabase(force = false) {
    const now = Date.now();
    if (!force && now - _lastSyncAt < 3000) return;
    _lastSyncAt = now;
    try { sessionStorage.setItem('cc_last_activity', String(now)); } catch(e) {}

    sessionData.last_seen = new Date(now).toISOString();
    saveLocalSessionSnapshot();

    const BASE = getSupabaseUrl();
    const KEY = getSupabaseKey();
    try {
      fetch(`${BASE}/rest/v1/site_settings?on_conflict=key`, {
        method: 'POST',
        keepalive: true,
        headers: {
          'apikey': KEY,
          'Authorization': `Bearer ${KEY}`,
          'Content-Type': 'application/json',
          'Prefer': 'resolution=merge-duplicates,return=minimal'
        },
        body: JSON.stringify({
          key: 'cc_visit_' + sessionId,
          value: JSON.stringify(sessionData),
          updated_at: sessionData.last_seen
        })
      }).catch(() => {});
    } catch(e) {}
  }

  function trackPageView() {
    const path = getPagePath();
    const name = getPageName();
    const nowIso = new Date().toISOString();
    sessionData.current_path = path;
    sessionData.current_page_name = name;
    sessionData.last_seen = nowIso;

    const lastPage = sessionData.pages[sessionData.pages.length - 1];
    const isSameRecent = lastPage && lastPage.path === path && (Date.now() - new Date(lastPage.ts).getTime() < 4000);
    if (!isSameRecent) {
      sessionData.pages.push({ path, name, ts: nowIso });
      if (sessionData.pages.length > 40) sessionData.pages = sessionData.pages.slice(-40);
    }
    syncToSupabase(true);
  }

  function recordEvent(eventName, params, customTs) {
    if (!eventName) return;
    const p = params || {};
    const nowIso = customTs || new Date().toISOString();
    const label = String(p.content_name || p.search_string || eventName).trim().slice(0, 140);
    const value = parseFloat(p.value) || 0;
    const category = String(p.content_category || '').trim().slice(0, 80);

    if (eventName === 'ViewContent' && label && label !== 'ViewContent') {
      sessionData.current_page_name = label;
      const lastPage = sessionData.pages[sessionData.pages.length - 1];
      if (lastPage && (lastPage.path === 'product' || lastPage.path.startsWith('product/') || lastPage.name === 'Product Detail')) {
        lastPage.name = label;
      }
    }

    sessionData.events.push({
      type: String(eventName),
      label,
      value,
      category,
      ts: nowIso
    });
    if (sessionData.events.length > 40) sessionData.events = sessionData.events.slice(-40);

    syncToSupabase(true);
  }

  window.ccTrackAnalyticsEvent = function(eventName, params) {
    try { recordEvent(eventName, params); } catch(e) {}
  };

  function init() {
    trackPageView();

    if (Array.isArray(window._ccPendingAnalyticsEvents) && window._ccPendingAnalyticsEvents.length > 0) {
      const pending = window._ccPendingAnalyticsEvents.splice(0);
      pending.forEach(ev => {
        if (ev && ev.eventName) recordEvent(ev.eventName, ev.params, ev.ts);
      });
    }

    resolveGeoInBackground(loc => {
      if (!loc) return;
      const changed = (loc.city && loc.city !== sessionData.city) || (loc.country && loc.country !== sessionData.country);
      if (changed) {
        sessionData.country = loc.country || sessionData.country;
        sessionData.city = loc.city || sessionData.city;
        sessionData.region = loc.region || sessionData.region;
        syncToSupabase(true);
      }
    });

    setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      sessionData.current_path = getPagePath();
      sessionData.current_page_name = getPageName();
      syncToSupabase(true);
    }, 25000);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') syncToSupabase(true);
    });
    window.addEventListener('pagehide', () => syncToSupabase(true));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
