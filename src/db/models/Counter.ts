/**
 * Mongoose Counter schema generating sequential ticket codes.
 */
import mongoose, { Schema, type Model } from "mongoose";

interface ICounter {
  _id: string;
  seq: number;
}

const counterSchema = new Schema<ICounter>({
  _id: { type: String, required: true },
  seq: { type: Number, required: true, default: 1000 },
});

const Counter: Model<ICounter> =
  mongoose.models.Counter ?? mongoose.model<ICounter>("Counter", counterSchema);

export async function getNextTicketCode(): Promise<string> {
  const counter = await Counter.findOneAndUpdate(
    { _id: "ticket" },
    [
      {
        $set: {
          seq: { $add: [{ $ifNull: ["$seq", 1000] }, 1] },
        },
      },
    ],
    { upsert: true, new: true, updatePipeline: true },
  );
  return `TKT-${counter.seq}`;
}
