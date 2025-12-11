// Imports removed. Using global functions from db.js

let currentProjectId = null;
let currentProject = null;
let currentTeam = [];

document.addEventListener('DOMContentLoaded', () => {
    // 1. Get Project ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    currentProjectId = urlParams.get('id');

    if (!currentProjectId) {
        alert("No project specified.");
        window.location.href = 'dashboard.html';
        return;
    }

    // 2. Load Data
    loadPageData();

    // 3. Attach Listeners
    document.getElementById('clientForm').addEventListener('submit', handleSaveClient);
    document.getElementById('addWorkerForm').addEventListener('submit', handleAddWorker);
});

async function loadPageData() {
    try {
        currentProject = await getProject(currentProjectId);
        if (!currentProject) {
            alert("Project not found.");
            window.location.href = 'dashboard.html';
            return;
        }

        // Set Title
        document.getElementById('projectTitle').textContent = `${currentProject.name} - Teams`;

        // Populate Client Form if exists
        if (currentProject.client) {
            toggleClientDisplay(true, currentProject.client);
        } else {
            toggleClientDisplay(false);
        }

        // Load Team
        await loadTeamList();

    } catch (error) {
        console.error("Load Error:", error);
    }
}

// UI Helpers for Client
function toggleClientDisplay(hasData, clientData = {}) {
    if (hasData) {
        document.getElementById('clientDisplay').innerHTML = `
            <div><strong>${clientData.name}</strong></div>
            <div style="color:var(--text-muted); font-size:0.9rem;">${clientData.phone || '-'}</div>
            <div style="color:var(--text-muted); font-size:0.9rem;">${clientData.email || '-'}</div>
            <div style="color:var(--text-muted); font-size:0.9rem;">${clientData.address || '-'}</div>
        `;
        // Pre-fill form
        document.getElementById('clientName').value = clientData.name || '';
        document.getElementById('clientPhone').value = clientData.phone || '';
        document.getElementById('clientEmail').value = clientData.email || '';
        // document.getElementById('clientAddress').value = clientData.address || ''; // Field removed from form in previous version? Or check HTML.
    } else {
        document.getElementById('clientDisplay').innerHTML = '<p style="color: var(--text-muted); font-style: italic;">No details added yet.</p>';
    }
}

// Global scope for onclick
window.toggleClientEdit = function () {
    const form = document.getElementById('clientForm');
    const display = document.getElementById('clientDisplay');

    if (form.style.display === 'none') {
        form.style.display = 'block';
        display.style.display = 'none';
        // Populate inputs if currentProject has data
        if (currentProject && currentProject.client) {
            const c = currentProject.client;
            document.querySelector('[name="clientName"]').value = c.name || '';
            document.querySelector('[name="clientPhone"]').value = c.phone || '';
            document.querySelector('[name="clientInfo"]').value = c.email || '';
        }
    } else {
        form.style.display = 'none';
        display.style.display = 'block';
    }
}

async function handleSaveClient(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    btn.textContent = 'Saving...';
    btn.disabled = true;

    // Based on actual HTML form fields
    const clientData = {
        name: document.querySelector('[name="clientName"]').value,
        phone: document.querySelector('[name="clientPhone"]').value,
        email: document.querySelector('[name="clientInfo"]').value,
        // address: document.getElementById('clientAddress').value // Not present in HTML screenshot, mapping email/info
    };

    try {
        await updateClientDetails(currentProjectId, clientData);
        // Update local state
        currentProject.client = clientData;
        toggleClientDisplay(true, clientData);

        // Hide form
        window.toggleClientEdit();
        alert("Client details saved!");
    } catch (err) {
        console.error("Save Client Error:", err);
        alert("Failed to save client details.");
    } finally {
        btn.textContent = 'Save Details';
        btn.disabled = false;
    }
}

