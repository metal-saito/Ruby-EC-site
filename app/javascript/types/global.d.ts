import type { Application } from "@hotwired/stimulus";

// Stimulus のグローバル参照を TypeScript に認識させるための型定義
declare global {
  interface Window {
    Stimulus: Application;
  }
}

export {};
