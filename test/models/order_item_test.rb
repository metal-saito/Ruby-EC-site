require "test_helper"

class OrderItemTest < ActiveSupport::TestCase
  setup do
    @order_item = order_items(:completed_aurora)
  end

  test "fixture is valid" do
    assert @order_item.valid?, @order_item.errors.full_messages.to_sentence
  end

  test "subtotal is quantity multiplied by unit price" do
    assert_equal 3_280_000, @order_item.subtotal_cents
  end

  test "unit price falls back to product price when nil" do
    item = OrderItem.new(order: orders(:pending), product: products(:ripple_kettle), quantity: 2)
    assert item.valid?
    assert_equal products(:ripple_kettle).price_cents, item.unit_price_cents
  end
end
