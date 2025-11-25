class OrderItem < ApplicationRecord
  belongs_to :order
  belongs_to :product

  delegate :name, :thumbnail, to: :product

  validates :quantity, numericality: { greater_than: 0 }
  validates :unit_price_cents, numericality: { greater_than_or_equal_to: 0 }

  before_validation :assign_unit_price

  # 明細単位の小計（円単位）を返します。
  def subtotal_cents
    unit_price_cents * quantity
  end

  private

  def assign_unit_price
    self.unit_price_cents ||= product&.price_cents || 0
  end
end
