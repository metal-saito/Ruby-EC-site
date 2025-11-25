import { Controller } from "@hotwired/stimulus";

type NoticeKind = "info" | "success" | "error";

type CartItem = {
  productId: number;
  name: string;
  priceCents: number;
  quantity: number;
  stock: number;
  thumbnailUrl: string;
};

type DatasetProduct = {
  id: number;
  stock: number;
  priceCents: number;
  name: string;
  thumbnailUrl: string;
};

type CustomerInfo = {
  name: string;
  email: string;
  notes?: string;
};

type OrderRequestPayload = {
  order: {
    customer: CustomerInfo;
    items: Array<{ product_id: number; quantity: number }>;
  };
};

type OrderResponseBody = {
  order_number?: string;
  formatted_total?: string;
  total_cents?: number;
  errors?: string[];
};

export default class extends Controller<HTMLDivElement> {
  static targets = [
    "panel",
    "list",
    "empty",
    "count",
    "total",
    "checkoutButton",
    "dialog",
    "form",
    "submitButton",
    "notifications"
  ];

  static values = {
    submitUrl: String
  };

  declare readonly panelTarget: HTMLElement;
  declare readonly listTarget: HTMLElement;
  declare readonly emptyTarget: HTMLElement;
  declare readonly countTargets: HTMLElement[];
  declare readonly totalTargets: HTMLElement[];
  declare readonly checkoutButtonTarget: HTMLButtonElement;
  declare readonly dialogTarget: HTMLDialogElement;
  declare readonly formTarget: HTMLFormElement;
  declare readonly submitButtonTarget: HTMLButtonElement;
  declare readonly notificationsTarget: HTMLElement;
  declare readonly hasPanelTarget: boolean;
  declare readonly hasDialogTarget: boolean;
  declare readonly hasNotificationsTarget: boolean;
  declare readonly hasCheckoutButtonTarget: boolean;
  declare readonly hasSubmitButtonTarget: boolean;
  declare readonly hasSubmitUrlValue: boolean;
  declare readonly submitUrlValue: string;

  private readonly currencyFormatter = new Intl.NumberFormat("ja-JP", {
    style: "currency",
    currency: "JPY"
  });

  private readonly loadingLabel = "送信しています...";
  private submitButtonDefaultLabel = "注文を確定する";

  private items: Map<number, CartItem> = new Map();
  private noticeTimeoutId?: number;

  private get cartItemsList(): CartItem[] {
    return Array.from(this.items.values());
  }

  private readonly handleLineItemClick = (event: Event): void => {
    const target = event.target as HTMLElement | null;
    if (!target) {
      return;
    }

    const button = target.closest<HTMLButtonElement>("button[data-action-type]");
    if (!button) {
      return;
    }

    const productId = Number.parseInt(button.dataset.productId ?? "", 10);
    if (Number.isNaN(productId)) {
      return;
    }

    const actionType = button.dataset.actionType;

    switch (actionType) {
      case "increment":
        this.incrementItem(productId);
        break;
      case "decrement":
        this.decrementItem(productId);
        break;
      case "remove":
        this.removeItem(productId);
        break;
      default:
        break;
    }
  };

  private readonly handleDocumentClick = (event: MouseEvent): void => {
    if (!this.hasPanelTarget) {
      return;
    }

    const target = event.target as HTMLElement | null;
    if (!target) {
      return;
    }

    if (this.panelTarget.contains(target)) {
      return;
    }

    const toggleButton = target.closest<HTMLElement>("[data-action~='cart#togglePanel']");
    if (toggleButton) {
      return;
    }

    this.hidePanel();
  };

  connect(): void {
    this.render();
    this.listTarget.addEventListener("click", this.handleLineItemClick);

    if (this.hasSubmitButtonTarget) {
      const label = this.submitButtonTarget.textContent?.trim();
      if (label) {
        this.submitButtonDefaultLabel = label;
      }
    }
  }

  disconnect(): void {
    this.listTarget.removeEventListener("click", this.handleLineItemClick);
    document.removeEventListener("click", this.handleDocumentClick);
  }

