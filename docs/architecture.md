# Architecture

## 概要

本システムは、TypeScript 製 CLI、Python 製文書変換層、SQLite ベースの永続化層、AI skills による運用層で構成する。

## レイヤ構成

### 1. Human / Agent layer

* 人間は主に検索と最終承認を行う。
* AI エージェントは skills を介して CLI を呼び出す。
* DB への直接更新は禁止する。

### 2. Skill layer

* 高レベルの抽出・レビュー・登録フローを担う。
* register 前の HITL を強制する。
* CLI の入出力 JSON を正規経路として扱う。

### 3. CLI layer

* コマンド単位で責務を分離した機械操作層。
* 安定した終了コードと構造化エラーを提供する。
* 人間向け UX より自動化耐性を優先する。

### 4. Conversion layer

* Python から MarkItDown を呼び出し、source 文書を AI 可読テキストへ変換する。
* 変換結果は `tmp/converted/` に残せるようにする。

### 5. Persistence / retrieval layer

* SQLite にメタデータと辞書エントリを保存する。
* sqlite-vss にベクトルを保存する。
* 通常 index によるキーワード検索を提供する。

## 技術選定

### 言語とランタイム

* TypeScript
* Python
* `pnpm`
* `uv`

### 文書変換

* MarkItDown

### モデル

* 埋め込み: `embeddinggemma-300M`
* クエリ拡張: `qmd-query-expansion-1.7B`
* リランキング: `Qwen3-Reranker-0.6B`

### DB

* SQLite
* sqlite-vss

## データフロー

1. source ファイルを受け取る。
2. `convert` が AI 可読テキストを生成する。
3. skill が候補抽出、カテゴリ付与、意味整形、例文生成を行う。
4. HITL 後に `register` 系コマンドで永続化する。
5. `embed` 系コマンドで `search_text` を埋め込む。
6. `search` 系コマンドで検索する。

## 設計原則

* ローカル完結を前提とする。
* オフライン利用を基本とする。
* 冪等性を意識して同一 `normalized_term` の上書きを避ける。
* source excerpt は保存しない。
* CLI は非対話式を前提とする。

## 残課題

* sqlite-vss の導入手順と CI 上の扱い
* モデル配布方法
* 検索統合時のスコアリング詳細
