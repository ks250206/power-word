# テスト戦略

## 方針

* **モックは原則使わない**（実 DB・実ファイル・CLI・Python backend を優先）。例外を設ける場合は [development-guidelines.md](development-guidelines.md) と整合させ、理由を残す。
* **カバレッジ目標は 80% 以上**（言語別の測定方法はリポジトリの設定に従う）。
* TypeScript は **vitest**、Python は **pytest**。

## レイヤ別の観点

| レイヤ | 観点の例 |
| --- | --- |
| CLI | サブコマンド統合、`--json`、既知の失敗パス |
| DB / リポジトリ | スキーマ前提の読み書き、重複・外部キー |
| Python backend | MarkItDown 呼び出し、埋め込み・検索・sqlite-vss 利用の経路 |
| 検索 | keyword / hybrid のマージ等の純粋ロジック（実装箇所に合わせる） |

重い実モデルを読む E2E は **`PW_HEAVY_E2E`** 等でガードし、CI では既定オフにする方針は [architecture.md](architecture.md)・[local-development.md](local-development.md) に従う。

## 実行コマンド

format / lint / test の具体コマンドは **[development-guidelines.md](development-guidelines.md)** の「イテレーション完了時の品質チェック」を用いる（本書にコマンドを二重に書かない）。
