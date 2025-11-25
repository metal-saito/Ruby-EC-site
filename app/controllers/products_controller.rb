class ProductsController < ApplicationController
  before_action :set_product, only: :show

  # スタイリッシュな商品一覧ページを表示します。
  def index
    products = Product.available.order(:category, :name)
    @products_by_category = products.group_by(&:category)
    @featured_products = products.first(4)
  end

  # 商品詳細とおすすめ商品を表示します。
  def show
    @recommended_products = Product.available.where.not(id: @product.id).limit(3)
  end

  private

  def set_product
    @product = Product.available.find_by!(slug: params[:id])
  end
end
