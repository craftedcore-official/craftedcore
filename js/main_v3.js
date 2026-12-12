// ===== CraftedCore - Main JavaScript =====

// ===== Image Protection (Anti-Download) =====
(function() {
  // Block right-click on images
  document.addEventListener('contextmenu', function(e) {
    if (e.target.tagName === 'IMG' || e.target.closest('.product-image-wrap, .prod-img-wrap, .hero-image-wrap')) {
      e.preventDefault();
      return false;
    }
  });

  // Block drag on images
  document.addEventListener('dragstart', function(e) {
    if (e.target.tagName === 'IMG') {
      e.preventDefault();
      return false;
    }
  });

  // Block Ctrl+S (save page) and Ctrl+U (view source) on product pages
  document.addEventListener('keydown', function(e) {
    if (e.ctrlKey && (e.key === 's' || e.key === 'S' || e.key === 'u' || e.key === 'U')) {
      e.preventDefault();
      return false;
    }
  });

  // Block long-press on mobile (prevents "Save Image" popup)
  let longPressTimer;
  document.addEventListener('touchstart', function(e) {
    if (e.target.tagName === 'IMG' || e.target.closest('.product-image-wrap, .prod-img-wrap')) {
      longPressTimer = setTimeout(function() {
        e.preventDefault();
      }, 500);
    }
  }, { passive: false });

  document.addEventListener('touchend', function() {
    clearTimeout(longPressTimer);
  });

  document.addEventListener('touchmove', function() {
    clearTimeout(longPressTimer);
  });
})();

// ===== Meta Pixel & Analytics Event Helper =====
window.ccTrackPixel = function(eventName, params, opts) {
  try {
    if (typeof window.ccTrackAnalyticsEvent === 'function') {
      window.ccTrackAnalyticsEvent(eventName, params || {});
    } else {
      window._ccPendingAnalyticsEvents = window._ccPendingAnalyticsEvents || [];
      window._ccPendingAnalyticsEvents.push({
        eventName,
        params: params || {},
        ts: new Date().toISOString()
      });
    }
  } catch (e) {}
  try {
    if (typeof window.fbq !== 'function') return;
    if (opts && opts.eventID) {
      window.fbq('track', eventName, params || {}, { eventID: opts.eventID });
    } else if (params && Object.keys(params).length > 0) {
      window.fbq('track', eventName, params);
    } else {
      window.fbq('track', eventName);
    }
  } catch (e) {}
};

// ===== Navbar Scroll Effect =====
const navbar = document.getElementById('navbar');
if (navbar) {
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });
}

function getOrCreateMenuOverlay() {
  let overlay = document.getElementById('mobileMenuOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'mobileMenuOverlay';
    overlay.className = 'mobile-menu-overlay';
    overlay.onclick = closeMenu;
    document.body.appendChild(overlay);
  }
  return overlay;
}

// ===== Mobile Menu Toggle =====
function toggleMenu() {
  const navLinks = document.getElementById('navLinks');
  const hamburger = document.getElementById('hamburger');
  const navbar = document.getElementById('navbar');
  if (!navLinks) return;

  navLinks.classList.toggle('open');
  const isOpen = navLinks.classList.contains('open');

  const overlay = getOrCreateMenuOverlay();
  if (isOpen) {
    overlay.classList.add('active');
  } else {
    overlay.classList.remove('active');
  }

  if (navbar) {
    if (isOpen) navbar.classList.add('menu-open');
    else navbar.classList.remove('menu-open');
  }

  // Removed body overflow lock to prevent mobile layout stuttering

  const spans = hamburger.querySelectorAll('span');
  if (isOpen) {
    spans[0].style.transform = 'translateY(7px) rotate(45deg)';
    spans[1].style.opacity = '0';
    spans[2].style.transform = 'translateY(-7px) rotate(-45deg)';
  } else {
    spans[0].style.transform = '';
    spans[1].style.opacity = '1';
    spans[2].style.transform = '';
  }
}

function closeMenu() {
  const navLinks = document.getElementById('navLinks');
  const hamburger = document.getElementById('hamburger');
  const navbar = document.getElementById('navbar');
  const overlay = document.getElementById('mobileMenuOverlay');
  
  if (navLinks) navLinks.classList.remove('open');
  if (navbar) navbar.classList.remove('menu-open');
  if (overlay) overlay.classList.remove('active');
  
  // Body overflow lock removed
  if (hamburger) {
    const spans = hamburger.querySelectorAll('span');
    spans[0].style.transform = '';
    spans[1].style.opacity = '1';
    spans[2].style.transform = '';
  }
}

// Close menu when clicking a link inside it
document.addEventListener('DOMContentLoaded', () => {
  const navLinks = document.querySelectorAll('.nav-links a');
  navLinks.forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Close menu when pressing Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });
});

// ===== Scroll Animations =====
function initScrollAnimations() {
  const fadeElements = document.querySelectorAll('.fade-in');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, index) => {
      if (entry.isIntersecting) {
        setTimeout(() => {
          entry.target.classList.add('visible');
        }, index * 80);
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  });

  fadeElements.forEach(el => observer.observe(el));
}

// ===== Product Filter (with Sub-categories) =====
function filterProducts(category) {
  const cards = document.querySelectorAll('.product-card[data-category]');
  const buttons = document.querySelectorAll('#filterTabs .filter-btn, #catGridBoxes .category-card-box');

  // Update active button
  buttons.forEach(btn => {
    btn.classList.remove('active');
    if (btn.dataset.filter === category && category !== 'all') {
      btn.classList.add('active');
    }
  });

  let uniqueTags = new Set();

  // Filter cards
  cards.forEach(card => {
    if (category === 'all' || card.dataset.category === category) {
      card.style.display = 'block';
      card.style.animation = 'fadeInUp 0.4s ease forwards';
      card.dataset.visible = 'true';
      // Extract tags
      const tags = (card.dataset.tags || '').split(',').map(t => t.trim()).filter(t => t);
      tags.forEach(t => { if (t) uniqueTags.add(t); });
    } else {
      card.style.display = 'none';
      card.dataset.visible = 'false';
    }
  });

  // Render Sub-filters (Tags)
  let subFilterCont = document.getElementById('subFilterTabs');
  if (!subFilterCont) {
    subFilterCont = document.createElement('div');
    subFilterCont.id = 'subFilterTabs';
    subFilterCont.className = 'filter-tabs sub-filter-tabs';
    subFilterCont.style.marginTop = '1rem';
    const mainTabs = document.getElementById('filterTabs') || document.getElementById('catGridBoxes');
    if (mainTabs) mainTabs.parentNode.insertBefore(subFilterCont, mainTabs.nextSibling);
  }

  if (uniqueTags.size > 0 && category !== 'all') {
    let subHtml = `<button class="filter-btn active" data-subfilter="all" onclick="filterSubProducts('all')">🌟 All in this category</button>`;
    Array.from(uniqueTags).forEach(tag => {
      // capitalize first letter
      const capTag = tag.charAt(0).toUpperCase() + tag.slice(1);
      subHtml += `<button class="filter-btn" data-subfilter="${tag}" onclick="filterSubProducts('${tag}')">✨ ${capTag}</button>`;
    });
    subFilterCont.innerHTML = subHtml;
    subFilterCont.style.display = 'flex';
  } else {
    if (subFilterCont) {
      subFilterCont.style.display = 'none';
      subFilterCont.innerHTML = '';
    }
  }

  // Auto-scroll removed as requested by user
}

function filterSubProducts(tag) {
  const cards = document.querySelectorAll('.product-card[data-visible="true"]');
  const subBtns = document.querySelectorAll('#subFilterTabs .filter-btn');

  subBtns.forEach(btn => {
    btn.classList.remove('active');
    if (btn.dataset.subfilter === tag) btn.classList.add('active');
  });

  cards.forEach(card => {
    if (tag === 'all') {
      card.style.display = 'block';
      card.style.animation = 'none'; // reset
      setTimeout(() => card.style.animation = 'fadeInUp 0.4s ease forwards', 10);
    } else {
      const pTags = (card.dataset.tags || '').split(',').map(t => t.trim().toLowerCase());
      if (pTags.includes(tag.toLowerCase())) {
        card.style.display = 'block';
        card.style.animation = 'none';
        setTimeout(() => card.style.animation = 'fadeInUp 0.4s ease forwards', 10);
      } else {
        card.style.display = 'none';
      }
    }
  });
}

// ===== Typing Effect for Hero =====
function initTypingEffect() {
  const heroTitle = document.querySelector('.hero-title');
  if (!heroTitle) return;

  // Add initial animation
  heroTitle.style.opacity = '0';
  heroTitle.style.transform = 'translateY(20px)';
  setTimeout(() => {
    heroTitle.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
    heroTitle.style.opacity = '1';
    heroTitle.style.transform = 'translateY(0)';
  }, 300);
}

// ===== Counter Animation for Stats =====
function animateCounter(el, target, duration = 1500) {
  let start = 0;
  const step = target / (duration / 16);

  const timer = setInterval(() => {
    start += step;
    if (start >= target) {
      el.textContent = target + (el.dataset.suffix || '');
      clearInterval(timer);
    } else {
      el.textContent = Math.floor(start) + (el.dataset.suffix || '');
    }
  }, 16);
}

function initCounters() {
  const stats = document.querySelectorAll('.stat-number');
  if (!stats.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const text = el.textContent;
        const number = parseInt(text.replace(/\D/g, ''));
        const suffix = text.replace(/[0-9]/g, '');
        el.dataset.suffix = suffix;
        // Slow down the counter to 3000ms (3 seconds) instead of 1500ms
        animateCounter(el, number, 3500);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.5 });

  stats.forEach(s => observer.observe(s));
}

// ===== Smooth Hover on Product Cards =====
function initProductCardEffects() {
  const cards = document.querySelectorAll('.product-card');
  cards.forEach(card => {
    card.addEventListener('mouseenter', () => {
      card.style.zIndex = '10';
    });
    card.addEventListener('mouseleave', () => {
      card.style.zIndex = '';
    });
  });
}

// ===== Gold Particle Effect on Hero =====
function createGoldParticles() {
  const hero = document.getElementById('hero');
  if (!hero) return;

  const colors = ['rgba(212, 175, 55,', 'rgba(200, 138, 88,', 'rgba(170, 135, 41,'];

  for (let i = 0; i < 20; i++) {
    const particle = document.createElement('div');
    const color = colors[Math.floor(Math.random() * colors.length)];
    particle.style.cssText = `
      position: absolute;
      width: ${Math.random() * 4 + 2}px;
      height: ${Math.random() * 4 + 2}px;
      background: ${color} ${Math.random() * 0.5 + 0.3});
      box-shadow: 0 0 10px ${color} 0.8);
      border-radius: 50%;
      left: ${Math.random() * 100}%;
      top: ${Math.random() * 100}%;
      animation: float ${Math.random() * 4 + 3}s ease-in-out infinite;
      animation-delay: ${Math.random() * 3}s;
      pointer-events: none;
      z-index: 0;
    `;
    hero.appendChild(particle);
  }
}

