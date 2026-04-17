---
name: extract-powerwords
description: 変換済みテキストからパワーワード候補を抽出し、カテゴリ・意味・例文を整える（CLI の外で行う）。
---

# extract-powerwords

## 目的

`convert-source` で得た変換済みテキストを入力に、パワーワード候補、カテゴリ、意味説明、例文 5 件、`search_text` を整える。CLI は呼ばない（CLI は候補抽出を担わない）。

## 手順

1. 変換済みテキストを読む。
2. [functional-design.md](../../../docs/functional-design.md) の辞書エントリ要件・カテゴリ一覧に沿って候補を列挙する。
3. 各候補について `normalized_term` の重複方針（既存エントリとの衝突）を意識する。必要なら `pnpm run pw -- search keyword "..."` で既存語を確認する。

## 守ること

* 承認前に `register` しない。
* 出力は後続の `review-candidates` がそのままレビューできる形（一覧・根拠が追えること）にする。

## 参照

* [docs/skills-spec.md](../../../docs/skills-spec.md)
* [docs/glossary.md](../../../docs/glossary.md)
