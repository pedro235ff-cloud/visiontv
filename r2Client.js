import { S3Client } from "@aws-sdk/client-s3";

export const s3 = new S3Client({
  region: "auto",
  endpoint:
    "https://b9816d4b7234225650ddaf59a664fa6e.r2.cloudflarestorage.com",
  credentials: {
    accessKeyId: "409b20e11b6b59d68aa0dd8e3f3f621f",
    secretAccessKey: "e28d91840b2f8c4c7a4b515df2a90cb20f952d28134fc727f47baa25bf3e1e8e",
  },
});