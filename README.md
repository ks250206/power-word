# power-word

申請書・研究計画書・提案書向けの**パワーワード辞書**を、ローカル（SQLite + sqlite-vss）で登録・埋め込み・検索する CLI **`pw`** と Python backend から構成します。文書をテキスト化し、語句・意味・例文をエントリとして蓄え、**キーワード / ベクトル / ハイブリッド / クエリ拡張＋リランク**で探せます。埋め込み・拡張・リランク用の **GGUF** は初回利用時に取得され、`data/models/` にキャッシュされます。

**仕様の正**は [docs/](docs/)（入口は [docs/ssot-index.md](docs/ssot-index.md)）。

## Quick Start

```bash
git clone <このリポジトリの URL>
cd power-word
pnpm install
cd py && uv sync && cd ..
pnpm build

pnpm exec -- pw --help
```

### 前提

- **Node.js**（LTS 推奨）、Corepack 有効化済みの **pnpm**
- **uv**（Python 依存の管理）
- **Python 3.12 以上**（`py/` で `uv sync` すると backend が入る）

macOS / Linux を主に想定しています。Windows ではパス区切りや `python` の名前に注意してください。

### `pw` コマンドの全体像

| 分類 | コマンド | 内容（フラグ・JSON 契約の詳細は [docs/cli-spec.md](docs/cli-spec.md)） |
| --- | --- | --- |
| **文書** | `pw convert <file>` | PDF / DOCX 等を AI 可読テキストへ。stdout は JSON（`source_document_id`）。本文は `tmp/converted/` |
| **登録** | `pw register --input <json>` | 1 エントリ。成功時に **自動で埋め込み**（stdout に `embedding`） |
| | `pw register-batch --input <json>` | JSON **配列**を一括登録。終了後に `embed-all` 相当 |
| **埋め込み** | `pw embed --entry-id <id>` | 補助（1 件の再ベクトル化・バックフィル） |
| | `pw embed-all` | 未埋め込みを一括ベクトル化 |
| **検索** | `pw search keyword "<q>"` | 字面に近いスコアリング |
| | `pw search vector "<q>"` | 意味的近傍（**埋め込み済みのみ**が対象） |
| | `pw search hybrid "<q>"` | keyword + vector を脚ごと正規化して統合（重み 0.5/0.5） |
| | `pw search hybrid-rerank "<q>"` | hybrid → クエリ拡張 + リランク（**最も重い**） |
| **参照** | `pw show <entry-id>` | 登録内容の全文。`[--json]` |
| | `pw similar <entry-id>` | ベクトル近傍の別エントリ。`[--json] [--limit <n>]` |
| **統計・DB** | `pw stats` | カテゴリ別件数。先頭に `PW_ROOT` / DB パス。`[--json]` |
| | `pw db doctor` / `pw db stats` | 整合性・メタ（JSON） |

よく使うオプション: **`--json`**（機械可読 stdout）、**`--limit <n>`**（1–500）、**`hybrid-rerank`** の **`--no-expand`**（クエリ拡張をオフ）。

```bash
# よくある操作の例（パスは読み替え）
pnpm exec -- pw convert ~/docs/proposal.pdf
pnpm exec -- pw register --input ~/tmp/entry.json
pnpm exec -- pw search keyword "波及"
pnpm exec -- pw search vector "電力変換"
pnpm exec -- pw search hybrid "供給"
pnpm exec -- pw search hybrid-rerank "供給"
pnpm exec -- pw show "<entry-id>"
```

進行メッセージは **stderr** の `[pw]`（Node）/ `[pw-py]`（Python）。**結果の JSON や本文は stdout** なので、`--json | jq` では stderr を無視して問題ありません。

### `pnpm exec` の書き方

| 状況 | 例 |
| --- | --- |
| 推奨（先頭に `> power-word@` が出ない） | `pnpm exec -- pw --help`（`exec` の直後の **`--`** が重要） |
| `pnpm run` を使う場合 | `pnpm run -s pw -- --help`（`-s` で pnpm のスクリプト行を抑止） |

`pnpm exec pw --help` のように **`exec` と `pw` の間に `--` が無い**と、引数が意図どおり渡らないことがあります。

