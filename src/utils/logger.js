/**
 * Small application logger with the three levels required by the project.
 * Messages are timestamped and sent to the matching browser console method.
 */
function writeLog(level, message, error) {
  const timestamp = new Date().toISOString();
  const prefix = `[${timestamp}] [${level}]`;

  if (error) {
    console[level === "INFO" ? "info" : level === "WARNING" ? "warn" : "error"](prefix, message, error);
    return;
  }

  console[level === "INFO" ? "info" : level === "WARNING" ? "warn" : "error"](prefix, message);
}

export function logInfo(message) {
  writeLog("INFO", message);
}

export function logWarning(message) {
  writeLog("WARNING", message);
}

export function logSevere(message, error) {
  writeLog("SEVERE", message, error);
}
