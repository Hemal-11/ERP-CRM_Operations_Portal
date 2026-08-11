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

app.use(helmet());
app.use(cors({ origin: env.corsOrigin, credentials: true }));
app.use(express.json());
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