// ===== WhatsApp Button Pulse =====
function initWhatsAppPulse() {
  const waBtns = document.querySelectorAll('.btn-whatsapp');
  waBtns.forEach(btn => {
    btn.addEventListener('mouseenter', () => {
      btn.style.transform = 'translateY(-3px) scale(1.02)';
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

// ===== Dynamic Database Integration =====
async function loadDynamicProducts() {
  if (typeof Products === 'undefined') return;
  const productGrid = document.getElementById('productGrid');
  if (!productGrid) return;

  try {
    const products = await Products.getAll();
    if (!products || !products.length) return; // keep static fallback if DB empty
    const html = products.map(p => productCardHTML(p)).join('');
    productGrid.innerHTML = html;
    initProductCardEffects();
    injectSEOData(products);
    
    // Re-apply filter after dynamic load so sub-categories show up correctly
    setTimeout(() => {
      const urlParams = new URLSearchParams(window.location.search);
      const cat = urlParams.get('category');
      const currentActive = document.querySelector('#filterTabs .filter-btn.active');
      const activeFilter = cat || (currentActive ? currentActive.dataset.filter : 'all');
      if (typeof filterProducts === 'function') filterProducts(activeFilter);
    }, 100);
    
  } catch (e) {
    console.log('Using static fallback products');
  }
}

function injectSEOData(products) {
  const schemaList = products.map(p => ({
    "@type": "Product",
    "name": p.name,
    "image": p.image_url ? p.image_url.split(',')[0] : "https://craftedcore.in/images/og-hero.jpg",
    "description": p.description || p.name,
    "offers": {
      "@type": "Offer",
      "url": (typeof productSlugUrl === 'function') ? (window.location.origin + productSlugUrl(p)) : window.location.href,
      "priceCurrency": "INR",
      "price": p.price,
      "availability": "https://schema.org/InStock"
    }
  }));

  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.text = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ItemList",
    "itemListElement": schemaList.map((s, i) => ({
      "@type": "ListItem",
      "position": i + 1,
      "item": s
    }))
  });
  document.head.appendChild(script);
}

async function loadDynamicFeatured() {
  if (typeof Products === 'undefined') return;
  const featuredGrid = document.querySelector('#featured .product-grid');
  if (!featuredGrid) return;

  try {
    const products = await Products.getFeatured();
    if (!products || !products.length) return; // keep static fallback if DB empty
    const html = products.map(p => productCardHTML(p)).join('');
    featuredGrid.innerHTML = html;
    initProductCardEffects();
  } catch (e) {
    console.log('Using static fallback featured');
  }
}

async function loadDynamicCategories() {
  if (typeof Categories === 'undefined') return;
  const catSlider = document.getElementById('categorySlider');
  const filterTabs = document.getElementById('filterTabs');
  
  let cats = [];
  try {
    cats = await Categories.getAll();
  } catch(e) {
    console.log('Error fetching categories');
  }

  // Update filter tabs if they exist (usually on products.html)
  if (filterTabs) {
    let scs = [];
    try {
      const s = await SiteSettings.get('cc_subcats_list');
      if (s) scs = JSON.parse(s);
    } catch(e) {}
    
    const html = `<a href="#" onclick="filterProducts('all'); return false;" class="filter-btn active" data-filter="all">All</a>` 
      + cats.map(c => {
          let icon = c.emoji || '📦';
          if (icon.startsWith('http')) {
            icon = `<img src="${icon}" style="width:18px;height:18px;border-radius:50%;object-fit:cover;vertical-align:middle;display:inline-block;" />`;
          }
          return `<a href="#" onclick="filterProducts('${c.slug}'); return false;" class="filter-btn" data-filter="${c.slug}">${icon} ${c.name}</a>`;
        }).join('')
      + scs.map(c => `<a href="#" onclick="filterSubProducts('${c.slug}'); return false;" class="filter-btn" data-filter="${c.slug}">🏷️ ${c.name}</a>`).join('');
    filterTabs.innerHTML = html;
  }

  const catGridBoxes = document.getElementById('catGridBoxes');
  if (catGridBoxes) {
    const activeCat = (typeof resolveCategorySlugFromLocation === 'function')
      ? resolveCategorySlugFromLocation()
      : new URLSearchParams(window.location.search).get('category');

    const html = `<a href="/products.html" class="category-card-box ${activeCat === 'all' ? 'active' : ''}" data-filter="all">
        <div class="cat-icon">🌟</div>
        <div class="cat-name">All Products</div>
      </a>` 
      + cats.map(c => {
          let icon = c.emoji || '📦';
          if (icon.startsWith('http')) {
            icon = `<img src="${icon}" />`;
          }
          const catHref = (typeof categorySlugUrl === 'function') ? categorySlugUrl(c.slug) : `/category/${encodeURIComponent(c.slug)}`;
          return `<a href="${catHref}" class="category-card-box ${activeCat === c.slug ? 'active' : ''}" data-filter="${c.slug}">
            <div class="cat-icon">${icon}</div>
            <div class="cat-name">${c.name}</div>
          </a>`;
        }).join('');
    catGridBoxes.innerHTML = html;
  }

  // Update footer categories
  const footerCatList = document.getElementById('footer-categories-list');
  if (footerCatList && cats.length > 0) {
    const html = `<li><a href="/products.html">All Products</a></li>` 
      + cats.map(c => {
          const catHref = (typeof categorySlugUrl === 'function') ? categorySlugUrl(c.slug) : `/category/${encodeURIComponent(c.slug)}`;
          return `<li><a href="${catHref}">${c.name}</a></li>`;
        }).join('');
    footerCatList.innerHTML = html;
  }

  // Update slider if it exists (on index.html) — Marquee style
  if (catSlider) {
    // Build category card HTML
    function buildCatCard(c) {
      let visualHtml;
      if (c.emoji && c.emoji.startsWith('http')) {
        visualHtml = `<img src="${c.emoji}" alt="${c.name}" class="cat-card-img" onerror="this.outerHTML='<div class=\\'cat-card-emoji\\'>📦</div>'" />`;
      } else {
        visualHtml = `<div class="cat-card-emoji">${c.emoji || '📦'}</div>`;
      }
      const catHref = (typeof categorySlugUrl === 'function') ? categorySlugUrl(c.slug) : `/category/${encodeURIComponent(c.slug)}`;
      return `<a href="${catHref}" class="cat-card">
        ${visualHtml}
        <div class="cat-card-name">${c.name}</div>
      </a>`;
    }

    let allCards = [];
    if (cats.length > 0) {
      allCards = cats.map(c => buildCatCard(c));
    } else {
      // Fallback if no categories exist
      allCards.push(`<a href="/products.html" class="cat-card">
        <div class="cat-card-emoji">✨</div>
        <div class="cat-name">Custom Design</div>
      </a>`);
    }
    
    // Add "View All" card
    allCards.push(`<a href="/products.html" class="cat-card">
      <div class="cat-card-emoji" style="border-color: var(--gold); box-shadow: 0 0 20px rgba(212,175,55,0.15);">🛍️</div>
      <div class="cat-card-name">View All</div>
    </a>`);

    // Duplicate cards for seamless infinite marquee loop (Triple for safe drag in both directions)
    const singleSet = allCards.join('');
    catSlider.innerHTML = singleSet + singleSet + singleSet;

    // JS-based Draggable Auto-Scroll
    const wrapper = catSlider.parentElement;
    wrapper.style.cursor = 'grab';
    
    let isDown = false;
    let startX;
    let scrollLeft;
    let isAutoScrolling = true;
    let preventClick = false;

    // Mouse Events
    wrapper.addEventListener('mousedown', (e) => {
      isDown = true;
      isAutoScrolling = false;
      wrapper.style.cursor = 'grabbing';
      startX = e.pageX - wrapper.offsetLeft;
      scrollLeft = wrapper.scrollLeft;
      preventClick = false;
    });
    wrapper.addEventListener('mouseleave', () => {
      isDown = false;
      wrapper.style.cursor = 'grab';
      isAutoScrolling = true;
    });
    wrapper.addEventListener('mouseup', () => {
      isDown = false;
      wrapper.style.cursor = 'grab';
      isAutoScrolling = true;
    });
    wrapper.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - wrapper.offsetLeft;
      const walk = (x - startX) * 1.5; // scroll speed multiplier
      wrapper.scrollLeft = scrollLeft - walk;
      if (Math.abs(walk) > 5) preventClick = true;
    });

    // Touch Events
    wrapper.addEventListener('touchstart', (e) => {
      isDown = true;
      isAutoScrolling = false;
      startX = e.touches[0].pageX - wrapper.offsetLeft;
      scrollLeft = wrapper.scrollLeft;
      preventClick = false;
    }, { passive: true });
    wrapper.addEventListener('touchend', () => {
      isDown = false;
      isAutoScrolling = true;
    });
    wrapper.addEventListener('touchmove', (e) => {
      if (!isDown) return;
      const x = e.touches[0].pageX - wrapper.offsetLeft;
      const walk = (x - startX) * 1.5;
      wrapper.scrollLeft = scrollLeft - walk;
      if (Math.abs(walk) > 5) preventClick = true;
    }, { passive: true });

    // Prevent links if dragged
    wrapper.addEventListener('click', (e) => {
      if (preventClick) e.preventDefault();
    });

    // Pause auto-scroll on hover
    wrapper.addEventListener('mouseenter', () => { if (!isDown) isAutoScrolling = false; });
    wrapper.addEventListener('mouseleave', () => { isAutoScrolling = true; });

    // Auto Scroll Loop
    let speed = 1; // Auto scroll speed
    
    function autoScroll() {
      if (isAutoScrolling) {
        wrapper.scrollLeft += speed;
      }
      
      const totalWidth = catSlider.scrollWidth;
      const setWidth = totalWidth / 3;
      
      // Reset logic for infinite loop
      if (wrapper.scrollLeft >= setWidth * 2) {
        wrapper.scrollLeft -= setWidth;
        if (isDown) scrollLeft -= setWidth; // Adjust drag origin
      } else if (wrapper.scrollLeft <= 0) {
        wrapper.scrollLeft += setWidth;
        if (isDown) scrollLeft += setWidth; // Adjust drag origin
      }
      
      requestAnimationFrame(autoScroll);
    }
    
    // Init state
    requestAnimationFrame(autoScroll);
    
    // Give it a tiny delay to ensure DOM is rendered before setting initial scroll
    setTimeout(() => {
      wrapper.scrollLeft = catSlider.scrollWidth / 3;
    }, 50);
  }
}

async function loadDynamicReviews() {
  if (typeof Reviews === 'undefined') return;
  const reviewGrid = document.querySelector('.testimonial-grid');
  if (!reviewGrid) return;
  try {
    const rvs = await Reviews.getAll();
    if (!rvs || !rvs.length) return;
    const activeRvs = rvs.filter(r => r.is_active);
    if (!activeRvs.length) return;

    const html = activeRvs.map(r => `
        <div class="testimonial-card">
          <div class="stars">${'★'.repeat(r.rating||5)}</div>
          <p class="testimonial-text">"${r.review_text}"</p>
          <div class="testimonial-author">
            <div class="author-avatar">${r.author_name.charAt(0).toUpperCase()}</div>
            <div>
              <div class="author-name">${r.author_name}</div>
              <div class="author-location">${r.location||''}</div>
            </div>
          </div>
        </div>`).join('');
    reviewGrid.innerHTML = html;
  } catch(e) {}
}

// ===== Delivery Zones (Pincode-based) =====
const DELIVERY_ZONES = [
  { label: 'Gujarat', prefixes: ['36','37','38','39'], charge: 40, days: 2 },
  { label: 'Rajasthan', prefixes: ['30','31','32','33','34'], charge: 80, days: 4 },
  { label: 'Madhya Pradesh', prefixes: ['45','46','47','48'], charge: 80, days: 4 },
  { label: 'Maharashtra', prefixes: ['40','41','42','43','44'], charge: 80, days: 4 },
];
const DEFAULT_DELIVERY = { label: 'Rest of India', charge: 120, days: 7 };
const FREE_DELIVERY_THRESHOLD = 1999;
const UPI_ID = '8320979383@ibl';
const UPI_NAME = 'CraftedCore';

function getDeliveryInfo(pincode) {
  const prefix = (pincode || '').trim().substring(0, 2);
  if (!prefix || prefix.length < 2 || !/^\d{6}$/.test((pincode||'').trim())) return null;
  for (const zone of DELIVERY_ZONES) {
    if (zone.prefixes.includes(prefix)) return zone;
  }
  return DEFAULT_DELIVERY;
}

// Store current draft order info & visitor lead profile
const CC_DRAFT_ID_KEY = 'cc_active_draft_order_id';
const CC_CHECKOUT_FORM_KEY = 'cc_checkout_form';
const CC_VISITOR_NAME_KEY = 'cc_visitor_name';
const CC_VISITOR_PHONE_KEY = 'cc_visitor_phone';

function normalizePhone10(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^\d{10}$/.test(d) ? d : '';
}

function getVisitorProfile() {
  try {
    return {
      name: (localStorage.getItem(CC_VISITOR_NAME_KEY) || '').trim(),
      phone: normalizePhone10(localStorage.getItem(CC_VISITOR_PHONE_KEY) || '')
    };
  } catch (e) {
    return { name: '', phone: '' };
  }
}

function saveVisitorProfile(name, phone) {
  try {
    const cleanPhone = normalizePhone10(phone);
    if (cleanPhone) localStorage.setItem(CC_VISITOR_PHONE_KEY, cleanPhone);
    if (name && String(name).trim()) localStorage.setItem(CC_VISITOR_NAME_KEY, String(name).trim());
  } catch (e) {}
}

function getActiveDraftOrderId() {
  if (currentDraftOrderId && currentDraftOrderId !== 'NEW') return currentDraftOrderId;
  try {
    const stored = sessionStorage.getItem(CC_DRAFT_ID_KEY);
    if (stored && stored !== 'NEW') {
      const parsed = /^\d+$/.test(stored) ? parseInt(stored, 10) : stored;
      currentDraftOrderId = parsed;
      return parsed;
    }
  } catch (e) {}
  return null;
}

function setActiveDraftOrderId(id) {
  currentDraftOrderId = (id && id !== 'NEW') ? id : null;
  try {
    if (currentDraftOrderId) sessionStorage.setItem(CC_DRAFT_ID_KEY, String(currentDraftOrderId));
    else sessionStorage.removeItem(CC_DRAFT_ID_KEY);
  } catch (e) {}
}

function getSessionSourceSummary() {
  try {
    const raw = sessionStorage.getItem('cc_session_attr');
    if (!raw) return '';
    const attr = JSON.parse(raw);
    const bits = [];
    if (attr.source) bits.push(attr.source);
    if (attr.utm_campaign) bits.push(`campaign: ${attr.utm_campaign}`);
    else if (attr.source_detail && attr.source_detail !== attr.source) bits.push(attr.source_detail);
    return bits.join(' / ');
  } catch (e) {
    return '';
  }
}

let currentDraftOrderId = null;
let currentDraftWaMsg = '';
let currentDraftDelivery = null;
let currentDraftCouponInfo = null;
let currentDraftPixelData = null;
let _draftSaveTimer = null;
let _draftSaveQueue = Promise.resolve();
let _lastDraftSignature = '';

// ===== Shopping Cart Logic =====
let shoppingCart = JSON.parse(localStorage.getItem('cc_cart')) || [];

function saveCart() {
  localStorage.setItem('cc_cart', JSON.stringify(shoppingCart));
  updateCartUI();
}

let currentQVProduct = null;

async function openQuickView(id) {
  if (typeof Products === 'undefined') return;
  const prods = await Products.getAll();
  const p = prods.find(x => x.id === id);
  if (!p) return;

  window.ccTrackPixel('ViewContent', {
    content_ids: [String(p.id)],
    content_name: p.name || '',
    content_category: p.category_name || p.category_slug || '',
    content_type: 'product',
    value: parseFloat(p.price) || 0,
    currency: 'INR'
  });
  
  currentQVProduct = p;
  document.getElementById('qvTitle').textContent = p.category_name || 'Options';
  
  if (p.badge) {
    const qbC = document.getElementById('qvBadgeCont');
    if (qbC) { qbC.style.display = 'block'; document.getElementById('qvBadge').textContent = p.badge; }
  } else {
    const qbC = document.getElementById('qvBadgeCont');
    if (qbC) qbC.style.display = 'none';
  }
  
  document.getElementById('qvImg').src = p.image_url ? p.image_url.split(',')[0] : '/images/product_mug.jpg';
  document.getElementById('qvName').textContent = p.name;
  document.getElementById('qvDesc').textContent = p.description || '';
  window.qvOriginalPrice = (typeof getProductOriginalPrice === 'function') ? getProductOriginalPrice(p, p.price) : null;
  renderQvPrice(parseFloat(p.price) || 0);
  
  const colorWrap = document.getElementById('qvColorWrap');
  const colorsDiv = document.getElementById('qvColors');
  colorsDiv.innerHTML = '';
  if (p.colors && p.colors.trim() !== '') {
    const colors = p.colors.split(',').map(c => c.trim()).filter(c => c);
    if (colors.length > 0) {
      colors.forEach((c, i) => {
        colorsDiv.innerHTML += `<button class="color-btn ${i===0?'active':''}" onclick="selColor(this)">${c}</button>`;
      });
      colorWrap.style.display = 'block';
    } else colorWrap.style.display = 'none';
  } else {
    colorWrap.style.display = 'none';
  }

  const custWrap = document.getElementById('qvCustWrap');
  const custsDiv = document.getElementById('qvCusts');
  custsDiv.innerHTML = '';
  let hasCust = false;
  if (p.customizations) {
    try {
      let opts = [];
      const c = JSON.parse(p.customizations);
      if (c.options) opts = opts.concat(c.options.split(',').map(x=>x.trim()).filter(x=>x));
      if (c.name_engrave) opts.push('Name Engrave');
      if (c.photo_engrave) opts.push('Photo Engrave');
      if (c.uvdtf_name) opts.push('UVDTF Name');
      if (c.uvdtf_photo) opts.push('UVDTF Photo');
      
      window.qvBasePrice = parseFloat(p.price) || 0;
      if (opts.length > 0) {
        hasCust = true;
        opts.forEach(o => {
          let extra = 0;
          const match = o.match(/\(\+\s*(\d+(\.\d+)?)\)/);
          if (match) extra = parseFloat(match[1]);
          custsDiv.innerHTML += `<label class="cust-label"><input type="checkbox" value="${o}" data-price="${extra}" onchange="updateQvPrice()" /> ${o}</label>`;
        });
      }
    } catch(e) {}
  }
  custWrap.style.display = hasCust ? 'block' : 'none';

  document.getElementById('qvBtn').onclick = () => confirmAddToCart();
  document.getElementById('qvModal').classList.add('open');
}

function renderQvPrice(total) {
  const el = document.getElementById('qvPrice');
  if (!el) return;
  const orig = window.qvOriginalPrice;
  if (orig && orig > total) {
    const pct = (typeof getDiscountPercent === 'function') ? getDiscountPercent(orig, total) : Math.round(((orig - total) / orig) * 100);
    el.innerHTML = `₹${total} <span style="font-size:0.85rem;text-decoration:line-through;color:var(--text-muted);font-weight:400;margin-left:0.35rem;">₹${orig}</span>${pct > 0 ? ` <span style="font-size:0.72rem;font-weight:800;padding:0.15rem 0.45rem;border-radius:999px;background:rgba(37,211,102,0.14);color:#25D366;border:1px solid rgba(37,211,102,0.35);margin-left:0.3rem;">${pct}% OFF</span>` : ''}`;
  } else {
    el.textContent = `₹${total}`;
  }
}

function updateQvPrice() {
  let total = window.qvBasePrice || 0;
  document.querySelectorAll('#qvCusts input:checked').forEach(cb => {
    total += parseFloat(cb.getAttribute('data-price')) || 0;
  });
  renderQvPrice(total);
}

function selColor(btn) {
  document.querySelectorAll('#qvColors .color-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  
  const c = btn.textContent;
  if (currentQVProduct) {
    let cust = {};
    try { if (currentQVProduct.customizations) cust = JSON.parse(currentQVProduct.customizations); } catch(e){}
    const cmap = cust.image_colors || {};
    let urls = currentQVProduct.image_url ? currentQVProduct.image_url.split(',').map(u=>u.trim()).filter(u=>u) : [];
    for (let i = 0; i < urls.length; i++) {
      if (cmap[urls[i]] === c) {
        document.getElementById('qvImg').src = urls[i];
        break;
      }
    }
  }
}

function closeQV() {
  document.getElementById('qvModal').classList.remove('open');
}

function confirmAddToCart() {
  if (!currentQVProduct) return;
  const p = currentQVProduct;
  
  let color = '';
  const activeColor = document.querySelector('#qvColors .color-btn.active');
  if (activeColor) color = activeColor.textContent;
  
  let custs = [];
  let extraPrice = 0;
  document.querySelectorAll('#qvCusts input:checked').forEach(cb => {
    custs.push(cb.value);
    extraPrice += parseFloat(cb.getAttribute('data-price')) || 0;
  });
  
  const finalPrice = (parseFloat(p.price) || 0) + extraPrice;
  
  let custObj = {};
  try { if (p.customizations) custObj = JSON.parse(p.customizations); } catch(e){}
  const cmap = custObj.image_colors || {};
  let urls = p.image_url ? p.image_url.split(',').map(u=>u.trim()).filter(u=>u) : [];
  let cartImg = urls.length > 0 ? urls[0] : '';
  if (color) {
    for (let i = 0; i < urls.length; i++) {
      if (cmap[urls[i]] === color) {
        cartImg = urls[i];
        break;
      }
    }
  }
  
  const cartItemId = `${p.id}-${color}-${custs.join('-')}`;
  const existing = shoppingCart.find(item => item.cartItemId === cartItemId);
  if (existing) {
    existing.qty += 1;
  } else {
    shoppingCart.push({ 
      id: p.id, 
      cartItemId,
      name: p.name, 
      price: finalPrice, 
      img: cartImg, 
      qty: 1,
      color,
      custs
    });
  }
  saveCart();
  window.ccTrackPixel('AddToCart', {
    content_ids: [String(p.id)],
    content_name: p.name || '',
    content_category: p.category_name || p.category_slug || '',
    content_type: 'product',
    value: finalPrice,
    currency: 'INR'
  });
  closeQV();
  toggleCartDrawer(true);
  showToast('🛒 Added to Cart!');
}

function removeFromCart(index) {
  shoppingCart.splice(index, 1);
  saveCart();
}

function changeQty(index, delta) {
  if (shoppingCart[index]) {
    shoppingCart[index].qty += delta;
    if (shoppingCart[index].qty <= 0) {
      shoppingCart.splice(index, 1);
    }
    saveCart();
  }
}

function toggleCartDrawer(show) {
  const overlay = document.getElementById('cartOverlay');
  const drawer = document.getElementById('cartDrawer');
  if (!overlay || !drawer) return;
  
  if (show) {
    overlay.classList.add('active');
    drawer.classList.add('active');
    updateCartUI();
  } else {
    overlay.classList.remove('active');
    drawer.classList.remove('active');
  }
}

// ===== Coupon & Promo Code Logic =====
window._appliedCoupon = null;
window._publicCouponsCache = null;
window._publicCouponsPromise = null;
window._couponModes = { CRAFTED10: 'once_per_customer' };
window._upsellProductsCache = null;
window._upsellProductsPromise = null;

function isOncePerCustomerCoupon(code) {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) return false;
  const mode = (window._couponModes || {})[clean];
  if (mode) return mode === 'once_per_customer';
  return clean === 'CRAFTED10';
}

function loadPublicCouponsData() {
  if (window._publicCouponsCache) return Promise.resolve(window._publicCouponsCache);
  if (window._publicCouponsPromise) return window._publicCouponsPromise;
  if (typeof Coupons === 'undefined') return Promise.resolve([]);
  window._publicCouponsPromise = Promise.all([
    Coupons.getAll().catch(() => []),
    (typeof Coupons.getModeMap === 'function') ? Coupons.getModeMap().catch(() => ({ CRAFTED10: 'once_per_customer' })) : Promise.resolve({ CRAFTED10: 'once_per_customer' })
  ]).then(([list, modes]) => {
    window._couponModes = Object.assign({ CRAFTED10: 'once_per_customer' }, modes || {});
    window._publicCouponsCache = Array.isArray(list) ? list : [];
    if (document.getElementById('cartDrawer')) updateCartUI();
    renderCheckoutPromoChip();
    updateProductOfferBoxes();
    return window._publicCouponsCache;
  }).catch(() => {
    window._publicCouponsCache = [];
    return [];
  });
  return window._publicCouponsPromise;
}

function getFeaturedFirstOrderCoupon() {
  const list = Array.isArray(window._publicCouponsCache) ? window._publicCouponsCache : [];
  const activeOnce = list.filter(c => c && c.is_active && isOncePerCustomerCoupon(c.code));
  if (!activeOnce.length) return null;
  return activeOnce.find(c => String(c.code || '').toUpperCase() === 'CRAFTED10') || activeOnce[0];
}

function copyPromoCode(code) {
  const clean = String(code || 'CRAFTED10').trim().toUpperCase();
  const finishCopy = () => {
    if (typeof shoppingCart !== 'undefined' && shoppingCart.length > 0 && !window._appliedCoupon && !isCouponLocallyUsed(clean)) {
      applyCouponCode(clean);
      toggleCartDrawer(true);
    } else {
      showToast(`🎟️ Code ${clean} copied! 10% OFF on your 1st order.`);
    }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(clean).then(finishCopy).catch(finishCopy);
  } else {
    try {
      const ta = document.createElement('textarea');
      ta.value = clean;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch(e) {}
    finishCopy();
  }
}

function toggleManualCouponBox() {
  const wrap = document.getElementById('cartCouponManualWrap');
  if (!wrap) return;
  const hidden = wrap.style.display === 'none';
  wrap.style.display = hidden ? 'block' : 'none';
  if (hidden) {
    const inp = document.getElementById('cartCouponInput');
    if (inp) inp.focus();
  }
}

function loadCartUpsellProducts(remainingForFree) {
  if (window._upsellProductsCache) {
    renderCartUpsells(remainingForFree);
    return;
  }
  if (window._upsellProductsPromise || typeof Products === 'undefined') return;
  window._upsellProductsPromise = Products.getAll().then(list => {
    window._upsellProductsCache = Array.isArray(list) ? list : [];
    const curSub = shoppingCart.reduce((s, i) => s + i.price * i.qty, 0);
    const rem = Math.max(0, FREE_DELIVERY_THRESHOLD - curSub);
    if (curSub > 0 && rem > 0) renderCartUpsells(rem);
  }).catch(() => {
    window._upsellProductsCache = [];
  });
}

function quickAddUpsell(prodId) {
  const prods = window._upsellProductsCache || [];
  const p = prods.find(x => x.id === prodId);
  if (!p) return;
  const urls = p.image_url ? p.image_url.split(',').map(u => u.trim()).filter(Boolean) : [];
  addToCart({
    id: p.id,
    name: p.name,
    price: parseFloat(p.price) || 0,
    img: urls[0] || '/images/product_mug.jpg',
    qty: 1,
    color: null,
    custs: []
  });
  showToast(`🛍️ Added ${p.name} to cart!`);
}

function renderCartUpsells(remainingForFree) {
  const wrap = document.getElementById('cartUpsellWrap');
  if (!wrap || !Array.isArray(window._upsellProductsCache) || remainingForFree <= 0) return;
  const inCartIds = new Set(shoppingCart.map(i => Number(i.id)));
  const candidates = window._upsellProductsCache
    .filter(p => p && !inCartIds.has(Number(p.id)) && parseFloat(p.price) > 0)
    .sort((a, b) => {
      const aFit = a.price <= remainingForFree + 250 ? 0 : 1;
      const bFit = b.price <= remainingForFree + 250 ? 0 : 1;
      if (aFit !== bFit) return aFit - bFit;
      return Math.abs(a.price - remainingForFree) - Math.abs(b.price - remainingForFree);
    })
    .slice(0, 3);

  if (!candidates.length) {
    wrap.innerHTML = '';
    return;
  }

  const cards = candidates.map(p => {
    const img = p.image_url ? p.image_url.split(',')[0].trim() : '/images/product_mug.jpg';
    const pHref = (typeof productSlugUrl === 'function') ? productSlugUrl(p) : `/product.html?id=${p.id}`;
    const hasColors = p.colors && p.colors.trim() !== '';
    const isTee = String(p.category_slug || '').toLowerCase().includes('tee');
    let hasCust = false;
    try {
      if (p.customizations) {
        const c = JSON.parse(p.customizations);
        hasCust = Boolean((c.options && c.options.trim()) || c.name_engrave || c.photo_engrave || c.uvdtf_name || c.uvdtf_photo);
      }
    } catch(e) {}
    const actionBtn = (!hasColors && !hasCust && !isTee)
      ? `<button type="button" class="cart-upsell-btn" onclick="quickAddUpsell(${p.id})">+ Add</button>`
      : `<a href="${pHref}" class="cart-upsell-btn" onclick="toggleCartDrawer(false)">View</a>`;
    return `
      <div class="cart-upsell-card">
        <a href="${pHref}" class="cart-upsell-thumb" onclick="toggleCartDrawer(false)">
          <img src="${img}" alt="${escapeHtml(p.name)}" loading="lazy" />
        </a>
        <div class="cart-upsell-info">
          <a href="${pHref}" class="cart-upsell-name" onclick="toggleCartDrawer(false)">${escapeHtml(p.name)}</a>
          <div class="cart-upsell-price">₹${p.price}</div>
        </div>
        ${actionBtn}
      </div>
    `;
  }).join('');

  wrap.innerHTML = `
    <div class="cart-upsell-box">
      <div class="cart-upsell-hdr">✨ Add ₹${remainingForFree} more to unlock <b>FREE Delivery</b></div>
      <div class="cart-upsell-list">${cards}</div>
    </div>
  `;
}

function updateProductOfferBoxes() {
  const pgCodeBtn = document.getElementById('pgPromoApplyBtn');
  if (!pgCodeBtn) return;
  const promo = getFeaturedFirstOrderCoupon();
  const pgBox = document.getElementById('pgOfferBox');
  if (!promo) {
    const couponRow = document.getElementById('pgPromoRow');
    if (couponRow) couponRow.style.display = 'none';
    if (pgBox) pgBox.dataset.promoCode = '';
    return;
  }
  const couponRow = document.getElementById('pgPromoRow');
  if (couponRow) couponRow.style.display = 'flex';
  const lbl = document.getElementById('pgPromoLabel');
  if (lbl) lbl.innerHTML = `<b>1st Order Offer:</b> Code <span class="pg-promo-code">${promo.code}</span> for <b>${promo.discount_percent}% OFF</b> <small>(1x per customer)</small>`;
  pgCodeBtn.setAttribute('onclick', `copyPromoCode('${promo.code}')`);
}

function isCouponLocallyUsed(code) {
  try {
    const used = JSON.parse(localStorage.getItem('cc_used_coupons') || '[]');
    return used.includes((code || '').toUpperCase().trim());
  } catch(e) { return false; }
}

async function markCouponAsUsed(couponId, code) {
  const cleanCode = (code || '').toUpperCase().trim();
  if (!cleanCode) return;
  try {
    const used = JSON.parse(localStorage.getItem('cc_used_coupons') || '[]');
    if (!used.includes(cleanCode)) {
      used.push(cleanCode);
      localStorage.setItem('cc_used_coupons', JSON.stringify(used));
    }
  } catch(e) {}

  // Only single_use_global coupons deactivate for all users; 1st-order coupons like CRAFTED10 stay active for other new customers
  try {
    if (couponId && typeof Coupons !== 'undefined' && !isOncePerCustomerCoupon(cleanCode)) {
      await Coupons.update(couponId, { is_active: false });
      window._publicCouponsCache = null;
    }
  } catch(e) {
    console.warn('Coupon deactivation error:', e);
  }
}

async function applyCouponCode(codeParam) {
  const inputEl = document.getElementById('cartCouponInput');
  const msgEl = document.getElementById('cartCouponFeedback');
  const foMsg = document.getElementById('foCouponMsg');
  const code = (codeParam || (inputEl ? inputEl.value : '')).trim().toUpperCase();
  
  const showFeedback = (text, isError) => {
    const color = isError ? '#ff5555' : '#25D366';
    if (msgEl) {
      msgEl.innerHTML = `<span style="color:${color};font-weight:600;">${text}</span>`;
      msgEl.style.display = 'block';
    }
    if (foMsg) {
      foMsg.innerHTML = `<span style="color:${color};font-weight:600;">${text}</span>`;
      foMsg.style.display = 'block';
    }
  };
  
  if (!code) {
    showFeedback('Please enter a coupon code.', true);
    return;
  }
  
  if (isCouponLocallyUsed(code)) {
    showFeedback(`⚠️ ${code} aap pehle hi use kar chuke hain (1-time per customer limit).`, true);
    showToast('⚠️ Coupon already used once!');
    return;
  }

  const foPhoneEl = document.getElementById('foPhone');
  const typedPhone = foPhoneEl ? foPhoneEl.value.replace(/\D/g, '') : '';
  if (typedPhone.length >= 10 && isOncePerCustomerCoupon(code) && typeof Orders !== 'undefined' && typeof Orders.hasPhoneUsedCoupon === 'function') {
    const alreadyPhone = await Orders.hasPhoneUsedCoupon(typedPhone, code);
    if (alreadyPhone) {
      await markCouponAsUsed(null, code);
      showFeedback(`⚠️ ${code} is WhatsApp number par pehle hi use ho chuka hai (1-time limit).`, true);
      showToast('⚠️ Coupon already used on this number!');
      updateCartUI();
      return;
    }
  }
  
  showFeedback('Checking coupon...', false);
  
  try {
    const coupon = await Coupons.findByCode(code);
    if (!coupon) {
      showFeedback('❌ Invalid coupon code.', true);
      return;
    }
    
    if (!coupon.is_active) {
      showFeedback('⚠️ Yeh coupon code abhi active nahi hai.', true);
      showToast('⚠️ Coupon is currently inactive!');
      return;
    }
    
    window._appliedCoupon = coupon;
    if (inputEl) inputEl.value = coupon.code;
    const foInput = document.getElementById('foCouponInput');
    if (foInput) foInput.value = coupon.code;
    
    showFeedback(`🎉 Coupon ${coupon.code} applied! (${coupon.discount_percent}% OFF)`, false);
    showToast(`🎉 ${coupon.code} Applied (${coupon.discount_percent}% OFF)!`);
    
    updateCartUI();
    if (typeof renderCheckoutPromoChip === 'function') renderCheckoutPromoChip();
    if (typeof updateDeliveryPreview === 'function') updateDeliveryPreview();
    
  } catch(e) {
    showFeedback('Error checking coupon. Please try again.', true);
  }
}

function removeAppliedCoupon() {
  window._appliedCoupon = null;
  const inputEl = document.getElementById('cartCouponInput');
  if (inputEl) inputEl.value = '';
  const foInput = document.getElementById('foCouponInput');
  if (foInput) foInput.value = '';
  const msgEl = document.getElementById('cartCouponFeedback');
  if (msgEl) msgEl.style.display = 'none';
  const foMsg = document.getElementById('foCouponMsg');
  if (foMsg) foMsg.style.display = 'none';
  
  showToast('Coupon removed');
  updateCartUI();
  if (typeof renderCheckoutPromoChip === 'function') renderCheckoutPromoChip();
  if (typeof updateDeliveryPreview === 'function') updateDeliveryPreview();
}

function applyCheckoutCoupon() {
  const foInput = document.getElementById('foCouponInput');
  const code = foInput ? foInput.value.trim() : '';
  applyCouponCode(code);
}

function renderCheckoutPromoChip() {
  const chip = document.getElementById('foPromoQuickChip');
  if (!chip) return;
  const promo = getFeaturedFirstOrderCoupon();
  if (!promo || (window._appliedCoupon && String(window._appliedCoupon.code).toUpperCase() === promo.code.toUpperCase())) {
    chip.style.display = 'none';
    chip.innerHTML = '';
    return;
  }
  if (isCouponLocallyUsed(promo.code)) {
    chip.style.display = 'block';
    chip.innerHTML = `<span style="font-size:0.78rem;color:#999;">✓ 1st Order offer <b>${promo.code}</b> already redeemed on this device</span>`;
    return;
  }
  const itemsTotal = shoppingCart.reduce((s, i) => s + i.price * i.qty, 0);
  const est = Math.round(itemsTotal * (promo.discount_percent / 100));
  chip.style.display = 'block';
  chip.innerHTML = `
    <button type="button" onclick="applyCouponCode('${promo.code}')" class="fo-promo-chip-btn">
      <span>🎟️ Tap to Apply <b>${promo.code}</b> (${promo.discount_percent}% OFF${est > 0 ? ' • Save ₹' + est : ''})</span>
      <span class="fo-promo-tag">1ST ORDER • 1x USE</span>
    </button>
  `;
}

function updateCartUI() {
  if (typeof updateNavCartBadge === 'function') updateNavCartBadge();
  if (!window._publicCouponsCache && !window._publicCouponsPromise) loadPublicCouponsData();
  const badge = document.getElementById('cartBadge');
  const body = document.getElementById('cartBody');
  const totalEl = document.getElementById('cartTotal');
  const checkoutBtn = document.getElementById('cartCheckoutBtn');
  const freeBanner = document.getElementById('cartFreeShippingBanner');
  
  if (!badge || !body) return;
  
  const totalItems = shoppingCart.reduce((sum, item) => sum + item.qty, 0);
  badge.textContent = totalItems;
  badge.style.display = totalItems > 0 ? 'flex' : 'none';
  const promo = getFeaturedFirstOrderCoupon();
  
  if (shoppingCart.length === 0) {
    window._appliedCoupon = null;
    if (freeBanner) {
      const promoLine = (promo && !isCouponLocallyUsed(promo.code))
        ? `<div class="free-shipping-promo-sub">🎟️ 1st Order? Use code <b class="promo-code-chip" onclick="copyPromoCode('${promo.code}')">${promo.code}</b> for <b>${promo.discount_percent}% OFF</b> (1-time use)</div>`
        : '';
      freeBanner.innerHTML = `
        <div class="free-shipping-bar-wrap">
          <div class="free-shipping-text">🚚 <span><b>FREE Delivery</b> across India on orders above <b>₹${FREE_DELIVERY_THRESHOLD}</b>!</span></div>
          ${promoLine}
        </div>
      `;
    }
    body.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">🛒</div>
        <p>Your cart is empty.</p>
        <button class="btn btn-primary" style="margin-top:1rem;" onclick="toggleCartDrawer(false)">Continue Shopping</button>
      </div>`;
    if (totalEl) totalEl.textContent = '₹0';
    if (checkoutBtn) checkoutBtn.disabled = true;
    const subRow = document.getElementById('cartSubtotalRow');
    const discRow = document.getElementById('cartDiscountRow');
    const delRow = document.getElementById('cartDeliveryRow');
    const savRow = document.getElementById('cartSavingsRow');
    const cBox = document.getElementById('cartCouponBox');
    if (subRow) subRow.style.display = 'none';
    if (discRow) discRow.style.display = 'none';
    if (delRow) delRow.style.display = 'none';
    if (savRow) savRow.style.display = 'none';
    if (cBox) cBox.style.display = 'none';
    return;
  }
  
  if (checkoutBtn) checkoutBtn.disabled = false;
  
  let html = '';
  let subtotal = 0;
  
  shoppingCart.forEach((item, index) => {
    const itemTotal = item.price * item.qty;
    subtotal += itemTotal;
    
    let optionsHtml = '';
    if (item.size) optionsHtml += `<div style="font-size:0.8rem;color:var(--copper-light);">Size: ${item.size}</div>`;
    if (item.color) optionsHtml += `<div style="font-size:0.8rem;color:var(--gold);">Color: ${item.color}</div>`;
    if (item.custs && item.custs.length > 0) optionsHtml += `<div style="font-size:0.8rem;color:var(--text2);">${item.custs.join(', ')}</div>`;

    html += `
      <div class="cart-item">
        <img src="${item.img || '/images/product_mug.jpg'}" class="cart-item-img" alt="${item.name}" />
        <div class="cart-item-details">
          <div class="cart-item-title">${item.name}</div>
          ${optionsHtml}
          <div class="cart-item-price">₹${item.price}</div>
          <div class="cart-item-actions">
            <div class="qty-ctrl">
              <button class="qty-btn" onclick="changeQty(${index}, -1)">-</button>
              <div class="qty-val">${item.qty}</div>
              <button class="qty-btn" onclick="changeQty(${index}, 1)">+</button>
            </div>
            <button class="remove-item-btn" onclick="removeFromCart(${index})">Remove</button>
          </div>
        </div>
      </div>
    `;
  });

  const isFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));

  if (!isFreeDelivery) {
    html += `<div id="cartUpsellWrap"></div>`;
  }
  body.innerHTML = html;
  if (!isFreeDelivery) {
    loadCartUpsellProducts(remainingForFree);
  }

  if (freeBanner) {
    if (isFreeDelivery) {
      freeBanner.innerHTML = `
        <div class="free-shipping-bar-wrap unlocked">
          <div class="free-shipping-text">🎉 <span><b>FREE Delivery Unlocked!</b> Order qualifies above <b>₹${FREE_DELIVERY_THRESHOLD}</b></span></div>
          <div class="free-shipping-progress">
            <div class="free-shipping-fill unlocked" style="width: 100%;"></div>
          </div>
        </div>
      `;
    } else {
      freeBanner.innerHTML = `
        <div class="free-shipping-bar-wrap">
          <div class="free-shipping-text">🚚 <span>Add <b>₹${remainingForFree}</b> more for <b>FREE Delivery</b> (₹${FREE_DELIVERY_THRESHOLD}+)</span></div>
          <div class="free-shipping-progress">
            <div class="free-shipping-fill" style="width: ${progressPct}%;"></div>
          </div>
        </div>
      `;
    }
  }

  // Coupon & Discount Calculation
  let discountAmount = 0;
  if (window._appliedCoupon && subtotal > 0) {
    discountAmount = Math.round(subtotal * (window._appliedCoupon.discount_percent / 100));
  }
  const finalTotal = Math.max(0, subtotal - discountAmount);

  const subtotalRow = document.getElementById('cartSubtotalRow');
  const subtotalVal = document.getElementById('cartSubtotal');
  const discountRow = document.getElementById('cartDiscountRow');
  const discountVal = document.getElementById('cartDiscountVal');
  const discountLabel = document.getElementById('cartDiscountLabel');
  const delRow = document.getElementById('cartDeliveryRow');
  const delVal = document.getElementById('cartDeliveryVal');
  const savRow = document.getElementById('cartSavingsRow');
  const savVal = document.getElementById('cartSavingsVal');
  const cBox = document.getElementById('cartCouponBox');

  if (cBox) {
    cBox.style.display = 'block';
    if (window._appliedCoupon && discountAmount > 0) {
      const onceNote = isOncePerCustomerCoupon(window._appliedCoupon.code) ? ' • 1st Order' : '';
      cBox.innerHTML = `
        <div class="coupon-applied-pill">
          <span>🎟️ <b>${window._appliedCoupon.code}</b> (${window._appliedCoupon.discount_percent}% OFF: -₹${discountAmount}${onceNote})</span>
          <button type="button" class="coupon-remove-btn" onclick="removeAppliedCoupon()">✕ Remove</button>
        </div>
      `;
    } else if (promo && !isCouponLocallyUsed(promo.code)) {
      const estSave = Math.max(1, Math.round(subtotal * (promo.discount_percent / 100)));
      cBox.innerHTML = `
        <div class="promo-offer-card">
          <div class="promo-offer-left">
            <div class="promo-offer-badge">1ST ORDER • 1-TIME USE</div>
            <div class="promo-offer-title">🎟️ <b>${promo.code}</b> — ${promo.discount_percent}% OFF</div>
            <div class="promo-offer-sub">Instant savings of <b>₹${estSave}</b> on this cart</div>
          </div>
          <button type="button" class="promo-offer-apply-btn" onclick="applyCouponCode('${promo.code}')">Apply</button>
        </div>
        <div class="promo-manual-toggle">
          <button type="button" class="promo-link-btn" onclick="toggleManualCouponBox()">Have another coupon code? ▾</button>
        </div>
        <div id="cartCouponManualWrap" style="display:none;margin-top:0.45rem;">
          <div class="coupon-input-group">
            <input type="text" id="cartCouponInput" placeholder="Enter coupon code" autocomplete="off" onkeydown="if(event.key==='Enter')applyCouponCode()" />
            <button type="button" onclick="applyCouponCode()">Apply</button>
          </div>
        </div>
        <div id="cartCouponFeedback" class="coupon-feedback" style="display:none;"></div>
      `;
    } else {
      const usedNote = (promo && isCouponLocallyUsed(promo.code))
        ? `<div class="promo-used-note">✓ 1st Order offer <b>${promo.code}</b> already redeemed once</div>`
        : '';
      cBox.innerHTML = `
        ${usedNote}
        <div class="coupon-input-group">
          <input type="text" id="cartCouponInput" placeholder="Enter coupon code" autocomplete="off" onkeydown="if(event.key==='Enter')applyCouponCode()" />
          <button type="button" onclick="applyCouponCode()">Apply</button>
        </div>
        <div id="cartCouponFeedback" class="coupon-feedback" style="display:none;"></div>
      `;
    }
  }

  if (window._appliedCoupon && discountAmount > 0) {
    if (subtotalRow) subtotalRow.style.display = 'flex';
    if (subtotalVal) subtotalVal.textContent = '₹' + subtotal;
    if (discountRow) discountRow.style.display = 'flex';
    if (discountVal) discountVal.textContent = '-₹' + discountAmount;
    if (discountLabel) discountLabel.textContent = `Discount (${window._appliedCoupon.code}):`;
  } else {
    if (subtotalRow) subtotalRow.style.display = 'none';
    if (discountRow) discountRow.style.display = 'none';
  }

  if (delRow && delVal) {
    delRow.style.display = 'flex';
    if (isFreeDelivery) {
      delVal.innerHTML = `<span style="color:#25D366;font-weight:700;">FREE (₹${FREE_DELIVERY_THRESHOLD}+)</span>`;
    } else {
      delVal.innerHTML = `<span style="color:var(--text2);font-size:0.82rem;">Calculated at checkout</span>`;
    }
  }

  if (savRow && savVal) {
    if (discountAmount > 0 || isFreeDelivery) {
      savRow.style.display = 'flex';
      if (discountAmount > 0 && isFreeDelivery) savVal.textContent = `₹${discountAmount} + FREE Delivery`;
      else if (discountAmount > 0) savVal.textContent = `₹${discountAmount}`;
      else savVal.textContent = `FREE Delivery`;
    } else {
      savRow.style.display = 'none';
    }
  }

  if (totalEl) totalEl.textContent = '₹' + finalTotal;
}

function showToast(msg) {
  let toast = document.getElementById('ccToast');
  if (!toast) {
    document.body.insertAdjacentHTML('beforeend', `<div id="ccToast" class="toast"></div>`);
    toast = document.getElementById('ccToast');
  }
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

function injectCartUI() {
  const html = `
  <!-- Floating Cart Button -->
  <div class="cart-float-btn" onclick="toggleCartDrawer(true)">
    🛒
    <div class="cart-badge" id="cartBadge" style="display:none;">0</div>
  </div>

  <!-- Cart Drawer -->
  <div class="cart-drawer-overlay" id="cartOverlay" onclick="if(event.target===this) toggleCartDrawer(false)"></div>
  <div class="cart-drawer" id="cartDrawer">
    <div class="cart-header">
      <h2>Your Cart</h2>
      <button class="close-cart-btn" onclick="toggleCartDrawer(false)">&times;</button>
    </div>
    <div id="cartFreeShippingBanner" class="cart-free-shipping-banner"></div>
    <div class="cart-body" id="cartBody"></div>
    <div class="cart-footer">
      <div id="cartCouponBox" class="cart-coupon-wrap" style="display:none;"></div>
      <div class="cart-subtotal-row" id="cartSubtotalRow" style="display:none;">
        <span>Subtotal:</span>
        <span id="cartSubtotal">₹0</span>
      </div>
      <div class="cart-discount-row" id="cartDiscountRow" style="display:none; color:#25D366;">
        <span id="cartDiscountLabel">Discount:</span>
        <span id="cartDiscountVal">-₹0</span>
      </div>
      <div class="cart-delivery-row" id="cartDeliveryRow" style="display:none;">
        <span>Delivery:</span>
        <span id="cartDeliveryVal"></span>
      </div>
      <div class="cart-savings-row" id="cartSavingsRow" style="display:none;">
        <span>✨ Total Savings:</span>
        <span id="cartSavingsVal">₹0</span>
      </div>
      <div class="cart-total-row">
        <span>Total:</span>
        <span id="cartTotal" style="color:var(--gold);">₹0</span>
      </div>
      <div style="display: flex; gap: 8px; margin-top: 1.2rem;">
        <button class="btn" style="flex: 1; background: #333; color: white; padding: 0.5rem; font-size: 0.8rem; display: flex; align-items: center; justify-content: center; height: 38px; line-height: 1;" onclick="toggleCartDrawer(false)">Add More</button>
        <button class="btn btn-primary checkout-btn" id="cartCheckoutBtn" style="flex: 1; margin-top: 0; padding: 0.5rem; font-size: 0.8rem; display: flex; align-items: center; justify-content: center; height: 38px; line-height: 1;" onclick="openCheckoutFromCart()">Checkout</button>
      </div>
    </div>
  </div>

  <!-- Checkout Modal -->
  <div class="modal-bd" id="frontOrderModal" onclick="if(event.target===this) closeFrontOrderModal()" style="display:none; position:fixed; inset:0; background:rgba(0,0,0,0.85); z-index:9999; align-items:center; justify-content:center; padding:1rem; overflow-y:auto;">
    <div class="modal cc-checkout-modal" style="background:var(--bg-secondary); border:1px solid rgba(212,175,55,0.3); border-radius:12px; width:100%; max-width:600px; padding:2rem; position:relative; box-shadow:0 15px 50px rgba(0,0,0,0.7); margin:auto;">
      <button onclick="closeFrontOrderModal()" aria-label="Close" style="position:absolute; top:0.85rem; right:0.9rem; width:40px; height:40px; display:flex; align-items:center; justify-content:center; background:none; border:none; color:#aaa; font-size:1.8rem; cursor:pointer; transition:color 0.2s;" onmouseover="this.style.color='white'" onmouseout="this.style.color='#aaa'">&times;</button>
      <h2 style="margin-bottom:1.25rem; color:var(--gold); font-size:1.45rem; text-align:center; font-weight:600;">Checkout Details</h2>
      
      <div class="cc-checkout-grid">
        <div>
          <label style="display:block; font-size:0.85rem; margin-bottom:0.4rem; color:#bbb;">Full Name *</label>
          <input type="text" id="foName" autocomplete="name" style="width:100%; padding:0.8rem; background:rgba(0,0,0,0.4); border:1px solid #444; border-radius:6px; color:white; font-size:0.95rem; outline:none; transition:border 0.2s;" onfocus="this.style.borderColor='var(--gold)'" onblur="this.style.borderColor='#444'" placeholder="John Doe" />
        </div>
        <div>
          <label style="display:block; font-size:0.85rem; margin-bottom:0.4rem; color:#bbb;">WhatsApp Number *</label>
          <input type="tel" id="foPhone" inputmode="tel" autocomplete="tel" style="width:100%; padding:0.8rem; background:rgba(0,0,0,0.4); border:1px solid #444; border-radius:6px; color:white; font-size:0.95rem; outline:none; transition:border 0.2s;" onfocus="this.style.borderColor='var(--gold)'" onblur="this.style.borderColor='#444'" placeholder="+91 0000000000" />
        </div>
      </div>
      
      <div style="margin-bottom:1rem;">
        <label style="display:block; font-size:0.85rem; margin-bottom:0.4rem; color:#bbb;">Email Address *</label>
        <input type="email" id="foEmail" style="width:100%; padding:0.8rem; background:rgba(0,0,0,0.4); border:1px solid #444; border-radius:6px; color:white; font-size:0.95rem; outline:none; transition:border 0.2s;" onfocus="this.style.borderColor='var(--gold)'" onblur="this.style.borderColor='#444'" placeholder="johndoe@example.com" />
      </div>
      
      <div style="margin-bottom:1rem;">
        <label style="display:block; font-size:0.85rem; margin-bottom:0.4rem; color:#bbb;">Delivery Address *</label>
        <textarea id="foAddress" style="width:100%; padding:0.8rem; background:rgba(0,0,0,0.4); border:1px solid #444; border-radius:6px; color:white; font-size:0.95rem; min-height:80px; resize:vertical; outline:none; transition:border 0.2s;" onfocus="this.style.borderColor='var(--gold)'" onblur="this.style.borderColor='#444'" placeholder="House No, Street, Landmark, City, State"></textarea>
      </div>
      
      <div style="margin-bottom:1rem;">
        <label style="display:block; font-size:0.85rem; margin-bottom:0.4rem; color:#bbb;">Pincode *</label>
        <input type="text" id="foPincode" inputmode="numeric" maxlength="6" autocomplete="postal-code" style="width:100%; padding:0.8rem; background:rgba(0,0,0,0.4); border:1px solid #444; border-radius:6px; color:white; font-size:0.95rem; outline:none; transition:border 0.2s;" onfocus="this.style.borderColor='var(--gold)'" onblur="this.style.borderColor='#444'" placeholder="e.g. 380001" oninput="updateDeliveryPreview()" />
      </div>

      <!-- Checkout Coupon Box -->
      <div style="margin-bottom:1.2rem; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); border-radius:10px; padding:0.9rem;">
        <label style="display:block; font-size:0.85rem; margin-bottom:0.4rem; color:var(--gold); font-weight:600;">🎟️ Have a Coupon Code?</label>
        <div id="foPromoQuickChip" style="display:none; margin-bottom:0.55rem;"></div>
        <div style="display:flex; gap:0.5rem;" id="foCouponInputGroup">
          <input type="text" id="foCouponInput" style="flex:1; padding:0.65rem 0.8rem; background:rgba(0,0,0,0.5); border:1px solid var(--border); border-radius:6px; color:white; font-size:0.9rem; text-transform:uppercase; outline:none; font-weight:600;" placeholder="Enter coupon code" onkeydown="if(event.key==='Enter')applyCheckoutCoupon()" />
          <button type="button" onclick="applyCheckoutCoupon()" class="btn btn-primary" style="padding:0.6rem 1rem; font-size:0.85rem; border-radius:6px; min-width:80px; justify-content:center;">Apply</button>
        </div>
        <div id="foCouponMsg" style="font-size:0.82rem; margin-top:0.4rem; display:none;"></div>
      </div>

      <!-- Delivery Info Preview -->
      <div id="foDeliveryPreview" style="display:none; margin-bottom:1.5rem; background:rgba(212,175,55,0.08); border:1px solid rgba(212,175,55,0.25); border-radius:10px; padding:1rem 1.2rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem;">
          <span style="color:var(--text2); font-size:0.9rem;">📍 <span id="foDeliveryZone">—</span></span>
          <span style="color:var(--gold); font-weight:700; font-size:0.95rem;">🚚 <span id="foDeliveryDays">—</span></span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem;">
          <span style="color:var(--text2); font-size:0.9rem;">Items Subtotal:</span>
          <span style="color:white; font-weight:700;">₹<span id="foItemsSubtotal">0</span></span>
        </div>
        <div id="foCouponRow" style="display:none; justify-content:space-between; align-items:center; margin-bottom:0.4rem; color:#25D366;">
          <span style="font-size:0.9rem;">🎟️ Discount (<span id="foCouponCodeLabel"></span>):</span>
          <span style="font-weight:700;">-₹<span id="foDiscountVal">0</span></span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="color:var(--text2); font-size:0.9rem;">Delivery Charge:</span>
          <span id="foDeliveryChargeWrap" style="color:white; font-weight:700;">₹<span id="foDeliveryCharge">0</span></span>
        </div>
        <div id="foDeliveryFreeNudge" style="display:none; margin-top:0.45rem; font-size:0.82rem; padding:0.45rem 0.7rem; border-radius:6px; line-height:1.35;"></div>
        <hr style="border:none; border-top:1px solid rgba(255,255,255,0.08); margin:0.7rem 0;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="color:white; font-weight:700; font-size:1.05rem;">Grand Total:</span>
          <span style="color:var(--gold); font-weight:800; font-size:1.15rem;">₹<span id="foGrandTotal">0</span></span>
        </div>
      </div>
      
      <div style="margin-bottom:1.5rem;">
        <label style="display:block; font-size:0.85rem; margin-bottom:0.4rem; color:#bbb;">Customization Notes (Optional)</label>
        <textarea id="foNotes" style="width:100%; padding:0.8rem; background:rgba(0,0,0,0.4); border:1px solid #444; border-radius:6px; color:white; font-size:0.95rem; min-height:60px; resize:vertical; outline:none; transition:border 0.2s;" onfocus="this.style.borderColor='var(--gold)'" onblur="this.style.borderColor='#444'" placeholder="Any special instructions..."></textarea>
      </div>
      
      <button onclick="submitCartCheckout()" class="btn btn-primary" style="width:100%; justify-content:center; padding:1rem; font-size:1.1rem; font-weight:bold; letter-spacing:0.5px; border-radius:8px;" id="foSubmitBtn">💳 Proceed to Payment</button>
      <div id="foError" style="color:#ff5555; font-size:0.9rem; margin-top:1rem; text-align:center; display:none; font-weight:500;"></div>
    </div>
  </div>

  <!-- UPI Payment Modal -->
  <div class="modal-bd" id="upiPayModal" style="display:none; position:fixed; inset:0; background:rgba(0,0,0,0.9); z-index:10000; align-items:center; justify-content:center; padding:1rem; overflow-y:auto;">
    <div class="modal cc-upi-modal" style="background:var(--bg-secondary); border:1px solid rgba(212,175,55,0.3); border-radius:16px; width:100%; max-width:440px; padding:2rem; position:relative; box-shadow:0 20px 60px rgba(0,0,0,0.8); margin:auto; text-align:center;">
      <button onclick="closeUpiModal()" aria-label="Close" style="position:absolute; top:0.75rem; right:0.85rem; width:40px; height:40px; display:flex; align-items:center; justify-content:center; background:none; border:none; color:#aaa; font-size:1.8rem; cursor:pointer;" onmouseover="this.style.color='white'" onmouseout="this.style.color='#aaa'">&times;</button>
      
      <div style="font-size:1.5rem; margin-bottom:0.3rem;">💳</div>
      <h2 style="color:var(--gold); font-size:1.4rem; font-weight:700; margin-bottom:0.3rem;">Complete Payment</h2>
      <p style="color:var(--text2); font-size:0.85rem; margin-bottom:1.25rem;">Order <span id="upiOrderId" style="color:var(--gold);">#—</span></p>
      
      <!-- QR Code -->
      <div style="background:white; border-radius:12px; padding:0.85rem; display:inline-block; margin-bottom:1.1rem; box-shadow:0 8px 25px rgba(0,0,0,0.4);">
        <img id="upiQrImg" class="cc-upi-qr cc-qr-img" src="" alt="Scan & Pay via UPI" style="width:200px; height:200px; display:block;" />
      </div>
      
      <!-- Amount -->
      <div style="margin-bottom:1rem;">
        <span style="font-size:0.9rem; color:var(--text2);">Amount to Pay</span>
        <div style="font-size:2rem; font-weight:800; color:var(--gold);">₹<span id="upiAmount">0</span></div>
        <div id="upiAmountBreakdown" style="font-size:0.8rem; color:var(--text3); margin-top:0.2rem;"></div>
      </div>
      
      <!-- Pay via App button -->
      <a id="upiDeepLink" href="#" class="btn btn-primary" style="width:100%; justify-content:center; padding:0.9rem; font-size:1rem; margin-bottom:0.8rem; border-radius:8px;">📱 Pay via UPI App (GPay / PhonePe / Paytm)</a>
      
      <div style="font-size:0.8rem; color:var(--text3); margin-bottom:1.2rem;">UPI ID: <strong style="color:white;">8320979383@ibl</strong></div>
      
      <hr style="border:none; border-top:1px solid rgba(255,255,255,0.08); margin:1.2rem 0;">
      
      <!-- Confirm after payment -->
      <p style="font-size:0.85rem; color:#aaa; margin-bottom:1rem;">After payment, click below to confirm order & send screenshot on WhatsApp:</p>
      <button id="upiWaSendBtn" onclick="confirmOrderViaWhatsApp()" class="btn btn-whatsapp" style="width:100%; justify-content:center; padding:0.9rem; font-size:1rem; font-weight:bold; border-radius:8px; border:none; cursor:pointer;">📸 Send Screenshot on WhatsApp</button>
    </div>
  </div>

  <!-- WhatsApp Lead / Contact Capture Modal -->
  <div class="modal-bd" id="waLeadModal" onclick="if(event.target===this) closeWaLeadModal()" style="display:none; position:fixed; inset:0; background:rgba(0,0,0,0.88); z-index:10001; align-items:center; justify-content:center; padding:1rem; overflow-y:auto;">
    <div class="modal cc-checkout-modal" style="background:var(--bg-secondary); border:1px solid rgba(37,211,102,0.35); border-radius:14px; width:100%; max-width:440px; padding:1.75rem; position:relative; box-shadow:0 18px 55px rgba(0,0,0,0.78); margin:auto;">
      <button onclick="closeWaLeadModal()" aria-label="Close" style="position:absolute; top:0.75rem; right:0.85rem; width:38px; height:38px; display:flex; align-items:center; justify-content:center; background:none; border:none; color:#aaa; font-size:1.7rem; cursor:pointer;" onmouseover="this.style.color='white'" onmouseout="this.style.color='#aaa'">&times;</button>
      <div style="text-align:center; margin-bottom:1.1rem;">
        <div style="font-size:1.7rem; margin-bottom:0.2rem;">💬</div>
        <h2 style="color:#25D366; font-size:1.3rem; font-weight:700; margin:0 0 0.3rem;">Chat on WhatsApp</h2>
        <p id="waLeadSubtitle" style="color:var(--text2); font-size:0.84rem; margin:0;">Enter your WhatsApp number so our team can assist &amp; reply to you fast.</p>
      </div>
      <div id="waLeadContextChip" style="display:none; background:rgba(212,175,55,0.08); border:1px solid rgba(212,175,55,0.28); color:var(--gold); font-size:0.82rem; font-weight:600; padding:0.45rem 0.75rem; border-radius:8px; margin-bottom:0.95rem; text-align:center;"></div>
      <div style="margin-bottom:0.85rem;">
        <label style="display:block; font-size:0.84rem; margin-bottom:0.35rem; color:#ccc;">Your Name</label>
        <input type="text" id="waLeadName" autocomplete="name" placeholder="e.g. Rahul Sharma" style="width:100%; padding:0.78rem; background:rgba(0,0,0,0.42); border:1px solid #444; border-radius:8px; color:white; font-size:1rem; outline:none;" onfocus="this.style.borderColor='#25D366'" onblur="this.style.borderColor='#444'" />
      </div>
      <div style="margin-bottom:0.85rem;">
        <label style="display:block; font-size:0.84rem; margin-bottom:0.35rem; color:#ccc;">Your WhatsApp Number *</label>
        <input type="tel" id="waLeadPhone" inputmode="tel" autocomplete="tel" placeholder="10-digit WhatsApp number" style="width:100%; padding:0.78rem; background:rgba(0,0,0,0.42); border:1px solid #444; border-radius:8px; color:white; font-size:1rem; outline:none;" onfocus="this.style.borderColor='#25D366'" onblur="this.style.borderColor='#444'" onkeydown="if(event.key==='Enter') submitWaLeadModal()" />
      </div>
      <div style="margin-bottom:1.05rem;">
        <label style="display:block; font-size:0.84rem; margin-bottom:0.35rem; color:#ccc;">Message / Requirement (Optional)</label>
        <textarea id="waLeadMsg" placeholder="e.g. Custom design details, size, quantity, or question..." style="width:100%; padding:0.75rem; background:rgba(0,0,0,0.42); border:1px solid #444; border-radius:8px; color:white; font-size:0.95rem; min-height:66px; resize:vertical; outline:none;" onfocus="this.style.borderColor='#25D366'" onblur="this.style.borderColor='#444'"></textarea>
      </div>
      <div id="waLeadError" style="color:#ff5c5c; font-size:0.85rem; margin-bottom:0.85rem; text-align:center; display:none; font-weight:600;"></div>
      <button type="button" id="waLeadSubmitBtn" onclick="submitWaLeadModal()" class="btn btn-whatsapp" style="width:100%; justify-content:center; padding:0.9rem; font-size:1rem; font-weight:700; border-radius:8px; border:none; cursor:pointer;">💬 Continue to WhatsApp</button>
    </div>
  </div>
  `;
  document.body.insertAdjacentHTML('beforeend', html);
  updateCartUI();
}

function addToCart(product) {
  const existing = shoppingCart.find(i => 
    i.id === product.id && 
    i.size === product.size && 
    i.color === product.color && 
    JSON.stringify(i.custs) === JSON.stringify(product.custs)
  );
  if (existing) {
    existing.qty += (product.qty || 1);
  } else {
    shoppingCart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      img: product.img,
      size: product.size || null,
      color: product.color || null,
      custs: product.custs || [],
      qty: product.qty || 1
    });
  }
  saveCart();
  window.ccTrackPixel('AddToCart', {
    content_ids: [String(product.id)],
    content_name: product.name || '',
    content_type: 'product',
    value: (parseFloat(product.price) || 0) * (product.qty || 1),
    currency: 'INR'
  });
  toggleCartDrawer(true);
}

function removeFromCart(index) {
  shoppingCart.splice(index, 1);
  saveCart();
}

function changeQty(index, delta) {
  if (shoppingCart[index]) {
    shoppingCart[index].qty += delta;
    if (shoppingCart[index].qty <= 0) {
      removeFromCart(index);
    } else {
      saveCart();
    }
  }
}

// Delivery preview updater (called on pincode input)
function updateDeliveryPreview() {
  const pincode = document.getElementById('foPincode').value.trim();
  const preview = document.getElementById('foDeliveryPreview');
  const info = getDeliveryInfo(pincode);
  
  if (!info) {
    preview.style.display = 'none';
    return;
  }
  
  const itemsTotal = shoppingCart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  let discountAmount = 0;
  const couponRow = document.getElementById('foCouponRow');
  if (window._appliedCoupon && itemsTotal > 0) {
    discountAmount = Math.round(itemsTotal * (window._appliedCoupon.discount_percent / 100));
    if (couponRow) {
      couponRow.style.display = 'flex';
      const lbl = document.getElementById('foCouponCodeLabel');
      if (lbl) lbl.textContent = `${window._appliedCoupon.code} (${window._appliedCoupon.discount_percent}% OFF)`;
      const dVal = document.getElementById('foDiscountVal');
      if (dVal) dVal.textContent = discountAmount;
    }
  } else if (couponRow) {
    couponRow.style.display = 'none';
  }

  // Free delivery above ₹1999 calculation
  const isFreeDelivery = itemsTotal >= FREE_DELIVERY_THRESHOLD;
  const actualDeliveryCharge = isFreeDelivery ? 0 : info.charge;
  const grandTotal = Math.max(0, itemsTotal - discountAmount) + actualDeliveryCharge;
  
  document.getElementById('foDeliveryZone').textContent = info.label;
  document.getElementById('foDeliveryDays').textContent = `${info.days} days`;
  const itemsSubEl = document.getElementById('foItemsSubtotal');
  if (itemsSubEl) itemsSubEl.textContent = itemsTotal;

  const chargeWrap = document.getElementById('foDeliveryChargeWrap');
  const freeNudge = document.getElementById('foDeliveryFreeNudge');

  if (isFreeDelivery) {
    if (chargeWrap) {
      chargeWrap.innerHTML = `<s style="color:#888;font-weight:normal;font-size:0.85rem;margin-right:6px;">₹${info.charge}</s><span style="color:#25D366;font-weight:700;">FREE</span>`;
    }
    if (freeNudge) {
      freeNudge.style.display = 'block';
      freeNudge.style.background = 'rgba(37,211,102,0.1)';
      freeNudge.style.border = '1px solid rgba(37,211,102,0.3)';
      freeNudge.style.color = '#25D366';
      freeNudge.innerHTML = `🎉 <b>FREE Delivery Applied!</b> (Order above ₹${FREE_DELIVERY_THRESHOLD} — You saved ₹${info.charge})`;
    }
  } else {
    if (chargeWrap) {
      chargeWrap.innerHTML = `₹<span id="foDeliveryCharge">${info.charge}</span>`;
    }
    if (freeNudge) {
      freeNudge.style.display = 'block';
      freeNudge.style.background = 'rgba(212,175,55,0.08)';
      freeNudge.style.border = '1px dashed rgba(212,175,55,0.3)';
      freeNudge.style.color = 'var(--gold)';
      freeNudge.innerHTML = `🚚 <b>Tip:</b> Add ₹${FREE_DELIVERY_THRESHOLD - itemsTotal} more items to get <b>FREE Delivery</b>!`;
    }
  }

  document.getElementById('foGrandTotal').textContent = grandTotal;
  preview.style.display = 'block';
}

function persistCheckoutFormSession() {
  try {
    const data = {
      name: (document.getElementById('foName')?.value || '').trim(),
      phone: (document.getElementById('foPhone')?.value || '').trim(),
      email: (document.getElementById('foEmail')?.value || '').trim(),
      address: (document.getElementById('foAddress')?.value || '').trim(),
      pincode: (document.getElementById('foPincode')?.value || '').trim(),
      notes: (document.getElementById('foNotes')?.value || '').trim()
    };
    sessionStorage.setItem(CC_CHECKOUT_FORM_KEY, JSON.stringify(data));
  } catch (e) {}
}

function buildCheckoutDraftState() {
  if (!shoppingCart || shoppingCart.length === 0) return null;
  const name = (document.getElementById('foName')?.value || '').trim();
  const rawPhone = (document.getElementById('foPhone')?.value || '').trim();
  const cleanPhone = normalizePhone10(rawPhone);
  const phoneDigits = rawPhone.replace(/\D/g, '');
  const email = (document.getElementById('foEmail')?.value || '').trim();
  const address = (document.getElementById('foAddress')?.value || '').trim();
  const pincode = (document.getElementById('foPincode')?.value || '').trim();
  const notes = (document.getElementById('foNotes')?.value || '').trim();

  // Save draft automatically once customer shares a valid phone OR starts entering delivery address
  const hasPhone = cleanPhone.length === 10;
  const hasAddressProgress = address.length >= 6 && (name.length >= 2 || phoneDigits.length >= 6);
  if (!hasPhone && !hasAddressProgress) return null;

  const itemsTotal = shoppingCart.reduce((sum, item) => sum + ((parseFloat(item.price) || 0) * (item.qty || 1)), 0);
  let discountAmount = 0;
  let couponLabel = '';
  if (window._appliedCoupon && itemsTotal > 0) {
    discountAmount = Math.round(itemsTotal * ((window._appliedCoupon.discount_percent || 0) / 100));
    couponLabel = `${window._appliedCoupon.code} (${window._appliedCoupon.discount_percent}% OFF, Saved ₹${discountAmount})`;
  }
  const hasValidPin = /^\d{6}$/.test(pincode);
  const deliveryInfo = hasValidPin ? (getDeliveryInfo(pincode) || DEFAULT_DELIVERY) : null;
  const isFreeDelivery = itemsTotal >= FREE_DELIVERY_THRESHOLD;
  const actualDeliveryCharge = deliveryInfo ? (isFreeDelivery ? 0 : deliveryInfo.charge) : 0;
  const grandTotal = Math.max(0, itemsTotal - discountAmount) + actualDeliveryCharge;
  const combinedProductName = shoppingCart.map(item => `${item.name} (x${item.qty || 1})`).join(', ');

  const now = new Date();
  const dateFormatted = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeFormatted = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  const orderDateTimeStr = `${dateFormatted}, ${timeFormatted}`;

  const deliveryNote = deliveryInfo
    ? (isFreeDelivery ? `FREE (₹0 - Promo over ₹${FREE_DELIVERY_THRESHOLD}, Saved ₹${deliveryInfo.charge})` : `₹${deliveryInfo.charge}`)
    : 'Pending pincode';
  const sourceStr = getSessionSourceSummary();
  const lines = [
    `Order Date & Time: ${orderDateTimeStr}`,
    `Email: ${email || '—'}`,
    `Pincode: ${pincode || '—'}`,
    `Address: ${address || '—'}`,
    `Delivery Zone: ${deliveryInfo ? deliveryInfo.label : 'Pending pincode'}`,
    `Delivery Charge: ${deliveryNote}`,
    deliveryInfo ? `Estimated: ${deliveryInfo.days} days` : ''
  ];
  if (sourceStr) lines.push(`Source: ${sourceStr}`);
  if (couponLabel) lines.push(`Coupon Applied: ${couponLabel}`);
  if (notes) lines.push(`Notes: ${notes}`);

  const storedPhone = cleanPhone || phoneDigits;
  saveVisitorProfile(name, cleanPhone);

  const signature = JSON.stringify([name, storedPhone, email, address, pincode, notes, combinedProductName, grandTotal, couponLabel]);
  return {
    signature,
    payload: {
      customer_name: name || (storedPhone ? `Guest (${storedPhone})` : 'Checkout Visitor'),
      customer_phone: storedPhone,
      product_name: combinedProductName,
      amount: grandTotal,
      status: 'draft',
      notes: lines.filter(Boolean).join('\n')
    }
  };
}

async function upsertOrderDraftRow(payload) {
  if (typeof Orders === 'undefined') return null;
  const existingId = getActiveDraftOrderId();
  if (existingId && typeof Orders.update === 'function') {
    try {
      const updated = await Orders.update(existingId, payload);
      if (Array.isArray(updated) && updated.length > 0) {
        return updated[0].id || existingId;
      }
      setActiveDraftOrderId(null);
    } catch (e) {}
  }
  try {
    const created = await Orders.create({ ...payload, created_at: new Date().toISOString() });
    const newId = (created && created.length > 0) ? created[0].id : null;
    if (newId) setActiveDraftOrderId(newId);
    return newId;
  } catch (e) {
    return null;
  }
}

function flushCheckoutDraft(force = false) {
  if (_draftSaveTimer) {
    clearTimeout(_draftSaveTimer);
    _draftSaveTimer = null;
  }
  persistCheckoutFormSession();
  const built = buildCheckoutDraftState();
  if (!built) return _draftSaveQueue;
  if (!force && built.signature === _lastDraftSignature && getActiveDraftOrderId()) {
    return _draftSaveQueue;
  }
  _draftSaveQueue = _draftSaveQueue.then(async () => {
    const latest = buildCheckoutDraftState();
    if (!latest) return;
    if (!force && latest.signature === _lastDraftSignature && getActiveDraftOrderId()) return;
    const savedId = await upsertOrderDraftRow(latest.payload);
    if (savedId) _lastDraftSignature = latest.signature;
  }).catch(() => {});
  return _draftSaveQueue;
}

function scheduleAutoDraftSave() {
  persistCheckoutFormSession();
  if (_draftSaveTimer) clearTimeout(_draftSaveTimer);
  _draftSaveTimer = setTimeout(() => {
    flushCheckoutDraft(false);
  }, 850);
}

function bindCheckoutAutoDraft() {
  const ids = ['foName', 'foPhone', 'foEmail', 'foAddress', 'foPincode', 'foNotes'];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (!el || el.dataset.draftBound === '1') return;
    el.dataset.draftBound = '1';
    el.addEventListener('input', scheduleAutoDraftSave);
    el.addEventListener('blur', () => flushCheckoutDraft(false));
  });
  if (!window._ccDraftUnloadBound) {
    window._ccDraftUnloadBound = true;
    window.addEventListener('pagehide', () => {
      const m = document.getElementById('frontOrderModal');
      if (m && m.style.display !== 'none') flushCheckoutDraft(false);
    });
  }
}

function closeFrontOrderModal() {
  flushCheckoutDraft(false);
  const m = document.getElementById('frontOrderModal');
  if (m) m.style.display = 'none';
}

function openCheckoutFromCart() {
  if (shoppingCart.length === 0) return;
  const checkoutValue = shoppingCart.reduce((sum, item) => sum + ((parseFloat(item.price) || 0) * (item.qty || 1)), 0);
  const checkoutNumItems = shoppingCart.reduce((sum, item) => sum + (item.qty || 1), 0);
  window.ccTrackPixel('InitiateCheckout', {
    content_ids: shoppingCart.map(item => String(item.id)),
    contents: shoppingCart.map(item => ({ id: String(item.id), quantity: item.qty || 1, item_price: parseFloat(item.price) || 0 })),
    content_type: 'product',
    num_items: checkoutNumItems,
    value: checkoutValue,
    currency: 'INR'
  });
  toggleCartDrawer(false);
  getActiveDraftOrderId();

  let savedForm = {};
  try { savedForm = JSON.parse(sessionStorage.getItem(CC_CHECKOUT_FORM_KEY) || '{}') || {}; } catch (e) { savedForm = {}; }
  const profile = getVisitorProfile();
  
  document.getElementById('foName').value = savedForm.name || profile.name || '';
  document.getElementById('foPhone').value = savedForm.phone || profile.phone || '';
  document.getElementById('foEmail').value = savedForm.email || '';
  document.getElementById('foAddress').value = savedForm.address || '';
  document.getElementById('foPincode').value = savedForm.pincode || '';
  document.getElementById('foNotes').value = savedForm.notes || '';
  document.getElementById('foError').style.display = 'none';

  const foInput = document.getElementById('foCouponInput');
  const foMsg = document.getElementById('foCouponMsg');
  if (foInput) {
    foInput.value = window._appliedCoupon ? window._appliedCoupon.code : '';
  }
  if (foMsg) {
    if (window._appliedCoupon) {
      foMsg.innerHTML = `<span style="color:#25D366;font-weight:600;">✅ Coupon ${window._appliedCoupon.code} applied (${window._appliedCoupon.discount_percent}% OFF)</span>`;
      foMsg.style.display = 'block';
    } else {
      foMsg.style.display = 'none';
    }
  }
  
  const m = document.getElementById('frontOrderModal');
  m.style.display = 'flex';
  m.style.opacity = '0';
  setTimeout(() => { m.style.transition='opacity 0.2s'; m.style.opacity='1'; }, 10);
  bindCheckoutAutoDraft();
  renderCheckoutPromoChip();
  if (typeof updateDeliveryPreview === 'function') updateDeliveryPreview();
}

async function submitCartCheckout() {
  const name = document.getElementById('foName').value.trim();
  const rawPhone = document.getElementById('foPhone').value.trim();
  const phone = normalizePhone10(rawPhone);
  const email = document.getElementById('foEmail').value.trim();
  const address = document.getElementById('foAddress').value.trim();
  const pincode = document.getElementById('foPincode').value.trim();
  const notes = document.getElementById('foNotes').value.trim();
  const err = document.getElementById('foError');
  const btn = document.getElementById('foSubmitBtn');
  
  err.style.display = 'none';
  
  if (!name || !rawPhone || !email || !address || !pincode) {
    err.textContent = 'Please fill in all required fields.';
    err.style.display = 'block';
    return;
  }
  
  if (!phone) {
    err.textContent = 'Please enter a valid 10-digit WhatsApp number.';
    err.style.display = 'block';
    return;
  }

  saveVisitorProfile(name, phone);
  persistCheckoutFormSession();
  
  if (!/^\d{6}$/.test(pincode)) {
    err.textContent = 'Please enter a valid 6-digit pincode.';
    err.style.display = 'block';
    return;
  }
  
  btn.disabled = true;
  btn.textContent = 'Processing...';
  
  const itemsTotal = shoppingCart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  let discountAmount = 0;
  let couponInfo = null;
  if (window._appliedCoupon && itemsTotal > 0) {
    // Enforce 1-time use per customer/device + phone verification
    if (isCouponLocallyUsed(window._appliedCoupon.code)) {
      window._appliedCoupon = null;
      updateCartUI();
      updateDeliveryPreview();
      err.textContent = `⚠️ Coupon already redeemed on this device (1-time limit). Total updated.`;
      err.style.display = 'block';
      btn.disabled = false;
      btn.textContent = '💳 Proceed to Payment';
      return;
    }
    const freshCoupon = (typeof Coupons !== 'undefined') ? await Coupons.findByCode(window._appliedCoupon.code) : window._appliedCoupon;
    if (!freshCoupon || !freshCoupon.is_active) {
      window._appliedCoupon = null;
      updateCartUI();
      updateDeliveryPreview();
      err.textContent = `⚠️ Applied coupon is no longer active. Total updated.`;
      err.style.display = 'block';
      btn.disabled = false;
      btn.textContent = '💳 Proceed to Payment';
      return;
    }
    if (isOncePerCustomerCoupon(freshCoupon.code) && typeof Orders !== 'undefined' && typeof Orders.hasPhoneUsedCoupon === 'function') {
      const usedOnPhone = await Orders.hasPhoneUsedCoupon(phone, freshCoupon.code);
      if (usedOnPhone) {
        await markCouponAsUsed(freshCoupon.id, freshCoupon.code);
        window._appliedCoupon = null;
        updateCartUI();
        updateDeliveryPreview();
        renderCheckoutPromoChip();
        err.textContent = `⚠️ Coupon ${freshCoupon.code} (1st Order Offer) is WhatsApp number par pehle hi use ho chuka hai. Total updated.`;
        err.style.display = 'block';
        btn.disabled = false;
        btn.textContent = '💳 Proceed to Payment';
        return;
      }
    }
    discountAmount = Math.round(itemsTotal * (freshCoupon.discount_percent / 100));
    couponInfo = freshCoupon;
  }
  const deliveryInfo = getDeliveryInfo(pincode) || DEFAULT_DELIVERY;
  const isFreeDelivery = itemsTotal >= FREE_DELIVERY_THRESHOLD;
  const actualDeliveryCharge = isFreeDelivery ? 0 : deliveryInfo.charge;
  const grandTotal = Math.max(0, itemsTotal - discountAmount) + actualDeliveryCharge;
  const combinedProductName = shoppingCart.map(item => `${item.name} (x${item.qty})`).join(', ');
  
  // Combine all details into the DB notes field
  const orderDateObj = new Date();
  const dateFormatted = orderDateObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeFormatted = orderDateObj.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  const orderDateTimeStr = `${dateFormatted}, ${timeFormatted}`;

  let couponNote = couponInfo ? `\nCoupon Applied: ${couponInfo.code} (${couponInfo.discount_percent}% OFF, Saved ₹${discountAmount})` : '';
  let deliveryNote = isFreeDelivery ? `FREE (₹0 - Promo over ₹${FREE_DELIVERY_THRESHOLD}, Saved ₹${deliveryInfo.charge})` : `₹${deliveryInfo.charge}`;
  const sourceStr = getSessionSourceSummary();
  const sourceNote = sourceStr ? `\nSource: ${sourceStr}` : '';
  const dbNotes = `Order Date & Time: ${orderDateTimeStr}\nEmail: ${email}\nPincode: ${pincode}\nAddress: ${address}\nDelivery Zone: ${deliveryInfo.label}\nDelivery Charge: ${deliveryNote}\nEstimated: ${deliveryInfo.days} days${sourceNote}${couponNote}\nNotes: ${notes}`;
  
  try {
    // Wait for any in-flight auto-draft save so we update the same row rather than creating a duplicate
    if (_draftSaveTimer) {
      clearTimeout(_draftSaveTimer);
      _draftSaveTimer = null;
    }
    try { await _draftSaveQueue; } catch (e) {}

    const draftPayload = {
      customer_name: name,
      customer_phone: phone,
      product_name: combinedProductName,
      amount: grandTotal,
      status: 'draft',
      notes: dbNotes
    };

    // Save/Update order as DRAFT — will become 'pending' only after WhatsApp confirmation
    const savedId = await upsertOrderDraftRow(draftPayload);
    const orderId = savedId || 'NEW';
    setActiveDraftOrderId(orderId);
    _lastDraftSignature = '';
    currentDraftDelivery = deliveryInfo;
    currentDraftCouponInfo = couponInfo ? { id: couponInfo.id, code: couponInfo.code } : null;
    
    // Build WhatsApp message (stored for later when user confirms)
    const E_WAVE = decodeURIComponent("%F0%9F%91%8B");
    const E_BOX = decodeURIComponent("%F0%9F%93%A6");
    const E_ID = decodeURIComponent("%F0%9F%86%94");
    const E_CAL = decodeURIComponent("%F0%9F%93%85");
    const E_BAG = decodeURIComponent("%F0%9F%9B%8D%EF%B8%8F");
    const E_TADA = decodeURIComponent("%F0%9F%8E%89");
    let waNum = ((window._siteSettings || {}).whatsapp_number || '918320979383').toString().replace(/\D/g, '');
    if (waNum.startsWith('0')) waNum = waNum.substring(1);
    if (waNum.length === 10) waNum = '91' + waNum;
    let msg = `Hi Crafted Core! ${E_WAVE}\n\nA new order has been placed + payment screenshot attached.\n\n${E_BOX} *ORDER DETAILS*\n━━━━━━━━━━━━━━━━━━\n${E_ID} *Order ID:* #${orderId}\n${E_CAL} *Date & Time:* ${orderDateTimeStr}\n\n${E_BAG} *Items*\n`;
    shoppingCart.forEach(item => {
      msg += `• ${item.qty} × ${item.name}\n`;
      if (item.size) msg += `  Size: ${item.size}\n`;
      if (item.color) msg += `  Color: ${item.color}\n`;
      if (item.custs && item.custs.length > 0) msg += `  Cust: ${item.custs.join(', ')}\n`;
      const prodRelPath = (typeof productSlugUrl === 'function')
        ? productSlugUrl({ id: item.id, name: item.name })
        : `/product.html?id=${item.id}`;
      const prodFullUrl = window.location.origin.startsWith('http') ? (window.location.origin + prodRelPath) : prodRelPath;
      const E_LINK = decodeURIComponent("%F0%9F%94%97");
      msg += `  ${E_LINK} Product: ${prodFullUrl}\n`;
      msg += `  Item Total: ₹${item.price * item.qty}\n\n`;
    });
    
    const E_USER = decodeURIComponent("%F0%9F%91%A4");
    const E_PIN = decodeURIComponent("%F0%9F%93%8D");
    const E_TRUCK = decodeURIComponent("%F0%9F%9A%9A");
    const E_NOTE = decodeURIComponent("%F0%9F%93%9D");
    
    msg += `${E_USER} *CUSTOMER DETAILS*\n`;
    msg += `Name: ${name}\n`;
    msg += `Phone: ${phone}\n`;
    msg += `Email: ${email}\n\n`;
    msg += `${E_PIN} *DELIVERY ADDRESS*\n${address}\nPincode: ${pincode}\n`;
    msg += `\n${E_TRUCK} *DELIVERY*\n`;
    msg += `Zone: ${deliveryInfo.label}\n`;
    msg += `Charge: ${isFreeDelivery ? 'FREE (Orders above ₹' + FREE_DELIVERY_THRESHOLD + ' ' + E_TADA + ')' : '₹' + deliveryInfo.charge}\n`;
    msg += `Estimated: ${deliveryInfo.days} days\n`;
    
    if (notes) msg += `\n${E_NOTE} *Notes:* ${notes}\n`;
    
    const E_MONEY = decodeURIComponent("%F0%9F%92%B0");
    const E_CAM = decodeURIComponent("%F0%9F%93%B8");
    const E_CHECK = decodeURIComponent("%E2%9C%85");
    
    msg += `\n${E_MONEY} *BILL SUMMARY*\n`;
    msg += `Items Subtotal: ₹${itemsTotal}\n`;
    if (couponInfo) {
      msg += `Coupon (${couponInfo.code}): -₹${discountAmount} (${couponInfo.discount_percent}% OFF)\n`;
    }
    msg += `Delivery: ${isFreeDelivery ? 'FREE (Order above ₹' + FREE_DELIVERY_THRESHOLD + ' ' + E_TADA + ')' : '₹' + actualDeliveryCharge}\n`;
    msg += `*GRAND TOTAL: ₹${grandTotal}*\n`;
    msg += `\n━━━━━━━━━━━━━━━━━━\n${E_CAM} Payment screenshot attached.\n${E_CHECK} Please review and process.`;
    
    currentDraftWaMsg = `https://api.whatsapp.com/send?phone=${waNum}&text=${encodeURIComponent(msg)}`;

    currentDraftPixelData = {
      content_ids: shoppingCart.map(item => String(item.id)),
      contents: shoppingCart.map(item => ({ id: String(item.id), quantity: item.qty || 1, item_price: parseFloat(item.price) || 0 })),
      content_type: 'product',
      num_items: shoppingCart.reduce((sum, item) => sum + (item.qty || 1), 0),
      value: grandTotal,
      currency: 'INR'
    };
    window.ccTrackPixel('AddPaymentInfo', currentDraftPixelData);

    // Close checkout modal, open UPI payment modal
    document.getElementById('frontOrderModal').style.display = 'none';
    openUpiPayModal(orderId, itemsTotal, actualDeliveryCharge, grandTotal, discountAmount, couponInfo ? couponInfo.code : '', isFreeDelivery);
    
    btn.disabled = false;
    btn.textContent = '💳 Proceed to Payment';
    
  } catch(e) {
    err.textContent = 'Something went wrong. Please try again.';
    err.style.display = 'block';
    btn.disabled = false;
    btn.textContent = '💳 Proceed to Payment';
  }
}

// Open UPI Payment Modal with dynamic amount
function openUpiPayModal(orderId, itemsTotal, deliveryCharge, grandTotal, discountAmount, couponCode, isFreeDelivery) {
  document.getElementById('upiOrderId').textContent = '#' + orderId;
  document.getElementById('upiAmount').textContent = grandTotal;
  let breakdown = `Items: ₹${itemsTotal}`;
  if (discountAmount && discountAmount > 0) {
    breakdown += ` - Discount (${couponCode}): ₹${discountAmount}`;
  }
  if (isFreeDelivery) {
    breakdown += ` + Delivery: <span style="color:#25D366;font-weight:700;">FREE</span>`;
  } else {
    breakdown += ` + Delivery: ₹${deliveryCharge}`;
  }
  document.getElementById('upiAmountBreakdown').innerHTML = breakdown;
  
  // UPI deep link
  const upiUrl = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(UPI_NAME)}&am=${grandTotal}&cu=INR&tn=${encodeURIComponent('Order #' + orderId)}`;
  document.getElementById('upiDeepLink').href = upiUrl;
  
  // Dynamic QR code via free API
  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(upiUrl)}`;
  document.getElementById('upiQrImg').src = qrApiUrl;
  
  const modal = document.getElementById('upiPayModal');
  modal.style.display = 'flex';
  modal.style.opacity = '0';
  setTimeout(() => { modal.style.transition = 'opacity 0.25s'; modal.style.opacity = '1'; }, 10);
}

function closeUpiModal() {
  document.getElementById('upiPayModal').style.display = 'none';
}

// Confirm order via WhatsApp — updates draft to pending
window.confirmOrderWhatsApp = confirmOrderViaWhatsApp;
async function confirmOrderViaWhatsApp() {
  const targetUrl = currentDraftWaMsg;
  const orderIdToConfirm = getActiveDraftOrderId();
  try {
    // Update order status from 'draft' to 'pending' in background
    if (orderIdToConfirm && orderIdToConfirm !== 'NEW') {
      Orders.updateStatus(orderIdToConfirm, 'pending').catch(e => console.log('Could not update order status:', e));
    }
    if (currentDraftCouponInfo) {
      await markCouponAsUsed(currentDraftCouponInfo.id, currentDraftCouponInfo.code);
      window._appliedCoupon = null;
    }
  } catch(e) {
    console.log('Could not update order status:', e);
  }
  
  if (currentDraftPixelData) {
    const purchaseOpts = (orderIdToConfirm && orderIdToConfirm !== 'NEW')
      ? { eventID: 'cc_order_' + orderIdToConfirm }
      : undefined;
    window.ccTrackPixel('Purchase', currentDraftPixelData, purchaseOpts);
  }

  // Clear cart & active draft session now that order is confirmed
  shoppingCart = [];
  saveCart();
  try { sessionStorage.removeItem(CC_CHECKOUT_FORM_KEY); } catch (e) {}
  
  // Close payment modal and open WhatsApp
  closeUpiModal();
  if (targetUrl) {
    const w = window.open(targetUrl, '_blank');
    if (!w || w.closed || typeof w.closed === 'undefined') {
      window.location.href = targetUrl;
    }
  }
  
  // Reset draft state
  setActiveDraftOrderId(null);
  _lastDraftSignature = '';
  currentDraftWaMsg = '';
  currentDraftDelivery = null;
  currentDraftCouponInfo = null;
  currentDraftPixelData = null;
}

// ===== WhatsApp / Contact Lead Capture =====
let _pendingWaAction = null;

function extractWaTextFromHref(href) {
  try {
    const u = new URL(href, window.location.origin);
    return u.searchParams.get('text') || '';
  } catch (e) {
    return '';
  }
}

function appendLeadDetailsToWaUrl(href, name, phone, message) {
  try {
    const u = new URL(href, window.location.origin);
    let txt = u.searchParams.get('text') || 'Hi CraftedCore!';
    const extras = [];
    if (message && !txt.includes(message)) extras.push(`Requirement: ${message}`);
    if (name) extras.push(`Name: ${name}`);
    if (phone) extras.push(`My WhatsApp: ${phone}`);
    if (extras.length > 0) txt += `\n\n${extras.join('\n')}`;
    if (u.hostname.includes('wa.me')) {
      const targetPhone = u.pathname.replace(/\D/g, '') || '918320979383';
      return `https://api.whatsapp.com/send?phone=${targetPhone}&text=${encodeURIComponent(txt)}`;
    }
    u.searchParams.set('text', txt);
    return u.toString();
  } catch (e) {
    return href;
  }
}

async function saveWhatsAppLeadToOrders({ name, phone, label, message, targetUrl }) {
  const cleanPhone = normalizePhone10(phone) || String(phone || '').replace(/\D/g, '');
  if (!cleanPhone || typeof Orders === 'undefined') return null;

  saveVisitorProfile(name, cleanPhone);
  const now = new Date();
  const dateTimeStr = `${now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}`;
  const sourceStr = getSessionSourceSummary();
  const cleanMsg = String(message || '').trim().slice(0, 400);
  const pagePath = window.location.pathname || '/';
  const notesLines = [
    `Inquiry Type: WhatsApp / Contact`,
    `Order Date & Time: ${dateTimeStr}`,
    sourceStr ? `Source: ${sourceStr}` : '',
    `Page: ${pagePath}`,
    `Button: ${label || 'WhatsApp'}`,
    cleanMsg ? `Message: ${cleanMsg}` : '',
    targetUrl ? `Link Target: ${targetUrl.slice(0, 120)}` : ''
  ].filter(Boolean);

  try {
    const res = await Orders.create({
      customer_name: (name && name.trim()) ? name.trim() : `WhatsApp Lead (${cleanPhone})`,
      customer_phone: cleanPhone,
      product_name: `💬 WhatsApp: ${label || 'Contact Inquiry'}`,
      amount: 0,
      status: 'draft',
      notes: notesLines.join('\n'),
      created_at: now.toISOString()
    });
    return (res && res.length > 0) ? res[0].id : null;
  } catch (e) {
    return null;
  }
}

function launchWaTarget(action) {
  if (!action || !action.targetUrl) return;
  if (action.useQrModal) {
    openQR(action.targetUrl, true);
  } else {
    const w = window.open(action.targetUrl, '_blank');
    if (!w || w.closed || typeof w.closed === 'undefined') {
      window.location.href = action.targetUrl;
    }
  }
}

function openWaLeadModal(action) {
  _pendingWaAction = action;
  const modal = document.getElementById('waLeadModal');
  if (!modal) {
    window.ccTrackPixel('Contact', { content_name: action.contactLabel || 'WhatsApp' });
    launchWaTarget(action);
    return;
  }
  const profile = getVisitorProfile();
  const chip = document.getElementById('waLeadContextChip');
  const nameInput = document.getElementById('waLeadName');
  const phoneInput = document.getElementById('waLeadPhone');
  const msgInput = document.getElementById('waLeadMsg');
  const errEl = document.getElementById('waLeadError');

  if (chip) {
    if (action.contactLabel) {
      chip.textContent = `📌 ${action.contactLabel}`;
      chip.style.display = 'block';
    } else {
      chip.style.display = 'none';
    }
  }
  if (nameInput) nameInput.value = profile.name || '';
  if (phoneInput) phoneInput.value = profile.phone || '';
  if (msgInput) msgInput.value = '';
  if (errEl) errEl.style.display = 'none';

  modal.style.display = 'flex';
  modal.style.opacity = '0';
  setTimeout(() => {
    modal.style.transition = 'opacity 0.2s';
    modal.style.opacity = '1';
    if (phoneInput) phoneInput.focus();
  }, 10);
}

function closeWaLeadModal() {
  const modal = document.getElementById('waLeadModal');
  if (modal) modal.style.display = 'none';
  _pendingWaAction = null;
}

async function submitWaLeadModal() {
  const action = _pendingWaAction;
  if (!action) {
    closeWaLeadModal();
    return;
  }
  const name = (document.getElementById('waLeadName')?.value || '').trim();
  const rawPhone = (document.getElementById('waLeadPhone')?.value || '').trim();
  const phone = normalizePhone10(rawPhone);
  const message = (document.getElementById('waLeadMsg')?.value || '').trim();
  const errEl = document.getElementById('waLeadError');
  const btn = document.getElementById('waLeadSubmitBtn');

  if (errEl) errEl.style.display = 'none';
  if (!phone) {
    if (errEl) {
      errEl.textContent = 'Please enter a valid 10-digit WhatsApp number.';
      errEl.style.display = 'block';
    }
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Opening WhatsApp...';
  }

  const finalUrl = appendLeadDetailsToWaUrl(action.targetUrl, name, phone, message);
  const leadMsg = message || action.defaultMessage || '';

  // Wait briefly (max 450ms) so DB insert finishes cleanly before redirect/tab switch
  try {
    await Promise.race([
      saveWhatsAppLeadToOrders({
        name,
        phone,
        label: action.contactLabel,
        message: leadMsg,
        targetUrl: finalUrl
      }),
      new Promise(resolve => setTimeout(resolve, 450))
    ]);
  } catch (e) {}

  window.ccTrackPixel('Contact', { content_name: action.contactLabel || 'WhatsApp' });

  if (btn) {
    btn.disabled = false;
    btn.textContent = '💬 Continue to WhatsApp';
  }

  closeWaLeadModal();
  launchWaTarget({ ...action, targetUrl: finalUrl });
}

// ===== Intercept Static WhatsApp Order Clicks to add Image URL, Capture Number & Track =====
document.addEventListener('click', (e) => {
  const waBtn = e.target.closest('a[href*="wa.me"], a[href*="api.whatsapp.com"]');
  if (!waBtn) return;

  if (!waBtn.dataset.origHref) waBtn.dataset.origHref = waBtn.href;
  const origHref = waBtn.dataset.origHref;

  const card = waBtn.closest('.product-card');
  const qoTitleEl = waBtn.querySelector('.qo-title');
  const cardTitleEl = card ? (card.querySelector('.product-title') || card.querySelector('.product-name')) : null;
  let contactLabel = (qoTitleEl && qoTitleEl.textContent.trim())
    || (cardTitleEl && cardTitleEl.textContent.trim())
    || waBtn.getAttribute('title')
    || waBtn.textContent.trim().slice(0, 60)
    || 'WhatsApp';
  let targetUrl = origHref;
  let useQrModal = false;
  let defaultMessage = extractWaTextFromHref(origHref);

  if (card && origHref.includes('wa.me')) {
    let hrefUrl;
    try { hrefUrl = new URL(origHref); } catch (err) { return; }

    let text = hrefUrl.searchParams.get('text') || '';
    const img = card.querySelector('img');
    const imgUrl = img ? img.src : '';
    if (imgUrl && !text.includes(imgUrl) && !text.includes('Product Image:')) {
      text += `\n\n*Product Image:* ${imgUrl}`;
    }

    let waNum = ((window._siteSettings || {}).whatsapp_number || '918320979383').toString().replace(/\D/g, '');
    if (waNum.startsWith('0')) waNum = waNum.substring(1);
    if (waNum.length === 10) waNum = '91' + waNum;
    targetUrl = `https://api.whatsapp.com/send?phone=${waNum}&text=${encodeURIComponent(text)}`;
    useQrModal = true;
    defaultMessage = text;
  }

  const profile = getVisitorProfile();
  if (!profile.phone) {
    e.preventDefault();
    openWaLeadModal({
      targetUrl,
      useQrModal,
      contactLabel,
      defaultMessage
    });
    return;
  }

  // Known returning visitor phone: log lead immediately & fire Contact once
  window.ccTrackPixel('Contact', { content_name: contactLabel });
  const enrichedUrl = appendLeadDetailsToWaUrl(targetUrl, profile.name, profile.phone, '');
  saveWhatsAppLeadToOrders({
    name: profile.name,
    phone: profile.phone,
    label: contactLabel,
    message: defaultMessage,
    targetUrl: enrichedUrl
  });

  if (useQrModal) {
    e.preventDefault();
    openQR(enrichedUrl, true);
  } else if (waBtn.target !== '_blank') {
    e.preventDefault();
    setTimeout(() => { window.location.href = enrichedUrl; }, 180);
  } else {
    waBtn.href = enrichedUrl;
  }
});

// ===== QR Code Modal Logic (Legacy — kept for non-cart flows) =====
let currentWaLink = '';
let _qrContactAlreadyTracked = false;

window.openQR = function(waLink, contactAlreadyTracked = false) {
  currentWaLink = waLink;
  _qrContactAlreadyTracked = !!contactAlreadyTracked;
  // For cart checkout, the UPI modal handles everything
  // This is only used for static WhatsApp order clicks now
  const modal = document.getElementById('qrModal');
  if (modal) {
    modal.style.display = 'flex';
    modal.style.opacity = '0';
    setTimeout(() => { modal.style.transition='opacity 0.2s'; modal.style.opacity='1'; }, 10);
  } else {
    // Fallback if modal not present
    window.location.href = waLink;
  }
};

window.closeQR = function() {
  const modal = document.getElementById('qrModal');
  if (modal) {
    modal.style.display = 'none';
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const qrWaBtn = document.getElementById('qrWaBtn');
  if (qrWaBtn) {
    qrWaBtn.onclick = () => {
      const link = currentWaLink;
      if (!_qrContactAlreadyTracked) {
        window.ccTrackPixel('Contact', { content_name: 'QR WhatsApp Confirm' });
      }
      _qrContactAlreadyTracked = false;
      closeQR();
      if (link) {
        const w = window.open(link, '_blank');
        if (!w || w.closed || typeof w.closed === 'undefined') {
          window.location.href = link;
        }
      }
    };
  }
});

// ===== Page Load Initialization =====
document.addEventListener('DOMContentLoaded', () => {
  initScrollAnimations();
  initTypingEffect();
  initCounters();
  initProductCardEffects();
  createGoldParticles();
  initWhatsAppPulse();

  // Load dynamic data from DB if available
  loadDynamicProducts();
  loadDynamicFeatured();
  loadDynamicCategories();
  loadDynamicReviews();
  injectCartUI();
  loadPublicCouponsData();
  initNavbarActions();
  initFreeDeliveryPopup();
  
  if (typeof applyDynamicSettings === 'function') {
    applyDynamicSettings();
  }

  // Animate hero content on load
  const heroContent = document.querySelector('.hero-text');
  if (heroContent) {
    const children = heroContent.children;
    Array.from(children).forEach((child, i) => {
      child.style.opacity = '0';
      child.style.transform = 'translateY(25px)';
      setTimeout(() => {
        child.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        child.style.opacity = '1';
        child.style.transform = 'translateY(0)';
      }, 200 + i * 150);
    });
  }
});


// =============================================
// Modern Shopify-Style Header Actions
// (Search Modal, Account Menu, Nav Cart Badge)
// =============================================
let allSearchProductsCache = null;

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
}

