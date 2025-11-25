module Api
  module V1
    class OrdersController < ApplicationController
      skip_before_action :verify_authenticity_token

      # カート情報をもとに注文を生成します。
      def create
        result = Orders::Creator.new(
          customer_params: permitted_order_params.fetch(:customer, {}),
          item_params: permitted_order_params.fetch(:items, [])
        ).call

        if result.success?
          render json: serialize_order(result.order), status: :created
        else
          render json: { errors: result.order.errors.full_messages }, status: :unprocessable_entity
        end
      end

      private

      def permitted_order_params
        params.require(:order).permit(
          customer: %i[name email notes],
          items: %i[product_id quantity]
        )
      end

      def serialize_order(order)
        {
          order_number: order.order_number,
          status: order.status,
          total_cents: order.total_cents,
          formatted_total: order.formatted_total
        }
      end
    end
  end
end
