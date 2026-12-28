"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAudioById = exports.getAllAudios = exports.createAudio = void 0;
const SermonModel_1 = __importDefault(require("../model/SermonModel"));
const cloudinary2_1 = __importDefault(require("../config/cloudinary2"));
const axios_1 = __importDefault(require("axios"));
// ── Upload new audio ─────────────────────────────────────────────
const createAudio = async (req, res) => {
    try {
        const { title, author } = req.body;
        if (!req.file) {
            return res.status(400).json({ message: "Audio file is required" });
        }
        // Upload buffer to Cloudinary
        // Compression: eager transformation produces a 64k mp3 (~50% smaller)
        const result = await new Promise((resolve, reject) => {
            const stream = cloudinary2_1.default.uploader.upload_stream({
                resource_type: "video",
                folder: "sermons/audio",
                eager: [{ bit_rate: "64k", format: "mp3" }],
                eager_async: false,
            }, (error, result) => {
                if (error)
                    reject(error);
                else
                    resolve(result);
            });
            stream.end(req.file.buffer);
        });
        const savedAudio = await SermonModel_1.default.create({
            title,
            author,
            audio: result.original_filename || result.public_id,
            audioUrl: result.secure_url,
            publicId: result.public_id,
        });
        return res.status(200).json({
            message: "audio uploaded",
            data: savedAudio,
        });
    }
    catch (error) {
        console.error("createAudio error:", error);
        return res.status(400).json({
            message: "audio failed to upload",
            data: error === null || error === void 0 ? void 0 : error.message,
        });
    }
};
exports.createAudio = createAudio;
// ── Get all audios ───────────────────────────────────────────────
const getAllAudios = async (req, res) => {
    try {
        const allAudios = await SermonModel_1.default.find().sort({ createdAt: -1 });
        return res.status(200).json({
            message: "all audios gotton",
            data: allAudios,
        });
    }
    catch (error) {
        return res.status(400).json({
            message: "failed to get all audio",
            data: error,
        });
    }
};
exports.getAllAudios = getAllAudios;
// ── Get / download one audio ─────────────────────────────────────
// Proxies through the server so the download has a friendly filename.
// For playback, the frontend uses audioUrl directly (no backend needed).
const getAudioById = async (req, res) => {
    try {
        const audio = await SermonModel_1.default.findById(req.params.id);
        if (!audio) {
            return res.status(404).json({ message: "Audio not found" });
        }
        if (!audio.audioUrl) {
            return res.status(404).json({ message: "Audio URL not set (not migrated)" });
        }
        // Stream from Cloudinary
        const response = await axios_1.default.get(audio.audioUrl, {
            responseType: "stream",
        });
        const safeName = `${audio.title} - ${audio.author}.mp3`
            .replace(/[\\/:*?"<>|]/g, "_"); // strip illegal filename chars
        res.setHeader("Content-Type", "audio/mpeg");
        res.setHeader("Content-Disposition", `attachment; filename="${safeName}"`);
        response.data.pipe(res);
    }
    catch (error) {
        console.error("Error fetching audio:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};
exports.getAudioById = getAudioById;
