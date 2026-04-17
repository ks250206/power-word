# Glossary

## ドメイン用語

### パワーワード

研究計画書、申請書、提案書などで、重要性・独自性・実現可能性・波及効果・品位を短く印象づける語または短い句。

### 辞書エントリ

DB に格納される 1 件のパワーワード情報。`term`、`normalized_term`、`category`、意味、例文、`search_text` を持つ。

### 見出し語（正規化）

日本語テキストから候補を選ぶとき、辞書の見出しとして採用する**最小の自立語**（名詞・複合名詞・専門用語）。格助詞や関係表現を含む句はそのまま採用せず、中核語へ正規化する。判断基準は [functional-design.md](functional-design.md) の「パワーワード候補の抽出基準（見出し語）」。

### source_phrase（作業用）

抽出元テキストにあった**原文の句**を、レビューや候補リスト上でトレースするための任意ラベル。v1 の DB スキーマには含まれない。見出し語そのものは `normalized_term`（および `term`）に反映する。

### source document

変換元ファイル。PDF、DOCX、PPTX、XLSX、HTML、CSV、JSON、XML、TXT などを含む。

### converted text

MarkItDown により source document から生成された AI 可読テキスト。

### HITL

Human-in-the-loop。AI が整理した候補を、人間が登録前に確認して承認する工程。

### skill

AI エージェントが行う高レベル運用フロー。抽出、整理、承認準備、登録呼び出し、検索モード選択を担う。

### CLI

低レベルの確定操作層。変換、登録、埋め込み、検索、DB 点検を担う。

## モデル参照 URI（CLI・backend 定数の正）

* 埋め込み: `hf:Qwen/Qwen3-Embedding-0.6B-GGUF/Qwen3-Embedding-0.6B-Q8_0.gguf`
* クエリ拡張: `hf:tobil/qmd-query-expansion-1.7B-gguf/qmd-query-expansion-1.7B-q4_k_m.gguf`
* リランク: `hf:Voodisss/Qwen3-Reranker-0.6B-GGUF-llama_cpp/Qwen3-Reranker-0.6B-Q4_K_M.gguf`

## 固定カテゴリ

### `problem_setting`

課題設定、背景、現状認識、ボトルネック記述に使う語。

### `significance`

重要性、社会的意義、政策的意義、必要性を強める語。

### `novelty`

独創性、新規性、先導性、差別化を示す語。

### `objective`

目的、狙い、到達目標、達成対象を立てる語。

### `methodology`

方法、枠組み、研究戦略、アプローチを説明する語。

### `execution`

推進体制、実施体制、協働、運営、マネジメントに関する語。

### `feasibility`

実現可能性、妥当性、実行力、検証可能性を示す語。

### `impact`

成果、波及効果、寄与、展開可能性を示す語。

### `implementation`

実装、実用化、普及、標準化、社会実装を示す語。
