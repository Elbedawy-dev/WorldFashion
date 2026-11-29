const http = require("http");
const { Server: SocketIOServer } = require("socket.io");
const env = require("./config/env");
const connectDb = require("./config/db");
const app = require("./app");
const { startOrdersCron } = require("./cron/orders.cron");
const { initSocket } = require("./socket");

const httpServer = http.createServer(app);

const allowedOrigins = env.CLIENT_ORIGIN
  ? env.CLIENT_ORIGIN.split(",").map((s) => s.trim())
  : ["http://localhost:5173"];

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes("*")) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"), false);
    },
    methods: ["GET", "POST"],
    credentials: true,
  },
});

initSocket(io);

// Make io available to Express controllers via req.app.get("io")
app.set("io", io);

connectDb()
  .then(() => {
    startOrdersCron();
    httpServer.listen(env.PORT, () => {
      console.log(`WorldFashion API listening on port ${env.PORT}`);
    });
  })
  .catch((err) => {
    console.error("Database connection failed");
    console.error(err);
    process.exit(1);
  });

