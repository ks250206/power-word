# skills（Codex / Claude Code）

このディレクトリは、エージェントが CLI（`pw`）を**正規経路**で使うための手順書です。

## 登録フローと HITL（必ず読む）

**`pw register` / `register-batch` より前に、人間の確認（HITL）を二段踏む。** いきなりフル JSON を作らず、**まず軽い候補リスト**を見せ、ユーザー指示のあとに**登録用 JSON を組み立て**、**最後にもう一度 OK** を取る。

```text
pw-convert-source
    → pw-extract-powerwords（出力は軽量リストが主）
    → 【HITL-1】ユーザーに「候補の値・どう進めるか」確認
    → 詳細 JSON を組み立てる（pw-review-candidates 内の作業）
    → 【HITL-2】ユーザーに「この JSON で register してよいか」最終確認
    → pw-register-approved（CLI：`register` が登録＋自動埋め込み）
    → pw-search-powerwords（必要なら手動 `embed` は補助のみ）
```

* **HITL を飛ばして `register` してはならない**（[docs/skills-spec.md](../docs/skills-spec.md)）。
* 本文・詳細制約は各 `skills/codex/<name>/SKILL.md` の**先頭ブロック**と [docs/skills-spec.md](../docs/skills-spec.md) を正とする。

## ディレクトリ

| パス | 内容 |
| --- | --- |
| `codex/<name>/SKILL.md` | 実行手順の**本文**（HITL を冒頭で明示） |
| `claude-code/<name>/SKILL.md` | `codex` 側への参照（重複を避ける） |

Codex / Claude Code が実際に読む **`.agents/skills/` や `.claude/skills/` への配置**は、**`pw skills link --agent <claude|codex|all>`** が利用できます。既定では `power-word` リポジトリ自身へ張り、**`--target <project-dir>`** で別プロジェクト、**`--global`** でホーム配下（Codex=`~/.agents/skills`, Claude=`~/.claude/skills`）を対象にできます。状態は `pw skills status ...`、解除は `pw skills unlink ...`。

## 標準 skill

* `pw-convert-source`: ソースファイルを `pw convert` で AI 可読テキストにする
* `pw-extract-powerwords`: 変換テキストから候補の軽量リストを抽出する
* `pw-review-candidates`: 候補の絞り込みと登録用 JSON の最終確認を行う
* `pw-register-approved`: 最終承認済み JSON だけを `pw register` / `register-batch` する
* `pw-search-powerwords`: 既存辞書を keyword / vector / hybrid / hybrid-rerank で検索する

## 補助 skill

標準パイプラインとは別に、全体像を最初に把握するための補助 skill を追加してよい。

* `pw-skills-overview`: skills 全体像、HITL、各 skill の役割、次に使うべき skill を案内する

## 命名方針

* ship する skill 名は原則として **`pw-` 接頭辞**を付ける
* 例: `pw-convert-source`, `pw-skills-overview`
* Codex / Claude Code で同じ skill 名を使い、本文差分だけを各ディレクトリ配下で吸収する
