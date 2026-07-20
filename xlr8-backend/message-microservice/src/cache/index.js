import { createClient } from "redis"

const connectRedis = async () => {
    try {
        const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
        const useTls = process.env.REDIS_TLS === "true" || redisUrl.startsWith("rediss://");

        const clientOptions = {
            url: redisUrl
        };

        if (useTls) {
            clientOptions.socket = {
                tls: true,
                rejectUnauthorized: false
            };
        }

        const redisClient = createClient(clientOptions);

        redisClient.on("error", (err) => console.error("Redis Client Error", err));

        await redisClient.connect();
        console.log("※※ REDIS Connection established ※※");

        return redisClient;
    } catch (error) {
        console.error("REDIS connection failed at db/redis.js:", error);
        process.exit(1);
    }
};

export default connectRedis
