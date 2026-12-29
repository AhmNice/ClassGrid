import { Redis } from "ioredis";
import config from "./config.js";
export const redis_client = new Redis(config.REDIS_URL);
