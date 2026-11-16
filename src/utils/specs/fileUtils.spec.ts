import { fileNameFromUrl } from '../fileUtils';

describe('fileNameFromUrl', () => {
  const base = 'https://app.example.com/rails/active_storage/blobs/redirect/abc--123';

  it('decodes a percent-encoded Thai file name', () => {
    const url = `${base}/%E0%B9%83%E0%B8%9A%E0%B9%80%E0%B8%AA%E0%B8%99%E0%B8%AD%E0%B8%A3%E0%B8%B2%E0%B8%84%E0%B8%B2-QT001.pdf`;
    expect(fileNameFromUrl(url)).toBe('ใบเสนอราคา-QT001.pdf');
  });

  it('decodes spaces and keeps plain names as they are', () => {
    expect(fileNameFromUrl(`${base}/My%20Report.pdf`)).toBe('My Report.pdf');
    expect(fileNameFromUrl(`${base}/report.pdf`)).toBe('report.pdf');
  });

  it('ignores a query string or fragment', () => {
    expect(fileNameFromUrl(`${base}/report.pdf?disposition=attachment#x`)).toBe('report.pdf');
  });

  it('keeps the raw name when it is not valid percent-encoding', () => {
    expect(fileNameFromUrl(`${base}/100%25-done%E0.pdf`)).toBe('100%25-done%E0.pdf');
  });

  it('never returns a path separator', () => {
    expect(fileNameFromUrl(`${base}/a%2Fb.pdf`)).toBe('a_b.pdf');
  });
});
