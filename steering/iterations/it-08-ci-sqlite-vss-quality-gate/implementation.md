# 実装方針

## 背景

[docs/architecture.md](../../../docs/architecture.md) の残課題に「sqlite-vss の導入手順と CI 上の扱い」があり、リグレッション検知のため GitHub Actions で品質ゲートを用意する。

## 今回の変更範囲

* `.github/workflows/` に Linux 上で TypeScript と Python の format / lint / test / build を実行するワークフロー
* Prettier は CI では `--check`（書き換えなし）
* `PW_HEAVY_E2E` は設定しないため vitest の重い E2E はスキップのまま
* SSOT に CI で実行するコマンドと前提（Ubuntu・sqlite-vss・ネイティブ依存の可能性）を追記

## 更新対象

* `docs/architecture.md`
* `docs/local-development.md`
* `package.json`（`fmt:check`）
* `apps/cli/package.json`（`fmt:check`）
* `AGENTS.md` / `steering/README.md`
* `.github/workflows/ci.yml`

## リスク

* `llama-cpp-python` が Linux ランナーで wheel 取得に失敗する場合、ビルド用に `cmake` / `build-essential` が必要になる。失敗時は workflow に明示し、`implementation.md` にメモする。
* Python のマイナーバージョン差で wheel 互換が変わるため、CI では Python 3.12 を固定する。
