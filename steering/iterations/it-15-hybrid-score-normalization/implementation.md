# 実装方針

## 背景

キーワード脚のスコアは CASE 重みの和で最大おおよそ数百、ベクトル脚は `1/(1+distance)` で 1 未満が多い。`mergeHybrid` が生の和だったため、ベクトル寄与が相対的に無視され、事実上キーワード順に近い並びになっていた。

## 今回の変更範囲

* `apps/cli/src/cli.ts`: クエリごとに脚内で `max` 正規化し、`0.5 * kw_norm + 0.5 * vec_norm` で統合する `mergeHybrid`（定数 `HYBRID_WEIGHT_KEYWORD` / `HYBRID_WEIGHT_VECTOR`）。
* `docs/functional-design.md`: `hybrid` / `hybrid-rerank`（リランク前）の統合スコア契約を明記。
* `docs/cli-spec.md`: `search hybrid` の `score` 説明を SSOT に合わせる。
* `apps/cli/tests/cli.test.ts`: 正規化後にベクトルが強いと順位が入れ替わる例を追加。

## 更新対象

* SSOT（functional-design / cli-spec）、CLI 実装・ユニットテスト、本 steering ディレクトリ。

## リスク

* 既存ユーザーが「表示スコアの数値感」に慣れている場合、順位・数値の見え方が変わる。
* 将来 CLI で `--hybrid-weight-*` を足す場合は SSOT と同時更新が必要。
