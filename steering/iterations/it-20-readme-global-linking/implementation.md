# 実装方針

## 背景

README に、`git clone` 後に `pnpm link --global` で `pw` を PATH に載せ、別ディレクトリから操作する導線が明示されていない。また、コマンド早見はコマンドブロックだけなので用途が拾いにくい。

## 今回の変更範囲

* README に global pnpm link の手順を追加
* コマンド一覧を「直前に `#` コメントで説明を書く」形式に変更
* 必要なら関連 docs の参照文を同期

## 更新対象

* `README.md`
* 必要なら `docs/local-development.md`
* `AGENTS.md`
* `steering/README.md`

## リスク

* README を説明過多に戻さないようにする必要がある
* global link 手順はローカル開発手順と矛盾しないようにする必要がある
