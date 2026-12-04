import { createFileRoute } from "@tanstack/react-router";
import { clearTelegram, RegisterPage, readTelegram, registerSearch } from "../features/identity";

export const Route = createFileRoute("/register")({
  validateSearch: registerSearch,
  beforeLoad: ({ location, preload }) => {
    if (!preload && !readTelegram(location.state.telegramRegistration)) clearTelegram();
  },
  onLeave: clearTelegram,
  component: () => <RegisterPage {...Route.useSearch()} />,
});
