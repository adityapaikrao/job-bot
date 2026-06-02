// TeXLive.net PDF compilation

async function compileLatexToPdf(latexSource) {
  const formData = new FormData();
  formData.append('filename[]', 'document.tex');
  formData.append('filecontents[]', latexSource);
  formData.append('return', 'pdf');

  const response = await fetch('https://texlive.net/cgi-bin/latexcgi', {
    method: 'POST',
    body: formData
  });
  const contentType = response.headers.get('content-type') || '';

  if (response.ok && contentType.includes('application/pdf')) {
    return response.blob();
  }

  const errorText = await response.text();
  throw new Error(errorText || `LaTeX compilation failed (${response.status})`);
}
