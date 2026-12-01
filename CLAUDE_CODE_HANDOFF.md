# YouTom 共同開発ハンドオフ

最終更新: 2026-12-01
対象リポジトリ: `<repo-root>`
status: active

このファイルは Codex と Claude Code の相互ハンドオフ log。書式・更新タイミングは `.claude/rules/handoff-protocol.md`、汎用ハーネスは `.claude/rules/cross-agent-harness.md`、YouTom 固有 profile は `.claude/rules/project-collaboration-profile.md` を参照。

既存の `.claude/rules/cross-agent-review.md` は旧運用メモとして残し、相互依頼・レビュー・merge 判断はこのファイルと profile に集約する。

---

## 2026-12-01 手順整備（開発〜リリース手順の点検 — Claude Code 作成）

- 対象: feature/release-flow-docs → develop 向け PR
- 主題: 実動確認とリリース手順の不整合を解消し、どちらのエージェントでも実機確認できるようにした
- 変更内容:
  - 実動確認の手順を profile に集約（`--remoteDebuggingPort` + `scripts/cdp.mjs` の eval / shot / size / clear / console）。Playwright 前提だった cross-agent-review.md・CLAUDE.md・AGENTS.md の記述を差し替え
  - release スキル: 署名行のモデル名直書きを廃止、`/perf-review` が無いときの代替、develop 直コミットが例外であることの明記、手順 11（マージ済み feature ブランチ削除）を追加
  - release-checklist: X 投稿書式のハッシュタグを 3 つに統一、同期手順を毎回実行に
  - handoff を整理（68 セクションを docs/handoffs/archive/2026-Q2.md へ退避）
- 実動確認で分かったこと（手順に反映済み）:
  - インストール版 YouTom が起動中だと多重起動防止で dev 版がすぐ終了する → ユーザーに閉じてもらう
  - dev 版はインストール版と同じユーザーデータ（%APPDATA%/youtube-schedule）を使う → 試した操作は元に戻す
- 検証: 手順の全ステップを実機で実行（console の陽性確認＝わざと出した error と例外を検出、停止コマンドが他アプリの Electron を止めないこと）。手順 11 の判定ループは実リポジトリと過去コミットで確認。lint / test（598）/ build pass
- ブラインド評価: 3 シナリオ×2 回。[critical] は全回クリア。2 回目でも新しい不明瞭点が出たため収束条件は未達（反映後の再評価はしていない）
- 解決済み（2026-12-01 追記）:
  - release スキルの公開者: ユーザーの決定により「リリースを指示されていれば、手順 8 の条件（CI・Release 成功、アセット添付）を満たしたうえでエージェントが公開」に統一。手順 6 の注記・手順 8・profile の担当表を修正
  - X 投稿リマインダーフック（リポジトリ外のローカル設定）の参照先を現在のテンプレートの場所へ更新済み
---

## 2026-12-01 リリース完了（v1.25.0 固定ヘッダー・PR 運用の develop 統一・実動確認手順 — Claude Code 作成）

- 対象: develop / master、v1.25.0（https://github.com/harness17/youtube-schedule/releases/tag/v1.25.0）
- 作成者: Claude Code
- 主題: 上部メニューの固定ヘッダー化をリリースし、PR の流れと実動確認の手順を整えた
- 変更内容:
  - #2 固定ヘッダー化: 検索・タブ・日付ナビ（1行超は ▼/▲ で折りたたみ）をヘッダーに集約。インサイトのセクションタブとプレイリスト選択バー（件数・最終取得を1行に）はヘッダー内の差し込み口へ `createPortal` で描画し、状態は各タブに残した。840px の幅制限を撤廃。ジャンプ先は `scroll-padding-top`（ヘッダー高さに連動）で隠れないようにした
  - #3 / #4 PR 運用: #2 を feature → master に直接マージして develop が遅れたため、#3 で同期。GitHub の既定ブランチを develop に変更し、`ci.yml` の `pull_request` に develop を追加。CLAUDE.md / AGENTS.md に「PR の base は develop、master はリリース時のみ」を明記
  - #5 README の既存 Prettier 警告を解消
  - v1.25.0 リリース（README 機能一覧・バージョン更新 → develop → master → タグ → Release 公開 → develop 同期）
  - マージ済み feature ブランチを削除（ローカル 14・リモート 6）