## 実運用での流れ（候補は複数・HITL は二段）

実際の利用では、文書から**複数のパワーワード候補**が立ち上がる想定です。**すぐに登録用の完全 JSON は作らず**、まず**軽い候補リスト**（語・案カテゴリ・一行メモなど）をユーザーに見せ、**どれを詳細化するか**を確認します（**HITL 第 1**）。その後だけ、例文 5 件まで含む**登録用 JSON** を組み立て、**「この内容で register してよいか」**を再度確認します（**HITL 第 2**）。CLI は対話しません。チャット・チケット等での返答でよいです。**最終 OK のあと**だけ `pw register` / **`register-batch`** を実行します。

```mermaid
flowchart LR
  c[convert]
  e[extract 軽量リスト]
  h1[HITL 第1 リスト確認]
  j[詳細JSON組立]
  h2[HITL 第2 最終確認]
  r[register]
  c --> e --> h1 --> j --> h2 --> r
```

詳細は [docs/skills-spec.md](docs/skills-spec.md) の「HITL の二段階」と [docs/functional-design.md](docs/functional-design.md) の「基本フロー」を参照してください。

## 機密情報とコミット

* 作業用の DB・キャッシュは **`data/`・`tmp/`** に置かれ、**既定で Git の追跡対象外**です。
* **実際の申請書 PDF/Word・本番の登録 JSON・社外秘の語句本文・実パス**は、リポジトリや PR に**コミットしない**でください。ドキュメントの例はダミー語とプレースホルダにとどめます（開発者向けの Git 規約は [docs/development-guidelines.md](docs/development-guidelines.md)）。

## 開発時の補足

`pnpm --filter @power-word/cli dev -- <args>` でビルドなし実行も可。手順の詳細は [docs/local-development.md](docs/local-development.md)。

## データの置き場（`PW_ROOT`）

未設定のとき、DB・変換キャッシュ・モデルキャッシュは**リポジトリルート**直下の `data/`・`tmp/` に作られます（`.gitignore` 対象で、コミットされません）。

別フォルダで試すときだけ、例: `export PW_ROOT=/path/to/work` をシェルに設定します。

## 動作確認用の最小例（1 エントリ）

次の手順は、**機械のつながりを一通り確かめる**ための短い例です（**実運用の「複数候補 + HITL」ではありません**）。ベクトル検索や `hybrid-rerank` は**初回に GGUF のダウンロード**が走るため、まずは **キーワード検索**までを試すのがおすすめです。より細かいコピペや注意点は [docs/local-development.md](docs/local-development.md) へ。

```mermaid
flowchart LR
  convert_step[convert]
  register_step[register]
  embed_step[embed optional]
  search_step[search]
  convert_step --> register_step --> embed_step --> search_step
```

### 1. 試し用のテキストを用意する

例: `~/tmp/sample.txt` に数行書く（パスは何でもよい）。

### 2. 文書を変換する

```bash
pnpm exec -- pw convert ~/tmp/sample.txt
```

標準出力に **JSON** が出ます。ここで **`source_document_id`**（と `converted_text_path`）をメモします。次の登録で `source_document_id` が必須です。

### 3. 登録用 JSON を1つ作る

ファイル例: `~/tmp/entry.json`。中身は **1 エントリ**で、少なくとも次が必要です（詳細・カテゴリ一覧は [functional-design.md](docs/functional-design.md)）。

- `source_document_id` … 手順 2 の JSON の値
- `term` / `normalized_term` / `category` / `meaning_summary` / `meaning_detailed`
- `examples` … **ちょうど 5 件**。各要素は `context_type`（固定値のいずれか）と `sentence`

`category` は `problem_setting`・`significance`・`novelty` など、[functional-design.md のカテゴリ節](docs/functional-design.md)に列挙された値のいずれかです。

下は動く形の**ダミー例**です（語句や文はすべて架空です）。

