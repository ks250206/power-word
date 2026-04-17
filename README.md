# power-word

研究計画書・申請文向けの**パワーワード辞書**を、ローカルで登録・埋め込み・検索する CLI（`pw`）と Python backend から構成します。仕様の正は `docs/` です。

## 前提

- Node.js（LTS 推奨）、Corepack 有効化済みの **pnpm**
- **uv**（Python 依存の管理）
- **Python 3.12 以上**（`py/.venv` に backend が入る想定）

macOS / Linux を主に想定しています。Windows ではパス区切りや `python` の名前に注意してください。

## セットアップ（リポジトリルートで）

```bash
pnpm install
cd py && uv sync && cd ..
pnpm build
```

開発中にビルドを省略する場合は、後述の `dev` で TypeScript をそのまま実行できます。

## `pw` の起動

**`pnpm build` 後**、リポジトリルートから次のいずれかが使えます。

- **おすすめ**: `pnpm run pw -- <args>`（ルートの `package.json` からビルド済みエントリを起動）
  - 例: `pnpm run pw -- --help`
- **同じ意味**: `pnpm exec -- pw <args>`（`node_modules/.bin/pw` を実行。`--` の位置に注意）
  - 例: `pnpm exec -- pw --help`
- **開発時（tsx、ビルド不要）**: `pnpm --filter @power-word/cli dev -- <args>`
  - 例: `pnpm --filter @power-word/cli dev -- --help`

`pnpm run` や `pnpm exec` では、サブコマンドへ `--` や `-h` を渡すとき **`pnpm exec -- pw …`** のように **`exec` の直後に `--`** を置くか、**`pnpm run pw -- …`** の形にすると確実です。`pnpm exec pw -- --help` だけでは引数が意図どおり渡らないことがあります。

## データの置き場（`PW_ROOT`）

未設定のとき、DB・変換キャッシュ・モデルキャッシュは**リポジトリルート**直下の `data/`・`tmp/` に作られます（実装は `apps/cli/src/paths.ts` の `runtimeRoot()`）。

別フォルダで試したいときだけ、例として `export PW_ROOT=/path/to/work` のように設定します。

## 典型的な流れ（概要）

1. 文書を変換: `pw convert <file>`（stdout は JSON）
2. 辞書エントリを登録: `pw register --input <json>`（中身のスキーマは [functional-design](docs/functional-design.md)）
3. 埋め込み: `pw embed --entry-id <id>` または `pw embed-all`
4. 検索: `pw search keyword "<query>"` など

ベクトル検索・`hybrid`・`hybrid-rerank` は初回に GGUF の取得や計算時間がかかります。手順の詳細・コピペ例は [docs/local-development.md](docs/local-development.md) を参照してください。

## Docs（まず読む）

| 種別 | 参照 |
| --- | --- |
| **SSOT の一覧・読む順** | [docs/ssot-index.md](docs/ssot-index.md) |
| **利用イメージ・CLI 契約** | [docs/functional-design.md](docs/functional-design.md) |
| **AI / skills（Codex・Claude 向け手順）** | [docs/skills-spec.md](docs/skills-spec.md) |
| **セットアップの詳細・最短フロー** | [docs/local-development.md](docs/local-development.md) |
| 技術仕様・アーキテクチャ | [docs/architecture.md](docs/architecture.md) |
| リポジトリ構造 | [docs/repository-structure.md](docs/repository-structure.md) |
| 開発ガイドライン | [docs/development-guidelines.md](docs/development-guidelines.md) |
| 本番運用の指針 | [docs/production-operations.md](docs/production-operations.md) |
| ユビキタス言語 | [docs/glossary.md](docs/glossary.md) |
| 参考要件メモ | [docs/requirements.md](docs/requirements.md) |
