# Development Guidelines

## 基本方針

* `docs/` を SSOT とする。
* 仕様変更時は実装より先に関連文書を更新する。
* モックより実 DB、実ファイル、CLI を使った統合テストを優先する。
* 変更は最小限に留め、無関係な整理を混ぜない。

## ドキュメント更新の責務

要件や設計変更があるときは、最低でも以下の対応関係を確認する。

| 変更内容 | 更新先 |
| --- | --- |
| SSOT の入口・文書間の優先順位 | [@docs/ssot-index.md](ssot-index.md) |
| 機能設計（構成・CLI 契約・検索） | [@docs/functional-design.md](functional-design.md) |
| データモデル（論理・SQLite / vss） | [@docs/data-model.md](data-model.md) |
| CLI 早見（一覧） | [@docs/cli-spec.md](cli-spec.md) |
| Skills（エージェント運用） | [@docs/skills-spec.md](skills-spec.md) |
| テスト戦略（方針・観点。コマンドは下記） | [@docs/testing-strategy.md](testing-strategy.md) |
| 技術仕様・アーキテクチャ | [@docs/architecture.md](architecture.md) |
| リポジトリ構造 | [@docs/repository-structure.md](repository-structure.md) |
| 開発ガイドライン（テスト・Git・イテレーション等） | [@docs/development-guidelines.md](development-guidelines.md) |
| ローカル開発 | [@docs/local-development.md](local-development.md) |
| 本番運用の指針 | [@docs/production-operations.md](production-operations.md) |
| ユビキタス言語 | [@docs/glossary.md](glossary.md) |

## イテレーション開始時の steering

イテレーション開始時は、コード・設定・ドキュメントの編集前に以下を行う。

1. `steering/iterations/it-NN-<slug>/` を作成する。
2. [steering/planning/iteration-starter.md](../steering/planning/iteration-starter.md) を基に `implementation.md` / `todo.md` / `work_report.md` を作成する。
3. [AGENTS.md](../AGENTS.md) のイテレーション一覧に行を追加する。
4. [steering/README.md](../steering/README.md) のインデックス表を更新する。

## イテレーション完了時の品質チェック

### バックエンドまたはフロントエンドを触った場合

対象レイヤごとに `format → lint → test` を必ず実行する。

TypeScript 例:

```bash
pnpm --filter @power-word/cli fmt
pnpm fmt:check
pnpm --filter @power-word/cli lint
pnpm --filter @power-word/cli test
pnpm build
```

`pnpm fmt:check` は Prettier の検証のみ（CI と同じ）。整形だけ行う場合は `pnpm fmt` でよい。

Python 例:

```bash
cd py && uv run ruff format src tests && uv run ruff check src tests && uv run pytest
```

### ドキュメントのみを触った場合

実装レイヤ未着手として `format / lint / test` は未適用でよい。その代わり、以下を最低限実施する。

```bash
git diff --check
```

Git 未初期化ディレクトリでは、以下の等価チェックで代替してよい。

```bash
rg -n "[ \t]+$" AGENTS.md README.md docs steering
rg -n "^(<<<<<<<|=======|>>>>>>>)" AGENTS.md README.md docs steering
```

## リファクタ基準

以下を見つけた場合は、ルール4の「最小変更」を守りながら是正する。

* 重複実装
* 責務の混在
* ガイドライン違反
* 型や境界が曖昧な実装
* テスト不能な結合

改善後は対象レイヤの品質チェックを再実行する。

## テスト方針

* モックを原則使わない。
* TypeScript は vitest を使う。
* Python は pytest を使う。
* CLI 統合、DB リポジトリ、変換処理の実テストを優先する。
* カバレッジ目標は 80% 以上とする。

## Git 規約

* コミットは HITL 後に利用者判断で行う。
* 1 イテレーション 1 コミットを目安とする。
* コミットメッセージにはイテレーション番号を含める。
* **機密・個人情報・実申請の本文・実ファイルパス**をコミットに含めない。`data/`・`tmp/` は既定で追跡対象外だが、リポジトリ直下に置いたサンプル PDF や登録用 JSON の実データもコミットしない。ドキュメントの例はダミー語・プレースホルダにとどめる。

例:

```text
it-01: bootstrap ssot documents
```