function updateNavCartBadge() {
  const badge = document.getElementById('navCartBadge');
  if (!badge) return;
  const cart = JSON.parse(localStorage.getItem('cc_cart')) || (typeof shoppingCart !== 'undefined' ? shoppingCart : []);
  const total = cart.reduce((sum, item) => sum + (parseInt(item.qty) || 1), 0);
  badge.textContent = total;
  badge.style.display = total > 0 ? 'flex' : 'none';
}

function injectNavbarModals() {
  // Inject Search Overlay & Modal if not present
  if (!document.getElementById('searchModal')) {
    const searchHTML = `
      <div class="search-overlay" id="searchOverlay" onclick="closeSearchModal()"></div>
      <div class="search-modal" id="searchModal">
        <div class="search-header-bar">
          <div class="search-input-wrap">
            <span class="search-input-icon">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </span>
            <input type="search" id="ccGlobalSearchInput" class="search-input-field" placeholder="Search gifts, personalized mugs, bottles..." autocomplete="off" />
          </div>
          <button class="search-modal-close" onclick="closeSearchModal()" aria-label="Close search">&times;</button>
        </div>
        <div class="search-body-content" id="searchResultsBox"></div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', searchHTML);
    
    const searchInput = document.getElementById('ccGlobalSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => handleSearchInput(e.target.value));
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const firstResult = document.querySelector('.search-result-card');
          if (firstResult) firstResult.click();
        }
      });
    }
  }

  // Inject Account Overlay & Modal if not present
  if (!document.getElementById('accountModal')) {
    const accountHTML = `
      <div class="account-overlay" id="accountOverlay" onclick="toggleAccountMenu(false)"></div>
      <div class="account-modal" id="accountModal">
        <div class="account-modal-header">
          <div class="account-avatar">
            <img src="/images/help-support-icon.png" alt="Help &amp; Support" width="22" height="22" style="filter: brightness(0) invert(1); opacity: 0.9;" />
          </div>
          <div style="flex:1;">
            <div class="account-modal-title">Help & Support</div>
            <div class="account-modal-sub">Order assistance & quick help</div>
          </div>
          <button class="account-close-btn" onclick="toggleAccountMenu(false)" aria-label="Close">&times;</button>
        </div>
        <div class="account-modal-links">
          <a href="https://wa.me/+918320979383?text=Hello!%20I%20want%20to%20track%20my%20order." target="_blank" class="account-link-item">
            <span class="account-item-icon">📦</span>
            <div class="account-item-info">
              <div class="account-item-title">Track My Order</div>
              <div class="account-item-sub">Instant tracking via WhatsApp</div>
            </div>
            <span class="account-item-arrow">›</span>
          </a>
          <a href="https://wa.me/+918320979383?text=Hello!%20I%20need%20help%20with%20an%20order." target="_blank" class="account-link-item">
            <span class="account-item-icon">💬</span>
            <div class="account-item-info">
              <div class="account-item-title">WhatsApp Support</div>
              <div class="account-item-sub">+91 83209 79383 (Fast reply)</div>
            </div>
            <span class="account-item-arrow">›</span>
          </a>
          <a href="/customize-yours-now.html" class="account-link-item">
            <span class="account-item-icon">🎨</span>
            <div class="account-item-info">
              <div class="account-item-title">Custom Order Request</div>
              <div class="account-item-sub">Create your bespoke gift</div>
            </div>
            <span class="account-item-arrow">›</span>
          </a>
          <a href="/faq.html" class="account-link-item">
            <span class="account-item-icon">❓</span>
            <div class="account-item-info">
              <div class="account-item-title">FAQs & Policies</div>
              <div class="account-item-sub">Shipping & return details</div>
            </div>
            <span class="account-item-arrow">›</span>
          </a>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', accountHTML);
  }
}

