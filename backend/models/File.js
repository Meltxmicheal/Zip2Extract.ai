const mongoose = require("mongoose");

const FileNodeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    path: { type: String, required: true },
    type: { type: String, enum: ["file", "folder"], required: true },
    size: { type: Number, default: 0 },
    extension: { type: String, default: null },
    content: { type: String, default: null }, // stored for small files
    children: [{ type: mongoose.Schema.Types.Mixed }], // recursive for folders
    language: { type: String, default: "plaintext" }, // for Monaco Editor
  },
  { _id: false }
);

const FileSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // ── ZIP metadata ─────────────────────────────────────────────────────────
    originalName: { type: String, required: true },
    storagePath: { type: String, required: true }, // disk path or S3 key
    storageType: { type: String, enum: ["local", "s3"], default: "local" },

    // ── Sizes ─────────────────────────────────────────────────────────────────
    zipSize: { type: Number, required: true },   // bytes before extract
    extractedSize: { type: Number, default: 0 }, // total extracted bytes

    // ── File tree (extracted structure) ───────────────────────────────────────
    fileTree: { type: mongoose.Schema.Types.Mixed, default: null },
    totalFiles: { type: Number, default: 0 },
    totalFolders: { type: Number, default: 0 },

    // ── Status ────────────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: ["uploading", "processing", "ready", "error", "deleted"],
      default: "uploading",
    },
    errorMessage: { type: String, default: null },

    // ── AI ────────────────────────────────────────────────────────────────────
    aiSummary: { type: String, default: null },
    aiSummaryGeneratedAt: { type: Date, default: null },

    // ── Sharing ───────────────────────────────────────────────────────────────
    isShared: { type: Boolean, default: false },
    shareToken: { type: String, default: null, index: true },
    shareExpiry: { type: Date, default: null },
    sharePermission: {
      type: String,
      enum: ["view", "edit"],
      default: "view",
    },

    // ── Tags / Labels ─────────────────────────────────────────────────────────
    tags: [String],

    // ── Soft delete ───────────────────────────────────────────────────────────
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Indexes ───────────────────────────────────────────────────────────────────
FileSchema.index({ owner: 1, createdAt: -1 });
FileSchema.index({ shareToken: 1 });
FileSchema.index({ status: 1 });

// ── Virtual: formatted size ───────────────────────────────────────────────────
FileSchema.virtual("formattedSize").get(function () {
  const bytes = this.zipSize;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1073741824) return `${(bytes / 1048576).toFixed(1)} MB`;
  return `${(bytes / 1073741824).toFixed(1)} GB`;
});

module.exports = mongoose.model("File", FileSchema);
