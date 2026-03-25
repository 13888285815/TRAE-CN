import { UAParser } from 'ua-parser-js';
import { Request, Response, NextFunction } from 'express';

export interface DeviceInfo {
  type: 'desktop' | 'mobile' | 'tablet' | 'smarttv' | 'wearable';
  platform: 'ios' | 'android' | 'windows' | 'macos' | 'linux' | 'chromeos' | 'other';
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
  isTouch: boolean;
  screenSize: 'small' | 'medium' | 'large';
  userAgent: string;
}

declare global {
  namespace Express {
    interface Request {
      device?: DeviceInfo;
    }
  }
}

export function deviceDetector(req: Request, res: Response, next: NextFunction) {
  const parser = new UAParser(req.headers['user-agent'] || '');
  const device = parser.getDevice();
  const os = parser.getOS();
  const browser = parser.getBrowser();
  
  let type: DeviceInfo['type'] = 'desktop';
  if (device.type === 'mobile') type = 'mobile';
  else if (device.type === 'tablet') type = 'tablet';
  else if (device.type === 'smarttv') type = 'smarttv';
  else if (device.type === 'wearable') type = 'wearable';
  
  let platform: DeviceInfo['platform'] = 'other';
  const osName = (os.name || '').toLowerCase();
  if (osName.includes('ios') || osName.includes('iphone') || osName.includes('ipad')) platform = 'ios';
  else if (osName.includes('android')) platform = 'android';
  else if (osName.includes('windows')) platform = 'windows';
  else if (osName.includes('mac')) platform = 'macos';
  else if (osName.includes('linux')) platform = 'linux';
  else if (osName.includes('chrome')) platform = 'chromeos';
  
  let screenSize: DeviceInfo['screenSize'] = 'large';
  const viewport = req.headers['viewport-width'];
  if (viewport) {
    const width = parseInt(viewport as string, 10);
    if (width < 640) screenSize = 'small';
    else if (width < 1024) screenSize = 'medium';
  } else if (type === 'mobile') {
    screenSize = 'small';
  } else if (type === 'tablet') {
    screenSize = 'medium';
  }
  
  req.device = {
    type,
    platform,
    browser: browser.name || 'unknown',
    browserVersion: browser.version || 'unknown',
    os: os.name || 'unknown',
    osVersion: os.version || 'unknown',
    isTouch: type === 'mobile' || type === 'tablet',
    screenSize,
    userAgent: req.headers['user-agent'] || '',
  };
  
  next();
}
