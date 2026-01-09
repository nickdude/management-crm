'use client';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1';

// Custom API Error class
class APIError extends Error {
    constructor(message, status, code, data) {
        super(message);
        this.name = 'APIError';
        this.status = status;
        this.code = code;
        this.data = data;
    }
}

const getToken = () => {
    if (typeof window === 'undefined') return '';
    return sessionStorage.getItem('accessToken') || '';
};

const getTenantId = () => {
    if (typeof window === 'undefined') return process.env.NEXT_PUBLIC_TENANT_ID || 'default';
    return sessionStorage.getItem('tenantId') || process.env.NEXT_PUBLIC_TENANT_ID || 'default';
};

const makeRequest = async (path, { method = 'GET', body, headers = {} } = {}) => {
    const token = getToken();
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

        // Check if body is FormData
        const isFormData = body instanceof FormData;
        const requestHeaders = {
            'X-Tenant-ID': getTenantId(),
            ...(token && { Authorization: `Bearer ${token}` }),
            ...headers,
        };

        // Only set Content-Type if not FormData (FormData sets it automatically with boundary)
        if (!isFormData) {
            requestHeaders['Content-Type'] = 'application/json';
        }

        const response = await fetch(`${API_BASE}${path}`, {
            method,
            headers: requestHeaders,
            body: isFormData ? body : (body ? JSON.stringify(body) : undefined),
            credentials: 'include',
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            const message = data?.message || `Request failed with status ${response.status}`;
            const code = data?.code;

            // Create custom error with additional context
            const error = new APIError(message, response.status, code, data);
            // Don't log to console - let the UI components handle it
            throw error;
        }
        return data;
    } catch (error) {
        if (error.name === 'AbortError') {
            throw new APIError('Request timeout - server is not responding', 408, 'TIMEOUT');
        }

        // Network or other fetch errors
        if (error instanceof TypeError && error.message.includes('fetch')) {
            throw new APIError('Network error - please check your connection', 0, 'NETWORK_ERROR');
        }

        // Re-throw APIError as-is (don't log)
        if (error instanceof APIError) {
            throw error;
        }

        // Wrap unknown errors
        throw new APIError(error.message || 'An unexpected error occurred', 500, 'UNKNOWN_ERROR');
    }
};

const api = {
    get: (path) => makeRequest(path, { method: 'GET' }),
    post: (path, body, options = {}) => makeRequest(path, { method: 'POST', body, ...options }),
    put: (path, body, options = {}) => makeRequest(path, { method: 'PUT', body, ...options }),
    delete: (path) => makeRequest(path, { method: 'DELETE' }),
};

export default api;
