# power-word

申請書・研究計画書・提案書から扱う語句を、**ローカル辞書として登録・埋め込み・検索**する CLI **`pw`** です。AI が扱いやすい形に文書を変換し、承認済みの語・意味・例文を SQLite に蓄え、`keyword` / `vector` / `hybrid` / `hybrid-rerank` で引けます。仕様の正は `docs/` です。

## Requirements

* Node.js LTS
* `pnpm`
* Python 3.12 以上
* `uv`

## Install

別ディレクトリから `pw` を使う前提のセットアップです。

```bash
# リポジトリを取得する
git clone <このリポジトリの URL>
cd power-word

# TypeScript / Python 依存を入れる
pnpm install
cd py && uv sync && cd ..

# pw を PATH に載せる
cd apps/cli
pnpm link --global
```

確認:

```bash
cd /tmp
pw --help
```

解除:

```bash
cd /path/to/power-word/apps/cli
pnpm unlink --global
```

## Command Reference

```bash
# ソース文書を AI が処理しやすい変換済みテキストと source_document_id に正規化する
pw convert <file>
```

```bash
# 承認済みの 1 エントリ JSON を辞書へ登録し、検索用埋め込みまで作る
pw register --input <json>

# 承認済みの複数エントリ JSON を一括登録し、検索用埋め込みまで作る
pw register-batch --input <json>
```

```bash
# 既存 1 エントリの検索用ベクトルだけを再生成する
pw embed --entry-id <id>

# 未埋め込みの全エントリに検索用ベクトルを付与する
pw embed-all
```

```bash
# 語面や説明文に含まれる文字列で引くレキシカル検索を行う
pw search keyword "<query>"

# 埋め込み近傍で意味的に近い候補を引くベクトル検索を行う
pw search vector "<query>"

# keyword と vector の両方を混ぜて候補集合を作る統合検索を行う
pw search hybrid "<query>"

# クエリ拡張とリランクまで含めた高精度寄りの統合検索を行う
pw search hybrid-rerank "<query>"
```

```bash
# 1 エントリの保持内容を全文表示して確認する
pw show <entry-id>

# 既存エントリを起点に近いエントリを探す
pw similar <entry-id>

# カテゴリ別件数を集計する
pw stats
```

```bash
# SQLite DB を空に作り直す
pw db init --force

# DB の基本整合性を検査する
pw db doctor

# DB の件数サマリを返す
pw db stats
```

```bash
# Codex / Claude Code 用 skill を現在プロジェクト・別プロジェクト・global に登録する
pw skills link --agent <claude|codex|all> [--target <dir> | --global]

# Codex / Claude Code 用 skill 登録を現在プロジェクト・別プロジェクト・global から外す
pw skills unlink --agent <claude|codex|all> [--target <dir> | --global]

# Codex / Claude Code 用 skill の登録状態を現在プロジェクト・別プロジェクト・global で確認する
pw skills status --agent <claude|codex|all> [--target <dir> | --global]
```
