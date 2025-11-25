import { Application } from "@hotwired/stimulus";

const application: Application = Application.start();

// 開発時の挙動を安定させるための設定
application.debug = false;
window.Stimulus = application;

export { application };
