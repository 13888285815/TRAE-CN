import winston from 'winston';

const { combine, timestamp, printf, colorize, errors } = winston.format;

const customFormat = printf(({ level, message, timestamp, stack, ...metadata }) => {
  let msg = `${timestamp} [${level}]: ${message}`;
  if (Object.keys(metadata).length > 0) {
    msg += ` ${JSON.stringify(metadata)}`;
  }
  if (stack) {
    msg += `\n${stack}`;
  }
  return msg;
});

export function createLogger(service: string) {
  const isDevelopment = process.env.NODE_ENV === 'development';

  const transports: winston.transport[] = [
    new winston.transports.Console({
      format: combine(
        colorize(),
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        customFormat
      ),
    }),
  ];

  if (!isDevelopment && process.env.LOG_FILE) {
    transports.push(
      new winston.transports.File({
        filename: process.env.LOG_FILE,
        format: combine(
          timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
          customFormat
        ),
        maxsize: parseInt(process.env.LOG_MAX_SIZE || '10485760'),
        maxFiles: parseInt(process.env.LOG_MAX_FILES || '7'),
      })
    );
  }

  return winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    defaultMeta: { service },
    format: combine(
      timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      errors({ stack: true })
    ),
    transports,
  });
}
