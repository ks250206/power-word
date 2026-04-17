# パワーワード辞書構築・検索CLI 要件定義

* 作成者: ChatGPT 5.4 Thinking
* 作成日: 2026-04-17
* 想定読者: 開発者、AI エージェント運用者、将来の保守担当者
* ステータス: Draft

## この文書の位置づけ

このファイルは初期要件メモであり、実装時の SSOT は `docs/` 配下を正とする。文書間の読み順・優先順位は [docs/ssot-index.md](ssot-index.md) を参照。要件の確定内容は以下へ反映する。

* SSOT 一覧: [docs/ssot-index.md](ssot-index.md)
* 機能設計: [docs/functional-design.md](functional-design.md)
* データモデル: [docs/data-model.md](data-model.md)
* CLI 早見: [docs/cli-spec.md](cli-spec.md)
* Skills: [docs/skills-spec.md](skills-spec.md)
* テスト戦略: [docs/testing-strategy.md](testing-strategy.md)
* 技術仕様: [docs/architecture.md](architecture.md)
* リポジトリ構造: [docs/repository-structure.md](repository-structure.md)
* 開発ガイドライン: [docs/development-guidelines.md](development-guidelines.md)
* ローカル開発: [docs/local-development.md](local-development.md)
* 本番運用: [docs/production-operations.md](production-operations.md)
* 用語集: [docs/glossary.md](glossary.md)

## TL;DR

本システムは、申請書・研究計画書・実施計画書などの文書から、AI がパワーワード候補を抽出し、カテゴリ付与・意味記述・例文生成を行い、ローカルの SQLite + sqlite-vss に蓄積して再利用可能にするための CLI 基盤である。

ただし、AI が直接 DB を操作するのではなく、**skills が高レベルの抽出・レビュー・登録フローを担い、CLI は低レベルの機械操作を担う**。

人間利用者は原則として検索機能のみを利用し、登録系操作は AI が skills 経由で CLI を呼び出して実施する。

---

## 1. 目的

本システムの目的は、科研費申請書、研究計画書、プロジェクト実施計画書、提案書などから、再利用価値の高い「パワーワード」を辞書化し、執筆時に検索・参照できるようにすることである。

本システムは、文書全文を検索対象とする一般的な文書検索基盤ではない。一次入力は文書であるが、検索対象の主役は**抽出・整形後のパワーワード辞書エントリ**である。

### 1.1 本システムが解決する課題

* 申請書で使える強い表現を再利用したい
* 「独自性を強める語」「実現可能性を品よく書く語」などを目的別に引きたい
* AI に抽出させたいが、抽出結果をローカルに蓄積・検索したい
* AI エージェントが安全かつ再現可能な形で辞書を育てられるようにしたい

### 1.2 達成したい状態

* 文書を AI 可読なテキストへ正規化できる
* AI がパワーワード候補を抽出できる
* 人手確認後に辞書エントリとして登録できる
* 単語・カテゴリ・意味・例文に対してキーワード検索できる
* 単語・カテゴリ・意味・例文をベクトル化して意味検索できる
* クエリ拡張およびリランキングで検索品質を高められる

---

## 2. 用語定義

### 2.1 パワーワード

本システムにおけるパワーワードとは、科研費申請書・研究計画書・プロジェクト実施計画書・提案書などにおいて、研究や計画の本質を短く表現しつつ、重要性・独自性・実現性・波及効果・品位を印象づける語または短い句を指す。

テキストから候補を選び、辞書見出し語として登録する**抽出の決定方法**（自立語への正規化、助詞・関係表現を含む句の扱い、`normalized_term` と作業用 `source_phrase` の区別など）は [@docs/functional-design.md](functional-design.md) の「パワーワード候補の抽出基準（見出し語）」を正とする。

### 2.2 辞書エントリ

DB に格納される 1 件のパワーワード情報。少なくとも以下を含む。

* 単語
* 正規化単語
* カテゴリ
* 意味
* 例文 5 件
* 検索用連結テキスト

### 2.3 Skills

AI が本システムを使う際の高レベル運用手順。抽出・カテゴリ付与・例文生成・HITL 確認・登録判断などを担う。

### 2.4 CLI

低レベルの機械操作層。テキスト変換、登録、ベクトル化、検索、DB 点検などの確定操作を担う。

### 2.5 HITL

Human-in-the-loop。AI が抽出した候補を登録前に人間が確認・承認する工程。

---

## 3. システムの基本方針

### 3.1 基本思想

本システムは以下の 3 層で構成する。

1. **CLI**: 低レベルの機械操作層
2. **Skills**: AI が使う高レベルの運用フロー層
3. **Human**: 検索と最終確認を行う利用者

