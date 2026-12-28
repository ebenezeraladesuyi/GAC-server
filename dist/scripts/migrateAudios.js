"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const dotenv_1 = __importDefault(require("dotenv"));
const mongoose_1 = __importDefault(require("mongoose"));
// import cloudinary from '../config/cloudinary';
const SermonModel_1 = __importDefault(require("../model/SermonModel"));
const cloudinary2_1 = __importDefault(require("../config/cloudinary2"));
// Load .env from project root
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../../.env') });
const LOCAL_AUDIO_DIR = process.env.LOCAL_AUDIO_DIR ||
    path_1.default.resolve(__dirname, '../../Uploads/audio');
async function migrateAudios() {
    var _a;
    const MONGO = process.env.MONGOOSE_DB;
    if (!MONGO) {
        console.error('❌ No Mongo URI found in .env (checked MONGO_URI, MONGODB_URI, DATABASE_URL)');
        process.exit(1);
    }
    console.log('📁 Local audio dir:', LOCAL_AUDIO_DIR);
    if (!fs_1.default.existsSync(LOCAL_AUDIO_DIR)) {
        console.error('❌ Local audio dir does not exist:', LOCAL_AUDIO_DIR);
        console.error('   Set LOCAL_AUDIO_DIR in .env or put files in Uploads/audio/');
        process.exit(1);
    }
    await mongoose_1.default.connect(MONGO);
    console.log('✅ Connected to MongoDB');
    const audios = await SermonModel_1.default.find().sort({ createdAt: -1 });
    console.log(`📦 Found ${audios.length} audio records in DB\n`);
    let migrated = 0;
    let alreadyDone = 0;
    let missingFile = 0;
    let failed = 0;
    const missing = [];
    for (const aud of audios) {
        if (aud.audioUrl) {
            alreadyDone++;
            continue;
        }
        const filePath = path_1.default.join(LOCAL_AUDIO_DIR, aud.audio);
        if (!fs_1.default.existsSync(filePath)) {
            console.log(`⚠️  Missing local file: ${aud.title}`);
            console.log(`    Expected: ${filePath}\n`);
            missingFile++;
            missing.push(`${aud._id} | ${aud.title} | ${aud.audio}`);
            continue;
        }
        try {
            console.log(`⬆️  Uploading: ${aud.title}`);
            const result = await cloudinary2_1.default.uploader.upload(filePath, {
                resource_type: 'video',
                folder: 'sermons/audio',
                public_id: aud._id.toString(),
                overwrite: true,
                eager: [{ bit_rate: '64k', format: 'mp3' }],
                eager_async: false,
            });
            aud.audioUrl = result.secure_url;
            aud.publicId = result.public_id;
            await aud.save();
            console.log(`✅ Done: ${aud.title}\n`);
            migrated++;
        }
        catch (err) {
            console.error(`❌ Failed: ${aud.title}`);
            console.error('   Full error:', err);
            console.error('   Message:', err === null || err === void 0 ? void 0 : err.message);
            console.error('   Response:', ((_a = err === null || err === void 0 ? void 0 : err.response) === null || _a === void 0 ? void 0 : _a.data) || (err === null || err === void 0 ? void 0 : err.error));
            failed++;
        }
    }
    console.log(`
══════════════════════════════════════
Migration complete
  ✅ Migrated:         ${migrated}
  ⏭️  Already done:     ${alreadyDone}
  ⚠️  Missing file:     ${missingFile}
  ❌ Failed:            ${failed}
  📊 Total in DB:       ${audios.length}
══════════════════════════════════════
`);
    if (missing.length > 0) {
        console.log('Missing files (need to be sourced from backups / YouTube / church):');
        missing.forEach((m) => console.log(`  - ${m}`));
        console.log('\nWrite these to a file for later re-migration:');
        fs_1.default.writeFileSync('missing-audios.txt', missing.join('\n'));
        console.log('  → missing-audios.txt');
    }
    await mongoose_1.default.disconnect();
    process.exit(0);
}
migrateAudios().catch((err) => {
    console.error('Migration crashed:', err);
    process.exit(1);
});
