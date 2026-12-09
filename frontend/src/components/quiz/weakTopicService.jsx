
import { apiFetch } from "../../utils/api";

//Persistent weak topic  retrieval
export async function getWeakTopics(userId) {
  const response = await apiFetch(
    `/weak-topic/api/user/${userId}`
  );

  if (!response.ok) {
    throw new Error(
      `Failed to retrieve weak topics (${response.status}).`
    );
  }

  return response.json();
}
