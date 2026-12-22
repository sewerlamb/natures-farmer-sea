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
    if (closer && !closer.closest('[data-animated-close]')) closer.closest('dialog')?.close();
    /* The menu drawer, quick view and cart drawer animate shut, so they handle their own close buttons and backdrop clicks. */
    if (event.target instanceof HTMLDialogElement && event.target.open && !event.target.matches('[data-menu-drawer], [data-animated-close]')) {
      const rect = event.target.getBoundingClientRect();
      const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (!inside) event.target.close();
    }
  });

  /*
    Drawers marked data-animated-close (quick view and the cart) slide out before they close: the is-closing class runs
    the exit animation, then the dialog closes. instant skips the slide, for when another drawer opens next.
  */
  const slideShut = (dialog, { instant = false, done } = {}) => {
    if (!dialog.open || dialog.classList.contains('is-closing')) return;
    const finish = () => {
      dialog.classList.remove('is-closing');
      dialog.close();
      done?.();
    };
    if (instant || reducedMotion.matches) return finish();
    dialog.classList.add('is-closing');
    const onEnd = (event) => {
      if (event.target !== dialog || event.pseudoElement) return;
      dialog.removeEventListener('animationend', onEnd);
      if (dialog.classList.contains('is-closing')) finish();
    };
    dialog.addEventListener('animationend', onEnd);
  };
  /* Its close button, a click on the page beside it, and Escape all run close. */
  const onDismiss = (dialog, close) => {
    dialog.addEventListener('click', (event) => {
      if (event.target.closest('[data-close]')) return close();
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (!inside) close();
    });
    dialog.addEventListener('cancel', (event) => {
      if (event.target !== dialog) return;
      event.preventDefault();
      close();
    });
  };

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
          if (next) el.render(next);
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
      /* data-lock-min (cart drawer): the minus button greys out at the minimum; the bin removes the item instead. */
      if (this.hasAttribute('data-lock-min')) {
        this.addEventListener('change', () => {
          this.querySelector('[data-step="-1"]').disabled = Number(this.input.value) <= Number(this.input.min || 0);
        });
      }
    }
  }
  customElements.define('quantity-input', QuantityInput);

  /*
    The cart's contents, in the drawer and on the cart page. Quantity clicks are gathered up and sent together once they
    pause, so pressing plus three times is one request. While a request runs the cart is locked (is-loading) and the
    affected lines show a spinner (is-updating). Lines are addressed by key, as a discount can split or reorder them.
  */
  class CartItems extends HTMLElement {
    connectedCallback() {
      this.pending = new Map();
      this.addEventListener('change', (event) => {
        const quantity = event.target.closest('[data-line-quantity]');
        if (quantity) {
          const min = Number(quantity.min || 0);
          const value = Math.max(min, Math.floor(Number(quantity.value)) || min);
          quantity.value = value;
          this.queue(quantity.dataset.lineQuantity, value);
        }
        if (event.target.matches('[data-cart-note]')) postJSON(routes.cartUpdate, { note: event.target.value }).catch(() => {});
      });
      this.addEventListener('click', (event) => {
        const remove = event.target.closest('[data-line-remove]');
        if (remove) {
          this.queue(remove.dataset.lineRemove, 0);
          this.flush();
        }
        if (event.target.closest('[data-discount-apply]')) this.applyDiscount();
        const code = event.target.closest('[data-discount-remove]');
        if (code && !this.isBusy) this.saving = this.removeDiscount(code.dataset.discountRemove);
        /* Leaving for the cart page: save a quantity change that is still waiting first. */
        const link = event.target.closest('[data-cart-link]');
        if (link && this.isBusy && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
          event.preventDefault();
          this.flush().then(() => (window.location.href = link.href));
        }
      });
      /* The same for checkout, so it always opens with the quantities on screen. */
      this.addEventListener('submit', (event) => {
        if (!event.target.matches('[data-cart-form]') || !this.isBusy) return;
        event.preventDefault();
        this.flush().then((saved) => saved && this.querySelector('[data-cart-form] [name="checkout"]')?.click());
      });
      this.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && event.target.matches('[data-discount-input]')) {
          event.preventDefault();
          this.applyDiscount();
        }
      });
    }
    get isBusy() {
      return this.pending.size > 0 || this.classList.contains('is-loading');
    }
    /* Swaps in freshly rendered contents, carrying over what the shopper has open, typed, scrolled to and focused. */
    render(next) {
      const current = this.querySelector('[data-cart-content]');
      if (!current) return;
      current.querySelectorAll('details[data-extra]').forEach((details) => {
        const match = next.querySelector(`details[data-extra="${details.dataset.extra}"]`);
        if (match) match.open = details.open;
      });
      const note = current.querySelector('[data-cart-note]');
      const code = current.querySelector('[data-discount-input]')?.value;
      const scroll = current.querySelector('[data-cart-scroll]')?.scrollTop;
      const focusKey = current.contains(document.activeElement) ? document.activeElement.dataset.focus : null;
      /* The bar starts from its old length, then moves to the new one */
      const fill = next.querySelector('[data-goal-fill]');
      const fillTo = fill?.style.width;
      const fillFrom = current.querySelector('[data-goal-fill]')?.style.width;
      if (fill && fillFrom) fill.style.width = fillFrom;
      /* So do its markers: each keeps its old look until the bar moves */
      const oldTiers = [...current.querySelectorAll('[data-goal-tier]')].map((tier) => tier.classList.contains('is-reached'));
      const tiersTo = [...next.querySelectorAll('[data-goal-tier]')].map((tier, i) => {
        const reached = tier.classList.contains('is-reached');
        if (i in oldTiers) tier.classList.toggle('is-reached', oldTiers[i]);
        return reached;
      });

      current.innerHTML = next.innerHTML;

      const newNote = current.querySelector('[data-cart-note]');
      if (note && newNote) newNote.value = note.value;
      const newCode = current.querySelector('[data-discount-input]');
      if (code && newCode) newCode.value = code;
      const newScroll = current.querySelector('[data-cart-scroll]');
      if (scroll && newScroll) newScroll.scrollTop = scroll;
      const newFill = current.querySelector('[data-goal-fill]');
      if (newFill && fillFrom && fillFrom !== fillTo) {
        newFill.getBoundingClientRect();
        newFill.style.width = fillTo;
      }
      current.querySelectorAll('[data-goal-tier]').forEach((tier, i) => tier.classList.toggle('is-reached', tiersTo[i]));
      if (focusKey) {
        const line = focusKey.split('-')[1];
        const target = [focusKey, `quantity-${line}`, 'quantity-1']
          .map((key) => current.querySelector(`[data-focus="${key}"]`))
          .find((el) => el && !el.disabled);
        (target || this.closest('dialog')?.querySelector('[data-close]'))?.focus({ preventScroll: true });
      }
    }
    queue(key, quantity) {
      if (this.classList.contains('is-loading')) return;
      this.pending.set(key, quantity);
      window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => this.flush(), 300);
    }
    /* Sends what is waiting. Resolves to true once the cart on screen is the saved one. */
    flush() {
      window.clearTimeout(this.timer);
      if (this.pending.size) {
        const updates = Object.fromEntries(this.pending);
        this.pending.clear();
        this.saving = this.save(updates);
      }
      return this.saving || Promise.resolve(true);
    }
    line(key) {
      return [...this.querySelectorAll('[data-line]')].find((el) => el.dataset.line === key);
    }
    async save(updates) {
      const keys = Object.keys(updates);
      keys.forEach((key) => this.line(key)?.classList.add('is-updating'));
      this.classList.add('is-loading');
      try {
        const cart = keys.length === 1
          ? await postJSON(routes.cartChange, { id: keys[0], quantity: updates[keys[0]] })
          : await postJSON(routes.cartUpdate, { updates });
        await Cart.refresh(cart);
        return true;
      } catch (error) {
        /* Shopify's own message when there is one, such as how many are left; the refresh puts the old quantity back */
        const message = error.data ? error.message : strings.addError;
        await Cart.refresh().catch(() => {});
        const line = this.line(keys[0]);
        line?.classList.remove('is-updating');
        const errorEl = line?.querySelector('[data-line-error]');
        if (errorEl) {
          errorEl.textContent = message;
          errorEl.hidden = false;
        }
        announce(message);
        return false;
      } finally {
        this.classList.remove('is-loading');
      }
    }
    /* Saves a set of codes, dropping any that don't work, and returns the resulting cart. */
    async saveCodes(codes) {
      let cart = await postJSON(routes.cartUpdate, { discount: codes.join(',') });
      const working = (cart.discount_codes || []).filter((d) => d.applicable).map((d) => d.code);
      if (working.length < (cart.discount_codes || []).length) cart = await postJSON(routes.cartUpdate, { discount: working.join(',') });
      return cart;
    }
    async savedCodes() {
      const cart = await fetch(`${routes.cart}.js`).then((r) => r.json());
      return (cart.discount_codes || []).filter((d) => d.applicable).map((d) => d.code);
    }
    async applyDiscount() {
      const input = this.querySelector('[data-discount-input]');
      const code = input?.value.trim();
      if (!code || this.classList.contains('is-applying')) return;
      const same = (other) => other.toLowerCase() === code.toLowerCase();
      this.classList.add('is-applying');
      let message = '[data-discount-error]';
      try {
        await this.flush();
        const codes = await this.savedCodes();
        const cart = await this.saveCodes([...codes.filter((other) => !same(other)), code]);
        const field = this.querySelector('[data-discount-input]');
        if (field) field.value = '';
        await Cart.refresh(cart);
        if ((cart.discount_codes || []).some((d) => d.applicable && same(d.code))) {
          /* A code that works but takes nothing off yet is a shipping discount: it shows at checkout */
          const listed = [...this.querySelectorAll('[data-discount-remove]')].some((el) => same(el.dataset.discountRemove));
          message = listed ? null : '[data-discount-shipping]';
        }
      } catch (error) {
        /* Leaves the code in the field, with the error under it */
      } finally {
        this.classList.remove('is-applying');
      }
      const messageEl = message && this.querySelector(message);
      if (messageEl) {
        this.querySelectorAll('[data-discount-error], [data-discount-shipping]').forEach((el) => (el.hidden = el !== messageEl));
        messageEl.closest('details').open = true;
        announce(messageEl.textContent);
      }
    }
    async removeDiscount(code) {
      this.classList.add('is-loading');
      try {
        const codes = await this.savedCodes();
        await Cart.refresh(await this.saveCodes(codes.filter((other) => other.toLowerCase() !== code.toLowerCase())));
      } catch (error) {
        announce(strings.addError);
      } finally {
        this.classList.remove('is-loading');
      }
      return true;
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
      onDismiss(this.dialog, () => slideShut(this.dialog));
      this.dialog.addEventListener('close', () => this.opener?.focus?.({ preventScroll: true }));
    }
    open(opener) {
      this.dialog.classList.remove('is-closing');
      if (this.dialog.open) return;
      this.opener = opener || document.activeElement;
      this.dialog.showModal();
    }
  }
  customElements.define('cart-drawer', CartDrawer);

  /* Add to cart spinner: from the press until the cart opens, a ring stands in for the button's label or icon.
     The label only fades, so the button keeps its size and its name (.is-adding in base.css). */
  const setAdding = (button, adding) => {
    if (!button) return;
    if (adding && !button.querySelector('.add-spinner')) {
      button.insertAdjacentHTML('beforeend', '<svg class="add-spinner" viewBox="0 0 66 66" aria-hidden="true" focusable="false"><circle cx="33" cy="33" r="30" fill="none" stroke="currentColor" stroke-width="5"/></svg>');
    }
    button.classList.toggle('is-adding', adding);
    if (adding) button.setAttribute('aria-disabled', 'true');
    else button.removeAttribute('aria-disabled');
  };
  window.theme.setAdding = setAdding;

  class ProductForm extends HTMLElement {
    connectedCallback() {
      this.form = this.querySelector('form');
      if (!this.form) return;
      this.button = this.form.querySelector('[type="submit"]');
      this.errorEl = this.form.querySelector('[data-form-error]');
      this.form.addEventListener('submit', (event) => this.submit(event));
    }
    /* The product page's floating buy button submits this same form, so it spins too. */
    setAdding(adding) {
      setAdding(this.button, adding);
      document.querySelectorAll('sticky-atc').forEach((bar) => {
        if (this.contains(document.querySelector(bar.dataset.target))) setAdding(bar.querySelector('[data-sticky-add]'), adding);
      });
    }
    async submit(event) {
      event.preventDefault();
      if (this.button.getAttribute('aria-disabled') === 'true') return;
      this.setAdding(true);
      let leaving = false;
      if (this.errorEl) this.errorEl.hidden = true;
      try {
        const response = await fetch(routes.cartAdd, {
          method: 'POST',
          headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
          body: new FormData(this.form),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.description || data.message || strings.addError);
        if (window.theme.cartType === 'page' && !document.querySelector('cart-items')) {
          /* Keep spinning until the cart page loads; clear it if the shopper comes back with the back button. */
          leaving = true;
          window.addEventListener('pageshow', () => this.setAdding(false), { once: true });
          window.location.href = routes.cart;
          return;
        }
        await Cart.refresh();
        this.closest('quick-view-dialog')?.close({ instant: true });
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
        if (!leaving) this.setAdding(false);
      }
    }
  }
  customElements.define('product-form', ProductForm);

  class VariantPicker extends HTMLElement {
    connectedCallback() {
      this.variants = JSON.parse(this.querySelector('[data-variants]').textContent);
      this.labels = JSON.parse(this.querySelector('[data-variant-labels]').textContent);
      this.addEventListener('change', () => this.update());
    }
    update() {
      /* Each option is either a dropdown or a set of radio buttons. */
      const selected = [...this.querySelectorAll('[data-option]')].map((group) => {
        const select = group.querySelector('select');
        return select ? select.value : group.querySelector('input:checked')?.value;
      });
      const variant = this.variants.find((v) => v.options.every((option, index) => option === selected[index]));
      const form = this.closest('form');
      const idInput = form.querySelector('[data-variant-id]');
      const button = form.querySelector('[data-add-button]');
      const label = form.querySelector('[data-add-label]');
      if (!variant) {
        button.disabled = true;
        label.textContent = strings.unavailable;
        window.rollButtonLabel?.(label);
        return;
      }
      idInput.value = variant.id;
      idInput.dispatchEvent(new Event('change', { bubbles: true }));
      button.disabled = !variant.available;
      /* Add to cart, Sold Out, Back Order or Preorder, with its ETA (snippets/buy-button-label.liquid) */
      label.textContent = this.labels[variant.id];
      window.rollButtonLabel?.(label);
      this.dispatchEvent(new CustomEvent('variant:change', { bubbles: true, detail: { variant, buttonLabel: this.labels[variant.id] } }));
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
      /* Stock lines, image tags and anything else marked data-live="name" are swapped for the new render. */
      this.querySelectorAll('[data-live]').forEach((el) => {
        const next = doc.querySelector(`[data-live="${el.dataset.live}"]`);
        if (next) el.innerHTML = next.innerHTML;
      });
      if (variant.featured_media) {
        const slide = this.querySelector(`[data-media-id="${variant.featured_media.id}"]`);
        const track = slide?.parentElement;
        /* Slider (phones, thumbnails layout): scroll the track sideways. Stacked images: move the variant's image to the top. */
        if (slide && track && track.scrollWidth > track.clientWidth + 1) {
          track.scrollTo({ left: slide.offsetLeft - track.offsetLeft, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
        } else if (slide && track && track.firstElementChild !== slide) {
          track.prepend(slide);
        }
      }
    }
  }
  customElements.define('product-info', ProductInfo);

  /*
    One-time or Subscribe & save in the quick view (snippets/purchase-options.liquid). Picking Subscribe & save
    turns the hidden selling_plan field on, opens the frequency and perks, and shows the plan price under the
    title with the one-time price struck through. A size change re-prices both options; the title price is
    re-rendered by <product-info> as the one-time price, so the plan price is put back once that lands.
  */
  class PurchaseOptions extends HTMLElement {
    connectedCallback() {
      this.prices = JSON.parse(this.querySelector('[data-plan-prices]').textContent);
      this.field = this.querySelector('[data-plan-field]');
      this.select = this.querySelector('[data-plan-select]');
      this.panel = this.querySelector('[data-plan-panel]');
      this.form = this.closest('form');
      this.titlePrice = this.closest('product-info')?.querySelector('.quick-view__price[data-price]');
      this.oneTimeHtml = this.titlePrice?.innerHTML;
      this.addEventListener('change', () => this.update());
      this.form?.querySelector('[data-variant-id]')?.addEventListener('change', () => this.update());
      if (this.titlePrice) {
        this.observer = new MutationObserver(() => {
          this.oneTimeHtml = this.titlePrice.innerHTML;
          this.update();
        });
        this.observer.observe(this.titlePrice, { childList: true, subtree: true, characterData: true });
      }
      this.update();
    }
    disconnectedCallback() {
      this.observer?.disconnect();
    }
    static priceHtml(price, compare) {
      let html = `<span class="price${compare ? ' price--sale' : ''}">`;
      if (compare) html += `<span class="visually-hidden">${strings.salePrice}</span>`;
      html += `<span class="price__current">${price}</span>`;
      if (compare) html += `<span class="visually-hidden">${strings.regularPrice}</span><s class="price__compare">${compare}</s>`;
      return `${html}</span>`;
    }
    update() {
      const variantId = this.form?.querySelector('[data-variant-id]')?.value;
      const variant = this.prices[variantId];
      const planId = this.select ? this.select.value : this.dataset.firstPlan;
      const plan = variant?.plans[planId];
      const subscribing = this.querySelector('input[value="subscribe"]').checked && Boolean(plan);
      this.field.value = planId;
      this.field.disabled = !subscribing;
      this.panel.hidden = !this.querySelector('input[value="subscribe"]').checked;
      if (variant) {
        this.querySelector('[data-once-price]').innerHTML = PurchaseOptions.priceHtml(variant.price, variant.compare);
        this.querySelector('[data-plan-price]').innerHTML = plan ? PurchaseOptions.priceHtml(plan.price, plan.compare) : '';
      }
      if (!this.titlePrice) return;
      const html = subscribing ? PurchaseOptions.priceHtml(plan.price, plan.compare) : this.oneTimeHtml;
      if (this.titlePrice.innerHTML !== html) {
        this.titlePrice.innerHTML = html;
        /* Our own write isn't a re-render, so it mustn't be taken as the new one-time price. */
        this.observer?.takeRecords();
      }
    }
  }
  customElements.define('purchase-options', PurchaseOptions);

  /*
    Quick view drawer, after Highseller: any [data-quick-view="/products/handle"] (the card's Quick view button,
    upsell chips) loads the product's quick-view section into a drawer that slides in from the right, and slides
    back out when closed. The section is fetched as soon as the pointer reaches the button, so it usually opens
    at once; otherwise the button shows it is loading.
  */
  class QuickViewDialog extends HTMLElement {
    connectedCallback() {
      this.dialog = this.querySelector('dialog');
      this.content = this.querySelector('[data-content]');
      this.cache = new Map();
      document.addEventListener('click', (event) => {
        const trigger = event.target.closest('[data-quick-view]');
        if (!trigger) return;
        event.preventDefault();
        this.open(trigger);
      });
      document.addEventListener('pointerover', (event) => {
        const trigger = event.target.closest?.('[data-quick-view]');
        if (trigger) this.load(trigger.dataset.quickView).catch(() => {});
      });
      onDismiss(this.dialog, () => this.close());
    }
    load(href) {
      const url = href.split('?')[0];
      if (!this.cache.has(url)) {
        const request = fetch(`${url}?section_id=quick-view`).then((response) => {
          if (!response.ok) throw new Error(response.statusText);
          return response.text();
        });
        request.catch(() => this.cache.delete(url));
        this.cache.set(url, request);
      }
      return this.cache.get(url);
    }
    async open(trigger) {
      trigger.setAttribute('aria-busy', 'true');
      let html;
      try {
        html = await this.load(trigger.dataset.quickView);
      } catch (error) {
        window.location.href = trigger.dataset.quickView;
        return;
      } finally {
        trigger.removeAttribute('aria-busy');
      }
      const doc = new DOMParser().parseFromString(html, 'text/html');
      this.content.innerHTML = doc.querySelector('.shopify-section')?.innerHTML || '';
      this.content.scrollTop = 0;
      const parentDialog = trigger.closest('dialog');
      if (parentDialog?.open && parentDialog !== this.dialog) parentDialog.close();
      this.dialog.classList.remove('is-closing');
      if (!this.dialog.open) {
        this.trigger = trigger;
        this.dialog.showModal();
      }
    }
    close({ instant = false } = {}) {
      slideShut(this.dialog, {
        instant,
        done: () => this.trigger?.isConnected && this.trigger.focus({ preventScroll: true }),
      });
    }
  }
  customElements.define('quick-view-dialog', QuickViewDialog);

  /*
    Notify me (snippets/notify-me-dialog.liquid): a coming-soon card's [data-notify-me="handle"] button opens a small
    email signup for that product. The customer is tagged notify-me and notify-me-<handle>. On success the popup
    closes, a toast confirms it, and every button for that product turns into "On the list" (kept in localStorage).

    Shopify guards customer forms with an invisible hCaptcha. Its script binds the form when the email field gets
    focus, and from then on it catches the submit, fetches a token, then calls the form's own submit(). So submit()
    is replaced here, before Shopify binds the form, with one that sends the form (token included) in the
    background: the page never moves. If Shopify still answers with a visible challenge, the form goes the normal
    way, and the toast shows at the same scroll position when the shopper comes back.
  */
  class NotifyMeDialog extends HTMLElement {
    connectedCallback() {
      this.dialog = this.querySelector('dialog');
      this.form = this.querySelector('[data-notify-form]');
      this.email = this.form.querySelector('input[type="email"]');
      this.tags = this.querySelector('[data-notify-tags]');
      this.text = this.querySelector('[data-notify-text]');
      this.error = this.querySelector('[data-notify-error]');
      this.image = this.dialog.querySelector('[data-notify-image]');
      this.icon = this.dialog.querySelector('[data-notify-icon]');
      this.submitButton = this.querySelector('[data-notify-submit]');
      this.toast = this.querySelector('[data-notify-toast]');
      this.action = this.form.getAttribute('action').split('#')[0];
      this.form.setAttribute('action', this.action);

      /* Shopify's hCaptcha keeps whatever submit() the form has when it binds, and calls it once it has a token. */
      this.form.submit = () => this.send();

      document.addEventListener('click', (event) => {
        const trigger = event.target.closest('[data-notify-me]');
        if (!trigger) return;
        event.preventDefault();
        const product = this.productFrom(trigger.dataset);
        if (this.isSignedUp(product.handle)) this.showToast(product, { again: true });
        else this.open(product);
      });
      this.form.addEventListener('submit', (event) => this.onSubmit(event));
      this.email.addEventListener('input', () => this.showError(''));
      onDismiss(this.dialog, () => this.close());

      this.toast.querySelector('[data-toast-close]').addEventListener('click', () => this.hideToast());
      this.toast.addEventListener('pointerenter', () => this.toast.classList.add('is-paused'));
      this.toast.addEventListener('pointerleave', () => this.toast.classList.remove('is-paused'));
      this.toast.querySelector('.notify-toast__timer').addEventListener('animationend', () => this.hideToast());

      this.markButtons();
      let queued = false;
      new MutationObserver(() => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => { queued = false; this.markButtons(); });
      }).observe(document.body, { childList: true, subtree: true });
      this.resumeAfterChallenge();
    }
    productFrom({ notifyMe: handle, notifyTitle: title, notifyImage: image }) {
      return { handle, title, image };
    }
    open(product) {
      this.product = product;
      this.tags.value = `notify-me, notify-me-${product.handle}`;
      this.image.hidden = !product.image;
      this.icon.hidden = Boolean(product.image);
      if (product.image) this.image.src = product.image;
      this.text.textContent = product.title ? this.text.dataset.named.replace('[title]', product.title) : this.text.dataset.generic;
      this.showError('');
      this.setSending(false);
      this.dialog.classList.remove('is-closing');
      this.dialog.showModal();
      this.email.focus();
    }
    close(done) {
      slideShut(this.dialog, { done });
    }
    setSending(sending) {
      this.sending = sending;
      this.dialog.dataset.state = sending ? 'sending' : 'form';
      this.submitButton.disabled = sending;
      this.submitButton.setAttribute('aria-busy', sending);
      this.email.readOnly = sending;
    }
    showError(message) {
      this.error.textContent = message;
      this.email.toggleAttribute('aria-invalid', Boolean(message));
    }
    signedUp() {
      try { return JSON.parse(localStorage.getItem('notify-me')) || []; } catch { return []; }
    }
    isSignedUp(handle) {
      return this.signedUp().includes(handle);
    }
    remember(handle) {
      try {
        const list = this.signedUp();
        if (!list.includes(handle)) localStorage.setItem('notify-me', JSON.stringify([...list, handle]));
      } catch {}
      this.markButtons();
    }
    /* Buttons for products this device has signed up for read "On the list", with a tick in place of the bell. */
    markButtons() {
      const list = this.signedUp();
      if (!list.length) return;
      document.querySelectorAll('[data-notify-me]:not(.is-signed-up)').forEach((button) => {
        if (!list.includes(button.dataset.notifyMe)) return;
        button.classList.add('is-signed-up');
        button.setAttribute('aria-label', this.dataset.signedUpNamed.replace('[title]', button.dataset.notifyTitle || ''));
        button.removeAttribute('aria-haspopup');
        const label = button.querySelector('.card-product__quick-view-label');
        if (label) {
          label.textContent = this.dataset.signedUpLabel;
          window.rollButtonLabel?.(label);
        }
      });
    }
    onSubmit(event) {
      event.preventDefault();
      if (this.sending) return;
      this.email.value = this.email.value.trim();
      if (!this.email.checkValidity()) {
        this.showError(this.error.dataset.invalid);
        this.email.focus();
        event.stopImmediatePropagation();
        return;
      }
      this.showError('');
      this.setSending(true);
      /* If the spam check never answers, don't leave the shopper waiting on a spinner. */
      clearTimeout(this.timeout);
      this.timeout = setTimeout(() => this.sending && this.fail(), 20000);
      /* Bound by hCaptcha: its own submit listener runs next and calls this.form.submit() with a token. */
      if (this.form.hasAttribute('data-hcaptcha-bound')) return;
      /* Shopify's captcha script is on the page but hasn't bound the form yet: give it a moment. */
      const started = Date.now();
      const wait = () => {
        if (this.form.hasAttribute('data-hcaptcha-bound') || !window.Shopify?.captcha || Date.now() - started > 4000) {
          this.form.submit();
        } else {
          setTimeout(wait, 100);
        }
      };
      wait();
    }
    async send() {
      if (!this.sending) this.setSending(true);
      try {
        const response = await fetch(this.action, { method: 'POST', body: new FormData(this.form), headers: { Accept: 'text/html' } });
        if (response.url.includes('/challenge')) return this.sendWithChallenge();
        if (!response.ok || !response.url.includes('customer_posted=true')) throw new Error('Not saved');
        this.succeed();
      } catch (error) {
        this.fail();
      }
    }
    fail() {
      clearTimeout(this.timeout);
      this.setSending(false);
      this.showError(this.error.dataset.failed);
    }
    succeed() {
      clearTimeout(this.timeout);
      const product = this.product;
      this.remember(product.handle);
      this.close(() => {
        this.setSending(false);
        this.form.reset();
      });
      this.showToast(product);
    }
    showToast(product, { again = false } = {}) {
      const toast = this.toast;
      const heading = toast.querySelector('[data-toast-heading]');
      const text = toast.querySelector('[data-toast-text]');
      const image = toast.querySelector('[data-toast-image]');
      heading.textContent = again ? heading.dataset.again : heading.dataset.new;
      text.textContent = product.title ? text.dataset.named.replace('[title]', product.title) : text.dataset.generic;
      image.hidden = !product.image;
      toast.querySelector('[data-toast-icon]').hidden = Boolean(product.image);
      if (product.image) image.src = product.image;
      clearTimeout(this.toastHide);
      toast.hidden = false;
      toast.classList.remove('is-leaving', 'is-shown', 'is-paused');
      /* Restart the entrance and the timer bar, so a second toast plays from the start */
      void toast.offsetWidth;
      toast.classList.add('is-shown');
    }
    hideToast() {
      const toast = this.toast;
      if (toast.hidden || toast.classList.contains('is-leaving')) return;
      toast.classList.add('is-leaving');
      this.toastHide = setTimeout(() => {
        toast.hidden = true;
        toast.classList.remove('is-leaving', 'is-shown');
      }, reducedMotion.matches ? 0 : 260);
    }
    sendWithChallenge() {
      try {
        sessionStorage.setItem('notify-me-pending', JSON.stringify({ ...this.product, scroll: window.scrollY, path: window.location.pathname }));
      } catch {}
      HTMLFormElement.prototype.submit.call(this.form);
    }
    resumeAfterChallenge() {
      let pending;
      try {
        pending = JSON.parse(sessionStorage.getItem('notify-me-pending'));
        sessionStorage.removeItem('notify-me-pending');
      } catch {}
      const params = new URLSearchParams(window.location.search);
      if (!pending || pending.path !== window.location.pathname || params.get('customer_posted') !== 'true') return;
      params.delete('customer_posted');
      history.replaceState(null, '', window.location.pathname + (params.size ? `?${params}` : '') + window.location.hash);
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      window.scrollTo({ top: pending.scroll, behavior: 'instant' });
      this.remember(pending.handle);
      this.showToast(pending);
    }
  }
  customElements.define('notify-me-dialog', NotifyMeDialog);

  /*
    Header navigation, matching the Deck the Halls header:
    - Desktop (wide screens with a mouse): a dropdown opens as soon as the pointer rests on its menu
      item and closes 150ms after the pointer leaves it, unless it comes back. The item label is a link;
      the caret beside it toggles the dropdown for clicks and the keyboard. Escape closes it and puts
      focus back on the caret; focus leaving the item closes it too. The page below the header dims behind an
      open dropdown, and clicking the dim closes it.
    - Inside a dropdown, resting on (or focusing) a link or tab on the left shows its pane. A pointer that is
      only passing over links on its way across to the pane doesn't switch it. Up and down arrows move
      between the links; right arrow steps into the pane.
    - The tabbed dropdown (Shop) is a tablist: clicking a tab, or focusing it with the arrow keys, Home or End,
      shows its pane. In the menu drawer the same tabs open as a full-screen sheet with a segmented control,
      switched by tapping or the left and right arrows. In the theme editor, selecting one of its blocks opens it.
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
          // Focus went nowhere while the mouse is still in the dropdown, as when a click lands on empty space or on a
          // switched-off carousel arrow: the visitor hasn't left
          if (!event.relatedTarget && item.matches(':hover')) return;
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
        if (event.target.closest('[data-mega-scrim]')) this.deactivate();
        const tab = event.target.closest('.mega-tabs__tab');
        if (tab) this.showPane(tab);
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
      if (window.Shopify?.designMode) this.setUpEditor();

      // Dropdown images load up front so a panel never opens half empty
      const preload = () => this.querySelectorAll('[data-mega-panel] img[loading="lazy"]').forEach((img) => img.removeAttribute('loading'));
      if (document.readyState === 'complete') preload();
      else window.addEventListener('load', preload, { once: true });

      // A dropdown left open when the window narrows to the drawer layout closes
      this.desktop.addEventListener('change', () => {
        if (!this.desktop.matches && this.activeItem) this.deactivate(this.activeItem);
        if (this.desktop.matches && this.menuDrawer.open) this.closeDrawer();
      });
    }

    activate(item) {
      window.clearTimeout(this.leaveTimer);
      if (!item || item === this.activeItem) return;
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
        const link = event.target.closest('[data-mega-panel] [data-pane]');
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
      // A tabbed dropdown's tabs and panes, in the dropdown or the drawer's sheet; otherwise the dropdown's
      const scope = link.closest('.mega-tabs, [data-mega-panel]');
      if (!scope || link.hasAttribute('data-pane-current')) return;
      const transition = this.prepareTabTransition(link);
      scope.querySelectorAll('[data-pane]').forEach((other) => {
        const current = other === link;
        other.toggleAttribute('data-pane-current', current);
        if (other.getAttribute('role') === 'tab') {
          other.setAttribute('aria-selected', String(current));
          other.tabIndex = current ? 0 : -1;
        }
      });
      scope.querySelectorAll('[data-pane-id]').forEach((pane) => {
        const active = pane.dataset.paneId === link.dataset.pane;
        pane.toggleAttribute('data-active', active);
        pane.inert = !active;
      });
      transition?.();
    }

    /* Switching tabs in a tabbed dropdown swaps the content at once, while the panes' height glides from the old
       tab's to the new one's, so the dropdown grows or shrinks smoothly. Called before the switch, to measure the
       old height; returns what to run after it, or nothing when it shouldn't animate. */
    prepareTabTransition(link) {
      const panes = link.closest('.mega-tabs')?.querySelector('.mega-tabs__panes');
      if (!panes) return null;

      // Pick up from wherever the last switch had got to, then stop it
      const startHeight = panes.offsetHeight;
      this.tabHeight?.cancel();
      panes.removeAttribute('data-animating');

      const open = link.closest('.header__item')?.querySelector('[data-mega-toggle]')?.getAttribute('aria-expanded') === 'true';
      if (!open || reducedMotion.matches || !this.desktop.matches) return null;

      return () => {
        const endHeight = panes.offsetHeight;
        if (endHeight === startHeight) return;
        panes.setAttribute('data-animating', '');
        this.tabHeight = panes.animate(
          { height: [`${startHeight}px`, `${endHeight}px`] },
          { duration: 500, easing: 'cubic-bezier(0.7, 0, 0.2, 1)' }
        );
        this.tabHeight.finished.then(() => panes.removeAttribute('data-animating')).catch(() => {});
      };
    }

    onPaneKeydown(event) {
      const tab = event.target.closest?.('.mega-tabs__tab');
      if (tab) return this.onTabKeydown(event, tab);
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

    /* Tabs: the arrows along the tablist's orientation move between the tabs (wrapping round), as do Home and End.
       In the dropdown's vertical rail, right arrow steps into the tab's pane. Focus shows the pane (see focusin). */
    onTabKeydown(event, tab) {
      const list = tab.closest('[role="tablist"]');
      const tabs = [...list.querySelectorAll('[role="tab"]')];
      const vertical = list.getAttribute('aria-orientation') === 'vertical';
      const position = tabs.indexOf(tab);
      let target = null;
      if (event.key === (vertical ? 'ArrowDown' : 'ArrowRight')) target = tabs[(position + 1) % tabs.length];
      if (event.key === (vertical ? 'ArrowUp' : 'ArrowLeft')) target = tabs[(position - 1 + tabs.length) % tabs.length];
      if (event.key === 'Home') target = tabs[0];
      if (event.key === 'End') target = tabs[tabs.length - 1];
      if (vertical && event.key === 'ArrowRight') target = document.getElementById(tab.getAttribute('aria-controls'))?.querySelector('a');
      if (!target) return;
      event.preventDefault();
      target.focus();
      if (target.matches('[role="tab"]')) this.showPane(target);
    }

    /* Theme editor: selecting a block that sits in a dropdown (a menu tab, goal card or quiz card) opens the dropdown
       on its tab, so edits show live; deselecting it closes the dropdown again. */
    setUpEditor() {
      document.addEventListener('shopify:block:select', (event) => {
        const panel = this.isConnected && this.contains(event.target) && event.target.closest('[data-mega-panel]');
        if (!panel || !this.desktop.matches) return;
        this.activate(panel.closest('[data-menu-item]'));
        const pane = event.target.closest('[data-pane-id]');
        const tab = pane && panel.querySelector(`[data-pane="${pane.dataset.paneId}"]`);
        if (tab) this.showPane(tab);
      });
      document.addEventListener('shopify:block:deselect', (event) => {
        if (this.isConnected && this.contains(event.target) && event.target.closest('[data-mega-panel]')) this.deactivate();
      });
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
      this.menuDrawer.classList.remove('is-open', 'has-submenu', 'has-sheet');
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
      this.menuDrawer.classList.toggle('has-sheet', submenu.hasAttribute('data-sheet'));
      window.setTimeout(() => submenu.querySelector('[data-submenu-back]')?.focus({ preventScroll: true }), DRAWER_SPEED);
    }

    closeSubmenu() {
      const button = this.openSubmenuButton;
      if (!button) return;
      const submenu = document.getElementById(button.getAttribute('aria-controls'));
      button.setAttribute('aria-expanded', 'false');
      submenu.classList.remove('is-open');
      submenu.inert = true;
      this.menuDrawer.classList.remove('has-submenu', 'has-sheet');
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


  /* Country / currency and language picker in the announcement bar: a dropdown panel over a scrim.
     Choosing an option submits Shopify's localization form; tabs switch between the two lists. */
  class RegionDropdown extends HTMLElement {
    connectedCallback() {
      this.button = this.querySelector('[data-region-toggle]');
      this.panel = this.querySelector('.region-dropdown__panel');
      this.tabs = [...this.querySelectorAll('[data-region-tab]')];
      this.button.addEventListener('click', () => this.toggle(!this.hasAttribute('open')));
      this.querySelectorAll('[data-region-close]').forEach((el) => el.addEventListener('click', () => this.toggle(false)));
      this.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && this.hasAttribute('open')) {
          event.stopPropagation();
          this.toggle(false);
          this.button.focus();
        }
      });
      this.addEventListener('focusout', (event) => {
        if (this.hasAttribute('open') && event.relatedTarget && !this.contains(event.relatedTarget)) this.toggle(false);
      });
      this.tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => this.select(tab));
        tab.addEventListener('keydown', (event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          const next = this.tabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + this.tabs.length) % this.tabs.length];
          this.select(next);
          next.focus();
        });
      });
    }
    toggle(open) {
      this.toggleAttribute('open', open);
      this.button.setAttribute('aria-expanded', String(open));
      if (!open) return;
      const visibleList = [...this.panel.querySelectorAll('.region-dropdown__list')].find((list) => !list.hidden);
      const current = visibleList?.querySelector('[aria-current="true"]');
      if (current && visibleList) visibleList.scrollTop = current.offsetTop - visibleList.offsetTop - visibleList.clientHeight / 2 + current.offsetHeight / 2;
    }
    select(tab) {
      this.tabs.forEach((other) => {
        const selected = other === tab;
        other.setAttribute('aria-selected', String(selected));
        other.tabIndex = selected ? 0 : -1;
        const list = document.getElementById(other.getAttribute('aria-controls'));
        if (list) list.hidden = !selected;
      });
    }
  }
  customElements.define('region-dropdown', RegionDropdown);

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
      /* The price mirrors the page's own price, so variant changes and apps that rewrite it carry over. */
      const priceSource = document.querySelector(this.dataset.priceSource);
      const price = this.querySelector('[data-sticky-price]');
      if (priceSource && price) {
        new MutationObserver(() => { price.innerHTML = priceSource.innerHTML; }).observe(priceSource, { childList: true, subtree: true, characterData: true });
      }
      document.addEventListener('variant:change', (event) => {
        const { variant, buttonLabel } = event.detail;
        const button = this.querySelector('[data-sticky-add]');
        if (button) button.disabled = !variant.available;
        /* "Back Order - ETA 21 December 2026": the status stays on the button, the date goes under the name. */
        const [status, eta] = String(buttonLabel || '').split(' - ETA ');
        const label = this.querySelector('[data-sticky-label]');
        if (label) {
          label.textContent = status;
          window.rollButtonLabel?.(label);
        }
        const etaLine = this.querySelector('[data-sticky-eta]');
        if (etaLine) etaLine.textContent = eta ? `ETA ${eta}` : '';
        const title = this.querySelector('[data-sticky-variant]');
        if (title) title.textContent = variant.title === 'Default Title' ? '' : variant.title;
      });
    }
  }
  customElements.define('sticky-atc', StickyAtc);

  /* Slide rail: a scroll-snapping track ([data-rail-track]) with previous and next buttons and one dot per
     stop. Stops are worked out from the first slide's width, so they follow the layout at every size.
     data-drag also lets a mouse drag the track, as Swiper does. */
  class SlideRail extends HTMLElement {
    connectedCallback() {
      this.track = this.querySelector('[data-rail-track]');
      if (!this.track) return;
      this.prev = this.querySelector('[data-rail-prev]');
      this.next = this.querySelector('[data-rail-next]');
      this.dotsEl = this.querySelector('[data-rail-dots]');
      this.prev?.addEventListener('click', () => this.go((this.goal ?? this.index) - 1));
      this.next?.addEventListener('click', () => this.go((this.goal ?? this.index) + 1));
      let queued = false;
      this.track.addEventListener('scroll', () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => { queued = false; this.sync(); });
      }, { passive: true });
      /* goal is the stop a click is heading for, so quick clicks add up. Dropped on arrival or when the visitor takes over. */
      this.track.addEventListener('scrollend', () => { this.arrive(); this.sync(); });
      ['wheel', 'touchstart', 'pointerdown'].forEach((type) => this.track.addEventListener(type, () => this.arrive(), { passive: true }));
      if (this.hasAttribute('data-drag')) this.drag();
      new ResizeObserver(() => this.build()).observe(this.track);
      this.build();
      /* Centred rails start on the first slide in the middle, with the neighbours peeking. */
      if (this.hasAttribute('data-centred')) this.go(Number(this.dataset.start || 0), true);
    }
    get slides() { return [...this.track.children]; }
    stops() {
      const slides = this.slides;
      if (this.hasAttribute('data-centred')) return slides.map((slide) => slide.offsetLeft + slide.offsetWidth / 2 - this.track.clientWidth / 2);
      const max = this.track.scrollWidth - this.track.clientWidth;
      const out = [];
      for (const slide of slides) {
        const left = Math.min(slide.offsetLeft - slides[0].offsetLeft, max);
        if (!out.length || left - out[out.length - 1] > 2) out.push(left);
        if (left >= max) break;
      }
      return out;
    }
    arrive() {
      this.goal = null;
      if (!this.classList.contains('is-dragging')) this.track.style.scrollSnapType = '';
    }
    /* Mouse only: touch and trackpads already scroll the track. Past 6px it is a drag, not a click, and letting go
       slides to the next stop in that direction. */
    drag() {
      this.track.addEventListener('dragstart', (event) => event.preventDefault());
      this.track.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'mouse' || event.button !== 0 || this.positions.length < 2) return;
        const startX = event.clientX;
        const startLeft = this.track.scrollLeft;
        const startIndex = this.index;
        let moved = 0;
        const move = (e) => {
          moved = e.clientX - startX;
          if (!this.classList.contains('is-dragging')) {
            if (Math.abs(moved) < 6) return;
            this.classList.add('is-dragging');
            this.track.style.scrollSnapType = 'none';
          }
          this.track.scrollLeft = startLeft - moved;
        };
        const end = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', end);
          window.removeEventListener('pointercancel', end);
          if (!this.classList.contains('is-dragging')) return;
          /* The click that follows a drag must not open the product. */
          const stopClick = (e) => { e.preventDefault(); e.stopPropagation(); };
          window.addEventListener('click', stopClick, { capture: true, once: true });
          setTimeout(() => window.removeEventListener('click', stopClick, { capture: true }), 0);
          this.classList.remove('is-dragging');
          this.sync();
          this.go(this.index === startIndex && Math.abs(moved) > 40 ? startIndex - Math.sign(moved) : this.index);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', end);
        window.addEventListener('pointercancel', end);
      });
    }
    build() {
      /* In a hidden tab there is nothing to measure: keep the last stops, and build again when it shows. */
      if (!this.track.clientWidth) {
        this.positions ??= [];
        return;
      }
      this.positions = this.stops();
      this.arrive();
      if (this.dotsEl) {
        this.dotsEl.replaceChildren(...this.positions.map((_, i) => {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'slide-rail__dot';
          dot.setAttribute('aria-label', `${i + 1} / ${this.positions.length}`);
          dot.addEventListener('click', () => this.go(i));
          return dot;
        }));
      }
      const controls = this.querySelector('.slide-rail__controls');
      if (controls) controls.hidden = this.positions.length < 2;
      this.sync();
    }
    go(i, instant) {
      const n = this.positions.length;
      if (!n) return;
      const index = this.hasAttribute('data-loop') ? (i + n) % n : Math.max(0, Math.min(n - 1, i));
      this.goal = index;
      this.track.scrollTo({ left: this.positions[index], behavior: instant || reducedMotion.matches ? 'auto' : 'smooth' });
      this.sync();
    }
    sync() {
      const left = this.track.scrollLeft;
      let best = 0;
      (this.positions || []).forEach((pos, i) => { if (Math.abs(pos - left) < Math.abs(this.positions[best] - left)) best = i; });
      if (this.goal != null) {
        if (Math.abs(this.positions[this.goal] - left) < 2) this.arrive();
        else best = this.goal;
      }
      this.index = best;
      this.dotsEl?.querySelectorAll('button').forEach((dot, i) => {
        if (i === best) dot.setAttribute('aria-current', 'true'); else dot.removeAttribute('aria-current');
      });
      if (!this.hasAttribute('data-loop')) {
        const atStart = best === 0;
        const atEnd = best >= (this.positions?.length || 1) - 1;
        /* Switching off the arrow in use would drop its focus, so the focus moves to the other arrow first. */
        const active = document.activeElement;
        if (atEnd && !atStart && this.prev && active === this.next) {
          this.prev.disabled = false;
          this.prev.focus({ preventScroll: true });
        } else if (atStart && !atEnd && this.next && active === this.prev) {
          this.next.disabled = false;
          this.next.focus({ preventScroll: true });
        }
        if (this.prev) this.prev.disabled = atStart;
        if (this.next) this.next.disabled = atEnd;
      }
      this.slides.forEach((slide, i) => slide.classList.toggle('is-active', this.hasAttribute('data-centred') && i === best));
    }
  }
  customElements.define('slide-rail', SlideRail);

  /* Product card image slider, after Highseller's cards: a looping row of the product's photos moved by two
     arrows, or by swiping on touch screens. The first and last slides are cloned onto the far ends so the row can keep
     going in one direction; once it lands on a clone it jumps back to the real slide without animating. */
  class CardSlider extends HTMLElement {
    connectedCallback() {
      if (this.track) return;
      this.track = this.querySelector('[data-card-track]');
      const slides = this.track ? [...this.track.children] : [];
      if (slides.length < 2) return;
      this.count = slides.length;
      const head = slides[slides.length - 1].cloneNode(true);
      const tail = slides[0].cloneNode(true);
      [head, tail].forEach((clone) => clone.setAttribute('aria-hidden', 'true'));
      this.track.prepend(head);
      this.track.append(tail);
      this.index = 1;
      this.addDots();
      this.place(false);
      this.enableSwipe();
      this.querySelector('[data-card-prev]')?.addEventListener('click', (event) => this.go(-1, event.currentTarget));
      this.querySelector('[data-card-next]')?.addEventListener('click', (event) => this.go(1, event.currentTarget));
      this.track.addEventListener('transitionend', (event) => {
        if (event.target !== this.track) return;
        this.settle();
      });
      const warm = () => this.loadAround();
      this.closest('.card-product')?.addEventListener('pointerenter', warm);
      this.addEventListener('focusin', warm);
      /* In the quick view drawer the gallery is in view as soon as it opens. */
      if (this.closest('.quick-view')) warm();
    }
    place(animate) {
      this.track.classList.toggle('is-sliding', animate && !reducedMotion.matches);
      this.track.style.transform = `translateX(${-100 * this.index}%)`;
      [...this.track.children].forEach((slide, i) => slide.classList.toggle('is-current', i === this.index));
      if (this.dots) {
        const current = (this.index - 1 + this.count) % this.count;
        [...this.dots.children].forEach((dot, i) => dot.classList.toggle('is-current', i === current));
      }
    }
    /* Cards in a grid show dots on touch screens, so people know they can swipe. In a rail the swipe moves the rail. */
    get swipes() {
      return !this.closest('.rail');
    }
    addDots() {
      if (!this.swipes || this.closest('.quick-view')) return;
      this.dots = document.createElement('span');
      this.dots.className = 'card-product__dots';
      this.dots.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < this.count; i += 1) this.dots.append(document.createElement('span'));
      this.append(this.dots);
    }
    /* Sideways swipes move the photos; CSS touch-action leaves up and down to the page. */
    enableSwipe() {
      if (!this.swipes) return;
      this.dataset.swipe = '';
      let start = null;
      let moved = 0;
      let swiping = false;
      const finish = (cancelled) => {
        if (!start) return;
        start = null;
        if (!swiping) return;
        swiping = false;
        this.track.classList.remove('is-dragging');
        if (!cancelled && Math.abs(moved) > Math.min(40, this.offsetWidth / 5)) this.go(moved < 0 ? 1 : -1);
        else this.place(true);
        /* A swipe that ends on the card's link should not open the product. */
        const block = (event) => { event.preventDefault(); event.stopPropagation(); };
        this.addEventListener('click', block, { capture: true, once: true });
        setTimeout(() => this.removeEventListener('click', block, { capture: true }), 300);
      };
      this.addEventListener('touchstart', (event) => {
        if (event.touches.length > 1) { finish(true); return; }
        start = { x: event.touches[0].clientX, y: event.touches[0].clientY };
        moved = 0;
        this.loadAround();
      }, { passive: true });
      this.addEventListener('touchmove', (event) => {
        if (!start) return;
        const x = event.touches[0].clientX - start.x;
        const y = event.touches[0].clientY - start.y;
        if (!swiping) {
          if (Math.abs(x) < 8 && Math.abs(y) < 8) return;
          if (Math.abs(y) > Math.abs(x)) { start = null; return; }
          if (this.index === 0 || this.index === this.count + 1) this.settle();
          swiping = true;
          this.track.classList.remove('is-sliding');
          this.track.classList.add('is-dragging');
        }
        moved = x;
        this.track.style.transform = `translateX(calc(${-100 * this.index}% + ${x}px))`;
      }, { passive: true });
      this.addEventListener('touchend', () => finish(false));
      this.addEventListener('touchcancel', () => finish(true));
    }
    settle() {
      this.track.classList.remove('is-sliding');
      if (this.index === 0 || this.index === this.count + 1) {
        this.index = this.index === 0 ? this.count : 1;
        this.place(false);
      }
      this.loadAround();
    }
    go(step, button) {
      /* A click while the row is still on a clone (mid-animation) first snaps to the real slide. */
      if (this.index === 0 || this.index === this.count + 1) {
        this.settle();
        this.track.getBoundingClientRect();
      }
      this.index += step;
      this.place(true);
      if (reducedMotion.matches) this.settle();
      this.loadAround();
      if (button) {
        button.classList.remove('is-nudging');
        void button.offsetWidth;
        button.classList.add('is-nudging');
        button.addEventListener('animationend', () => button.classList.remove('is-nudging'), { once: true });
      }
    }
    /* Photos past the first are lazy and off to the side, so the browser would not fetch them until they slide
       in; start the neighbours loading as soon as the card is hovered and after every move. */
    loadAround() {
      const slides = this.track.children;
      [this.index - 1, this.index, this.index + 1].forEach((i) => slides[i]?.querySelector('img[loading="lazy"]')?.setAttribute('loading', 'eager'));
    }
  }
  customElements.define('card-slider', CardSlider);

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

  /* Search as you type, in the header sheet and on the results page. After the live theme: waits 300ms after the last
     key, asks Shopify for suggestions, products, pages, collections and articles, and keeps each answer for the visit.
     Arrow keys move through the results; Enter, the magnifier and See all results open the results page. */
  class PredictiveSearch extends HTMLElement {
    connectedCallback() {
      if (this.input) return;
      this.input = this.querySelector('input[type="search"]');
      this.panel = this.querySelector('[data-panel]');
      this.status = this.querySelector('[data-status]');
      this.clearButton = this.querySelector('[data-clear]');
      this.voiceButton = this.querySelector('[data-voice-button]');
      this.dialog = this.closest('dialog');
      this.cache = new Map();

      this.input.addEventListener('input', () => this.changed());
      this.querySelector('form').addEventListener('submit', (event) => {
        if (this.input.value.trim()) return;
        event.preventDefault();
        this.input.focus();
      });
      this.clearButton.addEventListener('click', () => {
        this.input.value = '';
        this.changed();
        this.input.focus();
      });
      this.addEventListener('keydown', (event) => this.move(event));
      /* A finger on the results puts the phone's keyboard away, so there is room to look through them. */
      this.panel.addEventListener('touchmove', () => this.input.blur(), { passive: true });
      this.setUpVoice();
      if (this.dialog) this.setUpSheet();
      else this.setUpPopover();
      this.syncButtons();
    }

    setUpSheet() {
      onDismiss(this.dialog, () => slideShut(this.dialog));
      this.dialog.addEventListener('close', () => {
        this.stopPrompts();
        this.recognition?.abort();
        this.opener?.focus({ preventScroll: true });
      });
      document.addEventListener('click', (event) => {
        const opener = event.target.closest(`[data-open-dialog="${this.dialog.id}"]`);
        if (!opener) return;
        this.opener = opener;
        this.fit();
        this.input.focus();
        this.input.select();
        this.startPrompts();
      });
      window.visualViewport?.addEventListener('resize', () => this.fit());
    }
    fit() {
      if (window.visualViewport && this.dialog.open) this.dialog.style.setProperty('--search-vh', `${Math.round(window.visualViewport.height)}px`);
    }
    setUpPopover() {
      document.addEventListener('click', (event) => { if (!this.contains(event.target)) this.hide(); });
      this.addEventListener('focusout', (event) => { if (event.relatedTarget && !this.contains(event.relatedTarget)) this.hide(); });
    }

    syncButtons() {
      const empty = this.input.value === '';
      this.clearButton.hidden = empty;
      this.voiceButton.hidden = !this.recognition || !empty;
    }
    changed() {
      this.syncButtons();
      clearTimeout(this.timer);
      const query = this.input.value.trim();
      if (!query) return this.hide();
      if (this.hasAttribute('data-predictive')) this.timer = setTimeout(() => this.search(query), 300);
    }
    hide() {
      clearTimeout(this.timer);
      this.latest = null;
      this.removeAttribute('aria-busy');
      this.panel.hidden = true;
      this.panel.replaceChildren();
      this.status.textContent = '';
    }
    async search(query) {
      const limit = window.matchMedia('(min-width: 768px)').matches ? this.dataset.limitDesktop : this.dataset.limitMobile;
      const key = `${query.toLowerCase()}|${limit}`;
      /* Answers can come back out of order: each is kept, but only the one for the latest search is shown. */
      this.latest = key;
      if (this.cache.has(key)) {
        this.removeAttribute('aria-busy');
        return this.show(this.cache.get(key));
      }
      this.setAttribute('aria-busy', 'true');
      if (this.panel.hidden) {
        this.panel.replaceChildren(this.querySelector('[data-skeleton]').content.cloneNode(true));
        this.panel.hidden = false;
      }
      const params = new URLSearchParams({
        q: query,
        'resources[type]': 'query,product,page,collection,article',
        'resources[options][fields]': 'author,body,product_type,tag,title,variants.barcode,variants.sku,variants.title,vendor',
        'resources[limit]': limit,
        section_id: 'predictive-search',
      });
      try {
        const response = await fetch(`${routes.predictiveSearch}?${params}`);
        if (!response.ok) throw new Error(response.statusText);
        const results = new DOMParser().parseFromString(await response.text(), 'text/html').querySelector('.search-results');
        if (!results) throw new Error('No results markup');
        this.cache.set(key, results.outerHTML);
        if (this.latest !== key) return;
        this.removeAttribute('aria-busy');
        this.show(results.outerHTML);
      } catch (error) {
        /* Enter still opens the results page if the suggestions can't load. */
        if (this.latest === key) this.hide();
      }
    }
    show(html) {
      const fresh = this.panel.hidden || Boolean(this.panel.querySelector('.search-results--loading'));
      this.panel.classList.toggle('is-fresh', fresh);
      this.panel.innerHTML = html;
      this.panel.hidden = false;
      this.status.textContent = this.panel.querySelector('[data-status-text]')?.textContent.trim() || '';
    }
    move(event) {
      if (event.key === 'Escape' && !this.dialog && !this.panel.hidden) {
        event.preventDefault();
        this.input.focus();
        return this.hide();
      }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const stops = [this.input, ...this.panel.querySelectorAll('[data-result]')];
      const index = stops.indexOf(document.activeElement);
      if (index < 0 || stops.length < 2) return;
      event.preventDefault();
      stops[(index + (event.key === 'ArrowDown' ? 1 : -1) + stops.length) % stops.length].focus();
    }

    /* Voice search, in the browser the live theme offers it in: Chrome, not Edge. */
    setUpVoice() {
      const agent = navigator.userAgent.toLowerCase();
      if (!this.hasAttribute('data-voice') || !('webkitSpeechRecognition' in window) || !window.chrome || !agent.includes('chrome') || agent.includes('edg/')) return;
      this.recognition = new window.webkitSpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      const listening = (on) => {
        this.listening = on;
        this.voiceButton.setAttribute('aria-pressed', String(on));
        if (!on) this.syncButtons();
      };
      this.recognition.addEventListener('start', () => listening(true));
      this.recognition.addEventListener('end', () => listening(false));
      this.recognition.addEventListener('result', (event) => {
        this.input.value = event.results[0][0].transcript;
        this.changed();
        /* Keep the button in place, pulsing, until the shopper stops talking. */
        this.voiceButton.hidden = !this.listening;
      });
      this.voiceButton.addEventListener('click', () => {
        if (this.listening) this.recognition.stop();
        else this.recognition.start();
      });
    }

    /* Prompts type themselves into the empty field on desktop while the sheet is open. */
    async startPrompts() {
      this.stopPrompts();
      const prompts = JSON.parse(this.dataset.prompts || '[]').map((text) => text.trim()).filter(Boolean);
      if (!prompts.length || reducedMotion.matches || !window.matchMedia('(min-width: 768px)').matches) return;
      const run = (this.prompting = {});
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      this.restingPlaceholder ??= this.input.placeholder;
      this.input.setAttribute('aria-label', this.querySelector('label').textContent);
      this.input.placeholder = prompts[0];
      for (let i = 1; prompts.length > 1; i++) {
        const next = prompts[i % prompts.length];
        await wait(1800);
        while (run === this.prompting && !next.startsWith(this.input.placeholder)) {
          this.input.placeholder = this.input.placeholder.slice(0, -1);
          await wait(40);
        }
        await wait(250);
        while (run === this.prompting && this.input.placeholder.length < next.length) {
          this.input.placeholder = next.slice(0, this.input.placeholder.length + 1);
          await wait(70);
        }
        if (run !== this.prompting) return;
      }
    }
    stopPrompts() {
      this.prompting = null;
      if (this.restingPlaceholder) this.input.placeholder = this.restingPlaceholder;
    }
  }
  customElements.define('predictive-search', PredictiveSearch);

  /* Collection and search results filters and sorting without a full page load. The grid, chips and count are swapped for the new
     page's; the filter drawer stays open, and only its badges, Reset links and box states are brought up to date,
     so focus and the open group are kept. */
  class FacetsForm extends HTMLElement {
    connectedCallback() {
      this.form = this.querySelector('form');
      this.form.addEventListener('change', (event) => {
        /* Price boxes wait for the shopper to leave the field. */
        if (event.target.type === 'number') return this.debounce();
        this.submit();
      });
      this.form.addEventListener('input', (event) => { if (event.target.type === 'number') this.debounce(); });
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
    debounce() {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.submit(), 600);
    }
    submit() {
      clearTimeout(this.timer);
      const params = new URLSearchParams(new FormData(this.form));
      [...params.entries()].forEach(([key, value]) => { if (value === '') params.delete(key); });
      this.load(`${window.location.pathname}?${params}`);
    }
    async load(url, push = true) {
      const container = document.querySelector('[data-collection-results]');
      container?.setAttribute('aria-busy', 'true');
      const request = (this.request = fetch(url).then((response) => response.text()));
      const html = await request;
      if (request !== this.request) return;
      const doc = new DOMParser().parseFromString(html, 'text/html');
      ['[data-collection-results]', '[data-active-facets]', '[data-facet-count]'].forEach((selector) => {
        const current = document.querySelector(selector);
        const next = doc.querySelector(selector);
        if (current && next) current.innerHTML = next.innerHTML;
      });
      doc.querySelectorAll('[data-facet-sync]').forEach((next) => {
        const current = document.querySelector(`[data-facet-sync="${CSS.escape(next.dataset.facetSync)}"]`);
        if (current) current.innerHTML = next.innerHTML;
      });
      this.form.querySelectorAll('input[id]').forEach((input) => {
        const next = doc.getElementById(input.id);
        if (!next) return;
        input.disabled = next.disabled;
        if (input.type === 'checkbox') input.checked = next.checked;
        else if (input !== document.activeElement) input.value = next.value;
      });
      this.querySelector('sort-dropdown')?.sync();
      container?.removeAttribute('aria-busy');
      if (push) window.history.pushState({}, '', url);
      announce(document.querySelector('[data-facet-count]')?.textContent.trim() || '');
    }
  }
  customElements.define('facets-form', FacetsForm);

  /* Sort menu: an outline pill that opens a listbox. Choosing an option sets the form's hidden sort_by and the
     facets form reloads the grid. Arrow keys move through the options, Enter or Space picks, Escape closes. */
  class SortDropdown extends HTMLElement {
    connectedCallback() {
      this.input = this.querySelector('input[name="sort_by"]');
      this.button = this.querySelector('[data-sort-toggle]');
      this.label = this.querySelector('[data-sort-label]');
      this.list = this.querySelector('[role="listbox"]');
      this.options = [...this.list.querySelectorAll('[role="option"]')];
      this.button.addEventListener('click', () => this.toggle(!this.hasAttribute('open')));
      this.button.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
        event.preventDefault();
        this.toggle(true);
      });
      this.options.forEach((option) => option.addEventListener('click', () => this.choose(option)));
      this.list.addEventListener('keydown', (event) => {
        const index = this.options.indexOf(document.activeElement);
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          const step = event.key === 'ArrowDown' ? 1 : -1;
          this.options[Math.max(0, Math.min(this.options.length - 1, index + step))].focus();
        } else if (event.key === 'Home' || event.key === 'End') {
          event.preventDefault();
          this.options[event.key === 'Home' ? 0 : this.options.length - 1].focus();
        } else if ((event.key === 'Enter' || event.key === ' ') && index > -1) {
          event.preventDefault();
          this.choose(this.options[index]);
        } else if (event.key === 'Tab') {
          this.toggle(false);
        }
      });
      this.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !this.hasAttribute('open')) return;
        event.stopPropagation();
        this.toggle(false);
        this.button.focus();
      });
      document.addEventListener('click', (event) => { if (this.hasAttribute('open') && !this.contains(event.target)) this.toggle(false); });
    }
    toggle(open) {
      this.toggleAttribute('open', open);
      this.button.setAttribute('aria-expanded', String(open));
      if (open) (this.options.find((option) => option.getAttribute('aria-selected') === 'true') || this.options[0])?.focus();
    }
    choose(option) {
      const changed = this.input.value !== option.dataset.value;
      this.input.value = option.dataset.value;
      this.sync();
      this.toggle(false);
      this.button.focus();
      if (changed) this.input.form?.dispatchEvent(new Event('change', { bubbles: true }));
    }
    sync() {
      let name = '';
      this.options.forEach((option) => {
        const selected = option.dataset.value === this.input.value;
        option.setAttribute('aria-selected', String(selected));
        if (selected) name = option.textContent.trim();
      });
      if (!name || this.label.dataset.name === name) return;
      this.label.dataset.name = name;
      this.label.textContent = name;
      this.button.setAttribute('aria-label', `${this.button.getAttribute('aria-label').split(':')[0]}: ${name}`);
      window.rollButtonLabel?.(this.label);
    }
  }
  customElements.define('sort-dropdown', SortDropdown);

  /* Video dialog: opens the story from the start, with sound. The player loads only when opened. */
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-video-id], [data-video-src]');
    if (!trigger) return;
    const dialog = document.querySelector('[data-video-dialog]');
    if (!dialog) return;
    const frame = dialog.querySelector('[data-video-frame]');
    let player;
    if (trigger.dataset.videoSrc) {
      player = document.createElement('video');
      player.src = trigger.dataset.videoSrc;
      player.controls = true;
      player.autoplay = true;
      player.playsInline = true;
      player.setAttribute('aria-label', trigger.dataset.videoTitle || '');
    } else {
      player = document.createElement('iframe');
      player.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(trigger.dataset.videoId)}?autoplay=1&rel=0&playsinline=1`;
      player.title = trigger.dataset.videoTitle || '';
      player.allow = 'autoplay; encrypted-media; picture-in-picture';
      player.allowFullscreen = true;
    }
    frame.replaceChildren(player);
    dialog.showModal();
    dialog.addEventListener('close', () => { frame.replaceChildren(); trigger.focus(); }, { once: true });
  });

  /* Video previews: each story tile plays muted and on a loop once it is near the screen, and pauses when it
     leaves. YouTube previews load their player only then. Nothing plays with reduced motion or data saver. */
  const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
  const previews = document.querySelectorAll('[data-video-preview], [data-video-preview-file]');
  if (!quiet && previews.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (target.tagName === 'VIDEO') {
          if (isIntersecting) {
            target.play().then(() => target.classList.add('is-playing')).catch(() => {});
          } else {
            target.pause();
          }
          return;
        }
        if (!isIntersecting || target.firstChild) return;
        const id = encodeURIComponent(target.dataset.videoPreview);
        const iframe = document.createElement('iframe');
        iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&disablekb=1&fs=0&rel=0&playsinline=1&iv_load_policy=3`;
        iframe.title = '';
        iframe.tabIndex = -1;
        iframe.allow = 'autoplay; encrypted-media';
        iframe.addEventListener('load', () => setTimeout(() => target.classList.add('is-playing'), 600), { once: true });
        target.append(iframe);
      });
    }, { rootMargin: '200px 0px' });
    previews.forEach((preview) => observer.observe(preview));
  }
})();

