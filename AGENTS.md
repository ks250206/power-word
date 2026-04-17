# power-word（エージェント向け）

**Claude Code** などがプロジェクトルートの `CLAUDE.md` を参照する場合、そのファイルは **本ファイル（AGENTS.md）へのリンクのみ**とし、運用ルールの重複を避ける。

## プロジェクト要約（Claude / Codex）

このリポジトリは、研究計画書などから抽出した**パワーワード辞書**をローカルで登録・埋め込み・検索するための CLI（`pw`）と Python backend を含む。

* 辞書エントリの**抽出・カテゴリ・意味・例文の生成**は CLI ではなく **skills**（`skills/codex/*/SKILL.md`）で行う。
* **登録・埋め込み・検索**は必ず CLI を正規経路として使う。

### 標準フロー

1. `pw-convert-source`: `pw convert` でソースを AI 可読テキストへ。
2. `pw-extract-powerwords`: 変換テキストから**複数候補の軽量リスト**を出す（CLI 外）。**いきなりフル JSON にしない。**
3. **HITL（第 1）**: ユーザーに「候補の値がある。どれを詳細化して登録に進めるか」を確認し、返答を待つ。
4. `pw-review-candidates`: 指示に従い**登録用 JSON を組み立て**、**HITL（第 2）**で「この内容で register してよいか」最終確認。**最終 OK まで register しない。**
5. `pw-register-approved`: **最終 OK 済み** JSON だけを `pw register` / **`register-batch`**（**成功時に CLI が自動で埋め込み**。補助で `pw embed` / `embed-all`）。
6. `pw-search-powerwords`: `search keyword` / `vector` / `hybrid` / `hybrid-rerank` 等を用途で選択。

詳細・制約の SSOT は [docs/skills-spec.md](docs/skills-spec.md) と [docs/functional-design.md](docs/functional-design.md)。

### エージェント向けの追加留意

* DB を直接変更しない。承認前に `register` しない。
* 実申請の本文・実ファイルパス・機密をリポジトリにコミットしない（[README.md](README.md) の「機密情報とコミット」）。

### CLI の呼び方（例）

ビルド後、リポジトリルートで:

```bash
pnpm exec -- pw convert <file>
pnpm exec -- pw register --input <json>
pnpm exec -- pw search keyword "<query>"
```

手順の全体像は [docs/local-development.md](docs/local-development.md)。TypeScript / Python の format・lint・test は [docs/development-guidelines.md](docs/development-guidelines.md) の「イテレーション完了時の品質チェック」に従う。

## 必須ルール（Must）

1. **設計に従う**: 実装は `docs/` の内容と矛盾しないこと。仕様変更がある場合は**先に該当する `docs/*.md` を更新**してからコードを合わせる（どのファイルを直すかは [@docs/development-guidelines.md](docs/development-guidelines.md) の「ドキュメント更新の責務」を参照）。
2. **用語**: ドメイン用語・列挙値の表記は [@docs/glossary.md](docs/glossary.md) を正とする。
3. **テスト**: モックを使わないこと。カバレッジ目標とコマンドは [@docs/development-guidelines.md](docs/development-guidelines.md) に従う。
4. **変更範囲**: 依頼内容に必要な最小限の変更にとどめ、無関係なリファクタやファイル移動をしない。
5. **一貫性**: 既存コードの import 形式・抽象度・コメント量に合わせる。新規だけ別スタイルにしない。
6. **コミット**: 自動生成された実装が常に望ましいとは限らない。**利用者による確認・修正（HITL: Human-in-the-loop）を終えたあと**に、イテレーション単位で `git add` → `git commit` する。エージェントは品質チェックが通った直後に **`git commit` まで勝手に進めない**（利用者がコミットを明示的に依頼した場合はその限りでない）。作業完了の報告時点で未コミットが残っていてもよい。メッセージ形式は [@docs/development-guidelines.md](docs/development-guidelines.md) の Git 規約に従い、番号・コミット目安は下記「イテレーション一覧」と一致させる。
7. **README / 入口ドキュメントの更新**: [README.md](README.md) は人間向けの**短い入口**（Nix + just のクイックスタートと `docs/` へのリンク）にとどめる。**各イテレーション完了時**に見直し、詳細な手順・URL 一覧・永続化の説明などは [docs/local-development.md](docs/local-development.md) や [docs/production-operations.md](docs/production-operations.md) へ寄せ、README は要約とリンクだけに保つ。README または入口ドキュメントに変更があれば**必ず**更新する（変更がない場合はスキップでよいが、見直し自体は省かない）。
8. **本ファイル（AGENTS.md）の更新**: 「必須ルール」の追加・変更・削除、または「イテレーション一覧」のステータス／行の更新、または上記「プロジェクト要約」の変更があったときに編集する。**[CLAUDE.md](CLAUDE.md) は本ファイルへのリンクのみとし、運用ルールや要約の重複を書かない。** API・データモデル等の詳細仕様は `docs/` 側へ書き分ける。
9. **イテレーションごとの品質ループ（必須）**: 各イテレーションの区切りごとに、触ったレイヤー（バックエンド／フロントエンドのいずれかまたは両方）について **format → lint → test** を**必ず**実行する（コマンド例は [@docs/development-guidelines.md](docs/development-guidelines.md) の「イテレーション完了時の品質チェック」）。いずれかが失敗したら修正し、**再度同じチェーンを回してすべて成功するまで繰り返す**。
10. **リファクタリングのフィードバックループ（必須）**: 上記の結果や型チェック・レビューで示された問題（重複、責務の混在、ガイドライン違反など）を、[@docs/development-guidelines.md](docs/development-guidelines.md) のリファクタ基準とルール4（最小変更）の両方に従って改善する。改善後に**再度 format → lint → test** を実行し、グリーンを確認する。
11. **イテレーション開始時の steering（必須）**: イテレーション N に着手するときは、**コード・設定・ドキュメントのいずれかを変えるより前**に、[@docs/development-guidelines.md](docs/development-guidelines.md) の「イテレーション開始時の steering」に従い、`steering/iterations/it-NN-<slug>/` に **`implementation.md` / `todo.md` / `work_report.md` の 3 ファイルを必ず作成**する（テンプレは [steering/planning/iteration-starter.md](steering/planning/iteration-starter.md)。**本文は日本語**）。あわせて [AGENTS.md](AGENTS.md) のイテレーション一覧に行 N を追加し、[steering/README.md](steering/README.md) のインデックス表を更新する（未着手または進行中からでよい）。

