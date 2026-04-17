---
name: pw-review-candidates
description: 【HITL×2】リスト確認→詳細JSON→最終OKまで。registerは最後OK後のみ。
---

# pw-review-candidates

> **HITL は二段階。**（1）軽量リストへのユーザー反応の整理（2）フル JSON の**最終確認**まで担う。いずれの段階でも **`pw register` / `embed` を実行しない**（[skills/README.md](../../../skills/README.md)）。

## 目的

`pw-extract-powerwords` の**軽量リスト**とユーザー指示を受けて、登録可能な**詳細 JSON** を組み立て、**最終的にユーザーが登録してよいと言うまで** CLI を呼ばない。

## 手順

1. **第 1 確認の整理**（`pw-extract-powerwords` 直後）: ユーザーが「どの候補を進める／除外する」か返した内容を、次の工程に使えるよう整理する。
2. **詳細 JSON の組み立て**: 進める候補だけ、[functional-design.md](../../../docs/functional-design.md) の `pw register --input` 契約に沿って **1 エントリごとの完全な JSON**（または `register-batch` 用配列）を組み立てる。
3. **第 2 確認（最終）**: 組み立てた JSON（または同等に読める表）をユーザーに見せ、**「この内容で `register` / `register-batch` してよいか」** を明示的に確認する。**最終 OK が出るまで CLI を呼ばない。**
4. 既存語との重複が論点になる場合、`pnpm exec -- pw search keyword "<語>"` や `pw show <entry-id>` で確認する。

## 守ること

* 最終 OK の前に `register` / `embed` しない。
* DB を直接編集しない。

## 参照

* [docs/skills-spec.md](../../../docs/skills-spec.md)
* [docs/requirements.md](../../../docs/requirements.md) §12
