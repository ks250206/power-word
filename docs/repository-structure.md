# Repository Structure

## 目的

この文書は、リポジトリ内の責務分割と主要ディレクトリの用途を定義する。

## 目標構成

```text
project-root/
  .github/
    workflows/
      ci.yml
  apps/
    cli/
      src/
      tests/
      package.json
  py/
    src/
    tests/
    pyproject.toml
  docs/
    ssot-index.md
    functional-design.md
    data-model.md
    cli-spec.md
    skills-spec.md
    testing-strategy.md
    architecture.md
    repository-structure.md
    development-guidelines.md
    local-development.md
    production-operations.md
    glossary.md
    requirements.md
  steering/
    README.md
    planning/
      iteration-starter.md
    iterations/
      it-01-ssot-bootstrap/
        implementation.md
        todo.md
        work_report.md
  skills/
    codex/
    claude-code/
  tmp/
    converted/
    candidates/
  data/
    app.db
    models/
  AGENTS.md          # エージェント向け SSOT（必須ルール・要約）
  CLAUDE.md          # AGENTS.md への入口（重複本文なし）
  LICENSE            # MIT（著作権表記はファイル内）
  README.md
  package.json
  pnpm-workspace.yaml
  uv.lock
```

## 役割

### `docs/`

SSOT。入口は [ssot-index.md](ssot-index.md)。設計、データモデル、CLI 早見、skills、テスト戦略、アーキテクチャ、開発ガイドライン、用語集を置く。

### `steering/`

イテレーション開始時の計画、TODO、実績を管理する。

### `apps/cli/`

TypeScript 製 CLI 本体とそのテストを置く。

### `py/`

Python 製の文書変換・ML backend を置く。

### `skills/`

Codex / Claude Code 向けの運用 skill を置く。**パイプラインと HITL の位置づけ**は [skills/README.md](../skills/README.md) を先に読む。必須 5 件の `SKILL.md` は `skills/codex/<name>/` に置き（各ファイル先頭に HITL 注意）、`skills/claude-code/<name>/` は codex への参照にとどめる。概要は [skills-spec.md](skills-spec.md)。

### `tmp/`

変換中間成果物、候補 JSON などの一時ファイルを置く。

### `data/`

SQLite DB、ベクトル検索関連ファイル、ローカルモデルを置く。

### `.github/`

GitHub Actions など CI 定義を置く（例: ルートの format / lint / test と `py/` の ruff / pytest）。

## ルール

* 詳細仕様は `docs/` に書き、実装と同時に更新する。
* イテレーションの記録は `steering/iterations/` に集約する。
* 一時生成物は `tmp/` に留め、SSOT に混ぜない。
