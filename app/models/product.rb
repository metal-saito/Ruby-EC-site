class Product < ApplicationRecord
  include ActiveSupport::NumberHelper

  has_many :order_items, dependent: :restrict_with_exception
  has_many :orders, through: :order_items

  enum status: { draft: 0, active: 1, archived: 2 }

  scope :available, -> { active.where("stock > ?", 0) }
  scope :featured, -> { available.order(price_cents: :desc).limit(4) }

  validates :name, :slug, :category, :short_description, :description, :thumbnail, presence: true
  validates :slug, uniqueness: true
  validates :price_cents, numericality: { greater_than_or_equal_to: 0 }
  validates :stock, numericality: { greater_than_or_equal_to: 0 }

  before_validation :normalize_attributes

  # 一般的な表示形式（円）で価格を返します。
  def formatted_price
    number_to_currency(price, unit: "¥", precision: 0)
  end

  # 金額を小数表現で取得したい場合に利用します。
  def price
    price_cents / 100.0
  end

  def to_param
    slug
  end

  private

  def normalize_attributes
    self.slug = slug.presence || name&.parameterize
    self.category = category.to_s.titleize
  end
end
