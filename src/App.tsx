import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BackendProvider } from "@/backend/backend-provider";
import { AuthProvider } from "@/hooks/useAuth";
import { LocalProjectProvider } from "@/hooks/useLocalProject";
import { HomePage } from "@/pages/HomePage";
import { RuntimeProvider } from "@/runtime/runtime-provider";

const queryClient = new QueryClient();

export default function App() {
  return (
    <RuntimeProvider>
      <LocalProjectProvider>
        <BackendProvider>
          <AuthProvider>
            <QueryClientProvider client={queryClient}>
              <HomePage />
            </QueryClientProvider>
          </AuthProvider>
        </BackendProvider>
      </LocalProjectProvider>
    </RuntimeProvider>
  );
}
