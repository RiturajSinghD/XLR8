import { createClient } from "redis";

const connectRedis = async () => {
    try {
        const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
        const useTls = process.env.REDIS_TLS === "true" || redisUrl.startsWith("rediss://");

        const clientOptions = {
            url: redisUrl,
            pingInterval: 10000,
            socket: {
                keepAlive: 5000,
                reconnectStrategy: (retries) => Math.min(retries * 100, 3000)
            }
        };

        if (useTls) {
            clientOptions.socket.tls = true;
            clientOptions.socket.rejectUnauthorized = false;
        }

        const redisClient = createClient(clientOptions);

        redisClient.on("error", (err) => {
            if (err?.code === "ECONNRESET" || err?.message?.includes("Socket closed")) {
                console.log("※※ REDIS Connection reconnecting... ※※");
            } else {
                console.error("Redis Client Error", err);
            }
        });

        await redisClient.connect();
        console.log("※※ REDIS Connection established ※※");

        return redisClient;
    } catch (error) {
        console.error("REDIS connection failed at db/redis.js:", error);
        process.exit(1);
    }
};

export default connectRedis;
