---
name: pw-extract-powerwords
description: 【軽量リストのみ】候補の抽出。フルJSONはユーザー第1確認後。register禁止。
---

# pw-extract-powerwords

> **この skill の出口は「軽量リスト」が主。** `pw register` の完全な JSON（例文 5 件まで含む）は**ここではまとめない**。まずユーザーに候補の値・語の一覧を見せ、どれを進めるか聞いてから、詳細化は `pw-review-candidates` 側と分担する（[skills/README.md](../../../skills/README.md)）。

## 目的

`pw-convert-source` で得た変換済みテキストを入力に、パワーワード**候補**を列挙する。CLI は呼ばない（CLI は候補抽出を担わない）。

## 手順

1. 変換済みテキストを読む。
2. [functional-design.md](../../../docs/functional-design.md) のカテゴリ一覧を参照し、**候補ごとに**少なくとも次を含む**軽量の表またはリスト**を作る（例: `term` 案 / 案カテゴリ / 一行メモ）。**この時点では `register` 用の完全 JSON にしない。**
3. ユーザーに **「こういう候補の値があります。どれを詳細化して登録候補に進めますか／除外しますか」** と提示し、**返答を待つ**（HITL 第 1 確認）。
4. ユーザーから進める指示が出るまで、**フル JSON への組み立てに進まない**（組み立ては `pw-review-candidates` で行う）。

## 守ること

* 抽出の直後に `register` しない。
* いきなりフル JSON を作ってユーザーに提示しない（**必ず軽量リスト → ユーザー確認**を先にする）。
* 必要なら `pnpm exec -- pw search keyword "..."` で既存語を確認する。

## 参照

* [docs/skills-spec.md](../../../docs/skills-spec.md)
* [docs/glossary.md](../../../docs/glossary.md)
