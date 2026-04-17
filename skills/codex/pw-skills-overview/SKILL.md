---
name: pw-skills-overview
description: power-word の skills 全体像、各 skill の役割、HITL を含む標準フロー、どの skill をいつ使うかを最初に把握するときに使う。
---

# pw-skills-overview

> **目的**: 個別 skill を実行する前に、power-word の skills 全体像と使い分けを短時間で把握する。**登録前の HITL を飛ばさない**ことを最優先で確認する。

## いつ使うか

* このリポジトリの skills が何をするかを最初に理解したいとき
* どの skill から始めればよいか迷っているとき
* `pw-convert-source` から `pw-register-approved` までの流れを AI に再確認させたいとき
* 既存 skill を追加・改名する前に、現行の構成を整理したいとき

## 最初に読むもの

1. [skills/README.md](../../../skills/README.md)
2. [docs/skills-spec.md](../../../docs/skills-spec.md)
3. 必要に応じて各 `skills/codex/<name>/SKILL.md`

## 把握すべき全体像

### 標準フロー

1. `pw-convert-source`
2. `pw-extract-powerwords`
3. **HITL-1** 候補リスト確認
4. `pw-review-candidates`
5. **HITL-2** 登録直前確認
6. `pw-register-approved`
7. `pw-search-powerwords`

### 各 skill の役割

* `pw-convert-source`: ソースを CLI の `pw convert` で AI 可読テキストへ変換する
* `pw-extract-powerwords`: 変換済みテキストから軽量な候補リストを作る
* `pw-review-candidates`: 候補の絞り込みと登録用 JSON の最終確認を行う
* `pw-register-approved`: 最終承認済み JSON だけを `pw register` / `register-batch` に渡す
* `pw-search-powerwords`: keyword / vector / hybrid / hybrid-rerank を使い分けて検索する

## 必ず守ること

* **`register` の前に HITL を二段入れる**
* **DB を直接更新しない**
* **CLI を正規経路として使う**
* 実データや機密はコミットしない

## 命名の見方

* ship する skill は **`pw-` 接頭辞**で揃える
* 標準パイプライン skill も補助 skill も同じ規則に従う
* 例: `pw-convert-source`, `pw-skills-overview`, `pw-hitl-check`

## 次の行動

* 実際に変換から始めるなら `pw-convert-source`
* 既に変換済みテキストがあるなら `pw-extract-powerwords`
* 登録候補の確認段階なら `pw-review-candidates`
* 登録直前なら `pw-register-approved`
* 検索や既存語の確認なら `pw-search-powerwords`
