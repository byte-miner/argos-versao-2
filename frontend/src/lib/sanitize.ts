export const sanitizeHtml = (input: string): string => {
    if (typeof window === 'undefined' || !input) {
        return input ?? '';
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(input, 'text/html');
    const blockedTags = ['script', 'style', 'iframe', 'object', 'embed', 'link', 'meta'];

    blockedTags.forEach(tag => {
        doc.querySelectorAll(tag).forEach(node => node.remove());
    });

    doc.querySelectorAll('*').forEach(node => {
        [...node.attributes].forEach(attr => {
            const name = attr.name.toLowerCase();
            const value = attr.value.trim();

            if (name.startsWith('on') || name === 'srcdoc') {
                node.removeAttribute(attr.name);
                return;
            }

            if ((name === 'href' || name === 'src') && value.toLowerCase().startsWith('javascript:')) {
                node.removeAttribute(attr.name);
            }
        });
    });

    return doc.body.innerHTML;
};

export const markdownToHtml = (markdown: string): string => {
    if (!markdown) {
        return '';
    }

    const escapeHtml = (text: string) => text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const lines = markdown.split(/\r?\n/);
    const htmlLines: string[] = [];

    let inList = false;

    lines.forEach(line => {
        if (/^\s*-\s+/.test(line)) {
            if (!inList) {
                htmlLines.push('<ul>');
                inList = true;
            }
            const content = line.replace(/^\s*-\s+/, '');
            htmlLines.push(`<li>${formatInline(content)}</li>`);
            return;
        }

        if (inList) {
            htmlLines.push('</ul>');
            inList = false;
        }

        if (/^###\s+/.test(line)) {
            htmlLines.push(`<h3>${formatInline(line.replace(/^###\s+/, ''))}</h3>`);
            return;
        }

        if (/^##\s+/.test(line)) {
            htmlLines.push(`<h2>${formatInline(line.replace(/^##\s+/, ''))}</h2>`);
            return;
        }

        if (/^#\s+/.test(line)) {
            htmlLines.push(`<h1>${formatInline(line.replace(/^#\s+/, ''))}</h1>`);
            return;
        }

        if (line.trim() === '') {
            htmlLines.push('');
            return;
        }

        htmlLines.push(`<p>${formatInline(line)}</p>`);
    });

    if (inList) {
        htmlLines.push('</ul>');
    }

    return htmlLines
        .filter(Boolean)
        .join('\n');

    function formatInline(text: string): string {
        const escaped = escapeHtml(text);
        return escaped
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\[(.+?)\]\((https?:[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    }
};