  // 商品カードから呼び出され、カートに商品を追加します。
  addItem(event: Event): void {
    const trigger = event.currentTarget as HTMLElement | null;
    if (!trigger) {
      return;
    }

    const product = this.extractProductData(trigger);
    if (!product) {
      return;
    }

    const existing = this.items.get(product.id);
    const nextQuantity = (existing?.quantity ?? 0) + 1;

    if (nextQuantity > product.stock) {
      this.showNotice("info", `${product.name} は在庫が残りわずかです。これ以上カートに追加できません。`);
      return;
    }

    this.items.set(product.id, {
      productId: product.id,
      name: product.name,
      priceCents: product.priceCents,
      quantity: nextQuantity,
      stock: product.stock,
      thumbnailUrl: product.thumbnailUrl
    });

    this.render();
    this.showNotice("success", `${product.name} をカートに追加しました。`);
  }

  // カートパネルの開閉をトグルします。
  togglePanel(event?: Event): void {
    event?.preventDefault();

    if (!this.hasPanelTarget) {
      return;
    }

    if (this.panelTarget.dataset.state === "open") {
      this.hidePanel();
    } else {
      this.showPanel();
    }
  }

  // 外部の閉じるボタンから呼び出します。
  closePanel(event?: Event): void {
    event?.preventDefault();
    this.hidePanel();
  }

  // チェックアウトダイアログを開きます。
  openCheckout(event?: Event): void {
    event?.preventDefault();

    if (!this.hasDialogTarget) {
      return;
    }

    if (this.items.size === 0) {
      this.showNotice("info", "カートに商品がありません。");
      return;
    }

    this.hidePanel();
    if (typeof this.dialogTarget.showModal === "function") {
      this.dialogTarget.showModal();
    } else {
      this.dialogTarget.setAttribute("open", "true");
    }
  }

  // ダイアログのキャンセル処理。
  closeCheckout(event?: Event): void {
    event?.preventDefault();

    if (!this.hasDialogTarget) {
      return;
    }

    if (typeof this.dialogTarget.close === "function") {
      this.dialogTarget.close();
    } else {
      this.dialogTarget.removeAttribute("open");
    }
  }

  // 注文を API に送信します。
  async submitOrder(event: Event): Promise<void> {
    event.preventDefault();

    if (this.items.size === 0) {
      this.showNotice("info", "カートに商品がありません。");
      return;
    }

    const formData = new FormData(this.formTarget);
    const customer = this.prepareCustomerInfo(formData);

    if (!customer) {
      this.showNotice("error", "お名前とメールアドレスを入力してください。");
      return;
    }

    if (!this.hasSubmitUrlValue) {
      this.showNotice("error", "注文送信先の URL が設定されていません。");
      return;
    }

    const orderPayload = this.buildOrderPayload(customer);
    const csrfToken = this.fetchCsrfToken();

    try {
      this.setLoading(true);
      const response = await this.postOrder(orderPayload, csrfToken);
      const body: OrderResponseBody = await response.json();
      this.handleOrderResponse(response, body);
    } catch (error) {
      console.error(error);
      this.showNotice("error", "ネットワークエラーが発生しました。時間をおいて再度お試しください。");
    } finally {
      this.setLoading(false);
    }
  }

  // ===== プライベートメソッド =====

  private incrementItem(productId: number): void {
    const item = this.items.get(productId);
    if (!item) {
      return;
    }

    if (item.quantity >= item.stock) {
      this.showNotice("info", `${item.name} はこれ以上追加できません。`);
      return;
    }

    this.items.set(productId, {
      ...item,
      quantity: item.quantity + 1
    });
    this.render();
  }

  private decrementItem(productId: number): void {
    const item = this.items.get(productId);
    if (!item) {
      return;
    }

    if (item.quantity <= 1) {
      this.items.delete(productId);
    } else {
      this.items.set(productId, {
        ...item,
        quantity: item.quantity - 1
      });
    }

    this.render();
  }

  private removeItem(productId: number): void {
    const item = this.items.get(productId);
    if (!item) {
      return;
    }

    this.items.delete(productId);
    this.render();
    this.showNotice("info", `${item.name} をカートから削除しました。`);
  }

  private totalQuantity(): number {
    return this.cartItemsList.reduce((sum, item) => sum + item.quantity, 0);
  }

  private totalCents(): number {
    return this.cartItemsList.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  }

