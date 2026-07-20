import { BlobServiceClient } from '@azure/storage-blob';
import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";

const getContainerClient = async () => {
    const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
    if (!connectionString) {
        throw new Error("AZURE_STORAGE_CONNECTION_STRING environment variable is not defined");
    }

    const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
    const containerName = process.env.AZURE_STORAGE_CONTAINER_NAME || "uploads";
    const containerClient = blobServiceClient.getContainerClient(containerName);

    await containerClient.createIfNotExists({
        access: 'blob'
    });

    return containerClient;
};

/**
 * Uploads a local file to Azure Blob Storage container.
 * @param {string} localFilePath - Path to local file
 * @returns {Promise<{url: string, public_id: string}|null>}
 */
const uploadToAzureStorage = async (localFilePath) => {
    try {
        if (!localFilePath) return null;

        const containerClient = await getContainerClient();
        const fileExtension = path.extname(localFilePath);
        const baseName = path.basename(localFilePath, fileExtension);
        const blobName = `${Date.now()}-${uuidv4()}-${baseName}${fileExtension}`;

        const blockBlobClient = containerClient.getBlockBlobClient(blobName);

        // Upload file to Azure Blob Storage
        await blockBlobClient.uploadFile(localFilePath);

        console.log("File successfully uploaded to Azure Blob Storage at URL:", blockBlobClient.url);

        return {
            url: blockBlobClient.url,
            public_id: blobName // using blobName as public_id for easy deletion and tracking
        };
    } catch (error) {
        if (localFilePath && fs.existsSync(localFilePath)) {
            fs.unlinkSync(localFilePath);
        }
        console.error("Azure Storage Error:", error);
        return null;
    }
};

/**
 * Deletes a file/blob from Azure Blob Storage.
 * @param {string} public_id - Blob name to delete
 * @returns {Promise<any>}
 */
const deleteFromAzureStorage = async (public_id) => {
    try {
        if (!public_id) return null;

        const containerClient = await getContainerClient();
        const blockBlobClient = containerClient.getBlockBlobClient(public_id);

        const response = await blockBlobClient.deleteIfExists();
        console.log("File successfully deleted from Azure Blob Storage", response);

        return response;
    } catch (error) {
        console.error("Error deleting file from Azure Storage:", error.message);
        return null;
    }
};

/**
 * Batch delete resources from Azure Blob Storage.
 */
const deleteResourcesFromAzureStorage = async (resources, type) => {
    if (!resources || resources.length === 0) {
        console.log(`No ${type} resources to delete.`);
        return;
    }

    let count = 0;
    for (const res of resources) {
        let publicId;
        switch (type) {
            case 'images':
                publicId = res.imagefile?.public_id;
                break;
            case 'videos':
                publicId = res.videofile?.public_id;
                break;
            case 'docs':
                publicId = res.docfile?.public_id;
                break;
            default:
                publicId = res.public_id;
        }

        if (publicId) {
            await deleteFromAzureStorage(publicId);
            count++;
        }
    }
    console.log(`All ${count} ${type} resources deleted from Azure Storage.`);
};

// Also export aliases for backward compatibility if needed
export {
    uploadToAzureStorage,
    deleteFromAzureStorage,
    deleteResourcesFromAzureStorage,
    uploadToAzureStorage as uploadOnCloudinary,
    deleteFromAzureStorage as deleteFromCloudinary,
    deleteResourcesFromAzureStorage as deleteResourcesFromCloudinary
};
