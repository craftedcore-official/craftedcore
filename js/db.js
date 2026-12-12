// CraftedCore — js/db.js v4
// ============================================================

const DB_CONFIG = {
  supabase: {
    url: 'https://zlqiyxhesmrfszmjazsr.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpscWl5eGhlc21yZnN6bWphenNyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYzNDMxNjYsImV4cCI6MjEwMTkxOTE2Nn0.fQel-qiQSpJqe4ed_eb_HVYVi7VtJht7d_TxND_gq9g'
  },
  cloudinary: {
    cloudName: 'q93whfml',
    uploadPreset: 'craftedcore_unsigned'
  },
  admin: { password: 'craftedcore2024' }
};

// ── Key Getters (localStorage override → hardcoded fallback) ──
function getSupabaseUrl() {
  let s = null;
  try { s = localStorage.getItem('cc_cfg_url'); } catch(e) {}
  let u = (s && s.trim().length > 10) ? s.trim() : DB_CONFIG.supabase.url;
  return u.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '').trim();
}
function getSupabaseKey() {
  let s = null;
  try { s = localStorage.getItem('cc_cfg_key'); } catch(e) {}
  return (s && s.trim().length > 20) ? s.trim() : DB_CONFIG.supabase.anonKey;
}
function getCloudName() {
  let s = null;
  try { s = localStorage.getItem('cc_cfg_cloud'); } catch(e) {}
  return (s && s.trim().length > 2) ? s.trim() : DB_CONFIG.cloudinary.cloudName;
}
function getUploadPreset() {
  let s = null;
  try { s = localStorage.getItem('cc_cfg_preset'); } catch(e) {}
  return (s && s.trim().length > 2) ? s.trim() : DB_CONFIG.cloudinary.uploadPreset;
}

// ── Core DB Fetch ─────────────────────────────────────────────
async function dbFetch(endpoint, opts = {}) {
  const BASE = getSupabaseUrl();
  const KEY  = getSupabaseKey();
  const method = opts.method || 'GET';
  const prefer = opts.prefer || (method === 'DELETE' ? '' : 'return=representation');
  const hdrs = { 'apikey': KEY, 'Authorization': `Bearer ${KEY}`, 'Content-Type': 'application/json' };
  if (prefer) hdrs['Prefer'] = prefer;
  const fetchOpts = { method, headers: hdrs };
  if (opts.body) fetchOpts.body = opts.body;
  const res = await fetch(`${BASE}/rest/v1/${endpoint}`, fetchOpts);
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  if (method === 'DELETE' || res.status === 204) return null;
  return res.json();
}

// ── Cache ─────────────────────────────────────────────────────
const CACHE_TTL = 30 * 60 * 1000;
function cacheSet(k, d) { try { localStorage.setItem(k, JSON.stringify({ d, t: Date.now() })); } catch(e) {} }
function cacheGet(k) {
  try {
    const r = localStorage.getItem(k); if (!r) return null;
    const { d, t } = JSON.parse(r);
    if (Date.now() - t > CACHE_TTL) { localStorage.removeItem(k); return null; }
    return d;
  } catch(e) { return null; }
}
function cacheClear() {
  ['cc_products_v5', 'cc_categories_v3', 'cc_settings_v3', 'cc_products', 'cc_categories', 'cc_settings', 'cc_products_ts'].forEach(k => { try { localStorage.removeItem(k); } catch(e) {} });
}

function parseFeaturedOrder(raw) {
  try {
    const arr = Array.isArray(raw) ? raw : (raw ? JSON.parse(raw) : []);
    return Array.isArray(arr) ? arr.map(id => String(id).trim()).filter(Boolean) : [];
  } catch(e) {
    return [];
  }
}

function sortFeaturedProducts(prods, orderRaw) {
  const featured = (prods || []).filter(p => p && p.is_featured);
  const orderIds = parseFeaturedOrder(orderRaw);
  if (!orderIds.length) return featured;

  const rank = new Map();
  orderIds.forEach((id, idx) => {
    if (!rank.has(id)) rank.set(id, idx);
  });

  return featured
    .map((p, origIdx) => ({
      p,
      origIdx,
      pos: rank.has(String(p.id)) ? rank.get(String(p.id)) : Number.MAX_SAFE_INTEGER
    }))
    .sort((a, b) => (a.pos - b.pos) || (a.origIdx - b.origIdx))
    .map(x => x.p);
}

