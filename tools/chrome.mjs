// Which Chrome the tools start: the installed one, or CHROME_BIN (scripts/cloud-chrome.sh on a cloud machine).
export const chrome = process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' };
