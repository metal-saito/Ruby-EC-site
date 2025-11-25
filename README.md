# Luxe Market

スタイリッシュなプロダクトだけを集めた架空の EC サイトです。Ruby on Rails と TypeScript (Stimulus) を組み合わせ、在庫連動型のカート体験を実現しています。UI は Tailwind CSS をベースにガラス感とグラデーションを取り入れ、視認性と没入感を両立させました。

## 技術スタック

- Ruby on Rails 7.2 / Ruby 3.3 系
- MySQL 8.x (utf8mb4)
- TypeScript + Stimulus + esbuild
- Tailwind CSS (CLI 4.x)
- Turbo Rails

## セットアップ手順

1. 依存関係のインストール
   ```bash
   bundle install
   npm install
   ```

2. 環境変数の設定（必要に応じて）
   ```bash
   cp .env.sample .env # サンプルがある場合
   ```
   `config/database.yml` は `MYSQL_USERNAME`, `MYSQL_PASSWORD`, `MYSQL_HOST` などの環境変数で上書き可能です。

3. データベースの作成・マイグレーション・シード投入
   ```bash
   bin/rails db:prepare
   bin/rails db:seed
   ```

4. アセットのビルド（開発時はウォッチャーを並行起動）
   ```bash
   npm run build       # JavaScript(TypeScript) の単発ビルド
   npm run build:css   # Tailwind CSS の単発ビルド
   npm run dev:js      # 監視モード
   npm run dev:css     # 監視モード
   ```

5. サーバー起動
   ```bash
   bin/rails server
   ```
   ブラウザで `http://localhost:3000` にアクセスし、トップページから商品一覧とカート機能を確認できます。

## 実装のポイント

- **API + TypeScript カート**: `/api/v1/orders` へ JSON で注文情報を送信。Stimulus コントローラが在庫数を考慮しながらカート操作を制御します。
- **カテゴリ別の商品セクション**: `ProductsController#index` でカテゴリ単位に商品をグループ化し、注目商品を別枠で表示。
- **注文生成サービス**: `Orders::Creator` が入力バリデーションから在庫調整まで一貫して担当。ドメインロジックをコントローラから分離しました。
- **アクセシビリティを意識した UI**: フォーカス時のリング表示やスクリーンリーダー向けラベルを付与。
- **プロダクトサムネイル**: すべて `app/assets/images/products` に自動生成した高解像度の疑似写真を配置しています（外部素材不使用）。

## 主な画面

| 画面 | 概要 |
| --- | --- |
| 商品一覧 | カテゴリ別のカード表示と注目アイテムを備えたトップページ。右上からカートをスライド表示できます。 |
| 商品詳細 | 大きなビジュアルで商品の質感を訴求。関連商品をレコメンド表示。 |
| カート | 画面右からのスライドパネルで数量調整・削除が可能。チェックアウトはモーダルで氏名・メールを入力します。 |

## テストと静的解析

```bash
# 単体テスト
bin/rails test

# TypeScript の型チェック
npm run lint:ts

# 静的解析（任意）
bundle exec brakeman
bundle exec rubocop
```

## データベース

- `Product`: ステータス、カテゴリ、在庫数、サムネイルパスを管理。
- `Order` / `OrderItem`: 顧客情報と注文明細。`Orders::Creator` 経由で作成し、在庫をデクリメントします。

`db/seeds.rb` を実行すると、6 商品とデモ注文が追加されます。商品画像はプロジェクト内のジェネレート済み JPEG を使用します。

## フォルダ構成（一部）

```
app/
  controllers/
    products_controller.rb
    api/v1/orders_controller.rb
  javascript/
    controllers/
      cart_controller.ts    # カート制御（TypeScript）
  views/
    products/
      index.html.erb
      show.html.erb
    shared/
      _header.html.erb
      _cart_ui.html.erb
  services/orders/creator.rb
app/assets/images/products/  # サムネイル画像
```

## ライセンス

このリポジトリはデモ用途に限り自由に参照できます。商用利用時は各種ライブラリのライセンスを遵守してください。
