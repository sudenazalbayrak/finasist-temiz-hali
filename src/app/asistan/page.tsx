import { requireUser } from '@/server/auth';
import { getChatHistory } from '@/server/assistant-actions';
import { AssistantChat } from '@/components/assistant-chat';

export default async function AssistantPage() {
  await requireUser();
  const messages = await getChatHistory();
  return (
    <main id="icerik" className="assistant-page">
      <AssistantChat initialMessages={messages} />
    </main>
  );
}
