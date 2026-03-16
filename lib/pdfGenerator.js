// PDF Generator — renders the cover letter into a PDF matching the exact template format
// Uses jsPDF library

function generatePDF(resumeData, letterData, customText = null) {

  /* global jspdf */
  const { jsPDF } = jspdf;
  const doc = new jsPDF({
    unit: 'pt',
    format: 'letter' // 612 x 792 pts
  });

  const pageWidth = 612;
  const marginLeft = 72;  // 1 inch
  const marginRight = 72;
  const contentWidth = pageWidth - marginLeft - marginRight;
  let y = 60; // Start position

  // ── Horizontal rule at top ──────────────────────────────
  doc.setDrawColor(180, 180, 180);
  doc.setLineWidth(0.5);
  doc.line(marginLeft, y, pageWidth - marginRight, y);
  y += 20;

  if (customText) {
    const blocks = customText.split(/\n\s*\n/);
    
    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i].trim();
      if (!block) continue;
      
      if (i === 0) {
        // Assume first block is Header: Name \n Phone \n Email
        const headerLines = block.split('\n');
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(0, 0, 0);
        if (headerLines[0]) {
          doc.text(headerLines[0], marginLeft, y);
          y += 15;
        }

        doc.setFont('Helvetica', 'normal');
        if (headerLines[1]) {
          doc.text(formatPhoneForPdf(headerLines[1]), marginLeft, y);
          y += 15;
        }

        if (headerLines[2]) {
          const emailText = headerLines[2].trim();
          doc.setTextColor(0, 0, 255);
          doc.textWithLink(emailText, marginLeft, y, { url: `mailto:${emailText}` });
          const emailWidth = doc.getTextWidth(emailText);
          doc.setDrawColor(0, 0, 255);
          doc.setLineWidth(0.3);
          doc.line(marginLeft, y + 1.5, marginLeft + emailWidth, y + 1.5);
          y += 30; // Extra spacing after header
        } else {
          y += 15;
        }
      } else {
        const lines = block.split('\n');
        const isBulletBlock = lines.some(l => l.trim().startsWith('•') || l.trim().startsWith('-'));
        
        if (isBulletBlock) {
          for (const line of lines) {
            let textLine = line.trim();
            if (!textLine) continue;
            
            let isBullet = textLine.startsWith('•') || textLine.startsWith('-');
            if (isBullet) {
              textLine = textLine.substring(1).trim();
              doc.setFont('Helvetica', 'normal');
              doc.setFontSize(11);
              doc.setTextColor(0, 0, 0);
              doc.text('•', marginLeft + 4, y);

              const bulletIndent = marginLeft + 18;
              const bulletContentWidth = contentWidth - 18;

              const colonIdx = textLine.indexOf(':');
              let parts = [];
              if (colonIdx !== -1 && colonIdx < 80) { // check for likely header
                let header = textLine.substring(0, colonIdx);
                let desc = textLine.substring(colonIdx);
                
                // Recover original markdown if the user didn't change the plain text
                if (letterData && letterData.bullets) {
                  for (const b of letterData.bullets) {
                    const stripRgx = /\*\*/g;
                    if (b.header && b.header.replace(stripRgx, '') === header) {
                      header = b.header;
                    }
                    const plainDescStr = desc.startsWith(':') ? desc.substring(1).trim() : desc;
                    const bDescStrip = b.desc ? b.desc.replace(stripRgx, '') : '';
                    if (bDescStrip && bDescStrip === plainDescStr) {
                      desc = desc.startsWith(':') ? ': ' + b.desc : b.desc;
                    }
                  }
                }

                parts = parseStyledBullet(header, desc);
              } else {
                parts = [{ text: textLine, style: 'normal' }];
              }
              y = renderStyledParagraph(doc, parts, bulletIndent, y, bulletContentWidth, 11);
              y += 5; // spacing between bullets
            } else {
               let parts = [{ text: textLine, style: 'normal' }];
               y = renderStyledParagraph(doc, parts, marginLeft, y, contentWidth, 11);
               y += 5;
            }
          }
          y += 10; // Extra spacing after bullet block
        } else {
          for (const line of lines) {
            let textLine = line.trim();
            if (!textLine) continue;
            // Bold GPA by temporarily adding markdown markers
            const withBoldGpa = textLine.replace(/(\(GPA:[^)]+\))/g, '**$1**');
            let parts = parseMarkdownBold(withBoldGpa);
            y = renderStyledParagraph(doc, parts, marginLeft, y, contentWidth, 11);
          }
          y += 15;
        }
      }
      
      // Page break check (rough estimation)
      if (y > 720) {
        doc.addPage();
        y = 60;
      }
    }
  } else {
    // ── Header: Name, Phone, Email (Original Flow) ──────────
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  doc.text(resumeData.name || 'Name', marginLeft, y);
  y += 15;

  doc.setFont('Helvetica', 'normal');
  doc.text(formatPhoneForPdf(resumeData.phone), marginLeft, y);
  y += 15;

  // Email — blue + underlined
  const email = resumeData.email || '';
  doc.setTextColor(0, 0, 255);
  doc.textWithLink(email, marginLeft, y, { url: `mailto:${email}` });
  const emailWidth = doc.getTextWidth(email);
  doc.setDrawColor(0, 0, 255);
  doc.setLineWidth(0.3);
  doc.line(marginLeft, y + 1.5, marginLeft + emailWidth, y + 1.5);
  y += 30;

  // ── Salutation ──────────────────────────────────────────
  doc.setTextColor(0, 0, 0);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(11);
  const salutation = `Dear ${letterData.company} Hiring Team,`;
  doc.text(salutation, marginLeft, y);
  y += 25;

  // ── Intro paragraph ─────────────────────────────────────
  const gpaText = '(GPA: 4.0/4.0)';
  const introParts = [
    { text: `I am ${resumeData.name}, a current Master's student in Computer Science and Engineering at the University at Buffalo `, style: 'normal' },
    { text: gpaText, style: 'bold' },
    { text: `, with experience across ${letterData.domain1}, ${letterData.domain2}, ${letterData.domain3} and ${letterData.domain4}. I am writing to apply for the ${letterData.role} role at ${letterData.company}. Here's a brief overview of my experience that has strong alignment with the requirements of this role:`, style: 'normal' }
  ];

  y = renderStyledParagraph(doc, introParts, marginLeft, y, contentWidth, 11);
  y += 15;

  // ── Bullet points ───────────────────────────────────────
  const bulletIndent = marginLeft + 18;
  const bulletContentWidth = contentWidth - 18;

  for (const bullet of letterData.bullets) {
    // Bullet character
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(11);
    doc.text('•', marginLeft + 4, y);

    // Header (bold + underlined) + colon + description
    const headerText = bullet.header;
    const descText = ': ' + bullet.desc;

    // Render header bold+underlined, then description with bold markers
    const bulletParts = parseStyledBullet(headerText, descText);
    y = renderStyledParagraph(doc, bulletParts, bulletIndent, y, bulletContentWidth, 11);
    y += 10;
  }

  y += 5;

  // ── Closing paragraph ───────────────────────────────────
  const closingDomains = formatClosingDomains(letterData.broadDomain1, letterData.broadDomain2);
  const closingParts = [
    { text: `Thank you for your time and consideration. I am eager to bring the breadth of my experience in ${closingDomains} to your team at ${letterData.company} and look forward to hearing from you!`, style: 'normal' }
  ];
  y = renderStyledParagraph(doc, closingParts, marginLeft, y, contentWidth, 11);
  y += 25;

  // ── Sign-off ────────────────────────────────────────────
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('Best regards,', marginLeft, y);
  y += 15;
  doc.text(resumeData.name || '', marginLeft, y);
  } // End of original flow else block

  // ── Save ────────────────────────────────────────────────
  const firstName = (resumeData.name || 'User').split(' ')[0];
  const lastName = (resumeData.name || 'User').split(' ').slice(1).join('_') || 'User';
  const company = (letterData.company || 'Company').replace(/\s+/g, '_');
  const role = (letterData.role || 'Role').replace(/\s+/g, '_');
  const filename = `${firstName}_${lastName}_${company}-${role}.pdf`;

  doc.save(filename);
  return filename;
}

