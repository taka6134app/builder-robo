# へんけい建機ビルダーロボ
静的PWA（2026-12-15 正式公開版）。自分のCloudflareアカウントで独立して管理する。
Cloudflare Pages: builder-robo / main / Framework: None / build command: 空欄 / output: public / root: repository root.
Git連携で main 更新時に自動デプロイ。APIトークン不要。
セーブキー: builder-robo-team-save-v1（既存の24×24保存データ移行を維持）。
配布物の更新時は public/sw.js の CACHE を新しい固有名に変更する。セーブキーは変更しない。
模擬環境テスト: node scripts/logic-test.cjs
実機 WebGL 描画・端末性能・PWA インストールとオフラインは別途確認する。

本番URL: https://builder-robo.pages.dev/
2026-12-15 初回Pagesデプロイ成功。ゲームファイルを変更せずREADME更新で自動デプロイを確認する。
