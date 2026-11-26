module.exports = {
  reactStrictMode: true,
  // Don't let `next dev` (16.4+) auto-generate AGENTS.md when it detects
  // an AI coding agent — it re-creates the file and dirties the tree
  agentRules: false,
  experimental: {
    optimizePackageImports: ['@mui/material', '@mui/icons-material', '@mui/system'],
  },
}
