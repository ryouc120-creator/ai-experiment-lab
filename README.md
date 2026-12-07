# AI Experiment Lab

会社員兼カメラマンのAI開発実験室。

## ローカルプレビュー

このディレクトリで `python3 -m http.server 8766 --bind 127.0.0.1` を実行し、ブラウザーで `http://127.0.0.1:8766/` を開きます。終了はCtrl+C。ビルド・ライブラリ・認証・APIキー不要です。

## 構成

- index.html / styles.css：実験の紹介トップページ
- demos/photo-revenue-manager/index.html / styles.css / data.js / app.js：2026-11-19の独立UIモック

デモは開発途中のデザイン案です。本番アプリではありません。案件・予定・料金はすべて架空で、Googleには接続しません。保存はブラウザーのメモリ内のみで、再読込みで初期化。同期ボタンは説明表示のみ。実際の顧客情報・金額は入力しないでください。

トップ・デモ間のリンクとCSS/JS参照は相対パスのため、GitHub Pagesのリポジトリ配下に配置できます。既存モックの機能・デザインを保持し、公開コピーのみにデモ説明とトップへの戻り導線を追加しています。

## 公開範囲

公開対象は下記の一覧に限定します。開発証跡・バックアップ・Google設定・認証情報・本番ソース・試験コードを含めません。新しい実験はdemos配下に独立フォルダーを追加し、トップのカードを追加する構成です。

初回準備ではcommit・push・公開を行わず、本人確認後に別途公開承認を受けています。検証報告・スクリーンショットはリポジトリ外に保管します。

## 過去に検討したドット案（現行カードでは未使用）

先に [DESIGN_GUIDELINES.md](DESIGN_GUIDELINES.md) を確認してください。現行の収益管理カードは初回のA CLEARER VIEW＋棒グラフに復元済みです。以下は未使用のドット案の記録であり、現行カードを置き換える指示ではありません。実験カードは公開できる成果だけ追加します。

```html
<div class="experiment-thumbnail">
  <div class="lab-thumbnail" role="img" aria-label="短い文言">
    <div class="lab-thumbnail__group">
      <img class="lab-thumbnail__icon" src="assets/icons/revenue.svg" alt="" width="32" height="32">
      <span class="lab-thumbnail__text" aria-hidden="true">短い文言</span>
    </div>
  </div>
</div>
```

DotGothic16はローカル配信。ライセンスと出典は [フォント情報](assets/fonts/README.md) を確認してください。参考画像・プロンプト原本・キットpreview・検証スクリーンショットは同梱しません。noteリンクは本人指定の公開プロフィールへ移動し、新しいタブで開きます。ページ初期表示からnoteへのAPI通信はありません。

## 公開予定ファイル一覧

- index.html / styles.css / README.md
- DESIGN_GUIDELINES.md / AGENTS.md / DEVLOG.md / .gitignore
- assets/thumbnail.css
- assets/icons/revenue.svg
- assets/fonts/DotGothic16-Regular.ttf / OFL.txt / README.md
- demos/photo-revenue-manager/index.html / styles.css / data.js / app.js（変更なし）

.gitignoreは追跡除外用で、GitHub Pagesの公開防止を保証するものではありません。参考原本・秘密情報は最初からリポジトリ内に置かず、公開前にファイル一覧と差分を確認します。
