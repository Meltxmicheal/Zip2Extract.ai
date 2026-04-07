const Anthropic = require('@anthropic-ai/sdk');
const User = require('../models/User');
const Project = require('../models/Project');
const PLANS = require('../config/plans');

// Initialize Anthropic client
// Reads ANTHROPIC_API_KEY from your .env automatically
const anthropic = new Anthropic();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Detect language from file extension for syntax hints in the prompt.
 */
const getLanguageFromExt = (ext) => {
  const map = {
    js: 'JavaScript', ts: 'TypeScript', jsx: 'React JSX', tsx: 'React TSX',
    py: 'Python', rb: 'Ruby', java: 'Java', go: 'Go', rs: 'Rust',
    cpp: 'C++', c: 'C', cs: 'C#', php: 'PHP', swift: 'Swift',
    kt: 'Kotlin', sh: 'Shell/Bash', yml: 'YAML', yaml: 'YAML',
    json: 'JSON', xml: 'XML', html: 'HTML', css: 'CSS',
    scss: 'SCSS', sql: 'SQL', md: 'Markdown',
  };
  return map[ext?.toLowerCase()] || ext?.toUpperCase() || 'Unknown';
};

/**
 * Flatten a nested file tree into a list of { path, ext } entries.
 * Used to give the project summarizer a file inventory without loading all content.
 */
const flattenFileTree = (node, results = []) => {
  if (!node) return results;
  if (node.type === 'file') {
    results.push({ path: node.path, ext: node.extension, size: node.size });
  }
  if (node.children) {
    node.children.forEach(child => flattenFileTree(child, results));
  }
  return results;
};

/**
 * Check and reset monthly AI counters if needed, then persist.
 */
const checkAndResetCounters = async (user) => {
  const now = new Date();
  const lastReset = user.lastResetDate;
  if (
    !lastReset ||
    now.getMonth() !== lastReset.getMonth() ||
    now.getFullYear() !== lastReset.getFullYear()
  ) {
    await User.findByIdAndUpdate(user._id, {
      uploadsThisMonth: 0,
      aiRequestsThisMonth: 0,
      lastResetDate: now,
    });
    user.aiRequestsThisMonth = 0;
  }
};

// ---------------------------------------------------------------------------
// POST /api/ai/explain
// Body: { code: string, filename: string, projectId?: string }
// ---------------------------------------------------------------------------
exports.explainCode = async (req, res, next) => {
  try {
    const user = req.user;
    const planConfig = PLANS[user.plan] || PLANS.free;

    // Reset + check monthly limit
    await checkAndResetCounters(user);
    if (
      planConfig.aiRequests !== Infinity &&
      user.aiRequestsThisMonth >= planConfig.aiRequests
    ) {
      return res.status(403).json({
        success: false,
        message: `AI request limit reached (${planConfig.aiRequests}/month on ${planConfig.name} plan). Please upgrade.`,
        requiresUpgrade: true,
      });
    }

    const { code, filename } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Code content required' });
    }

    const ext = filename ? filename.split('.').pop() : '';
    const language = getLanguageFromExt(ext);

    // Trim very large files to avoid hitting token limits — send first 400 lines
    const lines = code.split('\n');
    const truncated = lines.length > 400;
    const codeToAnalyze = truncated ? lines.slice(0, 400).join('\n') : code;
    const truncationNote = truncated
      ? `\n\n*(Note: file has ${lines.length} lines; only the first 400 were analysed.)*`
      : '';

    // Call the Anthropic API
    const message = await anthropic.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: `You are a senior software engineer reviewing code for a developer.
Analyse the following ${language} file named "${filename || 'file'}".

Respond in Markdown with these sections:
## Summary
One paragraph — what this file does and its role in the project.

## Key Observations
3–5 bullet points covering: design patterns, dependencies, potential issues, or anything notable.

## Suggestions
2–3 concrete, actionable improvements (code quality, performance, security).

---
\`\`\`${ext}
${codeToAnalyze}
\`\`\`
${truncationNote}`,
        },
      ],
    });

    const explanation = message.content[0].text + truncationNote;

    // Increment usage counter
    await User.findByIdAndUpdate(user._id, { $inc: { aiRequestsThisMonth: 1 } });

    res.json({ success: true, explanation });
  } catch (err) {
    console.error('AI Explain Error:', err?.message || err);
    
    // Handle Anthropic API specific errors
    if (err?.status === 400) {
      const message = err?.error?.error?.message || err?.message || '';
      if (message.includes('credit') || message.includes('balance')) {
        return res.status(503).json({
          success: false,
          message: 'AI service temporarily down (no credits). Please try again later or contact support.',
        });
      }
      return res.status(400).json({
        success: false,
        message: message || 'Invalid request to AI service',
      });
    }
    if (err?.status === 401) {
      return res.status(500).json({
        success: false,
        message: 'AI service misconfigured — invalid API key. Contact support.',
      });
    }
    if (err?.status === 429) {
      return res.status(429).json({
        success: false,
        message: 'AI service is busy. Please try again in a moment.',
      });
    }
    next(err);
  }
};

