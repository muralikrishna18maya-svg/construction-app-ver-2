/**
 * Construction App Logic
 * Handles project setup and state management.
 */

// Imports removed. Using global functions from db.js

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('projectSetupForm');
    if (form) {
        form.addEventListener('submit', handleProjectCreation);

        // Real-time currency to words
        const valueInput = document.getElementById('projectValue');
        const wordsDisplay = document.getElementById('valueInWords');

        if (valueInput && wordsDisplay) {
            valueInput.addEventListener('input', (e) => {
                const val = Math.round(parseFloat(e.target.value));
                if (val > 0) {
                    wordsDisplay.textContent = convertToIndianCurrency(val);
                } else {
                    wordsDisplay.textContent = '';
                }
            });
        }
    }

    // Dashboard Load
    const grid = document.getElementById('projectGrid');
    if (grid) {
        // Auth Display
        if (typeof getCurrentRole === 'function') {
            const role = getCurrentRole();
            const userDisplay = document.getElementById('userDisplay');
            if (userDisplay) userDisplay.textContent = `Logged in as: ${role}`;
        }

        renderDashboard(grid);
    }
});

async function handleProjectCreation(event) {
    event.preventDefault();

    // 1. Gather Data
    const formData = new FormData(event.target);
    const projectData = {
        name: formData.get('projectName'),
        location: formData.get('siteLocation'),
        floors: formData.get('floorCount'),
        value: parseFloat(formData.get('projectValue')),
        area: parseFloat(formData.get('projectArea')),
        createdAt: new Date().toISOString()
    };

    // 2. Validate
    if (!projectData.name || !projectData.location || isNaN(projectData.value) || isNaN(projectData.area)) {
        alert("Please fill in all fields correctly.");
        return;
    }

    if (projectData.value < 0 || projectData.area < 0) {
        alert("Project Value and Area cannot be negative.");
        return;
    }

    // 3. Save Data
    try {
        await createProject(projectData);
        console.log("Project Created:", projectData);
        window.location.href = 'dashboard.html';
    } catch (error) {
        console.error("Error creating project:", error);
        alert("Failed to create project. Check console for details.");
    }
}

async function deleteProject(projectId) {
    if (!confirm("Are you sure you want to delete this project? This cannot be undone.")) {
        return;
    }

    try {
        await window.dbDeleteProject(projectId);
        // Re-render
        const grid = document.getElementById('projectGrid');
        if (grid) {
            renderDashboard(grid);
        }
    } catch (error) {
        console.error("Error deleting project:", error);
        alert("Failed to delete project.");
    }
}

// Global scope for onclick button
window.deleteProject = deleteProject;

async function renderDashboard(gridElement) {
    gridElement.innerHTML = '<p style="color:var(--text-muted);">Loading projects...</p>';

    try {
        const projects = await getProjects();

        if (projects.length === 0) {
            gridElement.innerHTML = '<div class="empty-state"><p>No projects found. Create one to get started!</p></div>';
            return;
        }

        gridElement.innerHTML = ''; // Clear loading/empty state

        projects.forEach(project => {
            // Formats
            const formattedValue = new Intl.NumberFormat('en-IN', {
                style: 'currency',
                currency: 'INR',
                maximumFractionDigits: 0
            }).format(project.value);

            const grounds = (project.area / 2400).toFixed(2);
            const cents = (project.area / 435.6).toFixed(2);

            // Use firestore ID for deletion and links
            const pId = project.id;

            const card = document.createElement('div');
            card.className = 'project-card';
            card.innerHTML = `
                <div class="card-header">
                    <div class="project-name">${project.name}</div>
                    <div style="display: flex; gap: 8px; align-items: center;">
                        <div style="font-size: 0.85rem; color: var(--accent); font-weight: 500;">
                            ${project.floors || 'G'}
                        </div>
                        <button onclick="deleteProject('${pId}')" class="btn-delete" title="Delete Project">
                            <i data-feather="trash-2" width="16" height="16"></i>
                        </button>
                    </div>
                </div>
                
                <div class="project-meta">
                    <i data-feather="map-pin" width="14" height="14"></i>
                    ${project.location}
                </div>
                
                <div class="project-meta">
                    <i data-feather="layout" width="14" height="14"></i>
                    ${project.area} sq ft (${cents}c / ${grounds}g)
                </div>

                <div class="project-value-badge">
                    ${formattedValue}
                </div>
                <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 4px;">
                    ${convertToIndianCurrency(project.value)}
                </div>
                
                <div style="display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap;">
                    <a href="finance.html?id=${pId}" class="btn-primary" style="font-size: 0.9rem; padding: 8px; flex: 1; min-width: 120px;">
                        <i data-feather="dollar-sign" width="16" height="16"></i> Finance
                    </a>
                    <a href="teams.html?id=${pId}" class="btn-outline" style="font-size: 0.9rem; padding: 8px; flex: 1; min-width: 100px; display: flex; align-items: center; justify-content: center; gap: 6px; text-decoration: none;">
                        <i data-feather="users" width="16" height="16"></i> Teams
                    </a>
                    <a href="photos.html?id=${pId}" class="btn-outline" style="font-size: 0.9rem; padding: 8px; flex: 1; min-width: 100px; display: flex; align-items: center; justify-content: center; gap: 6px; text-decoration: none;">
                        <i data-feather="camera" width="16" height="16"></i> Photos
                    </a>
                </div>
            `;
            gridElement.appendChild(card);
        });

        // Re-init icons for new elements
        if (window.feather) {
            feather.replace();
        }
    } catch (error) {
        console.error("Dashboard Load Error:", error);
        console.error("Dashboard Load Error:", error);
        gridElement.innerHTML = `<div class="empty-state" style="color: #ef4444;">
            <p><strong>Connection Error:</strong></p>
            <p>${error.message}</p>
            <p style="font-size:0.8rem; margin-top:8px;">If you are opening this file directly (file://), try using a local server (http://).</p>
        </div>`;
    }
}

// Indian Currency to Words Logic
function convertToIndianCurrency(num) {
    const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    if ((num = num.toString()).length > 9) return 'overflow';

    const n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
    if (!n) return;

    let str = '';
    str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
    str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
    str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
    str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
    str += (n[5] != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) : '';

    return str ? str + 'Rupees Only' : '';
}
