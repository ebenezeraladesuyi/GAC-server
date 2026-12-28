"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/scripts/deleteMissingAudios.ts
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const mongoose_1 = __importDefault(require("mongoose"));
const fs_1 = __importDefault(require("fs"));
const SermonModel_1 = __importDefault(require("../model/SermonModel"));
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../../.env') });
async function deleteMissing() {
    const MONGO = process.env.MONGOOSE_DB;
    if (!MONGO) {
        console.error('❌ No Mongo URI in .env');
        process.exit(1);
    }
    await mongoose_1.default.connect(MONGO);
    console.log('✅ Connected to MongoDB');
    // Step 1: backup the records to a JSON file BEFORE deleting
    const missing = await SermonModel_1.default.find({ audioUrl: { $exists: false } }).lean();
    fs_1.default.writeFileSync('deleted-audios-backup.json', JSON.stringify(missing, null, 2));
    console.log(`💾 Backed up ${missing.length} records → deleted-audios-backup.json`);
    // Step 2: confirm and delete
    const result = await SermonModel_1.default.deleteMany({ audioUrl: { $exists: false } });
    console.log(`🗑️  Deleted ${result.deletedCount} records without audioUrl`);
    const remaining = await SermonModel_1.default.countDocuments();
    console.log(`📊 Remaining records in DB: ${remaining}`);
    await mongoose_1.default.disconnect();
    process.exit(0);
}
deleteMissing().catch((err) => {
    console.error('Crashed:', err);
    process.exit(1);
});
