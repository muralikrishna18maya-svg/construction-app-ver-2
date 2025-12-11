/**
 * Authentication Logic (Simulated)
 */

const CREDENTIALS = {
    'Manager': 'admin123',
    'Site Engineer': 'site123',
    'Client': 'client123',
    'Labour': 'labour123'
};

function login(role, password) {
    if (CREDENTIALS[role] === password) {
        const session = {
            role: role,
            loggedInAt: new Date().toISOString()
        };
        sessionStorage.setItem('cp_session', JSON.stringify(session));
        return true;
    }
    return false;
}

function logout() {
    sessionStorage.removeItem('cp_session');
    window.location.href = 'index.html';
}

function checkAuth() {
    const sessionStr = sessionStorage.getItem('cp_session');

    // If we are on login page (now index.html), do nothing (handled by page script)
    // We check for 'index.html' explicitly, or if the path is just '/' or empty
    const path = window.location.pathname;
    const isLoginPage = path.endsWith('index.html') || path.endsWith('/') || path.endsWith('\\');

    if (isLoginPage) return;

    if (!sessionStr) {
        window.location.href = 'index.html';
        return null;
    }

    try {
        const session = JSON.parse(sessionStr);
        return session;
    } catch (e) {
        window.location.href = 'index.html';
        return null; // Invalid json
    }
}

function getCurrentRole() {
    const session = checkAuth();
    return session ? session.role : null;
}

// Auto-run check on load
// We need to check if we are on the login page (index.html) to avoid loop
const path = window.location.pathname;
const isLoginPage = path.endsWith('index.html') || path.endsWith('/') || path.endsWith('\\');

if (!isLoginPage) {
    checkAuth();
}
