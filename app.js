
const dotenv = require("dotenv");
dotenv.config();

// Local development must use this project's .env file. This prevents a
// stale DB_NAME from a parent terminal from making Gaming Helper read the
// Playcode database. Production environment variables remain unchanged.
if (process.env.NODE_ENV === "development") {
  dotenv.config({ override: true });
}

const cluster = require("cluster");
const http = require("http");
const os = require("os");
/**
 * Main application entry point for Gaming Helper Admin Panel backend.
 */
const express = require("express");
const cors = require("cors");
const path = require("path");
const { setupPrimary: setupSocketClusterPrimary } = require("@socket.io/cluster-adapter");

const { connectRedis } = require("./config/redis");
const registerRoutes = require("./config/routes");
const registerSwagger = require("./config/swagger");
const errorHandler = require("./errors/errorHandler");

const port = Number(process.env.PORT) || Number(process.env.SERVER_PORT) || 3001;
// WORKERS caps the number of copies (Premium dev shares a server with Playcode live); default: one per core
const numCPUs = Number(process.env.WORKERS) > 0 ? Number(process.env.WORKERS) : os.cpus().length;

/*
master process
*/

if (cluster.isMaster) {

  console.log(`Master ${process.pid} is running`);

  // Socket.IO cluster adapter primary — must run BEFORE cluster.fork so
  // workers inherit the IPC channel used to fan out emits across workers.
  setupSocketClusterPrimary();
  cluster.setupPrimary({ serialization: "advanced" });

  // Create workers
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }

  // Premium: remove warnings of members who met the target, every 15 minutes (one process only).
  setInterval(() => {
    require("./services/premiumLevelService")
      .clearMetWarnings()
      .catch((e) => console.error("[premium-levels]", e.message));
  }, 15 * 60 * 1000);

  // Restart dead workers
  cluster.on("exit", (worker) => {

    console.log(`Worker ${worker.process.pid} died`);

    console.log("Starting a new worker...");

    cluster.fork();

  });

} else {

  /*
  worker processes
  */

  const app = express();

  // Middlewares
  app.use(cors());

  // Users arriving from Gaming Helper (has its own, larger body limit)
  app.use("/api/premium-move", require("./routes/premiumMoveRouter"));

  app.use(express.json());

  app.use(express.urlencoded({ extended: true }));

  // Static Uploads
  app.use(
    "/uploads",
    express.static(path.join(__dirname, "assets/uploads"))
  );

  // Swagger
  registerSwagger(app);

  // Routes
  registerRoutes(app);

  // Error Handler
  app.use(errorHandler);

  /*
  | Start Server
*/

  const startServer = async () => {

    try {

      // Redis Connection
      await connectRedis();

      // Wrap Express in an HTTP server so Socket.IO can attach to the same port.
      const server = http.createServer(app);
      const { setupSocketServer } = require("./sockets/socketServer");
      setupSocketServer(server);

      // Bind 0.0.0.0 by default so both IPv4 (127.0.0.1) and IPv6 (::1)
      // reach the server. Passing "localhost" on Windows Node binds to ::1
      // only, which breaks IPv4 fetch calls like our internal webhook.
      server.listen(port, process.env.SERVER_HOST || "0.0.0.0", () => {

        console.log(
          `Worker ${process.pid} running on port ${port}`
        );

      });

      server.on("error", (error) => {

        if (error.code === "EADDRINUSE") {

          console.error(
            `Port ${port} is already in use`
          );

        } else {

          console.error(
            "Server failed to start:",
            error.message
          );

        }

        process.exit(1);

      });

    } catch (error) {

      console.error(
        "Failed to start server:",
        error.message
      );

      process.exit(1);

    }

  };

  startServer();

}



// // old code

// require("dotenv").config();

// const express = require("express");
// const { connectRedis } = require("./config/redis");
// const registerRoutes = require("./config/routes");
// const registerSwagger = require("./config/swagger");
// const errorHandler = require("./errors/errorHandler");
// const cors = require("cors");
// const path = require("path");

// const app = express();
// app.use(cors());
// const port = Number(process.env.PORT) || 3005;


// app.use(express.json());
// app.use(express.urlencoded({ extended: true }));
// app.use('/uploads', express.static(path.join(__dirname, 'assets/uploads')))

// registerSwagger(app);
// registerRoutes(app);
// app.use(errorHandler);

// const startServer = async () => {
//   try {
//     await connectRedis();

//     const server = app.listen(port, () => {
//       console.log(`Server running on port ${port}`);
//     });

//     server.on("error", (error) => {
//       if (error.code === "EADDRINUSE") {
//         console.error(
//           `Port ${port} is already in use. Stop the process using this port or change PORT in your .env file.`
//         );
//       } else {
//         console.error("Server failed to start:", error.message);
//       }

//       process.exit(1);
//     });
//   } catch (error) {
//     console.error("Failed to start server:", error.message);
//     process.exit(1);
//   }
// };

// startServer();
