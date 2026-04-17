# 実装方針

## 背景

登録とベクトル化が分離していると、vector 検索が空になりやすい。`register` / `register-batch` 成功時に自動で埋め込みまで行う。

## 今回の変更範囲

* `apps/cli/src/cli.ts`: 登録後に DB を閉じてから Python `embed` / `embed-all` を呼ぶ。
* `apps/cli/src/types.ts`: 埋め込み結果型。
* SSOT・README・skills・cli-spec。
* `vitest.config.ts` でテストタイムアウト延長（初回 GGUF）。

## リスク

* 登録のたびに埋め込みモデル読み込みが走ると遅い（初回・コールドスタート）。
* register の JSON 出力形状が変わる（`embedding` 追加、batch は `{ results, embedding }`）。
