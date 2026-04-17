# 作業報告

## 実施内容

* キーワード脚・ベクトル脚それぞれについて `max(scores)` を分母とする正規化（空または max≤0 のときは 1 でガード）を導入し、等重み（0.5 / 0.5）で重み付き和する `mergeHybrid` に変更した。
* `hybrid` / `hybrid-rerank` のリランク前候補は同一関数を通るため、一箇所の修正で両方に反映される。
* SSOT（`functional-design.md`）と `cli-spec.md` に契約を記載し、ユニットテストで「ベクトルが強くキーワードが弱いと順位が入れ替わる」ことを確認した。

## 品質チェック

* `pnpm --filter @power-word/cli fmt`
* `pnpm --filter @power-word/cli lint`
* `pnpm --filter @power-word/cli test`

いずれも成功。

## 残課題

* CLI オプションでの重み変更は本イテレーションではスコープ外（将来の SSOT 更新とセットで検討）。
