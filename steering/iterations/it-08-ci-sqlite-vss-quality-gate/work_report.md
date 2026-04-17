# 作業報告

## 実施内容

* `steering/iterations/it-08-ci-sqlite-vss-quality-gate/` を作成し、AGENTS / steering README を更新した。
* [.github/workflows/ci.yml](../../../.github/workflows/ci.yml) を追加し、Ubuntu 上で `pnpm fmt:check` / lint / test / build、`py/` で `uv sync`・ruff・pytest を実行するようにした。
* `py/pyproject.toml` の dev に `ruff` を追加し、`uv.lock` を更新した。
* ルートと `apps/cli` に `fmt:check` スクリプトを追加した。
* [docs/architecture.md](../../../docs/architecture.md)、[docs/local-development.md](../../../docs/local-development.md)、[docs/development-guidelines.md](../../../docs/development-guidelines.md)、[docs/repository-structure.md](../../../docs/repository-structure.md)、[README.md](../../../README.md) を更新した。

## 品質チェック

* `pnpm install`
* `pnpm fmt:check`
* `pnpm lint`
* `pnpm test`
* `pnpm build`
* `cd py && uv sync && uv run ruff format --check src tests && uv run ruff check src tests && uv run pytest`
* `git diff --check`

## 残課題

* Linux ランナーで `llama-cpp-python` の wheel が得られない場合は、ジョブログを見て `cmake` 手順やバージョン固定を追加する。
* `pnpm install --frozen-lockfile` が失敗する場合は lockfile の更新をコミットする。