// ── Products API ──────────────────────────────────────────────
const Products = {
  async getAll() {
    const c = cacheGet('cc_products_v5');
    const ts = localStorage.getItem('cc_products_ts');
    const now = new Date().getTime();
    if (c && c.length > 0 && ts && (now - parseInt(ts) < 5 * 60 * 1000)) return c; // 5 min TTL // Only return cache if it actually has items
    const d = await dbFetch('products?select=*&order=created_at.desc');
    if (d && d.length > 0) cacheSet('cc_products_v5', d); try { localStorage.setItem('cc_products_ts', new Date().getTime().toString()); } catch(e){} 
    return d || [];
  },
  async getFeatured() {
    const [all, orderRaw] = await Promise.all([
      this.getAll(),
      SiteSettings.get('featured_order').catch(() => '')
    ]);
    return sortFeaturedProducts(all, orderRaw);
  },
  async create(p)      { cacheClear(); return dbFetch('products',              { method: 'POST',  body: JSON.stringify(p) }); },
  async update(id, u)  { cacheClear(); return dbFetch(`products?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(u) }); },
  async delete(id)     { cacheClear(); return dbFetch(`products?id=eq.${id}`, { method: 'DELETE' }); }
};

// ── Categories API ────────────────────────────────────────────
const Categories = {
  async getAll() {
    const c = cacheGet('cc_categories_v3');
    if (c && c.length > 0) return c; // Only return cache if it actually has items
    const d = await dbFetch('categories?select=*&order=sort_order.asc,name.asc');
    if (d && d.length > 0) cacheSet('cc_categories_v3', d); 
    return d || [];
  },
  async create(c)      { cacheClear(); return dbFetch('categories',              { method: 'POST',  body: JSON.stringify(c) }); },
  async update(id, u)  { cacheClear(); return dbFetch(`categories?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(u) }); },
  async delete(id)     { cacheClear(); return dbFetch(`categories?id=eq.${id}`, { method: 'DELETE' }); }
};

// ── Orders API ────────────────────────────────────────────────
const Orders = {
  async getAll() {
    try {
      const d = await dbFetch('orders?select=*&order=created_at.desc');
      return d || [];
    } catch(e) { return []; }
  },
  async create(o)     {
    if (!o.created_at) o.created_at = new Date().toISOString();
    return dbFetch('orders', { method: 'POST', body: JSON.stringify(o) });
  },
  async update(id, u) { return dbFetch(`orders?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(u) }); },
  async updateStatus(id, status) { return dbFetch(`orders?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); },
  async delete(id)    { return dbFetch(`orders?id=eq.${id}`, { method: 'DELETE' }); },
  async hasPhoneUsedCoupon(phone, code) {
    try {
      const digits = String(phone || '').replace(/\D/g, '').slice(-10);
      const cleanCode = String(code || '').trim().toUpperCase();
      if (!digits || digits.length < 10 || !cleanCode) return false;
      const rows = await dbFetch(
        `orders?select=id,status&customer_phone=ilike.*${encodeURIComponent(digits)}*&notes=ilike.*${encodeURIComponent('Coupon Applied: ' + cleanCode)}*&status=not.in.(draft,cancelled)&limit=1`
      );
      return Array.isArray(rows) && rows.length > 0;
    } catch(e) { return false; }
  }
};

