require "test_helper"

class ProductTest < ActiveSupport::TestCase
  setup do
    @product = products(:aurora)
  end

  test "fixture is valid" do
    assert @product.valid?, @product.errors.full_messages.to_sentence
  end

  test "requires name" do
    @product.name = ""
    assert_not @product.valid?
    assert_includes @product.errors[:name], "can't be blank"
  end

  test "slug is generated when missing" do
    product = Product.new(
      name: "Minimal Light",
      category: "Lifestyle",
      short_description: "柔らかく空間を照らすライト",
      description: "サステナブルな素材を取り入れたテーブルライトです。",
      price_cents: 120_000,
      stock: 5,
      thumbnail: "products/lattice_diffuser.jpg",
      status: :active
    )
    assert product.valid?
    assert_equal "minimal-light", product.slug
  end

  test "available scope only returns active items with stock" do
    assert_includes Product.available, products(:aurora)
    assert_includes Product.available, products(:ripple_kettle)
    refute_includes Product.available, products(:halo_watch)
  end

  test "formatted price is shown in japanese yen" do
    assert_equal "¥32,800", products(:aurora).formatted_price
  end
end
