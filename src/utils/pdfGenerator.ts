import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface GeneratedPdfResult {
  blob: Blob;
  file: File;
  filename: string;
}

/**
 * Recursively copies computed styles from source elements to target elements.
 * Resolves modern CSS functions (like oklch in Tailwind v4) into browser-evaluated RGB values
 * so html2canvas renders colors, layout, typography, and borders accurately.
 */
function inlineElementStyles(sourceEl: HTMLElement, targetEl: HTMLElement) {
  try {
    const computed = window.getComputedStyle(sourceEl);

    const styleProps: Array<[keyof CSSStyleDeclaration, string]> = [
      ['color', computed.color],
      ['fontSize', computed.fontSize],
      ['fontWeight', computed.fontWeight],
      ['fontFamily', computed.fontFamily],
      ['lineHeight', computed.lineHeight],
      ['textAlign', computed.textAlign],
      ['direction', computed.direction],
      ['display', computed.display],
      ['flexDirection', computed.flexDirection],
      ['flexWrap', computed.flexWrap],
      ['alignItems', computed.alignItems],
      ['justifyContent', computed.justifyContent],
      ['gap', computed.gap],
      ['gridTemplateColumns', computed.gridTemplateColumns],
      ['paddingTop', computed.paddingTop],
      ['paddingRight', computed.paddingRight],
      ['paddingBottom', computed.paddingBottom],
      ['paddingLeft', computed.paddingLeft],
      ['marginTop', computed.marginTop],
      ['marginRight', computed.marginRight],
      ['marginBottom', computed.marginBottom],
      ['marginLeft', computed.marginLeft],
      ['borderTopWidth', computed.borderTopWidth],
      ['borderRightWidth', computed.borderRightWidth],
      ['borderBottomWidth', computed.borderBottomWidth],
      ['borderLeftWidth', computed.borderLeftWidth],
      ['borderStyle', computed.borderStyle],
      ['borderRadius', computed.borderRadius],
      ['boxSizing', computed.boxSizing],
      ['opacity', computed.opacity],
    ];

    for (const [prop, value] of styleProps) {
      if (value) {
        (targetEl.style as unknown as Record<string, string>)[prop as string] = value;
      }
    }

    if (
      computed.backgroundColor &&
      computed.backgroundColor !== 'rgba(0, 0, 0, 0)' &&
      computed.backgroundColor !== 'transparent'
    ) {
      targetEl.style.backgroundColor = computed.backgroundColor;
    }

    if (computed.borderTopColor && computed.borderTopColor !== 'rgba(0, 0, 0, 0)') {
      targetEl.style.borderTopColor = computed.borderTopColor;
    }
    if (computed.borderRightColor && computed.borderRightColor !== 'rgba(0, 0, 0, 0)') {
      targetEl.style.borderRightColor = computed.borderRightColor;
    }
    if (computed.borderBottomColor && computed.borderBottomColor !== 'rgba(0, 0, 0, 0)') {
      targetEl.style.borderBottomColor = computed.borderBottomColor;
    }
    if (computed.borderLeftColor && computed.borderLeftColor !== 'rgba(0, 0, 0, 0)') {
      targetEl.style.borderLeftColor = computed.borderLeftColor;
    }

    const sourceChildren = Array.from(sourceEl.children) as HTMLElement[];
    const targetChildren = Array.from(targetEl.children) as HTMLElement[];

    for (let i = 0; i < sourceChildren.length; i++) {
      if (sourceChildren[i] && targetChildren[i]) {
        inlineElementStyles(sourceChildren[i], targetChildren[i]);
      }
    }
  } catch {
    // Ignore restricted SVG/DOM style traversal boundaries
  }
}

/**
 * Generates an A4 PDF document from an HTML element and optionally downloads it.
 */
