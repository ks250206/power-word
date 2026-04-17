# Functional Design

文書間の役割分担は [ssot-index.md](ssot-index.md) を参照。

## 目的

本システムは、申請書・研究計画書・実施計画書などから抽出したパワーワード辞書エントリを、ローカルで登録・ベクトル化・検索できるようにする。

検索対象は原文書全文ではなく、抽出済みの辞書エントリである。

## システム境界

### CLI が担うこと

* source ファイルを AI 可読テキストへ変換する
* 承認済み辞書エントリを JSON 入力で登録する
* 埋め込み生成とベクトル格納を実行する
* キーワード検索を提供し、ベクトル検索系の拡張点を維持する
* DB 整合性確認と統計取得を行う

### CLI が担わないこと

* パワーワード候補の抽出判断
* カテゴリ推論
* 意味説明の生成
* 例文 5 件の生成
* 候補採否の最終判断

### skills が担うこと

各 skill のパスと制約の一覧は [skills-spec.md](skills-spec.md) を参照。

* 変換済みテキストから候補を抽出する（判断基準は本書「パワーワード候補の抽出基準（見出し語）」の節）
* カテゴリ、意味、例文 5 件を整える
* HITL 用に候補を提示し、承認可否を整理する
* 承認済み候補を CLI の `register` / `register-batch` に渡す（登録後の埋め込みは CLI が自動実行。手動の `embed` は補助用）
* 検索要求に応じて適切な検索モードを選ぶ

## 基本フロー

1. skill が source ファイルを受け取る。
2. skill が `pw convert <file>` を呼び、AI 可読テキストを `tmp/converted/` に保存する。
3. skill が変換済みテキストから**複数の**候補を**軽量リスト**として示す（この時点で登録用フル JSON にしない）。
4. 人間がリストを見て、どの候補を詳細化するか指示する（**HITL 第 1 確認**）。
5. skill が指示に従い各候補についてカテゴリ、意味、例文 5 件を含む**登録用 JSON** を組み立て、人間が**登録してよいか最終確認**する（**HITL 第 2 確認**。CLI は対話しない）。
6. skill が**最終 OK 済み**候補のみを `pw register` または `pw register-batch` に渡す（**成功時、CLI が続けてベクトル化**する。バッチは全件登録後に `embed-all` を一度実行）。
7. 人間または skill が `pw search ...` / `pw show` / `pw similar` を使う。

## v1 実装スコープ

初回実装で完成対象とするのは以下とする。

* `convert`
* `register`
* `register-batch`
* `embed`
* `embed-all`
* `search keyword`
* `search vector`
* `search hybrid`
* `search hybrid-rerank`
* `show`
* `similar`
* `db doctor`
* `db stats`
* `skills link` / `skills unlink` / `skills status`（エージェント用 skill のシンボリックリンク。DB を使わない）

## 辞書エントリ要件

1 件の辞書エントリは少なくとも以下を持つ。

* `term`
* `normalized_term`
* `category`
* `meaning_summary`
* `meaning_detailed`
* 例文 5 件
* `search_text`

## パワーワード候補の抽出基準（見出し語）

日本語テキストから辞書見出し語として登録可能な候補を選ぶときの**判断基準**である。抽出は CLI ではなく skills（主に `pw-extract-powerwords`）が担う。本節はその**決定方法**を正とする。

### 目的

* 抽出結果は、後から辞書の見出し語として**再利用**できること。
* 文脈に依存する説明句ではなく、**自立した名詞・複合名詞・専門用語**を得ること。

### 採用の原則

* **単独で意味が立つ**名詞・複合名詞・専門用語のみを採用する。
* **格助詞**（例: が・を・に・で・へ・と・から・まで・より・の）や、**関係表現**を含む句を、そのまま見出し語として採用しない。
* 次に当てはまる**関係句**は、原則として句全体を見出し語にしない。
  * 「における」「による」「に対する」「に関する」「に基づく」「に伴う」「を用いた」「を介した」「としての」など、文脈・修飾関係を示す表現を含むもの。
* ただし、句の内部に**自立した中核名詞・複合名詞**がある場合は、関係表現を取り除き、**中核語へ正規化**したうえで採用する。
* **単なる説明句、評価句、動作句、文脈依存句**は除外する。

### 出力・正規化の方針

