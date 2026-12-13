/**
 * MongoDB connection helper using Mongoose with explicit database name selection.
 */
import mongoose from "mongoose";

export async function connectToDatabase(
  mongoUri: string,
  dbName: string,
): Promise<mongoose.Connection> {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  await mongoose.connect(mongoUri, {
    dbName,
    bufferCommands: false,
  });
  return mongoose.connection;
}
