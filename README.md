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
pnpm exec -- pw convert <file>
```

### 登録と埋め込み

```bash
pnpm exec -- pw register --input <json>
pnpm exec -- pw register-batch --input <json>
pnpm exec -- pw embed --entry-id <id>
pnpm exec -- pw embed-all
```

### 検索

```bash
pnpm exec -- pw search keyword "<query>"
pnpm exec -- pw search vector "<query>"
pnpm exec -- pw search hybrid "<query>"
pnpm exec -- pw search hybrid-rerank "<query>"
```

### 参照と統計

```bash
pnpm exec -- pw show <entry-id>
pnpm exec -- pw similar <entry-id>
pnpm exec -- pw stats
pnpm exec -- pw db init --force
pnpm exec -- pw db doctor
pnpm exec -- pw db stats
```

### skills 補助

```bash
pnpm exec -- pw skills link --agent <claude|codex|all>
pnpm exec -- pw skills unlink --agent <claude|codex|all>
pnpm exec -- pw skills status --agent <claude|codex|all>
```

## 次の導線

* まず手元で動かす: [docs/local-development.md](docs/local-development.md)
* 機能と契約を確認する: [docs/functional-design.md](docs/functional-design.md), [docs/cli-spec.md](docs/cli-spec.md)
* 開発ルールを見る: [docs/development-guidelines.md](docs/development-guidelines.md)
* エージェントと skills を使う: [docs/skills-spec.md](docs/skills-spec.md), [skills/README.md](skills/README.md), [AGENTS.md](AGENTS.md)
