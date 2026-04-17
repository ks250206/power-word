# Skills 仕様（SSOT）

全体の文書マップは [ssot-index.md](ssot-index.md) を参照。

## 登録前の HITL（最優先ルール）

**`pw register` より前に、人間が候補を承認する（HITL）こと。** エージェントは **`pw-review-candidates`** で一覧を出し、**承認が取れるまで `register` を呼ばない**。各 skill の `SKILL.md` 冒頭にも同趣旨の注意を置く（[skills/README.md](../skills/README.md) のパイプライン図を参照）。

### HITL の二段階（候補リスト → 詳細 JSON → 登録直前の最終確認）

フル JSON（`pw register` 契約どおりのオブジェクト）にまとめる**前**に、必ず次を踏む。

1. **候補値リスト（軽量）**
   `pw-extract-powerwords` の直後は、語・案となるカテゴリ・一行メモ程度の**リストや表**にとどめる（この時点では例文 5 件の完全整形まで必須としない運用でもよいが、**register 用 JSON にはしない**）。
2. **第 1 確認（ユーザー）**
   「こういう値・候補があります。どれを詳細化して登録候補に進めるか／除外するか」をユーザーに問い、**返答があるまで**フル JSON に進まない。
3. **詳細 JSON の組み立て**
   ユーザー指示に従い、[functional-design.md](functional-design.md) の契約に沿って **1 エントリごとの完全な JSON**（または `register-batch` 用配列）を組み立てる。
4. **第 2 確認（最終・ユーザー）**
   組み立てた JSON（または人間が読める同等の表現）を見せ、「**これで `register` / `register-batch` してよいか**」を確認する。**最終 OK が出るまで CLI を呼ばない。**
5. **`pw-register-approved`**
   最終 OK 後にのみ `pw register` / `register-batch` を実行する。

対話式 CLI は使わないが、チャット・チケット・コメントなど**非同期のユーザー返答**でよい。

## 位置づけ

パワーワード候補の抽出・整形・レビュー・登録・検索の**判断とオーケストレーション**は CLI ではなく、本リポジトリの **skills**（Codex / Claude Code 等のエージェント向け手順書）で行う。CLI は変換・登録・埋め込み・検索の**正規の操作経路**として呼び出す。

README の「実運用の流れ」と同じく、**軽量リストへの第 1 確認**と**登録用 JSON の第 2 確認**のあと、**最終 OK 済み**のものだけを `register` / `register-batch` に渡す。CLI は対話形式で承認を取らない。

詳細要件は [requirements.md](requirements.md) の §13・§14 を正とする。

## ディレクトリ

| ツール想定 | パス | 備考 |
| --- | --- | --- |
| Codex 等 | `skills/codex/<skill-name>/SKILL.md` | 本文の正 |
| Claude Code 等 | `skills/claude-code/<skill-name>/SKILL.md` | `codex` 側を参照する短いファイル（重複を避ける） |

必須 skill 名（ディレクトリ名と一致）:

* `pw-convert-source`
* `pw-extract-powerwords`
* `pw-review-candidates`
* `pw-register-approved`
* `pw-search-powerwords`

補助 skill（任意）:

* `pw-skills-overview`

## すべての skill が守る制約

* **承認前に `register` してはならない**（人間の HITL を挟む）。
* **DB を直接更新してはならない**（SQLite を手編集しない）。
* **CLI を正規の操作経路として用いる**（`pw` / `pnpm exec -- pw`。ルートでは `pnpm run pw --` でもよいが先頭に pnpm の行が出る）。
* **重複登録ルール**は [functional-design.md](functional-design.md) および `pw register` の契約に従う。

## 各 skill の責務と CLI 対応

## 命名方針

* ship する skill 名は原則として **`pw-` 接頭辞**を付ける
* 標準パイプライン skill も補助 skill も同じ規則に従う
* Codex / Claude Code のディレクトリ名も同じ接頭辞付き名で揃える

## 補助 skill

### pw-skills-overview

* **責務**: skills 全体像、標準フロー、HITL、各 skill の役割、次に読むべき skill を案内する
* **呼ぶ CLI**: なし
* **参照**: [skills/README.md](../skills/README.md)、本書、各 `skills/codex/<name>/SKILL.md`

### pw-convert-source

* **責務**: ソースファイルを CLI の `convert` に渡し、得られた AI 可読テキストを作業用に保存する（通常は `tmp/converted/`。`PW_ROOT` 利用時はその配下）。
* **呼ぶ CLI**: `pw convert <file>`（ルートからは `pnpm exec -- pw convert <file>` 等。手順は [local-development.md](local-development.md)）。
* **参照**: [functional-design.md](functional-design.md) の「基本フロー」。

### pw-extract-powerwords

* **責務**: 変換済みテキストから候補を抽出する（**CLI の範囲外**）。**この skill の直後の成果物は「候補の軽量リスト」が正とする。** フル JSON（例文 5 件まで含む登録可能オブジェクト）は、**第 1 確認でユーザーが進める候補が決まってから**組み立てる（組み立ては `pw-review-candidates` 側と分担してよい）。**候補の選び方・見出し語への正規化**は [functional-design.md](functional-design.md) の「パワーワード候補の抽出基準（見出し語）」に従う（助詞・関係表現を含む句はそのまま採用せず、中核語へ正規化する等）。
* **呼ぶ CLI**: なし。
* **参照**: [functional-design.md](functional-design.md) の辞書エントリ要件・カテゴリ・**パワーワード候補の抽出基準（見出し語）**。

### pw-review-candidates

* **責務**: HITL を二段で実施する。（1）**軽量リスト**をユーザーに見せ、進める／除外の指示を受け取る。（2）指示に従い詳細を詰めたうえで、**フル JSON 案**をユーザーに見せ、**登録直前の最終確認**を取る。いずれの段階でも **`register` は呼ばない**。必要なら `pw show` / `search keyword` で既存語を確認する。
* **呼ぶ CLI**: 上記の最終 OK が出るまで `register` しない。
* **参照**: [requirements.md](requirements.md) §12（CLI 非対話）。

### pw-register-approved

* **責務**: **最終確認済み**の候補だけを [functional-design.md](functional-design.md) の `pw register --input` 契約に沿った JSON にし、`register` / `register-batch` を呼ぶ（**成功時、CLI が自動で埋め込みまで実行**する）。取りこぼしやモデル更新後の再生成が必要なときだけ、補助として `pw embed` / `pw embed-all` を呼ぶ。
* **呼ぶ CLI**: `pw register` / `pw register-batch`（必須）。`pw embed` / `pw embed-all`（任意・補助）。
* **参照**: [local-development.md](local-development.md) の最短フロー。

### pw-search-powerwords

* **責務**: 検索要求に応じて `search keyword` / `search vector` / `search hybrid` / `search hybrid-rerank` 等を使い分ける（**旧データなど**埋め込みが無いと vector 系は期待どおり動かない場合がある）。
* **呼ぶ CLI**: `pw search ...`、`pw show`、`pw similar` 等。
* **参照**: [functional-design.md](functional-design.md) の検索関連、[architecture.md](architecture.md) の検索まわり。

## 品質チェック（開発者・エージェント共通）

コマンド例は [local-development.md](local-development.md) および [development-guidelines.md](development-guidelines.md) の「イテレーション完了時の品質チェック」に従う。
