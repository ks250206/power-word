---
name: pw-register-approved
description: 【HITL最終OK後のみ】pw-review-candidatesで確定したJSONをregister（自動で埋め込みまで実行）。
---

# pw-register-approved

> **前提（必読）**: 入力は **`pw-review-candidates` で「第 2 確認（最終・登録してよいか）」まで得た JSON** のみ。軽量リストの段階や、最終 OK 前の JSON をそのまま流してはならない（[skills/README.md](../../../skills/README.md)）。

## 目的

ユーザーが**最終確認で OK した** JSON をそのまま CLI に渡し、登録する（**`register` / `register-batch` 成功時に CLI が自動でベクトル化**する）。

## 手順

1. 最終 OK 済みの JSON をそのまま使う（`source_document_id` は `convert` 結果と一致させる）。
2. `pnpm exec -- pw register --input <path>` または `register-batch` を実行する。stdout の JSON に **`embedding`** が含まれ、ベクトルが `powerword_embeddings` / vss に入る。
3. 埋め込みが失敗した・旧データのバックフィルが必要な場合のみ、`pnpm exec -- pw embed --entry-id <id>` または `embed-all` を追加で実行する。

## 守ること

* 未承認候補を登録しない。
* SQLite を直接更新しない。

## 参照

* [docs/skills-spec.md](../../../docs/skills-spec.md)
* [docs/local-development.md](../../../docs/local-development.md)
