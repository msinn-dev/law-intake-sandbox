import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import pinoHttp from "pino-http";
import { requireUser } from "./auth/requireUser.js";
import { healthRouter } from "./routes/health.js";
import { sessionRouter } from "./routes/session.js";
import { LOCAL_UPLOAD_DIR, uploadRouter } from "./routes/upload.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const app = express();

app.use(pinoHttp());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/uploads", express.static(LOCAL_UPLOAD_DIR));

const apiRouter = express.Router();
apiRouter.use(healthRouter);
apiRouter.use(requireUser, sessionRouter);
apiRouter.use(requireUser, uploadRouter);
app.use("/api", apiRouter);

if (process.env.NODE_ENV === "production") {
  // Single-service deploy: the built frontend's dist/public sits as a sibling
  // package directory (apps/web/dist/public) — same convention as the original app.
  const publicDir = path.join(__dirname, "../../web/dist/public");
  app.use(express.static(publicDir));
  app.use((_req, res) => {
    res.sendFile(path.join(publicDir, "index.html"));
  });
}
