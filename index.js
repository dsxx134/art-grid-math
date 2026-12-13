/**
 * GridForArt — Pure Grid & Physical Proportion Math Engine (UMD)
 * Shared directly between browser canvas renderer (app.js) and Node unit tests.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.GridMath = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const UNIT_TO_CM = Object.freeze({
    cm: 1,
    in: 2.54,
    m: 100,
    ft: 30.48,
  });

  // Printable interior margins for standard A4 and US Letter tiled posters (in cm)
  const PAPER_PRINTABLE_CM = Object.freeze({
    a4: { width: 19.0, height: 27.7 },
    letter: { width: 19.6, height: 25.9 },
  });

  // Full physical sheet presets for blank printable grid paper & transparent overlays
  const PAPER_SIZES = Object.freeze({
    a4: { width: 21.0, height: 29.7, unit: "cm", label: "A4 (21×29.7 cm)" },
    letter: { width: 8.5, height: 11.0, unit: "in", label: "US Letter (8.5×11 in)" },
    a3: { width: 29.7, height: 42.0, unit: "cm", label: "A3 (29.7×42 cm)" },
    square_20cm: { width: 20.0, height: 20.0, unit: "cm", label: "Square (20×20 cm)" },
  });

  function clamp(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function normalizeUnit(unit) {
    return Object.prototype.hasOwnProperty.call(UNIT_TO_CM, unit) ? unit : "cm";
  }

  function toCm(value, unit) {
    const u = normalizeUnit(unit);
    const v = Number(value);
    if (!Number.isFinite(v) || v <= 0) return 0;
    return v * UNIT_TO_CM[u];
  }

  function fromCm(cmValue, unit) {
    const u = normalizeUnit(unit);
    const v = Number(cmValue);
    if (!Number.isFinite(v) || v <= 0) return 0;
    return v / UNIT_TO_CM[u];
  }

  function convertUnit(value, fromUnit, toUnit) {
    return fromCm(toCm(value, fromUnit), toUnit);
  }

  function getTargetAspectRatio(state, srcW, srcH) {
    const safeW = Math.max(1, Number(srcW) || 1);
    const safeH = Math.max(1, Number(srcH) || 1);
    const s = state || {};

    if (s.aspectCrop === "physical" || (s.sizeMode === "physical" && s.lockRatio)) {
      const pw = Math.max(0.1, Number(s.physWidth) || 1);
      const ph = Math.max(0.1, Number(s.physHeight) || 1);
      return pw / ph;
    }
    if (s.aspectCrop === "1:1") return 1;
    if (s.aspectCrop === "4:5") return 4 / 5;
    if (s.aspectCrop === "3:4") return 3 / 4;
    if (s.aspectCrop === "16:9") return 16 / 9;
    return safeW / safeH;
  }

  function computeEffectiveCrop(state, srcW, srcH) {
    const safeW = Math.max(1, Number(srcW) || 1);
    const safeH = Math.max(1, Number(srcH) || 1);
    const targetRatio = getTargetAspectRatio(state, safeW, safeH);
    const srcRatio = safeW / safeH;
    let cropW = safeW;
    let cropH = safeH;
    let sx = 0;
    let sy = 0;
    if (Math.abs(srcRatio - targetRatio) > 0.005) {
      if (srcRatio > targetRatio) {
        cropW = safeH * targetRatio;
        sx = (safeW - cropW) / 2;
      } else {
        cropH = safeW / targetRatio;
        sy = (safeH - cropH) / 2;
      }
    }
    return { sx, sy, cropW, cropH, targetRatio };
  }

  function computeGridDimensions(state, outW, outH) {
    const s = state || {};
    const safeOutW = Math.max(1, Number(outW) || 1);
    const safeOutH = Math.max(1, Number(outH) || 1);
    const gridMode = s.gridMode || "square";
    const cols = Math.round(clamp(s.cols, 2, 60, 8));
    let rows = Math.round(clamp(s.rows, 2, 60, 8));

    if (s.keepSquare && gridMode === "square") {
      rows = Math.max(1, Math.round((cols * safeOutH) / safeOutW));
    }

    const unit = normalizeUnit(s.unit);
    const physWidth = Math.max(0.1, Number(s.physWidth) || 40);
    const physHeight = Math.max(0.1, Number(s.physHeight) || 50);
    const cellPhysW = physWidth / cols;
    const cellPhysH = physHeight / rows;

    return {
      cols,
      rows,
      unit,
      physWidth,
      physHeight,
      cellPhysW,
      cellPhysH,
      cellCmW: toCm(cellPhysW, unit),
      cellCmH: toCm(cellPhysH, unit),
      aspectRatio: safeOutW / safeOutH,
    };
  }

  function estimateTiledSheets(physWidth, physHeight, unit, paperSize) {
    const key = String(paperSize || "a4").toLowerCase() === "letter" ? "letter" : "a4";
    const paper = PAPER_PRINTABLE_CM[key];
    const widthCm = Math.max(0.1, toCm(physWidth, unit));
    const heightCm = Math.max(0.1, toCm(physHeight, unit));
    const sheetsX = Math.max(1, Math.ceil(widthCm / paper.width));
    const sheetsY = Math.max(1, Math.ceil(heightCm / paper.height));
    return {
      paper: key,
      widthCm,
      heightCm,
      sheetsX,
      sheetsY,
      totalSheets: sheetsX * sheetsY,
    };
  }

  function colToLetters(idx) {
    let n = Math.max(0, Math.floor(Number(idx) || 0));
    let s = "";
    while (n >= 0) {
      s = String.fromCharCode(65 + (n % 26)) + s;
      n = Math.floor(n / 26) - 1;
    }
    return s;
  }

  const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
  const ALLOWED_IMAGE_MIME_RE = /^image\/(png|jpeg|jpg|webp|gif|bmp|avif)$/i;
  const BLOCKED_EXT_RE = /\.(svg|svgz|html?|xhtml|js|mjs|pdf|txt|json|xml|zip)$/i;

  function validateImageFileMeta(file, maxBytes) {
    const limit = Number.isFinite(Number(maxBytes)) && Number(maxBytes) > 0 ? Number(maxBytes) : MAX_IMAGE_BYTES;
    if (!file) {
      return { ok: false, code: "missing", message: "No image file selected. Please choose a JPG, PNG, or WebP image." };
    }
    const name = String(file.name || "");
    const type = String(file.type || "").trim().toLowerCase();
    const size = Number(file.size);
    if (!Number.isFinite(size) || size <= 0) {
      return {
        ok: false,
        code: "empty",
        message: "Invalid image: the selected file is empty (0 bytes). Please choose a valid JPG, PNG, or WebP image.",
      };
    }
    if (size > limit) {
      const mb = Math.round(limit / (1024 * 1024));
      return {
        ok: false,
        code: "too_large",
        message: "Image file is too large (max " + mb + " MB). Please resize or compress your image and try again.",
      };
    }
    if (type === "image/svg+xml" || /\.svgz?$/i.test(name)) {
      return {
        ok: false,
        code: "unsupported_svg",
        message: "Unsupported format: SVG files are disabled for security. Please upload a JPG, PNG, WebP, or GIF image.",
      };
    }
    if (type) {
      if (!ALLOWED_IMAGE_MIME_RE.test(type)) {
        return {
          ok: false,
          code: "unsupported_type",
          message: "Unsupported file type (" + type + "). Please upload a valid JPG, PNG, WebP, or GIF image.",
        };
      }
    } else if (BLOCKED_EXT_RE.test(name) || !/\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(name)) {
      return {
        ok: false,
        code: "unsupported_type",
        message: "Unsupported file format. Please upload a valid JPG, PNG, WebP, or GIF image.",
      };
    }
    return { ok: true, code: "ok", message: "" };
  }

  /**
   * Compute crisp pixel dimensions for a blank printable grid sheet or transparent overlay
   * matching exact physical aspect ratio (A4, US Letter, cm, in, m, ft).
   */
  function computeBlankCanvasSize(physWidth, physHeight, unit, maxEdge) {
    const wCm = Math.max(0.1, toCm(physWidth, unit) || 21);
    const hCm = Math.max(0.1, toCm(physHeight, unit) || 29.7);
    const ratio = wCm / hCm;
    const edge = clamp(maxEdge, 320, 4096, 1600);
    let width;
    let height;
    if (ratio >= 1) {
      width = Math.round(edge);
      height = Math.max(240, Math.round(edge / ratio));
    } else {
      height = Math.round(edge);
      width = Math.max(240, Math.round(edge * ratio));
    }
    return { width, height, widthCm: wCm, heightCm: hCm, aspectRatio: ratio };
  }

  /**
   * Detect mobile in-app WebViews (WeChat, Xiaohongshu, Douyin/TikTok, QQ, Instagram, Facebook, Line)
   * where programmatic <a download> saves are frequently blocked.
   */
  function detectInAppBrowser(userAgent) {
    const ua = String(userAgent || "");
    if (!ua) return { isInApp: false, appName: "" };
    const patterns = [
      { re: /wxwork/i, name: "WeCom" },
      { re: /MicroMessenger/i, name: "WeChat" },
      { re: /XiaoHongShu|xhs|discover\/\d/i, name: "Xiaohongshu" },
      { re: /BytedanceWebview|aweme|TikTok|Musical_ly/i, name: "TikTok / Douyin" },
      { re: /\bQQ\/[\d.]+/i, name: "QQ" },
      { re: /Weibo/i, name: "Weibo" },
      { re: /Instagram/i, name: "Instagram" },
      { re: /FBAN|FBAV|FB_IAB/i, name: "Facebook" },
      { re: /\bLine\/[\d.]+/i, name: "LINE" },
    ];
    for (let i = 0; i < patterns.length; i++) {
      if (patterns[i].re.test(ua)) {
        return { isInApp: true, appName: patterns[i].name };
      }
    }
    return { isInApp: false, appName: "" };
  }

  /**
   * Compute clamped canvas zoom factor from a two-finger pinch gesture.
   */
  function computePinchZoom(startZoom, startDist, currentDist) {
    const base = clamp(startZoom, 0.5, 2.5, 1);
    const d0 = Number(startDist);
    const d1 = Number(currentDist);
    if (!Number.isFinite(d0) || !Number.isFinite(d1) || d0 <= 5 || d1 <= 0) {
      return base;
    }
    const next = base * (d1 / d0);
    return +clamp(next, 0.5, 2.5, base).toFixed(2);
  }

  return {
    UNIT_TO_CM,
    PAPER_PRINTABLE_CM,
    PAPER_SIZES,
    MAX_IMAGE_BYTES,
    normalizeUnit,
    toCm,
    fromCm,
    convertUnit,
    getTargetAspectRatio,
    computeEffectiveCrop,
    computeGridDimensions,
    estimateTiledSheets,
    colToLetters,
    validateImageFileMeta,
    computeBlankCanvasSize,
    detectInAppBrowser,
    computePinchZoom,
  };
});
