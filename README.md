# へんけい建機ビルダーロボ
独立した静的PWA。Cloudflare Pages: builder-robo / main / build command `node scripts/build.mjs` / output `dist`。
端末内セーブは localStorage の builder-robo-save-v1。更新時も保存キーは維持する。
ビルド時に配布ファイルのハッシュからService Workerキャッシュ名を自動更新。既存アプリの設定は不要。
ローカル起動: `node scripts/build.mjs && python3 -m http.server 8000 --directory dist`。
