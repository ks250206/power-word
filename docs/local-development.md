# Local Development

## 位置づけ

この文書はローカル開発環境のセットアップと日常作業の手順を扱う。README には概要だけを書き、詳細はここに集約する。

## 前提

* Nix を使う場合は、この文書に導入手順と開発シェルの入り方を追記する。
* `just` を開発コマンドの入口にする。
* TypeScript は `pnpm`、Python は `uv` を使う。

## 初期セットアップ方針

現時点では実装が未着手のため、具体コマンドは bootstrap 時に確定させる。少なくとも以下を整備する。

1. 開発シェル起動方法
2. `pnpm install` 手順
3. `uv sync` 手順
4. sqlite-vss とローカルモデルの配置方法
5. `just help` で確認できる日常コマンド一覧

## 日常コマンドの想定

```bash
just help
just fmt
just lint
just test
```

## 一時ファイル

* 変換済みテキストは `tmp/converted/`
* 候補 JSON は `tmp/candidates/`

## 補足

環境構築の詳細が確定したら、この文書を最初に更新し、README には要約だけを残す。
