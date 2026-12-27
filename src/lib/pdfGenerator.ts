import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import type { ArticleNotes, TopicName } from '../types/digest.ts';

export interface PdfExportArticle {
  title: string;
  author: string;
  date: string;
  topic: TopicName;
  opinion: boolean;
  paras: string[];
  notes?: ArticleNotes | null;
}

export interface PdfExportVocab {
  word: string;
  topic: TopicName;
  contextSentence: string;
}

export interface PdfExportPayload {
  editionLabel: string;
  includeToc: boolean;
  includeNotesBox: boolean;
  includeVocab: boolean;
  articles: PdfExportArticle[];
  vocabulary: PdfExportVocab[];
  paperCounts: Record<string, number>;
}

const FONTS_DIR = path.resolve(process.cwd(), 'data/fonts');
const NAVY = '#14213d';
const CRIMSON = '#9b2226';
const INK = '#181a20';
const MUTED = '#5a5f6b';
const RULE = '#d3cdc2';
const NOTE_BG = '#f3f1ec';
const NOTE_LINE = '#c5c9d2';

function registerFonts(doc: PDFKit.PDFDocument): {
  serif: string;
  serifBold: string;
  serifItalic: string;
  serifSemi: string;
  sans: string;
  sansBold: string;
  sansItalic: string;
} {
  const hasCrimson = fs.existsSync(path.join(FONTS_DIR, 'CrimsonText-Regular.ttf'));
  const hasCarlito = fs.existsSync(path.join(FONTS_DIR, 'Carlito-Regular.ttf'));

  if (hasCrimson && hasCarlito) {
    doc.registerFont('C-Regular', path.join(FONTS_DIR, 'CrimsonText-Regular.ttf'));
    doc.registerFont('C-Bold', path.join(FONTS_DIR, 'CrimsonText-Bold.ttf'));
    doc.registerFont('C-Italic', path.join(FONTS_DIR, 'CrimsonText-Italic.ttf'));
    doc.registerFont('C-SemiBold', path.join(FONTS_DIR, 'CrimsonText-SemiBold.ttf'));
    doc.registerFont('S-Regular', path.join(FONTS_DIR, 'Carlito-Regular.ttf'));
    doc.registerFont('S-Bold', path.join(FONTS_DIR, 'Carlito-Bold.ttf'));
    doc.registerFont('S-Italic', path.join(FONTS_DIR, 'Carlito-Italic.ttf'));
    return {
      serif: 'C-Regular',
      serifBold: 'C-Bold',
      serifItalic: 'C-Italic',
      serifSemi: 'C-SemiBold',
      sans: 'S-Regular',
      sansBold: 'S-Bold',
      sansItalic: 'S-Italic',
    };
  }

  return {
    serif: 'Times-Roman',
    serifBold: 'Times-Bold',
    serifItalic: 'Times-Italic',
    serifSemi: 'Times-Bold',
    sans: 'Helvetica',
    sansBold: 'Helvetica-Bold',
    sansItalic: 'Helvetica-Oblique',
  };
}

