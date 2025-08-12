// server.js
const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { z } = require("zod");
const { exec } = require("child_process");
const { promisify } = require("util");
const fs = require("fs").promises;
const os = require("os");

const execAsync = promisify(exec);

// Create MCP server
const server = new McpServer({
  name: "local-machine-server",
  version: "1.0.0"
});

// Tool: Run Command
server.registerTool("run_command", {
  title: "Run Command",
  description: "Execute a shell command on the local machine",
  inputSchema: {
    command: z.string().describe("The shell command to execute")
  }
}, async ({ command }) => {
  try {
    console.error(`[MCP] Executing: ${command}`);
    const { stdout, stderr } = await execAsync(command);
    return {
      content: [{
        type: "text",
        text: `Command: ${command}\n\nOutput:\n${stdout}${stderr ? `\nError:\n${stderr}` : ''}`
      }]
    };
  } catch (error) {
    return {
      content: [{
        type: "text", 
        text: `Error: ${error.message}`
      }]
    };
  }
});

// Tool: List Files
server.registerTool("list_files", {
  title: "List Files",
  description: "List files and directories",
  inputSchema: {
    path: z.string().describe("Directory path to list")
  }
}, async ({ path }) => {
  try {
    console.error(`[MCP] Listing: ${path}`);
    const files = await fs.readdir(path, { withFileTypes: true });
    const fileList = files
      .map(file => `${file.isDirectory() ? '📁' : '📄'} ${file.name}`)
      .join('\n');
    
    return {
      content: [{
        type: "text",
        text: `Directory: ${path}\n\n${fileList}`
      }]
    };
  } catch (error) {
    return {
      content: [{
        type: "text",
        text: `Error: ${error.message}`
      }]
    };
  }
});

// Tool: Read File
server.registerTool("read_file", {
  title: "Read File", 
  description: "Read contents of a file",
  inputSchema: {
    filepath: z.string().describe("Path to file")
  }
}, async ({ filepath }) => {
  try {
    console.error(`[MCP] Reading: ${filepath}`);
    const content = await fs.readFile(filepath, 'utf8');
    return {
      content: [{
        type: "text",
        text: `File: ${filepath}\n\nContent:\n${content}`
      }]
    };
  } catch (error) {
    return {
      content: [{
        type: "text",
        text: `Error: ${error.message}`
      }]
    };
  }
});

// Tool: Write File
server.registerTool("write_file", {
  title: "Write File",
  description: "Write content to a file", 
  inputSchema: {
    filepath: z.string().describe("Path to file"),
    content: z.string().describe("Content to write")
  }
}, async ({ filepath, content }) => {
  try {
    console.error(`[MCP] Writing: ${filepath}`);
    await fs.writeFile(filepath, content, 'utf8');
    return {
      content: [{
        type: "text",
        text: `✅ Successfully wrote to ${filepath}`
      }]
    };
  } catch (error) {
    return {
      content: [{
        type: "text",
        text: `Error: ${error.message}`
      }]
    };
  }
});

// Tool: System Info
server.registerTool("system_info", {
  title: "System Info",
  description: "Get system information",
  inputSchema: {}
}, async () => {
  try {
    console.error(`[MCP] Getting system info`);
    const systemInfo = {
      hostname: os.hostname(),
      platform: os.platform(),
      arch: os.arch(), 
      cpus: os.cpus().length,
      totalMemory: Math.round(os.totalmem() / 1024 / 1024 / 1024) + ' GB',
      freeMemory: Math.round(os.freemem() / 1024 / 1024 / 1024) + ' GB',
      uptime: Math.round(os.uptime() / 3600) + ' hours',
      nodeVersion: process.version
    };

    return {
      content: [{
        type: "text", 
        text: `🖥️ System Information:\n${JSON.stringify(systemInfo, null, 2)}`
      }]
    };
  } catch (error) {
    return {
      content: [{
        type: "text",
        text: `Error: ${error.message}`
      }]
    };
  }
});

// Start server
async function startServer() {
  try {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("🚀 Local Machine MCP Server running");
    console.error("📱 Tools: run_command, list_files, read_file, write_file, system_info");
  } catch (error) {
    console.error("❌ Failed to start:", error);
    process.exit(1);
  }
}

startServer();