// ---------------------------------------------------------------------------
// POST /api/ai/summarize-project
// Body: { projectId: string }
// ---------------------------------------------------------------------------
exports.summarizeProject = async (req, res, next) => {
  try {
    const user = req.user;
    const planConfig = PLANS[user.plan] || PLANS.free;

    // Reset + check monthly limit (project summary counts as 1 AI request)
    await checkAndResetCounters(user);
    if (
      planConfig.aiRequests !== Infinity &&
      user.aiRequestsThisMonth >= planConfig.aiRequests
    ) {
      return res.status(403).json({
        success: false,
        message: `AI request limit reached. Please upgrade your plan.`,
        requiresUpgrade: true,
      });
    }

    const { projectId } = req.body;
    if (!projectId) {
      return res.status(400).json({ success: false, message: 'projectId required' });
    }

    const project = await Project.findOne({ _id: projectId, userId: user._id });
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    // Build file inventory from the tree
    const files = flattenFileTree(project.fileTree);
    const fileList = files
      .map(f => `- ${f.path} (${f.ext || '?'}, ${Math.round((f.size || 0) / 1024)}KB)`)
      .join('\n');

    // Group by extension for a language breakdown
    const extCounts = files.reduce((acc, f) => {
      const key = f.ext || 'other';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    const langBreakdown = Object.entries(extCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([ext, count]) => `${getLanguageFromExt(ext)}: ${count} file${count > 1 ? 's' : ''}`)
      .join(', ');

    const message = await anthropic.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: `You are a senior software engineer doing an initial review of a codebase.
The project is named "${project.name}" and was uploaded as a ZIP file.

Stats:
- Total files: ${project.totalFiles}
- Total size: ${Math.round((project.totalSize || 0) / 1024)} KB
- Language breakdown: ${langBreakdown || 'unknown'}

File listing:
${fileList || '(no files found)'}

Write a Markdown project summary with these sections:

## Project Overview
What kind of project this appears to be (web app, library, CLI tool, etc.) and its likely purpose.

## Tech Stack
Languages, frameworks, and tools you can identify from the file listing.

## Project Structure
How the codebase is organised — key folders and what they likely contain.

## Quick Takeaways
2–3 observations a new developer joining this project should know.`,
        },
      ],
    });

    const summary = message.content[0].text;

    // Persist summary to project record
    project.aiSummary = summary;
    await project.save();

    // Increment usage counter
    await User.findByIdAndUpdate(user._id, { $inc: { aiRequestsThisMonth: 1 } });

    res.json({ success: true, summary });
  } catch (err) {
    console.error('AI Summarize Error:', err?.message || err);
    
    // Handle Anthropic API specific errors
    if (err?.status === 400) {
      const message = err?.error?.error?.message || err?.message || '';
      if (message.includes('credit') || message.includes('balance')) {
        return res.status(503).json({
          success: false,
          message: 'AI service temporarily down (no credits). Please try again later or contact support.',
        });
      }
      return res.status(400).json({
        success: false,
        message: message || 'Invalid request to AI service',
      });
    }
    if (err?.status === 401) {
      return res.status(500).json({
        success: false,
        message: 'AI service misconfigured — invalid API key. Contact support.',
      });
    }
    if (err?.status === 429) {
      return res.status(429).json({
        success: false,
        message: 'AI service is busy. Please try again in a moment.',
      });
    }
    next(err);
  }
};