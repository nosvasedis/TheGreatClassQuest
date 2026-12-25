// The sign-in book's own small drawings for its fields and buttons: two tones of one ink (the
// strong shape and a paler light), so they take the colour of the words beside them. Pure.
const G = {
    mail: '<path opacity=".34" d="M3 6.5A2 2 0 0 1 5 4.5h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M3 6.8C3 5.5 4 4.5 5.2 4.5h13.6C20 4.5 21 5.5 21 6.8v.4l-7.7 5.5a2.2 2.2 0 0 1-2.6 0L3 7.2Z"/>',
    user: '<circle cx="12" cy="7.8" r="4.3"/><path opacity=".42" d="M3.8 20.5c0-4.4 3.6-7 8.2-7s8.2 2.6 8.2 7Z"/>',
    lock: '<path opacity=".42" d="M7 11V8a5 5 0 0 1 10 0v3h-2.6V8a2.4 2.4 0 0 0-4.8 0v3Z"/><path fill-rule="evenodd" d="M6.5 10.3h11a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-6.7a2 2 0 0 1 2-2Zm5.5 3a1.7 1.7 0 0 0-.8 3.2V18.3h1.6V16.5a1.7 1.7 0 0 0-.8-3.2Z"/>',
    key: '<path fill-rule="evenodd" d="M8 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Zm-.8 3.3a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4Z"/><path opacity=".45" d="M13.2 10.7H22v2.7h-1.6v2.9h-2.5v-2.9h-4.7Z"/>',
    eye: '<path opacity=".3" d="M1.8 12C4.5 7.5 8 5.2 12 5.2S19.5 7.5 22.2 12C19.5 16.5 16 18.8 12 18.8S4.5 16.5 1.8 12Z"/><path fill-rule="evenodd" d="M12 7.9a4.1 4.1 0 1 0 0 8.2 4.1 4.1 0 0 0 0-8.2Zm1.5 1.7a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6Z"/>',
    eyeOff: '<path opacity=".3" d="M1.8 12C4.5 7.5 8 5.2 12 5.2S19.5 7.5 22.2 12C19.5 16.5 16 18.8 12 18.8S4.5 16.5 1.8 12Z"/><circle cx="12" cy="12" r="4.1" opacity=".55"/><path d="M4.3 2.9 21.1 19.7 19.7 21.1 2.9 4.3Z"/>',
    caps: '<path d="M12 3 20.5 12H16v4.3H8V12H3.5Z"/><rect opacity=".45" x="8" y="18" width="8" height="3" rx="1"/>',
    globe: '<circle opacity=".32" cx="12" cy="12" r="9.5"/><path d="M9.3 3.2c2 .6 1.6 2.5.2 3.3S8.7 9 7 9.3 5 11.8 3 11.3C3.2 7.2 5.8 4 9.3 3.2ZM13 10.5c2.3-1.3 5.5-.2 6 1.7s-1.7 2.3-2.2 4-2 3.5-3.3 2.8.2-2.9-.8-4.3-1.9-2.9.3-4.2ZM5.5 14c1.7-.3 3 1 2.8 2.4S9 18.8 8.3 20A9.5 9.5 0 0 1 4 15.5Z"/>',
    school: '<path opacity=".4" d="M4 11h16v9.5H4Z"/><path d="M12 2.5 22 9.5 20.8 11.3 12 5.2 3.2 11.3 2 9.5ZM10 15a2 2 0 0 1 4 0v5.5h-4Z"/><circle cx="12" cy="9.6" r="1.7"/>',
    quill: '<path d="M21.6 2.3C14 2.7 8.2 6.4 6.6 12.4L6.2 15.4C9.9 10.4 14.8 6.2 21.6 2.3Z"/><path opacity=".6" d="M21.6 2.3C21 8.1 18.3 11.9 14.9 13.7L15.3 14.9C12.9 16.4 10.3 16.9 7.6 16.4 11.3 11.3 15.8 6.8 21.6 2.3Z"/><path d="M8.3 13.4 3.4 19.9 2.3 22.2 4.6 20.8 9.4 14.2Z"/>',
    badge: '<path opacity=".36" d="M4 5.5h16v15H4Z"/><path d="M9 2.5h6v5H9ZM12 10a2.2 2.2 0 1 1 0 4.4A2.2 2.2 0 0 1 12 10ZM7.8 18.5c0-2.2 1.9-3.3 4.2-3.3s4.2 1.1 4.2 3.3Z"/>',
    oops: '<circle opacity=".26" cx="12" cy="12" r="10"/><circle cx="8.6" cy="10" r="1.5"/><circle cx="15.4" cy="10" r="1.5"/><path d="M7.6 17.3c1-2.3 2.5-3.4 4.4-3.4s3.4 1.1 4.4 3.4l-1.5.6c-.7-1.6-1.6-2.3-2.9-2.3s-2.2.7-2.9 2.3Z"/>',
    note: '<circle opacity=".26" cx="12" cy="12" r="10"/><circle cx="12" cy="7.3" r="1.6"/><path d="M10.6 10.5h2.8v7h-2.8Z"/>'
};

export const authIcon = (name, cls = '') => `<svg class="auth-ico${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">${G[name] || ''}</svg>`;

/** A small gilt star that turns while the school answers. */
export const authSpinner = () => '<svg class="auth-spin" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 1.5 14.7 9.3 22.5 12 14.7 14.7 12 22.5 9.3 14.7 1.5 12 9.3 9.3Z"/><circle cx="12" cy="12" r="2.2" fill="#fff" opacity=".7"/></svg>';
