# データモデル

## 論理モデル

辞書エントリ・例文・カテゴリ・登録 JSON の意味論は **[functional-design.md](functional-design.md)** の「辞書エントリ要件」「例文要件」「CLI 入出力契約」を正とする。

## 永続化（SQLite）

アプリ本体のテーブル定義・マイグレーションの実装の正は **`apps/cli/src/db.ts`** である。

| テーブル | 役割 |
| --- | --- |
| `source_documents` | 変換元ファイルのメタデータと `converted_text_path` |
| `powerword_entries` | 辞書エントリ本体（`normalized_term` UNIQUE 等） |
| `powerword_examples` | 例文（`entry_id` 外部キー） |
| `powerword_embeddings` | 埋め込みベクトル BLOB とモデル名・次元（`entry_id` UNIQUE） |

## ベクトル検索（sqlite-vss）

CLI が保持する `powerword_embeddings` と対になる近傍検索用の仮想テーブルは、Python backend 側で **`sqlite-vss`** により構築する。実装の正は **`py/src/power_word_backend.py`**（例: `vss_powerword_embeddings`）。概要は [architecture.md](architecture.md) を参照。

## 関連型（TypeScript）

`RegisterEntryInput` 等の型は `apps/cli/src/types.ts` と [functional-design.md](functional-design.md) を整合させること。
