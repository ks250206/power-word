# 作業報告

## 実施内容

* Python バックエンドでモデル取得時に `PW_ROOT` 直下だけでなくリポジトリ既定の `data/models` も参照するようにした
* `huggingface_hub` の closed client に対する 1 回の再試行を追加した
* 埋め込みモデルの `n_ctx` を縮小して負荷を下げた
* `register` / `register-batch` は、DB 登録後に自動埋め込みだけ失敗しても成功扱いで `embedding.status = "error"` を返すようにした
* Python テストと CLI テストを更新した

## 品質チェック

* `pnpm fmt`
* `pnpm lint`
* `pnpm test`
* `uv run ruff format src tests`
* `uv run ruff check src tests`
* `uv run pytest`
* `git diff --check`

## 残課題

* `.agents/` が未追跡で残っているため、必要なら別途整理する
