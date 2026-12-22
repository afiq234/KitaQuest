import { createBrowserRouter } from "react-router";
import { paths } from "@/presentation/routes";
import { AppLayout, RequireAdmin, RequireAuth } from "@/presentation/shared/layout";
import { MyAccountPage } from "@/presentation/features/account/MyAccountPage";
import { AdminPage } from "@/presentation/features/admin/AdminPage";
import { LoginPage } from "@/presentation/features/auth/LoginPage";
import { RegisterPage } from "@/presentation/features/auth/RegisterPage";
import { HomePage } from "@/presentation/features/home/HomePage";
import { NotFoundPage } from "@/presentation/features/not-found/NotFoundPage";
import { ProfilePage } from "@/presentation/features/profile/ProfilePage";
import { QuestPage } from "@/presentation/features/quest/QuestPage";
import { SearchPage } from "@/presentation/features/search/SearchPage";
import { PostQuestPage } from "@/presentation/features/sell/PostQuestPage";

/** Navigation map: public browsing, auth, signed-in areas and the admin area. */
export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: paths.home, element: <HomePage /> },
      { path: paths.search, element: <SearchPage /> },
      { path: paths.quest, element: <QuestPage /> },
      { path: paths.profile, element: <ProfilePage /> },
      { path: paths.login, element: <LoginPage /> },
      { path: paths.register, element: <RegisterPage /> },
      {
        path: paths.post,
        element: (
          <RequireAuth>
            <PostQuestPage />
          </RequireAuth>
        ),
      },
      {
        path: paths.account,
        element: (
          <RequireAuth>
            <MyAccountPage />
          </RequireAuth>
        ),
      },
      {
        path: paths.admin,
        element: (
          <RequireAdmin>
            <AdminPage />
          </RequireAdmin>
        ),
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
