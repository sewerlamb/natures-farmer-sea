/* Farmer Sea theme scripts. Vanilla custom elements, loaded with defer. */
(() => {
  const { routes, strings } = window.theme;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const postJSON = (url, body) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify(body),
    }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw Object.assign(new Error(data.description || data.message || strings.addError), { data });
      return data;
    });

  const announce = (message) => {
    const region = document.getElementById('LiveRegion');
    if (!region) return;
    region.textContent = '';
    window.setTimeout(() => (region.textContent = message), 50);
  };

  /* Any [data-open-dialog="id"] opens that dialog as a modal. */
  document.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-open-dialog]');
    if (!opener) return;
    const dialog = document.getElementById(opener.dataset.openDialog);
    if (dialog && !dialog.open) dialog.showModal();
  });

  /* Dialogs: any [data-close] closes its dialog, and a click on the backdrop closes too. */
  document.addEventListener('click', (event) => {
    const closer = event.target.closest('[data-close]');
    if (closer) closer.closest('dialog')?.close();
    if (event.target instanceof HTMLDialogElement && event.target.open) {
      const rect = event.target.getBoundingClientRect();
      const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (!inside) event.target.close();
    }
  });

  /* Cart state shared by the drawer, the cart page and the header count. */
  const Cart = {
    sectionIds() {
      return [...document.querySelectorAll('cart-items')].map((el) => el.dataset.sectionId);
    },
    async refresh(cart) {
      const ids = this.sectionIds();
      if (ids.length) {
        const response = await fetch(`${routes.cart}?sections=${ids.join(',')}`);
        const sections = await response.json();
        document.querySelectorAll('cart-items').forEach((el) => {
          const html = sections[el.dataset.sectionId];
          if (!html) return;
          const next = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-cart-content]');
          const current = el.querySelector('[data-cart-content]');
          if (next && current) current.innerHTML = next.innerHTML;
        });
      }
      const state = cart || (await fetch(`${routes.cart}.js`).then((r) => r.json()));
      document.querySelectorAll('[data-cart-count]').forEach((el) => {
        el.textContent = state.item_count;
        el.hidden = state.item_count === 0;
      });
      document.dispatchEvent(new CustomEvent('cart:updated', { detail: { cart: state } }));
      return state;
    },
  };
  window.theme.cart = Cart;

  class QuantityInput extends HTMLElement {
    connectedCallback() {
      this.input = this.querySelector('input');
      this.addEventListener('click', (event) => {
        const button = event.target.closest('[data-step]');
        if (!button) return;
        const min = Number(this.input.min || 0);
        const next = Math.max(min, Number(this.input.value || 0) + Number(button.dataset.step));
        if (next === Number(this.input.value)) return;
        this.input.value = next;
        this.input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }
  }
  customElements.define('quantity-input', QuantityInput);

  class CartItems extends HTMLElement {
    connectedCallback() {
      this.addEventListener('change', (event) => {
        const quantity = event.target.closest('[data-line-quantity]');
        if (quantity) this.change(Number(quantity.dataset.lineQuantity), Number(quantity.value));
        if (event.target.matches('[data-cart-note]')) postJSON(routes.cartUpdate, { note: event.target.value }).catch(() => {});
      });
      this.addEventListener('click', (event) => {
        const remove = event.target.closest('[data-line-remove]');
        if (remove) this.change(Number(remove.dataset.lineRemove), 0);
        if (event.target.closest('[data-discount-apply]')) this.applyDiscount();
      });
      this.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && event.target.matches('[data-discount-input]')) {
          event.preventDefault();
          this.applyDiscount();
        }
      });
    }
    async change(line, quantity) {
      this.classList.add('is-loading');
      try {
        const cart = await postJSON(routes.cartChange, { line, quantity });
        await Cart.refresh(cart);
      } catch (error) {
        announce(error.message);
        await Cart.refresh();
      } finally {
        this.classList.remove('is-loading');
      }
    }
    async applyDiscount() {
      const input = this.querySelector('[data-discount-input]');
      const errorEl = this.querySelector('[data-discount-error]');
      const code = input?.value.trim();
      if (!code) return;
      this.classList.add('is-loading');
      try {
        const cart = await postJSON(routes.cartUpdate, { discount: code });
        const applied = (cart.discount_codes || []).some((d) => d.code.toLowerCase() === code.toLowerCase() && d.applicable);
        await Cart.refresh(cart);
        if (!applied) {
          const freshError = this.querySelector('[data-discount-error]');
          if (freshError) {
            freshError.hidden = false;
            freshError.closest('details').open = true;
            announce(freshError.textContent);
          }
        }
      } catch (error) {
        if (errorEl) errorEl.hidden = false;
      } finally {
        this.classList.remove('is-loading');
      }
    }
  }
  customElements.define('cart-items', CartItems);

  class CartDrawer extends HTMLElement {
    connectedCallback() {
      this.dialog = this.querySelector('dialog');
      document.addEventListener('click', (event) => {
        const opener = event.target.closest('[data-open-cart]');
        if (!opener) return;
        event.preventDefault();
        this.open(opener);
      });
      document.addEventListener('cart:open', () => this.open());
    }
    open(opener) {
      this.opener = opener || document.activeElement;
      if (!this.dialog.open) this.dialog.showModal();
      this.dialog.addEventListener('close', () => this.opener?.focus?.(), { once: true });
    }
  }
  customElements.define('cart-drawer', CartDrawer);

  class ProductForm extends HTMLElement {
    connectedCallback() {
      this.form = this.querySelector('form');
      if (!this.form) return;
      this.button = this.form.querySelector('[type="submit"]');
      this.errorEl = this.form.querySelector('[data-form-error]');
      this.form.addEventListener('submit', (event) => this.submit(event));
    }
    async submit(event) {
      event.preventDefault();
      if (this.button.getAttribute('aria-disabled') === 'true') return;
      this.button.setAttribute('aria-disabled', 'true');
      if (this.errorEl) this.errorEl.hidden = true;
      try {
        const response = await fetch(routes.cartAdd, {
          method: 'POST',
          headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
          body: new FormData(this.form),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.description || data.message || strings.addError);
        this.closest('dialog.quick-view')?.close();
        if (window.theme.cartType === 'page' && !document.querySelector('cart-items')) {
          window.location.href = routes.cart;
          return;
        }
        await Cart.refresh();
        announce(strings.added);
        document.dispatchEvent(new CustomEvent('cart:open'));
      } catch (error) {
        if (this.errorEl) {
          this.errorEl.textContent = error.message;
          this.errorEl.hidden = false;
        } else {
          announce(error.message);
        }
      } finally {
        this.button.removeAttribute('aria-disabled');
      }
    }
  }
  customElements.define('product-form', ProductForm);

  class VariantPicker extends HTMLElement {
    connectedCallback() {
      this.variants = JSON.parse(this.querySelector('[data-variants]').textContent);
      this.addEventListener('change', () => this.update());
    }
    update() {
      const selected = [...this.querySelectorAll('fieldset')].map((fieldset) => fieldset.querySelector('input:checked')?.value);
      const variant = this.variants.find((v) => v.options.every((option, index) => option === selected[index]));
      const form = this.closest('form');
      const idInput = form.querySelector('[data-variant-id]');
      const button = form.querySelector('[data-add-button]');
      const label = form.querySelector('[data-add-label]');
      if (!variant) {
        button.disabled = true;
        label.textContent = strings.unavailable;
        return;
      }
      idInput.value = variant.id;
      idInput.dispatchEvent(new Event('change', { bubbles: true }));
      button.disabled = !variant.available;
      label.textContent = variant.available ? strings.addToCart : strings.soldOut;
      this.dispatchEvent(new CustomEvent('variant:change', { bubbles: true, detail: { variant } }));
    }
  }
  customElements.define('variant-picker', VariantPicker);

  /* Keeps price, media and URL in step with the selected variant. */
  class ProductInfo extends HTMLElement {
    connectedCallback() {
      this.addEventListener('variant:change', (event) => this.onVariant(event.detail.variant));
    }
    async onVariant(variant) {
      const { url, section, updateUrl } = this.dataset;
      if (updateUrl === 'true') window.history.replaceState({}, '', `${url}?variant=${variant.id}`);
      const response = await fetch(`${url}?variant=${variant.id}&section_id=${section}`);
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      this.querySelectorAll('[data-price]').forEach((el, index) => {
        const next = doc.querySelectorAll('[data-price]')[index];
        if (next) el.innerHTML = next.innerHTML;
      });
      if (variant.featured_media) {
        const slide = this.closest('.shopify-section')?.querySelector(`[data-media-id="${variant.featured_media.id}"]`);
        slide?.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'nearest', inline: 'start' });
      }
    }
  }
  customElements.define('product-info', ProductInfo);

  class QuickViewDialog extends HTMLElement {
    connectedCallback() {
      this.dialog = this.querySelector('dialog');
      this.content = this.querySelector('[data-content]');
      document.addEventListener('click', (event) => {
        const trigger = event.target.closest('[data-quick-view]');
        if (!trigger) return;
        event.preventDefault();
        this.open(trigger);
      });
    }
    async open(trigger) {
      const url = trigger.dataset.quickView.split('?')[0];
      const response = await fetch(`${url}?section_id=quick-view`);
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      this.content.innerHTML = doc.querySelector('.shopify-section')?.innerHTML || '';
      const parentDialog = trigger.closest('dialog');
      if (parentDialog?.open) parentDialog.close();
      this.dialog.showModal();
      this.dialog.addEventListener('close', () => trigger.focus?.(), { once: true });
    }
  }
  customElements.define('quick-view-dialog', QuickViewDialog);

  class HeaderMenu extends HTMLElement {
    connectedCallback() {
      this.menuDrawer = this.querySelector('[data-menu-drawer]');
      this.searchModal = this.querySelector('[data-search-modal]');
      this.toggles = [...this.querySelectorAll('[data-mega-toggle]')];
      this.addEventListener('click', (event) => {
        const toggle = event.target.closest('[data-mega-toggle]');
        if (toggle) this.toggleMega(toggle);
        if (event.target.closest('[data-open-menu]')) this.menuDrawer.showModal();
        if (event.target.closest('[data-open-search]')) {
          this.closeMega();
          this.searchModal.showModal();
          this.searchModal.querySelector('input[type="search"]').focus();
        }
      });
      this.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && this.openToggle) {
          const toggle = this.openToggle;
          this.closeMega();
          toggle.focus();
        }
      });
      document.addEventListener('click', (event) => {
        if (this.openToggle && !this.contains(event.target)) this.closeMega();
      });
      const onScroll = () => this.classList.toggle('is-stuck', this.getBoundingClientRect().top <= 0 && window.scrollY > 8);
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    toggleMega(toggle) {
      const wasOpen = toggle.getAttribute('aria-expanded') === 'true';
      this.closeMega();
      if (wasOpen) return;
      toggle.setAttribute('aria-expanded', 'true');
      document.getElementById(toggle.getAttribute('aria-controls')).hidden = false;
      this.classList.add('is-open');
      this.openToggle = toggle;
    }
    closeMega() {
      this.toggles.forEach((toggle) => {
        toggle.setAttribute('aria-expanded', 'false');
        document.getElementById(toggle.getAttribute('aria-controls')).hidden = true;
      });
      this.classList.remove('is-open');
      this.openToggle = null;
    }
  }
  customElements.define('header-menu', HeaderMenu);

  class PredictiveSearch extends HTMLElement {
    connectedCallback() {
      this.input = this.querySelector('input[type="search"]');
      this.results = this.querySelector('[data-results]');
      if (this.input.getAttribute('role') !== 'combobox') return;
      let timer;
      this.input.addEventListener('input', () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => this.search(), 250);
      });
      this.addEventListener('keydown', (event) => this.onKey(event));
    }
    async search() {
      const term = this.input.value.trim();
      if (!term) {
        this.results.innerHTML = '';
        this.input.setAttribute('aria-expanded', 'false');
        return;
      }
      this.controller?.abort();
      this.controller = new AbortController();
      try {
        const params = new URLSearchParams({ q: term, section_id: 'predictive-search', 'resources[type]': 'product,page,collection,article', 'resources[limit]': '6' });
        const response = await fetch(`${routes.predictiveSearch}?${params}`, { signal: this.controller.signal });
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        this.results.innerHTML = doc.querySelector('#predictive-search-results')?.innerHTML || '';
        this.input.setAttribute('aria-expanded', 'true');
        this.options().forEach((option, index) => (option.id = `PredictiveOption-${index}`));
        announce(`${this.options().length}`);
      } catch (error) {
        if (error.name !== 'AbortError') throw error;
      }
    }
    options() {
      return [...this.results.querySelectorAll('[role="option"]')];
    }
    onKey(event) {
      const options = this.options();
      if (!options.length || !['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
      const current = options.findIndex((option) => option.getAttribute('aria-selected') === 'true');
      if (event.key === 'Enter') {
        if (current >= 0) {
          event.preventDefault();
          options[current].querySelector('a').click();
        }
        return;
      }
      event.preventDefault();
      const next = event.key === 'ArrowDown' ? (current + 1) % options.length : (current - 1 + options.length) % options.length;
      options.forEach((option, index) => option.setAttribute('aria-selected', index === next ? 'true' : 'false'));
      this.input.setAttribute('aria-activedescendant', options[next].id);
      options[next].scrollIntoView({ block: 'nearest' });
    }
  }
  customElements.define('predictive-search', PredictiveSearch);

  class AnnouncementBar extends HTMLElement {
    connectedCallback() {
      this.messages = [...this.querySelectorAll('[data-message]')];
      this.pauseButton = this.querySelector('[data-pause]');
      if (this.messages.length < 2) return;
      this.index = 0;
      this.paused = reducedMotion.matches;
      this.pauseButton?.addEventListener('click', () => this.setPaused(!this.paused));
      this.addEventListener('focusin', () => this.stop());
      this.addEventListener('focusout', () => this.start());
      this.addEventListener('mouseenter', () => this.stop());
      this.addEventListener('mouseleave', () => this.start());
      this.setPaused(this.paused);
    }
    setPaused(paused) {
      this.paused = paused;
      this.pauseButton?.setAttribute('aria-pressed', String(paused));
      this.querySelector('[data-icon-pause]').hidden = paused;
      this.querySelector('[data-icon-play]').hidden = !paused;
      paused ? this.stop() : this.start();
    }
    start() {
      if (this.paused || this.timer) return;
      this.timer = window.setInterval(() => this.next(), Number(this.dataset.interval || 5) * 1000);
    }
    stop() {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    next() {
      this.messages[this.index].hidden = true;
      this.index = (this.index + 1) % this.messages.length;
      this.messages[this.index].hidden = false;
    }
  }
  customElements.define('announcement-bar', AnnouncementBar);

  /* Sticky add to cart: shows once the main button has scrolled out of view. */
  class StickyAtc extends HTMLElement {
    connectedCallback() {
      /* The add button can be re-rendered (variant change, apps), so look it up each time. */
      const find = () => document.querySelector(this.dataset.target);
      let queued = false;
      const update = () => {
        queued = false;
        const target = find();
        const past = Boolean(target) && target.getBoundingClientRect().bottom < 0;
        this.classList.toggle('is-visible', past);
        this.toggleAttribute('inert', !past);
        document.documentElement.classList.toggle('has-sticky-atc', past);
      };
      const onScroll = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(update);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      update();
      this.querySelector('[data-sticky-add]')?.addEventListener('click', () => find()?.closest('form')?.requestSubmit());
      document.addEventListener('variant:change', (event) => {
        const { variant } = event.detail;
        const button = this.querySelector('[data-sticky-add]');
        if (button) button.disabled = !variant.available;
        const title = this.querySelector('[data-sticky-variant]');
        if (title) title.textContent = variant.title;
      });
    }
  }
  customElements.define('sticky-atc', StickyAtc);

  /* Tabs: the heading is the filter. */
  class TabGroup extends HTMLElement {
    connectedCallback() {
      this.tabs = [...this.querySelectorAll('[role="tab"]')];
      this.tabs.forEach((tab) => tab.addEventListener('click', () => this.select(tab)));
      this.addEventListener('keydown', (event) => {
        if (!['ArrowRight', 'ArrowLeft'].includes(event.key) || !event.target.matches('[role="tab"]')) return;
        const index = this.tabs.indexOf(event.target);
        const next = this.tabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + this.tabs.length) % this.tabs.length];
        next.focus();
        this.select(next);
      });
    }
    select(tab) {
      this.tabs.forEach((item) => {
        const selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
      });
    }
  }
  customElements.define('tab-group', TabGroup);

  /* Collection filters and sorting without a full page load. */
  class FacetsForm extends HTMLElement {
    connectedCallback() {
      this.form = this.querySelector('form');
      this.form.addEventListener('change', () => this.submit());
      this.form.addEventListener('submit', (event) => {
        event.preventDefault();
        this.submit();
      });
      document.addEventListener('click', (event) => {
        const link = event.target.closest('[data-facet-link]');
        if (!link) return;
        event.preventDefault();
        this.load(link.href);
      });
      window.addEventListener('popstate', () => this.load(window.location.href, false));
    }
    submit() {
      const params = new URLSearchParams(new FormData(this.form));
      [...params.entries()].forEach(([key, value]) => { if (value === '') params.delete(key); });
      this.load(`${window.location.pathname}?${params}`);
    }
    async load(url, push = true) {
      const container = document.querySelector('[data-collection-results]');
      container.setAttribute('aria-busy', 'true');
      const response = await fetch(url);
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      ['[data-collection-results]', '[data-active-facets]', '[data-facet-count]'].forEach((selector) => {
        const current = document.querySelector(selector);
        const next = doc.querySelector(selector);
        if (current && next) current.innerHTML = next.innerHTML;
      });
      container.removeAttribute('aria-busy');
      if (push) window.history.pushState({}, '', url);
      announce(document.querySelector('[data-facet-count]')?.textContent || '');
    }
  }
  customElements.define('facets-form', FacetsForm);

  /* Video dialog: the embed loads only when opened. */
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-video-id]');
    if (!trigger) return;
    const dialog = document.querySelector('[data-video-dialog]');
    if (!dialog) return;
    const frame = dialog.querySelector('[data-video-frame]');
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(trigger.dataset.videoId)}?autoplay=1&rel=0&playsinline=1`;
    iframe.title = trigger.dataset.videoTitle || '';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
    iframe.allowFullscreen = true;
    frame.replaceChildren(iframe);
    dialog.showModal();
    dialog.addEventListener('close', () => { frame.replaceChildren(); trigger.focus(); }, { once: true });
  });
})();
