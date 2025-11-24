import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ---------- 靜態檔案：先宣告 ----------

// /assets：圖片、CSS
app.use("/assets", express.static(path.join(__dirname, "assets")));

// /js：所有前端 JS 模組，強制 MIME
app.use(
  "/js",
  express.static(path.join(__dirname, "js"), {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith(".js")) {
        res.setHeader("Content-Type", "application/javascript");
      }
    },
  })
);

// 根目錄：僅回傳首頁
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// ---------- fallback：最後才接，回首頁 ----------
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

const port = process.env.PORT || 8080;
app.listen(port, () => console.log(`Frontend running on ${port}`));
