class CreateProducts < ActiveRecord::Migration[7.2]
  def change
    create_table :products do |t|
      t.string :name, null: false
      t.string :slug, null: false
      t.string :category, null: false
      t.string :short_description, null: false
      t.text :description, null: false
      t.integer :price_cents, null: false, default: 0
      t.integer :stock, null: false, default: 0
      t.integer :status, null: false, default: 0
      t.string :thumbnail, null: false

      t.timestamps
    end

    add_index :products, :slug, unique: true
    add_index :products, :status
    add_index :products, :category
  end
end
