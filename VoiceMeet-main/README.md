# Teams Chat TTS Reader

Microsoft Teamsの会議チャットを監視し、新規メッセージをローカルTTSで読み上げ、さらに画面上にニコニコ風の流れるコメント（弾幕）として表示するツールです。

## 特徴

- ✅ Graph API不要（既存ブラウザのCDP接続で認証状態を再利用）
- ✅ ローカルTTS（VOICEVOX使用、ずんだもん等の高品質日本語音声）
- ✅ クロスプラットフォーム（Windows/Mac/Linux）
- ✅ 認証情報の保存・抽出なし
- ✅ ニコニコ風コメントのオーバーレイ表示（クリック操作の邪魔をしないポインター無効）
- ✅ 3つの動作モードに対応（TTSのみ／コメントのみ／両方）

## 前提条件

1. **Node.js** (v18以上)
2. **VOICEVOX** アプリケーション
   - ダウンロード: https://voicevox.hiroshiba.jp/
   - インストール後、起動しておく
3. **Chrome/Edge** をデバッグモードで起動

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. VOICEVOXの起動

1. VOICEVOXアプリをダウンロード・インストール
2. VOICEVOXを起動（自動的にAPIサーバーが `http://localhost:50021` で起動します）
3. 好きなキャラクター（ずんだもん等）を選択

### 3. 環境変数の設定

```bash
cp .env.example .env
# 必要に応じて.envを編集

主な設定:
- `CDP_URL`: Chrome/EdgeのCDP接続先（通常は`http://localhost:9222`）
- `VOICEVOX_URL`: VOICEVOX APIのURL（省略可）
- `VOICEVOX_SPEAKER`: VOICEVOXのスピーカーID（省略可）
- `MODE`: 動作モード（`tts` | `overlay` | `both`）。未設定時は起動時に選択メニューを表示し、デフォルトは`both`。
```

### 4. ブラウザをデバッグモードで起動

**Windows (Edge):**
```cmd
"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --remote-debugging-port=9222 --user-data-dir="C:\Users\%USERNAME%\AppData\Local\Microsoft\Edge\User Data"
```

**Windows (Chrome):**
```cmd
"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir="%LOCALAPPDATA%\Google\Chrome\User Data"
```

**Mac (Chrome):**
```bash
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222 --user-data-dir="$HOME/Library/Application Support/Google/Chrome"
```

**Linux (Chrome):**
```bash
google-chrome --remote-debugging-port=9222 --user-data-dir="$HOME/.config/google-chrome"
```

### 5. Teamsにログイン

起動したブラウザで https://teams.microsoft.com にアクセスしてログイン

## 実行

```bash
# ビルド
npm run build

# 実行
npm start

# または開発モード
npm run dev
```

## 使い方

1. Teamsで会議に参加
2. 会議画面で「チャット」を開く
3. ツールを起動
4. 新規メッセージが投稿されると、選択したモードに応じて読み上げ・オーバーレイ表示が動作します

## 動作モード

- `tts`: 読み上げのみ
- `overlay`: 画面オーバーレイの流れる文字のみ
- `both`(デフォルト): 読み上げと流れる文字の両方

設定方法:
- `.env`で`MODE=tts|overlay|both`を指定
- もしくは未指定時、起動時のメニューで`1(TTS) / 2(Overlay) / 3(Both)`から選択

## トラブルシューティング

### "VOICEVOX API Error" / "ECONNREFUSED"

- VOICEVOXアプリが起動しているか確認
- `http://localhost:50021/docs` にアクセスしてAPIが動作しているか確認
- `.env`で`VOICEVOX_URL`を明示的に指定

### 音声が出ない

- VOICEVOXアプリで音声が再生できるか確認
- システムの音量設定を確認

### "No browser contexts found"

- ブラウザがデバッグモードで起動しているか確認
- `http://localhost:9222/json/version` にアクセスして接続可能か確認

### CDP 接続が `ECONNREFUSED ::1:9222` になる

- ブラウザを `--remote-debugging-port=9222` で起動しているか確認
- `.env` の `CDP_URL` を `http://127.0.0.1:9222` に変更（IPv6 環境で `localhost` が ::1 になる場合に有効）

### チャットが検出されない

- Teamsの会議画面でチャットパネルが開いているか確認
- ブラウザのコンソールでエラーが出ていないか確認

### キャラクターを変更したい

`.env`で`VOICEVOX_SPEAKER`を設定:
- `1` = ずんだもん（ノーマル）
- `3` = ずんだもん（ツンツン）
- `8` = 春日部つむぎ
- `10` = 雨晴はう
- その他はVOICEVOXアプリで確認

## ライセンス

MIT