export async function generatePdfResult(
  elementId: string,
  filename: string,
  options: { autoDownload?: boolean } = { autoDownload: true }
): Promise<GeneratedPdfResult | null> {
  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`Element with ID ${elementId} not found for PDF export.`);
    return null;
  }

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const images = Array.from(element.querySelectorAll('img'));
    await Promise.all(
      images.map(img => {
        if (img.complete) return Promise.resolve();
        return new Promise(resolve => {
          img.onload = resolve;
          img.onerror = resolve;
        });
      })
    );

    const targetWidthPx = 794;

    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      logging: false,
      backgroundColor: '#ffffff',
      scrollX: 0,
      scrollY: 0,
      x: 0,
      y: 0,
      windowWidth: targetWidthPx,
      windowHeight: Math.max(element.scrollHeight || 1123, 1123),
      onclone: (clonedDoc) => {
        const targetInClone = clonedDoc.getElementById(elementId);
        if (targetInClone) {
          // Strip print-hidden interactive controls before rendering snapshot
          inlineElementStyles(element, targetInClone);

          clonedDoc.body.innerHTML = '';
          clonedDoc.body.style.margin = '0';
          clonedDoc.body.style.padding = '0';
          clonedDoc.body.style.backgroundColor = '#ffffff';
          clonedDoc.body.style.overflow = 'visible';
          clonedDoc.body.appendChild(targetInClone);

          targetInClone.querySelectorAll('.print\\:hidden').forEach(el => {
            (el as HTMLElement).style.display = 'none';
          });

          targetInClone.style.position = 'static';
          targetInClone.style.display = 'block';
          targetInClone.style.visibility = 'visible';
          targetInClone.style.width = `${targetWidthPx}px`;
          targetInClone.style.maxWidth = `${targetWidthPx}px`;
          targetInClone.style.margin = '0 auto';
          targetInClone.style.padding = '24px';
          targetInClone.style.boxSizing = 'border-box';
          targetInClone.style.transform = 'none';
          targetInClone.style.boxShadow = 'none';
          targetInClone.style.backgroundColor = '#ffffff';
          targetInClone.style.color = '#0f172a';
        }
      }
    });

    const imgData = canvas.toDataURL('image/png', 1.0);
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pdfWidth = 210;
    const pdfPageHeight = 297;
    const imgHeight = (canvas.height * pdfWidth) / canvas.width;

    if (imgHeight <= pdfPageHeight) {
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, imgHeight);
    } else {
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
      heightLeft -= pdfPageHeight;

      while (heightLeft >= 10) {
        position -= pdfPageHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
        heightLeft -= pdfPageHeight;
      }
    }

    const finalFileName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
    const blob = pdf.output('blob');
    const file = new File([blob], finalFileName, { type: 'application/pdf' });

    if (options.autoDownload !== false) {
      pdf.save(finalFileName);
    }

    return { blob, file, filename: finalFileName };
  } catch (err) {
    console.error('Failed to generate PDF:', err);
    return null;
  }
}

/**
 * Exports an HTML element as an A4 PDF document and triggers browser download.
 */
export async function exportElementToPdf(elementId: string, filename: string): Promise<Blob | null> {
  const result = await generatePdfResult(elementId, filename, { autoDownload: true });
  return result ? result.blob : null;
}

/**
 * Shares an element as a PDF file via Web Share API when available (mobile/supported browsers),
 * otherwise downloads the PDF file cleanly and returns the fallback status.
 */
export async function shareOrDownloadPdf(
  elementId: string,
  filename: string,
  title: string,
  text: string
): Promise<'shared' | 'downloaded' | 'failed'> {
  const result = await generatePdfResult(elementId, filename, { autoDownload: false });
  if (!result) return 'failed';

  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
  };

  if (typeof nav.share === 'function' && typeof nav.canShare === 'function') {
    try {
      const shareData: ShareData = {
        files: [result.file],
        title,
        text,
      };
      if (nav.canShare(shareData)) {
        await nav.share(shareData);
        return 'shared';
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  // Fallback: download the PDF file cleanly
  const url = URL.createObjectURL(result.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = result.filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
