import express, { urlencoded } from "express";
import cors from "cors";
import { exec } from "child_process"; // Correct import for exec
import cookieParser from "cookie-parser";

const app = express();

// basic configurations for your express
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));

app.use(cookieParser());

// cors configurations
app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(",") || "http://localhost:5173",
    credentials: true,
    method: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// import the routes

import healthCheckRouter from "./routes/healthcheck.routes.js";
import authRegister from "./routes/auth.routes.js";

app.use("/api/v1/healthcheck", healthCheckRouter);
app.use("/api/v1/auth/", authRegister);

app.get("/", (req, res) => {
  res.send(`
    <button style="background-color: #007bff; color: white; padding: 15px 30px; border: none; border-radius: 8px; cursor: pointer; font-size: 18px; font-weight: bold;">Run Command</button>
    <script>
      document.querySelector('button').addEventListener('click', () => {
        fetch('/run-command')
          .then(res => res.text())
          .then(msg => alert(msg))
          .catch(err => console.error(err));
      });
    </script>
  `);
});

app.get("/run-command", (req, res) => {
  exec("node src/testEmail.js", (error, stdout, stderr) => {
    if (error) {
      console.error(`Error: ${error.message}`);
      return res.send("Command failed!");
    }
    res.send(`Command output: ${stdout || stderr}`);
  });
});

export default app;
