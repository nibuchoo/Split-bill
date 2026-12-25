# 分帳計算機 Split-bill

多人共同填寫的分帳網頁。記下每筆花費、誰付錢、誰來分，自動算出**最少次數的轉帳**。
每本帳有自己的連結（`?b=xxxx`），傳給朋友就能一起編輯，不用登入。

## 檔案

| 路徑 | 用途 |
|---|---|
| `public/index.html` | 整個前端（單一檔案，無建置步驟） |
| `worker.js` | Cloudflare Worker 入口：提供靜態頁面與 `/api/ledger` |
| `functions/api/ledger.js` | 帳本讀寫邏輯（D1），Worker 與 Pages Function 共用 |
| `wrangler.jsonc` | Worker 設定（資產目錄、D1 綁定 `DB`） |
| `schema.sql` | D1 資料表（程式第一次執行時也會自動建立） |

## 部署到 Cloudflare Workers（建議）

Workers & Pages → Create → Import a repository → 選 `nibuchoo/Split-bill`：

- 專案名稱：`split-bill`（要和 `wrangler.jsonc` 的 `name` 一樣）
- 組建命令：留空
- 部署命令：`npx wrangler deploy`

第一次部署時會自動建立名為 `split-bill` 的 D1 資料庫並綁定為 `DB`。
之後每次 push 到 `main` 都會自動重新部署。網址：`https://split-bill.<帳號>.workers.dev`

## 部署到 Cloudflare Pages（替代方式）

建立 Pages 專案連結此 repo，Build output directory 填 `public`，
再到 Settings → Bindings 新增 D1，Variable name 填 `DB`，然後重新部署。

## 本機測試

```bash
npx wrangler dev
```

## API

- `GET  /api/ledger?b=<帳本ID>` → `{ people:[], items:[], meta:[] }`
- `POST /api/ledger` body `{ b, ops:[{ t:"put"|"del", col:"people"|"items"|"meta", id, data }] }`

金額以「分」為單位的整數儲存（`amt: 100000` = 1,000 元）。

## 注意

拿到帳本連結的人都能新增、修改、刪除，請只傳給信任的人。帳本 ID 是 10 碼隨機字元，別人猜不到。