// ── Reviews API ───────────────────────────────────────────────
const Reviews = {
  async getAll() {
    try {
      const d = await dbFetch('reviews?select=*&order=created_at.desc');
      return d || [];
    } catch(e) { return []; }
  },
  async create(r)     { return dbFetch('reviews', { method: 'POST', body: JSON.stringify(r) }); },
  async update(id, u) { return dbFetch(`reviews?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(u) }); },
  async delete(id)    { return dbFetch(`reviews?id=eq.${id}`, { method: 'DELETE' }); }
};

// ── Coupons API ───────────────────────────────────────────────
const Coupons = {
  async getAll() {
    try {
      const d = await dbFetch('coupons?select=*&order=created_at.desc');
      return d || [];
    } catch(e) { return []; }
  },
  async findByCode(code) {
    try {
      const clean = (code || '').trim();
      if (!clean) return null;
      const d = await dbFetch(`coupons?code=ilike.${encodeURIComponent(clean)}&limit=1`);
      return (d && d.length > 0) ? d[0] : null;
    } catch(e) { return null; }
  },
  async create(c)     { return dbFetch('coupons', { method: 'POST', body: JSON.stringify(c) }); },
  async update(id, u) { return dbFetch(`coupons?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(u) }); },
  async delete(id)    { return dbFetch(`coupons?id=eq.${id}`, { method: 'DELETE' }); },
  async getModeMap() {
    try {
      const s = await SiteSettings.getAll();
      let map = {};
      if (s && s.coupon_modes) {
        map = JSON.parse(s.coupon_modes) || {};
      }
      if (!map.CRAFTED10) map.CRAFTED10 = 'once_per_customer';
      return map;
    } catch(e) {
      return { CRAFTED10: 'once_per_customer' };
    }
  }
};

// ── Site Settings API ─────────────────────────────────────────
const SiteSettings = {
  _ok: null,
  async tableExists() {
    if (this._ok !== null) return this._ok;
    try { await dbFetch('site_settings?select=key&limit=1'); this._ok = true; }
    catch(e) { this._ok = false; }
    return this._ok;
  },
  async getAll() {
    const c = cacheGet('cc_settings_v3'); if (c) return c;
    try {
      const d = await dbFetch('site_settings?key=not.like.cc_visit_%25&select=*');
      const o = {}; (d || []).forEach(r => { o[r.key] = r.value; });
      cacheSet('cc_settings_v3', o); return o;
    } catch(e) { return {}; }
  },
  async get(key) {
    const all = await this.getAll();
    return all[key];
  },
  async set(key, value) {
    await dbFetch('site_settings', { method: 'POST', prefer: 'resolution=merge-duplicates,return=representation', body: JSON.stringify({ key, value }) });
    cacheClear();
  },
  async setMultiple(settings) {
    const rows = Object.entries(settings).map(([key, value]) => ({ key, value }));
    await dbFetch('site_settings', { method: 'POST', prefer: 'resolution=merge-duplicates,return=representation', body: JSON.stringify(rows) });
    cacheClear();
  }
};