### 3.2 責務分担

#### CLI の責務

* ファイルを AI 可読テキストに変換する
* 承認済み辞書エントリを DB に登録する
* ベクトル化を実行する
* 検索を実行する
* DB の整合性確認を行う

#### CLI の非責務

* パワーワードの抽出判断
* カテゴリ推論
* 意味説明の作成
* 例文 5 件の生成
* 候補採否の判断

#### Skills の責務

* テキストからパワーワード候補を抽出する
* カテゴリ付与を行う
* 意味を整える
* 例文を 5 件生成する
* HITL 用に候補を整理して提示する
* 承認後に CLI を呼び出して登録する

#### 人間の責務

* 候補の採否を判断する
* 検索を行う
* 必要に応じて検索結果を執筆に利用する

### 3.3 人間向け / AI 向けの前提

本システムの CLI は、人間向けよりも **AI が壊れにくく操作できること** を優先する。

そのため、以下を原則とする。

* 1 コマンド 1 責務
* JSON 入出力を第一級で扱う
* 終了コードを安定させる
* エラー出力を構造化する
* 対話式入力には依存しない

---

## 4. スコープ

### 4.1 対象

* PDF
* DOCX
* PPTX
* XLSX
* HTML
* CSV
* JSON
* XML
* TXT
* その他 MarkItDown が扱える形式

### 4.2 初期リリースで実装するもの

* CLI によるファイル変換
* AI 可読テキストの一時保存
* skills ベースのパワーワード抽出フロー
* 承認済みエントリの登録
* ベクトル化
* キーワード検索
* ベクトル検索
* クエリ拡張
* リランキング
* SQLite + sqlite-vss による永続化
* AI 向け skills 一式
* Codex / Claude Code 向け運用ファイル
* テスト基盤

### 4.3 初期リリースで実装しないもの

* 文書全文検索基盤
* Web UI
* マルチユーザー対応
* 自動同期コネクタ
* クラウド常駐サーバ
* source excerpt の保存
* 人間向け対話的登録 UI

---

## 5. 入出力と処理フロー

### 5.1 全体フロー

1. AI が source ファイルを受け取る
2. skill が CLI の `convert` 系コマンドを呼び出す
3. MarkItDown によりファイルを AI 可読テキストへ変換し、`tmp/` に保存する
4. skill が変換テキストを読み、パワーワード候補を抽出する
5. skill が各候補にカテゴリ・意味・例文 5 件を付与する
6. skill が重複候補を整理する
7. 人間が候補を確認し、承認可否を決める
8. skill が承認済み候補を JSON 化する
9. skill が CLI の `register` 系コマンドを呼び出す
10. CLI が DB に登録する
11. skill が CLI の `embed` 系コマンドを呼び出す
12. CLI が埋め込み生成と sqlite-vss への登録を行う
13. 人間は検索コマンドを利用する

### 5.2 convert の位置づけ

convert は ingest ではなく、あくまで**原文書を AI 可読テキストに変換する前処理**である。

### 5.3 登録前確認

登録前に HITL を必須とする。AI は承認なしに辞書エントリを登録してはならない。

---

## 6. 技術スタック

### 6.1 言語

* TypeScript
* Python

### 6.2 ランタイム / パッケージ管理

* pnpm
* uv

### 6.3 文書変換

* MarkItDown

### 6.4 埋め込み・検索関連モデル

以下のモデルを採用する。

* 埋め込み: `hf:Qwen/Qwen3-Embedding-0.6B-GGUF/Qwen3-Embedding-0.6B-Q8_0.gguf`
* rerank: `Qwen3-Reranker-0.6B`
* クエリ拡張: `qmd-query-expansion-1.7B`

### 6.5 DB / インデックス

* SQLite
* sqlite-vss
* 通常 index

### 6.6 テスト / 品質

* vitest
* pytest
* oxfmt
* oxlint
* ruff
* ty

---

## 7. カテゴリ定義

カテゴリは、語の抽象意味分類ではなく、**執筆時の使用場面**を基準に固定する。

### 7.1 固定カテゴリ一覧

* `problem_setting`
* `significance`
* `novelty`
* `objective`
* `methodology`
* `execution`
* `feasibility`
* `impact`
* `implementation`

### 7.2 各カテゴリの意味

#### `problem_setting`

課題設定、背景、現状認識、ボトルネック記述に使う語。

#### `significance`

重要性、社会的意義、政策的意義、必要性を強める語。

#### `novelty`

独創性、新規性、先導性、差別化を示す語。

#### `objective`

目的、狙い、到達目標、達成対象を立てる語。

