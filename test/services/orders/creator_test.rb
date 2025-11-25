require "test_helper"

module Orders
  class CreatorTest < ActiveSupport::TestCase
    setup do
      @product = products(:aurora)
    end

    test "creates order and decrements stock" do
      creator = Creator.new(
        customer_params: { name: "テスト ユーザー", email: "user@example.com" },
        item_params: [{ product_id: @product.id, quantity: 2 }]
      )

      result = creator.call

      assert result.success?, result.order.errors.full_messages.to_sentence
      assert_equal 2, result.order.order_items.first.quantity
      assert_equal "pending", result.order.status
      assert_equal @product.stock - 2, @product.reload.stock
    end

    test "fails when stock is insufficient" do
      creator = Creator.new(
        customer_params: { name: "在庫 テスト", email: "stock@example.com" },
        item_params: [{ product_id: @product.id, quantity: @product.stock + 5 }]
      )

      result = creator.call

      refute result.success?
      assert_includes result.order.errors.full_messages, "#{@product.name} の在庫が不足しています。"
      assert_equal @product.stock, @product.reload.stock
    end

    test "fails when cart is empty" do
      creator = Creator.new(
        customer_params: { name: "空 カート", email: "empty@example.com" },
        item_params: []
      )

      result = creator.call

      refute result.success?
      assert_includes result.order.errors.full_messages, "商品が選択されていません。"
    end
  end
end
