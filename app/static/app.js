document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
        const code = btn.closest('.code-block')?.querySelector('code')?.innerText ?? '';
        try {
            await navigator.clipboard.writeText(code);
            btn.textContent = 'Copied';
            setTimeout(() => (btn.textContent = 'Copy'), 1200);
        } catch (e) {
            btn.textContent = 'Failed';
            setTimeout(() => (btn.textContent = 'Copy'), 1200);
        }
    });
});

const themeToggle = document.querySelector('[data-theme-toggle]');
const themeLabel = themeToggle?.querySelector('.theme-toggle__label');
const themeIcon = themeToggle?.querySelector('.theme-toggle__icon');
const sunIcon = '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="M6.76 4.84l-1.8-1.79-1.41 1.41 1.79 1.8 1.42-1.42zm10.48 0l1.8-1.79 1.41 1.41-1.79 1.8-1.42-1.42zM12 4V1h-2v3h2zm0 19v-3h-2v3h2zm8-9h3v-2h-3v2zM4 13H1v-2h3v2zm12.24 6.16l1.79 1.8 1.41-1.41-1.8-1.79-1.4 1.4zM6.76 19.16l-1.8 1.79 1.41 1.41 1.79-1.8-1.4-1.4zM12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z"></path></svg>';
const moonIcon = '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="M12.74 2.05a9 9 0 1 0 9.21 11.21A8 8 0 0 1 12.74 2.05z"></path></svg>';

const applyTheme = (theme) => {
    document.documentElement.dataset.theme = theme;
    document.body.dataset.theme = theme;
    const isDark = theme === 'dark';
    if (themeToggle) themeToggle.setAttribute('aria-pressed', String(isDark));
    if (themeLabel) themeLabel.textContent = isDark ? 'Dark' : 'Light';
    if (themeIcon) themeIcon.innerHTML = isDark ? moonIcon : sunIcon;
};

const initTheme = () => {
    const stored = localStorage.getItem('theme');
    if (stored === 'dark' || stored === 'light') {
        applyTheme(stored);
        return;
    }
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark ? 'dark' : 'light');
};

initTheme();

if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        const next = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('theme', next);
        applyTheme(next);
    });
}

const dropZone = document.querySelector('[data-drop-zone]');
const fileInput = document.querySelector('#fileInput');
const pickBtn = document.querySelector('[data-pick]');
const uploadBtn = document.querySelector('[data-upload-btn]');
const clearBtn = document.querySelector('[data-clear-btn]');
const uploadList = document.querySelector('[data-upload-list]');
const uploadEmpty = document.querySelector('[data-upload-empty]');
const uploadStatus = document.querySelector('[data-upload-status]');
const clearUploadsBtn = document.querySelector('[data-clear-uploads]');
const clearUploadsStatus = document.querySelector('[data-clear-status]');

const uploadItems = [];
let isUploading = false;
const maxUploadBytes = Number(document.querySelector('[data-max-upload-mb]')?.dataset.maxUploadMb || 1024) * 1024 ** 2;

