// In-memory only. A replacement field may share a draft only with the same signed-in
// parent, linked child and recipient. A pending send never owns newer text.
export function createMessageDrafts() {
    let owner = null;
    const entries = new Map();
    function clear() { owner = null; entries.clear(); }
    function select(user, student, kind, recipient) {
        const scope = user && student ? JSON.stringify([user, student]) : null;
        if (scope !== owner) { clear(); owner = scope; }
        if (!scope || !kind || !recipient) return null;
        const key = JSON.stringify([kind, recipient]);
        if (!entries.has(key)) entries.set(key, { key, text: '', revision: 0, pending: false });
        return entries.get(key);
    }
    function write(entry, text) {
        if (entry && entries.get(entry.key) === entry && entry.text !== text) {
            entry.text = text;
            entry.revision++;
        }
    }
    function begin(entry) {
        if (!entry || entries.get(entry.key) !== entry || entry.pending || !entry.text.trim()) return null;
        entry.pending = true;
        return { entry, revision: entry.revision, body: entry.text.trim() };
    }
    function finish(ticket, sent) {
        const { entry, revision } = ticket;
        if (entries.get(entry.key) !== entry) return false;
        entry.pending = false;
        if (!sent || entry.revision !== revision) return false;
        write(entry, '');
        return true;
    }
    return { select, write, begin, finish, clear };
}
