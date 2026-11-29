import app from "./app";
import config from "./config";
import { initDB } from "./db/db";

const main = () => {
    initDB();
    app.listen(config.port, () => {
        console.log(`The Express server is running on the port ${config.port}`);
    });
};

main();
