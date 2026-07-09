import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Contract } from '../lib/contracts';

export function useContracts() {
  return useQuery({
    queryKey: ['contracts'],
    queryFn: async () => {
      const response = await api.get<Contract[]>('/contracts');
      return response.data;
    },
  });
}
