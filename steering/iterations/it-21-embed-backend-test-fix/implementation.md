# 実装方針

## 背景

`tests/cli.test.ts` の `registers an entry and finds it with keyword search` が、`register` 後の自動埋め込みで失敗している。現在の再現メッセージは `Cannot send a request, as the client has been closed.` で、Hugging Face モデル取得経路が疑わしい。

## 今回の変更範囲

* Python バックエンドの埋め込み失敗原因の特定と修正
* 必要ならモデル取得処理の防御強化
* 関連テストの確認
* 作業記録の同期

## 更新対象

* `py/src/power_word_backend.py`
* 必要なら Python テスト
* `AGENTS.md`
* `steering/README.md`

## リスク

* モデル取得の挙動を変えると初回ダウンロード経路に影響する
* キャッシュ済み・未キャッシュ双方のケースを壊さない必要がある
