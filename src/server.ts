import app from "./app";
import config from "./config";
import { init_database } from "./config/initDB";

const start_server = async () => {
    try {
        await init_database();
        console.log("database connected");

        const port = config.port || 3000;
        app.listen(port, () => {
            console.log(`server running on port ${port}`);
        });
    } catch (error) {
        console.log("failed to connect server", error);
    }
};

start_server();