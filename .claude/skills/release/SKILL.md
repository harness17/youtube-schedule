---
name: release
description: >
  Electron アプリ（youtube-schedule）のリリース作業を行う。
  「リリース」「公開して」「バージョン上げて」「v1.x.x にして」などと言われたら必ずこのスキルを使う。
  patch / minor / major どのバンプか明示されていない場合はユーザーに確認してから進める。
---

# release スキル

@../../rules/release-checklist.md

## 概要

`v*` タグを push すると GitHub Actions（`.github/workflows/release.yml`）が
Windows インストーラーをビルドして GitHub Releases に自動公開する。
このスキルはその前段の「バージョン管理・ドキュメント・公開」を担う。

## ブランチ戦略

```
feature/xxx → develop → master（リリース時のみ）
```

- 開発は `develop` または `feature/xxx` で行う
- リリース時のみ develop → master にマージ
- master への直接コミット禁止
- 例外: このスキルの README・バージョン更新コミット（手順 3・4）と develop 同期（手順 10）は develop へ直接コミット・push する。通常の機能開発は feature/xxx → develop 向け PR

コミットメッセージ末尾の `<Co-Authored-By 行>` は、その時点でシステムが指定する Co-Authored-By 行に置き換える（モデル名を直書きしない）。

---

## 手順

### 1. バンプ種別を確認

ユーザーが明示していなければ必ず聞く。

| 種別  | 例               | 変更内容          |
| ----- | ---------------- | ----------------- |
| patch | バグ修正のみ     | `1.0.0` → `1.0.1` |
| minor | 後方互換の新機能 | `1.0.0` → `1.1.0` |
| major | 破壊的変更       | `1.0.0` → `2.0.0` |

現在のバージョンは `package.json` の `"version"` を読んで確認する。

### 2. 事前検証（/verify）

`/verify` スキルを実行して lint・test・build がすべてパスすることを確認する。
失敗があればリリース作業に進まない。

続けて `/perf-review` でパフォーマンス改善候補を確認する。高・中優先度の指摘があれば修正してから `/verify` をやり直す。
`/perf-review` スキルが使えない環境では、前回のリリースタグからの差分（`git diff <前回のタグ>..develop -- src/renderer`、例: `git diff v1.24.1..develop -- src/renderer`）で、描画のたびに走る重い処理・ループ内の計測や DOM 操作・不要な再描画が増えていないかを手で確認し、確認した内容をユーザーに報告する。

### 3. README 機能一覧の更新

`README.md` の「機能」セクションを確認し、今回のリリースで追加・変更した機能を反映する。
`release-checklist.md` の「README 機能一覧の更新」ルールに従う。

更新後は develop ブランチでコミットする：

```bash
git add README.md
git commit -m "docs: README に vX.X.X の変更内容を反映

<Co-Authored-By 行>"
```

### 4. package.json のバージョンを更新

`Edit` ツールで `"version"` の値だけを変更する。

```bash
git add package.json
git commit -m "chore: bump version to X.X.X

<Co-Authored-By 行>"
```

### 5. develop → master マージ

```bash
git checkout master
git pull origin master   # リモートと乖離していないか確認
git merge --no-ff develop -m "Release vX.X.X

<Co-Authored-By 行>"
```

### 6. タグ作成 → push

```bash
git tag vX.X.X
git push origin master develop --tags
```

> ⚠️ **手動で `gh release create` しないこと。** Release ワークフローがタグ push を検知し、**draft** リリースを自動作成してアセット（exe / latest.yml）を添付する。
> 手動で公開済みリリースを先に作ると、アセットがアップロードされ終わるまでの数分間「`latest.yml` が無い公開リリース」が露出し、起動中アプリの自動更新チェックが **404（UPDATE_CHECK_FAILED）** になる。
> 公開は手順 8 で、ノートを入れた draft を `--draft=false` にして行う。ユーザーがリリースを指示していれば、手順 8 の公開条件を満たしたうえでエージェントが公開する。

### 7. CI と Release ワークフローの完了を確認する

push すると **CI**（lint + test）と **Release**（build + publish）が同時に起動する。
**両方** がパスしてからリリースノート公開に進む。

まず起動した run ID を取得する：

```bash
gh run list --limit 5 --json databaseId,name,status,conclusion
```

CI（`CI` という名前）と Release（`Release` という名前）の run ID を確認し、それぞれ待つ：

```bash
# CI ワークフローを待つ
gh run watch <CI の run-id>

# Release ワークフローを待つ
gh run watch <Release の run-id>
```

**CI が失敗した場合**（lint/test エラー）：

- ログを確認する → `develop` に戻って fix コミットを積む（**master への直接修正は禁止**）
- タグを削除してから再作成する：`git tag -d vX.X.X && git push origin :refs/tags/vX.X.X`
- その後、Step 3〜4（必要なら README 再コミット）→ Step 5（develop → master マージ）→ Step 6（タグ作成 → push）をやり直す
- タグが古いコミットを指したままだと Release ワークフローは再トリガーされず、GitHub Releases の成果物も古い HEAD で固定されるため、タグ打ち直しは必須

```bash
gh run view <run-id> --log-failed 2>&1 | tail -60
```

**Release が失敗した場合**（ビルド/publish エラー）：

```bash
gh run view <run-id> --log-failed 2>&1 | tail -60
```

### 8. リリースノートを書いて公開

Release ワークフロー（`.github/workflows/release.yml`）はタグ push 時に **draft 状態の GitHub Release** を自動作成する。このステップはその draft に本文を入れて `--draft=false` で公開する作業。

公開すると起動中の YouTom に自動更新が届く。次の条件をすべて満たしたときだけ、エージェントが公開してよい。

