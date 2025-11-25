require "test_helper"

class OrderTest < ActiveSupport::TestCase
  setup do
    @order = orders(:completed)
  end

  test "fixture is valid" do
    assert @order.valid?, @order.errors.full_messages.to_sentence
  end

  test "generates order number automatically" do
    order = Order.new(
      customer_name: "自動 生成",
      customer_email: "auto@example.com",
      status: :pending
    )

    assert order.valid?
    assert_match /ORD-[A-Z0-9]{10}/, order.order_number
  end

  test "recalculate total cents sums item subtotals" do
    @order.recalculate_total_cents
    assert_equal 6_240_000, @order.total_cents
  end

  test "requires valid email format" do
    @order.customer_email = "invalid"
    assert_not @order.valid?
    assert_includes @order.errors[:customer_email], "が正しくありません"
  end
end
