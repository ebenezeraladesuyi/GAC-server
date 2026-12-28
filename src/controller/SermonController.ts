import { Request, Response } from "express";
import audioModel from "../model/SermonModel";
import cloudinary from "../config/cloudinary2";
import axios from "axios";

// ── Upload new audio ─────────────────────────────────────────────
export const createAudio = async (req: Request, res: Response) => {
  try {
    const { title, author } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: "Audio file is required" });
    }

    // Upload buffer to Cloudinary
    // Compression: eager transformation produces a 64k mp3 (~50% smaller)
    const result: any = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          resource_type: "video",
          folder: "sermons/audio",
          eager: [{ bit_rate: "64k", format: "mp3" }],
          eager_async: false,
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(req.file!.buffer);
    });

    const savedAudio = await audioModel.create({
      title,
      author,
      audio: result.original_filename || result.public_id, // keep a readable name
      audioUrl: result.secure_url,
      publicId: result.public_id,
    });

    return res.status(200).json({
      message: "audio uploaded",
      data: savedAudio,
    });
  } catch (error: any) {
    console.error("createAudio error:", error);
    return res.status(400).json({
      message: "audio failed to upload",
      data: error?.message,
    });
  }
};

// ── Get all audios ───────────────────────────────────────────────
export const getAllAudios = async (req: Request, res: Response) => {
  try {
    const allAudios = await audioModel.find().sort({ createdAt: -1 });
    return res.status(200).json({
      message: "all audios gotton",
      data: allAudios,
    });
  } catch (error) {
    return res.status(400).json({
      message: "failed to get all audio",
      data: error,
    });
  }
};

// ── Get / download one audio ─────────────────────────────────────
// Proxies through the server so the download has a friendly filename.
// For playback, the frontend uses audioUrl directly (no backend needed).
export const getAudioById = async (req: Request, res: Response) => {
  try {
    const audio = await audioModel.findById(req.params.id);

    if (!audio) {
      return res.status(404).json({ message: "Audio not found" });
    }

    if (!audio.audioUrl) {
      return res.status(404).json({ message: "Audio URL not set (not migrated)" });
    }

    // Stream from Cloudinary
    const response = await axios.get(audio.audioUrl, {
      responseType: "stream",
    });

    const safeName = `${audio.title} - ${audio.author}.mp3`
      .replace(/[\\/:*?"<>|]/g, "_"); // strip illegal filename chars

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeName}"`
    );

    response.data.pipe(res);
  } catch (error) {
    console.error("Error fetching audio:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};