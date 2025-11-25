// このファイルは Stimulus コントローラの登録を担います。
// 新しいコントローラを追加した際は `./bin/rails stimulus:manifest:update` を実行してください。

import { application } from "./application";

import CartController from "./cart_controller";

application.register("cart", CartController);
