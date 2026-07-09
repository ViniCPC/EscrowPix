import axios from 'axios';

interface ApiErrorPayload {
  message?: string | string[];
}

export function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const message = error.response?.data?.message;

    if (Array.isArray(message)) {
      return message.join(', ');
    }

    return message ?? error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Algo deu errado';
}