- 触ってはいけない範囲: なし（作業はすべてマージ済み）
- 削除すべきファイル: なし
- セルフ verify: `npm run lint` / `npm run test`（72 files / 598 passed）/ `npm run build` すべて pass。#2〜#5 の CI と v1.25.0 の Release workflow（`latest.yml` が 1.25.0 を指すことを確認）も success
- 実動確認: `npm run dev -- --remoteDebuggingPort 9222` で起動し CDP で操作（手順は profile の「実動確認の手順」、スクリプトは `scripts/cdp.mjs`）
  - 日付ジャンプ後の見出しがヘッダー直下に着地（予定・見逃しタブ）、▼/▲ 展開と高さ追従、インサイト切替、プレイリスト1行バー（幅 700px でも1行）、幅 700 / 1500px で横はみ出しなし
  - 実機で見つけて直した不具合: 起動直後の早期 return でヘッダー高さの計測が一度も走らなかった（callback ref に変更）／ライブカードの光彩がヘッダー左右の余白に透けた（ヘッダー背景を padding 分広げた）
  - ライトテーマ: 設定のダークモードボタンで実際に切り替え、画面全体（ヘッダー・カード）を目視済み（2026-12-01 の手順整備 PR 作業時）
- レビュー観点:
  - 相互レビュー（Codex）は未実施のままユーザー指示で merge・リリースした。必要なら #2 の差分を cross-review する
  - `scripts/cdp.mjs` と実動確認手順は Codex 側でも動くか
- 未解決: 下の「残課題」を参照
- 次アクション:
  - Codex: 作業開始時は develop から feature ブランチを切り、PR は develop 向け（既定ブランチが develop なので base 省略でも可）

---

## 残課題（v1.24.0 から引き継ぎ）

- インサイト「視聴傾向」4 分類の閾値（4 件 / 50%）を実データで確認し、調整するか決める
- `fast-xml-parser` の major upgrade は RSS parser 回帰テストを伴う別タスクとして検討する（moderate 脆弱性は未使用経路のため受容中）
- `StatsTab.jsx` の表示責務が増えている。次に大きく機能を足すときは視聴傾向部分のコンポーネント抽出を検討する
- 詳細は [archive/2026-Q2.md](docs/handoffs/archive/2026-Q2.md) の「2026-06-09 22:44 リリース完了（v1.24.0）」節

---

## アーカイブ

過去セクションはセクション過多を避けるため、以下へ退避済み。

- 2026-05-20〜2026-06-09（68 件・v1.24.0 までリリース済み）
  - 2026-06-09 v1.24.0 リリース・インサイト視聴傾向4指標／推し別視聴済み率（実装・レビュー）（4 件） → [archive/2026-Q2.md](docs/handoffs/archive/2026-Q2.md)
  - 2026-06-03〜06-05 Phase A: App.jsx・SettingsModal・useTabState・AppHeader の分割（Slice 1〜6・完了ゲート）（13 件） → [archive/2026-Q2.md](docs/handoffs/archive/2026-Q2.md)
  - 2026-05-30 配信カード「このチャンネルのみ」絞り込みボタン（1 件） → [archive/2026-Q2.md](docs/handoffs/archive/2026-Q2.md)
  - 2026-05-29 Phase C: main サービス層 helper・refresh phase・videoRepository query の分離（Slice 1〜3）（8 件） → [archive/2026-Q2.md](docs/handoffs/archive/2026-Q2.md)
  - 2026-05-27 Phase B: テストカバレッジ拡充の依頼（1 件） → [archive/2026-Q2.md](docs/handoffs/archive/2026-Q2.md)
  - 2026-05-26 ライブ通知遅延の改善・全体点検・更新安定化（実装・cross-review）（3 件） → [archive/2026-Q2.md](docs/handoffs/archive/2026-Q2.md)
  - 2026-05-21〜05-24 プレイリスト同期 Phase 1〜4・UX 統合・取り込み専用化・タブヘッダー集約（依頼・完了・レビュー）（30 件） → [archive/2026-Q2.md](docs/handoffs/archive/2026-Q2.md)
  - 2026-05-20〜05-21 統計（現インサイト）タブ実装・沈黙判定の調整・チャンネル「今すぐ同期」（8 件） → [archive/2026-Q2.md](docs/handoffs/archive/2026-Q2.md)
- 2026-05-15 Phase 0 〜 2026-05-20 18:42 → `docs/handoffs/archive/CLAUDE_CODE_HANDOFF-2026-05-20-pre-cleanup.md`

運用方針:

- このルートファイルには現在進行中の依頼・レビュー・未解決ゲートだけを残す。
- 完了済みセクションは cleanup 時に `docs/handoffs/archive/` へ退避する（四半期ごとに `YYYY-QN.md`）。`## ` 見出しが 10 を超えたら追記前に退避する。
- 古い履歴を参照する必要がある場合は、上記アーカイブを検索する。
