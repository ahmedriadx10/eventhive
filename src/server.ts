import app from "./app";
import config from "./config";
import initDb from "./db/initDb";

const startServer = async () => {
  try {
 await initDb()
    app.listen(config.port, () => {
      console.log(`Server is running on port ${config.port}`);
    });
  } catch (error) {
    console.error("Error from initialize server", error);
  }
};

startServer();