async function handleAddWorker(e) {
    e.preventDefault();
    const formData = new FormData(e.target);

    // Custom Fields
    const customFields = [];
    // Note: FormData getAll usage requires name="custom_label[]"
    // Check if dynamic fields work
    // In db.js addWorker just saves the object.

    // Manual custom field extraction if needed, but logic seems fine if inputs exist
    // Let's rely on standard logic
    const labels = formData.getAll('custom_label[]');
    const values = formData.getAll('custom_value[]');

    for (let i = 0; i < labels.length; i++) {
        if (labels[i]) customFields.push({ label: labels[i], value: values[i] });
    }

    const worker = {
        name: formData.get('name'),
        role: formData.get('role'),
        phone: formData.get('workerPhone') || '', // Field might not exist in form based on view_file output previously
        customFields: customFields,
        joinedAt: new Date().toISOString()
    };

    try {
        await addWorker(currentProjectId, worker);
        e.target.reset();
        document.getElementById('workerCustomFields').innerHTML = '';
        await loadTeamList();
        alert("Worker added!");
    } catch (err) {
        console.error("Add Worker Error:", err);
        alert("Failed to add worker.");
    }
}

async function loadTeamList() {
    const listContainer = document.getElementById('teamList');
    listContainer.innerHTML = '<p>Loading team...</p>';

    try {
        currentTeam = await getTeam(currentProjectId);

        if (currentTeam.length === 0) {
            listContainer.innerHTML = '<div class="empty-state"><p>No team members added yet.</p></div>';
            return;
        }

        listContainer.innerHTML = '';

        currentTeam.forEach(member => {
            const card = document.createElement('div');
            card.className = 'worker-card';

            let customHtml = '';
            if (member.customFields && member.customFields.length > 0) {
                customHtml = '<div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--border-glass);">';
                member.customFields.forEach(f => {
                    customHtml += `
                        <div style="font-size: 0.8rem; display: flex; justify-content: space-between; margin-bottom: 2px;">
                            <span style="color: var(--text-muted);">${f.label}:</span>
                            <span>${f.value}</span>
                        </div>
                    `;
                });
                customHtml += '</div>';
            }

            // ID from Firestore or local? db.js maps doc.id to firestoreId
            const wId = member.firestoreId || member.id;

            card.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                    <div>
                        <div style="font-weight: 600; font-size: 1.05rem;">${member.name}</div>
                        <div class="role-badge">${member.role}</div>
                        <div style="font-size: 0.85rem; color: var(--text-muted);">
                            <i data-feather="phone" width="12" height="12"></i> ${member.phone || 'N/A'}
                        </div>
                    </div>
                    <div>
                        <button onclick="removeWorker('${wId}')" class="btn-delete" style="padding: 6px;">
                            <i data-feather="trash-2" width="14"></i>
                        </button>
                    </div>
                </div>
                ${customHtml}
            `;
            listContainer.appendChild(card);
        });
        if (window.feather) feather.replace();

    } catch (err) {
        console.error("Load Team Error:", err);
        listContainer.innerHTML = '<p style="color:red">Error loading team.</p>';
    }
}

async function removeWorker(workerId) {
    if (!confirm("Remove this team member?")) return;

    try {
        await deleteWorker(currentProjectId, workerId);
        await loadTeamList();
    } catch (err) {
        console.error("Delete Worker Error:", err);
        alert("Failed to remove worker.");
    }
}

window.removeWorker = removeWorker;

window.addWorkerField = function () {
    const container = document.getElementById('workerCustomFields');
    const div = document.createElement('div');
    div.className = 'custom-field-row';
    div.innerHTML = `
        <input type="text" name="custom_label[]" placeholder="Label (e.g. ID No)" required style="flex: 1;">
        <input type="text" name="custom_value[]" placeholder="Value" required style="flex: 1;">
        <button type="button" class="btn-icon" onclick="this.parentElement.remove()" title="Remove">
            <i data-feather="x"></i>
        </button>
    `;
    container.appendChild(div);
    if (window.feather) feather.replace();
}
