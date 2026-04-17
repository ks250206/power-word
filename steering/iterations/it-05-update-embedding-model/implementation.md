# 実装方針

## 背景

埋め込みモデルを `hf:Qwen/Qwen3-Embedding-0.6B-GGUF/Qwen3-Embedding-0.6B-Q8_0.gguf` へ更新する要請があった。

## 今回の変更範囲

* `docs/` に記載した埋め込みモデル名の更新
* 再埋め込みや運用上の注意点の明確化

## 更新対象

* `docs/architecture.md`
* `docs/requirements.md`
* 必要に応じて `docs/production-operations.md`

## リスク

* 既存埋め込みとの互換性がなくなるため、保存済みベクトルの再生成前提を明示する必要がある。
