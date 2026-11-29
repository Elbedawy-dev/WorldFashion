import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (error?.code === 'NETWORK' && failureCount < 1) return true;
        return false;
      },
    },
    mutations: {
      retry: false,
    },
  },
});

export default queryClient;