## イテレーション一覧

| Iteration | Slug | Status | Summary |
| --- | --- | --- | --- |
| 01 | `ssot-bootstrap` | completed | `docs/requirements.md` を基に SSOT の `docs/` 一式、README、steering を初期整備する |
| 02 | `gitignore-and-initial-commit` | completed | Git 初期化後の `.gitignore` 整備と初回コミットを行う |
| 03 | `docs-consolidation` | completed | SSOT と説明文の参照先を `docs/` に統合する |
| 04 | `bootstrap-cli-slice` | completed | SSOT を実装計画に合わせて具体化し、`convert → register → keyword search` の最小スライスを実装する |
| 05 | `update-embedding-model` | completed | 埋め込みモデルを Qwen3 Embedding GGUF に変更し、関連 SSOT と運用前提を更新する |
| 06 | `vector-search-and-sqlite-vss` | completed | `embed / search vector / search hybrid / similar` と sqlite-vss、本番埋め込み接続を実装する |
| 07 | `hybrid-rerank-query-expansion-e2e` | completed | `search hybrid-rerank`、クエリ拡張・リランク本接続、実モデル重い E2E を実装する |
| 08 | `ci-sqlite-vss-quality-gate` | completed | GitHub Actions で fmt/lint/test/build と Python ruff/pytest を実行し、CI 方針を SSOT に反映する |
| 09 | `skills-bootstrap` | completed | `docs/skills-spec.md`・`skills/codex|claude-code/*/SKILL.md`・エージェント入口（`AGENTS.md` / `CLAUDE.md`）で skills 要件と Codex/Claude 連携を満たす |
| 10 | `ssot-consolidation` | completed | `docs/ssot-index.md` と `data-model` / `cli-spec` / `testing-strategy` を追加し、要件メモ・責務表・README を同期する |
| 11 | `stats-by-category` | completed | `pw stats` でカテゴリ別エントリ件数を表示し、SSOT・テスト・品質チェックを通す |
| 12 | `hitl-docs-markitdown` | completed | `markitdown[pdf]` 依存・README/SSOT で複数候補+HITL と機密非コミットを明示 |
| 13 | `search-limit-and-show-docs` | completed | `search` / `similar` の `--limit` と `pw show` の SSOT・実装を揃える |
| 14 | `auto-embed-on-register` | completed | `register` / `register-batch` 成功時に `embed` / `embed-all` を自動実行し SSOT・skills を同期する |
| 15 | `hybrid-score-normalization` | completed | `mergeHybrid` を脚ごと max 正規化＋等重み合成にし、SSOT・テストを更新する |
| 16 | `pw-skills-and-agents-docs` | completed | `pw skills link|unlink|status` を追加し、`CLAUDE.md` を `AGENTS.md` への入口に統合する |
| 17 | `readme-user-journey` | completed | README を初回利用者向けの入口に整理し、後半にコマンドブロックの早見を残す |
| 18 | `skills-agent-selector` | completed | `pw skills` で claude / codex / all を引数で切り替えられるようにする |
| 19 | `db-init-command` | completed | `pw db init --force` で SQLite DB を空に再初期化できるようにする |
| 20 | `readme-global-linking` | completed | README に global pnpm link による別ディレクトリ運用とコメント付きコマンド一覧を追加する |
| 21 | `embed-backend-test-fix` | completed | `register` 後の自動埋め込み失敗を解消し、既存 CLI テストをグリーンに戻す |
| 22 | `skills-overview-skill` | completed | AI に skills 全体像を把握させる補助 skill を追加し、命名方針を整理する |
| 23 | `skill-prefix-rename` | completed | skills 名を `pw-` 接頭辞付きに統一し、参照と link 対象を同期する |
| 24 | `pw-bin-source-entrypoint` | completed | `pnpm exec -- pw` の stale dist 依存を解消し、bin 経由でも最新の skill 名が使われるようにする |
| 25 | `readme-global-usage-and-requirements` | completed | README を requirements 明記と別ディレクトリ利用前提の入口に整理し、コマンド説明を AI 向けに圧縮する |
| 26 | `skills-target-and-global-link` | completed | `pw skills` で他プロジェクト指定とホーム配下への global 登録を扱えるようにする |
| 27 | `pw-help-agent-intro` | completed | `pw --help` 冒頭に英語でツール概要とエージェント向け要点を追記し cli-spec を同期する |
