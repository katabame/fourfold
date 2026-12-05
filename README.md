# フォーフォールド (Fourfold)

ブラウザで遊べる、ファミコン世代の操作感を再現した落ち物パズルです。
https://fourfold.kataba.me で公開しています。

## 手元で動かす

JavaScriptをES Modulesで読み込むため、`index.html` を直接開くのではなく、ローカルサーバー経由で開きます。

```sh
python3 -m http.server 8000
```

- ゲーム: http://localhost:8000/
- テスト: http://localhost:8000/tests/ (タブの題名と見出しに結果が出ます)

ビルドは不要です。

## ファイル構成

| ファイル | 内容 |
|---|---|
| `index.html` | 画面の部品 |
| `css/style.css` | 見た目。PC、タッチ端末、スマホ幅、演出モード |
| `js/main.js` | 起動とメインループ(60.0988fps固定) |
| `js/game.js` | ゲームの状態と進行。移動、落下、ライン消去、得点、レベル |
| `js/rules.js` | ブロックの形、重力、得点、配色などの定数 |
| `js/seed.js` | NES版の練習用ROMと互換のシードとブロックの抽選 |
| `js/input.js` | キーボード、ボタン、タッチ操作 |
| `js/ui.js` | 得点、統計、開始画面の表示 |
| `js/draw.js` | 盤面とブロックの描画 |
| `js/share.js` | ゲームオーバー時の結果画像とXへの共有 |
| `js/fx.js` | 演出モードの粒子、輪、文字 |
| `js/shader.js` | 演出モードの背景(WebGLシェーダー) |
| `js/audio.js` | 効果音と曲 |
| `js/i18n.js` | 日本語と英語の切り替え |
| `js/settings.js` | 音、演出、言語の設定 |
| `js/util.js` | 共通の小さな関数 |
| `tests/` | ブラウザで動かすテスト |
| `.assetsignore` | Cloudflareで配信しないファイル |

## 音について

録音した音源や既存の曲は使っていません。効果音もBGMも、Web Audio の発振器でその場で合成しています。
- BGM「Falling Lights」: Claude(AnthropicのAI)がこのゲームのために作曲したオリジナル曲です。既存の曲をもとにしていません。
- 効果音: このゲームのために作った音です。

どちらも `js/audio.js` にあります。

## 公開

`main` ブランチにプッシュすると、Cloudflare Workers Buildsが自動でデプロイします。
