# 分帳計算機 Split-bill

多人共同填寫的分帳網頁。記下每筆花費、誰付錢、誰來分，自動算出**最少次數的轉帳**。
每本帳有自己的連結（`?b=xxxx`），傳給朋友就能一起編輯，不用登入。

## 檔案

| 路徑 | 用途 |
|---|---|
| `index.html` | 整個前端（單一檔案，無建置步驟） |
| `functions/api/ledger.js` | Cloudflare Pages Function：讀寫帳本 |
| `schema.sql` | D1 資料表（函式第一次執行時也會自動建立） |

## 部署到 Cloudflare Pages（一次性設定）

1. **建立 D1 資料庫**：Cloudflare 後台 → Storage & Databases → D1 → Create，名稱例如 `split-bill`。
2. **建立 Pages 專案並連結 GitHub**：Workers & Pages → Create → Pages → *Connect to Git* → 選 `nibuchoo/Split-bill`。
   - Framework preset：**None**
   - Build command：留空
   - Build output directory：`/`
3. **綁定資料庫**：Pages 專案 → Settings → Bindings → Add → D1 database
   - Variable name：**`DB`**（一定要大寫 DB）
   - D1 database：選第 1 步建立的資料庫
4. 綁定後到 Deployments 按 **Retry deployment**（綁定要重新部署才生效）。

之後每次 push 到 `main` 都會自動重新部署。

> 注意：用「拖拉上傳」的方式部署不支援 Functions，頁面會退回「本機模式」（資料只存在各自的瀏覽器）。要共享必須用上面的 Git 連結方式。

## 本機測試

```bash
npx wrangler pages dev . --d1 DB=local-db
```

## API

- `GET  /api/ledger?b=<帳本ID>` → `{ people:[], items:[], meta:[] }`
- `POST /api/ledger` body `{ b, ops:[{ t:"put"|"del", col:"people"|"items"|"meta", id, data }] }`

金額以「分」為單位的整數儲存（`amt: 100000` = 1,000 元）。

## 注意

拿到帳本連結的人都能新增、修改、刪除，請只傳給信任的人。帳本 ID 是 10 碼隨機字元，別人猜不到。
