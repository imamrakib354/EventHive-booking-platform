import app from "./app";
import config from "./config";
import { initDB } from "./db/db";

const main = async () => {
  await initDB();
  app.listen(config.port || 3000, () => {
    console.log(`The Express server is running on port ${config.port || 3000}`);
  });
};

if (!process.env.VERCEL) {
  main().catch((error) => {
    console.error("Failed to start server", error);
    process.exitCode = 1;
  });
}

export default app;
