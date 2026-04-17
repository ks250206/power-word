# Skills 仕様（SSOT）

全体の文書マップは [ssot-index.md](ssot-index.md) を参照。

## 位置づけ

パワーワード候補の抽出・整形・レビュー・登録・検索の**判断とオーケストレーション**は CLI ではなく、本リポジトリの **skills**（Codex / Claude Code 等のエージェント向け手順書）で行う。CLI は変換・登録・埋め込み・検索の**正規の操作経路**として呼び出す。

詳細要件は [requirements.md](requirements.md) の §13・§14 を正とする。

## ディレクトリ

| ツール想定 | パス | 備考 |
| --- | --- | --- |
| Codex 等 | `skills/codex/<skill-name>/SKILL.md` | 本文の正 |
| Claude Code 等 | `skills/claude-code/<skill-name>/SKILL.md` | `codex` 側を参照する短いファイル（重複を避ける） |

必須 skill 名（ディレクトリ名と一致）:

* `convert-source`
* `extract-powerwords`
* `review-candidates`
* `register-approved`
* `search-powerwords`

## すべての skill が守る制約

* **承認前に `register` してはならない**（人間の HITL を挟む）。
* **DB を直接更新してはならない**（SQLite を手編集しない）。
* **CLI を正規の操作経路として用いる**（`pw` / `pnpm run pw --`）。
* **重複登録ルール**は [functional-design.md](functional-design.md) および `pw register` の契約に従う。

## 各 skill の責務と CLI 対応

### convert-source

* **責務**: ソースファイルを CLI の `convert` に渡し、得られた AI 可読テキストを作業用に保存する（通常は `tmp/converted/`。`PW_ROOT` 利用時はその配下）。
* **呼ぶ CLI**: `pw convert <file>`（ルートからは `pnpm run pw -- convert <file>` 等。手順は [local-development.md](local-development.md)）。
* **参照**: [functional-design.md](functional-design.md) の「基本フロー」。

### extract-powerwords

* **責務**: 変換済みテキストから候補抽出、カテゴリ付与、意味整形、例文 5 件生成を行う（**CLI の範囲外**）。
* **呼ぶ CLI**: なし（入力はファイル／テキスト。出力はレビュー用の候補表現）。
* **参照**: [functional-design.md](functional-design.md) の辞書エントリ要件・カテゴリ。

### review-candidates

* **責務**: HITL 用に候補一覧を提示し、承認可否を整理する（対話式を**前提にしない**運用でも、人間が判断できる形にまとめる）。
* **呼ぶ CLI**: 承認前は `register` しない。必要なら `pw show` で既存エントリ確認。
* **参照**: [requirements.md](requirements.md) §12（CLI 非対話）。

### register-approved

* **責務**: 承認済み候補を [functional-design.md](functional-design.md) の `pw register --input` 契約に沿った JSON にし、`register` / `register-batch` を呼ぶ。その後、方針に従い `embed` / `embed-all` を呼ぶ。
* **呼ぶ CLI**: `pw register` / `pw register-batch`、`pw embed` / `pw embed-all`。
* **参照**: [local-development.md](local-development.md) の最短フロー。

### search-powerwords

* **責務**: 検索要求に応じて `search keyword` / `search vector` / `search hybrid` / `search hybrid-rerank` 等を使い分ける（埋め込み未生成の vector 系は失敗しうるため、事前条件を確認する）。
* **呼ぶ CLI**: `pw search ...`、`pw show`、`pw similar` 等。
* **参照**: [functional-design.md](functional-design.md) の検索関連、[architecture.md](architecture.md) の検索まわり。

## 品質チェック（開発者・エージェント共通）

コマンド例は [local-development.md](local-development.md) および [development-guidelines.md](development-guidelines.md) の「イテレーション完了時の品質チェック」に従う。
