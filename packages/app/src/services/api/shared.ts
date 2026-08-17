/**
 * Helper to handle fetch responses and errors
 */
export async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    // You can expand this to parse specific NestJS error messages
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `HTTP error! status: ${response.status}`,
    );
  }
  return response.json();
}