```json
{
  "source_document_id": "ここに手順2のsource_document_idを貼る",
  "term": "学術的波及効果",
  "normalized_term": "学術的波及効果",
  "category": "impact",
  "meaning_summary": "研究成果の社会的な波及を示す表現。",
  "meaning_detailed": "成果が学術コミュニティや社会にどう広がるかを述べる際に用いる。",
  "examples": [
    { "context_type": "background", "sentence": "背景として本研究の位置づけを示す。" },
    { "context_type": "significance", "sentence": "研究の意義を簡潔に述べる。" },
    { "context_type": "novelty", "sentence": "先行研究との差異を示す。" },
    { "context_type": "methodology", "sentence": "検証や分析の進め方を示す。" },
    { "context_type": "impact", "sentence": "期待される波及効果を述べる。" }
  ]
}
```

### 4. 辞書に登録する

```bash
pnpm exec -- pw register --input ~/tmp/entry.json
```

成功すると JSON で `status: "created"` と **`entry_id`** などに加え、**`embedding`**（`pw embed` 相当の結果）が付きます（`show` などで使う ID は同じ）。同じ `normalized_term` が既にある場合は `skipped_duplicate` になり、既存の `entry_id` が返ることがあります（[functional-design.md](docs/functional-design.md) の登録ポリシー）。

### 5. 複数エントリを一度に登録する（HITL 後のイメージ）

承認済み候補が複数あるときは、**JSON 配列**を `register-batch` に渡します（各要素の形は手順 3 と同じ）。

```bash
pnpm exec -- pw register-batch --input ~/tmp/approved_entries.json
```

stdout は `{ "results": [ ... ], "embedding": { ... } }` と、**登録結果とまとめた埋め込み**が返ります（`functional-design`）。

### 6. キーワードで検索する（埋め込み不要）

```bash
pnpm exec -- pw search keyword "波及"
```

取得件数を抑えるときは `search` / `similar` に `--limit <n>`（1–500）。**エントリ ID で登録内容の全文**を見るときは `pnpm exec -- pw show "<entry-id>"`（`--json` 可）。契約は [cli-spec.md](docs/cli-spec.md)。

### 7. （任意）カテゴリ別の件数を見る

```bash
pnpm exec -- pw stats
pnpm exec -- pw stats --json
```

出力の先頭に **`PW_ROOT` とデータベースファイルのパス**が出ます。ここが `register` したときと違うと、件数は **0** のままです（例: 一時ディレクトリを `PW_ROOT` にして試したあと、シェルを開き直して **未設定の `PW_ROOT`** で `stats` した場合）。同じ登録を見るには **`export PW_ROOT=...` を登録時と同じにしてから** `stats` してください。

### 8. （任意）ベクトル検索・ハイブリッドを使う

**`register` / `register-batch` 成功時に CLI が自動でベクトル化**するため、手順 4・5 の直後にすぐ `search vector` / `search hybrid` を試せます。初回は `data/models/` へ埋め込み用 GGUF が自動取得されます。**キーワード検索**は文字列の一致に近い挙動、**ベクトル検索**は埋め込み済みだけが対象なので、未埋め込みの旧データだけ keyword では出るが vector では出ない、ということがあります（[functional-design.md](docs/functional-design.md)）。取りこぼしや再生成には **`pw embed`** / **`pw embed-all`** を使います。

```bash
pnpm exec -- pw search vector "問い合わせ文"
pnpm exec -- pw search hybrid "問い合わせ文"
```

`hybrid-rerank` はクエリ拡張とリランクも伴い、**さらに時間とディスクを使います**。概要は [architecture.md](docs/architecture.md) を参照してください。

## Skills（AI エージェントを使う場合）

文書から**複数候補を出し**、一覧を人間が見てから登録する流れは、[skills-spec.md](docs/skills-spec.md) の **`extract-powerwords` → `review-candidates` → `register-approved`** で表現されています。人手で JSON を書く代わりにエージェントと skills を使う場合は **`skills/codex/*/SKILL.md`** を参照してください。**自分だけで `pw` を叩く場合も、登録前に内容を確認する（HITL）ことは同じです。**

パイプラインの詳細とディレクトリ対応は [skills/README.md](skills/README.md) を参照。

## Skills の登録（Codex / Claude Code）

