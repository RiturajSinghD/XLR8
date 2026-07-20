import mongoose from "mongoose";
import { DB_NAME } from "../constant.js";

const connectDB = async () => {
    try {
        const uri = process.env.MONGODB_URI;
        if (!uri) {
            throw new Error("MONGODB_URI environment variable is not defined");
        }
        const connectionInstance = await mongoose.connect(uri, {
            dbName: DB_NAME,
        });
        console.log(`※※ MONGODB Connection established ※※ ${connectionInstance.connection.host}`);
    } catch (error) {
        console.log("MONGODB connection Failed at db/index.js : ", error);
        process.exit(1);
    }
};

export default connectDB