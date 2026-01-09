import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export const useApiErrorHandler = () => {
    const router = useRouter();

    const handleError = (error, customMessages = {}) => {
        // Handle permission errors
        if (error.status === 403) {
            const message = customMessages.permission ||
                'You do not have permission to perform this action. Please contact your administrator.';
            toast.error(message);
            return;
        }

        // Handle authentication errors
        if (error.status === 401) {
            const message = customMessages.auth ||
                'Your session has expired. Please log in again.';
            toast.error(message);
            router.push('/login');
            return;
        }

        // Handle validation errors
        if (error.status === 400) {
            const message = customMessages.validation ||
                error.message ||
                'Please check your input and try again.';
            toast.error(message);
            return;
        }

        // Handle not found errors
        if (error.status === 404) {
            const message = customMessages.notFound ||
                error.message ||
                'The requested resource was not found.';
            toast.error(message);
            return;
        }

        // Handle conflict errors
        if (error.status === 409) {
            const message = customMessages.conflict ||
                error.message ||
                'A conflict occurred. The resource may already exist.';
            toast.error(message);
            return;
        }

        // Handle network errors
        if (error.code === 'NETWORK_ERROR') {
            const message = customMessages.network ||
                'Network error. Please check your connection.';
            toast.error(message);
            return;
        }

        // Handle timeout errors
        if (error.code === 'TIMEOUT') {
            const message = customMessages.timeout ||
                'Request timeout. Please try again.';
            toast.error(message);
            return;
        }

        // Handle server errors
        if (error.status >= 500) {
            const message = customMessages.server ||
                'Server error. Please try again later.';
            toast.error(message);
            return;
        }

        // Default error message
        const message = customMessages.default ||
            error.message ||
            'An unexpected error occurred. Please try again.';
        toast.error(message);
    };

    return { handleError };
};
