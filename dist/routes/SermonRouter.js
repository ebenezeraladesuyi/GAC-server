"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const multer_1 = __importDefault(require("multer"));
const SermonController_1 = require("../controller/SermonController");
const audioRouter = express_1.default.Router();
// Memory storage — the buffer is sent to Cloudinary in the controller
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB max; adjust as needed
});
audioRouter.post("/createaudio", upload.single("audio"), SermonController_1.createAudio);
audioRouter.get("/allaudios", SermonController_1.getAllAudios);
audioRouter.get("/getoneaudio/:id", SermonController_1.getAudioById);
exports.default = audioRouter;
