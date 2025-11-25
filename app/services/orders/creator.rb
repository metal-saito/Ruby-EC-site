module Orders
  class Creator
    Result = Struct.new(:order, keyword_init: true) do
      def success?
        order.persisted? && order.errors.empty?
      end
    end

    def initialize(customer_params:, item_params:)
      @customer_params = customer_params.to_h.deep_symbolize_keys
      @item_params = Array(item_params).map { |item| item.to_h.deep_symbolize_keys }
    end

    def call
      order = nil
      order = build_order

      return result_for(order) unless order.errors.empty?
      return result_for(order) unless order.valid?

      persist_order(order)
    rescue ActiveRecord::RecordNotFound
      failure_result(order, "存在しない商品が含まれています。")
    rescue InsufficientStockError => e
      failure_result(order, e.message)
    end

    private

    class InsufficientStockError < StandardError; end

    attr_reader :customer_params, :item_params

    def result_for(order)
      Result.new(order:)
    end

    def failure_result(order, message)
      target = order || Order.new
      target.errors.add(:base, message)
      result_for(target)
    end

    def persist_order(order)
      Order.transaction do
        unless order.save
          raise ActiveRecord::Rollback
        end

        adjust_stock!(order)
      end

      result_for(order)
    end

    def build_order
      Order.new(
        customer_name: customer_params[:name],
        customer_email: customer_params[:email],
        notes: customer_params[:notes],
        status: :pending
      ).tap do |order|
        ensure_items_present(order)
        populate_order_items(order) unless order.errors.any?
        order.recalculate_total_cents
      end
    end

    def ensure_items_present(order)
      return if item_params.present?

      order.errors.add(:base, "商品が選択されていません。")
    end

    def populate_order_items(order)
      item_params.each do |item|
        product = Product.available.find(item.fetch(:product_id))
        quantity = normalized_quantity(item[:quantity])

        if quantity > product.stock
          raise InsufficientStockError, "#{product.name} の在庫が不足しています。"
        end

        order.order_items.build(
          product:,
          quantity:,
          unit_price_cents: product.price_cents
        )
      end
    end

    def normalized_quantity(quantity)
      [quantity.to_i, 1].max
    end

    def adjust_stock!(order)
      order.order_items.each do |order_item|
        product = order_item.product
        next unless product

        product.with_lock do
          product.decrement!(:stock, order_item.quantity)
        end
      end
    end
  end
end
