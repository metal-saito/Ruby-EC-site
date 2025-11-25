module ProductsHelper
  # カテゴリ別にバッジカラーを変え、視認性と世界観を両立させます。
  CATEGORY_BADGE_CLASSES = {
    "Audio" => "bg-indigo-500/20 text-indigo-200",
    "Lifestyle" => "bg-emerald-500/15 text-emerald-200",
    "Wearable" => "bg-sky-500/20 text-sky-200",
    "Home Theater" => "bg-fuchsia-500/20 text-fuchsia-200",
    "Kitchen" => "bg-amber-500/20 text-amber-200"
  }.freeze

  # カテゴリ毎のキャッチコピー。セクション見出しに利用します。
  CATEGORY_TAGLINES = {
    "Audio" => "深度あるサウンドが暮らしに響く",
    "Lifestyle" => "時間を慈しむ上質な日用品",
    "Wearable" => "身体に寄り添う精緻なテクノロジー",
    "Home Theater" => "映像体験を刷新するポータブルシネマ",
    "Kitchen" => "美意識を刺激するキッチンギア"
  }.freeze

  STATUS_LABELS = {
    "draft" => "準備中",
    "active" => "販売中",
    "archived" => "取扱終了"
  }.freeze

  # カテゴリに応じた Tailwind CSS のクラス名を返します。
  def category_badge_class(category)
    CATEGORY_BADGE_CLASSES.fetch(category, "bg-slate-800/80 text-slate-200")
  end

  # カテゴリごとの説明文を返します。
  def category_tagline(category)
    CATEGORY_TAGLINES.fetch(category, "暮らしを彩るプロダクトセレクション")
  end

  # 商品ステータスを日本語化して表示します。
  def product_status_label(product)
    STATUS_LABELS.fetch(product.status, product.status.humanize)
  end
end
