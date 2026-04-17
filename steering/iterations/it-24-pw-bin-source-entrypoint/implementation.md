# 実装方針

## 背景

`pnpm exec -- pw` は `apps/cli/package.json` の `bin` で `dist/src/main.js` を参照しているため、TypeScript の source を更新しても build を挟まないと旧実装のまま動作する。it-23 の skill 名リネーム後も、stale な dist により旧名の skill link を作ろうとして失敗した。

## 今回の変更範囲

* CLI の `bin` 起動経路を見直し、`pnpm exec -- pw` と global link 後の `pw` が stale dist ではなく最新 source から起動するようにする。
* 必要なら関連ドキュメントのローカル実行手順と品質チェック手順を同期する。
* 再発防止のため、bin 経由の実行を検証するテストを追加する。

## 更新対象

* `apps/cli/package.json`
* `apps/cli` 配下の起動用ファイルとテスト
* `docs/local-development.md` / `docs/development-guidelines.md` / `README.md` のうち必要箇所
* `AGENTS.md`、`steering/README.md`、本 iteration ディレクトリ

## リスク

* `tsx` 依存の起動に切り替える場合、global link 先でも依存解決できることを確認する必要がある。
* 起動経路の変更で Windows / シェル差異が出る可能性があるため、Node 標準 API で完結させる。
