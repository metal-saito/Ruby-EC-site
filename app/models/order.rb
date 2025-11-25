class Order < ApplicationRecord
  include ActiveSupport::NumberHelper

  has_many :order_items, dependent: :destroy
  has_many :products, through: :order_items

  accepts_nested_attributes_for :order_items, allow_destroy: true

  enum status: { pending: 0, confirmed: 1, paid: 2, shipped: 3, cancelled: 4 }

  validates :order_number, :customer_name, presence: true
  validates :customer_email, presence: true,
                             format: { with: URI::MailTo::EMAIL_REGEXP, message: "が正しくありません" }
  validates :status, presence: true
  validates :total_cents, numericality: { greater_than_or_equal_to: 0 }

  before_validation :assign_order_number, on: :create
  before_validation :recalculate_total_cents

  # 合計金額を円表記で返却します。
  def formatted_total
    number_to_currency(total_cents / 100.0, unit: "¥", precision: 0)
  end

  # 現在の明細から合計金額を再計算します。
  def recalculate_total_cents
    self.total_cents = order_items.sum(&:subtotal_cents)
  end

  private

  def assign_order_number
    self.order_number ||= "ORD-#{SecureRandom.alphanumeric(10).upcase}"
  end
end
