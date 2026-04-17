# Architecture

## 概要

本システムは、TypeScript 製 CLI、Python 製文書変換 / ML backend、SQLite ベースの永続化層、AI skills による運用層で構成する。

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
* 公開 CLI の唯一の入口とする。

### 4. Python backend layer

* Python から MarkItDown を呼び出し、source 文書を AI 可読テキストへ変換する。
* embedding / query expansion / rerank などのローカル ML 実行を担う。
* TypeScript CLI から subprocess 経由で呼び出す。
* GGUF モデルは Hugging Face から初回実行時に取得する。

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

* 埋め込み: `hf:Qwen/Qwen3-Embedding-0.6B-GGUF/Qwen3-Embedding-0.6B-Q8_0.gguf`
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

## v1 の実装分割

### 完成対象

* TypeScript CLI の入口
* SQLite 自動初期化
* `convert → register → embed → vector/hybrid/hybrid-rerank search` の縦スライス（`hybrid-rerank` はクエリ拡張・リランクを Python backend で実行）

### 後続対象

* score 融合の改善（keyword / vector / rerank の重みや候補数）

## 設計原則

* ローカル完結を前提とする。
* オフライン利用を基本とする。
* 冪等性を意識して同一 `normalized_term` の上書きを避ける。
* source excerpt は保存しない。
* CLI は非対話式を前提とする。
* DB は必要コマンド実行時に自動初期化する。
* モデルは初回利用時に自動ダウンロードし、`data/models/` に保持する。

## 残課題

* sqlite-vss の導入手順と CI 上の扱い
* モデル配布方法
* 検索統合時のスコアリング詳細
