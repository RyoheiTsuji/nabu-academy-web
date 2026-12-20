# NabuAcademy

NabuAcademy公式サイトの静的サイトです。

開発・運営　Ray★Gun

## ローカルでの確認

Node.js は `.nvmrc` の版を使用します。出力検査には Python 3 の標準ライブラリ、画面検査には Playwright の Chromium が必要です。

```sh
npm ci
npm run check
npm run build
npm run test:site
npx --no-install playwright install chromium
npm run test:smoke
```

開発時は `npm run dev`、ビルド済みの画面確認には `npm run preview` を使います。プレビューはローカル端末でのみ受け付けます。

画面検査は Playwright の Chromium をサンドボックス有効で起動します。ローカルでは同梱版を使い、Ubuntu の CI ではランナーに導入済みの Chrome 安定版を `chrome` チャンネルで使用します。

## コンテンツ

固定ページの原稿は `src/copy/`、お知らせは `src/news/` の Markdown から生成します。お知らせの一覧、詳細、サイトマップに反映するのは `published: true` の記事のみです。非公開原稿はリポジトリに入れません。

フォントと挿絵の軽量版はビルド時に生成します。配信するフォントと Tailwind CSS のライセンス表記は `dist/licenses.txt` に含まれます。
