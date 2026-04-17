# Claude / Codex 向けメモ

このリポジトリは、研究計画書などから抽出した**パワーワード辞書**をローカルで登録・埋め込み・検索するための CLI（`pw`）と Python backend を含む。

## 目的の要約

* 辞書エントリの**抽出・カテゴリ・意味・例文の生成**は CLI ではなく **skills**（`skills/codex/*/SKILL.md`）で行う。
* **登録・埋め込み・検索**は必ず CLI を正規経路として使う。

## 標準フロー

1. `convert-source`: `pw convert` でソースを AI 可読テキストへ。
2. `extract-powerwords`: 変換テキストから候補を作る（CLI 外）。
3. `review-candidates`: 人間が承認するまで **register しない**（HITL）。
4. `register-approved`: 承認済みだけを JSON で `pw register` → 必要に応じ `pw embed`。
5. `search-powerwords`: `search keyword` / `vector` / `hybrid` / `hybrid-rerank` 等を用途で選択。

詳細・制約の SSOT は [docs/skills-spec.md](docs/skills-spec.md) と [docs/functional-design.md](docs/functional-design.md)。

## エージェント向けルール

* [AGENTS.md](AGENTS.md) の必須ルール（ドキュメント先行、用語は [docs/glossary.md](docs/glossary.md)、テスト方針など）に従う。
* DB を直接変更しない。承認前に `register` しない。

## CLI の呼び方（例）

ビルド後、リポジトリルートで:

```bash
pnpm run pw -- convert <file>
pnpm run pw -- register --input <json>
pnpm run pw -- search keyword "<query>"
```

手順の全体像は [docs/local-development.md](docs/local-development.md)。

## 品質チェック

TypeScript / Python の format・lint・test は [docs/development-guidelines.md](docs/development-guidelines.md) の「イテレーション完了時の品質チェック」に従う。
