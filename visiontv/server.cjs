const express = require("express");
const multer = require("multer");
const cors = require("cors");
const AWS = require("aws-sdk");

const app = express();

app.use(cors());
app.use(express.json());

// 📦 upload em memória
const upload = multer({
  storage: multer.memoryStorage(),
});

// 🔥 CONFIG R2 (COLOQUE SUAS KEYS AQUI)
const s3 = new AWS.S3({
  endpoint: "https://b9816d4b7234225650ddaf59a664fa6e.r2.cloudflarestorage.com",
  accessKeyId: "dcf2d6e5e2a06fef9f3ec06ce9fadc40",
  secretAccessKey: "d7d2a0d681d5386eec9992069443d17b3537a7b811a8379f49dc0e06d5cf99f4",
  region: "auto",
  signatureVersion: "v4",
});

// 📁 bucket
const BUCKET = "visiontv";

// 🚀 UPLOAD ROUTE
app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "Nenhum arquivo enviado",
      });
    }

    console.log("UPLOAD RECEBIDO:", req.file.originalname);

    const key = `${Date.now()}-${req.file.originalname}`;

    await s3.putObject({
      Bucket: BUCKET,
      Key: key,
      Body: req.file.buffer,
      ContentType: req.file.mimetype,
    }).promise();

    const url = `https://pub-03471df71cf84cc099e7d8e39937b868.r2.dev/${key}`;

    console.log("UPLOAD OK:", url);

    res.json({
      success: true,
      url,
    });

  } catch (err) {
    console.error("ERRO R2 COMPLETO:");
    console.error(err);

    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
});

// 🟢 TESTE SERVER
app.get("/", (req, res) => {
  res.send("SERVER R2 OK");
});

// 🚀 START
app.listen(3001, () => {
  console.log("Server rodando na porta 3001");
});