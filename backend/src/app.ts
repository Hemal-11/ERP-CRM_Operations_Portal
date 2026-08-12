import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { authRouter } from "./modules/auth/auth.routes";
import { customerRouter } from "./modules/customers/customer.routes";
import { productRouter } from "./modules/products/product.routes";
import { challanRouter } from "./modules/challans/challan.routes";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";

export const app = express();

const allowedOrigins = env.corsOrigin.split(",").map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, Postman)
      if (!origin || env.corsOrigin === "*") {
        return callback(null, true);
      }
      if (allowedOrigins.includes(origin) || allowedOrigins.includes("*")) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);
app.use(morgan(env.nodeEnv === "development" ? "dev" : "combined"));

app.get("/health", (_req, res) => {
  res.status(200).json({ success: true, status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/customers", customerRouter);
app.use("/api/products", productRouter);
app.use("/api/challans", challanRouter);

app.use(notFoundHandler);
app.use(errorHandler);
