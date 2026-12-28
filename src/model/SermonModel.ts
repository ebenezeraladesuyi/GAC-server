import mongoose, { Schema, Document } from "mongoose";

export interface IAudio extends Document {
  title: string;
  audio: string;
  audioUrl?: string;
  publicId?: string;
  author: string;
  createdAt: Date;
  updatedAt: Date;
}

const audioSchema = new Schema<IAudio>(
  {
    title: { type: String, required: true },
    audio: { type: String, required: true },
    audioUrl: { type: String },
    publicId: { type: String },
    author: { type: String, required: true },
  },
  { timestamps: true }
);

const audioModel = mongoose.model<IAudio>("Audio", audioSchema);
export default audioModel;