本リポジトリでは手順の**本文**を `skills/codex/<skill-name>/SKILL.md` に置き、Claude 向けの短い参照を `skills/claude-code/<skill-name>/SKILL.md` に置いています（[docs/skills-spec.md](docs/skills-spec.md)）。エージェント製品側は、次のような**別パス**に skills を探しにいくため、使うツールに合わせて **シンボリックリンクまたはコピー**で接続してください（製品アップデートで探索パスが変わる場合があるため、**最新は各公式ドキュメント**を確認してください）。

| ツール | 公式ドキュメント（参考） | 配置の例 |
| --- | --- | --- |
| **Claude Code** | [Extend Claude with skills](https://code.claude.com/docs/en/skills) | プロジェクト: **`.claude/skills/<skill-name>/SKILL.md`**（リポジトリにコミットしてチーム共有可）。ユーザー全体: `~/.claude/skills/<skill-name>/`。 |
| **Codex** | [Agent Skills（Codex）](https://developers.openai.com/codex/skills) | リポジトリ: **`.agents/skills`** など（カレントからルートへ遡って探索）。ユーザー: `~/.codex/skills` や `~/.agents/skills` 等。GitHub から取り込む場合は `$skill-installer` や公式のインストーラを利用。 |

**推奨**: リポジトリルートで `pw` が使えるなら、必須 5 skill 分のシンボリックリンクを一括で張るには次を使います（`pw skills status` で状態確認、`pw skills unlink` で削除）。

```bash
pw skills link
```

手動で張る場合の例（リポジトリルートで、必須 5 skill それぞれについて繰り返す）:

```bash
mkdir -p .claude/skills
ln -s ../../skills/claude-code/convert-source .claude/skills/convert-source
# 同様に extract-powerwords / review-candidates / register-approved / search-powerwords
mkdir -p .agents/skills
ln -s ../../skills/codex/convert-source .agents/skills/convert-source
# 同様に残り 4 つ
```

シンボリックリンクの扱いは OS・Git・チーム方針で異なるため、**コピーで置く**運用でも構いません。エージェント向けの入口はルートの [AGENTS.md](AGENTS.md)（[CLAUDE.md](CLAUDE.md) は同じ内容へのリンクのみ）です。

## `pw` をグローバルに使う

[`@power-word/cli`](apps/cli/package.json) は **private パッケージ**のため、`npm install -g @power-word/cli` のような **npm レジストリ経由のグローバルインストールは行えません**。グローバルに `pw` を PATH に載せるには、ビルド後に **リンク**します。

```bash
pnpm build
cd apps/cli && pnpm link --global
# または: npm link（同ディレクトリで）
which pw
```

アンリンクするときは `pnpm unlink --global`（または npm の同等コマンド）を参照してください。

**グローバルにしない場合**は、リポジトリルートで **`pnpm exec -- pw …`** を使う方法が手軽です（[Quick Start](#quick-start)）。データの置き場・`PW_ROOT`・Python backend は [docs/local-development.md](docs/local-development.md) を参照。

## Docs（まず読む）

| 種別 | 参照 |
| --- | --- |
| **SSOT の一覧・読む順** | [docs/ssot-index.md](docs/ssot-index.md) |
| **利用イメージ・CLI 契約** | [docs/functional-design.md](docs/functional-design.md) |
| **AI / skills（Codex・Claude 向け手順）** | [docs/skills-spec.md](docs/skills-spec.md) |
| **セットアップの詳細・最短フロー・補足** | [docs/local-development.md](docs/local-development.md) |
| 技術仕様・アーキテクチャ | [docs/architecture.md](docs/architecture.md) |
| リポジトリ構造 | [docs/repository-structure.md](docs/repository-structure.md) |
| 開発ガイドライン | [docs/development-guidelines.md](docs/development-guidelines.md) |
| 本番運用の指針 | [docs/production-operations.md](docs/production-operations.md) |
| ユビキタス言語 | [docs/glossary.md](docs/glossary.md) |
| 参考要件メモ | [docs/requirements.md](docs/requirements.md) |
| README の構成の参考例 | [QMD（`tobi/qmd`）の README](https://github.com/tobi/qmd/blob/main/README.md) |
