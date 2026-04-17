# Local Development

## 位置づけ

この文書はローカル開発環境のセットアップと日常作業の手順を扱う。README には概要だけを書き、詳細はここに集約する。

## 前提

* Nix を使う場合は、この文書に導入手順と開発シェルの入り方を追記する。
* `just` を開発コマンドの入口にする。
* TypeScript は `pnpm`、Python は `uv` を使う。

## 初期セットアップ方針

初回 bootstrap では TypeScript CLI と Python backend を分けて管理する。

1. 開発シェル起動方法
2. ルートでの `pnpm install` 手順
3. `py/` 配下での `uv sync` 手順
4. sqlite-vss とローカルモデルの配置方法
5. `just help` で確認できる日常コマンド一覧

## 日常コマンドの想定

```bash
pnpm install
cd py && uv sync
just help
just fmt
just lint
just test
```

## 一時ファイル

* 変換済みテキストは `tmp/converted/`
* 候補 JSON は `tmp/candidates/`

## モデル取得

* 埋め込みモデルは初回 `embed` 実行時に自動ダウンロードする。
* `search hybrid-rerank` はクエリ拡張・埋め込み（vector 脚）・リランク用の GGUF をそれぞれ初回利用時に取得する（サブプロセスごとに別モデルが読み込まれる）。
* 保存先は `data/models/` とする。
* オフライン環境で使う場合は、事前にモデル取得済み状態を作る。

## 重い end-to-end テスト

* 実モデルを読み込む統合テストは `PW_HEAVY_E2E=1` を設定したときのみ実行する（未設定時はスキップ）。
* 初回は Hugging Face から複数 GB 級のダウンロードが発生し、CPU では数分かかる場合がある。

## CI（GitHub Actions）とローカルでの揃え方

プッシュ・PR 時に [.github/workflows/ci.yml](../.github/workflows/ci.yml) が実行される。ローカルで同等のチェーンを再現する例:

```bash
pnpm install
pnpm fmt:check
pnpm lint
pnpm test
pnpm build
cd py && uv sync && uv run ruff format --check src tests && uv run ruff check src tests && uv run pytest
```

* `fmt:check` は Prettier の検証のみ（ファイルは書き換えない）。開発時の自動整形は `pnpm fmt`。
* CI では `PW_HEAVY_E2E` を付けないため、vitest の重い E2E はスキップされる。

## 補足

環境構築の詳細が確定したら、この文書を最初に更新し、README には要約だけを残す。
