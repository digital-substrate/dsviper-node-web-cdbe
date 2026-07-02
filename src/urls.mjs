// Route URL builders — the Node twin of Flask's url_for(...). One function per route in bin/server.mjs.
export const urls = {
    abstractions: () => '/',
    keys: (abstractionRuntimeId) => `/keys/${abstractionRuntimeId}`,
    documents: (abstractionRuntimeId, conceptRuntimeId, instanceId) =>
        `/documents/${abstractionRuntimeId}/${conceptRuntimeId}/${instanceId}`,
    documentsNode: (abstractionRuntimeId, conceptRuntimeId, instanceId, nodeUuid) =>
        `/documents_node/${abstractionRuntimeId}/${conceptRuntimeId}/${instanceId}/${nodeUuid}`,
    update: () => '/update',
};
