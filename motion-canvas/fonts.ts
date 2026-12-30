import '@fontsource/source-sans-3/latin-500.css';
import '@fontsource/source-sans-3/latin-700.css';
import '@fontsource/newsreader/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-500.css';

export async function loadEditorialFonts() {
  await Promise.all([
    document.fonts.load('500 40px "Source Sans 3"'),
    document.fonts.load('700 40px "Source Sans 3"'),
    document.fonts.load('600 40px Newsreader'),
    document.fonts.load('500 40px "IBM Plex Mono"'),
  ]);
}

