module Api
  module V1
    class ProductsController < ApplicationController
      # 商品一覧を JSON 形式で返します。フロントの TypeScript から利用します。
      def index
        products = Product.available.order(:name)
        render json: products.map { |product| serialize_product(product) }
      end

      # 個別の商品情報を提供します。
      def show
        product = Product.available.find_by!(slug: params[:id])
        render json: serialize_product(product)
      end

      private

      def serialize_product(product)
        {
          id: product.id,
          slug: product.slug,
          name: product.name,
          category: product.category,
          short_description: product.short_description,
          description: product.description,
          price_cents: product.price_cents,
          price: product.price,
          formatted_price: product.formatted_price,
          stock: product.stock,
          thumbnail_url: helpers.asset_path(product.thumbnail)
        }
      end
    end
  end
end
