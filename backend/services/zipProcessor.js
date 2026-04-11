const AdmZip = require('adm-zip');
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');
const Project = require('../models/Project');
const logger = require('../utils/logger');

/**
 * Download remote file (http/https) or copy local absolute path into destPath
 */
const downloadOrCopyFile = (url, destPath) => {
  if (!/^https?:\/\//i.test(url)) {
    return fs.promises.copyFile(url, destPath);
  }
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(destPath);
    const lib = url.startsWith('https') ? https : http;
    lib.get(url, (response) => {
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        file.close();
        fs.unlink(destPath, () => {});
        return downloadOrCopyFile(response.headers.location, destPath).then(resolve).catch(reject);
      }
      if (response.statusCode !== 200) {
        file.close();
        fs.unlink(destPath, () => {});
        return reject(new Error(`Download failed: HTTP ${response.statusCode}`));
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(destPath, () => {});
      reject(err);
    });
  });
};

/**
 * Process ZIP file asynchronously
 * Downloads from Cloudinary, extracts, builds tree, saves to DB
 */
exports.processZipFile = async (uploadRecord) => {
  const { _id: uploadId, userId, filename, fileUrl, originalFilename } = uploadRecord;

  try {
    logger.info(`Processing ZIP: ${filename} for user ${userId}`);

    // Convert ObjectId to string
    const userIdString = userId?.toString?.() || String(userId);

    // Download file from Cloudinary to temp location
    const tempDir = path.join(process.env.UPLOAD_PATH || './uploads', 'temp', uuidv4());
    fs.mkdirSync(tempDir, { recursive: true });
    
    const tempFilePath = path.join(tempDir, originalFilename);
    
    await downloadOrCopyFile(fileUrl, tempFilePath);

    logger.info(`ZIP fetched for processing: ${filename}`);

    // Extract ZIP
    const extractDir = path.join(process.env.UPLOAD_PATH || './uploads', userIdString, uuidv4());
    fs.mkdirSync(extractDir, { recursive: true });

    const zip = new AdmZip(tempFilePath);
    zip.extractAllTo(extractDir, true);

    // Build file tree
    const fileTree = buildFileTree(zip, extractDir);
    const entries = zip.getEntries();
    const totalFiles = entries.filter(e => !e.isDirectory).length;
    const totalSize = entries.reduce((sum, e) => sum + (e.header.size || 0), 0);

    logger.info(`Extracted ${totalFiles} files, total size: ${totalSize} bytes`);

    // Create project record with 3-day expiry
    const uploadedAt = new Date();
    const expiryDate = new Date(uploadedAt.getTime() + 3 * 24 * 60 * 60 * 1000);
    
    const project = await Project.create({
      userId,
      name: originalFilename.replace('.zip', ''),
      originalFileName: originalFilename,
      fileTree,
      totalFiles,
      totalSize,
      extractedPath: extractDir,
      cloudinaryFileUrl: fileUrl,
      uploadedAt,
      expiryDate,
      status: 'ready'
    });

    // Update upload record
    await User.findByIdAndUpdate(
      userId,
      {
        $set: {
          'uploads.$[elem].status': 'completed',
          'uploads.$[elem].result': {
            projectId: project._id,
            totalFiles,
            totalSize,
            completedAt: new Date()
          }
        }
      },
      { arrayFilters: [{ 'elem._id': uploadId }] }
    );

    // Clean up temp file
    fs.unlinkSync(tempFilePath);
    fs.rmdirSync(tempDir);

    logger.info(`✅ Successfully processed ZIP: ${filename}`);
    return { success: true, projectId: project._id };

  } catch (err) {
    logger.error(`❌ Failed to process ZIP ${filename}:`, err);

    // Mark as failed in DB
    try {
      await User.findByIdAndUpdate(
        userId,
        {
          $set: {
            'uploads.$[elem].status': 'failed',
            'uploads.$[elem].error': err.message
          }
        },
        { arrayFilters: [{ 'elem._id': uploadId }] }
      );
    } catch (dbErr) {
      logger.error('Failed to update upload status:', dbErr);
    }

    return { success: false, error: err.message };
  }
};

/**
 * Build file tree from ZIP entries
 */
const buildFileTree = (zip, extractPath) => {
  const entries = zip.getEntries();
  const root = { name: 'root', path: '', type: 'folder', children: [] };
  const nodeMap = { '': root };

  const getLanguageFromExtension = (ext) => {
    const map = {
      '.js': 'javascript', '.jsx': 'javascript', '.ts': 'typescript', '.tsx': 'typescript',
      '.py': 'python', '.java': 'java', '.cpp': 'cpp', '.c': 'c', '.cs': 'csharp',
      '.go': 'go', '.rs': 'rust', '.php': 'php', '.rb': 'ruby', '.swift': 'swift',
      '.kt': 'kotlin', '.html': 'html', '.css': 'css', '.scss': 'scss',
      '.json': 'json', '.xml': 'xml', '.yaml': 'yaml', '.yml': 'yaml',
      '.md': 'markdown', '.sh': 'shell', '.bash': 'shell', '.sql': 'sql',
      '.vue': 'vue', '.svelte': 'svelte', '.dart': 'dart'
    };
    return map[ext.toLowerCase()] || 'plaintext';
  };

  entries.forEach(entry => {
    const entryPath = entry.entryName.replace(/\\/g, '/');
    const parts = entryPath.split('/').filter(Boolean);

    let currentPath = '';
    parts.forEach((part, index) => {
      const parentPath = currentPath;
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      const isLast = index === parts.length - 1;
      const isFile = isLast && !entry.isDirectory;

      if (!nodeMap[currentPath]) {
        const node = {
          name: part,
          path: currentPath,
          type: isFile ? 'file' : 'folder',
          children: isFile ? undefined : [],
          size: isFile ? entry.header.size : undefined,
          extension: isFile ? path.extname(part) : undefined,
          language: isFile ? getLanguageFromExtension(path.extname(part)) : undefined
        };

        if (isFile) {
          try {
            if (entry.header.size <= 100 * 1024) {
              const content = entry.getData();
              node.content = content.toString('utf8');
            } else {
              node.content = '// File too large to display inline';
            }
          } catch (e) {
            node.content = '// Binary file';
          }
        }

        nodeMap[currentPath] = node;
        const parent = nodeMap[parentPath];
        if (parent && parent.children) parent.children.push(node);
      }
    });
  });

  return root;
};
