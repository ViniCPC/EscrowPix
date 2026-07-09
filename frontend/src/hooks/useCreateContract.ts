import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Contract, CreateContractInput } from '../lib/contracts';

export function useCreateContract() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateContractInput) => {
      const response = await api.post<Contract>('/contracts', input);
      return response.data;
    },
    onSuccess: (contract) => {
      queryClient.setQueryData(['contracts', contract.id], contract);
      void queryClient.invalidateQueries({ queryKey: ['contracts'] });
    },
  });
}
