---
name: review-candidates
description: HITL 向けに候補一覧を提示し、承認・却下を整理する（register は承認後のみ）。
---

# review-candidates

## 目的

`extract-powerwords` の出力を人間が判断できる形で提示し、登録してよい候補と却下理由を整理する。対話式入力を前提にしない。

## 手順

1. 候補を表形式または箇条書きで提示する（語・カテゴリ・要約・懸念点）。
2. 人間の承認を得るまで `register` / `embed` を実行しない。
3. 既存語との重複が論点になる場合、`pnpm run pw -- search keyword "<語>"` や `pw show <entry-id>` で確認する。

## 守ること

* 承認前に `register` しない。
* DB を直接編集しない。

## 参照

* [docs/skills-spec.md](../../../docs/skills-spec.md)
* [docs/requirements.md](../../../docs/requirements.md) §12
