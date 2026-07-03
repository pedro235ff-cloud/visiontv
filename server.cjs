const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

const express = require("express");
const multer = require("multer");
const { S3Client } = require("@aws-sdk/client-s3");
const { Upload } = require("@aws-sdk/lib-storage");
const cors = require("cors");
const { PassThrough } = require("stream");

const app = express();
app.use(cors());

const upload = multer();

// FORÇADO NO CÓDIGO: Não depende mais do .env para o bucket!
const BUCKET_NAME = "visiontv"; 

const ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const ACCESS_KEY = process.env.R2_ACCESS_KEY_ID;
const SECRET_KEY = process.env.R2_SECRET_ACCESS_KEY;

const s3Client = new S3Client({
  region: "auto",
  endpoint: `https://${ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: ACCESS_KEY,
    secretAccessKey: SECRET_KEY,
  },
});

app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "Nenhum arquivo enviado." });
    }

    const stream = new PassThrough();
    stream.end(req.file.buffer);

    const parallelUploads3 = new Upload({
      client: s3Client,
      params: {
        Bucket: BUCKET_NAME, // Estático e seguro aqui
        Key: `${Date.now()}-${req.file.originalname}`,
        Body: stream,
        ContentType: req.file.mimetype,
      },
      queueSize: 4,
      partSize: 1024 * 1024 * 5, 
      leavePartsOnError: false,
    });

    await parallelUploads3.done();

    const fileUrl = `https://${BUCKET_NAME}.r2.cloudflarestorage.com/${parallelUploads3.params.Key}`;

    return res.json({ success: true, url: fileUrl });
  } catch (error) {
    console.error("Erro interno no R2:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

app.listen(3001, () => {
  console.log("=========================================");
  console.log("  VISIONTV BACKEND PRONTO E FORÇADO!     ");
  console.log(`  Usando Bucket fixo: ${BUCKET_NAME}    `);
  console.log("=========================================");
});