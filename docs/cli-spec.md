# CLI 仕様早見（`pw`）

## 位置づけ

サブコマンドの**入出力フィールド・JSON 形・エラー意味**の契約は **[functional-design.md](functional-design.md)** の「CLI 入出力契約」を正とする。本書は一覧と用途の整理にとどめる。

## コマンド一覧

| 領域 | コマンド | 備考 |
| --- | --- | --- |
| 文書 | `pw convert <file>` | stdout は JSON。本文は `tmp/converted/` 等 |
| 登録 | `pw register --input <json>` | 1 エントリ |
| 登録 | `pw register-batch --input <json>` | 配列 |
| 埋め込み | `pw embed --entry-id <id>` | Python backend 経由 |
| 埋め込み | `pw embed-all` | 同上 |
| 検索 | `pw search keyword "<query>"` | `[--json] [--limit <n>]`（1–500。省略時は全件） |
| 検索 | `pw search vector "<query>"` | `[--json] [--limit <n>]`（省略時は既定 10 件） |
| 検索 | `pw search hybrid "<query>"` | `[--json] [--limit <n>]` |
| 検索 | `pw search hybrid-rerank "<query>"` | `[--json] [--no-expand] [--limit <n>]` |
| 参照 | `pw show <entry-id>` | `[--json]`（1 エントリの全文。詳細は functional-design） |
| 参照 | `pw similar <entry-id>` | `[--json] [--limit <n>]`（省略時は既定 10 件） |
| 統計 | `pw stats` | カテゴリ別件数。先頭に `PW_ROOT` / DB パス。`[--json]` |
| DB | `pw db doctor` | JSON |
| DB | `pw db stats` | JSON |

多くのサブコマンドは **`--json`** で機械可読出力に切り替わる（人間向けテキストが既定）。

## 実装の正

コマンド分岐の実装は **`apps/cli/src/cli.ts`**。利用例は [local-development.md](local-development.md)。
