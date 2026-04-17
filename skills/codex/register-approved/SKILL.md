---
name: register-approved
description: 承認済み候補を JSON にし、pw register / embed を順に呼ぶ。
---

# register-approved

## 目的

HITL で承認された候補だけを、[functional-design.md](../../../docs/functional-design.md) の `pw register --input` 契約に合わせた JSON にし、CLI で登録・埋め込みする。

## 手順

1. 承認済み候補ごとに JSON を組み立てる（`source_document_id` は `convert` 結果と一致させる）。
2. `pnpm run pw -- register --input <path>` または `register-batch` を実行する。
3. ベクトル検索を使う場合は、対象エントリについて `pnpm run pw -- embed --entry-id <id>` または `embed-all` を実行する。

## 守ること

* 未承認候補を登録しない。
* SQLite を直接更新しない。

## 参照

* [docs/skills-spec.md](../../../docs/skills-spec.md)
* [docs/local-development.md](../../../docs/local-development.md)
