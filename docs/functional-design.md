# Functional Design

## 目的

本システムは、申請書・研究計画書・実施計画書などから抽出したパワーワード辞書エントリを、ローカルで登録・ベクトル化・検索できるようにする。

検索対象は原文書全文ではなく、抽出済みの辞書エントリである。

## システム境界

### CLI が担うこと

* source ファイルを AI 可読テキストへ変換する
* 承認済み辞書エントリを JSON 入力で登録する
* 埋め込み生成とベクトル格納を実行する
* キーワード検索 / ベクトル検索 / ハイブリッド検索を提供する
* DB 整合性確認と統計取得を行う

### CLI が担わないこと

* パワーワード候補の抽出判断
* カテゴリ推論
* 意味説明の生成
* 例文 5 件の生成
* 候補採否の最終判断

### skills が担うこと

* 変換済みテキストから候補を抽出する
* カテゴリ、意味、例文 5 件を整える
* HITL 用に候補を提示し、承認可否を整理する
* 承認済み候補を CLI の `register` / `embed` に渡す
* 検索要求に応じて適切な検索モードを選ぶ

## 基本フロー

1. skill が source ファイルを受け取る。
2. skill が `pw convert <file>` を呼び、AI 可読テキストを `tmp/converted/` に保存する。
3. skill が変換済みテキストから候補を抽出する。
4. skill がカテゴリ、意味、例文 5 件を生成する。
5. 人間が候補を確認し、登録可否を判断する。
6. skill が承認済み候補を JSON 化して `pw register` または `pw register-batch` に渡す。
7. skill が `pw embed` または `pw embed-all` を呼ぶ。
8. 人間または skill が `pw search ...` / `pw show` / `pw similar` を使う。

## 辞書エントリ要件

1 件の辞書エントリは少なくとも以下を持つ。

* `term`
* `normalized_term`
* `category`
* `meaning_summary`
* `meaning_detailed`
* 例文 5 件
* `search_text`

## カテゴリ

固定カテゴリは以下とする。

* `problem_setting`
* `significance`
* `novelty`
* `objective`
* `methodology`
* `execution`
* `feasibility`
* `impact`
* `implementation`

カテゴリの意味は [@docs/glossary.md](glossary.md) を参照する。

## 登録ポリシー

* register 前に HITL を必須とする。
* 同義語統合は行わず、`normalized_term` 一致のみを重複判定に使う。
* 同じ `normalized_term` が既に存在する場合は、初回登録を維持して上書きしない。
* source excerpt は保存しない。

## 例文要件

* 各パワーワードにつき 5 文を生成する。
* 申請書・研究計画書に自然な硬めの文体とする。
* 誇大表現に寄り過ぎない。
* 可能な範囲で以下の文脈に分散する。

1. 背景
2. 重要性 / 意義
3. 独自性
4. 実施計画 / 方法
5. 波及効果 / 実装

## 検索機能

### 検索モード

* `keyword`
* `vector`
* `hybrid`
* `hybrid-rerank`

### 検索結果の最小出力

* `entry_id`
* `term`
* `category`
* `meaning_summary`
* 例文 1 件以上
* `score`

## 未確定事項

以下は本書では枠組みのみを定め、厳密スキーマは別途詰める。

* `register` 入力 JSON の完全スキーマ
* `convert` の厳密出力形式
* review 表示フォーマット
* 検索結果 JSON スキーマ