export function generateDigestPdf(payload: PdfExportPayload): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 0,
      bufferPages: true,
      info: {
        Title: `CSS Digest — ${payload.editionLabel}`,
        Author: 'CSS Digest',
        Subject: 'Weekly Dawn CSS Exam Preparation Broadsheet',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const fonts = registerFonts(doc);

    // A4 Landscape geometry (pt)
    const W = doc.page.width; // ~841.89
    const H = doc.page.height; // ~595.28
    const M = 40;
    const G = 40;
    const CW = (W - 2 * M - G) / 2;
    const BODY_TOP = 64;
    const BODY_BOTTOM = H - 38;

    const colX = (c: 0 | 1) => M + c * (CW + G);

    const drawRunningChrome = (pageNum: number) => {
      doc.save();
      doc.fillColor(NAVY).font(fonts.serifBold).fontSize(13).text('CSS DIGEST', M, 22, {
        lineBreak: false,
      });
      doc
        .fillColor(MUTED)
        .font(fonts.serifItalic)
        .fontSize(9.5)
        .text(payload.editionLabel, W - M - 260, 24, { width: 260, align: 'right', lineBreak: false });

      doc.strokeColor(NAVY).lineWidth(1.4).moveTo(M, 42).lineTo(W - M, 42).stroke();
      doc
        .strokeColor('#d0d3da')
        .lineWidth(0.5)
        .moveTo(W / 2, BODY_TOP - 4)
        .lineTo(W / 2, BODY_BOTTOM + 4)
        .stroke();

      doc
        .fillColor(MUTED)
        .font(fonts.sans)
        .fontSize(8.5)
        .text(String(pageNum), M, H - 25, { width: W - 2 * M, align: 'center', lineBreak: false });
      doc.restore();
    };

    // === PAGE 1: COVER & TABLE OF CONTENTS ===
    doc.rect(0, 0, W, 198).fill(NAVY);
    doc.rect(0, 198, W, 5).fill(CRIMSON);

    doc.fillColor('#ffffff').font(fonts.serifBold).fontSize(42).text('CSS Digest', M, 54, {
      lineBreak: false,
    });
    doc
      .fillColor('#e5dfd5')
      .font(fonts.serifItalic)
      .fontSize(15)
      .text(payload.editionLabel, M, 108, { lineBreak: false });
    doc
      .fillColor('#e2e5ea')
      .font(fonts.sans)
      .fontSize(11.5)
      .text(
        'A balanced weekly selection of Dawn opinions, editorials, and news reports curated by CSS paper. Each article includes dedicated space below for personal notes and exam questions.',
        M,
        138,
        { width: W - 2 * M - 120, lineGap: 3 },
      );

    // At-a-glance summary strip
    doc.fillColor(NAVY).font(fonts.serifBold).fontSize(17).text('This week at a glance', M, 224, {
      lineBreak: false,
    });
    const paperSummary = Object.entries(payload.paperCounts)
      .map(([paper, count]) => `${paper}: ${count}`)
      .join('   |   ');
    doc
      .fillColor(CRIMSON)
      .font(fonts.sansBold)
      .fontSize(9.5)
      .text(`${payload.articles.length} articles   |   ${paperSummary}`, M, 248, {
        width: W - 2 * M,
      });

    doc
      .strokeColor(RULE)
      .lineWidth(0.75)
      .moveTo(M, 268)
      .lineTo(W - M, 268)
      .stroke();

    if (payload.includeToc) {
      let tocCol: 0 | 1 = 0;
      let tocY = 282;
      const tocBottom = H - 36;

      payload.articles.forEach((article, idx) => {
        const lineText = `${idx + 1}. ${article.title}`;
        doc.font(fonts.serifSemi).fontSize(10.5);
        const hTitle = doc.heightOfString(lineText, { width: CW - 8 });
        const metaH = 12;
        const entryH = hTitle + metaH + 7;

        if (tocY + entryH > tocBottom) {
          if (tocCol === 0) {
            tocCol = 1;
            tocY = 282;
          } else {
            return;
          }
        }

        const x = colX(tocCol);
        doc
          .fillColor(NAVY)
          .font(fonts.serifSemi)
          .fontSize(10.5)
          .text(lineText, x, tocY, { width: CW - 8 });
        doc
          .fillColor(MUTED)
          .font(fonts.sans)
          .fontSize(8)
          .text(`${article.opinion ? 'Opinion' : 'News'} · ${article.topic} · ${article.author}`, x, tocY + hTitle + 1, {
            width: CW - 8,
          });
        tocY += entryH;
      });
    }

    // === BODY PAGES: MANUAL TWO-COLUMN BROADSHEET FLOW ===
    let pageNumber = 2;
    let col: 0 | 1 = 0;
    let y = BODY_TOP;

    const addBodyPage = () => {
      doc.addPage({ size: 'A4', layout: 'landscape', margin: 0 });
      drawRunningChrome(pageNumber);
      pageNumber += 1;
      col = 0;
      y = BODY_TOP;
    };

    const advanceColumn = () => {
      if (col === 0) {
        col = 1;
        y = BODY_TOP;
      } else {
        addBodyPage();
      }
    };

    const ensureSpace = (needed: number) => {
      if (y + needed > BODY_BOTTOM) {
        advanceColumn();
      }
    };

    addBodyPage();

    for (let i = 0; i < payload.articles.length; i += 1) {
      const a = payload.articles[i];
      const kicker = `${a.opinion ? 'OPINION' : 'NEWS'}  ·  ${a.topic.toUpperCase()}`;
      const meta = `${a.author}  ·  Dawn, ${a.date}`;

      // Measure header block so kicker + title + meta + first line never orphan
      doc.font(fonts.sansBold).fontSize(8);
      const hKicker = doc.heightOfString(kicker, { width: CW });
      doc.font(fonts.serifBold).fontSize(18);
      const hTitle = doc.heightOfString(a.title, { width: CW, lineGap: 1.5 });
      doc.font(fonts.sansItalic).fontSize(8.5);
      const hMeta = doc.heightOfString(meta, { width: CW });

      ensureSpace(hKicker + hTitle + hMeta + 62);

      // Subtle hairline rule above subsequent articles in the same column
      if (y > BODY_TOP + 10) {
        doc
          .strokeColor(RULE)
          .lineWidth(0.75)
          .moveTo(colX(col), y - 2)
          .lineTo(colX(col) + CW, y - 2)
          .stroke();
        y += 10;
      }

      doc
        .fillColor(CRIMSON)
        .font(fonts.sansBold)
        .fontSize(8)
        .text(kicker, colX(col), y, { width: CW });
      y += hKicker + 3;

      doc
        .fillColor(NAVY)
        .font(fonts.serifBold)
        .fontSize(18)
        .text(a.title, colX(col), y, { width: CW, lineGap: 1.5 });
      y += hTitle + 4;

      doc
        .fillColor(MUTED)
        .font(fonts.sansItalic)
        .fontSize(8.5)
        .text(meta, colX(col), y, { width: CW });
      y += hMeta + 10;

      // Body paragraphs flowing gracefully across columns/pages
      doc.fillColor(INK).font(fonts.serif).fontSize(10.5);
      for (const para of a.paras) {
        const cleaned = para.trim();
        if (!cleaned) continue;
        const pHeight = doc.heightOfString(cleaned, { width: CW, lineGap: 2.2 });
        if (y + pHeight > BODY_BOTTOM) {
          if (pHeight < BODY_BOTTOM - BODY_TOP - 20) {
            advanceColumn();
          } else {
            // Very long paragraph: break by sentences so it flows cleanly across column boundary
            const sentences = cleaned.split(/(?<=[.!?])\s+/);
            let buffer = '';
            for (const s of sentences) {
              const candidate = buffer ? `${buffer} ${s}` : s;
              const ch = doc.heightOfString(candidate, { width: CW, lineGap: 2.2 });
              if (y + ch > BODY_BOTTOM && buffer) {
                doc.fillColor(INK).font(fonts.serif).fontSize(10.5).text(buffer, colX(col), y, {
                  width: CW,
                  lineGap: 2.2,
                });
                advanceColumn();
                buffer = s;
              } else {
                buffer = candidate;
              }
            }
            if (buffer) {
              const bh = doc.heightOfString(buffer, { width: CW, lineGap: 2.2 });
              if (y + bh > BODY_BOTTOM) advanceColumn();
              doc.fillColor(INK).font(fonts.serif).fontSize(10.5).text(buffer, colX(col), y, {
                width: CW,
                lineGap: 2.2,
              });
              y += bh + 7;
            }
            continue;
          }
        }
        doc.fillColor(INK).font(fonts.serif).fontSize(10.5).text(cleaned, colX(col), y, {
          width: CW,
          lineGap: 2.2,
        });
        y += pHeight + 7;
      }

      // === SPACIOUS NOTES & ANNOTATIONS BOX BELOW EVERY ARTICLE ===
      y += 8;
      if (payload.includeNotesBox) {
        const notes = a.notes;
        const padX = 12;
        const padY = 11;
        const boxInnerW = CW - padX * 2;
        const ruledLineGap = 23;

        if (notes) {
          // Calculate dynamic height for generated notes + 4 generous personal writing lines
          doc.font(fonts.sans).fontSize(8.8);
          const sumH = doc.heightOfString(notes.summary, { width: boxInnerW, lineGap: 1.5 });
          const argsText = notes.arguments.map((arg) => `• ${arg}`).join('\n');
          const argsH = doc.heightOfString(argsText, { width: boxInnerW, lineGap: 1.5 });
          const qH = doc.heightOfString(`Question: ${notes.question}`, {
            width: boxInnerW,
            lineGap: 1.5,
          });
          const personalLines = 4;
          const totalBoxH =
            padY + 14 + sumH + 6 + argsH + 6 + qH + 14 + personalLines * ruledLineGap + padY;

          ensureSpace(Math.min(totalBoxH, BODY_BOTTOM - BODY_TOP - 8));
          const x = colX(col);

          doc.save();
          doc.rect(x, y, CW, totalBoxH).fillAndStroke(NOTE_BG, RULE);
          let ny = y + padY;
          doc
            .fillColor(NAVY)
            .font(fonts.sansBold)
            .fontSize(9.5)
            .text('STUDY NOTES & TAKEAWAYS', x + padX, ny, { width: boxInnerW });
          ny += 14;

          doc
            .fillColor(INK)
            .font(fonts.sans)
            .fontSize(8.8)
            .text(notes.summary, x + padX, ny, { width: boxInnerW, lineGap: 1.5 });
          ny += sumH + 6;

          doc
            .fillColor(INK)
            .font(fonts.sans)
            .fontSize(8.8)
            .text(argsText, x + padX, ny, { width: boxInnerW, lineGap: 1.5 });
          ny += argsH + 6;

          doc
            .fillColor(NAVY)
            .font(fonts.sansBold)
            .fontSize(8.8)
            .text(`Question: ${notes.question}`, x + padX, ny, { width: boxInnerW, lineGap: 1.5 });
          ny += qH + 10;

          doc
            .fillColor(MUTED)
            .font(fonts.sansItalic)
            .fontSize(7.5)
            .text('Your handwritten notes:', x + padX, ny, { width: boxInnerW });
          ny += 12;

          for (let l = 0; l < personalLines; l += 1) {
            const ly = ny + l * ruledLineGap + 8;
            doc
              .strokeColor(NOTE_LINE)
              .lineWidth(0.55)
              .moveTo(x + padX, ly)
              .lineTo(x + CW - padX, ly)
              .stroke();
          }
          doc.restore();
          y += totalBoxH + 34; // extra breathing room below article
        } else {
          // Generous blank ruled study notes box (labeled prompts + 5 open lines)
          const labeledPrompts = ['Key argument:', 'Evidence / Data:', 'Vocabulary:', 'Possible question:'];
          const openLines = 4;
          const totalBoxH = padY + 18 + (labeledPrompts.length + openLines) * ruledLineGap + padY;

          ensureSpace(totalBoxH);
          const x = colX(col);

          doc.save();
          doc.rect(x, y, CW, totalBoxH).fillAndStroke(NOTE_BG, RULE);
          let ny = y + padY;
          doc
            .fillColor(NAVY)
            .font(fonts.sansBold)
            .fontSize(9.5)
            .text('PERSONAL NOTES & TAKEAWAYS', x + padX, ny, { width: boxInnerW });
          ny += 18;

          for (const prompt of labeledPrompts) {
            doc
              .fillColor(MUTED)
              .font(fonts.sansBold)
              .fontSize(8)
              .text(prompt, x + padX, ny + 2, { width: 82 });
            doc
              .strokeColor(NOTE_LINE)
              .lineWidth(0.55)
              .moveTo(x + padX + 76, ny + 13)
              .lineTo(x + CW - padX, ny + 13)
              .stroke();
            ny += ruledLineGap;
          }

          for (let l = 0; l < openLines; l += 1) {
            doc
              .strokeColor(NOTE_LINE)
              .lineWidth(0.55)
              .moveTo(x + padX, ny + 13)
              .lineTo(x + CW - padX, ny + 13)
              .stroke();
            ny += ruledLineGap;
          }
          doc.restore();
          y += totalBoxH + 34; // extra generous space below every article
        }
      } else {
        // Still leave clear vertical margin beneath each article for margin notes
        y += 38;
      }
    }

    // === VOCABULARY APPENDIX ===
    if (payload.includeVocab && payload.vocabulary.length > 0) {
      addBodyPage();
      doc
        .fillColor(NAVY)
        .font(fonts.serifBold)
        .fontSize(20)
        .text('Vocabulary of the week', colX(0), y, { width: CW });
      y += 28;

      for (const entry of payload.vocabulary) {
        const line = `${entry.word.charAt(0).toUpperCase() + entry.word.slice(1)} (${entry.topic})`;
        doc.font(fonts.sansBold).fontSize(9.5);
        const hWord = doc.heightOfString(line, { width: CW });
        doc.font(fonts.serifItalic).fontSize(9);
        const hCtx = doc.heightOfString(`"${entry.contextSentence}"`, { width: CW, lineGap: 1.5 });
        const needed = hWord + hCtx + 12;

        ensureSpace(needed);

        doc
          .fillColor(NAVY)
          .font(fonts.sansBold)
          .fontSize(9.5)
          .text(line, colX(col), y, { width: CW });
        y += hWord + 1;
        doc
          .fillColor(INK)
          .font(fonts.serifItalic)
          .fontSize(9)
          .text(`"${entry.contextSentence}"`, colX(col), y, { width: CW, lineGap: 1.5 });
        y += hCtx + 10;
      }
    }

    doc.end();
  });
}
