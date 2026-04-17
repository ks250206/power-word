# power-word

パワーワード辞書構築・検索 CLI のリポジトリです。詳細仕様は `docs/` を SSOT とし、この README は最小限の入口だけを扱います。

## Quick Start

```bash
pnpm install
cd py && uv sync
cd ..
pnpm --filter @power-word/cli dev -- --help
```

## Docs

| 種別 | 参照 |
| --- | --- |
| 機能設計（構成・データモデル・API） | [docs/functional-design.md](docs/functional-design.md) |
| 技術仕様・アーキテクチャ | [docs/architecture.md](docs/architecture.md) |
| リポジトリ構造 | [docs/repository-structure.md](docs/repository-structure.md) |
| 開発ガイドライン | [docs/development-guidelines.md](docs/development-guidelines.md) |
| ローカル開発・CI との揃え方（重い E2E `PW_HEAVY_E2E` 含む） | [docs/local-development.md](docs/local-development.md) |
| 本番運用の指針 | [docs/production-operations.md](docs/production-operations.md) |
| ユビキタス言語 | [docs/glossary.md](docs/glossary.md) |
| 参考要件メモ | [docs/requirements.md](docs/requirements.md) |
