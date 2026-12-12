type LogLevel = "debug" | "info" | "warn" | "error";

function log(level: LogLevel, message: string, context?: unknown): void {
  if (level === "debug" && process.env.NODE_ENV === "production") {
    return;
  }

  const prefix = `[${level.toUpperCase()}] ${message}`;

  if (context === undefined) {
    console[level](prefix);
  } else {
    console[level](prefix, context);
  }
}

/** Thin logging wrapper so a real logging service can be plugged in later. */
export const logger = {
  debug: (message: string, context?: unknown) => log("debug", message, context),
  info: (message: string, context?: unknown) => log("info", message, context),
  warn: (message: string, context?: unknown) => log("warn", message, context),
  error: (message: string, context?: unknown) => log("error", message, context),
};
