# Local Development

## 位置づけ

この文書はローカル開発環境のセットアップと日常作業の手順を扱う。[README.md](../README.md) には初めて使う人向けの手順の骨子とコピペ例を置き、**例外・モデル・CI・開発者向けコマンド**などの詳細はここに集約する。

## 前提

* Nix を使う場合は、この文書に導入手順と開発シェルの入り方を追記する。
* TypeScript は `pnpm`、Python は `uv` を使う。
* **現状のリポジトリには `justfile` が無い。** 日常のコマンドはルートで `pnpm` スクリプトを使う（`pnpm fmt` / `pnpm lint` / `pnpm test` など）。`just` を導入する場合は、この文書と README の記述をあわせて更新する。

## 最短の利用フロー（手元）

リポジトリルートをカレントにした状態での例。依存導入後は **`pnpm exec -- pw <args>`** を使う（`exec` の直後の `--` が重要）。`pw` の bin は source を直接起動するので、**source 変更のたびに build を挟まなくても**最新実装が使われる。**`pnpm run pw -- <args>`** でもよいが、先頭に `> power-word@ …` が出るので、見栄えを揃えたいときは exec か **`pnpm run -s pw -- <args>`**。開発時は `pnpm --filter @power-word/cli dev -- <args>` に置き換えてもよい。

1. **依存の導入**

   ```bash
   pnpm install
   cd py && uv sync && cd ..
   ```

   `uv sync` で Python に **`markitdown[pdf]`**（[py/pyproject.toml](../py/pyproject.toml)）が入り、PDF を `convert` する際に利用される。

   リポジトリ外から `pw` を使いたい場合は、`apps/cli` で `pnpm link --global` を実行する。解除は同じ場所で `pnpm unlink --global`。

2. **試用用のソースファイルを用意**（例: `~/tmp/sample.txt` に数行のテキスト。PDF も可だが、**実申請書をリポジトリにコミットしないこと**）。

3. **変換**（stdout に JSON。`source_document_id` と `converted_text_path` を控える）

   ```bash
   pnpm exec -- pw convert ~/tmp/sample.txt
   ```

4. **登録用 JSON を作成**（1 エントリの形・必須フィールドは [functional-design.md](functional-design.md) の `pw register --input` とカテゴリ定義に従う）。`source_document_id` には手順 3 の値を入れる。

5. **登録**

   ```bash
   pnpm exec -- pw register --input /path/to/entry.json
   ```

6. **キーワード検索**（埋め込みなしで試せる）

   ```bash
   pnpm exec -- pw search keyword "検索語"
   ```

7. **ベクトル検索・hybrid・similar** を使う場合は、対象エントリの **`pw embed --entry-id <id>`**（または `embed-all`）が必要。初回は埋め込み GGUF のダウンロードに時間とディスクを要する。

8. **`hybrid-rerank`** はクエリ拡張・リランク・埋め込みを伴う。初回は複数の GGUF 取得と実行時間に注意（概要は [architecture.md](architecture.md)・[glossary.md](glossary.md)）。

`PW_ROOT` を設定しない場合、データはリポジトリ直下の `data/`・`tmp/` に作られる。別ディレクトリで試す場合は `export PW_ROOT=/path/to/dir` とする。

## 初期セットアップ方針

初回 bootstrap では TypeScript CLI と Python backend を分けて管理する。

1. 開発シェル起動方法（Nix 等を使う場合）
2. ルートでの `pnpm install` 手順
3. `py/` 配下での `uv sync` 手順
4. sqlite-vss とローカルモデルの配置方法
5. ルートの `pnpm` スクリプト一覧（`package.json` の `scripts`）

## 日常コマンド（現状）

```bash
pnpm install
cd py && uv sync
pnpm fmt
pnpm lint
pnpm test
pnpm build
```

## 一時ファイル

* 変換済みテキストは `tmp/converted/`
* 候補 JSON は `tmp/candidates/`

## モデル取得

* 埋め込みモデルは初回 `embed` 実行時に自動ダウンロードする。
* `search hybrid-rerank` はクエリ拡張・埋め込み（vector 脚）・リランク用の GGUF をそれぞれ初回利用時に取得する（サブプロセスごとに別モデルが読み込まれる）。
* 保存先は `data/models/` とする。
* オフライン環境で使う場合は、事前にモデル取得済み状態を作る。

## 重い end-to-end テスト

* 実モデルを読み込む統合テストは `PW_HEAVY_E2E=1` を設定したときのみ実行する（未設定時はスキップ）。
* 初回は Hugging Face から複数 GB 級のダウンロードが発生し、CPU では数分かかる場合がある。

## CI（GitHub Actions）とローカルでの揃え方

プッシュ・PR 時に [.github/workflows/ci.yml](../.github/workflows/ci.yml) が実行される。ローカルで同等のチェーンを再現する例:

```bash
pnpm install
pnpm fmt:check
pnpm lint
pnpm test
pnpm build
cd py && uv sync && uv run ruff format --check src tests && uv run ruff check src tests && uv run pytest
```

* `fmt:check` は Prettier の検証のみ（ファイルは書き換えない）。開発時の自動整形は `pnpm fmt`。
* CI では `PW_HEAVY_E2E` を付けないため、vitest の重い E2E はスキップされる。

## 補足

環境構築の詳細が確定したら、この文書を最初に更新し、README には要約だけを残す。
