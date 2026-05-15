import express from "express"
import dotenv from "dotenv"
import connectDB from "./config/db.js"
import { createClient } from "redis"
import userRoutes from "./routes/user.js"
import { connectRabbitMQ } from "./config/rabbitmq.js"
import cors from "cors"

dotenv.config()

connectDB()

connectRabbitMQ()

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
  throw new Error("REDIS_URL is not defined in environment variables");
}

export const redisClient = createClient({
  url: redisUrl,
})

await redisClient
  .connect()
  .then(()=> console.log("Connected to Redis"))
  .catch((err) => { console.error("Failed to connect to Redis", err);
})

const app = express()

app.use(express.json())

app.use(cors())

app.use("/api/v1", userRoutes)
const port = process.env.PORT

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
})