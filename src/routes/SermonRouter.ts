import express from "express";
import multer from "multer";
import {
  createAudio,
  getAllAudios,
  getAudioById,
} from "../controller/SermonController";

const audioRouter = express.Router();

// Memory storage — the buffer is sent to Cloudinary in the controller
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB max; adjust as needed
});

audioRouter.post("/uploadaudio", upload.single("audio"), createAudio);
audioRouter.get("/allaudios", getAllAudios);
audioRouter.get("/getoneaudio/:id", getAudioById);

export default audioRouter;