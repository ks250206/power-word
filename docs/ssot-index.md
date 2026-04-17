# SSOT 一覧（読む順・優先順位）

`docs/` 配下が仕様の正である。矛盾がある場合は **機能・CLI 契約は [functional-design.md](functional-design.md)**、**技術スタック・層構造は [architecture.md](architecture.md)**、**用語は [glossary.md](glossary.md)** を優先し、要件メモ [requirements.md](requirements.md) は初期ドラフトとして扱う。

## ドキュメント対応表

| 文書 | 主な内容 | いつ読むか |
| --- | --- | --- |
| [ssot-index.md](ssot-index.md) | 本一覧（入口） | 最初 |
| [functional-design.md](functional-design.md) | システム境界、フロー、辞書エントリ、**パワーワード候補の抽出基準**、検索モード、**CLI 入出力契約** | 機能・契約を変えるとき |
| [data-model.md](data-model.md) | 論理エンティティと SQLite / vss の対応 | スキーマ・永続化を変えるとき |
| [cli-spec.md](cli-spec.md) | `pw` サブコマンド早見（詳細契約は functional-design へ） | コマンド追加・ヘルプ整備 |
| [skills-spec.md](skills-spec.md) | 必須 skills、制約、CLI との役割分担 | エージェント運用を変えるとき |
| [architecture.md](architecture.md) | レイヤ、技術選定、データフロー、CI・残課題 | 基盤・依存を変えるとき |
| [repository-structure.md](repository-structure.md) | ディレクトリ責務 | 配置を変えるとき |
| [development-guidelines.md](development-guidelines.md) | ドキュメント更新責務、イテレーション、**品質チェック手順**、Git | 開発プロセス |
| [testing-strategy.md](testing-strategy.md) | テスト方針・レイヤ別の観点（コマンドは development-guidelines へ） | テスト方針を議論するとき |
| [local-development.md](local-development.md) | セットアップ、最短フロー、重い E2E | 手元で動かすとき |
| [production-operations.md](production-operations.md) | 本番観点の指針 | 運用を決めるとき |
| [glossary.md](glossary.md) | ユビキタス言語 | 用語を揃えるとき |
| [requirements.md](requirements.md) | 初期要件メモ（Draft） | 背景・網羅チェック用 |

## AI / エージェント向けの入口

* リポジトリルートの [AGENTS.md](../AGENTS.md)（[CLAUDE.md](../CLAUDE.md) は同ファイルへの入口）
* skills 手順: [skills-spec.md](skills-spec.md) と `skills/codex/*/SKILL.md`

## イテレーション記録

実装単位の記録は **`steering/iterations/it-NN-<slug>/`** に置く（要件メモにあったルート直下の `iterations/` は使わない）。
