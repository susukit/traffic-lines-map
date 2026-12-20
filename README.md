# 先の渋滞マップ（試作）

白い立体の線画で道路と建物を描き、ルートの「この先 N km」だけ渋滞を色で載せる地図。iPhoneのSafariで開くWebページ。

## ファイル
- `index.html` … 本物の版（Mapbox GL JS 3.36.1、Googleにも切り替え可）。`ahead.js` と同じ場所に置いて https で公開する
- `ahead.js` … ルートの先の区間を切り出して渋滞のかたまりをまとめる計算
- `google-style.json` … Googleで線画に近づけるスタイルのたたき台（Googleのスタイル編集で読み込めるかは未確認）
- `demo.html` … キーなしで動く見本（架空の街）。`demo-src.html` に `ahead.js` を埋め込んで作る
- テスト：`node test_ahead.js`（サンプルのルートで切り出しを確認）

## しくみ
- 道：mapbox-streets-v8 を暗い背景＋白い線で描く自作スタイル、建物は暗い立体＋白い輪郭
- ルート：Directions API `mapbox/driving-traffic` に `annotations=congestion` を付け、区間ごとの渋滞（low/moderate/heavy/severe）を取得
- 先だけ表示：現在地をルートに当てはめ、先の 2/5/10/20km を切り出し、moderate 以上に色
- 3分ごとと画面に戻ったときに引き直し。ルートから150m以上2回外れたら引き直し
- 「周辺」ボタンで mapbox-traffic-v1 の周りの渋滞も薄く表示
- 見え方：「見え方」ボタンで角度（0〜85°）と遠さ（0.4〜4倍）を調整。2本指のつまみ・ひねりで拡大縮小と回転（追従は切れない）。指で変えた見え方も覚える。「向きを戻す」で進行方向に
- 行き先検索：Search Box API forward（ダメなら Geocoding v6）
- キーは localStorage にだけ保存

## Mapboxのキー
1. mapbox.com でアカウントを作る（「Start without a card」でカードなしのお試しも可。お試しはキー1つ・月の上限あり）
2. Tokens ページの Default public token（pk. で始まる）をコピー
3. カード登録した通常アカウントなら、新しいキーを作って URL restrictions に公開先のURLを入れる
4. ページの「設定」にキーを貼る。sk. の秘密キーは使わない

## 確かめていないこと
- 実機のiPhone、本物のMapboxデータでの表示（キーがないため）
- 日本でのdriving-traffic渋滞情報・Search Boxの検索精度（Mapboxの資料に日本の対応範囲の記載なし）

## 地図の会社の比較（2026-12-20）
- Google：色は自由に変えられ傾きも可。Routes API の TRAFFIC_ON_POLYLINE でルートの区間ごとの渋滞（NORMAL/SLOW/TRAFFIC_JAM）が取れる。請求先（カード）登録が必須、渋滞つきルートは高い料金区分
- Apple：MapKit JS は Apple 開発者アカウントのキーが必要。白い線画への描き変えや区間ごとの渋滞を取る方法は資料で見つからず

## 料金の目安（2026-12-20 公式料金ページ）
- Mapbox 無料枠/月：地図読み込み5万回、ルート10万回、検索500セッション（または5万リクエスト）。超えると地図1000回5ドル、ルート1000回2ドル
- Google 無料枠/月：地図1万回、渋滞つきルートは Pro（5000回、1000回10ドル）か Enterprise（1000回、1000回15ドル）。どちらになるかは資料で確定できず
- 自分用（1日2回×30分、3分ごとに引き直し＝月600回程度）ならどちらも0円の見込み

## MapboxとGoogleの切り替え（2026-12-20）
- 設定で両方のキーを入れると、「見え方」の中の「地図 Mapbox / Google」で切り替え。切り替えるとルートと渋滞をその会社で取り直す
- Google：Maps JavaScript API（ベクター地図、DEMO_MAP_ID＋暗い配色）、Routes API（TRAFFIC_AWARE＋TRAFFIC_ON_POLYLINE）、Places API (New) の Text Search を使う。3つとも有効にしたAPIキーが必要
- 違い：Mapboxは白い線画で渋滞4段階・角度85°まで。Googleは暗い標準の地図（線画にするには自分でスタイルを作ってマップIDを設定）で渋滞3段階（激しい渋滞なし）・角度67.5°まで
