import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Contract } from '../lib/contracts';

export function useMockDepositContract(contractId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await api.post<Contract>(
        `/contracts/${contractId}/mock-deposit`,
      );
      return response.data;
    },
    onSuccess: (contract) => {
      queryClient.setQueryData(['contracts', contract.id], contract);
      void queryClient.invalidateQueries({ queryKey: ['contracts'] });
      void queryClient.invalidateQueries({ queryKey: ['contracts', contract.id] });
    },
  });
}