async function openSearchModal() {
  injectNavbarModals();
  const modal = document.getElementById('searchModal');
  const overlay = document.getElementById('searchOverlay');
  const input = document.getElementById('ccGlobalSearchInput');
  if (!modal || !overlay) return;
  
  overlay.classList.add('active');
  modal.classList.add('active');
  
  if (input) {
    input.value = '';
    setTimeout(() => input.focus(), 150);
  }
  
  renderSearchSuggestions();
  
  if (!allSearchProductsCache && typeof Products !== 'undefined') {
    try {
      allSearchProductsCache = await Products.getAll();
    } catch (e) {
      console.warn('Search pre-fetch error:', e);
    }
  }
}

function closeSearchModal() {
  const modal = document.getElementById('searchModal');
  const overlay = document.getElementById('searchOverlay');
  if (modal) modal.classList.remove('active');
  if (overlay) overlay.classList.remove('active');
}

function renderSearchSuggestions() {
  const container = document.getElementById('searchResultsBox');
  if (!container) return;
  container.innerHTML = `
    <div class="search-suggestion-header">🔥 Popular Searches</div>
    <div class="search-tag-pills">
      <button type="button" class="search-tag-pill" onclick="quickSearchTag('Mug')">☕ Custom Mugs</button>
      <button type="button" class="search-tag-pill" onclick="quickSearchTag('Bottle')">💧 Temp Bottles</button>
      <button type="button" class="search-tag-pill" onclick="quickSearchTag('Bracelet')">✨ Gold Bracelets</button>
      <button type="button" class="search-tag-pill" onclick="quickSearchTag('Wallet')">💼 Leather Wallets</button>
      <button type="button" class="search-tag-pill" onclick="quickSearchTag('T-Shirt')">👕 Oversize Tees</button>
      <button type="button" class="search-tag-pill" onclick="quickSearchTag('Locket')">💖 Photo Lockets</button>
    </div>
  `;
}

