// Imports removed. Using global functions from db.js

let currentProjectId = null;
let currentRole = null;
let currentProject = null;
let currentPhotos = [];

document.addEventListener('DOMContentLoaded', () => {
    // 1. Get Project ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    currentProjectId = urlParams.get('id');

    if (!currentProjectId) {
        alert("No project specified.");
        window.location.href = 'dashboard.html';
        return;
    }

    // Role Simulator
    currentRole = getCurrentRole(); // From js/auth.js

    // Update UI for Role
    const roleBadge = document.getElementById('currentRoleDisplay');
    if (roleBadge && currentRole) roleBadge.textContent = currentRole;
    updateUIForRole();

    // 2. Load Project
    loadProject();

    // 3. Listeners
    document.getElementById('uploadForm').addEventListener('submit', handleUpload);
});

async function loadProject() {
    try {
        currentProject = await getProject(currentProjectId);

        if (!currentProject) {
            alert("Project not found.");
            window.location.href = 'dashboard.html';
            return;
        }

        document.getElementById('projectTitle').textContent = `${currentProject.name} - Photos`;

        await loadGallery();

    } catch (error) {
        console.error("Load Error:", error);
    }
}

async function loadGallery() {
    try {
        currentPhotos = await getPhotos(currentProjectId);
        renderGallery();
    } catch (error) {
        console.error("Error loading photos:", error);
    }
}

function updateUIForRole() {
    const uploadCards = document.querySelectorAll('.upload-card');

    // Simple simulator logic
    // We can assume role is set in auth.js using sessionStorage

    // Upload Permission: Manager & Site Engineer
    if (currentRole === 'Manager' || currentRole === 'Site Engineer') {
        uploadCards.forEach(el => el.style.display = 'block');
    } else {
        uploadCards.forEach(el => el.style.display = 'none');
    }
}

function handleUpload(e) {
    e.preventDefault();

    const fileInput = document.getElementById('photoInput');
    const description = document.getElementById('photoDesc').value;
    const file = fileInput.files[0];

    if (!file) {
        alert("Please select a photo.");
        return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB Limit (Input)
        alert("File size must be less than 5MB.");
        return;
    }

    const btn = e.target.querySelector('button');
    btn.disabled = true;
    btn.textContent = "Compressing & Uploading...";

    // Use Image Compression with Error Detail
    compressImage(file, 800, 0.7).then(async (base64String) => {
        const visibility = {
            Manager: true, // Always
            Client: document.getElementById('visClient').checked,
            Engineer: document.getElementById('visEngineer').checked,
            Labour: document.getElementById('visLabour').checked
        };

        const photoData = {
            description: description,
            image: base64String, // Note: In a real prod app, store Base64 in Storage and URL in Firestore. For now, Base64 in Firestore is okay for small inputs.
            uploadedBy: currentRole,
            visibility: visibility,
            timestamp: new Date().toISOString()
        };

        try {
            await addPhoto(currentProjectId, photoData);
            e.target.reset();
            alert("Photo uploaded successfully!");
            await loadGallery();
        } catch (err) {
            console.error("Save Error:", err);
            if (err.name === 'QuotaExceededError') {
                alert("Storage full! Please delete some old photos or projects.");
            } else {
                alert("Failed to save to storage: " + err.message);
            }
        } finally {
            btn.disabled = false;
            btn.innerHTML = '<i data-feather="upload-cloud"></i> Upload Photo';
            feather.replace();
        }
    }).catch(err => {
        console.error("Compression Error:", err);
        alert("Error processing image: " + (err.message || err));
        btn.disabled = false;
        btn.innerHTML = '<i data-feather="upload-cloud"></i> Upload Photo';
        feather.replace();
    });
}

function compressImage(file, maxWidth, quality) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const objectUrl = URL.createObjectURL(file);

        img.onload = () => {
            URL.revokeObjectURL(objectUrl); // Clean up memory
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;

            if (width > maxWidth) {
                height *= maxWidth / width;
                width = maxWidth;
            }

            canvas.width = width;
            canvas.height = height;

            try {
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                // Convert to Base64 (JPEG)
                const dataUrl = canvas.toDataURL('image/jpeg', quality);
                resolve(dataUrl);
            } catch (canvasErr) {
                reject(canvasErr);
            }
        };

        img.onerror = (err) => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error("Failed to load image. The file might be corrupt or an unsupported format."));
        };

        img.src = objectUrl;
    });
}

function renderGallery() {
    const grid = document.getElementById('photoGrid');

    if (currentPhotos.length === 0) {
        grid.innerHTML = '<div class="empty-state"><p>No photos uploaded yet.</p></div>';
        return;
    }

    grid.innerHTML = '';

    currentPhotos.forEach(photo => {
        // Permission Logic
        if (!canView(photo)) return;

        const card = document.createElement('div');
        card.className = 'photo-card';

        const pId = photo.firestoreId || photo.id;

        // Delete Button (Manager only)
        let deleteBtn = '';
        if (currentRole === 'Manager') {
            deleteBtn = `
                <button class="btn-delete-photo" onclick="deletePhoto('${pId}')">
                    <i data-feather="trash-2" width="14"></i>
                </button>
            `;
        }

        // Tags
        let tags = '';
        if (photo.visibility.Client) tags += '<span class="vis-tag">Client</span>';
        if (photo.visibility.Engineer) tags += '<span class="vis-tag">Site Engineer</span>';
        if (photo.visibility.Labour) tags += '<span class="vis-tag">Labour</span>';
        if (tags === '') tags = '<span class="vis-tag">Manager Only</span>';

        card.innerHTML = `
            <img src="${photo.image}" class="photo-img" alt="Site Photo" loading="lazy">
            ${deleteBtn}
            <div class="photo-info">
                <div class="photo-desc">${photo.description || 'No description'}</div>
                <div style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 6px;">
                    ${new Date(photo.timestamp).toLocaleDateString()}
                </div>
                <div class="photo-meta">
                    ${tags}
                </div>
            </div>
        `;
        grid.appendChild(card);
    });

    feather.replace();
}

function canView(photo) {
    if (currentRole === 'Manager') return true;
    if (currentRole === 'Site Engineer') return photo.visibility.Engineer;
    if (currentRole === 'Client') return photo.visibility.Client;
    if (currentRole === 'Labour') return photo.visibility.Labour;
    return false;
}

async function deletePhoto(photoId) {
    if (!confirm("Delete this photo?")) return;

    try {
        await dbDeletePhoto(currentProjectId, photoId);
        await loadGallery();
    } catch (err) {
        console.error("Delete Error:", err);
        alert("Failed to delete photo.");
    }
}

// Global scope
window.deletePhoto = deletePhoto;
