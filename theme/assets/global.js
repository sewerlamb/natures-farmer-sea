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
    /* The menu drawer animates shut, so header-menu handles its backdrop clicks itself. */
    if (event.target instanceof HTMLDialogElement && event.target.open && !event.target.matches('[data-menu-drawer]')) {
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

  /*
    Header navigation, matching the Deck the Halls header:
    - Desktop (wide screens with a mouse): a dropdown opens as soon as the pointer rests on its menu
      item and closes 150ms after the pointer leaves it, unless it comes back. The item label is a link;
      the caret beside it toggles the dropdown for clicks and the keyboard. Escape closes it and puts
      focus back on the caret; focus leaving the item closes it too. The page dims behind an open dropdown.
    - Inside a dropdown, resting on (or focusing) a link on the left shows its pane. A pointer that is
      only passing over links on its way across to the pane doesn't switch it. Up and down arrows move
      between the links; right arrow steps into the pane.
    - Over the home page hero the header is a floating card. As soon as the page scrolls it expands
      to a full-width bar, while its contents stay where they are.
    - Phones and touch tablets get the menu drawer: it slides in, items fade in one after another, and
      each top-level item with children opens its own panel with back and close buttons. Escape steps
      back out of a panel first, then closes the drawer.
  */
  const HOVER_LEAVE_DELAY = 150;
  const PANE_DWELL = 60;
  const PANE_PASSING_DWELL = 260;
  const MEGA_SLIDE = 600;
  const DRAWER_SPEED = 200;

  /*
    Header search, matching the Deck the Halls search and tuned for a small range.
    - Wide screens with a mouse: the header field is real. Focusing it slides a panel down from under the
      bar, like a menu dropdown, over the same dimmed page. The search icon turns into a close button.
      Escape, the close button, or a click or focus anywhere else closes it. Opening a menu dropdown closes it.
    - Phones and touch tablets: the search icon opens the same search as a sheet over the header. It closes
      from its close button, the dimmed page, Escape or the back gesture, and fits above the keyboard.
    - Before anyone types it shows the range, the needs it's shopped by, popular searches and a help link.
    - While they type it searches titles, types, tags and descriptions, so a need like "digestion" finds the
      gel that helps with it. A typed word that matches a need puts that need first in the suggestions.
    - A search that matches no products never shows an empty panel: it loosens the search (each word on its
      own, then shorter beginnings of the longest word) and failing that shows the range.
  */
  const SEARCH_FIELDS = 'title,product_type,variants.title,tag,body';
  const SEARCH_SLIDE = 600;
  const MIN_PREFIX = 3;
  const searchCache = new Map();

  class SearchSurface {
    constructor(input, body, onResults) {
      this.input = input;
      this.body = body;
      this.start = body.querySelector('[data-search-start]');
      this.results = body.querySelector('[data-search-results]');
      this.onResults = onResults;
    }

    queue() {
      window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => this.search(this.input.value.trim()), 200);
    }

    cancel() {
      window.clearTimeout(this.timer);
      this.controller?.abort();
    }

    async search(query) {
      this.cancel();
      if (!query || window.theme.predictiveSearch === false) return this.show(null);
      const cached = searchCache.get(query);
      if (cached) return this.show(cached);

      const controller = new AbortController();
      this.controller = controller;
      const { signal } = controller;
      this.body.toggleAttribute('data-busy', true);
      try {
        const content = await this.fetch(query, 'product,collection,query,article,page', signal);
        if (!content) return;
        const products = content.querySelector('[data-search-products]');
        const heading = content.querySelector('[data-search-products-heading]');
        if (products?.dataset.count === '0') {
          const closest = await this.findClosest(query, signal);
          const replacement = closest?.querySelector('[data-search-products]') ?? this.start?.querySelector('[data-search-products]')?.cloneNode(true);
          if (replacement) products.replaceWith(replacement);
          if (heading) heading.textContent = closest ? heading.dataset.closest : heading.dataset.noMatch;
          content.setAttribute('data-announce', heading?.textContent ?? '');
        } else {
          content.setAttribute('data-announce', products?.dataset.countLabel ?? '');
        }
        this.addNeeds(content, query);
        this.fillAside(content);
        searchCache.set(query, content.outerHTML);
        if (!signal.aborted) this.show(content.outerHTML);
      } catch (error) {
        if (error.name !== 'AbortError') console.error(error);
      } finally {
        if (this.controller === controller) this.body.removeAttribute('data-busy');
      }
    }

    async fetch(query, types, signal) {
      const params = new URLSearchParams({
        q: query,
        section_id: 'predictive-search',
        'resources[type]': types,
        'resources[limit]': '4',
        'resources[limit_scope]': 'each',
        'resources[options][prefix]': 'last',
        'resources[options][fields]': SEARCH_FIELDS,
      });
      const response = await fetch(`${routes.predictiveSearch}?${params}`, { signal });
      if (!response.ok) throw new Error(`Search failed: ${response.status}`);
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      return doc.querySelector('[data-search-results-content]');
    }

    async findClosest(query, signal) {
      const words = query.toLowerCase().split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length);
      const longest = words[0] ?? '';
      const candidates = words.length > 1 ? [...words] : [];
      for (let length = longest.length - 1; length >= MIN_PREFIX; length--) candidates.push(longest.slice(0, length));
      for (const candidate of new Set(candidates)) {
        if (signal.aborted) return null;
        const content = await this.fetch(candidate, 'product', signal);
        const products = content?.querySelector('[data-search-products]');
        if (products && products.dataset.count !== '0') return content;
      }
      return null;
    }

    /* A typed word that matches one of the needs (its name or its words) puts that need first */
    addNeeds(content, query) {
      const list = content.querySelector('[data-search-suggestions]');
      if (!list || !this.start) return;
      const words = query.toLowerCase().split(/\s+/).filter((word) => word.length >= MIN_PREFIX);
      const matches = [...this.start.querySelectorAll('[data-search-need]')].filter((need) => {
        const keywords = need.dataset.keywords.split(',').map((keyword) => keyword.trim()).filter(Boolean);
        return words.some((word) => keywords.some((keyword) => keyword.startsWith(word) || word.startsWith(keyword)));
      });
      matches.reverse().forEach((need) => {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.className = 'search-link search-link--need';
        link.href = need.getAttribute('href');
        link.textContent = need.dataset.label;
        item.append(link);
        list.prepend(item);
      });
      if (list.children.length) list.closest('[data-search-suggestions-group]')?.removeAttribute('hidden');
    }

    /* With nothing else matched, the side column keeps the needs and popular searches so it never sits empty */
    fillAside(content) {
      const aside = content.querySelector('.search-layout__aside');
      const startAside = this.start?.querySelector('.search-layout__aside');
      if (!aside || !startAside || [...aside.children].some((group) => !group.hidden)) return;
      aside.replaceChildren(...[...startAside.children].map((group) => group.cloneNode(true)));
    }

    show(markup) {
      if (!this.start || !this.results) return;
      if (markup === null) {
        this.results.hidden = true;
        this.results.replaceChildren();
        this.start.hidden = false;
        return;
      }
      this.results.innerHTML = markup;
      this.results.hidden = false;
      this.start.hidden = true;
      const message = this.results.firstElementChild?.getAttribute('data-announce');
      if (message) announce(message);
      this.onResults?.();
    }

    firstLink() {
      return [...this.body.querySelectorAll('a')].find((link) => link.offsetParent !== null);
    }
  }

  class HeaderSearch {
    constructor(header) {
      this.header = header;
      this.desktop = header.desktop;
      this.form = header.querySelector('[data-search-form]');
      this.input = this.form?.querySelector('input[name="q"]');
      this.toggle = this.form?.querySelector('[data-search-toggle]');
      this.panel = header.querySelector('[data-search-panel]');
      this.sheet = header.querySelector('[data-search-sheet]');
      if (!this.form || !this.panel || !this.sheet) return;
      this.sheetForm = this.sheet.querySelector('[data-search-sheet-form]');
      this.sheetInput = this.sheet.querySelector('input[name="q"]');
      this.clearButton = this.sheet.querySelector('[data-search-clear]');
      this.sheetBody = this.sheet.querySelector('[data-search-body]');
      this.panelSurface = new SearchSurface(this.input, this.panel.querySelector('[data-search-body]'));
      this.sheetSurface = new SearchSurface(this.sheetInput, this.sheetBody);

      // Desktop panel
      this.input.addEventListener('focus', () => {
        if (!this.refocusing) this.open();
      });
      this.input.addEventListener('click', () => this.open());
      this.input.addEventListener('input', () => {
        this.open();
        this.panelSurface.queue();
      });
      this.input.addEventListener('keydown', (event) => this.onInputKeydown(event, this.panelSurface, this.form));
      this.toggle.addEventListener('click', (event) => {
        event.preventDefault();
        if (!this.desktop.matches) return this.openSheet();
        if (this.isOpen) {
          this.close({ blur: true });
          this.toggle.blur();
        } else {
          this.input.focus();
        }
      });
      const outside = (event) => {
        if (!this.isOpen) return;
        if (this.panel.contains(event.target) || this.form.contains(event.target)) return;
        this.close();
      };
      document.addEventListener('pointerdown', outside);
      document.addEventListener('focusin', outside);
      document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !this.isOpen) return;
        const fromPanel = this.panel.contains(document.activeElement);
        this.close({ blur: !fromPanel });
        if (!fromPanel) return;
        // Back to the field without opening the panel again
        this.refocusing = true;
        this.input.focus({ preventScroll: true });
        this.refocusing = false;
      });

      // Phone sheet
      this.sheet.addEventListener('cancel', (event) => {
        event.preventDefault();
        this.closeSheet();
      });
      // Escape slides the sheet away too, even where the browser doesn't send `cancel` for it
      this.sheet.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        this.closeSheet();
      });
      this.sheet.addEventListener('close', () => this.onSheetClosed());
      this.sheet.addEventListener('click', (event) => {
        if (event.target === this.sheet || event.target.closest('[data-search-sheet-close]')) return this.closeSheet();
        if (event.target.closest('[data-search-clear]')) {
          this.sheetInput.value = '';
          this.sheetInput.focus({ preventScroll: true });
          this.updateClear();
          this.sheetSurface.search('');
        }
      });
      this.sheetInput.addEventListener('input', () => {
        this.updateClear();
        this.sheetBody.scrollTop = 0;
        this.sheetSurface.queue();
      });
      this.sheetInput.addEventListener('keydown', (event) => this.onInputKeydown(event, this.sheetSurface, this.sheetForm));
      // Dragging the results up or down lowers the keyboard, so there's room to browse
      this.sheetBody.addEventListener('touchstart', (event) => (this.touchY = event.touches[0]?.clientY ?? null), { passive: true });
      this.sheetBody.addEventListener('touchmove', (event) => {
        const touch = event.touches[0];
        if (this.touchY == null || !touch || document.activeElement !== this.sheetInput) return;
        if (Math.abs(touch.clientY - this.touchY) < 10) return;
        this.touchY = null;
        this.sheetInput.blur();
      }, { passive: true });
      const fit = () => {
        const viewport = window.visualViewport;
        if (!viewport?.height) return;
        this.sheet.style.setProperty('--sheet-viewport', `${Math.round(viewport.height)}px`);
        this.sheet.style.setProperty('--sheet-top', `${Math.max(0, Math.round(viewport.offsetTop))}px`);
      };
      this.fit = fit;
      window.visualViewport?.addEventListener('resize', fit);
      window.visualViewport?.addEventListener('scroll', fit);
    }

    get isOpen() {
      return this.header.classList.contains('is-search-open');
    }

    open() {
      if (this.isOpen || !this.desktop.matches) return;
      if (this.header.activeItem) this.header.deactivate(this.header.activeItem);
      window.clearTimeout(this.header.closingTimer);
      this.header.classList.remove('is-closing');
      this.header.classList.add('is-search-open');
      this.panel.inert = false;
      this.input.setAttribute('aria-expanded', 'true');
      this.toggle.setAttribute('aria-label', this.toggle.dataset.labelClose);
      document.documentElement.classList.add('search-open');
    }

    close({ blur = false } = {}) {
      if (!this.isOpen) return;
      this.header.classList.remove('is-search-open');
      this.header.classList.add('is-closing');
      window.clearTimeout(this.header.closingTimer);
      this.header.closingTimer = window.setTimeout(() => this.header.classList.remove('is-closing'), SEARCH_SLIDE);
      this.panel.inert = true;
      this.input.setAttribute('aria-expanded', 'false');
      this.toggle.setAttribute('aria-label', this.toggle.dataset.labelOpen);
      document.documentElement.classList.remove('search-open');
      if (blur) this.input.blur();
    }

    onInputKeydown(event, surface, form) {
      // Enter searches straight away; an empty field goes nowhere
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        if (event.currentTarget.value.trim()) form.submit();
        return;
      }
      if (event.key !== 'ArrowDown') return;
      const link = surface.firstLink();
      if (!link) return;
      event.preventDefault();
      link.focus();
    }

    openSheet() {
      window.clearTimeout(this.sheetTimer);
      if (!this.sheet.open) {
        this.returnFocus = document.activeElement;
        this.fit();
        this.sheet.showModal();
        // Lay the sheet out closed first, so it slides from there
        this.sheet.getBoundingClientRect();
      }
      this.sheet.classList.add('is-open');
      // Focus within the tap, so phones raise the keyboard
      this.sheetInput.focus({ preventScroll: true });
      document.documentElement.classList.add('search-open');
    }

    closeSheet() {
      if (!this.sheet.open || !this.sheet.classList.contains('is-open')) return;
      this.sheet.classList.remove('is-open');
      this.sheetInput.blur();
      this.sheetTimer = window.setTimeout(() => this.sheet.close(), reducedMotion.matches ? 0 : SEARCH_SLIDE);
    }

    onSheetClosed() {
      if (this.sheet.open) return;
      this.sheet.classList.remove('is-open');
      document.documentElement.classList.remove('search-open');
      if (this.returnFocus?.isConnected) this.returnFocus.focus({ preventScroll: true });
      this.returnFocus = null;
    }

    updateClear() {
      this.clearButton.hidden = !this.sheetInput.value;
    }

    onBreakpoint() {
      if (!this.form) return;
      if (this.desktop.matches && this.sheet.open) {
        window.clearTimeout(this.sheetTimer);
        this.sheet.close();
      }
      if (!this.desktop.matches && this.isOpen) this.close({ blur: true });
    }
  }

  class HeaderMenu extends HTMLElement {
    connectedCallback() {
      this.desktop = window.matchMedia('(min-width: 1024px) and (hover: hover)');
      this.menuDrawer = this.querySelector('[data-menu-drawer]');
      this.items = [...this.querySelectorAll('[data-menu-item]')];
      this.activeItem = null;
      this.paneHeading = { x: 0, y: 0 };
      this.lastMove = null;

      this.items.forEach((item) => {
        item.addEventListener('pointerenter', (event) => {
          if (event.pointerType === 'touch' || !this.desktop.matches) return;
          this.activate(item);
        });
        item.addEventListener('pointerleave', (event) => {
          if (event.pointerType === 'touch' || item !== this.activeItem) return;
          window.clearTimeout(this.leaveTimer);
          this.leaveTimer = window.setTimeout(() => this.deactivate(item), HOVER_LEAVE_DELAY);
        });
        item.addEventListener('focusout', (event) => {
          if (item !== this.activeItem) return;
          if (event.relatedTarget instanceof Node && item.contains(event.relatedTarget)) return;
          this.deactivate(item);
        });
      });

      this.addEventListener('click', (event) => {
        const toggle = event.target.closest('[data-mega-toggle]');
        if (toggle) {
          const item = toggle.closest('[data-menu-item]');
          if (item === this.activeItem) this.deactivate(item);
          else this.activate(item);
        }
        if (event.target.closest('[data-open-menu]')) this.openDrawer();
      });

      this.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && this.activeItem) {
          const toggle = this.activeItem.querySelector('[data-mega-toggle]');
          this.deactivate(this.activeItem);
          toggle.focus();
          return;
        }
        this.onPaneKeydown(event);
      });

      this.setUpPanes();
      this.setUpDrawer();
      this.setUpScroll();
      this.search = new HeaderSearch(this);

      // Dropdown images load up front so a panel never opens half empty
      const preload = () => this.querySelectorAll('[data-mega-panel] img[loading="lazy"]').forEach((img) => img.removeAttribute('loading'));
      if (document.readyState === 'complete') preload();
      else window.addEventListener('load', preload, { once: true });

      // A dropdown left open when the window narrows to the drawer layout closes
      this.desktop.addEventListener('change', () => {
        if (!this.desktop.matches && this.activeItem) this.deactivate(this.activeItem);
        if (this.desktop.matches && this.menuDrawer.open) this.closeDrawer();
        this.search.onBreakpoint();
      });
    }

    activate(item) {
      window.clearTimeout(this.leaveTimer);
      if (!item || item === this.activeItem) return;
      if (this.search?.isOpen) this.search.close({ blur: true });
      const previous = this.activeItem;
      if (previous) this.setExpanded(previous, false);
      this.activeItem = item;
      this.setExpanded(item, true);
      window.clearTimeout(this.closingTimer);
      this.classList.remove('is-closing');
      this.classList.add('is-open');
    }

    deactivate(item = this.activeItem) {
      if (!item || item !== this.activeItem) return;
      window.clearTimeout(this.leaveTimer);
      this.setExpanded(item, false);
      this.activeItem = null;
      this.classList.remove('is-open');
      // The bar keeps square bottom corners until the panel has slid back up behind it
      this.classList.add('is-closing');
      window.clearTimeout(this.closingTimer);
      this.closingTimer = window.setTimeout(() => this.classList.remove('is-closing'), MEGA_SLIDE);
    }

    setExpanded(item, open) {
      item.querySelector('[data-mega-toggle]').setAttribute('aria-expanded', String(open));
      item.querySelector('[data-mega-panel]').inert = !open;
    }

    /* Panes inside a dropdown */
    setUpPanes() {
      this.addEventListener('pointermove', (event) => {
        if (event.pointerType === 'touch') return;
        if (!event.target.closest('[data-mega-panel]')) {
          this.lastMove = null;
          return;
        }
        if (this.lastMove) {
          // Smoothed, so one jittery event doesn't flip the heading
          this.paneHeading = {
            x: this.paneHeading.x * 0.5 + (event.clientX - this.lastMove.x) * 0.5,
            y: this.paneHeading.y * 0.5 + (event.clientY - this.lastMove.y) * 0.5,
          };
        } else {
          this.paneHeading = { x: 0, y: 0 };
        }
        this.lastMove = { x: event.clientX, y: event.clientY };
      }, { passive: true });

      this.addEventListener('pointerover', (event) => {
        if (event.pointerType === 'touch') return;
        const link = event.target.closest('[data-pane]');
        if (!link) return;
        const passing = this.paneHeading.x > 1 && this.paneHeading.x > Math.abs(this.paneHeading.y) * 0.5;
        window.clearTimeout(this.paneTimer);
        this.paneTimer = window.setTimeout(() => this.showPane(link), passing ? PANE_PASSING_DWELL : PANE_DWELL);
      });

      this.addEventListener('pointerout', (event) => {
        if (event.target.closest('[data-pane]')) window.clearTimeout(this.paneTimer);
      });

      this.addEventListener('focusin', (event) => {
        const link = event.target.closest('[data-pane]');
        if (link) this.showPane(link);
      });
    }

    showPane(link) {
      const panel = link.closest('[data-mega-panel]');
      if (!panel || link.hasAttribute('data-pane-current')) return;
      panel.querySelectorAll('[data-pane]').forEach((other) => other.toggleAttribute('data-pane-current', other === link));
      panel.querySelectorAll('[data-pane-id]').forEach((pane) => {
        const active = pane.dataset.paneId === link.dataset.pane;
        pane.toggleAttribute('data-active', active);
        pane.inert = !active;
      });
    }

    onPaneKeydown(event) {
      const link = event.target.closest?.('[data-mega-panel] .mega__link');
      if (!link) return;
      const panel = link.closest('[data-mega-panel]');
      const links = [...panel.querySelectorAll('.mega__link')];
      const position = links.indexOf(link);
      let target = null;
      if (event.key === 'ArrowDown') target = links[position + 1];
      if (event.key === 'ArrowUp') target = links[position - 1];
      if (event.key === 'ArrowRight') target = panel.querySelector('[data-pane-id][data-active] a');
      if (!target) return;
      event.preventDefault();
      target.focus();
    }

    /* Menu drawer */
    setUpDrawer() {
      const drawer = this.menuDrawer;
      drawer.addEventListener('click', (event) => {
        if (event.target.closest('[data-drawer-close]')) return this.closeDrawer();
        const opener = event.target.closest('[data-submenu-open]');
        if (opener) return this.openSubmenu(opener);
        if (event.target.closest('[data-submenu-back]')) return this.closeSubmenu();
        // A click on the page beside the drawer lands on the dialog itself, outside its box
        if (event.target === drawer) {
          const rect = drawer.getBoundingClientRect();
          const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
          if (!inside) this.closeDrawer();
        }
      });
      drawer.addEventListener('cancel', (event) => {
        event.preventDefault();
        if (this.openSubmenuButton) this.closeSubmenu();
        else this.closeDrawer();
      });
      drawer.addEventListener('close', () => this.resetDrawer());
    }

    openDrawer() {
      const drawer = this.menuDrawer;
      if (drawer.open) return;
      window.clearTimeout(this.drawerTimer);
      drawer.classList.remove('is-open');
      drawer.showModal();
      document.documentElement.classList.add('menu-drawer-open');
      // Next frame, so the slide in starts from off screen
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => drawer.classList.add('is-open')));
    }

    closeDrawer() {
      const drawer = this.menuDrawer;
      if (!drawer.open || !drawer.classList.contains('is-open')) return;
      drawer.classList.remove('is-open');
      this.drawerTimer = window.setTimeout(() => drawer.close(), DRAWER_SPEED);
    }

    resetDrawer() {
      this.menuDrawer.classList.remove('is-open', 'has-submenu');
      this.menuDrawer.querySelectorAll('[data-submenu]').forEach((submenu) => {
        submenu.classList.remove('is-open');
        submenu.inert = true;
      });
      this.menuDrawer.querySelectorAll('[data-submenu-open]').forEach((button) => button.setAttribute('aria-expanded', 'false'));
      this.openSubmenuButton = null;
      document.documentElement.classList.remove('menu-drawer-open');
      this.querySelector('[data-open-menu]')?.focus();
    }

    openSubmenu(button) {
      const submenu = document.getElementById(button.getAttribute('aria-controls'));
      this.openSubmenuButton = button;
      button.setAttribute('aria-expanded', 'true');
      submenu.inert = false;
      submenu.scrollTop = 0;
      submenu.classList.add('is-open');
      this.menuDrawer.classList.add('has-submenu');
      window.setTimeout(() => submenu.querySelector('[data-submenu-back]')?.focus({ preventScroll: true }), DRAWER_SPEED);
    }

    closeSubmenu() {
      const button = this.openSubmenuButton;
      if (!button) return;
      const submenu = document.getElementById(button.getAttribute('aria-controls'));
      button.setAttribute('aria-expanded', 'false');
      submenu.classList.remove('is-open');
      submenu.inert = true;
      this.menuDrawer.classList.remove('has-submenu');
      this.openSubmenuButton = null;
      button.focus({ preventScroll: true });
    }

    /* Floating card over the hero, full-width bar once the page scrolls */
    setUpScroll() {
      let frame = null;
      const update = () => {
        frame = null;
        this.classList.toggle('is-scrolled', window.scrollY > 0);
      };
      window.addEventListener('scroll', () => {
        if (frame === null) frame = window.requestAnimationFrame(update);
      }, { passive: true });
      update();

      // The width the bar expands to, which keeps the header's contents in place while it does
      const resize = new ResizeObserver(([entry]) => {
        const width = entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
        this.style.setProperty('--header-full', `${width}px`);
      });
      resize.observe(this);

      // Transitions only once the first layout has painted, so the card doesn't animate in on load
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => this.classList.add('is-ready')));
    }
  }
  customElements.define('header-menu', HeaderMenu);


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