  private render(): void {
    const items = this.cartItemsList;
    const totalQuantity = this.totalQuantity();
    const totalCents = this.totalCents();

    this.updateCounts(totalQuantity);
    this.updateTotals(totalCents);

    if (items.length === 0) {
      this.listTarget.innerHTML = "";
      this.emptyTarget.classList.remove("hidden");
      this.toggleCheckoutState(false);
      return;
    }

    this.emptyTarget.classList.add("hidden");
    this.updateLineItems(items);
    this.toggleCheckoutState(true);
  }

  private buildLineItemTemplate(item: CartItem): string {
    const unit = this.currencyFormatter.format(item.priceCents / 100);
    const subtotal = this.currencyFormatter.format((item.priceCents * item.quantity) / 100);
    const remaining = item.stock - item.quantity;

    return `
      <article class="grid grid-cols-[auto,1fr] gap-4 rounded-2xl bg-white/4 p-4 ring-1 ring-white/10">
        <img src="${this.escapeHtml(item.thumbnailUrl)}" alt="${this.escapeHtml(item.name)}" class="h-16 w-16 rounded-xl object-cover" loading="lazy" />
        <div class="flex flex-col gap-2 text-sm text-slate-200">
          <div class="flex items-start justify-between gap-4">
            <div>
              <p class="font-semibold leading-tight text-white">${this.escapeHtml(item.name)}</p>
              <p class="text-xs text-slate-400">単価 ${unit}</p>
            </div>
            <button type="button" class="rounded-full bg-white/5 px-2 py-1 text-xs font-medium text-slate-300 transition hover:bg-white/10" data-action-type="remove" data-product-id="${item.productId}">
              削除
            </button>
          </div>
          <div class="flex items-center justify-between">
            <div class="inline-flex items-center gap-2 rounded-full bg-white/5 px-2 py-1 text-xs text-slate-200">
              <button type="button" class="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-base leading-none transition hover:bg-white/20" data-action-type="decrement" data-product-id="${item.productId}">−</button>
              <span class="min-w-[2.5rem] text-center text-sm font-semibold">${item.quantity}</span>
              <button type="button" class="grid h-8 w-8 place-items-center rounded-full bg-indigo-500 text-base leading-none text-white transition hover:bg-indigo-400" data-action-type="increment" data-product-id="${item.productId}">＋</button>
            </div>
            <div class="text-right">
              <p class="text-xs text-slate-400">残り ${Math.max(remaining, 0)} 点</p>
              <p class="text-sm font-semibold text-indigo-200">${subtotal}</p>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  private showPanel(): void {
    if (!this.hasPanelTarget) {
      return;
    }

    this.panelTarget.dataset.state = "open";
    this.panelTarget.classList.remove("translate-x-full", "opacity-0", "pointer-events-none");
    this.panelTarget.classList.add("translate-x-0", "opacity-100");

    document.addEventListener("click", this.handleDocumentClick);
  }

  private hidePanel(): void {
    if (!this.hasPanelTarget) {
      return;
    }

    this.panelTarget.dataset.state = "closed";
    this.panelTarget.classList.add("translate-x-full", "opacity-0", "pointer-events-none");
    this.panelTarget.classList.remove("translate-x-0", "opacity-100");

    document.removeEventListener("click", this.handleDocumentClick);
  }

  private setLoading(loading: boolean): void {
    if (!this.hasSubmitButtonTarget) {
      return;
    }

    this.submitButtonTarget.disabled = loading;
    this.submitButtonTarget.classList.toggle("animate-pulse", loading);
    this.submitButtonTarget.textContent = loading ? this.loadingLabel : this.submitButtonDefaultLabel;
  }

  private fetchCsrfToken(): string | undefined {
    const metaTag = document.querySelector<HTMLMetaElement>("meta[name='csrf-token']");
    return metaTag?.content;
  }

  private showNotice(kind: NoticeKind, message: string): void {
    if (!this.hasNotificationsTarget) {
      return;
    }

    const baseClass = "pointer-events-auto max-w-xl rounded-2xl px-5 py-4 text-sm shadow-2xl backdrop-blur";
    const toneClass = {
      info: "bg-slate-800/90 text-slate-200 ring-1 ring-slate-600/60",
      success: "bg-emerald-500/90 text-emerald-950",
      error: "bg-rose-500/90 text-rose-950"
    }[kind];

    this.notificationsTarget.innerHTML = `
      <div class="${baseClass} ${toneClass}">
        ${this.escapeHtml(message).replace(/\n/g, "<br>")}
      </div>
    `;
    this.notificationsTarget.removeAttribute("hidden");

    if (this.noticeTimeoutId) {
      window.clearTimeout(this.noticeTimeoutId);
    }

    this.noticeTimeoutId = window.setTimeout(() => {
      this.notificationsTarget.setAttribute("hidden", "hidden");
      this.notificationsTarget.innerHTML = "";
    }, 4200);
  }

  private updateCounts(totalQuantity: number): void {
    this.countTargets.forEach((target) => {
      target.textContent = totalQuantity.toString();
      target.classList.toggle("opacity-70", totalQuantity === 0);
    });
  }

  private updateTotals(totalCents: number): void {
    this.totalTargets.forEach((target) => {
      target.textContent = this.currencyFormatter.format(totalCents / 100);
    });
  }

  private toggleCheckoutState(enabled: boolean): void {
    if (!this.hasCheckoutButtonTarget) {
      return;
    }

    this.checkoutButtonTarget.disabled = !enabled;
  }

  private updateLineItems(items: CartItem[]): void {
    const fragments = items.map((item) => this.buildLineItemTemplate(item));
    this.listTarget.innerHTML = fragments.join("");
  }

  private extractProductData(element: HTMLElement): DatasetProduct | null {
    const id = Number.parseInt(element.dataset.productId ?? "", 10);
    const stockRaw = Number.parseInt(element.dataset.productStock ?? "0", 10);
    const priceRaw = Number.parseInt(element.dataset.productPriceCents ?? "0", 10);
    const name = element.dataset.productName?.trim() ?? "";
    const thumbnailUrl = element.dataset.productThumbnail ?? "";

    if (Number.isNaN(id) || !name) {
      return null;
    }

    const stock = Number.isNaN(stockRaw) ? 0 : stockRaw;
    const priceCents = Number.isNaN(priceRaw) ? 0 : priceRaw;

    return {
      id,
      stock,
      priceCents,
      name,
      thumbnailUrl
    };
  }

  private prepareCustomerInfo(formData: FormData): CustomerInfo | null {
    const customerName = (formData.get("customer_name") ?? "").toString().trim();
    const customerEmail = (formData.get("customer_email") ?? "").toString().trim();
    const customerNotes = (formData.get("customer_notes") ?? "").toString().trim();

    if (!customerName || !customerEmail) {
      return null;
    }

    const customer: CustomerInfo = {
      name: customerName,
      email: customerEmail
    };

    if (customerNotes) {
      customer.notes = customerNotes;
    }

    return customer;
  }

  private buildOrderPayload(customer: CustomerInfo): OrderRequestPayload {
    return {
      order: {
        customer,
        items: this.serializeItems()
      }
    };
  }

  private serializeItems(): Array<{ product_id: number; quantity: number }> {
    return this.cartItemsList.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity
    }));
  }

  private async postOrder(payload: OrderRequestPayload, csrfToken?: string): Promise<Response> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json"
    };

    if (csrfToken) {
      headers["X-CSRF-Token"] = csrfToken;
    }

    return fetch(this.submitUrlValue, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });
  }

  private handleOrderResponse(response: Response, body: OrderResponseBody): void {
    if (!response.ok) {
      const message = Array.isArray(body.errors) && body.errors.length > 0
        ? body.errors.join("\n")
        : "注文の送信に失敗しました。";
      this.showNotice("error", message);
      return;
    }

    this.items.clear();
    this.render();
    this.closeCheckout();
    this.formTarget.reset();

    const orderNumber = typeof body.order_number === "string" ? body.order_number : "";
    const total = this.resolveFormattedTotal(body);
    const successMessage = orderNumber
      ? `ご注文番号 ${orderNumber} を承りました。`
      : "ご注文を受け付けました。";

    this.showNotice("success", `${successMessage}\n合計: ${total}`);
  }

  private resolveFormattedTotal(body: OrderResponseBody): string {
    if (typeof body.formatted_total === "string" && body.formatted_total.length > 0) {
      return body.formatted_total;
    }

    if (typeof body.total_cents === "number") {
      return this.currencyFormatter.format(body.total_cents / 100);
    }

    return this.currencyFormatter.format(0);
  }

  private escapeHtml(value: string): string {
    const element = document.createElement("div");
    element.textContent = value;
    return element.innerHTML;
  }
}
