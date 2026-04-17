---
name: pw-search-powerwords
description: 検索意図に応じて keyword / vector / hybrid / hybrid-rerank 等の pw search を使い分ける。
---

# pw-search-powerwords

> **登録フローとの関係**: この skill は**既存辞書の検索**のみ。新規語を辞書に載せるときは **HITL → `pw-register-approved`** の流れを別途踏む（ここでは `register` しない）。

## 目的

利用者の質問に対し、キーワード一致・ベクトル類似・ハイブリッド・リランクのどれが適切か判断し、対応する `pw search` サブコマンドを実行する。結果を人間が読みやすい形で要約する。

## 手順

1. **キーワードで十分**なら `pnpm exec -- pw search keyword "<query>"`。
2. **意味的な近さ**が必要で埋め込み済みなら `search vector` または `search hybrid`。
3. **クエリ拡張とリランク**が必要なら `search hybrid-rerank`（初回はモデル取得と時間に注意。概要は [architecture.md](../../../docs/architecture.md)）。
4. 1 件の詳細は `pnpm exec -- pw show <entry-id>`、類似エントリは `pw similar <entry-id>`。

## 守ること

* 検索は CLI 経由（DB を直接クエリしない）。
* vector / hybrid 系は埋め込みが無いと期待どおり動かない場合がある（`register` 経由で自動埋め込み済みなら通常は問題なし。旧データのみ `embed` / `embed-all` を検討）。

## 参照

* [docs/skills-spec.md](../../../docs/skills-spec.md)
* [docs/architecture.md](../../../docs/architecture.md)
