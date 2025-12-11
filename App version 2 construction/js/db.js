/**
 * Firestore Data Operations (Compat Mode)
 * Defines global functions for accessing data.
 */

// Constants
const PROJECTS_COL = 'projects';

// --- Projects ---

window.getProjects = async function () {
    try {
        const snapshot = await db.collection(PROJECTS_COL).orderBy('createdAt', 'desc').get();
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Error getting projects:", error);
        throw error;
    }
}

window.createProject = async function (projectData) {
    try {
        const docRef = await db.collection(PROJECTS_COL).add(projectData);
        return docRef.id;
    } catch (error) {
        console.error("Error creating project:", error);
        throw error;
    }
}

window.getProject = async function (projectId) {
    try {
        const doc = await db.collection(PROJECTS_COL).doc(projectId).get();
        if (doc.exists) {
            return { id: doc.id, ...doc.data() };
        } else {
            return null;
        }
    } catch (error) {
        console.error("Error getting project:", error);
        throw error;
    }
}

window.dbDeleteProject = async function (projectId) {
    try {
        await db.collection(PROJECTS_COL).doc(projectId).delete();
    } catch (error) {
        console.error("Error deleting project:", error);
        throw error;
    }
}

// --- Transactions ---

window.addTransaction = async function (projectId, txnData) {
    try {
        await db.collection(PROJECTS_COL).doc(projectId).collection('transactions').add(txnData);
    } catch (error) {
        console.error("Error adding transaction:", error);
        throw error;
    }
}

window.getTransactions = async function (projectId) {
    try {
        const snapshot = await db.collection(PROJECTS_COL).doc(projectId).collection('transactions').orderBy('timestamp', 'asc').get();
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Error getting transactions:", error);
        throw error;
    }
}

// --- Teams ---

window.addWorker = async function (projectId, workerData) {
    try {
        const docRef = await db.collection(PROJECTS_COL).doc(projectId).collection('team').add(workerData);
        return docRef.id;
    } catch (error) {
        console.error("Error adding worker:", error);
        throw error;
    }
}

window.getTeam = async function (projectId) {
    try {
        const snapshot = await db.collection(PROJECTS_COL).doc(projectId).collection('team').get();
        return snapshot.docs.map(doc => ({
            firestoreId: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error("Error getting team:", error);
        throw error;
    }
}

window.deleteWorker = async function (projectId, workerId) {
    try {
        await db.collection(PROJECTS_COL).doc(projectId).collection('team').doc(workerId).delete();
    } catch (error) {
        console.error("Error deleting worker:", error);
        throw error;
    }
}

window.updateClientDetails = async function (projectId, clientData) {
    try {
        await db.collection(PROJECTS_COL).doc(projectId).update({ client: clientData });
    } catch (error) {
        console.error("Error updating client:", error);
        throw error;
    }
}

// --- Photos ---

window.addPhoto = async function (projectId, photoData) {
    try {
        await db.collection(PROJECTS_COL).doc(projectId).collection('photos').add(photoData);
    } catch (error) {
        console.error("Error adding photo:", error);
        throw error;
    }
}

window.getPhotos = async function (projectId) {
    try {
        const snapshot = await db.collection(PROJECTS_COL).doc(projectId).collection('photos').orderBy('timestamp', 'desc').get();
        return snapshot.docs.map(doc => ({ firestoreId: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Error getting photos:", error);
        throw error;
    }
}

window.dbDeletePhoto = async function (projectId, photoId) {
    try {
        await db.collection(PROJECTS_COL).doc(projectId).collection('photos').doc(photoId).delete();
    } catch (error) {
        console.error("Error deleting photo:", error);
        throw error;
    }
}
