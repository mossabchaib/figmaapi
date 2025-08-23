// utils/debugService.ts

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARNING = 2,
  ERROR = 3,
  SUCCESS = 4
}

interface LogEntry {
  timestamp: Date;
  level: LogLevel;
  message: string;
  context?: any;
  error?: Error;
}

class DebugService {
  private logs: LogEntry[] = [];
  private maxLogs = 1000; // Keep last 1000 log entries
  private logLevel: LogLevel = LogLevel.INFO;

  setLogLevel(level: LogLevel): void {
    this.logLevel = level;
  }

  private shouldLog(level: LogLevel): boolean {
    return level >= this.logLevel;
  }

  private addLog(level: LogLevel, message: string, context?: any, error?: Error): void {
    if (!this.shouldLog(level)) return;

    const entry: LogEntry = {
      timestamp: new Date(),
      level,
      message,
      context,
      error
    };

    this.logs.push(entry);

    // Keep logs within limit
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    // Console output with colors and formatting
    this.logToConsole(entry);
  }

  private logToConsole(entry: LogEntry): void {
    const timestamp = entry.timestamp.toISOString();
    const levelColors = {
      [LogLevel.DEBUG]: '\x1b[36m', // Cyan
      [LogLevel.INFO]: '\x1b[34m',  // Blue
      [LogLevel.WARNING]: '\x1b[33m', // Yellow
      [LogLevel.ERROR]: '\x1b[31m', // Red
      [LogLevel.SUCCESS]: '\x1b[32m' // Green
    };

    const levelNames = {
      [LogLevel.DEBUG]: 'DEBUG',
      [LogLevel.INFO]: 'INFO',
      [LogLevel.WARNING]: 'WARN',
      [LogLevel.ERROR]: 'ERROR',
      [LogLevel.SUCCESS]: 'SUCCESS'
    };

    const reset = '\x1b[0m';
    const color = levelColors[entry.level] || '\x1b[37m';
    const levelName = levelNames[entry.level];

    let logMessage = `${color}[${levelName}]${reset} ${timestamp} - ${entry.message}`;

    if (entry.context) {
      logMessage += `\n  Context: ${JSON.stringify(entry.context, null, 2)}`;
    }

    if (entry.error) {
      logMessage += `\n  Error: ${entry.error.message}`;
      if (entry.error.stack) {
        logMessage += `\n  Stack: ${entry.error.stack}`;
      }
    }

    console.log(logMessage);
  }

  debug(message: string, context?: any): void {
    this.addLog(LogLevel.DEBUG, message, context);
  }

  info(message: string, context?: any): void {
    this.addLog(LogLevel.INFO, message, context);
  }

  warning(message: string, context?: any): void {
    this.addLog(LogLevel.WARNING, message, context);
  }

  error(message: string, context?: any, error?: Error): void {
    this.addLog(LogLevel.ERROR, message, context, error);
  }

  success(message: string, context?: any): void {
    this.addLog(LogLevel.SUCCESS, message, context);
  }

  // Performance timing utilities
  private timers = new Map<string, number>();

  startTimer(label: string): void {
    this.timers.set(label, Date.now());
    this.debug(`Timer started: ${label}`);
  }

  endTimer(label: string): number {
    const startTime = this.timers.get(label);
    if (!startTime) {
      this.warning(`Timer "${label}" was not started`);
      return 0;
    }

    const duration = Date.now() - startTime;
    this.timers.delete(label);
    this.info(`Timer completed: ${label}`, { duration: `${duration}ms` });
    return duration;
  }

  // Memory usage tracking
  getMemoryUsage(): any {
    if (typeof process !== 'undefined' && process.memoryUsage) {
      return process.memoryUsage();
    }
    return null;
  }

  logMemoryUsage(label?: string): void {
    const memory = this.getMemoryUsage();
    if (memory) {
      const memoryMB = {
        rss: Math.round(memory.rss / 1024 / 1024),
        heapTotal: Math.round(memory.heapTotal / 1024 / 1024),
        heapUsed: Math.round(memory.heapUsed / 1024 / 1024),
        external: Math.round(memory.external / 1024 / 1024)
      };
      
      this.info(`Memory usage${label ? ` (${label})` : ''}`, memoryMB);
    }
  }

  // Log filtering and querying
  getLogs(level?: LogLevel, limit?: number): LogEntry[] {
    let filteredLogs = this.logs;
    
    if (level !== undefined) {
      filteredLogs = this.logs.filter(log => log.level === level);
    }
    
    if (limit) {
      return filteredLogs.slice(-limit);
    }
    
    return filteredLogs;
  }