* 句全体をそのまま辞書に載せるのではなく、**見出し語として最適な最小の自立語**へ正規化する。
* 登録 JSON では、重複判定の正は **`normalized_term`**、表示用は **`term`** とする（[登録ポリシー](#登録ポリシー)どおり）。
* 原文にあった表現をトレースしたい場合、作業上 **`source_phrase`**（抽出元の句・原文の言い回し）と **`normalized_term`**（採用する見出し語）を**並記してよい**（レビュー用・候補リスト用）。**v1 の SQLite スキーマおよび `pw register` 契約に `source_phrase` 列はない**ため、DB に保存する必須フィールドではない。将来、任意メタとして持たせる場合は [data-model.md](data-model.md) 等で別途拡張する。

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
* 重複時は終了コード 0 で `skipped_duplicate` を返し、冪等操作として扱う。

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

### `context_type`

例文の `context_type` は以下の固定 enum を必須とする。

* `background`
* `significance`
* `novelty`
* `methodology`
* `impact`

## 検索機能

### 検索モード

* `keyword`
* `vector`
* `hybrid`
* `hybrid-rerank`

### 各モードの意味

* `keyword`: 通常 index ベースで `search_text` と主要列を検索する（語句の**文字列としての一致・部分一致**に近いスコアリング）。例: クエリ「電池」は、用語が「次世代蓄電池」でも `search_text` 等に「電池」が含まれればヒットしうる。
* `vector`: クエリを埋め込み化し、sqlite-vss の**意味的な近傍**（ベクトル距離）だけを返す。各エントリは **ベクトルが vss に載ったものだけ**が対象（通常は `register` / `register-batch` 直後の自動埋め込み、または手動の `embed` / `embed-all`）。未埋め込みのエントリはインデックスに無いためヒットしない。vss にベクトルが **1 件も無い**場合は **0 件**を返し、エラーにしない（CLI は空インデックスである旨をテキスト出力で示す）。
* **keyword と vector の結果が一致しないこと**は普通にある。前者は字面、後者は埋め込み済みかつ意味的近さなので、「keyword では出るのに vector では出ない」の典型は **埋め込みがまだ無い（旧データ・登録失敗後など）**か、意味的に近傍に入らない場合である。
* `hybrid`: keyword と vector の候補を **entry_id で統合**し、**脚ごとにスコアを正規化したうえで重み付き和**として並べ替える（キーワード脚・ベクトル脚の生スケールが異なるため、生の足し算はしない）。
* `hybrid-rerank`: keyword と vector の候補を **`hybrid` と同じ統合（正規化＋重み付き和）**でマージしたうえで、`search_text` を文書とし Qwen3-Reranker（GGUF）で再順位付けする。ベクトル検索脚は既定でクエリ拡張モデル（`qmd-query-expansion-1.7B` の GGUF）から得た `vec:` 行を用いる。`--no-expand` で拡張をスキップし、元クエリと同じ脚にする。

### `hybrid` / `hybrid-rerank`（リランク前）の統合スコア

* キーワード脚の結果集合について `K_max = max(各 score)`、ベクトル脚について `V_max = max(各 score)` とする。該当脚に行が無い、または最大が 0 のときは除算を避けるため **`K_max` または `V_max` を 1 とみなす**。
* 各エントリについて `kw_norm = (キーワード脚の score または 0) / K_max`、`vec_norm = (ベクトル脚の score または 0) / V_max`。
* **最終 `score`（リランク前）**は `0.5 * kw_norm + 0.5 * vec_norm`（キーワードとベクトルを**等重み**。CLI フラグでの変更は現状なし）。
* 同一 `entry_id` に両脚があるときは表示用行はキーワード脚の `term` 等を優先する（従来どおり）。

### 検索の件数 `--limit <n>`

* `pw search keyword|vector|hybrid|hybrid-rerank` および `pw similar` に任意で **`--limit <n>`** を付けられる。`n` は **1 以上 500 以下の整数**とする。
* **省略時の既定（後方互換）**:
  * `keyword`: スコア順の**全件**（SQL に `LIMIT` を付けない）。
  * `vector` / `similar`: Python バックエンドの既定 **10 件**。
  * `hybrid` / `hybrid-rerank`: keyword 脚は全件、vector 脚は既定 10 件。マージ（および hybrid-rerank のリランク）**後**は件数を切らない。
* **`--limit` を付けた場合**: 各脚で必要なら `n` 件に絞り、**最終的な並びの先頭 `n` 件**だけを返す（`hybrid` / `hybrid-rerank` はマージまたはリランク後にスライス）。
* フラグの順序は `--json` / `--no-expand` と同様、クエリまたは entry-id の**後**に置く。

### 検索結果の最小出力

* `entry_id`
* `term`
* `category`
* `meaning_summary`
* 例文 1 件以上
* `score`

### 出力形式

* デフォルト出力は人間向けテキストとする。
* `--json` 指定時のみ機械可読 JSON を返す。
* **`pw search vector` の `--json` のみ**: トップレベルが **配列ではなく**オブジェクトとする。`results`（検索行の配列）と `vector_index_size`（vss インデックスに載っているベクトル件数。0 なら `embed-all` 未実行に近い）を含む。`keyword` / `hybrid` 等の `--json` は従来どおり配列または別契約のままとする。
* 変換・埋め込み・vector / hybrid / hybrid-rerank / similar など **時間のかかる処理**では、**標準エラー**に `[pw] …` 形式の進行メッセージを出す場合がある（標準出力の JSON や本文だけをパイプで渡す用途では stderr を無視してよい）。
* Python バックエンドは **GGUF を初回取得・メモリに載せる**ときに加え、**vector 検索・クエリ拡張・リランク・similar** などモデルやインデックスを実際に呼ぶ処理の直前にも、**標準エラー**に `[pw-py] …` 形式のメッセージを出す場合がある（成功時の **JSON は従来どおり標準出力のみ**）。

## CLI 入出力契約

### `pw convert <file>`

* 標準出力は JSON とする。
* 変換本文は stdout に出さず、`tmp/converted/` へ保存する。
* 少なくとも以下を返す。

  * `source_document_id`
  * `source_path`
  * `converted_text_path`
  * `converter_name`
  * `converter_version`
  * `status`

### `pw register --input <json>`

* 入力は 1 entry の JSON のみを受ける。
* `source_document_id` を必須とする。
* 複数件は `pw register-batch --input <json>` を使う。
* **登録成功後**、同一リクエスト内で Python バックエンドの **`embed <entry_id>`** を実行し、`powerword_embeddings` と vss を更新する。標準出力の JSON は、従来の register 結果に **`embedding`** オブジェクトを追加した形とする（`embedding.status` は `embedded` / `skipped_existing` / `error`）。
* register のトランザクション完了後、SQLite ファイルのロック競合を避けるため **Node 側の DB 接続を閉じたうえで**埋め込み subprocess を起動する。
* DB への登録自体が成功したあとに埋め込みだけ失敗した場合は、**register 全体は成功扱い**とし、`embedding.status = "error"` と `message` を返す。再試行には `pw embed --entry-id <id>` を使う。

### `pw register-batch --input <json>`

* 入力は entry オブジェクトの**配列**とする。
* 配列要素ごとに `register` と同じ契約で挿入する。
* **全件の挿入完了後**、**一度だけ** `embed-all` を実行し、未埋め込み・モデル不一致のエントリをまとめてベクトル化する。標準出力は `{ "results": [ ... ], "embedding": { ... } }` とする。入力が空配列 `[]` のときは挿入も埋め込み subprocess も行わず、`{ "results": [], "embedding": { "status": "embedded_all", "count": 0, "results": [] } }` のように **`embedding` はプレースホルダ**とする（実処理なし）。
* 挿入自体が成功したあとに `embed-all` だけ失敗した場合は、**register-batch 全体は成功扱い**とし、`embedding.status = "error"` と `message` を返す。後から `pw embed-all` で再実行できる。

### `pw stats [--json]`

* 登録済み `powerword_entries` を **`category` ごとの件数**で集計する。カテゴリ名は昇順。
* 参照するのは **現在の `PW_ROOT` に対応する `data/app.db`** のみ。別の `PW_ROOT` で登録したデータは別 DB のため、同じシェルで **`export PW_ROOT=...` を揃えて**から `stats` と `register` を使うこと。
* 既定は人間向けテキスト。先頭に **`PW_ROOT` と SQLite ファイルの絶対パス**を出し、どの DB を見ているか分かるようにする。
* `--json` 指定時は `by_category`、`total_entries` に加え **`pw_root`** と **`database_path`** を含む JSON を標準出力する。
* エントリが 0 件でもエラーにせず、空の集計と `total_entries: 0` を返す。

### `pw similar <entry-id>`

* 指定 entry の `search_text` ベクトル近傍を返す。
* ベクトル未生成時は明示エラーを返す。
* `[--limit <n>]` は上記「検索の件数」と同じ意味（省略時はバックエンド既定 10 件）。

### `pw show <entry-id>`

* 指定 ID の辞書エントリを **1 件**返す（検索結果のサマリではなく、登録内容の参照用）。
* 既定は人間向けテキスト。`term` / `category` / `normalized_term` / `meaning_summary` / `meaning_detailed` / 例文一覧（`example_index`・`context_type`・`sentence`）を含む。
* `--json` 時はオブジェクト 1 件を標準出力する。フィールド名は `entry_id`・`term`・`normalized_term`・`category`・`meaning_summary`・`meaning_detailed`・`examples`（配列）。`source_document_id` や `status` など DB 上のメタ列は含めない（v1 契約）。

### `pw db init --force`

* **破壊的コマンド**。現在の `PW_ROOT` に対応する `data/app.db` を削除し、空のスキーマを再作成する。
* 誤実行を避けるため、**`--force` 必須**とする。
* 標準出力は JSON とし、`database_path`、`removed_existing`、初期化後の `stats` を返す。
* `tmp/` やモデルキャッシュは消さない。対象は SQLite DB ファイルのみ。

### `pw skills link` / `pw skills unlink` / `pw skills status [--agent <claude|codex|all>] [--target <dir> | --global] [--json]`

* **SQLite や `PW_ROOT` のデータベースには触れない**。リポジトリルート（`py/src/power_word_backend.py` から辿れるディレクトリ）を source として、[skills-spec.md](skills-spec.md) の同梱 skill を **target 側の agent skill ディレクトリ**へディレクトリ symlink で作成・削除・検査する。
* `--agent` は `claude` / `codex` / `all` を取る。省略時は **`all`** とし、既存挙動を維持する。
* target の既定は source repo 自身とする。`--target <dir>` で別プロジェクト root、`--global` でユーザーのホーム配下（Codex=`~/.agents/skills`、Claude=`~/.claude/skills`）を対象にする。`--target` と `--global` の併用は不可。
* `link` は各ソース側に `SKILL.md` があることを前提とする。既存がシンボリックリンクなら上書き、**実ディレクトリや通常ファイルがあればエラー**とする。
* `status` は対象 flavor の各リンク状態（`symlink_ok` / `missing` / `not_symlink` 等）を返す。`--json` 時は `source_repo_root`、`target_mode`、`target_root`、`selected_agent`、`entries` を含むオブジェクト。既定は人間向けテキスト。
* テストや上級者向けに、リポジトリルートだけ **`PW_CODE_ROOT` 環境変数**で上書きできる（そのパスに `py/src/power_word_backend.py` が必要）。
* Windows 等でシンボリックリンクが制限される場合は OS / 権限のドキュメントを参照し、手動コピーや開発者モードでの有効化を検討する。

### `pw embed --entry-id <id>` / `pw embed-all`

* **通常は不要**（`register` / `register-batch` が成功時に自動でベクトル化する）。旧データのバックフィル、登録後に失敗した埋め込みのやり直し、モデル切替後の再生成などに使う。
* 埋め込みモデルは `hf:Qwen/Qwen3-Embedding-0.6B-GGUF/Qwen3-Embedding-0.6B-Q8_0.gguf` を使う。
* モデルファイルは初回実行時に自動ダウンロードする。
* 既存埋め込みが同一モデルで存在する場合は再生成をスキップしてよい。
* モデルが変わった場合は再生成対象とする。

### `pw search hybrid-rerank <query> [--json] [--no-expand] [--limit <n>]`

* `--no-expand` を付けない場合、ベクトル検索に使うクエリ文字列はクエリ拡張モデルの出力から `vec:` 行を抽出したものを用いる（抽出に失敗した場合はユーザー入力クエリにフォールバックする）。
* `--no-expand` を付けた場合、ベクトル検索脚はユーザー入力クエリそのものとする。
* リランク後の `score` は reranker のスカラーに置き換える。
* `--limit` は上記「検索の件数」を参照。

## 未確定事項

以下は本書では枠組みのみを定め、厳密スキーマは別途詰める。

* review 表示フォーマット
* keyword search の score 算出詳細（重み付き CASE の内訳）
* hybrid-rerank **後**の reranker スカラーとベクトル脚の詳細チューニング（リランク前の hybrid 統合スコアは上記「統合スコア」で定義済み）