// Parse a bullet's header and description into styled segments
function parseStyledBullet(header, descWithColon) {
  const parts = [];

  // Header: always underlined, selectively bolded via **...** markers
  const headerParts = parseMarkdownBold(header).map((part) => ({
    text: part.text,
    style: part.style === 'bold' ? 'bold-underline' : 'underline'
  }));
  parts.push(...headerParts);

  // Parse description for **bold** markers
  const descParts = parseMarkdownBold(descWithColon);
  parts.push(...descParts);

  return parts;
}

// Parse **bold** markers in text and return styled segments
function parseMarkdownBold(text) {
  const parts = [];
  const regex = /\*\*(.*?)\*\*/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    // Text before the bold
    if (match.index > lastIndex) {
      parts.push({ text: text.substring(lastIndex, match.index), style: 'normal' });
    }
    // Bold text
    parts.push({ text: match[1], style: 'bold' });
    lastIndex = regex.lastIndex;
  }

  // Remaining text
  if (lastIndex < text.length) {
    parts.push({ text: text.substring(lastIndex), style: 'normal' });
  }

  return parts;
}

// Render a styled paragraph with word-wrapping, returns new Y position
function renderStyledParagraph(doc, parts, x, startY, maxWidth, fontSize) {
  doc.setFontSize(fontSize);
  const lineHeight = fontSize * 1.4;
  let currentX = x;
  let currentY = startY;

  // Flatten all parts into words with their styles
  const words = [];
  for (const part of parts) {
    const partWords = part.text.split(/(\s+)/);
    for (const w of partWords) {
      if (w.length > 0) {
        words.push({ text: w, style: part.style });
      }
    }
  }

  for (const word of words) {
    applyStyle(doc, word.style);
    const wordWidth = doc.getTextWidth(word.text);

    // Check if we need to wrap
    if (currentX + wordWidth > x + maxWidth && currentX > x) {
      currentX = x;
      currentY += lineHeight;
    }

    // Draw the word
    doc.text(word.text, currentX, currentY);

    // Draw underline if needed
    if ((word.style === 'bold-underline' || word.style === 'underline') && wordWidth > 0) {
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.4);
      doc.line(currentX, currentY + 1.5, currentX + wordWidth, currentY + 1.5);
    }

    currentX += wordWidth;
  }

  return currentY + lineHeight;
}

function applyStyle(doc, style) {
  doc.setTextColor(0, 0, 0);
  switch (style) {
    case 'bold':
      doc.setFont('Helvetica', 'bold');
      break;
    case 'bold-underline':
      doc.setFont('Helvetica', 'bold');
      break;
    case 'underline':
      doc.setFont('Helvetica', 'normal');
      break;
    case 'italic':
      doc.setFont('Helvetica', 'italic');
      break;
    default:
      doc.setFont('Helvetica', 'normal');
  }
}

function formatPhoneForPdf(phone) {
  const digits = (phone || '').replace(/\D/g, '');
  return `(${digits.slice(0, 3)})-${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
}

function formatClosingDomains(domain1, domain2) {
  const first = String(domain1 || '').trim();
  const second = String(domain2 || '').trim();

  if (!first && !second) return 'key technical areas';
  if (!first) return second;
  if (!second) return first;

  const hasInternalAnd = /\band\b/i.test(first) || /\band\b/i.test(second);
  return hasInternalAnd ? `${first}, plus ${second}` : `${first} and ${second}`;
}