const formatBytes = (bytes) => {
    if (!bytes) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    let value = bytes;
    let index = 0;
    while (value >= 1024 && index < units.length - 1) {
        value /= 1024;
        index += 1;
    }
    return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[index]}`;
};

const setStatus = (text, isError = false) => {
    if (!uploadStatus) return;
    uploadStatus.textContent = text;
    uploadStatus.classList.toggle('is-error', isError);
};

const updateControls = () => {
    const hasItems = uploadItems.length > 0;
    if (uploadBtn) uploadBtn.disabled = !hasItems || isUploading;
    if (clearBtn) clearBtn.disabled = !hasItems || isUploading;
    if (pickBtn) pickBtn.disabled = isUploading;
    if (fileInput) fileInput.disabled = isUploading;
};

const renderUploads = () => {
    if (!uploadList) return;
    uploadList.innerHTML = '';
    if (uploadEmpty) uploadEmpty.hidden = uploadItems.length > 0;
    uploadItems.forEach((item) => {
        const wrapper = document.createElement('div');
        wrapper.className = `upload-item${item.error ? ' is-error' : ''}`;
        wrapper.dataset.id = item.id;

        const header = document.createElement('div');
        header.className = 'upload-item-header';

        const name = document.createElement('div');
        name.className = 'upload-name';
        name.textContent = item.file.name;

        const meta = document.createElement('div');
        meta.className = 'upload-meta';
        meta.textContent = `${formatBytes(item.file.size)} · ${item.status}`;

        header.appendChild(name);
        header.appendChild(meta);

        const progress = document.createElement('div');
        progress.className = 'upload-progress';
        const bar = document.createElement('div');
        bar.className = 'upload-progress-bar';
        bar.style.width = `${item.progress}%`;
        progress.appendChild(bar);

        wrapper.appendChild(header);
        wrapper.appendChild(progress);

        if (item.link) {
            const link = document.createElement('a');
            link.className = 'upload-link';
            link.href = item.link;
            link.target = '_blank';
            link.rel = 'noreferrer';
            link.textContent = item.link;
            wrapper.appendChild(link);
        }

        uploadList.appendChild(wrapper);
    });
    updateControls();
};

const updateItem = (id, updates) => {
    const item = uploadItems.find((entry) => entry.id === id);
    if (!item) return;
    Object.assign(item, updates);
    const itemEl = uploadList?.querySelector(`.upload-item[data-id="${id}"]`);
    if (itemEl) {
        itemEl.classList.toggle('is-error', Boolean(item.error));
        const meta = itemEl.querySelector('.upload-meta');
        if (meta) meta.textContent = `${formatBytes(item.file.size)} · ${item.status}`;
        const bar = itemEl.querySelector('.upload-progress-bar');
        if (bar) bar.style.width = `${item.progress}%`;
        const existingLink = itemEl.querySelector('.upload-link');
        if (item.link && !existingLink) {
            const link = document.createElement('a');
            link.className = 'upload-link';
            link.href = item.link;
            link.target = '_blank';
            link.rel = 'noreferrer';
            link.textContent = item.link;
            itemEl.appendChild(link);
        }
    }
};

const addFiles = (fileList) => {
    if (isUploading) return;
    const files = Array.from(fileList || []);
    if (!files.length) return;
    files.forEach((file) => {
        uploadItems.push({
            id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
            file,
            status: file.size > maxUploadBytes ? 'File exceeds upload limit' : 'Ready',
            error: file.size > maxUploadBytes,
            tooLarge: file.size > maxUploadBytes,
            progress: 0,
            link: ''
        });
    });
    setStatus(`${files.length} file${files.length === 1 ? '' : 's'} added.`);
    renderUploads();
};

const extractErrorMessage = (xhr) => {
    const raw = (xhr.responseText || '').trim();
    if (!raw) return xhr.statusText || `Error ${xhr.status}`;

    if (raw.includes('<')) {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = raw;
        const text = (wrapper.textContent || '').replace(/\s+/g, ' ').trim();
        const messageMatch = text.match(/Message:\s*([^.]*)/i);
        if (messageMatch?.[1]) return messageMatch[1].trim();
        return text.split('Error code')[0]?.trim() || `Error ${xhr.status}`;
    }

    return raw.split('\n')[0];
};

const uploadSingle = (item, attempt = 0) => new Promise((resolve) => {
    const formData = new FormData();
    formData.append('file', item.file, item.file.name);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/upload');
    xhr.timeout = 15 * 60 * 1000;
    const startedAt = Date.now();
    let lastLoaded = 0;
    let lastTick = startedAt;

    xhr.upload.addEventListener('progress', (event) => {
        if (!event.lengthComputable) return;
        const now = Date.now();
        const deltaBytes = event.loaded - lastLoaded;
        const deltaTime = Math.max(now - lastTick, 1);
        const speed = (deltaBytes / deltaTime) * 1000;
        lastLoaded = event.loaded;
        lastTick = now;
        const percent = Math.round((event.loaded / event.total) * 100);
        updateItem(item.id, { progress: percent, status: `Uploading · ${formatBytes(speed)}/s` });
    });

    xhr.addEventListener('load', () => {
        if (xhr.status === 429 && attempt < 3) {
            const seconds = Number(xhr.getResponseHeader('Retry-After'));
            const delay = Number.isFinite(seconds) && seconds > 0 ? Math.min(seconds, 300) : 2;
            updateItem(item.id, { status: `Waiting ${delay}s for upload cooldown`, progress: 0 });
            setTimeout(() => resolve(uploadSingle(item, attempt + 1)), delay * 1000);
            return;
        }
        if (xhr.status === 200) {
            const lines = xhr.responseText.trim().split('\n');
            const link = lines[0] || '';
            updateItem(item.id, { progress: 100, status: 'Uploaded', link, error: false });
        } else {
            const message = extractErrorMessage(xhr);
            updateItem(item.id, { status: message, progress: 0, error: true });
            setStatus(message, true);
        }
        resolve();
    });

    const fail = () => {
        updateItem(item.id, { status: 'Upload failed', progress: 0, error: true });
        setStatus('Upload failed. Please try again.', true);
        resolve();
    };
    xhr.addEventListener('error', fail);
    xhr.addEventListener('timeout', fail);
    xhr.addEventListener('abort', fail);

    updateItem(item.id, { status: 'Starting', progress: 0 });
    xhr.send(formData);
});

const uploadQueue = async () => {
    if (isUploading || uploadItems.length === 0) return;
    isUploading = true;
    setStatus('Uploading files...');
    updateControls();

    for (const item of uploadItems) {
        if (item.status === 'Uploaded' || item.tooLarge) continue;
        await uploadSingle(item);
    }

    isUploading = false;
    const failed = uploadItems.filter((item) => item.error).length;
    setStatus(failed ? `${failed} file${failed === 1 ? '' : 's'} failed. Retry uploads or remove oversized files.` : 'Uploads complete.', failed);
    updateControls();
};

if (pickBtn && fileInput) {
    pickBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (event) => addFiles(event.target.files));
}

if (dropZone) {
    dropZone.addEventListener('click', (event) => {
        if (!fileInput) return;
        const target = event.target;
        if (target instanceof Element && target.closest('button, a')) return;
        fileInput.click();
    });

    ['dragenter', 'dragover'].forEach((eventName) => {
        dropZone.addEventListener(eventName, (event) => {
            event.preventDefault();
            event.stopPropagation();
            dropZone.classList.add('is-dragover');
        });
    });

    ['dragleave', 'drop'].forEach((eventName) => {
        dropZone.addEventListener(eventName, (event) => {
            event.preventDefault();
            event.stopPropagation();
            dropZone.classList.remove('is-dragover');
        });
    });

    dropZone.addEventListener('drop', (event) => {
        const files = event.dataTransfer?.files;
        if (files) addFiles(files);
    });
}

if (uploadBtn) {
    uploadBtn.addEventListener('click', uploadQueue);
}

if (clearBtn) {
    clearBtn.addEventListener('click', () => {
        if (isUploading) return;
        uploadItems.length = 0;
        renderUploads();
        setStatus('Upload list cleared.');
    });
}

if (clearUploadsBtn) {
    clearUploadsBtn.addEventListener('click', async () => {
        clearUploadsBtn.disabled = true;
        if (clearUploadsStatus) {
            clearUploadsStatus.textContent = 'Clearing uploads...';
            clearUploadsStatus.classList.remove('is-error');
        }
        try {
            const response = await fetch('/clear', { method: 'POST' });
            const text = await response.text();
            if (!response.ok) {
                throw new Error(text || 'Failed to clear uploads.');
            }
            if (clearUploadsStatus) {
                clearUploadsStatus.textContent = text || 'Uploads cleared.';
                const tableBody = document.querySelector('.recent-table tbody');
                if (tableBody) {
                    tableBody.innerHTML = '<tr class="empty-row"><td colspan="4"><div class="empty-state"><strong>No uploads from your IP yet.</strong><span>Files you upload from this network will appear here.</span></div></td></tr>';
                }
            }
        } catch (error) {
            if (clearUploadsStatus) {
                clearUploadsStatus.textContent = error.message || 'Failed to clear uploads.';
                clearUploadsStatus.classList.add('is-error');
            }
        } finally {
            clearUploadsBtn.disabled = false;
        }
    });
}
