import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// 靜態檔 (根目錄 + assets + js 指定 MIME)
app.use(express.static(__dirname));
app.use("/assets", express.static(path.join(__dirname, "assets")));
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

// fallback：任何路徑都回傳首頁或預設頁
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "register.html"));
});

const port = process.env.PORT || 8080;
app.listen(port, () => console.log(`Frontend running on ${port}`));
