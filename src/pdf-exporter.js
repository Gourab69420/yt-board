(() => {
  const encoder = new TextEncoder();

  function dataUrlToBytes(dataUrl) {
    const base64 = dataUrl.split(',')[1];
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Read JPEG dimensions (SOF0/SOF1/SOF2 marker) directly from bytes.
   */
  function getJpegSize(bytes) {
    let i = 2;
    while (i < bytes.length - 8) {
      if (bytes[i] !== 0xff) {
        i++;
        continue;
      }
      const marker = bytes[i + 1];
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        const height = (bytes[i + 5] << 8) | bytes[i + 6];
        const width = (bytes[i + 7] << 8) | bytes[i + 8];
        return { width, height };
      }
      if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
        i += 2;
        continue;
      }
      const len = (bytes[i + 2] << 8) | bytes[i + 3];
      if (len < 2) break;
      i += 2 + len;
    }
    return { width: 1280, height: 720 };
  }

  /**
   * Build a valid PDF 1.4 Blob containing one JPEG image per page.
   * Zero external dependencies, works completely offline.
   *
   * @param {Array<{dataUrl: string, width?: number, height?: number}>} pages
   * @param {{layout?: 'fit' | 'a4_landscape'}} options
   * @returns {Blob}
   */
  function buildPdfBlob(pages, options = {}) {
    const layout = options.layout || 'fit';
    const chunks = [];
    const offsets = [0]; // 1-indexed object offsets; entry 0 reserved for free object
    let bytePos = 0;

    function pushBytes(u8) {
      chunks.push(u8);
      bytePos += u8.length;
    }

    function pushStr(str) {
      pushBytes(encoder.encode(str));
    }

    // Reserve object IDs:
    // 1: Catalog
    // 2: Pages
    // Per page i (0..n-1):
    //   imgId     = 3 + i * 3
    //   contentId = 4 + i * 3
    //   pageId    = 5 + i * 3
    const n = pages.length;
    const totalObjs = 2 + n * 3;
    const pageIds = [];
    for (let i = 0; i < n; i++) {
      pageIds.push(5 + i * 3);
    }

    // Header (binary comment marks file as binary-safe)
    pushStr('%PDF-1.4\n%\xff\xff\xff\xff\n');

    // Obj 1: Catalog
    offsets[1] = bytePos;
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    // Obj 2: Pages
    offsets[2] = bytePos;
    pushStr(
      `2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${n} >>\nendobj\n`
    );

    // Per-page objects
    for (let i = 0; i < n; i++) {
      const page = pages[i];
      const jpegBytes = dataUrlToBytes(page.dataUrl);
      const inferred = getJpegSize(jpegBytes);
      const imgW = page.width || inferred.width;
      const imgH = page.height || inferred.height;

      const imgId = 3 + i * 3;
      const contentId = 4 + i * 3;
      const pageId = 5 + i * 3;

      let pageW;
      let pageH;
      let drawW;
      let drawH;
      let dx;
      let dy;

      if (layout === 'a4_landscape') {
        // A4 landscape in PDF points (72 pt/in): 841.89 x 595.28
        pageW = 841.89;
        pageH = 595.28;
        const margin = 18;
        const availW = pageW - margin * 2;
        const availH = pageH - margin * 2;
        const scale = Math.min(availW / imgW, availH / imgH);
        drawW = imgW * scale;
        drawH = imgH * scale;
        dx = (pageW - drawW) / 2;
        dy = (pageH - drawH) / 2;
      } else {
        // Fit page directly to image aspect ratio (16:9 friendly)
        const baseW = 842;
        pageW = baseW;
        pageH = (imgH / imgW) * baseW;
        drawW = pageW;
        drawH = pageH;
        dx = 0;
        dy = 0;
      }

      // Image XObject
      offsets[imgId] = bytePos;
      pushStr(
        `${imgId} 0 obj\n` +
          `<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} ` +
          `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\n` +
          `stream\n`
      );
      pushBytes(jpegBytes);
      pushStr('\nendstream\nendobj\n');

      // Content stream
      const contentStr = `q ${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${dx.toFixed(2)} ${dy.toFixed(2)} cm /Im1 Do Q\n`;
      const contentBytes = encoder.encode(contentStr);
      offsets[contentId] = bytePos;
      pushStr(`${contentId} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
      pushBytes(contentBytes);
      pushStr('endstream\nendobj\n');

      // Page object
      offsets[pageId] = bytePos;
      pushStr(
        `${pageId} 0 obj\n` +
          `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] ` +
          `/Resources << /XObject << /Im1 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\n` +
          `endobj\n`
      );
    }

    // XRef table
    const xrefOffset = bytePos;
    pushStr(`xref\n0 ${totalObjs + 1}\n`);
    pushStr('0000000000 65535 f \n');
    for (let id = 1; id <= totalObjs; id++) {
      const off = String(offsets[id]).padStart(10, '0');
      pushStr(`${off} 00000 n \n`);
    }

    // Trailer
    pushStr(
      `trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
    );

    return new Blob(chunks, { type: 'application/pdf' });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function sanitizeFilename(name) {
    return (name || 'yt-board')
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80) || 'yt-board';
  }

  function exportPagesToPdf(pages, title, layout = 'fit') {
    if (!pages || pages.length === 0) return false;
    const blob = buildPdfBlob(pages, { layout });
    const filename = `${sanitizeFilename(title)}.pdf`;
    downloadBlob(blob, filename);
    return true;
  }

  function exportDataUrlAsImage(dataUrl, filename) {
    const isJpeg = dataUrl.startsWith('data:image/jpeg');
    const ext = isJpeg ? 'jpg' : 'png';
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${sanitizeFilename(filename)}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  window.YTBoardPdf = {
    buildPdfBlob,
    exportPagesToPdf,
    exportDataUrlAsImage,
    sanitizeFilename
  };
})();