#### `methodology`

方法、枠組み、研究戦略、アプローチを説明する語。

#### `execution`

推進体制、実施体制、協働、運営、マネジメントに関する語。

#### `feasibility`

実現可能性、妥当性、実行力、検証可能性を示す語。

#### `impact`

成果、波及効果、寄与、展開可能性を示す語。

#### `implementation`

実装、実用化、普及、標準化、社会実装を示す語。

---

## 8. 重複統合ルール

### 8.1 同義語統合

同義語統合は行わず、**正規化一致のみ**で重複判定する。

### 8.2 正規化一致の考え方

以下のような正規化を想定する。

* 前後空白の除去
* 全角 / 半角の正規化
* Unicode 正規化
* 必要に応じた記号ゆれの吸収

### 8.3 既存語が存在する場合の扱い

同じ正規化単語が既に登録済みである場合、**最初の登録を維持**し、後続候補では上書きしない。

---

## 9. 例文生成要件

### 9.1 基本要件

各パワーワードについて、**申請書文脈で自然な例文を 5 文生成する**。

### 9.2 例文の文体要件

* 申請書・研究計画書に自然であること
* 硬めで品のある文体であること
* 誇大表現に寄りすぎないこと
* 単なる言い換えの反復にならないこと
* タイトルではなく本文文脈を基本とすること

### 9.3 例文のバリエーション要件

5 文はできるだけ以下の文脈に分散させる。

1. 背景
2. 重要性 / 意義
3. 独自性
4. 実施計画 / 方法
5. 波及効果 / 実装

---

## 10. データモデル要件

### 10.1 source_documents

変換元ファイルの管理情報。

保持項目例:

* id
* source_path
* original_filename
* checksum
* converted_text_path
* imported_at
* converter_name
* converter_version

### 10.2 powerword_entries

辞書エントリ本体。

保持項目例:

* id
* term
* normalized_term
* category
* meaning_summary
* meaning_detailed
* search_text
* source_document_id
* status
* created_at
* updated_at

### 10.3 powerword_examples

各エントリに紐づく例文 5 件。

保持項目例:

* id
* entry_id
* example_index
* sentence
* context_type
* created_at

### 10.4 powerword_embeddings

辞書エントリのベクトル情報。

保持項目例:

* entry_id
* embedding_model
* embedding_dim
* vector
* embedded_at

### 10.5 source excerpt

source excerpt は保存しない。

---

## 11. 検索要件

### 11.1 基本方針

検索対象は原文書ではなく、辞書エントリとする。

### 11.2 キーワード検索

キーワード検索は通常 index ベースで実装する。FTS5 は採用しない。

#### 検索対象フィールド

* term
* normalized_term
* category
* meaning_summary
* meaning_detailed
* examples.sentence
* search_text

### 11.3 ベクトル検索

単語、カテゴリ、意味、例文を連結した `search_text` を埋め込み対象とする。

### 11.4 クエリ拡張

検索時に `qmd-query-expansion-1.7B` を用いてクエリ拡張を行えるようにする。

### 11.5 リランキング

キーワード検索とベクトル検索の候補を統合した後、`Qwen3-Reranker-0.6B` により再順位付けできるようにする。

### 11.6 検索モード

* keyword
* vector
* hybrid
* hybrid-rerank

### 11.7 出力要件

検索結果には少なくとも以下を含める。

* entry_id
* term
* category
* meaning_summary
* example 1 件以上
* score

---

## 12. CLI 要件

### 12.1 基本方針

CLI は人間向けの快適さよりも、AI が skills 経由で安全かつ安定して呼び出せることを優先する。

### 12.2 コマンド分類

#### 人間向け公開コマンド

* `search keyword`
* `search vector`
* `search hybrid`
* `show`
* `similar`

#### AI 向け内部コマンド

* `convert`
* `register`
* `register-batch`
* `embed`
* `embed-all`
* `db doctor`
* `db stats`

### 12.3 想定コマンド例

```bash
pw convert <file>
pw register --input <json>
pw register-batch --input <json>
pw embed --entry-id <id>
pw embed-all
pw search keyword "<query>"
pw search vector "<query>"
pw search hybrid "<query>"
pw search hybrid-rerank "<query>"
pw show <entry-id>
pw similar <entry-id>
pw db doctor
pw db stats
```

### 12.4 入出力要件

* JSON 入出力をサポートする
* 終了コードを安定させる
* エラー理由を機械可読な形でも返せるようにする
* 登録は JSON 入力ベースとする
* 対話式入力を前提にしない

---

## 13. Skills 要件

### 13.1 基本方針

抽出は CLI で行わず、skills ベースで実施する。