// ── Image Upload (Cloudinary) ─────────────────────────────────
async function uploadImage(file, onProgress) {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', getUploadPreset());
  fd.append('folder', 'craftedcore');
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${getCloudName()}/image/upload`);
    xhr.upload.onprogress = e => { if (onProgress && e.lengthComputable) onProgress(Math.round(e.loaded / e.total * 100)); };
    xhr.onload = () => {
      try {
        const r = JSON.parse(xhr.responseText);
        if (xhr.status === 200 && r.secure_url) {
          resolve(r.secure_url);
        } else {
          reject(new Error(r.error?.message || `Upload failed (Status ${xhr.status})`));
        }
      } catch(e) { reject(new Error(`Parse error (Status ${xhr.status})`)); }
    };
    xhr.onerror = () => reject(new Error('Network error (Cloudinary unreachable or blocked)'));
    xhr.send(fd);
  });
}

// ── Clean SEO URL Helpers ─────────────────────────────────────
function slugifySeoName(name) {
  return String(name || 'product')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 70) || 'product';
}

function productSlugUrl(p) {
  if (!p || !p.id) return '/products.html';
  const slug = slugifySeoName(p.name);
  if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') {
    return `product.html?id=${p.id}`;
  }
  return `/product/${slug}-${p.id}`;
}

function categorySlugUrl(slug) {
  if (!slug) return '/products.html';
  const clean = encodeURIComponent(slug);
  if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') {
    return `category.html?slug=${clean}`;
  }
  return `/category/${clean}`;
}

function resolveProductIdFromLocation() {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  const qId = params.get('id');
  if (qId) return qId;
  const m = window.location.pathname.match(/\/product\/(?:.*-)?(\d+)\/?$/);
  return m ? m[1] : '';
}

function resolveCategorySlugFromLocation() {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  const qSlug = params.get('slug') || params.get('category');
  if (qSlug) return qSlug;
  const m = window.location.pathname.match(/\/category\/([^\/]+)\/?$/);
  return m ? decodeURIComponent(m[1]) : '';
}

function getProductOriginalPrice(p, activeSellPrice) {
  if (!p) return null;
  let orig = p.original_price;
  if ((orig === undefined || orig === null || orig === '' || isNaN(parseFloat(orig))) && p.customizations) {
    try {
      const cust = typeof p.customizations === 'string' ? JSON.parse(p.customizations) : p.customizations;
      if (cust && cust.original_price !== undefined && cust.original_price !== null && cust.original_price !== '') {
        orig = cust.original_price;
      }
    } catch(e) {}
  }
  const numOrig = parseFloat(orig);
  const sell = activeSellPrice !== undefined ? parseFloat(activeSellPrice) : parseFloat(p.price);
  if (isNaN(numOrig) || numOrig <= 0 || isNaN(sell) || numOrig <= sell) return null;
  return numOrig;
}

function getDiscountPercent(origPrice, sellPrice) {
  const o = parseFloat(origPrice);
  const s = parseFloat(sellPrice);
  if (isNaN(o) || isNaN(s) || o <= s || o <= 0) return 0;
  return Math.round(((o - s) / o) * 100);
}

// ── Product Card HTML Generator ───────────────────────────────
function productCardHTML(p) {
  const safeName = (p.name || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
  const pHref = productSlugUrl(p);
  let tags = '';
  try {
    const cust = p.customizations ? JSON.parse(p.customizations) : {};
    if (cust.tags) tags = cust.tags.toLowerCase();
  } catch(e) {}
  const origPrice = getProductOriginalPrice(p);
  const discPct = origPrice ? getDiscountPercent(origPrice, p.price) : 0;
  const priceHtml = origPrice
    ? `<div class="product-price">₹${p.price} <span class="original-price">₹${origPrice}</span>${discPct > 0 ? ` <span class="card-disc-tag">${discPct}% OFF</span>` : ''}</div>`
    : `<div class="product-price"><span class="from">From </span>₹${p.price}</div>`;
  
  return `
  <div class="product-card" data-category="${p.category_slug || 'all'}" data-tags="${tags}" id="prod-${p.id}">
    <div class="product-image-wrap">
      ${(p.badge && p.badge !== 'null' && p.badge.trim() !== '') ? `<span class="product-badge">${p.badge}</span>` : ''}
      <a href="${pHref}" class="prod-img-link">
        ${(() => {
           let imgs = p.image_url ? p.image_url.split(',').map(u => u.trim()) : ['/images/product_mug.jpg'];
           let out = `<img src="${imgs[0]}" alt="${safeName}" class="img-primary" loading="lazy"/>`;
           if (imgs.length > 1) {
             out += `<img src="${imgs[1]}" alt="${safeName}" class="img-secondary" loading="lazy"/>`;
           }
           return out;
        })()}
      </a>
    </div>
    <div class="product-info">
      <div class="product-category">${p.category_name || ''}</div>
      <div class="product-name">${p.name}</div>
      <div class="product-desc">${p.description || ''}</div>
      <div class="product-footer">
        ${priceHtml}
        <a href="${pHref}" class="order-btn" style="text-decoration:none;">🛒 Add</a>
      </div>
    </div>
  </div>`;
}

// ── Apply Dynamic Settings To Current Page ────────────────────
async function applyDynamicSettings() {
  try {
    const s = await SiteSettings.getAll();
    window._siteSettings = s;
    if (!s || Object.keys(s).length === 0) return;

    // 1. Logo & Branding
    if (s.site_logo_url) {
      document.querySelectorAll('.logo-img').forEach(img => { img.src = s.site_logo_url; });
    }
    if (s.brand_name) {
      document.querySelectorAll('.logo-img').forEach(img => { img.alt = s.brand_name; });
    }
    if (s.nav_cta_text) {
      const el = document.getElementById('nav-whatsapp-btn');
      if (el) el.innerHTML = `<svg class="social-svg" viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12.012 2c-5.506 0-9.989 4.478-9.989 9.984 0 1.758.459 3.474 1.33 4.982L2 22l5.176-1.348a9.982 9.982 0 004.836 1.251h.004c5.506 0 9.989-4.478 9.989-9.984 0-2.668-1.039-5.176-2.927-7.063C17.189 3.039 14.68 2 12.012 2zm.004 16.326h-.003a8.31 8.31 0 01-4.238-1.163l-.304-.18-3.149.821.838-3.067-.198-.314a8.275 8.275 0 01-1.272-4.437c0-4.577 3.724-8.301 8.306-8.301 2.217 0 4.301.865 5.869 2.434a8.261 8.261 0 012.43 5.867c0 4.578-3.725 8.302-8.279 8.302zm4.551-6.216c-.249-.125-1.477-.729-1.706-.812-.228-.083-.395-.125-.561.125-.166.249-.644.812-.789.978-.145.166-.291.187-.54.062a6.837 6.837 0 01-2.008-1.238 7.55 7.55 0 01-1.39-1.73c-.145-.249-.016-.384.109-.508.113-.112.249-.291.374-.436.125-.145.166-.249.249-.415.083-.166.042-.312-.021-.436-.062-.125-.561-1.352-.769-1.85-.202-.486-.407-.42-.561-.428l-.478-.009c-.166 0-.436.062-.664.312-.228.249-.873.852-.873 2.079 0 1.226.893 2.41 1.018 2.577.125.166 1.757 2.684 4.257 3.764.595.257 1.06.41 1.422.525.597.19 1.14.163 1.57.099.479-.071 1.477-.603 1.684-1.184.208-.582.208-1.08.145-1.184-.063-.104-.229-.166-.478-.291z"/></svg> ${s.nav_cta_text}`;
    }

    // 2. WhatsApp Number
    if (s.whatsapp_number) {
      let n = String(s.whatsapp_number).replace(/\D/g, '');
      if (n.startsWith('0')) n = n.substring(1);
      if (n.length === 10) n = '91' + n;
      s.whatsapp_number = n;
      document.querySelectorAll('a[href*="wa.me"]').forEach(a => {
        a.href = a.href.replace(/wa\.me\/[+0-9]+/, `wa.me/${n}`);
      });
      document.querySelectorAll('a[href*="api.whatsapp.com"]').forEach(a => {
        a.href = a.href.replace(/phone=[+0-9]+/, `phone=${n}`);
      });
    }
    // 5. SEO Data Application
    if (s.seo_data) {
      try {
        const seoDb = JSON.parse(s.seo_data);
        let path = window.location.pathname.split('/').pop() || 'index.html';
        if(path === '') path = 'index.html';
        
        let key = '';
        if(path.includes('index.html')) key = 'page_home';
        else if(path.includes('products.html')) key = 'page_products';
        else if(path.includes('about.html')) key = 'page_about';
        
        // Product specific logic (supports /product.html?id=11 and /product/slug-11)
        const pIdFromLoc = resolveProductIdFromLocation();
        if (pIdFromLoc) key = 'prod_' + pIdFromLoc;

        if (key && seoDb[key]) {
                    const { title, desc, kw, img } = seoDb[key];
          if(title) {
            document.title = title;
            const ogTitle = document.querySelector('meta[property="og:title"]');
            const twTitle = document.querySelector('meta[property="twitter:title"]');
            if(ogTitle) ogTitle.content = title;
            if(twTitle) twTitle.content = title;
          }
          if(desc) {
            let metaDesc = document.querySelector('meta[name="description"]');
            if(!metaDesc) { metaDesc = document.createElement('meta'); metaDesc.name = 'description'; document.head.appendChild(metaDesc); }
            metaDesc.content = desc;
            
            const ogDesc = document.querySelector('meta[property="og:description"]');
            const twDesc = document.querySelector('meta[property="twitter:description"]');
            if(ogDesc) ogDesc.content = desc;
            if(twDesc) twDesc.content = desc;
          }
          if(kw) {
             let metaKw = document.querySelector('meta[name="keywords"]');
             if(!metaKw) { metaKw = document.createElement('meta'); metaKw.name = 'keywords'; document.head.appendChild(metaKw); }
             metaKw.content = kw;
          }
          if(img) {
             const ogImg = document.querySelector('meta[property="og:image"]');
             const twImg = document.querySelector('meta[property="twitter:image"]');
             if(ogImg) ogImg.content = img;
             if(twImg) twImg.content = img;
          }
        }
      } catch(e) {}
    }


    // 3. Hero Section
    if (s.hero_title)     { const el = document.querySelector('.hero-title');      if (el) el.innerHTML = s.hero_title; }
    if (s.hero_subtitle)  { const el = document.querySelector('.hero-desc');       if (el) el.textContent = s.hero_subtitle; }
    if (s.hero_image_url) { const el = document.querySelector('.hero-image-wrap img'); if (el) el.src = s.hero_image_url; }
    if (s.hero_cta1)      { const el = document.getElementById('hero-explore-btn'); if (el) el.innerHTML = s.hero_cta1; }
    if (s.hero_cta2)      { const el = document.getElementById('hero-chat-btn'); if (el) el.innerHTML = s.hero_cta2; }

    // 4. Stats Counter
    const sns = document.querySelectorAll('.stat-number');
    const sls = document.querySelectorAll('.stat-label');
    if (s.stat_1_num && sns[0]) sns[0].textContent = s.stat_1_num;
    if (s.stat_2_num && sns[1]) sns[1].textContent = s.stat_2_num;
    if (s.stat_3_num && sns[2]) sns[2].textContent = s.stat_3_num;
    if (s.stat_1_lbl && sls[0]) sls[0].textContent = s.stat_1_lbl;
    if (s.stat_2_lbl && sls[1]) sls[1].textContent = s.stat_2_lbl;
    if (s.stat_3_lbl && sls[2]) sls[2].textContent = s.stat_3_lbl;

    // 5. Feature / USP Cards
    const uspCards = document.querySelectorAll('.usp-card');
    for (let i = 1; i <= 6; i++) {
      const card = uspCards[i - 1];
      if (!card) continue;
      const icon = s[`usp_${i}_icon`];
      const title = s[`usp_${i}_title`];
      const desc = s[`usp_${i}_desc`];
      if (icon)  { const el = card.querySelector('.usp-icon');  if (el) el.textContent = icon; }
      if (title) { const el = card.querySelector('.usp-title'); if (el) el.textContent = title; }
      if (desc)  { const el = card.querySelector('.usp-desc');  if (el) el.textContent = desc; }
    }

    // 6. Special Promo Banner
    if (s.promo_title) {
      const el = document.querySelector('.cta-title');
      if (el) el.innerHTML = s.promo_title;
    }
    if (s.promo_subtitle) {
      const el = document.querySelector('.cta-desc');
      if (el) el.textContent = s.promo_subtitle;
    }

    // 7. Footer & Social Links
    if (s.footer_about) {
      const el = document.querySelector('.footer-brand p');
      if (el) el.textContent = s.footer_about;
    }
    if (s.biz_tagline) {
      const el = document.querySelector('.footer-bottom p:last-child');
      if (el) el.textContent = s.biz_tagline;
    }
    if (s.biz_insta) {
      document.querySelectorAll('a[href*="instagram.com"]').forEach(a => { a.href = s.biz_insta; });
    }

    // 8. Announcement Bar
    if (s.announcement_enabled === 'true' && s.announcement_text && !document.getElementById('annBar')) {
      const bar = document.createElement('div');
      bar.id = 'annBar';
      bar.style.cssText = `background:${s.announcement_color || '#C88A58'};color:#fff;text-align:center;padding:8px 44px;font-size:.85rem;font-weight:600;position:relative;z-index:9999;`;
      bar.innerHTML = (s.announcement_link
        ? `<a href="${s.announcement_link}" style="color:#fff;text-decoration:underline">${s.announcement_text}</a>`
        : s.announcement_text)
        + `<button onclick="this.parentElement.remove()" style="position:absolute;right:12px;top:50%;transform:translateY(-50%);background:none;border:none;color:#fff;font-size:1.3rem;cursor:pointer">×</button>`;
      document.body.prepend(bar);
    }

    // 9. Payment QR Code & UPI Link
    if (s.payment_qr_url) {
      const qrImgList = document.querySelectorAll('#qrModal img');
      qrImgList.forEach(img => img.src = s.payment_qr_url);
    }
    if (s.upi_id) {
      document.querySelectorAll('#qrModal .modal-body').forEach(body => {
        if (!body.querySelector('#upiDirectBtn')) {
          const biz = s.brand_name || 'CraftedCore';
          const upiUrl = `upi://pay?pa=${s.upi_id}&pn=${encodeURIComponent(biz)}&cu=INR`;
          
          const btnHtml = `<a href="${upiUrl}" id="upiDirectBtn" class="btn btn-primary" style="display:flex; width: 100%; justify-content: center; font-size: 1rem; margin-bottom: 0.8rem; background: #5f259f; text-decoration: none; align-items: center; gap: 8px;">⚡ Pay via UPI App (PhonePe/GPay)</a>`;
          
          const waBtn = body.querySelector('#qrWaBtn');
          if (waBtn) waBtn.insertAdjacentHTML('beforebegin', btnHtml);
        }
      });
    }

    // 10. Dynamic SEO Meta Tags
    if (s.seo_data) {
      try {
        const seoDb = JSON.parse(s.seo_data);
        let path = window.location.pathname.replace(/^\//, '').replace(/\.html$/, '');
        let targetKey = 'page_home';
        if (path === '' || path === 'index') targetKey = 'page_home';
        else if (path === 'products') targetKey = 'page_products';
        else if (path === 'customize-yours-now') targetKey = 'page_customize';
        else if (path === 'about') targetKey = 'page_about';
        else if (path === 'faq') targetKey = 'page_faq';
        else if (path === 'product' || path.startsWith('product/')) {
          const pId = resolveProductIdFromLocation();
          if (pId) targetKey = 'prod_' + pId;
        }

        const pageSeo = seoDb[targetKey];
        if (pageSeo) {
          if (pageSeo.title) {
            document.title = pageSeo.title;
            const ogTitle = document.querySelector('meta[property="og:title"]');
            if (ogTitle) ogTitle.setAttribute('content', pageSeo.title);
            const twTitle = document.querySelector('meta[property="twitter:title"]');
            if (twTitle) twTitle.setAttribute('content', pageSeo.title);
          }
          if (pageSeo.desc) {
            const mDesc = document.querySelector('meta[name="description"]');
            if (mDesc) mDesc.setAttribute('content', pageSeo.desc);
            const ogDesc = document.querySelector('meta[property="og:description"]');
            if (ogDesc) ogDesc.setAttribute('content', pageSeo.desc);
            const twDesc = document.querySelector('meta[property="twitter:description"]');
            if (twDesc) twDesc.setAttribute('content', pageSeo.desc);
          }
          if (pageSeo.kw) {
            let mKw = document.querySelector('meta[name="keywords"]');
            if (!mKw) {
              mKw = document.createElement('meta');
              mKw.name = 'keywords';
              document.head.appendChild(mKw);
            }
            mKw.setAttribute('content', pageSeo.kw);
          }
          if (pageSeo.img) {
            const ogImg = document.querySelector('meta[property="og:image"]');
            if (ogImg) ogImg.setAttribute('content', pageSeo.img);
          }
        }
      } catch(seoErr) {}
    }
  } catch(e) { /* Silently use static fallback */ }
}







