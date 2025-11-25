# サンプルデータの投入。デモに必要な商品・注文を用意します。
ActiveRecord::Base.transaction do
  OrderItem.delete_all
  Order.delete_all
  Product.delete_all

  products = [
    {
      name: "Aurora ノイズキャンセリングヘッドホン",
      slug: "aurora-headphones",
      category: "Audio",
      short_description: "スタジオクオリティの音を日常に",
      description: "プレミアムレザーとアルミニウムフレームを採用し、長時間の装着でも疲れにくい設計。周囲の雑音をシャットアウトしながらも音のディテールを忠実に再現します。",
      price_cents: 32_800 * 100,
      stock: 24,
      status: :active,
      thumbnail: "products/aurora_headphones.jpg"
    },
    {
      name: "Lattice スマートディフューザー",
      slug: "lattice-diffuser",
      category: "Lifestyle",
      short_description: "香りと光で整えるリラクゼーション",
      description: "アプリで香りの強さとカラーライティングを自在に調整。リサイクルガラスを使用したサステナブルなアロマディフューザーです。",
      price_cents: 18_400 * 100,
      stock: 32,
      status: :active,
      thumbnail: "products/lattice_diffuser.jpg"
    },
    {
      name: "Halo スマートウォッチ",
      slug: "halo-smartwatch",
      category: "Wearable",
      short_description: "ステンレス削り出しのミニマルデザイン",
      description: "医療グレードのセンサーで 24 時間体調をモニタリング。サファイアクリスタルとセラミックバックパネルで耐久性にも優れています。",
      price_cents: 46_000 * 100,
      stock: 18,
      status: :active,
      thumbnail: "products/halo_watch.jpg"
    },
    {
      name: "Nebula ポータブルプロジェクター",
      slug: "nebula-projector",
      category: "Home Theater",
      short_description: "どこでも極上のシネマ体験を",
      description: "スーツサイズのフル HD プロジェクター。自動台形補正と高出力スピーカーを内蔵し、外出先でも簡単にホームシアターを構築できます。",
      price_cents: 79_800 * 100,
      stock: 12,
      status: :active,
      thumbnail: "products/nebula_projector.jpg"
    },
    {
      name: "Ripple デザイナーズケトル",
      slug: "ripple-kettle",
      category: "Kitchen",
      short_description: "棚に置きたくなるウォーターケトル",
      description: "精巧な温度制御とタイマーを搭載。デザイン会社と共同開発した波紋のようなシルエットがキッチンを彩ります。",
      price_cents: 14_800 * 100,
      stock: 40,
      status: :active,
      thumbnail: "products/ripple_kettle.jpg"
    },
    {
      name: "Glaze セラミックマグセット",
      slug: "glaze-mug-set",
      category: "Lifestyle",
      short_description: "手仕事の温もりを食卓に",
      description: "熟練の職人が一つずつ仕上げたセラミックマグ。スタッキングしやすい形状で収納もスマートです。",
      price_cents: 6_200 * 100,
      stock: 50,
      status: :active,
      thumbnail: "products/glaze_mug.jpg"
    }
  ]

  created_products = products.map do |attributes|
    Product.create!(attributes)
  end

  demo_order = Order.new(
    customer_name: "デモ 太郎",
    customer_email: "demo@example.com",
    notes: "展示用のサンプル注文です。",
    status: :paid
  )

  created_products.first(2).each_with_index do |product, index|
    demo_order.order_items.build(
      product: product,
      quantity: index + 1,
      unit_price_cents: product.price_cents
    )
  end

  demo_order.recalculate_total_cents
  demo_order.save!
end
