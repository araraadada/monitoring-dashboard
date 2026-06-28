/**
 * Simple frontend logger that writes to console and optionally
 * sends logs to an in-memory buffer (or localStorage for debugging).
 */

const LOG_PREFIX = '[MonitorDashboard]';

type LogLevel = 'INFO' | 'WARN' | 'ERROR';

function timestamp(): string {
  return new Date().toISOString();
}

export function logInfo(component: string, message: string, ...args: any[]) {
  console.log(`${LOG_PREFIX} [${timestamp()}] INFO  [${component}] ${message}`, ...args);
}

export function logWarn(component: string, message: string, ...args: any[]) {
  console.warn(`${LOG_PREFIX} [${timestamp()}] WARN  [${component}] ${message}`, ...args);
}

export function logError(component: string, message: string, ...args: any[]) {
  console.error(`${LOG_PREFIX} [${timestamp()}] ERROR [${component}] ${message}`, ...args);
  // Store in localStorage for persistence across hot reloads
  try {
    const logs = JSON.parse(localStorage.getItem('dashboard_logs') || '[]') as string[];
    logs.push(`[${timestamp()}] ERROR in ${component}: ${message}`);
    // Keep last 100 entries
    if (logs.length > 100) logs.splice(0, logs.length - 100);
    localStorage.setItem('dashboard_logs', JSON.stringify(logs));
  } catch { /* localStorage unavailable */ }
}
