# power-word

申請書・研究計画書・提案書向けの**パワーワード辞書**を、ローカルで登録・埋め込み・検索する CLI **`pw`** です。文書をテキスト化し、語句・意味・例文を辞書エントリとして蓄え、**keyword / vector / hybrid / hybrid-rerank** で探せます。仕様の正は [docs/](docs/) です。

## Quick Start

### 1. セットアップ

```bash
git clone <このリポジトリの URL>
cd power-word
pnpm install
cd py && uv sync && cd ..
pnpm build
```

前提: Node.js LTS、`pnpm`、`uv`、Python 3.12 以上。

### 2. 最小の流れを試す

```bash
pnpm exec -- pw convert ~/tmp/sample.txt
pnpm exec -- pw register --input ~/tmp/entry.json
pnpm exec -- pw search keyword "波及"
```

`register` / `register-batch` は成功時に自動で埋め込みまで実行します。実際の運用では、いきなり登録用 JSON を作らず、候補一覧を見てから詳細化・登録する **HITL 二段階**を前提にします。

### 3. 詳細へ進む

* セットアップと補足: [docs/local-development.md](docs/local-development.md)
* 利用フローと HITL: [docs/functional-design.md](docs/functional-design.md), [docs/skills-spec.md](docs/skills-spec.md)
* CLI 契約の一覧: [docs/cli-spec.md](docs/cli-spec.md)
* エージェント入口: [AGENTS.md](AGENTS.md)

### 4. 別ディレクトリから `pw` を使う

`git clone` 後に global link を張っておくと、リポジトリの外からでも `pw` を呼べます。

```bash
# リポジトリを取得して依存を入れる
git clone <このリポジトリの URL>
cd power-word
pnpm install
cd py && uv sync && cd ..
pnpm build

# CLI をグローバルリンクして pw を PATH に載せる
cd apps/cli
pnpm link --global

# 別ディレクトリから呼べることを確認する
cd /tmp
pw --help
```

解除するときは `apps/cli` ディレクトリで `pnpm unlink --global` を使います。

## 使い方の要点

### まず押さえること

* 変換・登録・埋め込み・検索の正規経路は CLI `pw`。
* 文書から候補を出す作業は skills 側で行い、登録前に人が確認します。
* 実データや機密ファイルはコミットしません。`data/` と `tmp/` は既定で Git 管理外です。

### よく使う流れ

1. `pw convert` でソースを AI 可読テキストへ変換
2. 候補一覧を確認して、登録対象だけ詳細化
3. `pw register` または `pw register-batch` で登録
4. `pw search ...` や `pw show` で参照

詳細な実運用フローは [docs/functional-design.md](docs/functional-design.md)、ローカルでの補足は [docs/local-development.md](docs/local-development.md) を参照してください。

## コマンド早見

詳細な入出力契約や JSON 形は [docs/cli-spec.md](docs/cli-spec.md) と [docs/functional-design.md](docs/functional-design.md) を参照してください。ここでは日常的に引くための短い一覧だけを置きます。

### 文書変換

```bash
# 文書を AI 可読テキストへ変換する
pnpm exec -- pw convert <file>
```

### 登録と埋め込み

```bash
# 1 件のエントリを登録する
pnpm exec -- pw register --input <json>

# 複数エントリをまとめて登録する
pnpm exec -- pw register-batch --input <json>

# 1 件だけ埋め込みを再生成する
pnpm exec -- pw embed --entry-id <id>

# 未埋め込みの全件を埋め込む
pnpm exec -- pw embed-all
```

### 検索

```bash
# 字面で検索する
pnpm exec -- pw search keyword "<query>"

# ベクトル近傍で検索する
pnpm exec -- pw search vector "<query>"

# keyword と vector を統合して検索する
pnpm exec -- pw search hybrid "<query>"

# 拡張クエリとリランク付きで検索する
pnpm exec -- pw search hybrid-rerank "<query>"
```

### 参照と統計

```bash
# 1 件の登録内容を全文表示する
pnpm exec -- pw show <entry-id>

# 近いエントリを探す
pnpm exec -- pw similar <entry-id>

# カテゴリ別件数を見る
pnpm exec -- pw stats

# DB を空に再初期化する
pnpm exec -- pw db init --force

# DB の基本整合性を確認する
pnpm exec -- pw db doctor

# DB の件数を確認する
pnpm exec -- pw db stats
```

### skills 補助

```bash
# 指定 agent 向けに skills のリンクを張る
pnpm exec -- pw skills link --agent <claude|codex|all>

# 指定 agent 向けの skills リンクを外す
pnpm exec -- pw skills unlink --agent <claude|codex|all>

# 指定 agent 向けの skills リンク状態を見る
pnpm exec -- pw skills status --agent <claude|codex|all>
```

## 次の導線

* まず手元で動かす: [docs/local-development.md](docs/local-development.md)
* 機能と契約を確認する: [docs/functional-design.md](docs/functional-design.md), [docs/cli-spec.md](docs/cli-spec.md)
* 開発ルールを見る: [docs/development-guidelines.md](docs/development-guidelines.md)
* エージェントと skills を使う: [docs/skills-spec.md](docs/skills-spec.md), [skills/README.md](skills/README.md), [AGENTS.md](AGENTS.md)
