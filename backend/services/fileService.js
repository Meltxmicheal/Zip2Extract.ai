const AdmZip = require('adm-zip');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');

const getLanguageFromExtension = (ext) => {
  const map = {
    '.js': 'javascript', '.jsx': 'javascript', '.ts': 'typescript', '.tsx': 'typescript',
    '.py': 'python', '.java': 'java', '.cpp': 'cpp', '.c': 'c', '.cs': 'csharp',
    '.go': 'go', '.rs': 'rust', '.php': 'php', '.rb': 'ruby', '.swift': 'swift',
    '.kt': 'kotlin', '.html': 'html', '.css': 'css', '.scss': 'scss',
    '.json': 'json', '.xml': 'xml', '.yaml': 'yaml', '.yml': 'yaml',
    '.md': 'markdown', '.sh': 'shell', '.bash': 'shell', '.sql': 'sql',
    '.vue': 'vue', '.svelte': 'svelte', '.dart': 'dart', '.r': 'r'
  };
  return map[ext.toLowerCase()] || 'plaintext';
};

const buildFileTree = (zip, extractPath) => {
  const entries = zip.getEntries();
  const root = { name: 'root', path: '', type: 'folder', children: [] };
  const nodeMap = { '': root };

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
            // Only store small text files inline (< 100KB) to keep document size manageable
            if (entry.header.size <= 100 * 1024) {
              const content = entry.getData();
              node.content = content.toString('utf8');
            } else {
              node.content = '// File too large to display inline. Download to view.';
            }
          } catch (e) {
            node.content = '// Binary file - cannot display';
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

exports.extractZip = async (filePath, userId) => {
  const extractDir = path.join(process.env.UPLOAD_PATH || './uploads', userId, uuidv4());
  fs.mkdirSync(extractDir, { recursive: true });

  try {
    const zip = new AdmZip(filePath);
    zip.extractAllTo(extractDir, true);

    const fileTree = buildFileTree(zip, extractDir);
    const entries = zip.getEntries();
    const totalFiles = entries.filter(e => !e.isDirectory).length;
    const totalSize = entries.reduce((sum, e) => sum + (e.header.size || 0), 0);

    return { fileTree, totalFiles, totalSize, extractedPath: extractDir };
  } catch (err) {
    fs.rmSync(extractDir, { recursive: true, force: true });
    throw new Error(`ZIP extraction failed: ${err.message}`);
  }
};

exports.deleteProjectFiles = (extractedPath) => {
  if (extractedPath && fs.existsSync(extractedPath)) {
    fs.rmSync(extractedPath, { recursive: true, force: true });
  }
};

exports.getFileContent = (projectExtractedPath, filePath) => {
  const fullPath = path.join(projectExtractedPath, filePath);
  if (!fs.existsSync(fullPath)) throw new Error('File not found');
  const stats = fs.statSync(fullPath);
  if (stats.size > 5 * 1024 * 1024) throw new Error('File too large to read (>5MB)');
  return fs.readFileSync(fullPath, 'utf8');
};
