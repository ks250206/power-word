---
name: pw-convert-source
description: ソースファイルを power-word CLI の convert で AI 可読テキストにし、作業用パスに保存する。
---

# pw-convert-source

> **パイプライン上の位置**: このあと **pw-extract-powerwords → `pw-review-candidates`（HITL：人が登録する語を承認）→ `pw-register-approved`** と続く。**HITL を経ずに `register` しない**（[skills/README.md](../../../skills/README.md)）。

## 目的

申請書・研究計画書などのソースファイルを、CLI の正規コマンド `convert` 経由で AI 可読テキストへ変換する。抽出やカテゴリ判断は行わない。

## 手順

1. リポジトリルートでビルド済みであることを確認する（未ビルドなら [local-development.md](../../../docs/local-development.md) に従う）。
2. `pnpm exec -- pw convert <ファイルパス>` を実行する（`PW_ROOT` を使う場合は事前に環境変数を設定）。
3. 標準出力の JSON から `source_document_id` と変換済みテキストの参照先を控える。
4. 後続の `pw-extract-powerwords` 用に、変換テキストを `tmp/converted/` 等の作業用パスに残す運用にする（`tmp/` は git 対象外）。

## 守ること

* DB を直接触らない。
* CLI 以外で独自に PDF/Word を無劣化変換しない（MarkItDown 等は CLI / Python backend の責務）。

## 参照

* [docs/skills-spec.md](../../../docs/skills-spec.md)
* [docs/functional-design.md](../../../docs/functional-design.md)
