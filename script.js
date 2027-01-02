(function () {
  'use strict';

  // ===== Theme =====
  // The design system is light-only; tokens live on :root in style.css.
  document.documentElement.setAttribute('data-theme', 'light');

  var heroHeading = document.querySelector('.hero-title');
  if (heroHeading && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    heroHeading.classList.add('hero-reveal');
  }

  // ===== "Why work with me" visitor-controlled slider =====
  (function () {
    var viewport = document.querySelector('[data-cow-slider]');
    if (!viewport) return;

    var cards = Array.prototype.slice.call(viewport.querySelectorAll('[data-cow-card]'));
    var dots = Array.prototype.slice.call(document.querySelectorAll('[data-cow-dots] .cow-dot'));
    if (cards.length < 2) return;

    var index = 0;

    function show(next, direction) {
      var count = cards.length;
      index = (next % count + count) % count;

      // Cards are laid out as a vertical ring: everything the deck has passed
      // (behind the active card) parks above, everything still to come parks
      // below. So stepping down brings the next card up from underneath, and
      // stepping up brings the previous card down from overhead.
      if (direction) viewport.setAttribute('data-cow-dir', direction > 0 ? 'down' : 'up');

      cards.forEach(function (card, i) {
        var active = i === index;
        var behind = ((i - index) + count) % count > count / 2;
        card.classList.toggle('is-active', active);
        card.classList.toggle('is-above', !active && behind);
        card.setAttribute('aria-hidden', active ? 'false' : 'true');
        // Inactive cards hold buttons — take them out of the tab order too.
        card.inert = !active;
      });

      dots.forEach(function (dot, i) {
        var active = i === index;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', active ? 'true' : 'false');
        dot.tabIndex = active ? 0 : -1;
      });
    }

    var prevBtn = document.querySelector('[data-cow-prev]');
    var nextBtn = document.querySelector('[data-cow-next]');
    if (prevBtn) prevBtn.addEventListener('click', function () { show(index - 1, -1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { show(index + 1, 1); });

    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () { show(i, i > index ? 1 : -1); });
    });

    // Keyboard: up/down or left/right moves through the cards.
    viewport.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        show(index + 1, 1); event.preventDefault();
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        show(index - 1, -1); event.preventDefault();
      }
    });

    // Vertical swipe on touch devices.
    var startY = null;
    viewport.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'touch') startY = event.clientY;
    });
    viewport.addEventListener('pointerup', function (event) {
      if (startY === null) return;
      var delta = event.clientY - startY;
      startY = null;
      if (Math.abs(delta) < 24) return;
      show(index + (delta < 0 ? 1 : -1), delta < 0 ? 1 : -1);
    });
    viewport.addEventListener('pointercancel', function () { startY = null; });

    show(0);
  })();

  // ===== Chapter navigation (editorial single-page) =====
  var chapterOrder = ['about', 'projects', 'services', 'experience', 'contact'];

  function getTabByName(tabName) {
    return document.querySelector('[data-tab-name="' + tabName + '"]');
  }

  function syncChapterNav(tabName, options) {
    var opts = options || {};
    document.querySelectorAll('.tab-btn[data-tab-target]').forEach(function (btn) {
      var selected = btn.getAttribute('data-tab-target') === tabName;
      btn.classList.toggle('tab-active', selected);
      if (selected) btn.setAttribute('aria-current', 'location');
      else btn.removeAttribute('aria-current');
    });
    document.querySelectorAll('[data-rail]').forEach(function (rail) {
      rail.classList.toggle('is-current', rail.getAttribute('data-rail') === tabName);
    });
    var mobileNav = document.querySelector('.chapter-nav-mobile');
    var mobileTab = mobileNav && mobileNav.querySelector('.tab-btn[data-tab-target="' + tabName + '"]');
    if (mobileNav && mobileTab) {
      var mobileNavRect = mobileNav.getBoundingClientRect();
      var mobileTabRect = mobileTab.getBoundingClientRect();
      var mobileTarget = mobileNav.scrollLeft + mobileTabRect.left - mobileNavRect.left - (mobileNav.clientWidth - mobileTabRect.width) / 2;
      var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      mobileNav.scrollTo({ left: Math.max(0, mobileTarget), behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    document.querySelectorAll('.tab-content[data-tab-name]').forEach(function (section) {
      var active = section.getAttribute('data-tab-name') === tabName;
      if (active) section.setAttribute('data-tab-active', 'true');
      else section.removeAttribute('data-tab-active');
      section.classList.toggle('is-current', active);
      section.setAttribute('aria-hidden', 'false');
      section.removeAttribute('data-tab-hidden');
      section.removeAttribute('data-tab-state');
    });
    if (opts.updateMeta !== false) setTabMeta(tabName);
  }

  function scrollToChapter(tabName, behavior) {
    var target = getTabByName(tabName);
    if (!target) return;
    var header = document.querySelector('.masthead');
    var offset = (header ? header.getBoundingClientRect().height : 0) + 18;
    var top = target.getBoundingClientRect().top + window.scrollY - offset;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : (behavior || 'smooth') });
  }

  function openTab(event, tabName, options) {
    var opts = options || {};
    var targetTab = getTabByName(tabName);
    if (!targetTab) return;
    if (event && event.preventDefault) event.preventDefault();

    syncChapterNav(tabName, { updateMeta: true });

    if (opts.scroll !== false) {
      scrollToChapter(tabName, opts.behavior || 'smooth');
    }

    if (tabName === 'about' && window.resetCounters) {
      setTimeout(window.resetCounters, 100);
    }
    requestAnimationFrame(updateScrollProgress);
  }

  // Make openTab globally available
  window.openTab = openTab;

  // Chapter controls scroll through the single-page portfolio.
  document.querySelectorAll('.chapter-nav, .chapter-nav-mobile').forEach(function (tabList) {
    tabList.addEventListener('click', function (event) {
      var button = event.target.closest('.tab-btn[data-tab-target]');
      if (!button) return;
      event.preventDefault();
      openTab(event, button.getAttribute('data-tab-target'));
    });
    tabList.addEventListener('keydown', function (event) {
      var buttons = Array.prototype.slice.call(tabList.querySelectorAll('.tab-btn[data-tab-target]'));
      var currentIndex = buttons.indexOf(event.target);
      if (currentIndex < 0) return;
      var nextIndex = currentIndex;
      if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % buttons.length;
      else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + buttons.length) % buttons.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = buttons.length - 1;
      else return;
      event.preventDefault();
      buttons[nextIndex].focus();
      buttons[nextIndex].click();
    });
  });

  // Open tab by index (for cross-linking). Index maps to chapter order, not DOM duplicates.
  function openTabByIndex(index) {
    var name = chapterOrder[index];
    if (name) openTab(null, name);
  }

  window.openTabByIndex = openTabByIndex;

  // ===== Tab meta =====
  // Single-page site: the URL stays exactly where it is. These entries only
  // drive document.title/description so a tab change still reads correctly in
  // the browser tab and when the page is shared.
  var TAB_META = {
    about: {
      title: 'Hire Borhan Uddin Fahim | ASP.NET Core & C# Backend Developer',
      desc: 'Hire Borhan Uddin Fahim, ASP.NET Core & C# backend developer with 3+ years building secure, scalable SaaS and enterprise apps. Freelance & contract work worldwide.'
    },
    services: {
      title: 'ASP.NET Core & Backend Development Services | Borhan Uddin Fahim',
      desc: 'Hire Borhan Uddin Fahim for ASP.NET Core and C# backend development — SaaS platforms, custom enterprise software, REST APIs, and database performance tuning.'
    },
    projects: {
      title: 'Projects & Case Studies | Borhan Uddin Fahim',
      desc: 'Enterprise ASP.NET Core projects by Borhan Uddin Fahim: multi-tenant SaaS HRM, ERP, accounting, CRM, and OKR systems built to scale.'
    },
    experience: {
      title: 'Experience & Education | Borhan Uddin Fahim',
      desc: 'Experience and education of Borhan Uddin Fahim — backend software engineer working with ASP.NET Core, C#, and SQL Server.'
    },
    contact: {
      title: 'Contact & Hire | Borhan Uddin Fahim — ASP.NET Core Developer',
      desc: 'Contact Borhan Uddin Fahim to hire an ASP.NET Core backend developer for freelance or contract work. Email, WhatsApp, or send your project requirements.'
    }
  };

  function setMeta(selector, attr, value) {
    var el = document.querySelector(selector);
    if (el) el.setAttribute(attr, value);
  }

  function setTabMeta(tabName) {
    var meta = TAB_META[tabName];
    if (!meta) return;
    document.title = meta.title;
    setMeta('meta[name="description"]', 'content', meta.desc);
    setMeta('meta[property="og:title"]', 'content', meta.title);
    setMeta('meta[property="og:description"]', 'content', meta.desc);
    setMeta('meta[name="twitter:title"]', 'content', meta.title);
    setMeta('meta[name="twitter:description"]', 'content', meta.desc);
  }

  // Initialise chapter state. All chapters remain visible in the editorial layout.
  document.querySelectorAll('.tab-content[data-tab-name]').forEach(function (section) {
    section.setAttribute('aria-hidden', 'false');
    section.removeAttribute('data-tab-hidden');
    section.removeAttribute('data-tab-state');
  });
  syncChapterNav('about', { updateMeta: true });

  // Update active chapter on scroll (keeps nav/rail/meta in sync with reading position).
  (function () {
    var sections = Array.prototype.slice.call(document.querySelectorAll('.tab-content[data-tab-name]'));
    if (!sections.length || !('IntersectionObserver' in window)) return;
    var current = 'about';
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var name = entry.target.getAttribute('data-tab-name');
        if (!name || name === current) return;
        current = name;
        syncChapterNav(name, { updateMeta: true });
      });
    }, { rootMargin: '-20% 0px -55% 0px', threshold: 0 });
    sections.forEach(function (section) { observer.observe(section); });
  })();

  // ===== Animated Counters =====
  function animateSingleCounter(counter) {
    if (counter.dataset.animated) return;
    counter.dataset.animated = 'true';
    const target = parseInt(counter.getAttribute('data-target'));
    const suffix = counter.getAttribute('data-suffix') || '+';
    const duration = 1500;
    const startTime = performance.now();

    function update(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      counter.textContent = Math.ceil(eased * target) + (progress >= 1 ? suffix : '');
      if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
  }

  function setupCounterObserver() {
    const counters = document.querySelectorAll('[data-target]');
    if (!counters.length) return;

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateSingleCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.1 });

      counters.forEach(function (counter) {
        counter.dataset.animated = '';
        observer.observe(counter);
      });

      // Also expose a reset function for tab switching
      window.resetCounters = function () {
        counters.forEach(function (c) {
          c.dataset.animated = '';
          c.textContent = '0';
        });
        // Re-observe
        counters.forEach(function (counter) {
          observer.observe(counter);
        });
      };
    } else {
      // Fallback: just show final values
      counters.forEach(function (counter) {
        const target = parseInt(counter.getAttribute('data-target'));
        const suffix = counter.getAttribute('data-suffix') || '+';
        counter.textContent = target + suffix;
      });
    }
  }

  setupCounterObserver();

  // ===== Scroll Progress =====
  var scrollProgress = document.getElementById('scroll-progress');

  function updateScrollProgress() {
    if (!scrollProgress) return;
    var doc = document.documentElement;
    var scrollTop = window.scrollY || doc.scrollTop || 0;
    var maxScroll = (doc.scrollHeight || 0) - (window.innerHeight || doc.clientHeight || 0);
    var progress = maxScroll > 0 ? (scrollTop / maxScroll) : 0;
    scrollProgress.style.transform = 'scaleX(' + Math.min(1, Math.max(0, progress)) + ')';
  }

  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  window.addEventListener('resize', updateScrollProgress);
  requestAnimationFrame(updateScrollProgress);

  // ===== Service Category Filter Tabs =====
  (function () {
    var filterList = document.querySelector('.service-filter-list');
    if (!filterList) return;
    var filterTabs = Array.prototype.slice.call(filterList.querySelectorAll('.service-filter-tab'));
    var serviceCategories = Array.prototype.slice.call(document.querySelectorAll('#services-grid > [data-category]'));
    var disciplineTabs = filterTabs.filter(function (t) { return t.getAttribute('data-filter') !== 'all'; });
    var activeFilter = 'all';

    // Highlight the discipline currently in view without hiding other categories.
    function setActiveDiscipline(filter, markLocation) {
      disciplineTabs.forEach(function (t) {
        var active = t.getAttribute('data-filter') === filter;
        t.classList.toggle('is-inview', active);
        if (active && markLocation) t.setAttribute('aria-current', 'location');
        else t.removeAttribute('aria-current');
      });
    }

    function updateDisciplineOnScroll() {
      if (activeFilter !== 'all') return;
      var anchor = window.innerHeight * 0.28;
      var current = null;
      serviceCategories.forEach(function (cat) {
        if (cat.hidden) return;
        if (cat.getBoundingClientRect().top <= anchor) {
          current = cat.getAttribute('data-category');
        }
      });
      if (!current && serviceCategories.length) {
        current = serviceCategories[0].getAttribute('data-category');
      }
      setActiveDiscipline(current, true);
    }

    var spyQueued = false;
    function queueDisciplineSpy() {
      if (spyQueued) return;
      spyQueued = true;
      requestAnimationFrame(function () {
        spyQueued = false;
        updateDisciplineOnScroll();
      });
    }

    function selectFilter(tab) {
      var filter = tab.getAttribute('data-filter');
      activeFilter = filter;

      filterTabs.forEach(function (t) {
        var selected = t === tab;
        t.setAttribute('aria-pressed', selected ? 'true' : 'false');
        t.classList.toggle('btn-primary', selected);
        t.classList.toggle('btn-outline', !selected);
      });

      serviceCategories.forEach(function (cat) {
        var show = filter === 'all' || filter === cat.getAttribute('data-category');
        cat.hidden = !show;
        if (show) {
          cat.classList.remove('filter-enter');
          void cat.offsetWidth;
          cat.classList.add('filter-enter');
        }
      });

      if (filter === 'all') {
        updateDisciplineOnScroll();
      } else {
        setActiveDiscipline(filter, false);
      }
    }

    filterList.addEventListener('click', function (event) {
      var tab = event.target.closest('.service-filter-tab');
      if (tab) selectFilter(tab);
    });

    window.addEventListener('scroll', queueDisciplineSpy, { passive: true });
    window.addEventListener('resize', queueDisciplineSpy);
    queueDisciplineSpy();
  })();

  // ===== Direct Service Request & Cross-linking =====
  window.requestCustomService = function (serviceName) {
    openTabByIndex(4); // Switch to Contact tab
    setTimeout(function () {
      var serviceSelect = document.getElementById('service-select');
      var subjectInput = document.getElementById('subject');
      var messageInput = document.getElementById('message');

      if (serviceSelect && serviceName) {
        // Try matching select option or fallback to Custom
        var matched = false;
        var wanted = serviceName.toLowerCase();
        for (var i = 0; i < serviceSelect.options.length; i++) {
          var optionValue = serviceSelect.options[i].value.toLowerCase();
          if (!optionValue) continue;
          if (optionValue === wanted ||
              optionValue.includes(wanted) ||
              wanted.includes(optionValue)) {
            serviceSelect.selectedIndex = i;
            matched = true;
            break;
          }
        }
        if (!matched) {
          serviceSelect.value = 'Other / Custom Inquiry';
        }
      }

      if (subjectInput && serviceName) {
        subjectInput.value = 'Inquiry: ' + serviceName;
      }

      if (messageInput) {
        messageInput.focus();
      }
    }, 300);
  };

  // Load the contact provider only when a visitor submits the form.
  var emailJsPromise;
  function loadEmailJS() {
    if (window.emailjs) return Promise.resolve(window.emailjs);
    if (!emailJsPromise) {
      emailJsPromise = new Promise(function (resolve, reject) {
        var provider = document.createElement('script');
        provider.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';
        provider.async = true;
        provider.onload = function () {
          if (!window.emailjs) {
            emailJsPromise = null;
            provider.remove();
            return reject(new Error('Email service failed to initialize.'));
          }
          try {
            window.emailjs.init('UfmpMSg2KlcJjyIX0');
            resolve(window.emailjs);
          } catch (error) {
            emailJsPromise = null;
            reject(error);
          }
        };
        provider.onerror = function () {
          emailJsPromise = null;
          provider.remove();
          reject(new Error('Email service failed to load.'));
        };
        document.head.appendChild(provider);
      });
    }
    return emailJsPromise;
  }

  const contactForm = document.getElementById('contact-form');
  const formMessage = document.getElementById('form-message');
  const submitBtn = document.getElementById('submit-btn');
  var formMessageTimer = null;

  if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();

      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const service = document.getElementById('service-select').value.trim();
      const budget = document.getElementById('budget-select').value.trim();
      const subject = document.getElementById('subject').value.trim();
      const messageInput = document.getElementById('message');
      const message = messageInput.value.trim();

      var nameInput = document.getElementById('name');
      var emailInput = document.getElementById('email');
      [nameInput, emailInput, messageInput].forEach(function (el) { if (el) el.removeAttribute('aria-invalid'); });

      if (!name || !email || !message) {
        if (!name && nameInput) nameInput.setAttribute('aria-invalid', 'true');
        if (!email && emailInput) emailInput.setAttribute('aria-invalid', 'true');
        if (!message && messageInput) messageInput.setAttribute('aria-invalid', 'true');
        showFormMessage('Please fill in all required fields.', false);
        (!name ? nameInput : (!email ? emailInput : messageInput)).focus();
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (emailInput) {
          emailInput.setAttribute('aria-invalid', 'true');
          emailInput.focus();
        }
        showFormMessage('Please enter a valid email address.', false);
        return;
      }

      var originalBtnHtml = submitBtn.innerHTML;
      submitBtn.innerHTML = '<i class="hgi-stroke hgi-loading-02 animate-spin text-sm" aria-hidden="true"></i> Sending Requirement...';
      submitBtn.disabled = true;
      contactForm.setAttribute('aria-busy', 'true');

      // EmailJS templates commonly render only {{message}} in the email body.
      // Merge every form value into it so no project information is omitted.
      const mergedMessage = [
        'Project Inquiry',
        '================',
        'Name: ' + name,
        'Email: ' + email,
        'Service Needed: ' + (service || 'Not provided'),
        'Estimated Budget: ' + (budget || 'Not provided'),
        'Project Title / Short Summary: ' + (subject || 'Not provided'),
        '',
        'Project Details & Requirements:',
        message
      ].join('\n');
      messageInput.value = mergedMessage;

      loadEmailJS().then(function (emailjs) {
        return emailjs.sendForm('service_vxkwckv', 'template_txkht7q', contactForm);
      })
        .then(function () {
          showFormMessage('Thank you! Your project requirement has been sent. I will review it and reply within 24 hours.', true);
          contactForm.reset();
          submitBtn.innerHTML = originalBtnHtml;
          submitBtn.disabled = false;
          contactForm.removeAttribute('aria-busy');
        }, function (error) {
          console.error('EmailJS Error:', error);
          showFormMessage('Failed to send message via web form. Please email directly to mdborhan.dev@gmail.com or message on WhatsApp.', false);
          messageInput.value = message;
          submitBtn.innerHTML = originalBtnHtml;
          submitBtn.disabled = false;
          contactForm.removeAttribute('aria-busy');
        });
    });
  }

  function showFormMessage(text, isSuccess) {
    window.clearTimeout(formMessageTimer);
    formMessage.textContent = text;
    formMessage.className = 'form-message is-visible ' + (isSuccess ? 'is-success' : 'is-error');
    formMessageTimer = setTimeout(function () {
      formMessage.classList.remove('is-visible');
    }, 7000);
  }

  // Clear invalid state as the user fixes a field.
  ['name', 'email', 'message'].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', function () { el.removeAttribute('aria-invalid'); });
  });

  // ===== Detailed Project Case Studies =====
  var projects = {
    halda: {
      tag: 'Enterprise SaaS HRM',
      img: 'assets/project-halda.png',
      title: 'Halda - Multi-Tenant Enterprise HRM',
      desc: 'Architected and built a multi-tenant Human Resource Management SaaS platform for enterprise-scale organizations. Solved data isolation and automated complex salary formulas across multiple shifts.',
      features: [
        'Multi-tenant architecture with separate tenant databases & shared cache',
        'Automated payroll engine with tax calculations, bonus rules & deductions',
        'Real-time biometric & web attendance tracking with shift schedules',
        'Fine-grained Role-Based Access Control (RBAC) with dynamic permission matrices',
        'Employee lifecycle management: Onboarding, probation, reviews & offboarding',
        'Comprehensive audit logging and performance appraisal workflows'
      ],
      tech: ['ASP.NET Core', 'Entity Framework Core', 'PostgreSQL', 'JWT Auth', 'RBAC', 'Clean Architecture'],
      ctaService: 'SaaS Platform Development'
    },
    erp: {
      tag: 'ERP Platform',
      img: 'assets/project-erp.png',
      title: 'Enterprise ERP & Supply Chain System',
      desc: 'Engineered an end-to-end ERP platform unifying procurement, multi-warehouse inventory management, vendor lifecycle, and financial general ledgers into automated approval workflows.',
      features: [
        'Multi-warehouse stock tracking with automated reorder triggers',
        'Supply chain & vendor quote comparison engine',
        'Multi-level hierarchy approval engine for purchase orders',
        'General ledger integration with double-entry accounting entries',
        'Departmental analytics dashboards & exportable audit reports',
        'Strict concurrency handling to eliminate duplicate transactions'
      ],
      tech: ['ASP.NET Core', 'Entity Framework Core', 'PostgreSQL', 'Clean Architecture', 'SOLID Principles'],
      ctaService: 'Custom Enterprise Software'
    },
    atrai: {
      tag: 'FinTech & Accounting',
      img: 'assets/project-atrai.svg',
      title: 'Atrai - Automated Accounting System',
      desc: 'Designed a reliable financial management system for SMEs and enterprises providing real-time ledger generation, automated bank reconciliation, and multi-currency billing.',
      features: [
        'Double-entry general ledger with automatic debit/credit balancing',
        'Invoice generation, PDF export, and payment status tracking',
        'Automated bank statement reconciliation and transaction matching',
        'Real-time financial statements (Profit & Loss, Balance Sheet, Cash Flow)',
        'VAT / Tax computation engine with customizable fiscal rules',
        'Multi-currency transaction support and exchange rate auditing'
      ],
      tech: ['ASP.NET Core', 'Entity Framework Core', 'PostgreSQL', 'RESTful API', 'Clean Architecture'],
      ctaService: 'REST API & Backend Development'
    },
    okr: {
      tag: 'Productivity & Goal Alignment',
      img: 'assets/project-okr.png',
      title: 'Enterprise OKR & KPI Tracking Platform',
      desc: 'Built an objectives and key results tracking application connecting executive goals with team sprints, progress velocity, and measurable KPI benchmarks.',
      features: [
        'Quarterly & yearly OKR planning with cascading parent-child goal relations',
        'Dynamic key result tracking with custom metric milestones & sliders',
        'Automated weekly check-in reminders and confidence scoring',
        'Interactive team leaderboards and executive progress dashboards',
        'Sprint task board integration linking daily work directly to OKRs'
      ],
      tech: ['ASP.NET Core', 'Entity Framework Core', 'PostgreSQL', 'RESTful API'],
      ctaService: 'Custom Enterprise Software'
    },
    smartslead: {
      tag: 'CRM & Pipeline Automation',
      img: 'assets/project-smartslead.svg',
      title: 'SmartSLead - Sales & Pipeline CRM',
      desc: 'A sales execution CRM focusing on lead ingestion, drag-and-drop pipeline stages, deal velocity analytics, and automated sales rep task assignment.',
      features: [
        'Visual drag-and-drop Kanban sales pipeline for deal progression',
        'Multi-source lead capture with automated qualification scoring',
        'Contact & organization hierarchy management with interaction timelines',
        'Conversion funnel analytics and quarterly revenue forecasting',
        'Automated follow-up reminders and team activity tracking'
      ],
      tech: ['ASP.NET Core', 'Entity Framework Core', 'PostgreSQL', 'RESTful API'],
      ctaService: 'SaaS Platform Development'
    }
  };

  var modal = document.getElementById('project-modal');
  var modalTag = document.getElementById('modal-tag');
  var modalTitle = document.getElementById('modal-title');
  var modalDesc = document.getElementById('modal-desc');
  var modalFeatures = document.getElementById('modal-features');
  var modalTech = document.getElementById('modal-tech');
  var modalVisual = document.getElementById('modal-visual');
  var modalTrigger = null;
  var modalCloseTimer = null;

  if (modal) {
    modal.addEventListener('click', function (event) {
      window.closeModal(event);
    });
  }

  window.openModal = function (projectKey, trigger) {
    var p = projects[projectKey];
    if (!p) return;

    if (modalCloseTimer) {
      clearTimeout(modalCloseTimer);
      modalCloseTimer = null;
    }
    modalTrigger = trigger || document.activeElement;

    modalTag.textContent = p.tag;
    modalTitle.textContent = p.title;
    modalDesc.textContent = p.desc;
    if (modalVisual) {
      if (p.img) { modalVisual.src = p.img; modalVisual.alt = p.title + ' — interface preview'; }
      else { modalVisual.removeAttribute('src'); modalVisual.alt = ''; }
    }

    modalFeatures.innerHTML = '';
    p.features.forEach(function (f) {
      var li = document.createElement('li');
      li.innerHTML = '<span class="modal-bullet" aria-hidden="true">&#9656;</span><span>' + f + '</span>';
      modalFeatures.appendChild(li);
    });

    modalTech.innerHTML = '';
    p.tech.forEach(function (t) {
      var span = document.createElement('span');
      span.textContent = t;
      modalTech.appendChild(span);
    });

    // Add direct CTA button to modal
    var existingModalCta = document.getElementById('modal-cta-btn');
    if (existingModalCta) {
      existingModalCta.remove();
    }
    
    var modalContent = modal.querySelector('.modal-content');
    var ctaContainer = document.createElement('div');
    ctaContainer.id = 'modal-cta-btn';
    ctaContainer.innerHTML = '<span class="modal-cta-note">Need a similar solution?</span>' +
      '<button type="button" class="btn-primary">' +
      '<span>Inquire for Similar Project</span> <i class="hgi-stroke hgi-arrow-right-01" aria-hidden="true"></i>' +
      '</button>';
    
    ctaContainer.querySelector('button').addEventListener('click', function () {
      closeModal();
      requestCustomService(p.ctaService || p.title);
    });

    modalContent.appendChild(ctaContainer);

    modal.classList.remove('hidden');
    modal.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(function () {
      modal.classList.add('modal-show');
      document.getElementById('modal-close').focus();
    });
    document.body.style.overflow = 'hidden';
  };

  window.closeModal = function (e) {
    if (e && e.target !== modal) return;
    if (modal.classList.contains('hidden') || modalCloseTimer) return;
    modal.classList.remove('modal-show');
    modalCloseTimer = setTimeout(function () {
      modal.classList.add('hidden');
      modal.setAttribute('aria-hidden', 'true');
      modalCloseTimer = null;
      document.body.style.overflow = '';
      if (modalTrigger && modalTrigger.isConnected && !modalTrigger.closest('[aria-hidden="true"]')) {
        modalTrigger.focus();
      }
      modalTrigger = null;
    }, 300);
  };

  document.addEventListener('keydown', function (e) {
    if (modal.classList.contains('hidden')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      window.closeModal();
      return;
    }
    if (e.key !== 'Tab') return;
    var focusable = modal.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (e.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
      e.preventDefault();
      first.focus();
    }
  });

  // ===== CV preview modal =====
  var cvModal = document.getElementById('cv-modal');
  var cvFrame = document.getElementById('cv-frame');
  var cvTrigger = null;
  var cvCloseTimer = null;
  var CV_FILE = 'assets/Mohammed_Borhan_Uddin_Fahim_CV_2026.pdf';

  if (cvModal) {
    cvModal.addEventListener('click', function (event) {
      window.closeCVPreview(event);
    });
  }

  window.openCVPreview = function (trigger) {
    if (!cvModal) return;

    if (cvCloseTimer) {
      clearTimeout(cvCloseTimer);
      cvCloseTimer = null;
    }
    cvTrigger = trigger || document.activeElement;

    // Only pull the PDF in when the visitor actually asks for a preview.
    if (cvFrame && cvFrame.dataset.loaded !== '1') {
      cvFrame.src = CV_FILE + '#view=FitH';
      cvFrame.dataset.loaded = '1';
    }

    cvModal.classList.remove('hidden');
    cvModal.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(function () {
      cvModal.classList.add('modal-show');
      var closeBtn = cvModal.querySelector('button[aria-label="Close CV preview"]');
      if (closeBtn) closeBtn.focus();
    });
    document.body.style.overflow = 'hidden';
  };

  window.closeCVPreview = function (e) {
    if (!cvModal) return;
    if (e && e.target !== cvModal) return;
    if (cvModal.classList.contains('hidden') || cvCloseTimer) return;

    cvModal.classList.remove('modal-show');
    cvCloseTimer = setTimeout(function () {
      cvModal.classList.add('hidden');
      cvModal.setAttribute('aria-hidden', 'true');
      cvCloseTimer = null;
      // Leave the page locked if the project modal is still open.
      if (!modal.classList.contains('hidden')) return;
      document.body.style.overflow = '';
      if (cvTrigger && cvTrigger.isConnected) cvTrigger.focus();
      cvTrigger = null;
    }, 300);
  };

  document.addEventListener('keydown', function (e) {
    if (!cvModal || cvModal.classList.contains('hidden')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      window.closeCVPreview();
      return;
    }
    if (e.key !== 'Tab') return;
    var focusable = cvModal.querySelectorAll('button:not([disabled]), a[href], iframe, [tabindex]:not([tabindex="-1"])');
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (e.shiftKey && (document.activeElement === first || !cvModal.contains(document.activeElement))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (document.activeElement === last || !cvModal.contains(document.activeElement))) {
      e.preventDefault();
      first.focus();
    }
  });


  // ===== Live local time + Back to top =====
  (function () {
    var timeEl = document.getElementById('local-time');

    function updateTime() {
      if (!timeEl) return;
      try {
        var t = new Date().toLocaleTimeString('en-GB', {
          timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', hour12: false
        });
        timeEl.textContent = 'UTC+6 · ' + t;
      } catch (e) {}
    }
    updateTime();
    setInterval(updateTime, 30000);

    var btn = document.getElementById('back-to-top');
    if (!btn) return;

    function toggle() {
      var y = window.scrollY || (document.scrollingElement && document.scrollingElement.scrollTop) || 0;
      btn.classList.toggle('visible', y > 500);
    }
    window.addEventListener('scroll', toggle, { passive: true });
    window.addEventListener('resize', toggle);
    toggle();

    btn.addEventListener('click', function () {
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  })();

  // ===== Interactive work preview (mockup follows the hovered row) =====
  (function () {
    var panel = document.querySelector('.work-preview');
    if (!panel) return;
    var imgs = Array.prototype.slice.call(panel.querySelectorAll('.work-preview-img'));
    var caption = panel.querySelector('.work-preview-caption');
    var rows = Array.prototype.slice.call(document.querySelectorAll('.work-row[data-preview]'));
    var current = null;

    function setPreview(key) {
      if (!key || key === current) return;
      current = key;
      imgs.forEach(function (img) {
        var active = img.getAttribute('data-preview') === key;
        img.classList.toggle('is-active', active);
        if (active && caption) caption.textContent = img.getAttribute('data-caption') || '';
      });
    }

    rows.forEach(function (row) {
      var key = row.getAttribute('data-preview');
      row.addEventListener('mouseenter', function () { row.classList.add('is-previewed'); setPreview(key); });
      row.addEventListener('mouseleave', function () { row.classList.remove('is-previewed'); });
      row.addEventListener('focus', function () { row.classList.add('is-previewed'); setPreview(key); });
      row.addEventListener('blur', function () { row.classList.remove('is-previewed'); });
    });

    setPreview(rows.length ? rows[0].getAttribute('data-preview') : null);
  })();

  // ===== Reveal on scroll (progressive enhancement) =====
  (function () {
    var els = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (!els.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-revealed'); });
      return;
    }
    var groups = {};
    els.forEach(function (el) {
      var parent = el.parentElement;
      var key = parent ? (parent.getAttribute('class') || 'group') : 'group';
      (groups[key] = groups[key] || []).push(el);
    });
    Object.keys(groups).forEach(function (key) {
      groups[key].forEach(function (el, i) {
        el.style.setProperty('--reveal-delay', Math.min(i * 70, 420) + 'ms');
      });
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
  })();

})();