function quickSearchTag(tag) {
  const input = document.getElementById('ccGlobalSearchInput');
  if (input) {
    input.value = tag;
    handleSearchInput(tag);
  }
}

let _pixelSearchTimer = null;
let _lastPixelSearch = '';

async function handleSearchInput(val) {
  const q = (val || '').trim().toLowerCase();
  const container = document.getElementById('searchResultsBox');
  if (!container) return;
  
  if (!q) {
    clearTimeout(_pixelSearchTimer);
    renderSearchSuggestions();
    return;
  }

  if (q.length >= 2) {
    clearTimeout(_pixelSearchTimer);
    _pixelSearchTimer = setTimeout(() => {
      if (q !== _lastPixelSearch) {
        _lastPixelSearch = q;
        window.ccTrackPixel('Search', { search_string: q });
      }
    }, 800);
  }
  
  if (!allSearchProductsCache && typeof Products !== 'undefined') {
    allSearchProductsCache = await Products.getAll();
  }
  
  const prods = allSearchProductsCache || [];
  const matches = prods.filter(p => {
    const nameMatch = p.name && p.name.toLowerCase().includes(q);
    const catMatch = p.category_name && p.category_name.toLowerCase().includes(q);
    const descMatch = p.description && p.description.toLowerCase().includes(q);
    return nameMatch || catMatch || descMatch;
  });
  
  if (matches.length === 0) {
    container.innerHTML = `
      <div class="search-empty">
        <div style="font-size:2.2rem;margin-bottom:0.5rem;">🔍</div>
        <p>No products found for "<strong>${escapeHtml(q)}</strong>"</p>
        <div style="font-size:0.82rem;color:var(--text-muted);margin-top:0.4rem;">Try searching for mugs, bottles, wallets, or bracelets.</div>
      </div>
    `;
    return;
  }
  
  let html = `<div class="search-results-count">${matches.length} product${matches.length > 1 ? 's' : ''} found</div>`;
  html += '<div class="search-results-grid">';
  matches.slice(0, 10).forEach(p => {
    const img = p.image_url ? p.image_url.split(',')[0].trim() : '/images/product_mug.jpg';
    const pHref = (typeof productSlugUrl === 'function') ? productSlugUrl(p) : `/product.html?id=${p.id}`;
    html += `
      <a href="${pHref}" class="search-result-card" onclick="closeSearchModal()">
        <img src="${img}" alt="${escapeHtml(p.name)}" class="search-result-img" />
        <div class="search-result-details">
          <div class="search-result-cat">${p.category_name || 'Personalized Gift'}</div>
          <div class="search-result-title">${escapeHtml(p.name)}</div>
          <div class="search-result-price">₹${p.price} ${(() => { const orig = (typeof getProductOriginalPrice === 'function') ? getProductOriginalPrice(p) : p.original_price; return orig ? `<span class="search-orig-price">₹${orig}</span>` : ''; })()}</div>
        </div>
      </a>
    `;
  });
  html += '</div>';
  if (matches.length > 10) {
    html += `<div style="text-align:center;margin-top:1rem;"><a href="/products.html" class="btn btn-outline" style="font-size:0.85rem;padding:0.5rem 1rem;">View All Products (${matches.length})</a></div>`;
  }
  container.innerHTML = html;
}