- ユーザーがこのリリース（バージョン番号を含む）を明示的に指示している（「準備して」「下書きまで」など公開を含まない指示なら、ノートを入れた draft で止めてユーザーに渡す）
- 手順 7 の CI と Release ワークフローがどちらも成功している
- draft にインストーラー（`*-setup.exe`）と `latest.yml` が添付されている（`gh release view vX.X.X --json isDraft,assets`）

公開後は、自動更新が参照する `latest.yml` が新しいバージョンを指していることを確かめて報告する。

```bash
gh release download vX.X.X --pattern latest.yml --dir <作業用の一時ディレクトリ> --clobber
head -1 <作業用の一時ディレクトリ>/latest.yml   # version: X.X.X
```

`release-checklist.md` の「リリースノートの作成」ルールに従い、ユーザー視点で内容を整理する。
コミット差分は以下で取得する（`A..B` は「B に含まれ A に含まれない」の意）：

```bash
git log --oneline <前バージョンタグ>..vX.X.X
```

```bash
gh release edit vX.X.X \
  --draft=false \
  --title "vX.X.X" \
  --notes "$(cat <<'EOF'
## vX.X.X — <主題>

### 新機能
- ...

### バグ修正
- ...
EOF
)"
```

### 9. X（Twitter）投稿テキストを生成

`release-checklist.md` の「X（Twitter）広告テキストの生成」ルールに従い生成する。
生成したテキストをそのままコピーできる形でユーザーに提示する。

### 10. develop との同期

リリースのたびに必ず実行する（master にはリリース用のマージコミットが増えているため）。develop へ直接コミット・push する（ブランチ戦略の例外）。

```bash
git checkout develop
git merge --no-ff master -m "chore: sync develop with master (vX.X.X)

<Co-Authored-By 行>"
git push origin develop
```

この後は develop にいる状態で手順 11 に進む（日常の開発も develop で行う）。

### 11. マージ済み feature ブランチの削除

`origin/develop` に取り込み済みの `feature/*` ブランチを片付ける。今回のリリース分に限らず、以前に取り込まれて残っているものも対象にする。コマンドは Git Bash で実行する（PowerShell では動かない）。

1. 最新化し、開いている PR の元ブランチ（消さないもの）を確認する

```bash
git fetch origin --prune
open_heads=$(gh pr list --state open --limit 200 --json headRefName --jq '.[].headRefName')
echo "開いている PR の元ブランチ: $open_heads"
```

2. ローカル・リモートの `feature/*` を、同じ基準（`origin/develop`）で判定する

```bash
current=$(git branch --show-current)
# develop の本流（first-parent）上のコミット。ここを指すブランチはまだ独自のコミットが無い
mainline=$(git rev-list --first-parent origin/develop)
for b in $(git for-each-ref --format='%(refname:short)' refs/heads/feature refs/remotes/origin/feature); do
  name=${b#origin/}
  if echo "$open_heads" | grep -qx "$name"; then echo "KEEP(open PR)  $b"
  elif [ "$b" = "$current" ]; then echo "KEEP(current)  $b"
  elif echo "$mainline" | grep -qx "$(git rev-parse "$b")"; then echo "KEEP(new)      $b"
  elif git merge-base --is-ancestor "$b" origin/develop; then echo "DELETE         $b"
  else echo "KEEP(unmerged) $b"; fi
done
# feature/ 以外で取り込み済みの作業ブランチ（報告用。消さない）
git branch --merged origin/develop --format='%(refname:short)' | grep -vE '^(develop|master|feature/)'
```

- `KEEP(new)`: develop の本流上のコミットを指している＝作ったあと独自のコミットが無いブランチ。リリースのコミットで develop が先へ進んでいても、本流上にあるので取り込み済みとは扱わない（このリポジトリのマージは `--no-ff` なので、取り込み済みの feature のコミットは本流ではなくマージの 2 本目の親の側にある）
- `KEEP(current)`: 今いるブランチ。`KEEP(open PR)`: 開いている PR（向き先は問わない）の元ブランチ

3. `DELETE` の一覧をユーザーに見せて確認を取り、了承されたものだけを 1 本ずつ消す。リモートを先に消してからローカルを消す（追跡先が先に消えていれば、ローカルの `-d` は develop を基準に判定される）

```bash
git push origin --delete feature/xxx   # リモート。origin/ を外した名前で指定
git fetch origin --prune
git branch -d feature/xxx              # ローカル。-D は使わない（未マージなら拒否される）
```

- `KEEP(unmerged)` `KEEP(new)` `KEEP(open PR)` と、`feature/` 以外の取り込み済みブランチ（`codex/*` など）は消さずに一覧をユーザーへ報告する。`feature/` 以外を消すかどうかはユーザーに任せる
- それでも `git branch -d` が「not yet merged to refs/remotes/origin/…」で止まったときは、手順 2 で `DELETE` 判定だったことを確かめてから、`git branch --unset-upstream feature/xxx` の後にもう一度 `-d` を実行する

---

## よくあるエラーと対処

| エラー                            | 原因                                       | 対処                                                                                                 |
| --------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| CI が lint/test 失敗              | ローカルでは通ったが CI 環境で差異         | `gh run view <id> --log-failed` でエラー確認 → fix コミット → タグ打ち直し                           |
| `Cannot create symbolic link`     | Windows でシンボリックリンク作成不可       | ローカルビルド不可。GitHub Actions を使う                                                            |
| `403 Forbidden` on release create | `GITHUB_TOKEN` に `contents: write` がない | `.github/workflows/release.yml` の `permissions` を確認                                              |
| ワークフローがトリガーされない    | タグが古いコミットを指している             | `git tag -d vX.X.X && git push origin :refs/tags/vX.X.X && git tag vX.X.X && git push origin vX.X.X` |
