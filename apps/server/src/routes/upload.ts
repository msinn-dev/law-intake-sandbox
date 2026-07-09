import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Router } from "express";
import multer from "multer";

export const uploadRouter = Router();

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

const R2_CONFIGURED = Boolean(process.env.R2_ENDPOINT && process.env.R2_BUCKET && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY);

const s3 = R2_CONFIGURED
  ? new S3Client({
      region: "auto",
      endpoint: process.env.R2_ENDPOINT,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
      },
    })
  : null;

const LOCAL_UPLOAD_DIR = path.resolve(process.cwd(), ".uploads");
const isProduction = process.env.NODE_ENV === "production";

function uniqueKey(originalname: string): string {
  const ext = path.extname(originalname);
  return `uploads/${Date.now()}-${randomBytes(6).toString("hex")}${ext}`;
}

uploadRouter.post("/upload", upload.array("files", 20), async (req, res) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];

  if (!s3) {
    if (isProduction) {
      return res.status(503).json({ error: "Document upload is temporarily unavailable. Please email your documents directly." });
    }
    // Local-dev fallback so `pnpm dev` works without real R2 credentials.
    try {
      await mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
      const results = await Promise.all(
        files.map(async (f) => {
          const key = uniqueKey(f.originalname).replace("uploads/", "");
          await writeFile(path.join(LOCAL_UPLOAD_DIR, key), f.buffer);
          return { name: f.originalname, url: `/uploads/${key}` };
        }),
      );
      return res.json({ files: results });
    } catch (err) {
      req.log.error(err);
      return res.status(500).json({ error: "Upload failed", detail: err instanceof Error ? err.message : String(err) });
    }
  }

  try {
    const results = await Promise.all(
      files.map(async (f) => {
        const key = uniqueKey(f.originalname);
        await s3.send(new PutObjectCommand({ Bucket: process.env.R2_BUCKET, Key: key, Body: f.buffer, ContentType: f.mimetype }));
        const url = await getSignedUrl(s3, new GetObjectCommand({ Bucket: process.env.R2_BUCKET, Key: key }), { expiresIn: 7 * 24 * 60 * 60 });
        return { name: f.originalname, url };
      }),
    );
    res.json({ files: results });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Upload failed", detail: err instanceof Error ? err.message : String(err) });
  }
});

export { LOCAL_UPLOAD_DIR };
