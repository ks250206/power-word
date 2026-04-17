# Claude / Codex 向けメモ

このリポジトリは、研究計画書などから抽出した**パワーワード辞書**をローカルで登録・埋め込み・検索するための CLI（`pw`）と Python backend を含む。

## 目的の要約

* 辞書エントリの**抽出・カテゴリ・意味・例文の生成**は CLI ではなく **skills**（`skills/codex/*/SKILL.md`）で行う。
* **登録・埋め込み・検索**は必ず CLI を正規経路として使う。

## 標準フロー

1. `convert-source`: `pw convert` でソースを AI 可読テキストへ。
2. `extract-powerwords`: 変換テキストから**複数候補の軽量リスト**を出す（CLI 外）。**いきなりフル JSON にしない。**
3. **HITL（第 1）**: ユーザーに「候補の値がある。どれを詳細化して登録に進めるか」を確認し、返答を待つ。
4. `review-candidates`: 指示に従い**登録用 JSON を組み立て**、**HITL（第 2）**で「この内容で register してよいか」最終確認。**最終 OK まで register しない。**
5. `register-approved`: **最終 OK 済み** JSON だけを `pw register` / **`register-batch`**（**成功時に CLI が自動で埋め込み**。補助で `pw embed` / `embed-all`）。
6. `search-powerwords`: `search keyword` / `vector` / `hybrid` / `hybrid-rerank` 等を用途で選択。

詳細・制約の SSOT は [docs/skills-spec.md](docs/skills-spec.md) と [docs/functional-design.md](docs/functional-design.md)。

## エージェント向けルール

* [AGENTS.md](AGENTS.md) の必須ルール（ドキュメント先行、用語は [docs/glossary.md](docs/glossary.md)、テスト方針など）に従う。
* DB を直接変更しない。承認前に `register` しない。
* 実申請の本文・実ファイルパス・機密をリポジトリにコミットしない（[README.md](README.md) の「機密情報とコミット」）。

## CLI の呼び方（例）

ビルド後、リポジトリルートで:

```bash
pnpm exec -- pw convert <file>
pnpm exec -- pw register --input <json>
pnpm exec -- pw search keyword "<query>"
```

手順の全体像は [docs/local-development.md](docs/local-development.md)。

## 品質チェック

TypeScript / Python の format・lint・test は [docs/development-guidelines.md](docs/development-guidelines.md) の「イテレーション完了時の品質チェック」に従う。
