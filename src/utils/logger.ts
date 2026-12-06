/**
 * File-based logging utility for MCP server using Winston
 * Logs to both console (stderr) and rotating log files
 */

import winston from 'winston';
import * as path from 'path';

// Get log directory from environment or use default
const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'excalidraw-data');
const logDir = path.join(dataDir, 'logs');

// Create winston logger instance
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'debug',
  format: winston.format.combine(
    winston.format.timestamp({
      format: 'YYYY-MM-DD HH:mm:ss',
    }),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'excalidraw-mcp-server' },
  transports: [
    // Write all logs to combined log file
    new winston.transports.File({
      filename: path.join(logDir, 'mcp-server.log'),
      maxsize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
      tailable: true,
    }),
    // Write error logs to separate file
    new winston.transports.File({
      filename: path.join(logDir, 'mcp-error.log'),
      level: 'error',
      maxsize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
      tailable: true,
    }),
    // Also log to console (stderr for MCP compatibility)
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ level, message, timestamp, ...meta }) => {
          let msg = `${timestamp} [${level}] ${message}`;
          if (Object.keys(meta).length > 0 && meta.service !== 'excalidraw-mcp-server') {
            msg += ` ${JSON.stringify(meta)}`;
          }
          return msg;
        })
      ),
      stderrLevels: ['error', 'warn', 'info', 'debug'],
    }),
  ],
});

// Log the log file locations on startup
logger.info('Logger initialized', {
  logFile: path.join(logDir, 'mcp-server.log'),
  errorLogFile: path.join(logDir, 'mcp-error.log'),
});