### 13.2 必須 skills

* pw-convert-source
* pw-extract-powerwords
* pw-review-candidates
* pw-register-approved
* pw-search-powerwords

### 13.3 各 skill の責務

#### pw-convert-source

CLI を呼び出して source ファイルを AI 可読テキストへ変換する。

#### pw-extract-powerwords

変換済みテキストから候補抽出、カテゴリ付与、意味整形、例文 5 件生成を行う。

#### pw-review-candidates

HITL 用に候補一覧を提示し、承認可否を整理する。

#### pw-register-approved

承認済み候補を JSON 化し、CLI の register / embed を呼び出す。

#### pw-search-powerwords

検索要求に応じて keyword / vector / hybrid / rerank を使い分ける。

### 13.4 Skills が守るべき制約

* 承認前に register してはならない
* DB を直接更新してはならない
* CLI を正規の操作経路として用いる
* 重複登録ルールを順守する

---

## 14. Codex / Claude Code 連携要件

### 14.1 運用ファイル

以下を用意する。

* `AGENTS.md`（エージェント向けルール・イテレーション・プロジェクト要約の正）
* `CLAUDE.md`（`AGENTS.md` へのリンクのみ。Claude Code 等の探索用）
* `skills/codex/...`
* `skills/claude-code/...`

### 14.2 記述内容

* 本システムの目的
* AI が取るべき標準フロー
* register 前に HITL 必須であること
* 使用すべき CLI コマンド
* 生成する JSON の形式
* 検索時の推奨手順
* テスト・lint 実行手順

---

## 15. ディレクトリ構成要件

```text
project-root/
  apps/cli/src/ tests/
  py/src/ tests/
  docs/
    ssot-index.md
    functional-design.md
    data-model.md
    cli-spec.md
    skills-spec.md
    testing-strategy.md
    architecture.md
    repository-structure.md
    development-guidelines.md
    local-development.md
    production-operations.md
    glossary.md
    requirements.md
  steering/
    iterations/it-NN-<slug>/
  skills/codex/ ...  skills/claude-code/ ...
  tmp/  data/
  AGENTS.md  CLAUDE.md
  package.json  pnpm-workspace.yaml
  py/pyproject.toml  py/uv.lock
```

イテレーション記録はルート直下の `iterations/` ではなく **`steering/iterations/`** に置く。

---

## 16. 品質要件

### 16.1 開発方針

* テスト駆動開発を原則とする
* モックは極力使わない
* 実 DB、実ファイル、CLI を使った統合テストを重視する
* docs/ を SSOT とする
* 各実装単位は `steering/iterations/` に記録する

### 16.2 テスト

#### TypeScript

* vitest
* CLI 統合テスト
* DB リポジトリテスト
* 検索ロジックテスト

#### Python

* pytest
* MarkItDown 呼び出しラッパテスト
* 変換処理テスト
* サンプルファイル変換テスト

### 16.3 カバレッジ

* カバレッジ 80%以上を目標とする

### 16.4 静的解析・整形

* oxfmt
* oxlint
* ruff
* ty

---

## 17. 非機能要件

* ローカル完結で動作可能であること
* オフライン利用を基本とすること
* AI エージェントが安定して呼び出せること
* 冪等性を意識した登録設計であること
* ログと失敗理由を追跡できること
* DB 点検コマンドを持つこと
* 変換中間成果物を `tmp/` に残せること

---

## 18. 登録ポリシー

* AI は承認なしに辞書エントリを登録してはならない
* 同じ正規化単語が存在する場合は初回登録を維持する
* source excerpt は保存しない
* 同義語統合は正規化一致のみとする
* 登録後はベクトル化可能であること

---

## 19. 未確定事項

以下は本書時点では未確定であり、別途詰める。

* `register` が受け取る JSON の厳密スキーマ
* `convert` の厳密な出力形式
* `pw-review-candidates` の標準提示フォーマット
* 検索結果 JSON の厳密スキーマ
* 正規化処理の詳細ルール
* sqlite-vss の拡張導入方法と CI 上の取り扱い

---

## 20. 要件の中核文

本システムは、申請書・計画書等の文書を MarkItDown により AI 可読テキストへ正規化し、そこから skills によって抽出・生成したパワーワード辞書エントリを SQLite + sqlite-vss に蓄積する。検索対象は原文書ではなく辞書エントリとし、単語・カテゴリ・意味・例文に対してキーワード検索、ベクトル検索、クエリ拡張、およびリランキングを提供する。CLI は低レベルの実行基盤であり、登録系操作は AI が skills 経由で利用し、人間は主として検索と最終確認を行う。
