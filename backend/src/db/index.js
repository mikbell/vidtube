import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";
import dotenv from "dotenv";

dotenv.config({ path: "./.env" });

const uri = process.env.MONGO_URI;

const connectDb = async () => {
  try {
    if (!uri) {
      throw new Error("MONGO_URI is not defined in environment variables");
    }

    const connectionInstance = await mongoose.connect(uri, {
      dbName: DB_NAME,
    });

    console.log(
      `✓ MongoDB connected successfully! DB Host: ${connectionInstance.connection.host}`
    );
    console.log(`✓ Database name: ${DB_NAME}`);
  } catch (err) {
    console.error("✗ MongoDB connection error:", err.message);
    process.exit(1);
  }
};

export default connectDb;