  getErrorLogs(): LogEntry[] {
    return this.getLogs(LogLevel.ERROR);
  }

  clearLogs(): void {
    this.logs = [];
    this.info('Debug logs cleared');
  }

  // Export logs for analysis
  exportLogs(format: 'json' | 'csv' = 'json'): string {
    if (format === 'json') {
      return JSON.stringify(this.logs, null, 2);
    }
    
    // CSV format
    const headers = ['timestamp', 'level', 'message', 'context', 'error'];
    const csvRows = [headers.join(',')];
    
    for (const log of this.logs) {
      const row = [
        log.timestamp.toISOString(),
        LogLevel[log.level],
        `"${log.message.replace(/"/g, '""')}"`, // Escape quotes
        log.context ? `"${JSON.stringify(log.context).replace(/"/g, '""')}"` : '',
        log.error ? `"${log.error.message.replace(/"/g, '""')}"` : ''
      ];
      csvRows.push(row.join(','));
    }
    
    return csvRows.join('\n');
  }

  // Statistical analysis
  getLogStats(): {
    total: number;
    byLevel: { [key: string]: number };
    timeRange: { first?: string; last?: string };
    errorRate: number;
  } {
    const stats = {
      total: this.logs.length,
      byLevel: {} as { [key: string]: number },
      timeRange: {} as { first?: string; last?: string },
      errorRate: 0
    };

    // Count by level
    for (const log of this.logs) {
      const levelName = LogLevel[log.level];
      stats.byLevel[levelName] = (stats.byLevel[levelName] || 0) + 1;
    }

    // Time range
    if (this.logs.length > 0) {
      stats.timeRange.first = this.logs[0].timestamp.toISOString();
      stats.timeRange.last = this.logs[this.logs.length - 1].timestamp.toISOString();
    }

    // Error rate
    const errorCount = stats.byLevel['ERROR'] || 0;
    stats.errorRate = this.logs.length > 0 ? (errorCount / this.logs.length) * 100 : 0;

    return stats;
  }

  // Contextual logging helpers
  logApiCall(endpoint: string, method: string, duration?: number, success: boolean = true): void {
    const context = { endpoint, method, duration: duration ? `${duration}ms` : undefined };
    
    if (success) {
      this.info(`API call completed: ${method} ${endpoint}`, context);
    } else {
      this.error(`API call failed: ${method} ${endpoint}`, context);
    }
  }

  logProcessingStep(step: string, progress?: number, details?: any): void {
    const context = { step, progress: progress ? `${progress}%` : undefined, ...details };
    this.info(`Processing: ${step}`, context);
  }

  logUserAction(action: string, userId?: string, details?: any): void {
    const context = { action, userId, ...details };
    this.info(`User action: ${action}`, context);
  }

  logSystemEvent(event: string, severity: 'low' | 'medium' | 'high' = 'medium', details?: any): void {
    const context = { event, severity, ...details };
    
    switch (severity) {
      case 'low':
        this.debug(`System event: ${event}`, context);
        break;
      case 'medium':
        this.info(`System event: ${event}`, context);
        break;
      case 'high':
        this.warning(`System event: ${event}`, context);
        break;
    }
  }

  // Rate limiting detection
  private rateLimitTracker = new Map<string, number[]>();

  logRateLimit(identifier: string, limit: number, windowMs: number): boolean {
    const now = Date.now();
    const requests = this.rateLimitTracker.get(identifier) || [];
    
    // Remove old requests outside the window
    const validRequests = requests.filter(timestamp => now - timestamp < windowMs);
    
    if (validRequests.length >= limit) {
      this.warning(`Rate limit exceeded for ${identifier}`, {
        currentRequests: validRequests.length,
        limit,
        windowMs
      });
      return false;
    }
    
    validRequests.push(now);
    this.rateLimitTracker.set(identifier, validRequests);
    return true;
  }

  // Health check utilities
  logHealthCheck(service: string, healthy: boolean, details?: any): void {
    const context = { service, healthy, ...details };
    
    if (healthy) {
      this.success(`Health check passed: ${service}`, context);
    } else {
      this.error(`Health check failed: ${service}`, context);
    }
  }
}

// Create and export singleton instance
export const debugService = new DebugService();

// Export types for external use
export { LogLevel, LogEntry };