const mongoose = require('mongoose');

const fileNodeSchema = new mongoose.Schema({
  name: String,
  path: String,
  type: { type: String, enum: ['file', 'folder'] },
  size: Number,
  extension: String,
  content: String,        // for small files, stored inline
  contentPath: String,    // for large files, stored on disk
  children: [this],
  language: String,
  lastModified: { type: Date, default: Date.now }
}, { _id: false });

const projectSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  originalFileName: String,
  description: String,
  fileTree: fileNodeSchema,
  totalFiles: { type: Number, default: 0 },
  totalSize: { type: Number, default: 0 },
  extractedPath: String,
  cloudinaryFileUrl: String,
  isPublic: { type: Boolean, default: false },
  shareToken: String,
  tags: [String],
  aiSummary: String,
  status: { type: String, enum: ['uploading', 'processing', 'ready', 'error'], default: 'uploading' },
  errorMessage: String,
  uploadedAt: { type: Date, default: Date.now },
  expiryDate: { type: Date, index: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Project', projectSchema);
