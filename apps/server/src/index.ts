import { app } from "./app.js";
import { logger } from "./logger.js";

const port = Number(process.env.PORT);
if (!Number.isFinite(port) || port <= 0) {
  throw new Error("PORT environment variable must be set to a positive number.");
}

app.listen(port, () => {
  logger.info(`Server listening on port ${port}`);
});