function toggleAccountMenu(forceState) {
  injectNavbarModals();
  const modal = document.getElementById('accountModal');
  const overlay = document.getElementById('accountOverlay');
  if (!modal || !overlay) return;
  
  const isOpen = modal.classList.contains('active');
  const shouldOpen = typeof forceState === 'boolean' ? forceState : !isOpen;
  
  if (shouldOpen) {
    modal.classList.add('active');
    overlay.classList.add('active');
  } else {
    modal.classList.remove('active');
    overlay.classList.remove('active');
  }
}

function initNavbarActions() {
  injectNavbarModals();
  updateNavCartBadge();
  
  // Close search/account modals with Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeSearchModal();
      toggleAccountMenu(false);
      closeFreeDeliveryPopup();
    }
  });
}

// ===== Free Delivery Promotional Popup (2-3s Delay) =====
function initFreeDeliveryPopup() {
  if (sessionStorage.getItem('cc_fd_popup_closed')) return;

  setTimeout(() => {
    if (sessionStorage.getItem('cc_fd_popup_closed')) return;
    
    let popup = document.getElementById('fdPopupOverlay');
    if (!popup) {
      const html = `
        <div class="fd-popup-overlay" id="fdPopupOverlay" onclick="if(event.target===this)closeFreeDeliveryPopup()">
          <div class="fd-popup-card">
            <button class="fd-popup-close" onclick="closeFreeDeliveryPopup()" aria-label="Close">&times;</button>
            <div class="fd-popup-badge">✨ SPECIAL STORE OFFER</div>
            <div class="fd-popup-icon-wrap">
              <span class="fd-popup-icon">🚚</span>
            </div>
            <h3 class="fd-popup-title">FREE DELIVERY</h3>
            <p class="fd-popup-subtitle">On All Orders Above <span class="fd-highlight">₹1,999</span></p>
            <p class="fd-popup-desc">Get 100% free doorstep delivery across India on all your custom & personalized gift orders!</p>
            <button type="button" class="fd-coupon-pill" onclick="copyPromoCode('CRAFTED10'); closeFreeDeliveryPopup();">
              🎟️ <b>1st Order Bonus:</b> Tap to get <b>10% OFF</b> with code <span>CRAFTED10</span>
            </button>
          </div>
        </div>
      `;
      document.body.insertAdjacentHTML('beforeend', html);
      popup = document.getElementById('fdPopupOverlay');
    }

    if (popup) {
      requestAnimationFrame(() => {
        popup.classList.add('show');
      });
    }
  }, 2500);
}

function closeFreeDeliveryPopup() {
  const popup = document.getElementById('fdPopupOverlay');
  if (popup) {
    popup.classList.remove('show');
    setTimeout(() => {
      popup.style.display = 'none';
    }, 400);
  }
  sessionStorage.setItem('cc_fd_popup_closed', '1');
}