/* Button label roll: on hover each letter of a .button's label (and a product card's name, a footer menu link, and the quick view's details link) rolls up and a copy rolls in from below, one
   letter after another. The label is split into letters here; a hidden plain copy keeps it readable to screen
   readers. Labels with anything but text in them are left alone. */
(() => {
  const split = (label) => {
    const text = label.textContent.trim();
    if (!text) return;
    const plain = document.createElement('span');
    plain.className = 'visually-hidden';
    plain.textContent = text;
    const roll = document.createElement('span');
    roll.className = 'roll';
    roll.setAttribute('aria-hidden', 'true');
    let i = 0;
    text.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) { roll.append(' '); return; }
      const word = document.createElement('span');
      word.className = 'roll__word';
      for (const char of part) {
        const cell = document.createElement('span');
        cell.className = 'roll__char';
        const glyph = document.createElement('span');
        glyph.className = 'roll__glyph';
        glyph.style.setProperty('--i', i++);
        glyph.textContent = char;
        cell.append(glyph);
        word.append(cell);
      }
      roll.append(word);
    });
    label.replaceChildren(plain, roll);
    label.dataset.roll = '';
  };
  const textOnly = (el) => [...el.childNodes].every((n) => n.nodeType === Node.TEXT_NODE);
  const setUp = (button) => {
    if (button.classList.contains('skip-link') || button.querySelector('[data-roll]')) return;
    const loose = [...button.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
    if (loose.length) {
      const label = document.createElement('span');
      loose[0].before(label);
      label.append(...loose);
      split(label);
      return;
    }
    const label = [...button.children].find((el) => el.tagName === 'SPAN' && !el.classList.contains('button__chip') && !el.classList.contains('visually-hidden') && textOnly(el) && el.textContent.trim());
    if (label) split(label);
  };
  const ROLLS = '.button, .card-product__link, .footer__column--menu li > a, .quick-view__details';
  const scan = (root) => {
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    if (root.matches(ROLLS)) setUp(root);
    root.querySelectorAll(ROLLS).forEach(setUp);
  };
  window.rollButtonLabel = (label) => { delete label.dataset.roll; split(label); };
  const start = () => {
    scan(document.body);
    new MutationObserver((records) => records.forEach((r) => r.addedNodes.forEach(scan))).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
