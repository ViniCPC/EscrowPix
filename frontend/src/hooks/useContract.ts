import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Contract } from '../lib/contracts';

export function useContract(contractId: string | null | undefined) {
  return useQuery({
    queryKey: ['contracts', contractId],
    enabled: Boolean(contractId),
    refetchInterval: 3000,
    queryFn: async () => {
      const response = await api.get<Contract>(`/contracts/${contractId}`);
      return response.data;
    },
  });
}
