# 実装方針

## 背景

初回スライスで `convert → register → keyword search` までは通ったため、次に埋め込み生成とベクトル検索を本接続する。

## 今回の変更範囲

* `docs/` に自動モデルダウンロード前提を反映
* Python backend に GGUF 埋め込み生成と sqlite-vss 連携を追加
* TypeScript CLI に `embed` / `embed-all` / `search vector` / `search hybrid` / `similar` を追加
* テスト追加

## 更新対象

* `docs/functional-design.md`
* `docs/architecture.md`
* `docs/local-development.md`
* `docs/production-operations.md`
* `apps/cli/*`
* `py/*`

## リスク

* `sqlite-vss` と `llama-cpp-python` は環境差異があるため、依存導入と初回モデル取得の失敗時メッセージを明確にする必要がある。
